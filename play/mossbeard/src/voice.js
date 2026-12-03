






export const VOICE_KEY = 'mossbeard-voices';
export const VOICE_VOLUME = 0.8;

export function loadVoices(store) {
  try { return store?.getItem(VOICE_KEY) !== '0'; } catch { return true; }
}
export function setVoices(v, store) {
  try { store?.setItem(VOICE_KEY, v ? '1' : '0'); } catch {  }
  return !!v;
}

export class Voice {
  constructor({ on = true, isMuted, duck, makeAudio = (url) => new Audio(url) }) {
    Object.assign(this, { on, isMuted, duck, makeAudio, a: null });
  }

  play(id, n) {
    this.stop();
    if (!this.on || this.isMuted()) return;
    try {
      const a = this.makeAudio(`./assets/voice/${id}-${n}.m4a`);
      this.a = a;
      a.volume = VOICE_VOLUME;
      this.duck(true);
      const done = () => { if (this.a === a) this.stop(); };
      a.addEventListener('ended', done);
      a.play().catch(done); 
    } catch { this.stop(); }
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
