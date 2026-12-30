
import { Place, near } from './place.js';
const close = (list, x, reach) => list.filter(o => near(x, o.x, reach)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];



export const YARD = { gates: [620, 1240, 1990, 2370, 3420], mid: 2180, tap: 1700, trough: 2800, hens: 2990, end: 3800, post: 46, reach: 115 };
const SPOTS = [...YARD.gates.map((x, i) => ({ id: i, x })), { id: 'mid', x: YARD.mid }], [, , A, B] = YARD.gates;
export class Backyard extends Place {
  static asks = 'reusing'; static says = ['yard-in', 'yard-one', 'yard-two', 'yard-who', 'yard-tap', 'yard-hens', 'yard-out', 'yard-far', 'yard-full'];
  constructor(words) { super('wing-yard', words, { end: YARD.end, tells: [[720, 'yard-two'], [1480, 'yard-tap']] }); this.string = 'hand'; this.long = false; this.bucket = 'tap'; this.talk.say('yard-in'); }
  get help() { return this.x < 1480 ? 0 : this.x < 2600 ? 1 : 2; }
  
  tied(i) { return this.string === i || this.string === 'mid' && (i === 2 || i === 3); }
  get lo() { return Math.max(60, ...YARD.gates.filter((g, i) => !this.tied(i) && g < this.x).map(g => g + YARD.post)); } set lo(v) {}
  get hi() { return Math.min(YARD.end, this.bucket === 'done' ? YARD.end : YARD.hens - 60, ...YARD.gates.filter((g, i) => !this.tied(i) && g >= this.x).map(g => g - YARD.post)); } set hi(v) {}
  
  use(x) {
    const it = close([...SPOTS, { id: 'tap', x: YARD.tap }, { id: 'trough', x: YARD.trough }], x, YARD.reach); if (!it) return false;
    if (it.id === 'tap') { if (this.bucket === 'done') return false; this.bucket = this.bucket === 'tap' ? 'hand' : 'tap'; this.heard.push('step'); return true; }
    if (it.id === 'trough') { if (this.bucket !== 'hand') return false; this.bucket = 'done'; this.fed = this.age; this.heard.push('light'); this.slips = 0; this.once('yard-hens', { now: true }); return true; }
    if (this.bucket === 'hand') { this.no('yard-full'); return true; } if (this.string === it.id) { this.string = 'hand'; this.long = true; this.swung = this.age; this.heard.push('gate'); return true; } if (this.string !== 'hand' && !this.long) { this.no('yard-far'); return true; }
    this.string = it.id; this.swung = this.age; this.slips = 0; this.heard.push('gate'); const say = { 0: 'yard-one', 1: 'yard-who', 4: 'yard-out' }[it.id]; if (say) this.once(say); return true;
  }
  
  pass(x, to) {
    const m = Math.sign(to - x), shut = YARD.gates.filter((g, i) => !this.tied(i) && (g - x) * m > 0 && (to - g) * m > 0).sort((a, b) => (a - b) * m)[0]; if (shut === undefined) return { do: 'go', x: to }; if (this.string === 'hand' || this.long) return { do: 'hand', x: shut - 50 * m };
    return this.fetch(m);
  }
  
  fetch(m) { const s = SPOTS.find(s => s.id === this.string); return { do: 'hand', x: s.id === 'mid' ? s.x : s.x + 50 * m }; }
  way(x) {
    if (this.bucket === 'done') return this.pass(x, YARD.end); if (this.string === 'mid') return { do: 'hand', x: this.bucket === 'tap' ? YARD.tap : YARD.trough }; if (this.bucket === 'hand') return { do: 'hand', x: YARD.tap };
    if (x > A && x < B) return this.string === 'hand' || this.long ? { do: 'hand', x: YARD.mid } : this.fetch(this.string === 2 ? 1 : -1); return this.pass(x, YARD.mid);
  }
}



export const DRAWER = {
  slips: .5, turns: 1.3, far: 200, end: 4740, wall: 140,
  parts: [{ from: 0, gaps: [400, 700], at: 1, gate: 960 }, { from: 1040, gaps: [1200, 1420, 1640, 1860, 2080], at: 2, gate: 2320 }, { from: 2400, gaps: [2580, 2800, 3020, 3240], at: 1, gate: 3460, shy: true }, { from: 3540, gaps: [3700, 3920, 4140, 4360], at: 0, gate: 4640, back: true }],      
};
export class Drawer extends Place {
  static asks = 'cornering'; static says = ['drawer-in', 'drawer-one', 'drawer-two', 'drawer-who', 'drawer-three', 'drawer-last', 'drawer-back', 'drawer-out', 'drawer-hit'];
  constructor(words) { super('wing-drawer', words, { end: DRAWER.end, tells: [[DRAWER.parts[1].from, 'drawer-two'], [DRAWER.parts[2].from, 'drawer-three'], [DRAWER.parts[3].from, 'drawer-last']] }); this.face = 1; this.old = 90; this.enter(0); this.talk.say('drawer-in'); }
  enter(n) { this.part = n; this.shut = new Set(); this.at = this.now?.at; this.was = null; this.away = 0; this.rides = false; }
  
  get backed() { return this.x >= this.hi - DRAWER.wall && this.face < 0; }
  catch(x) { this.got = { x, at: this.age }; this.slips = 0; this.heard.push('light'); const say = ['drawer-one', 'drawer-who', null, 'drawer-out'][this.part]; if (say) this.talk.say(say, { now: true }); this.enter(this.part + 1); return true; }
  get now() { return DRAWER.parts[this.part]; }
  get hi() { return this.now ? this.now.gate - 60 : DRAWER.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.part; }
  get round() { return this.part; }
  
  get free() { return this.now.gaps.map((x, i) => ({ x, i })).filter(g => g.i !== this.at && !this.shut.has(g.i)); }
  get slipping() { return this.was !== null && this.age - this.was.t < DRAWER.slips; }
  
  slip(x) { const to = this.free.sort((a, b) => Math.abs(b.x - x) - Math.abs(a.x - x))[0]; if (!to) return false; this.was = { i: this.at, t: this.age }; this.at = to.i; this.away = 0; this.heard.push('step'); return true; }
  use(x) {
    if (this.rides) { if (this.backed) return this.catch(x - 60); this.no('drawer-back'); return true; }
    const g = this.now && close(this.now.gaps.map((x, i) => ({ x, i })).filter(g => !this.shut.has(g.i)), x); if (!g) return false; if (g.i !== this.at) { const side = Math.sign(g.i - this.at); for (const o of this.part ? this.free : [g]) if (Math.sign(o.i - this.at) === side) this.shut.add(o.i);  this.shutAt = this.age; this.heard.push('gate'); return true; }
    if (this.slip(x)) { this.no('drawer-hit'); return true; } if (!this.now.back) return this.catch(g.x);
    this.shut.add(g.i); this.at = -1; this.rides = true; this.jumped = this.age; this.slips = 9; this.heard.push('step'); this.talk.say('drawer-back', { now: true }); return true;
  }
  live(dt, x, moves) {
    if (moves && x !== this.old) this.face = Math.sign(x - this.old); this.old = x; if (!this.now?.shy || x < this.now.from) return null; const d = this.now.gaps[this.at] - x; this.away = d * this.face < 0 && Math.abs(d) > DRAWER.far ? this.away + dt : 0;
    if (this.away >= DRAWER.turns) this.slip(x); return null;
  }
  way(x) { if (!this.now) return { do: 'go', x: DRAWER.end }; if (x < this.now.from) return { do: 'go', x: this.now.from + 60 }; if (this.rides) return this.backed ? { do: 'hand', x } : { do: 'go', x: this.x >= this.hi - 60 ? x - 60 : this.hi }; const g = this.free.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; return { do: 'hand', x: g ? g.x : this.now.gaps[this.at] }; }
}



export const BLINK = { s: .28, l: .9, gap: .34, rest: 1.25 };
export const period = beat => [...beat].reduce((t, c) => t + BLINK[c] + BLINK.gap, 0) - BLINK.gap + BLINK.rest;

export const lit = (beat, t) => { t %= period(beat); for (const c of beat) { if (t < BLINK[c]) return true; t -= BLINK[c] + BLINK.gap; if (t < 0) return false; } return false; };
export const JARS = {
  end: 4660,
  rounds: [
    { from: 0, gate: 1000, reeds: [{ x: 460, beat: 'ss' }, { x: 720, beat: 'll' }], flies: ['ll', 'ss'] },
    { from: 1080, gate: 2060, reeds: [{ x: 1300, beat: 'sl' }, { x: 1540, beat: 'lll' }, { x: 1780, beat: 'ls' }], flies: ['ls', 'sl', 'lll'] },
    { from: 2140, gate: 3300, reeds: [{ x: 2320, beat: 'ssl' }, { x: 2560, beat: 'lsl' }, { x: 2800, beat: 'sss' }, { x: 3040, beat: 'lls' }], flies: ['lsl', 'sss', 'lls', 'ssl'] },
    { from: 3380, gate: 4540, reeds: [{ x: 3560, beat: 'sl' }, { x: 3800, beat: 'lls' }, { x: 4040, beat: 'sss' }, { x: 4280, beat: 'lsl' }], flies: ['sss', 'lls', 'lsl', 'sl'], sits: true },      
  ],
};

const HOME = 2;
export class Jars extends Place {
  static asks = 'rhythm'; static says = ['jars-in', 'jars-one', 'jars-two', 'jars-who', 'jars-four', 'jars-wrong', 'jars-out', 'jars-hit'];
  constructor(words) { super('wing-jars', words, { end: JARS.end, tells: [[JARS.rounds[1].from, 'jars-two'], [JARS.rounds[2].from, 'jars-four'], [JARS.rounds[3].from, 'jars-wrong']] }); this.round = 0; this.n = 0; this.holds = null; this.on = [...JARS.rounds[3].flies]; this.home = new Set(); this.talk.say('jars-in'); }
  get now() { return JARS.rounds[this.round]; }
  get hi() { return this.now ? this.now.gate - 60 : JARS.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.round; }
  
  get beat() { return this.now?.sits ? this.holds : this.now?.flies[this.n]; }
  
  swap(r) {
    const i = this.now.reeds.indexOf(r), was = this.on[i]; if (!this.holds) { if (was === r.beat) { this.no('jars-wrong'); return true; } this.holds = was; this.on[i] = null; this.heard.push('step'); return true; }
    if (this.holds !== r.beat) { this.no('jars-hit'); return true; } this.holds = null; this.now.reeds.forEach((o, i) => { this.on[i] = o.beat; this.home.add(o.x); }); this.sat = { x: r.x, at: this.age }; this.slips = 0; this.heard.push('light');      
    this.round++; this.talk.say('jars-out', { now: true }); this.heard.push('gate'); return true;
  }
  
  use(x) {
    const r = this.now && !this.talk.now && close(this.now.reeds.filter(r => !this.home.has(r.x)), x); if (!r) return false; if (this.now.sits) return this.swap(r); if (r.beat !== this.beat) { this.no('jars-hit'); return true; }
    this.home.add(r.x); this.sat = { x: r.x, at: this.age }; this.slips = 0; this.heard.push('light'); if (++this.n < HOME) return true; this.n = 0; for (const o of this.now.reeds) this.home.add(o.x); const say = ['jars-one', 'jars-who'][this.round++]; if (say) this.talk.say(say, { now: true }); this.heard.push('gate'); return true;
  }
  way(x) { if (!this.now) return { do: 'go', x: JARS.end }; if (x < this.now.from) return { do: 'go', x: this.now.from + 60 }; const { x: to } = this.now.reeds.find((r, i) => this.beat ? r.beat === this.beat : this.on[i] !== r.beat); return !this.talk.now ? { do: 'hand', x: to } : near(x, to, 20) ? { do: 'still' } : { do: 'go', x: to }; }
}
export const ORDER = ['wing-yard', 'wing-drawer', 'wing-jars', 'light'];
export const ROOMS = { 'wing-yard': Backyard, 'wing-drawer': Drawer, 'wing-jars': Jars };
