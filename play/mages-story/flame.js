
import { Place, near } from './place.js';



export const YARD = {
  scrape: 2.2, runsAt: 520, walks: 300, turns: .7, body: 130, end: 5000,
  runs: [
    { bait: 760, breaks: 760, home: 1080, back: 430 }, { bait: 1840, breaks: 2040, home: 2320, back: 1510 }, { bait: 1840, breaks: 1840, home: 2320, back: 1510 },
    { bait: 3060, breaks: 3060, home: 3380, niche: 2740, to: 2420 }, { bait: 4180, breaks: 4180, home: 4500, niche: 3860, to: 3540 },
  ],
  book: 4640,
};
export class Yard extends Place {
  static asks = 'baiting'; static says = ['yard-in', 'yard-one', 'yard-two', 'yard-paid', 'yard-turn', 'yard-out', 'yard-hit'];
  constructor(words) { super('flame-yard', words, { end: YARD.end, tells: [[1400, 'yard-two'], [2480, 'yard-turn']] }); this.n = 0; this.broken = new Set(); this.b = { x: YARD.runs[0].home, state: 'stand', t: 0 }; this.talk.say('yard-in'); }
  get now() { return YARD.runs[this.n]; }
  get hi() { return this.now ? this.now.bait + 40 : YARD.end; } set hi(v) {}
  get help() { return [0, 1, 1, 2, 2, 0][this.n]; }
  get round() { return this.n; }
  
  get runs() { return this.b.state === 'run' || this.b.state === 'back'; }
  use(x) { if (!this.now || this.b.state !== 'stand' || !near(x, this.now.bait)) return false; this.b.state = 'scrape'; this.b.t = 0; this.heard.push('light'); return true; }
  over() { this.n++; this.b.state = 'walk'; this.slips = 0; this.went(); const say = { 1: 'yard-one', 3: 'yard-paid', 5: 'yard-out' }[this.n]; if (say) this.talk.say(say, { now: true }); }
  live(dt, x) {
    const { b, now: r } = this, home = r?.home ?? YARD.book; b.t += dt;
    if (b.state === 'walk') { b.x += Math.sign(home - b.x) * Math.min(Math.abs(home - b.x), YARD.walks * dt); if (b.x === home) b.state = r ? 'stand' : 'sit'; return null; }
    if (b.state === 'scrape' && b.t >= YARD.scrape) b.state = 'run'; if (b.state === 'turn' && b.t >= YARD.turns) b.state = 'back'; if (!this.runs) return null;
    const to = b.state === 'back' ? r.home : r.to ?? r.breaks; b.x += Math.sign(to - b.x) * Math.min(Math.abs(to - b.x), YARD.runsAt * dt); if (b.x <= r.breaks && !this.broken.has(r.breaks)) { this.broken.add(r.breaks); this.broke = { x: r.breaks, at: this.age }; this.heard.push('fence'); }
    if (near(b.x, x, YARD.body - Math.min(90, this.pad)) && !(r.niche && near(x, r.niche, 70 + this.pad))) { this.broken.delete(r.breaks); Object.assign(b, { x: r.home, state: 'stand', t: 0 }); return this.strike(r.niche ?? r.back, 'yard-hit'); }
    if (b.x !== to) return null; if (b.state === 'run' && r.to) { b.state = 'turn'; b.t = 0; } else this.over(); return null;
  }
  way(x) {
    const r = this.now, { state } = this.b; if (this.held) return { do: 'still' }; if (!r) return { do: 'go', x: YARD.end }; if (state === 'stand') return { do: 'hand', x: r.bait };
    const to = state === 'walk' ? r.bait - 40 : r.niche ?? r.back; return near(x, to, 20) ? { do: 'still' } : { do: 'go', x: to };
  }
}



export const FLUE = {
  storey: 380, man: 221, rises: 80, slow: 46, slips: 170, wide: 60, sinks: .9, start: 300, a: 90, b: 640, end: 960,
  holes: [{ x: 400 }, { x: 330 }, { x: 440 }, { x: 200 }, { x: 430 }, { x: 540 }, { x: 310 }, { x: 260, chain: 420 }, { x: 540, chain: 400 }, { x: 240, chain: 400 }],
};
const SAYS = { 3: 'flue-smell', 4: 'flue-side', 6: 'flue-furniture', 8: 'flue-flap', 11: 'flue-out' };
export class Flue extends Place {
  static asks = 'steering'; static says = ['flue-in', 'flue-smell', 'flue-side', 'flue-furniture', 'flue-flap', 'flue-out', 'flue-hit'];
  constructor(words) { super('flame-flue', words, { end: FLUE.end, start: FLUE.start }); this.n = 1; this.up = 0; this.bumps = 0; this.opened = new Set(); this.talk.say('flue-in'); }
  
  get now() { return FLUE.holes[this.n - 1]; }
  get floor() { return this.n; }
  get open() { return !this.now; }
  get help() { return this.n < 4 ? 0 : this.n < 8 ? 1 : 2; }
  
  get level() { return this.trip ? this.up + (this.n - 1 - this.up) * this.gone : this.up; } set level(v) { this.up = v; }
  
  get inside() { return !!this.now && this.up * FLUE.storey + FLUE.man >= this.n * FLUE.storey; }
  get lo() { return this.inside && !this.trip ? this.now.x - FLUE.wide : FLUE.a; } set lo(v) {}
  get hi() { return !this.now ? FLUE.end : this.inside && !this.trip ? this.now.x + FLUE.wide : FLUE.b; } set hi(v) {}
  shut(n = this.n) { return !!FLUE.holes[n - 1]?.chain && !this.opened.has(n); }
  use(x) { if (!this.now || !this.shut() || !near(x, this.now.chain)) return false; this.opened.add(this.n); if (this.n === FLUE.holes.length - 1) this.opened.add(this.n + 1);  this.pulled = this.age; this.heard.push('gate'); return true; }
  live(dt, x) {
    const h = this.now; if (!h) return null; if (!this.talk.quiet && this.up - (this.n - 1) < .05) return null;      
    const was = this.inside; this.up += (was ? FLUE.slips : h.chain ? FLUE.slow : FLUE.rises) * dt / FLUE.storey;
    if (!was && this.inside && (this.shut() || !near(x, h.x, FLUE.wide))) { this.up = this.n - FLUE.man / FLUE.storey - .001; this.bumps++; this.no('flue-hit'); this.take(FLUE.sinks, () => { this.up = this.n - 1; }); return null; }
    if (this.up < this.n) return null; this.up = this.n++; this.slips = 0; this.went(); if (SAYS[this.n]) this.talk.say(SAYS[this.n], { now: true }); return null;
  }
  way(x) { const h = this.now; if (this.held || this.inside) return { do: 'still' }; if (!h) return { do: 'go', x: FLUE.end }; if (this.shut()) return { do: 'hand', x: h.chain }; return near(x, h.x, 15) ? { do: 'still' } : { do: 'go', x: h.x }; }
}



export const LEAF = {
  leaf: 640, start: 560, lo: 340, catches: 60, rest: .9, end: 1380,
  rounds: [
    [[[-150, 2.6]], [[60, 2.6]], [[190, 2.6]], [[-40, 2.6]]],
    [[[-150, 2.4], [70, 4.3]], [[150, 2.4], [-60, 4.3]], [[-170, 2.4], [40, 4.3]]],
    [[[-110, 3.2, 60]], [[90, 3.2, -60]], [[170, 3.2, 70]], [[-60, 3, -60], [130, 5, 60]]],
  ],
};
export class Leaf extends Place {
  static asks = 'catching'; static says = ['leaf-in', 'leaf-grows', 'leaf-two', 'leaf-who', 'leaf-wind', 'leaf-out', 'leaf-hit'];
  constructor(words) { super('flame-leaf', words, { end: LEAF.end, start: LEAF.start }); this.lo = LEAF.lo; this.round = 0; this.wave = 0; this.saved = 0; this.embers = []; this.wait = 0; this.talk.say('leaf-in'); }
  get now() { return LEAF.rounds[this.round]; }
  get hi() { return this.now ? LEAF.leaf + 300 : LEAF.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.round; }
  
  get grown() { return this.saved / LEAF.rounds.flat(2).length; }
  live(dt, x) {
    if (!this.now) return null; if (!this.embers.length) { if (this.talk.quiet && (this.wait += dt) >= LEAF.rest) { this.embers = this.now[this.wave].map(([dx, secs, wind = 0]) => ({ to: LEAF.leaf + dx, secs, wind, t: 0, x: LEAF.leaf + dx - wind * secs })); this.fell1 = this.saved; this.went(); } return null; }
    for (const e of this.embers) { e.t += dt; e.x = e.to - e.wind * Math.max(0, e.secs - e.t); } const e = this.embers.find(e => e.t >= e.secs); if (!e) return null;
    if (!near(x, e.to, LEAF.catches + this.pad)) { this.embers = []; this.wait = 0; this.saved = this.fell1; this.burnt = this.age; return this.strike(LEAF.start, 'leaf-hit'); }
    this.embers.splice(this.embers.indexOf(e), 1); this.saved++; this.slips = 0; this.last = { x: e.to, at: this.age }; this.heard.push('light'); if (this.embers.length) return null;
    this.wait = 0; if (++this.wave < this.now.length) return null; this.wave = 0; this.round++; this.talk.say(['leaf-grows', 'leaf-who', 'leaf-out'][this.round - 1]); if (this.now) this.talk.say(['leaf-two', 'leaf-wind'][this.round - 1]); this.went(); return null;
  }
  way(x) { if (this.held) return { do: 'still' }; if (!this.now) return { do: 'go', x: LEAF.end }; const e = [...this.embers].sort((a, b) => a.secs - b.secs)[0]; return !e || near(x, e.to, 20) ? { do: 'still' } : { do: 'go', x: e.to }; }
}
export const ORDER = ['flame-yard', 'flame-flue', 'flame-leaf', 'light'];
export const ROOMS = { 'flame-yard': Yard, 'flame-flue': Flue, 'flame-leaf': Leaf };
