

export const PASSES = [1, .5];                 
export const SETTLE = 2000, RUN = 18000;       
export const FAST = 50;                        


export function rates(times) {
  if (!times.length) return null;
  const s = [...times].sort((a, b) => a - b), at = p => s[Math.min(s.length - 1, Math.floor(s.length * p))];
  return { usual: Math.round(1000 / at(.5)), slow: Math.round(1000 / at(.95)), stop: Math.round(s.at(-1)) };
}

export function verdict(all, half) {
  if ([all, half].every(r => r.usual >= 28 && r.usual <= 32 && r.slow >= 27)) return 'held';
  return all.slow >= FAST ? 'all' : half.slow >= FAST ? 'half' : 'none';
}
export class Meter {
  constructor() { this.pass = 0; this.ms = 0; this.times = PASSES.map(() => []); this.skip = true; }
  get done() { return this.pass >= PASSES.length; }
  get few() { return PASSES[Math.min(this.pass, PASSES.length - 1)]; }
  get left() { return this.done ? 0 : Math.ceil(((PASSES.length - this.pass) * (SETTLE + RUN) - this.ms) / 1000); }
  
  hold() { this.skip = true; }
  tick(ms, ready) {
    if (this.done) return; if (this.skip) { this.skip = false; return; } if (!ready) return;
    if (this.ms >= SETTLE) this.times[this.pass].push(ms);
    this.ms += ms; if (this.ms >= SETTLE + RUN) { this.pass++; this.ms = 0; }
  }
}

export function hands(act, x, t) {
  if (act.life < 3 && act.state === 'rest') act.life = 3;
  const w = act.way(x), strike = w.do === 'strike', to = strike ? w.x - act.reach * .9 : act.walk[0] + 60 * (1 + Math.sin(t * 1.4)), by = to - x;
  return { run: Math.abs(by) < 6 || (strike && act.reaches(x)) ? 0 : Math.sign(by), swing: strike && act.t > .5 && act.reaches(x) };
}
