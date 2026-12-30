



import { isMuted, onMute, SFX_TAKES, sfxUrl } from './sfx.js';





export const ENV_TRIM = 0.75;






export class EnvSfx {
  constructor({ context, load, isMuted: muted, element, ext }) {
    Object.assign(this, { context, load, muted, element, ext, takes: new Map() });
  }

  take(ctx, url) {
    let p = this.takes.get(url);
    if (!p) {
      p = Promise.resolve(this.load(url)).then((buf) => new Promise((ok, bad) => {
        const r = ctx.decodeAudioData(buf, ok, bad); 
        r?.then?.(ok, bad);
      }));
      p.catch(() => this.takes.delete(url));
      this.takes.set(url, p);
    }
    return p;
  }

  play(name, volume, rand = Math.random) {
    const n = SFX_TAKES[name];
    if (!n || this.muted()) return;
    const ctx = this.context();
    if (!ctx || ctx.state !== 'running') { this.element(name, rand, volume); return; }
    const url = sfxUrl(name, 1 + Math.floor(rand() * n), this.ext());
    this.take(ctx, url).then((buf) => {
      if (this.muted()) return;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      gain.connect(ctx.destination);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);
      src.start(0);
    }).catch(() => this.element(name, rand, volume));
  }
}

export async function fetchBuffer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.arrayBuffer();
}

export const BEDS = Object.freeze(['burrow', 'garden', 'hollow', 'wood', 'bridge', 'mire', 'hall', 'edge']);

export function bedFor(screen, room, flags = []) {
  if (screen === 'title') return 'burrow';
  if (screen === 'end') return 'hollow';
  if (room === 'spire') return flags.includes('bell-rung') ? 'hollow' : null;
  return BEDS.includes(room) ? room : null;
}

export function bedUrl(bed, ext) { return `./assets/ambience/${bed}.${ext}`; }


export const bedVolume = (hush) => 0.9 * (1 - 0.6 * Math.max(0, Math.min(1, hush)));

const FADE_MS = 1500;
const OVERLAP_S = 2.5; 


const every = (f, ms) => { const id = setInterval(f, ms); id.unref?.(); return id; };


export class Ambience {
  constructor({ makeAudio, later = every, stop = (id) => clearInterval(id), muted = isMuted }) {
    Object.assign(this, { makeAudio, later, stop, muted, bed: null, hush: 0, turns: [], timer: null });
  }

  play(bed, hush = 0) {
    this.hush = hush;
    if (bed !== this.bed) {
      for (const q of this.turns) q.to = 0;
      this.bed = bed;
    }
    const here = this.turns.some((q) => q.bed === bed && q.to > 0);
    if (bed && !here && !this.muted()) this.turn();
  }

  turn() {
    const a = this.makeAudio(this.bed);
    if (!a) return;
    const q = { bed: this.bed, a, level: 0, to: 1, dead: false };
    a.volume = 0;
    this.turns.push(q);
    
    Promise.resolve(a.play()).catch(() => { q.dead = true; this.turns = this.turns.filter((o) => o !== q); });
    this.timer ??= this.later(() => this.step(50), 50);
  }

  step(ms) {
    for (const q of [...this.turns]) {
      const d = ms / FADE_MS;
      q.level = q.to > q.level ? Math.min(q.to, q.level + d) : Math.max(q.to, q.level - d);
      q.a.volume = Math.min(1, q.level * bedVolume(this.hush));
      const left = q.a.duration - q.a.currentTime;
      if (q.to > 0 && left < OVERLAP_S) { q.to = 0; this.turn(); }
      if ((q.to === 0 && q.level === 0) || q.a.ended) { q.a.pause(); this.turns = this.turns.filter((o) => o !== q); }
    }
    if (!this.turns.length && this.timer !== null) { this.stop(this.timer); this.timer = null; }
  }

  mute(m) {
    if (m) {
      for (const q of this.turns) q.a.pause();
      this.turns = [];
      this.step(0);
    } else if (this.bed) this.turn();
  }
}

let ext = null;
function pickExt() {
  if (ext) return ext;
  try { ext = new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'; } catch { ext = 'm4a'; }
  return ext;
}
const room = new Ambience({ makeAudio: (bed) => { try { return new Audio(bedUrl(bed, pickExt())); } catch { return null; } } });
onMute((m) => room.mute(m));
export const playBed = (bed, hush) => room.play(bed, hush);

export const bedsNow = () => (isMuted() ? [] : room.turns.filter((q) => q.to > 0).map((q) => q.a));
