

export const SONGS = { title: 'hall', hall: 'hall', trade: 'hall', wish: 'hall', floor: 'floor', room: 'rooms', waking: null };

export const songOf = (screen, door, music) => screen === 'room' && music[door] ? door : SONGS[screen];

export const TOLD = { 'error-no-key': 'holds', 'error-poor': 'holds', 'error-poor-coin': 'holds', 'message-marked': 'mark' };

export function cueOf(from, to) {
  if (!from) return null;
  if (to === 'opening') return from === 'title' ? 'wake' : 'door';
  if (to === 'waking') return 'fall';
  if (to === 'pause') return from === 'tower' ? 'back' : 'mask';
  if (from === 'pause') return to === 'tower' ? 'press' : to === 'title' ? 'back' : 'mask';
  return to === 'trade' ? 'press' : from === 'trade' || from === 'wish' ? 'back' : null;
}

export function handCue(room, took, posted, known = () => false) {
  if (!took) return 'hand-no'; if (room.idle !== 0) return null;               
  if (room.heard.some(known)) return null;                                     
  if (room.id === 'fold' || room.id === 'pit') return room.wrong === room.age ? 'hand-no' : null;      
  if (room.id === 'stair') return 'wheel'; if (posted) return 'page';
  return (room.id === 'post' ? room.slips === 9 && !room.knocks : room.wrong === room.age) ? 'hand-no' : 'hand-yes';
}
export const FLOOR = .09;                      
export const LATE = { wake: 3, door: 1 };      
const FADE = 1.2, BOW = .63;                   

export class Sound {
  
  constructor({ make, load, keeps, random = Math.random }) {
    Object.assign(this, { make, load, keeps, random, list: { cues: {}, music: {} }, bytes: {}, last: {}, at: {}, song: null, want: null, dim: false, mute: false });
    this.on = { sound: keeps.get('sound') !== false, music: keeps.get('music') !== false };
  }
  
  has(kind) { return Object.keys(this.list[kind === 'music' ? 'music' : 'cues']).length > 0; }
  
  wake() {
    if (!this.has('sound') && !this.has('music')) return;
    if (!this.ctx) {
      try { this.ctx = this.make(); } catch { return; }
      const c = this.ctx; this.low = c.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = this.dim ? 600 : 20000; this.bow = c.createGain(); this.low.connect(this.bow); this.bow.connect(c.destination);
      this.fetchCues(); this.sing();
    }
    if (this.ctx.state !== 'running' && !this.asleep) this.ctx.resume?.()?.catch?.(() => {});
  }
  sleep(yes) { this.asleep = yes; if (this.ctx) (yes ? this.ctx.suspend() : this.ctx.resume())?.catch?.(() => {}); }
  set(kind, yes) { this.on[kind] = yes; this.keeps.set(kind, yes); if (kind === 'music') this.sing(); else if (yes) this.fetchCues(); }
  
  hush(yes) { this.mute = yes; this.sing(); }

  fetchCues() { if (this.ctx && this.on.sound && !this.mute) for (const c of Object.values(this.list.cues)) c.f.forEach(f => this.get(f)); }
  
  get(f) { return this.bytes[f] ||= this.load(f).then(b => this.ctx.decodeAudioData(b)).then(b => (this.bytes[f].now = b)).catch(() => { delete this.bytes[f]; return null; }); }

  play(id, { after = 0, g = 1 } = {}) {
    const cue = id && this.list.cues[id]; if (!cue || !this.ctx || !this.on.sound || this.mute) return false;
    const now = this.ctx.currentTime; if (now - (this.at[id] ?? -9) < FLOOR) return false; this.at[id] = now;
    let n = Math.floor(this.random() * cue.f.length); if (cue.f.length > 1 && n === this.last[id]) n = (n + 1) % cue.f.length; this.last[id] = n;
    const due = now + after, file = cue.f[n], sound = b => { if (!b || !this.on.sound || this.mute || this.ctx.currentTime > due + (LATE[id] ?? .15)) return; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = b; v.gain.value = (cue.g ?? 1) * g; s.connect(v); v.connect(this.ctx.destination); s.start(Math.max(due, this.ctx.currentTime)); };
    const got = this.get(file); if (got.now) sound(got.now); else got.then(sound); return true;
  }

  
  music(id, dim = false) {
    if (id !== undefined) this.want = id;
    if (dim !== this.dim) { this.dim = dim; if (this.ctx) this.low.frequency.setTargetAtTime(dim ? 600 : 20000, this.ctx.currentTime, .15); }
    this.sing();
  }
  sing() {
    if (!this.ctx) return; const id = this.on.music && !this.mute && this.list.music[this.want] ? this.want : null; if (id === (this.song?.id ?? null)) return;
    const old = this.song?.v ? this.song : this.song?.old;      
    const end = () => { if (!old) return; const t = this.ctx.currentTime; old.v.gain.setTargetAtTime(0, t, FADE / 3); old.s.stop(t + FADE * 2); if (old.id !== this.song?.id) delete this.bytes[this.list.music[old.id].f]; };      
    if (old && old.id === id) { delete this.bytes[this.list.music[this.song.id].f]; this.song = old; return; }      
    if (this.song && !this.song.v && this.song.id !== id) delete this.bytes[this.list.music[this.song.id].f];
    const song = this.song = id ? { id, old } : null; if (!song) return end(); const m = this.list.music[id];
    this.get(m.f).then(b => {
      if (this.song !== song) return; end(); song.old = null; if (!b) { this.song = null; return; }
      const s = song.s = this.ctx.createBufferSource(), v = song.v = this.ctx.createGain(), t = this.ctx.currentTime; s.buffer = b; s.loop = true; if (m.loop) [s.loopStart, s.loopEnd] = m.loop;
      v.gain.value = 0; v.gain.setTargetAtTime(m.g ?? .2, t, FADE / 3); s.connect(v); v.connect(this.low); s.start(t);
    });
  }
  
  duck(secs = 1.7) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.bow.gain; g.cancelScheduledValues?.(t); g.setTargetAtTime(BOW, t, .12); g.setTargetAtTime(1, t + secs, .5); }
}
