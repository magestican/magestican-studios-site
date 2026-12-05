







export const HELP_KEY = 'mossbeard-help';
export const STEP_MS = Object.freeze([90000, 180000]);
export const REFUSED_MS = 8000;




export const FULL_MS = 300000;
export const ASKED_MS = 60000; 

export function loadHelp(store) {
  try { return store?.getItem(HELP_KEY) !== '0'; } catch { return true; }
}
export function setHelp(v, store) {
  try { store?.setItem(HELP_KEY, v ? '1' : '0'); } catch {  }
  return !!v;
}


export const progressOf = (s) => JSON.stringify([s.inv, s.flags, s.spells, s.spent, s.restored]);

export class Help {
  constructor(on = true) { Object.assign(this, { on, ms: 0, idle: 0, quietTo: 0, at: null, last: null }); }

  
  tick(now, s, free) {
    const p = progressOf(s);
    if (p !== this.last) { this.last = p; this.ms = 0; this.idle = 0; this.quietTo = 0; }
    const dt = this.at === null ? 0 : Math.min(100, Math.max(0, now - this.at)); 
    this.at = now;
    if (free && this.on) this.ms += dt;
    if (free) this.idle += dt;
    return this.now();
  }

  now() {
    if (!this.on) return { step: 0, note: 0 };
    const step = [...STEP_MS, FULL_MS].filter((m) => this.ms >= m).length;
    return { step, note: this.ms >= this.quietTo ? step : 0 };
  }

  refused() { if (this.on) this.ms += REFUSED_MS; this.idle += REFUSED_MS; }
  
  stuckFor(ms, s) { this.last = progressOf(s); this.idle = ms; if (this.on) this.ms = ms; }
  
  full() { return this.idle >= FULL_MS; }
  asked() { if (this.now().step) this.quietTo = this.ms + ASKED_MS; }
  set(on, store) { this.on = setHelp(on, store); this.ms = 0; this.quietTo = 0; return this.on; }
}
