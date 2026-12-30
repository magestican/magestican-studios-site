
import { Place, near } from './place.js';



const row = (from, n) => Array.from({ length: n }, (_, i) => from + 190 * i);
export const SHIFT = {
  speed: 75, opens: 1.3, end: 4820,
  rounds: [{ from: 0, gate: 1000, doors: row(420, 3), men: [[700, 1]] }, { from: 1080, gate: 2200, doors: row(1260, 5), men: [[1700, 1]] }, { from: 2280, gate: 3300, doors: row(2380, 5), men: [[2600, -1], [2960, 1]] }, { from: 3380, gate: 4540, doors: row(3560, 5), men: [[4320, -1]], warm: 3560 }],      
};

export const PUSH = [1, 2, 3, 3];
export class Shift extends Place {
  static asks = 'outrunning'; static says = ['shift-in', 'shift-one', 'shift-five', 'shift-sold', 'shift-men', 'shift-bread', 'shift-hot', 'shift-out'];
  constructor(words) { super('moon-shift', words, { end: SHIFT.end, tells: [[SHIFT.rounds[1].from, 'shift-five'], [SHIFT.rounds[2].from, 'shift-men'], [SHIFT.rounds[3].from, 'shift-bread']] }); this.round = 0; this.asleep = new Map(); this.enter(); this.talk.say('shift-in'); }
  enter() { const n = this.now; this.shut = new Set(n?.warm ? [n.warm] : []); this.men = (n?.men || []).map(([x, way]) => ({ x, way, at: null, t: 0 })); }
  get now() { return SHIFT.rounds[this.round]; }
  get hi() { return this.now ? this.now.gate - 60 : SHIFT.end; } set hi(v) {}
  get help() { return this.round; }
  
  get left() { return this.now ? this.now.doors.filter(d => (d === this.now.warm) === this.shut.has(d)).length : 0; }
  use(x) { const d = this.now?.doors.find(d => near(x, d) && (d === this.now.warm || !this.shut.has(d))); if (!d) return false; if (d === this.now.warm) { this.no('shift-hot'); return true; } for (const o of this.now.doors.filter(o => o !== this.now.warm && !this.shut.has(o)).sort((a, b) => Math.abs(a - d) - Math.abs(b - d)).slice(0, PUSH[this.round])) this.shut.add(o); this.heard.push('gate'); return true; }
  live(dt, x) {
    if (!this.now || x < this.now.from) return null; const { doors } = this.now;
    if (!this.left) { this.asleep.set(this.round, this.men.map(m => m.x)); this.heard.push('hush'); const say = ['shift-one', 'shift-sold', null, 'shift-out'][this.round]; if (say) this.talk.say(say, { now: true }); this.round++; this.slips = 0; this.went(); this.enter(); return null; }
    for (const m of this.men) {
      if (m.at !== null) { if ((m.t += dt) >= SHIFT.opens) { this.shut.delete(m.at); m.at = null; } continue; }
      const was = m.x; m.x += m.way * SHIFT.speed * dt; const d = doors.find(d => (d - was) * (d - m.x) <= 0 && this.shut.has(d)); if (d) { m.at = d; m.t = 0; }
      if (m.x > doors.at(-1) + 30) m.way = -1; if (m.x < doors[0] - 30) m.way = 1;
    }
    return null;
  }
  way(x) {
    if (!this.now) return { do: 'go', x: SHIFT.end }; const { from, doors, warm } = this.now; if (x < from + 30) return { do: 'go', x: from + 60 }; if (this.shut.has(warm)) return { do: 'still' };      
    const open = doors.filter(d => d !== warm && !this.shut.has(d)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; return open === undefined ? { do: 'still' } : { do: 'hand', x: open };
  }
}


export const BEDS = {
  first: 240, apart: 270, wide: 220, comes: 1.5, stays: 4, passes: 1.8, off: 1.2, sleep: 6, warn: 1.7, end: 3480,
  kinds: ['near', 'near', 'near', 'far', 'far', 'far', 'pass', 'pass', 'pass', 'pass'],
  rings: [1, 1, 1, 2, 1, 0, 1, 1, 0, 0],                                     
};
export class Beds extends Place {
  static asks = 'stepping over'; static says = ['beds-in', 'beds-two', 'beds-who', 'beds-pass', 'beds-out', 'beds-hit'];
  constructor(words) { super('moon-beds', words, { end: BEDS.end, start: BEDS.first }); this.on = 0; this.rung = 0; this.t = 0; this.quiet = 0; this.talk.say('beds-in'); }
  
  get kind() { return BEDS.kinds[this.on]; }
  get mid() { return BEDS.first + BEDS.apart * this.on; }
  get edge() { return this.mid + BEDS.wide / 2 - 10; }
  get lo() { return this.mid - BEDS.wide / 2 + 20; } set lo(v) {}
  get hi() { return !this.kind ? BEDS.end : this.near ? this.edge + 60 : this.edge; } set hi(v) {}
  get open() { return !this.kind; }
  get help() { return this.on < 3 ? 0 : this.on < 6 ? 1 : 2; }
  get clear() { return this.near || this.sink > 0; }
  get needs() { return Math.max(1, BEDS.rings[this.on]); }
  
  get alone() { return BEDS.rings[this.on] === 0; }
  
  get drift() { return this.where ?? 0; }
  get near() { return !!this.kind && this.drift >= .94 && this.drift <= 1.06; }
  
  get sink() { return Math.max(0, (this.quiet - BEDS.sleep - this.times) / BEDS.warn); }
  use() {
    if (!this.kind) return false; if (this.drift > 1.06) this.where = 2 - this.where; else if (this.rung >= this.needs) return false; else this.rung++;      
    this.t = 0; this.heard.push('desk-bell'); return true;
  }
  lie() { this.rung = this.alone ? 1 : 0; this.where = 0; this.t = 0; this.quiet = 0; }
  live(dt, x) {
    if (!this.kind) return null; if (x > this.edge) { this.on++; this.lie(); this.slips = 0; this.went(); const say = { 3: 'beds-two', 6: 'beds-who', 10: 'beds-out' }[this.on]; if (say) this.talk.say(say, { now: true }); if (this.on === 6) this.talk.say('beds-pass'); return null; }
    const w = this.where ?? 0, all = this.rung / this.needs;
    if (this.rung && w < all) this.where = Math.min(all, w + dt / BEDS.comes / this.needs);
    else if (w >= 1) { this.t += dt; const stays = this.kind === 'pass' ? BEDS.passes : BEDS.stays; if (this.kind === 'pass') this.where = 1 + .06 * Math.min(1, this.t / stays); if (this.t > stays) { this.where = w + dt / BEDS.off; if (this.where >= 2) { this.rung = this.alone ? 1 : 0; this.where = 0; this.t = 0; this.slips = 9; } } }
    if (!this.talk.quiet) { this.quiet = 0; return null; } this.quiet += dt; if (this.sink < 1) return null; this.lie(); return this.strike(this.mid, 'beds-hit');
  }
  way(x) {
    if (this.held) return { do: 'still' }; if (!this.kind) return { do: 'go', x: BEDS.end }; if (this.near) return { do: 'go', x: this.edge + 40 }; const at = this.edge - 30;
    return this.rung < this.needs || this.drift > 1.06 ? { do: 'hand', x: at } : Math.abs(x - at) < 30 ? { do: 'still' } : { do: 'go', x: at };
  }
}



export const TALE = {
  raft: [640, 1080], span: 1120, speed: 78, end: 1700,
  parts: [
    { drifts: [['key', -1], ['leaf', -1], ['fir', -1]], tells: ['key', 'fir', 'leaf'] },
    { drifts: [['crown', -1], ['limb', -1], ['ship', -1], ['coat', -1]], tells: ['limb', 'coat'] },
    { drifts: [['wolf', 1], ['ship', -1], ['crown', 1], ['gate', -1]], tells: ['wolf', 'gate'] },
  ],
};
const ASK = { key: 'ask-key', fir: 'ask-tree', leaf: 'ask-leaf', limb: 'ask-arm', coat: 'ask-coat', wolf: 'ask-wolf', gate: 'ask-gate' };
const TOLD = { key: 'told-key', fir: 'told-tree', leaf: 'told-leaf', limb: 'told-arm', coat: 'told-coat', wolf: 'told-wolf', gate: 'told-gate' };
export class Tale extends Place {
  static asks = 'telling'; static says = ['story-in', ...Object.values(ASK), ...Object.values(TOLD), 'story-wrong'];
  constructor(words) { super('moon-story', words, { end: TALE.end, start: 700 }); this.part = 0; this.told = 0; this.row = []; this.enter(); this.talk.say('story-in'); this.talk.say(ASK.key); }
  get now() { return TALE.parts[this.part]; }
  get lo() { return TALE.raft[0]; } set lo(v) {}
  get hi() { return this.now ? TALE.raft[1] : TALE.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.part; }
  get next() { return this.now?.tells[this.told]; }
  enter() { const all = this.now?.drifts || [], [a, b] = TALE.raft, mid = (a + b) / 2, gap = TALE.span / Math.max(4, all.length); this.drifts = all.map(([name, m], i) => ({ name, m, x: mid - m * (160 + gap * i) })); }
  use(x) {
    const d = this.drifts.filter(d => near(x, d.x)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!d) return false; const ask = ASK[this.next];
    if (d.name !== this.next) { this.no('story-wrong'); if (!this.talk.has(ask)) this.talk.say(ask); return true; }
    this.drifts.splice(this.drifts.indexOf(d), 1); this.row.push(d.name); this.taken = { ...d, t: this.age }; this.slips = 0; this.heard.push('light'); this.talk.say(TOLD[d.name], { now: true });
    if (++this.told >= this.now.tells.length) { this.part++; this.told = 0; this.enter(); } if (this.next) this.talk.say(ASK[this.next]); return true;
  }
  live(dt) { const [a, b] = TALE.raft, mid = (a + b) / 2, half = TALE.span / 2; for (const d of this.drifts) { d.x += d.m * TALE.speed * dt; if (d.m * (d.x - mid) > half) d.x -= d.m * TALE.span; } return null; }
  way(x) {
    if (!this.now) return { do: 'go', x: TALE.end }; const d = this.drifts.find(d => d.name === this.next), [a, b] = TALE.raft, to = d.x + d.m * TALE.speed * .3; if (to < a - 60 || to > b + 60) return { do: 'still' };
    return { do: 'hand', x: Math.min(b, Math.max(a, to)) };
  }
}
export const ORDER = ['moon-shift', 'moon-beds', 'moon-story', 'light'];
export const ROOMS = { 'moon-shift': Shift, 'moon-beds': Beds, 'moon-story': Tale };
