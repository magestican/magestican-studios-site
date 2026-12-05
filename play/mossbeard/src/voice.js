
























export const VOICED = Object.freeze(new Set(['mossbeard', 'hush', 'burdock', 'thistledown', 'grimbold', 'gulp', 'queen']));
export const VOICE_KEY = 'mossbeard-voices';
export const VOICE_VOLUME = 1.25;
export const KNEE = 0.85; 
const KEEP = 48; 

export function loadVoices(store) {
  try { return store?.getItem(VOICE_KEY) !== '0'; } catch { return true; }
}
export function setVoices(v, store) {
  try { store?.setItem(VOICE_KEY, v ? '1' : '0'); } catch {  }
  return !!v;
}

export const voiceUrl = (id, n) => `./assets/voice/${id}-${n}.m4a`;



export function peakCurve(size = 2049) {
  const c = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = 2 * ((i / (size - 1)) * 2 - 1);
    const m = Math.abs(x);
    const y = m <= KNEE ? m : KNEE + (1 - KNEE) * Math.tanh((m - KNEE) / (1 - KNEE));
    c[i] = Math.sign(x) * y;
  }
  return c;
}

function newContext() {
  const C = globalThis.AudioContext || globalThis.webkitAudioContext;
  return C ? new C() : null;
}

async function fetchTake(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.arrayBuffer();
}

export class Voice {
  constructor({ on = true, isMuted, duck, makeAudio = (url) => new Audio(url), makeContext = newContext, load = fetchTake, nav = globalThis.navigator }) {
    Object.assign(this, { on, isMuted, duck, makeAudio, makeContext, load, nav, a: null, ctx: null, out: null, takes: new Map() });
  }

  
  
  unlock() {
    try {
      if (this.nav?.audioSession && this.nav.audioSession.type !== 'playback') this.nav.audioSession.type = 'playback';
    } catch {  }
    try {
      if (!this.ctx) {
        const ctx = this.makeContext();
        if (!ctx) return;
        const gain = ctx.createGain();
        gain.gain.value = VOICE_VOLUME / 2; 
        const shape = ctx.createWaveShaper();
        shape.curve = peakCurve();
        shape.oversample = '2x';
        gain.connect(shape);
        shape.connect(ctx.destination);
        this.ctx = ctx;
        this.out = gain;
        
        const s = ctx.createBufferSource();
        s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        s.connect(ctx.destination);
        s.start(0);
      }
      if (this.ctx.state !== 'running') this.ctx.resume?.()?.catch?.(() => {});
    } catch { this.ctx = null; this.out = null; }
  }

  
  prefetch(id, n) {
    if (!this.ctx || !this.on) return null;
    const url = voiceUrl(id, n);
    let p = this.takes.get(url);
    if (!p) {
      p = this.load(url).then((buf) => new Promise((ok, bad) => {
        const r = this.ctx.decodeAudioData(buf, ok, bad); 
        r?.then?.(ok, bad);
      }));
      p.catch(() => this.takes.delete(url)); 
      this.takes.set(url, p);
      while (this.takes.size > KEEP) this.takes.delete(this.takes.keys().next().value);
    }
    return p;
  }

  play(id, n) {
    this.stop();
    if (!this.on || this.isMuted()) return;
    const take = this.prefetch(id, n);
    if (!take) { this.playElement(id, n); return; }
    const line = { src: null, pause() { try { this.src?.stop(); } catch {  } } };
    this.a = line;
    this.duck(true);
    take.then((buf) => {
      if (this.a !== line) return; 
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.out);
      src.onended = () => { if (this.a === line) this.stop(); };
      line.src = src;
      src.start(0);
    }).catch(() => {
      if (this.a !== line) return;
      this.a = null; 
      this.playElement(id, n, true);
    });
  }

  
  playElement(id, n, ducked = false) {
    try {
      const a = this.makeAudio(voiceUrl(id, n));
      this.a = a;
      a.volume = Math.min(1, VOICE_VOLUME);
      if (!ducked) this.duck(true);
      const done = () => { if (this.a === a) this.stop(); };
      a.addEventListener('ended', done);
      a.play().catch(done); 
    } catch { this.a = null; this.duck(false); }
  }

  stop() {
    const a = this.a;
    this.a = null;
    try { a?.pause(); } catch {  }
    if (a) this.duck(false);
  }

  set(on, store) {
    this.on = setVoices(on, store);
    if (!on) this.stop();
    return this.on;
  }
}
