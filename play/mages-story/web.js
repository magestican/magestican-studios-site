
import { KIND, Place, near } from './place.js';



export const ROAD = {
  rounds: [
    { tag: 330, coats: [760, 1120], gate: 1400, trails: [{ foot: 'shoe', path: [[330, 1], [700, 2], [960, 1.4], [1120, 0]] }] },
    { tag: 1580, coats: [2000, 2380, 2760], gate: 3020, trails: [{ foot: 'bare', path: [[1580, 0], [1860, .2], [2160, 2], [2380, 0]] }, { foot: 'shoe', path: [[1470, 2], [1800, 2], [2120, .4], [2480, 2], [2760, 0]] }] },
    { tag: 3180, coats: [3560, 3900, 4250, 4600], gate: 4840, trails: [{ foot: 'hop', path: [[3180, 1], [4380, 1], [4450, 1.7], [4380, 2.4], [4060, 2.4], [3900, 0]] }, { foot: 'shoe', path: [[3080, 2.2], [3300, 2.2], [3620, 1], [4080, 1], [4340, .1], [4600, 0]] }, { foot: 'bare', path: [[3100, 0], [3560, 0]] }] },      
    { tag: 5080, both: true, traded: 5440, coats: [5560, 5800, 6040, 6280], gate: 6480, trails: [{ foot: 'bare', then: 'shoe', path: [[5080, 0], [5300, .3], [5440, 1.2], [5600, 1.9], [5720, 1.5], [5800, 0]] }, { foot: 'shoe', then: 'bare', path: [[5280, 2.4], [5440, 1.4], [5560, .7], [5900, .7], [6040, 0]] }] },      
  ],
  sees: 260, end: 6640,                                                      
};
export class Road extends Place {
  static asks = 'trail'; static says = ['road-in', 'road-one', 'road-two', 'road-took', 'road-three', 'road-traded', 'road-out', 'road-wrong'];
  constructor(words) { super('web-road', words, { end: ROAD.end, tells: [[1450, 'road-two'], [3060, 'road-three'], [4900, 'road-traded']] }); this.round = 0; this.which = 0; this.pinned = new Set(); this.tag = false; this.named = []; this.flown = null; this.talk.say('road-in'); }
  get now() { return ROAD.rounds[this.round]; }
  get hi() { return this.now ? this.now.gate - 60 : ROAD.end; } set hi(v) {}      
  get help() { return this.round; }
  
  get pairs() { return (this.now.both ? this.now.trails : this.now.trails.slice(0, 1)).map(t => [t.path[0][0], t.path.at(-1)[0]]); }
  get loose() { return this.pairs.map((p, i) => i).filter(i => !this.pinned.has(i)); }
  get coat() { return this.pairs[this.which][1]; }
  
  live(dt, x) { if (this.now && this.round && !this.tag && this.loose.some(i => near(x, this.pairs[i][0], 30))) { this.use(x); this.went(); } return null; }
  use(x) {
    if (!this.now) return false; if (!this.tag) { const i = this.loose.find(i => near(x, this.pairs[i][0])); if (i === undefined) return false; this.which = i; this.tag = true; this.heard.push('tag'); return true; }
    const at = this.now.coats.find(c => near(x, c)); if (at === undefined) return false; if (at !== this.coat) { this.no(this.now.both ? 'road-traded' : 'road-wrong'); return true; }
    this.named.push(at); this.tag = false; this.slips = 0; this.pinned.add(this.which); for (const i of this.loose) { const [from, to] = this.pairs[i]; this.named.push(to); this.flown = { from, to, t: this.age }; this.heard.push('light'); }      
    this.pinned.clear(); this.which = 0;
    const say = ['road-one', 'road-took', null, 'road-out'][this.round++]; if (say) this.talk.say(say, { now: true }); this.heard.push('gate'); return true;
  }
  way() { return !this.now ? { do: 'go', x: ROAD.end } : { do: this.tag || !this.round ? 'hand' : 'go', x: this.tag ? this.coat : this.pairs[this.loose[0]][0] }; }
}




export const LIFT = {
  storey: 330, end: 3560,
  decks: {
    ground: { n: 0, a: 60, b: 1060, lamps: 1, right: 640, loops: [{ x: 640, coats: 1, to: 'one' }] },
    one: { n: 1, a: 60, b: 1060, lamps: 2, right: 880, loops: [{ x: 280, coats: 1, to: 'low' }, { x: 580, coats: 3, to: 'high' }, { x: 880, coats: 2, to: 'middle' }] },
    low: { n: 2, a: 60, b: 1060, right: 280, loops: [{ x: 280, coats: 0, to: 'one' }] },
    high: { n: 4, a: 60, b: 1060, right: 580, loops: [{ x: 580, coats: 0, to: 'one' }] },
    middle: { n: 3, a: 60, b: 2240, lamps: 3, right: 2060, loops: [{ x: 1460, coats: 1, to: 'four' }, { x: 1760, coats: 2, to: 'five' }, { x: 2060, coats: 0, to: 'below' }] },
    below: { n: 2, a: 1340, b: 2240, lamps: 4, right: 1460, loops: [{ x: 1760, coats: 3, to: 'five' }, { x: 1460, coats: 4, to: 'top' }] },
    four: { n: 4, a: 1340, b: 2240, right: 1460, loops: [{ x: 1460, coats: 0, to: 'middle' }] },
    five: { n: 5, a: 1340, b: 2240, right: 1760, loops: [{ x: 1760, coats: 0, to: 'middle' }] },
    top: { n: 6, a: 1340, b: 2480, right: 2420, loops: [{ x: 2420, coats: 0, to: 'cellar' }] },
    cellar: { n: 2, a: 2380, b: 3300, lamps: 2, pegs: [2640], right: 2860, loops: [{ x: 2860, coats: 1, to: 'ledge', by: { 2: 'shelf' } }] },
    ledge: { n: 3, a: 2620, b: 3300, right: 2860, loops: [{ x: 2860, coats: 0, to: 'cellar' }] },
    shelf: { n: 4, a: 2380, b: 3300, lamps: 3, pegs: [2860, 3080], right: 2640, loops: [{ x: 2640, coats: 1, to: 'fifth', by: { 2: 'sixth', 3: 'out' } }] },
    fifth: { n: 5, a: 2380, b: 3300, right: 2640, loops: [{ x: 2640, coats: 0, to: 'shelf' }] },
    sixth: { n: 6, a: 2600, b: 3300, right: 2640, loops: [{ x: 2640, coats: 0, to: 'shelf' }] },
    out: { n: 7, a: 2380, b: 3560, loops: [] },
  },
};
const ARRIVE = { one: 'lift-count', middle: 'lift-coats', top: 'lift-down', cellar: 'lift-light', out: 'lift-out' };
export class Lift extends Place {
  static asks = 'counterweight'; static says = ['lift-in', 'lift-count', 'lift-coats', 'lift-three', 'lift-down', 'lift-light', 'lift-wrong', 'lift-out'];
  constructor(words) { super('web-lift', words, { end: LIFT.end, tells: [[1250, 'lift-three']] }); this.at = 'ground'; this.from = 'ground'; this.rides = 0; this.coat = 0; this.hung = {}; this.off = new Set(); this.talk.say('lift-in'); }
  get deck() { return LIFT.decks[this.at]; }
  get lo() { return this.deck.a; } set lo(v) {}
  get hi() { return this.deck.b; } set hi(v) {}
  get open() { return this.at === 'out'; }
  
  get pegs() { return (this.deck.pegs || []).filter(x => !this.off.has(this.at + x)); }
  coats(l, at = this.at) { return l.coats && l.coats + (this.hung[at] || 0); }
  get floor() { return `${this.at}`; }
  get help() { return this.at === 'ground' ? 0 : this.deck.n === 1 ? 1 : 2; }
  
  get level() { const t = this.gone, a = this.deck.n; return this.trip ? a + (LIFT.decks[this.to].n - a) * t * t * (3 - 2 * t) : a; }
  
  get takes() { return this.at !== 'cellar'; }
  pick(peg) { this.coat++; this.off.add(this.at + peg); this.heard.push('step'); this.went(); return true; }
  live(dt, x) { const peg = this.takes && this.pegs.find(p => near(x, p, 40)); if (peg) this.pick(peg); return null; }
  use(x) {
    if (this.held) return false; const peg = this.pegs.find(p => near(x, p, 80)); if (peg) return this.pick(peg);
    const l = this.deck.loops.find(l => near(x, l.x, 80)); if (!l) return false; if (this.coat && l.coats) { this.hung[this.at] = (this.hung[this.at] || 0) + this.coat; this.coat = 0; this.slips = 0; this.heard.push('tag'); return true; }
    const to = l.by?.[this.coats(l)] || l.to, far = Math.abs(LIFT.decks[to].n - this.deck.n); this.to = to; this.cut = l; this.heard.push('cut'); this.take(.7 + .4 * far, () => { this.at = to; this.rides++; this.cut = null; if (ARRIVE[to]) { this.slips = 0; this.once(ARRIVE[to], { now: true }); } else if (l.coats) this.no('lift-wrong'); }); return true;
  }
  way() { if (!this.held && this.pegs.length) return { do: this.takes ? 'go' : 'hand', x: this.pegs[0] }; return this.held ? { do: 'still' } : this.deck.right ? { do: 'hand', x: this.deck.right } : { do: 'go', x: LIFT.end }; }
}



export const LURE = {
  near: 260, sees: 1.7, off: 400, runs: 420, walks: 200, stays: 4, coat: 5080, end: 5420,
  homes: [1000, 2150, 3530, 4230],
  threads: [{ x: 180, who: [0] }, { x: 1800, who: [1] }, { x: 2680, who: [1] }, { x: 2700, who: [2] }, { x: 3880, who: [2, 3] }, { x: 4780, who: [3] }],
  parts: [{ spider: 0, spot: 700, back: 180, past: 1290 }, { spider: 1, spot: 1820, ahead: 2680, mid: 2370, back: 1800, past: 2440 }, { spider: 2, spot: 3230, back: 2700, past: 3830 }, { spider: 3, spot: 3880, ahead: 4780, mid: 4470, back: 3880, past: 4520 }],
};
export class Lure extends Place {
  static asks = 'decoy'; static says = ['lure-in', 'lure-ahead', 'lure-dark', 'lure-two', 'lure-home', 'lure-coat', 'lure-hit', 'lure-none'];
  constructor(words) { super('web-lure', words, { end: LURE.end, tells: [[1400, 'lure-ahead'], [2480, 'lure-dark'], [3040, 'lure-two'], [4550, 'lure-home']] }); this.face = 1; this.old = 90; this.touched = false; this.rung = null; this.spiders = LURE.homes.map(home => ({ home, x: home, to: null, wait: 0, seen: 0 })); this.talk.say('lure-in'); }
  get hi() { return this.touched ? LURE.end : LURE.coat + 60; } set hi(v) {}
  get open() { return this.touched; }
  get part() { return LURE.parts.find(p => this.x < p.past); }
  get help() { const n = LURE.parts.indexOf(this.part); return n < 0 ? 0 : Math.min(2, n); }
  get clear() { return this.spiders.some(s => s.seen > 0); }
  
  target(x) { return LURE.threads.filter(t => (t.x - x) * this.face >= LURE.off).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; }
  use(x) {
    if (this.held) return false; if (!this.touched && near(x, LURE.coat)) { this.touched = true; this.talk.say('lure-coat', { now: true }); return true; }
    if (!this.spiders.some(s => Math.abs(s.x - x) < 700)) return false; const t = this.target(x); if (!t) { if (this.talk.now) return false; this.no('lure-none'); return true; }
    const go = t.who.map(i => this.spiders[i]); if (go.every(s => s.to === t.x)) return false;
    for (const s of go) { s.to = t.x; s.wait = 0; } this.rung = { x: t.x, from: x, t: this.age }; this.heard.push('thread'); return true;
  }
  clock(dt) {
    for (const s of this.spiders) {
      const to = s.to ?? s.home, d = to - s.x, step = (s.to === null ? LURE.walks : LURE.runs) * dt; if (Math.abs(d) > step) { s.x += Math.sign(d) * step; continue; }
      s.x = to; if (s.to !== null && (s.wait += dt) > LURE.stays) { s.to = null; s.wait = 0; }
    }
  }
  live(dt, x, moves) {
    if (moves && x !== this.old) this.face = Math.sign(x - this.old); this.old = x;
    for (const s of this.spiders) { if (Math.abs(s.x - x) >= LURE.near - this.pad) s.seen = Math.max(0, s.seen - 2 * dt); else if (moves) s.seen += dt; }      
    if (!this.spiders.some(s => s.seen >= LURE.sees + this.patience - KIND.wait)) return null;
    for (const s of this.spiders) Object.assign(s, { x: s.home, to: null, wait: 0, seen: 0 }); this.old = this.part?.spot ?? x; return this.strike(this.old, 'lure-hit');
  }
  way(x) {
    if (this.held) return { do: 'still' }; const p = LURE.parts.find(p => x < p.past); if (!p) return this.touched ? { do: 'go', x: LURE.end } : { do: 'hand', x: LURE.coat };
    const s = this.spiders[p.spider], turn = { do: 'go', x: x - 60 }, back = p.back + LURE.off;
    if (s.to === p.back || x > s.home + 60 && s.x < x - LURE.near) return s.x < x - LURE.near ? { do: 'go', x: p.past + 30 } : { do: 'still' };
    if (!p.ahead) return x < p.spot - 12 && !(this.face < 0 && x >= back) || x > s.home - LURE.near ? { do: 'go', x: p.spot } : this.face < 0 ? { do: 'hand', x: x - 20 } : turn;
    if (s.to === p.ahead && s.x - LURE.near < p.mid) return { do: 'still' };
    if (x >= back) return this.face < 0 ? { do: 'hand', x: x - 20 } : s.to === p.ahead && x < p.mid - 10 ? { do: 'go', x: p.mid } : turn;
    if (s.to === p.ahead) return { do: 'go', x: p.mid };
    return Math.abs(x - p.spot) > 30 ? { do: 'go', x: p.spot } : this.face > 0 ? { do: 'hand', x: x + 10 } : { do: 'go', x: x + 40 };
  }
}
export const ORDER = ['web-road', 'web-lift', 'web-lure', 'light'];
export const ROOMS = { 'web-road': Road, 'web-lift': Lift, 'web-lure': Lure };
