
import { WALK } from './beast.js';
import { Place, near } from './place.js';
import { REACH } from './rooms.js';


export const WIND = { calm: 2.6, warn: 1.7, blow: 2.4 };                     

export const FOLD = { walls: [{ x: 700 }, { x: 1300 }, { x: 1900, gate: true }, { x: 2500, gate: true }, { x: 3100 }, { x: 3700 }, { x: 4300 }, { x: 4900 }], back: 2620, both: 4000, end: 5500, crack: 5080 };
const LEE = [10, 165], START = 260;                                          
export class Fold extends Place {
  static asks = 'shelter';
  constructor(words) { super('fold', words, { end: FOLD.end, tells: [[1200, 'fold-gate'], [2400, 'fold-turn'], [3640, 'fold-both'], [FOLD.crack, 'fold-crack']] }); this.t = 0; this.n = 0; this.shut = new Set(); this.last = null; this.talk.say('fold-in'); }
  get state() { return this.t < WIND.calm ? 'calm' : this.t < WIND.calm + WIND.warn ? 'warn' : 'blow'; }
  get left() { return Math.max(0, WIND.calm + WIND.warn - this.t); }          
  get mild() { return this.n === 0; }                                        
  get clear() { return this.state !== 'calm'; }
  
  part(x = this.x) { return x > FOLD.both ? 3 : x > FOLD.back ? 2 : x > 1600 ? 1 : 0; }
  get help() { return this.part() === 0 && this.x > 760 ? 1 : 0; }            
  
  dir(x = this.x) { const p = this.part(x); return p < 2 ? -1 : p === 2 ? 1 : this.n % 2 ? 1 : -1; }
  
  open(w) { return !!w.gate && !this.shut.has(w.x); }
  
  lee(w) { return this.dir(w.x) < 0 ? [w.x - LEE[1], w.x - LEE[0]] : [w.x + LEE[0], w.x + LEE[1]]; }
  
  behind(x, pad = 0) { if (x <= START + pad) return 'start'; if (x >= FOLD.crack - pad) return 'end'; return FOLD.walls.find(w => { const [a, b] = this.lee(w); return x >= a - pad && x <= b + pad && !this.open(w); }) || null; }
  safe(x) { return !!this.behind(x, this.pad); }
  use(x) { const w = !this.held && FOLD.walls.find(w => this.open(w) && near(x, w.x)); if (!w) return false; this.shut.add(w.x); this.heard.push('gate'); return true; }
  clock(dt) { const was = this.state; this.t += dt; if (this.t >= WIND.calm + WIND.warn + WIND.blow) { this.t = 0; this.n++; } if (this.state === 'blow' && was !== 'blow') this.heard.push('gust'); }
  live(dt, x) {
    if (this.state === 'blow') { const w = FOLD.walls.find(w => this.open(w) && x >= this.lee(w)[0] - this.pad && x <= w.x + REACH); if (w) this.use(w.x); }      
    const by = this.behind(x, this.pad), wind = !by && this.state === 'blow' && !this.mild, out = this.risks(wind, dt); if (by) { if (by.x && by !== this.last) this.slips = 0; if (by.x) this.last = by; }
    else if (out) { const w = this.last; return this.strike(w ? (this.lee(w)[0] + this.lee(w)[1]) / 2 : 90, 'fold-caught'); }      
    return null;
  }
  way(x) {
    if (this.held) return { do: 'still' }; if (x >= FOLD.crack - 30) return { do: 'go', x: FOLD.end };
    const mid = w => (this.lee(w)[0] + this.lee(w)[1]) / 2, here = this.behind(x), gate = FOLD.walls.find(w => this.open(w) && near(x, w.x)); if (gate) return { do: 'hand', x: gate.x - 70 };
    const next = FOLD.walls.find(w => w.x > x + 20 && w !== here), goal = next ? (this.open(next) ? next.x - 70 : mid(next)) : FOLD.crack + 60, time = Math.abs(goal - x) / WALK + (next && this.open(next) ? .8 : .45);
    if (this.state !== 'blow' && time < this.left) return { do: 'go', x: goal };
    if (here || this.state === 'blow' && this.mild) return here ? { do: 'still' } : { do: 'go', x: goal };
    const all = [90, FOLD.crack + 60, ...FOLD.walls.filter(w => !this.open(w)).map(mid)]; return { do: 'go', x: all.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a) };      
  }
}


export const PIT = { bench: 200, step: 100, shaft: 820, bell: 960, hook: 1220, apart: 84, hooks: 10, end: 2200 };

export const SHIFT = [{ bench: ['bird', 'cart'], men: ['cart', 'bird'] }, { bench: ['candle', 'shoe', 'clover'], men: ['shoe', 'candle', 'clover'] }, { bench: ['heart', 'hat', 'jug', 'spade', 'mushroom'], men: ['jug', 'mushroom', 'heart', 'spade'] }];
export const ANSWER = { first: .8, each: 1.35, lit: 1.05 };                   
export class Pit extends Place {
  static asks = 'order';
  constructor(words) { super('pit', words, { end: PIT.end }); this.hi = PIT.hook + PIT.apart * (PIT.hooks - 1) + 60; this.round = 0; this.hung = []; this.takes = []; this.rang = null; this.fresh(); this.talk.say('pit-in'); }
  fresh() { this.at = { ...this.at }; this.now?.bench.forEach((n, i) => { this.at[n] = 'bench'; }); this.takes = []; this.rung = false; this.went(); }
  get now() { return SHIFT[this.round]; }
  get help() { return Math.min(2, this.round); }
  get clear() { return false; }
  place(n) { const r = SHIFT.find(r => r.bench.includes(n)); return PIT.bench + PIT.step * r.bench.indexOf(n); }
  hook(i) { return PIT.hook + PIT.apart * i; }
  
  get home() { return this.now ? this.now.men.filter(n => this.at[n] === 'hook').length : 0; }
  
  get lit() { if (this.rang === null || !this.now) return null; const t = this.age - this.rang - ANSWER.first, i = Math.floor(t / ANSWER.each); return t >= 0 && t - i * ANSWER.each < ANSWER.lit ? this.now.men[i] ?? null : null; }
  get answering() { return this.rang !== null && !!this.now && this.age - this.rang < ANSWER.first + ANSWER.each * this.now.men.length; }
  onBoard(x) { return x > PIT.hook - 70 && x < this.hook(PIT.hooks - 1) + 70; }
  get open() { return !!this.touched; }
  use(x) {
    if (!this.now) { if (this.touched || !near(x, this.hook(PIT.hooks - 1), 70)) return false; this.touched = true; this.hi = PIT.end; this.talk.say('pit-hook', { now: true }); this.heard.push('lamp'); return true; }
    if (near(x, PIT.bell, 70)) { if (this.answering) return false; this.rang = this.age; this.rung = true; this.heard.push('pit-bell'); this.seen = null; return true; }
    const lamp = this.now.bench.filter(n => this.at[n] !== 'hook' && near(x, this.place(n), 62)).sort((a, b) => Math.abs(this.place(a) - x) - Math.abs(this.place(b) - x))[0];
    if (lamp) {
      if (!this.rung) { this.no('pit-ring'); return true; }
      if (this.at[lamp] === 'hand') { this.at[lamp] = 'bench'; this.takes = this.takes.filter(n => n !== lamp); } else { this.at[lamp] = 'hand'; this.takes.push(lamp); } this.heard.push('lamp'); return true;
    }
    if (!this.takes.length || !this.onBoard(x)) return false; const n = this.takes[0];
    if (n !== this.now.men[this.home]) { this.takes.forEach(m => { this.at[m] = 'bench'; }); this.takes = []; this.no(this.now.men.includes(n) ? 'pit-order' : 'pit-nobody'); return true; }
    this.takes.shift(); this.at[n] = 'hook'; this.hung.push(n); this.heard.push('lamp'); if (this.home < this.now.men.length) return true;
    this.slips = 0; this.round++; this.rang = null; this.talk.say(['pit-one', 'pit-two', 'pit-three'][this.round - 1], { now: true }); if (this.round === 2) this.talk.say('pit-silent'); this.fresh(); return true;
  }
  live() { const l = this.lit; if (l !== this.seen) { this.seen = l; if (l) this.heard.push('answer'); } return null; }
  way(x) {
    if (!this.now) return this.touched ? { do: 'go', x: PIT.end } : { do: 'hand', x: this.hook(PIT.hooks - 1) };
    if (!this.rung) return { do: 'hand', x: PIT.bell }; if (this.answering) return { do: 'still' };
    const need = this.now.men.slice(this.home), good = this.takes.every((n, i) => n === need[i]);
    if (!good) return { do: 'hand', x: this.place(this.takes.find((n, i) => n !== need[i])) };      
    return this.takes.length < need.length ? { do: 'hand', x: this.place(need[this.takes.length]) } : { do: 'hand', x: this.hook(this.hung.length) };
  }
}
export const ORDER = ['fold', 'pit', 'light'];
