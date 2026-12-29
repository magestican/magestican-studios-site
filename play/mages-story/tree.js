
import { Place, clamp, near } from './place.js';



const tree = (x, falls = 0, wake = x - 200, more) => ({ x, falls, wake, ...more });
export const SAW = {
  trees: [tree(420), tree(760, 1, 560, { mild: true }), tree(1230), tree(1560, -1), tree(1880), tree(2180, -1), tree(2560), tree(2960, -1, 2860), tree(3230, 1, 2860), tree(3720), tree(4060, 1, 3860), tree(4470, -1, 3860), tree(4760)],
  long: 320, lean: 2, fall: .35, last: 5200, ditch: [5250, 5500], end: 5960,
};
export class Saw extends Place {
  static asks = 'falling'; static says = ['saw-in', 'saw-toward', 'saw-two', 'saw-ditch', 'saw-stamp', 'saw-hit'];
  constructor(words) { super('tree-road', words, { end: SAW.end, tells: [[1180, 'saw-toward'], [2500, 'saw-two'], [4800, 'saw-ditch']] }); this.hi = SAW.last + 10; this.at = new Map(); this.his = null; this.safeAt = 90; this.talk.say('saw-in'); }
  get help() { return this.x > 1000 && this.x < 2500 ? 1 : 0; }
  get clear() { return SAW.trees.some(t => this.falling(t)); }
  falling(t) { return this.at.has(t.x) && this.at.get(t.x) < SAW.lean + SAW.fall; }
  
  down(s) { return s === undefined || s === null ? 0 : s < SAW.lean ? .02 + .12 * s / SAW.lean : clamp(.14 + .86 * ((s - SAW.lean) / SAW.fall) ** 2); }
  lean(t) { return this.down(this.at.get(t.x)); }
  
  zone(t) { return t.falls > 0 ? [t.x + 10, t.x + SAW.long] : [t.x - SAW.long, t.x - 10]; }
  
  under(x) { return SAW.trees.some(t => this.falling(t) && x > this.zone(t)[0] && x < this.zone(t)[1]); }
  
  clearOf(x) { for (let d = 0; ; d += 10) for (const p of [x + d, x - d]) if (p > 60 && [p - 20, p, p + 20].every(q => !this.under(q))) return p; }
  use(x) { if (this.his !== null || !near(x, SAW.last)) return false; this.his = 0; this.talk.say('saw-stamp', { now: true }); this.heard.push('stamp'); return true; }
  clock(dt) {
    const all = SAW.lean + SAW.fall, lands = s => s < all && s + dt >= all; if ([...this.at.values(), this.his ?? all].some(lands)) this.heard.push('timber');      
    for (const [k, s] of this.at) this.at.set(k, s + dt); if (this.his !== null) { this.his += dt; if (this.his > all) this.hi = SAW.end; }
  }
  live(dt, x) {
    for (const t of SAW.trees) if (t.falls && x > t.wake && !this.at.has(t.x)) { this.at.set(t.x, 0); this.went(); this.slips = 0; this.heard.push('creak'); }
    const all = SAW.lean + SAW.fall, hit = SAW.trees.find(t => { const s = this.at.get(t.x), [a, b] = this.zone(t), pad = this.pad; return s >= all && s - dt < all && x > a + pad && x < b - pad; });
    if (hit && !hit.mild) return this.strike(this.safeAt, 'saw-hit'); if (!this.under(x)) this.safeAt = x; return null;
  }
  way(x) {
    if (this.held) return { do: 'still' }; if (this.under(x)) return { do: 'go', x: this.clearOf(x) }; if (this.clear) return { do: 'still' };
    if (this.his === null) return x > SAW.last - 420 ? { do: 'hand', x: SAW.last - 20 } : { do: 'go', x: SAW.last - 60 }; return this.hi < SAW.end ? { do: 'still' } : { do: 'go', x: SAW.end };
  }
}


export const ACRE = {
  trips: [{ spring: 300, tree: 1020, roots: [] }, { spring: 1420, tree: 2320, roots: [1650, 1850, 2090] }, { spring: 2720, tree: 3760, roots: [2960, 3160, 3400, 3600], leak: 20 }, { spring: 4360, tree: 5660, roots: [], lee: [4700, 5020, 5340] }],      
  up: 2.6, settle: .9, jolt: .3, wind: 1.9, blows: 4, behind: 60, end: 6000,                                  
};
export class Acre extends Place {
  static asks = 'balance'; static says = ['acre-in', 'acre-root', 'acre-leak', 'acre-wind', 'acre-one', 'acre-two', 'acre-three', 'acre-spill', 'acre-dry'];
  constructor(words) { super('tree-acre', words, { end: ACRE.end, tells: [[1320, 'acre-root'], [2620, 'acre-leak'], [4180, 'acre-wind']] }); this.round = 0; this.cup = 0; this.swing = 0; this.rest = false; this.old = 90; this.talk.say('acre-in'); }
  get now() { return ACRE.trips[this.round]; }
  get hi() { return this.now ? this.now.tree + 70 : ACRE.end; } set hi(v) {}      
  get help() { return this.round === 1 ? 1 : 0; }
  get clear() { return this.swing > .55; }
  use(x) {
    if (!this.now) return false; const { spring, tree } = this.now;
    if (near(x, spring)) { if (this.cup > .9) return false; this.cup = 1; this.swing = 0; this.heard.push('fill'); return true; }
    if (!near(x, tree)) return false; if (!this.cup) { this.no('acre-dry'); return true; }
    this.cup = 0; this.slips = 0; const say = ['acre-one', 'acre-two', null, 'acre-three'][this.round++]; if (say) this.talk.say(say, { now: true }); this.heard.push('pour'); return true;
  }
  
  blown(x) { const { lee, spring } = this.now || {}; return !!lee && ![spring, ...lee].some(l => near(x, l, ACRE.behind + this.pad)); }
  live(dt, x, moves) {
    const was = this.old; this.old = x; if (!this.cup) { this.swing = 0; this.rest = false; return null; }
    const { roots = [], leak, lee } = this.now || {}; this.swing = Math.max(0, this.swing + (moves ? dt / (lee ? ACRE.wind : ACRE.up) : this.blown(x) ? dt / ACRE.blows : -dt / ACRE.settle));
    if (moves) for (const r of roots) if ((was - r) * (x - r) < 0) { this.swing += ACRE.jolt; this.heard.push('root'); }
    if (leak) this.cup = Math.max(0, this.cup - dt / leak);
    if (this.swing >= 1 || !this.cup) { this.cup = 0; this.swing = 0; this.spilt = { x, t: this.age }; this.hit(x); this.slips = 9; this.went(); this.once('acre-spill', { now: true }); this.heard.push('spill'); }
    this.rest = this.swing > (roots.some(r => r > x && r - x < 150) ? .36 : .55) || this.rest && this.swing > .08; return null;
  }
  way(x) { if (!this.now) return { do: 'go', x: ACRE.end }; if (!this.cup) return { do: 'hand', x: this.now.spring };
    const { lee, tree } = this.now; if (lee) { if (this.swing > .12 && lee.some(l => near(x, l, 30))) return { do: 'still' }; const next = lee.find(l => l > x + 30); return next ? { do: 'go', x: next } : { do: 'hand', x: tree - 20 }; }
    return this.rest ? { do: 'still' } : { do: 'hand', x: this.now.tree - 20 }; }
}


export const ASK = {
  stumps: [310, 440, 570, 700], bioh: 1000, stay: 4, each: 1.7, hold: 1.2, end: 1580,      
  rounds: [{ trees: [null, 'fir', 'oak', null], asks: ['oak'] }, { trees: ['willow', 'oak', 'birch', 'fir'], asks: ['willow', 'fir'] }, { trees: ['birch', 'fir', 'willow', 'apple'], asks: ['fir', 'apple', 'leaf'], turns: true }],      
};
const QUESTIONS = ASK.rounds.flatMap((r, i) => r.asks.map((ask, k) => ({ round: i, ask, first: k === 0 })));
export class Ask extends Place {
  static asks = 'place'; static says = ['ask-in', 'ask-first', 'ask-four', 'ask-turns', 'ask-leaf', 'ask-out', 'ask-wrong', 'ask-again'];
  constructor(words) { super('tree-ask', words, { end: ASK.end }); this.n = 0; this.t = 0; this.stood = 0; this.moved = false; this.hi = ASK.bioh + 60; this.talk.say('ask-in'); }
  get q() { return QUESTIONS[this.n]; }
  get over() { return this.n >= QUESTIONS.length; }
  get open() { return this.over; }
  get round() { return this.q?.round ?? 2; }
  get trees() { return ASK.rounds[this.round].trees; }
  get help() { return this.q?.ask === 'leaf' ? 1 : this.round; }
  
  get lasts() { return ASK.rounds[this.round].turns ? ASK.each * 4 : ASK.stay; }
  get showing() { return !this.over && this.t < this.lasts; }
  
  shown(i) { if (this.lit?.i === i && this.age - this.lit.t < 1.4) return true; return this.showing && !!this.trees[i] && (!ASK.rounds[this.round].turns || Math.floor(this.t / ASK.each) === i); }
  
  get asked() { return this.over || this.showing ? null : this.q.ask; }
  get target() { return this.q.ask === 'leaf' ? ASK.bioh : ASK.stumps[this.trees.indexOf(this.q.ask)]; }
  use(x) { if (this.over || this.showing || !near(x, ASK.bioh) || this.q.ask === 'leaf') return false; this.t = 0; this.stood = 0; this.once('ask-again', { now: true }); return true; }
  live(dt, x, moves) {
    if (this.over) return null; if (this.showing) { if (this.talk.quiet) this.t += dt; this.moved = false; this.stood = 0; return null; }      
    if (moves) this.moved = true; const at = [...ASK.stumps, ASK.bioh].find(s => near(x, s, 60)), i = ASK.stumps.indexOf(at), leaf = this.q.ask === 'leaf';
    this.stood = at && !moves && (this.moved || at === this.target) && (i < 0 ? leaf : this.trees[i]) ? this.stood + dt : 0; if (this.stood < ASK.hold) return null;
    this.stood = 0; this.moved = false; if (i >= 0) this.lit = { i, t: this.age, tree: this.trees[i] }; if (at !== this.target) { this.no('ask-wrong'); return null; }
    this.slips = 0; this.went(); this.n++; this.heard.push('grow'); if (this.over) { this.hi = ASK.end; this.talk.say('ask-out', { now: true }); return null; }
    if (this.n === 1) this.talk.say('ask-first', { now: true }); if (this.q.ask === 'leaf') this.talk.say('ask-leaf'); else if (this.q.first) { this.t = 0; this.talk.say(this.q.round === 1 ? 'ask-four' : 'ask-turns'); } return null;
  }
  way(x) { if (this.over) return { do: 'go', x: ASK.end }; return this.showing || near(x, this.target, 30) ? { do: 'still' } : { do: 'go', x: this.target }; }
}
export const ORDER = ['tree-road', 'tree-acre', 'tree-ask', 'light'];
export const ROOMS = { 'tree-road': Saw, 'tree-acre': Acre, 'tree-ask': Ask };
