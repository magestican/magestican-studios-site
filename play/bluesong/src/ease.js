


export const SHARP = [2, 1.5, 1.1];
const LATE = 24, SETTLE = 30, HELPS = .88;      

export class Ease {
  constructor(dpr = 1) { this.dpr = dpr; this.at = 0; this.done = false; this.before = 0; this.forget(); }
  get most() { return SHARP[this.at]; }
  
  forget() { this.seen = []; this.all = 0; this.wait = SETTLE; }
  
  frame(ms) {
    if (this.done) return false;
    if (ms > 1000) { this.forget(); return false; }      
    if (this.wait > 0) { this.wait--; return false; }
    this.seen.push(ms); this.all += ms; if (this.seen.length < 20 || this.all < 2000) return false;
    const mid = this.seen.sort((a, b) => a - b)[this.seen.length >> 1]; this.forget();
    if (this.before && mid > this.before * HELPS) { this.at--; this.done = true; return true; }
    this.before = 0; if (mid <= LATE) return false;
    if (this.at + 1 >= SHARP.length || this.dpr <= SHARP[this.at + 1]) { this.done = true; return false; }
    this.before = mid; this.at++; return true;
  }
}
