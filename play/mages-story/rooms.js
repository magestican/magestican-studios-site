


import { KIND, WALK } from './beast.js';
export { KIND };

export const TIDE = { out: 4, warn: 1.7, in: 3 };                            
export const REACH = 90;                                                     
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), near = (a, b, r = REACH) => Math.abs(a - b) <= r;

export const lasts = text => 1 + text.trim().split(/\s+/).length / 2.6;


export class Talk {
  constructor(words) { this.words = words; this.due = []; this.now = null; this.t = 0; this.said = new Set(); }
  say(key, { now = false } = {}) { const l = this.words[key]; if (!l) throw new Error(`no words for ${key}`); this.said.add(key); const all = l.map(([who, text]) => ({ key, who, text })); if (now) { this.due = [...all, ...this.due.filter(x => x.key !== key)]; this.now = null; } else this.due.push(...all); if (!this.now) this.next(); }
  next() { this.now = this.due.shift() || null; this.t = 0; }
  tick(dt) { if (this.now && (this.t += dt) > lasts(this.now.text)) this.next(); }
  get quiet() { return !this.now && !this.due.length; }
  has(key) { return this.now?.key === key || this.due.some(l => l.key === key); }
}

export class Room {
  constructor(id, words, x) { Object.assign(this, { id, talk: new Talk(words), x, age: 0, idle: 0, slips: 0, done: false, held: false, lo: 60, hi: 900, heard: [], times: 0, risk: 0, hurt: 0 }); }
  
  went() { this.idle = 0; }
  get help() { return 0; }
  get pad() { return KIND.edge + KIND.more * Math.min(KIND.most, this.times); }
  get patience() { return KIND.wait + KIND.longer * Math.min(KIND.most, this.times); }
  
  risks(bad, dt) { this.risk = bad ? this.risk + dt : Math.max(0, this.risk - 2 * dt); if (this.risk < this.patience) return false; this.risk = 0; return true; }
  
  hit(x) { this.times++; this.hurt = x; this.risk = 0; }
  
  guide(x) { const w = this.way(x); return w.do === 'free' || this.idle >= [0, 3, 8][Math.max(0, this.help - this.slips)] ? w : { do: 'free' }; }
  tick(dt, x, moves) { this.age += dt; this.idle += dt; this.talk.tick(dt); this.x = x; if (this.times && Math.abs(x - this.hurt) > KIND.on) this.times = 0; return this.act(dt, x, moves) || null; }
  
  hand(x) { if (this.use(x)) { this.went(); return true; } if (this.talk.now) { this.talk.next(); return true; } return false; }
  use() { return false; }
}


class Tide {
  constructor() { this.t = 0; this.n = 0; }
  tick(dt) { this.t += dt; const all = TIDE.out + TIDE.warn + TIDE.in; if (this.t >= all) { this.t -= all; this.n++; } }
  get state() { return this.t < TIDE.out ? 'out' : this.t < TIDE.out + TIDE.warn ? 'warn' : 'in'; }
  get left() { return Math.max(0, TIDE.out + TIDE.warn - this.t); }          
  get mild() { return this.n === 0; }
  
  get level() { const s = this.t - TIDE.out - TIDE.warn; return s < 0 ? 0 : Math.min(1, s / .35, (TIDE.in - s) / .6 + .05); }
}


const BELL = 130;                                                            
export const FLIGHTS = [
  { from: 90, to: 1990, air: [[600, 780], [1260, 1450]] },
  { from: 1990, to: 90, air: [[1390, 1570], [790, 970], [330, 420]] },
  { from: 90, to: 1990, air: [[560, 760], [1160, 1360]], wheels: [130, 660, 1260] },
  { from: 1990, to: 90, wheels: [1950, 1230, 560] },                          
  { from: 90, to: 1990, bells: 1, desks: [650, 1150, 1650] },
  { from: 1990, to: 90, bells: 2, meet: 1040 },
];
const LANDING = 150, CLERK = 90;
const KNOWN = 3;                                                             
export const PUMP = { turn: 1.5, most: 4.6, warn: 1.2, see: .7 };              
export class Stair extends Room {
  static asks = 'breath';
  constructor(words, part = 0) { super('stair', words, 0); this.tide = new Tide(); this.seen = -1; this.enter(part); this.x = this.f.from; this.lo = 60; this.hi = 2020; }
  get f() { return FLIGHTS[this.floor]; }
  get dir() { return Math.sign(this.f.to - this.f.from); }
  
  get ease() { return clamp(this.caught - 1, 0, 5); }
  get bell() { return BELL + 30 * this.ease; }
  get help() { return this.floor % 2; }                                      
  rings = 0;                                                                 
  enter(n) { this.floor = n; this.last = FLIGHTS[n].from; this.caught = 0; this.times = 0; this.risk = 0; this.slips = 0; this.went(); this.bells = []; this.dry = 0; this.turned = null; if (this.f.bells) this.calls(); if (this.seen < n) { this.seen = n; this.talk.say(`stair-${n + 1}`); } }
  
  calls() { const { from, bells, meet } = this.f; this.walks = false; this.bt = 0; this.bells = bells === 1 ? [{ x: from }] : [{ x: from, a: from, b: meet + 50 * -this.dir }, { x: this.f.to, a: this.f.to, b: meet - 50 * -this.dir }]; }
  get wet() { return this.f.bells ? true : this.f.wheels ? this.dry <= 0 : this.tide.state === 'in' && !(this.floor === 0 && this.tide.mild); }
  
  get clear() { return this.f.wheels ? this.dry < PUMP.warn : !!this.f.bells || this.tide.state !== 'out'; }
  
  get level() { return this.f.bells ? 1 : this.f.wheels ? clamp(1 - this.dry / .5, this.dry < PUMP.warn ? .12 : 0, 1) : this.tide.level * (this.floor === 0 && this.tide.mild ? .3 : 1); }
  wheel(x) { return this.f.wheels?.find(w => near(x, w)); }
  use(x) { const w = this.wheel(x); if (!w || this.held || this.lift !== undefined) return false; this.dry = this.floor === KNOWN && w !== this.f.wheels[0] ? PUMP.most : Math.min(PUMP.most, Math.max(0, this.dry) + PUMP.turn); this.turned = { x: w, t: this.age }; return true; }
  
  get airs() { const { from, to, air = [] } = this.f, end = p => p < 1000 ? [0, p + LANDING - 90] : [p - LANDING + 90, 2100]; return [end(from), ...air, ...this.bells.map(b => [b.x - this.bell, b.x + this.bell]), end(to)]; }
  safe(x, pad = 0) { return this.airs.some(([a, b]) => x >= a - pad && x <= b + pad); }
  act(dt, x) {
    if (this.lift !== undefined) { this.lift += dt; this.lo = 60; this.hi = 340; if (this.lift > 8 && this.talk.quiet) this.done = true; return null; }
    if (this.held) { this.fall += dt; if (this.fall > .9) { this.held = false; this.enter(this.floor + 1); return { put: this.f.from }; } return null; }
    if (this.f.wheels) this.dry = Math.max(0, this.dry - dt / (1 + .3 * this.ease)); else if (!this.f.bells) this.tide.tick(dt); else this.carry(dt, x);
    if (this.safe(x)) { this.last = this.f.bells || !this.f.air ? this.f.from : x; }
    if (this.risks(this.wet && !this.safe(x, this.pad), dt)) return this.back(x);      
    if ((this.f.to - x) * this.dir <= 0) {
      if (this.floor < FLIGHTS.length - 1) { this.held = true; this.fall = 0; } else { this.lift = 0; this.talk.say('stair-lift'); this.went(); }
    }
    return null;
  }
  carry(dt, x) {
    const { bells: n, desks, to, meet } = this.f;
    if (!this.walks) { if (near(x, this.bells[0].x, BELL - 20)) { this.walks = true; this.rings++; } return; }
    if (n === 1) {                                                           
      const b = this.bells[0]; b.done ||= []; const desk = desks.find(d => near(b.x, d, 2) && !b.done.includes(d));
      if (desk) { if (!b.wait) this.rings++; b.wait = (b.wait || 0) + dt; if (b.wait > 1.8) { b.done.push(desk); b.wait = 0; this.went(); } return; }
      b.x = b.x + Math.min(CLERK * dt, Math.abs(to - b.x)) * this.dir; return;
    }
    for (const b of this.bells) { b.goal ??= b.b; const d = b.goal - b.x; if (Math.abs(d) > 1) b.x += Math.sign(d) * Math.min(Math.abs(d), CLERK * dt); else if ((b.wait = (b.wait || 0) + dt) > 2.4) { b.wait = 0; b.goal = b.goal === b.a ? b.b : b.a; if (b === this.bells[0]) this.rings++; } }
  }
  back(x) {
    const first = !this.caught++; this.hit(x); this.slips = 9; this.went(); if (first) this.talk.said.has('stair-caught') || this.talk.say('stair-caught', { now: true });
    if (this.f.bells) this.calls();
    if (this.f.wheels && !this.wheel(this.last)) { const by = this.f.wheels.filter(w => this.safe(w)).sort((a, b) => Math.abs(a - this.last) - Math.abs(b - this.last))[0]; if (by !== undefined) this.last = by; }      
    return { put: this.last, bite: !first };
  }
  way(x) {
    if (this.held || this.lift !== undefined) return { do: 'free' };
    const s = this.dir, { to } = this.f;
    if (this.f.bells) {
      if (s * (to - x) < LANDING + 60) return { do: 'go', x: to + 30 * s };
      const [a, b] = this.bells; if (!this.walks) return { do: 'go', x: a.x };
      if (b && near(a.x, b.x, 2 * this.bell - 40)) return { do: 'go', x: b.x };   
      const on = b && near(x, b.x, this.bell) ? b : a; return { do: 'go', x: on.x + 24 * s };
    }
    if (this.f.wheels) {
      const next = this.f.wheels.find(w => s * (w - x) > 40), here = this.wheel(x), stop = next === undefined ? to + 30 * s : next, need = Math.abs(stop - x) / WALK + (next !== undefined && !this.f.air ? 1.3 : .9);
      return here && this.dry < Math.min(need, PUMP.most - PUMP.see) ? { do: 'hand', x: here } : { do: 'go', x: stop };
    }
    const mid = ([a, b]) => s > 0 ? Math.min(b - 40, (a + b) / 2 + 40) : Math.max(a + 40, (a + b) / 2 - 40);
    if (this.wet && this.tide.state === 'in') return { do: 'still' };
    const spots = [...this.f.air.map(mid), to + 30 * s].filter(p => s * (p - x) > 30), time = p => Math.abs(p - x) / WALK + .45, quick = this.floor === 0 && this.tide.mild;
    const far = spots.filter(p => quick || time(p) < this.tide.left).at(-1); return far === undefined ? { do: 'still' } : { do: 'go', x: far };
  }
}


export const SCALES = 760, SILL = 1600, SHUT = 1800;
export const THINGS = { collar: { x: 230, w: 1, gap: 1150 }, boot: { x: 170, w: 3, gap: 1370 }, umbrella: { x: 330, w: 2, gap: 1040 }, buttons: { x: 490, w: 4, gap: 1260 }, glove: { x: 190, w: 1, gap: 930 }, iron: { x: 340, w: 4, gap: 1480 }, flute: { x: 480, w: 2, gap: 930 }, key: { w: 5, gap: SILL } };
const ROUNDS = [['collar'], ['boot', 'umbrella', 'buttons'], ['glove', 'iron', 'flute'], ['umbrella', 'boot'], ['key']], CALLERS = 3, KEY = 4;      
export class Office extends Room {
  static asks = 'weight';
  constructor(words) { super('office', words, 90); this.hi = SHUT; this.round = -1; this.at = {}; this.weighed = new Set(); this.more(); this.talk.say('office-in'); }
  get help() { return [0, 1, 2, 1, 2, 2][Math.max(0, this.round)]; }
  get clear() { return false; }
  get things() { return ROUNDS[Math.min(KEY, this.round)]; }
  
  get quick() { return this.round > 0 && this.round < CALLERS; }
  
  get load() { return Object.keys(this.at).filter(n => this.at[n] === 'hand'); }
  weigh() { for (const n of this.load) if (!this.weighed.has(n)) { this.weighed.add(n); this.passed = this.age; } }
  
  get asked() { return this.round === CALLERS ? this.things.find(n => this.at[n] !== 'given') : null; }
  get carries() { return Object.keys(this.at).find(n => this.at[n] === 'hand') || null; }
  get onScales() { return Object.keys(this.at).find(n => this.at[n] === 'scales') || null; }
  
  get gaps() {
    if (this.round === CALLERS || this.round > KEY) return []; const all = {};
    for (const n of this.things) if (this.at[n] !== 'gap') { const g = all[THINGS[n].gap] ||= { x: THINGS[n].gap, w: 0, for: [] }; g.w += THINGS[n].w; g.for.push(n); } return Object.values(all);
  }
  more() { this.round++; if (this.round <= KEY && this.round !== CALLERS) for (const n of this.things) this.at[n] = n === 'key' ? 'hand' : 'bench'; if (this.round === CALLERS) this.talk.say('office-lady'); this.weighed.clear(); this.went(); }
  use(x) {
    const has = this.carries;
    if (this.round > KEY) { if (near(x, SILL) && !this.post && this.talk.due.length + !!this.talk.now <= 1) { this.post = true; this.at.key = 'belt'; this.talk.say('office-post'); return true; } return false; }
    if (this.round === CALLERS) {
      if (has && near(x, SILL)) { if (has !== this.asked) { this.no('office-asked'); return true; } this.at[has] = 'given'; this.slips = 0; this.talk.say(has === 'boot' ? 'office-belt' : 'office-hopper', { now: true }); if (!this.asked) this.more(); return true; }
      const all = Object.keys(this.at).filter(n => near(x, THINGS[n].gap, 64) && this.at[n] === 'gap').sort((a, b) => Math.abs(THINGS[a].gap - x) - Math.abs(THINGS[b].gap - x));
      if (has) { if (!near(x, THINGS[has].gap, 64)) return false; this.at[has] = 'gap'; return true; } if (!all.length) return false; this.at[all[0]] = 'hand'; return true;
    }
    if (has) {
      if (near(x, SCALES)) { if (this.quick) { this.weigh(); return true; } this.at[has] = 'scales'; this.weighed.add(has); if (has === 'key') this.talk.say('office-heavy', { now: true }); return true; }
      const g = this.gaps.filter(g => near(x, g.x, 64)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!g) return false;
      if (!this.weighed.has(has)) { this.no('office-unweighed'); return true; } if (!g.for.includes(has)) { this.no('office-wrong'); return true; }
      this.slips = 0; this.load.filter(n => g.for.includes(n)).forEach((n, i) => { this.at[n] = 'gap'; this.talk.say(n === 'key' ? 'office-fits' : `office-${n}`, { now: !i }); });      
      if (this.things.every(n => this.at[n] === 'gap')) { if (this.round === 1) { this.talk.say('office-street'); this.talk.say('office-two'); } this.more(); if (this.round > KEY) this.at.key = 'sill'; } return true;
    }
    if (this.onScales && near(x, SCALES)) { this.at[this.onScales] = 'hand'; return true; }
    const n = this.onScales ? null : this.things.filter(n => this.at[n] === 'bench' && near(x, THINGS[n].x, 80)).sort((a, b) => Math.abs(THINGS[a].x - x) - Math.abs(THINGS[b].x - x))[0]; if (!n) return false;
    for (const m of this.quick ? this.things : [n]) if (this.at[m] === 'bench') this.at[m] = 'hand'; return true;
  }
  no(key) { this.slips = 9; this.wrong = this.age; if (!this.talk.has(key)) this.talk.say(key, { now: true }); }
  act(dt, x) { if (this.quick && near(x, SCALES, 40)) this.weigh(); if (this.post && x >= SHUT - 40 && this.talk.quiet) this.done = true; return null; }
  way(x) {
    const has = this.carries; if (this.round > KEY) return this.post ? { do: 'go', x: SHUT } : this.talk.due.length + !!this.talk.now <= 1 ? { do: 'hand', x: SILL } : { do: 'go', x: SILL };
    if (this.asked) return { do: 'hand', x: has === this.asked ? SILL : THINGS[has || this.asked].gap };
    if (this.onScales) return { do: 'hand', x: SCALES };
    if (!has) return { do: 'hand', x: THINGS[this.things.find(n => this.at[n] === 'bench')].x };
    return { do: 'hand', x: this.quick || this.weighed.has(has) ? THINGS[has].gap : SCALES };
  }
}


export const POST = {
  dry: [[0, 260], [740, 1240], [1720, 1840], [2320, 2560], [3040, 3160], [3640, 3900], [4380, 4500], [4980, 5220], [5660, 6460]], end: 6460,
  houses: [
    { ends: 1220, sign: 'fish', panes: [[880, 'moon'], [1090, 'fish']] },
    { ends: 2540, sign: 'bell', panes: [[1480, 'cup'], [2080, 'bell'], [2440, 'feather']] },
    { ends: 3880, sign: 'snail', knocks: 3, panes: [[2800, 'feather'], [3390, 'snail'], [3780, 'cup']] },      
    { ends: 5200, sign: 'star', wet: true, panes: [[4540, 'cup'], [4670, 'star'], [4800, 'moon']] },           
    { ends: 6360, sign: 'leaf', panes: [[5740, 'cup'], [5900, 'moon'], [6060, 'leaf'], [6220, 'feather']], lamp: 1.9 },
  ],
};
export class Post extends Room {
  static asks = 'sign';
  constructor(words, house = 0) { super('post', words, house ? POST.houses[house - 1].ends : 90); this.tide = new Tide(); this.house = house; this.caught = 0; this.last = this.x; this.shake = 0; this.wrongs = new Set(); this.talk.say('post-in'); }
  get h() { return POST.houses[this.house]; }
  get hi() { return this.h?.ends ?? POST.end - 40; } set hi(v) {}
  get help() { return this.h?.knocks || this.h?.wet ? 0 : Math.min(2, this.house); }
  get clear() { return this.tide.state !== 'out'; }
  get airs() { return POST.dry; }
  get letters() { return POST.houses.slice(this.house).map(h => h.sign); }
  safe(x, pad = 0) { return POST.dry.some(([a, b]) => x >= a - pad && x <= b + pad); }
  
  get lit() { const { panes, lamp } = POST.houses.at(-1), n = panes.length - 1, i = Math.floor(this.age / lamp) % (2 * n); return i <= n ? i : 2 * n - i; }
  shows(house, i) { const h = POST.houses[house]; return house < this.house || (h.wet ? this.tide.state === 'in' : !h.lamp || (this.house === house && this.lit === i)); }
  use(x) {
    if (!this.h || this.held) return false; const i = this.h.panes.findIndex(p => near(x, p[0], 62)); if (i < 0) return false; const [, sign] = this.h.panes[i];
    this.knock = { x: this.h.panes[i][0], t: this.age };
    if (this.h.lamp && !this.shows(this.house, i)) { this.slips = 9; if (!this.talk.has('post-dark')) this.talk.say('post-dark', { now: true }); return true; }
    if (sign !== this.h.sign) { this.slips = 9; if (!this.talk.has(`post-${sign}`)) this.talk.say(`post-${sign}`, { now: true }); return true; }
    if (this.h.knocks && (this.knocks = (this.knocks || 0) + 1) < this.h.knocks) { if (!this.talk.said.has('post-coming')) this.talk.say('post-coming', { now: true }); return true; }
    this.talk.say(`post-${sign}`, { now: true }); this.slips = 0; this.caught = 0; this.knocks = 0; this.saw = false; this.house++; if (!this.h) this.talk.say('post-out'); return true;
  }
  act(dt, x) {
    if (this.held) { this.shake += dt; if (this.shake > 1.2) this.held = false; return null; }
    this.tide.tick(dt); if (this.h?.wet && this.tide.state === 'in' && near(x, 4440, 160)) this.saw = true; if (this.safe(x)) this.last = x;
    if (this.risks(this.tide.state === 'in' && !this.safe(x, this.pad), dt)) { const first = !this.caught++; this.hit(x); this.slips = 9; this.went(); this.held = true; this.shake = 0; if (!this.talk.has('post-wet')) this.talk.say('post-wet', { now: true }); return { put: this.last, bite: !first }; }
    if (!this.h && x >= POST.end - 100 && this.talk.quiet) this.done = true; return null;
  }
  way(x) {
    if (this.held) return { do: 'still' }; const goal = !this.h ? POST.end - 60 : this.h.wet && !this.saw ? 4450 : this.h.panes.find(p => p[1] === this.h.sign)[0], more = .6 * Math.max(0, (this.h?.knocks || 0) - (this.knocks || 0)), left = this.tide.left;
    if (near(x, goal, 40) && this.h && goal !== 4450 && (this.tide.left > .3 || this.safe(x))) return this.h.lamp && this.h.panes[this.lit][1] !== 'leaf' ? { do: 'still' } : { do: 'hand', x: goal };
    if (this.tide.state === 'in' && !this.safe(goal)) return { do: 'still' };
    const s = Math.sign(goal - x), onto = POST.dry.map(([a, b]) => clamp(goal, a + 40, b - 40)).filter(p => s * (p - x) > 20 && s * (goal - p) >= 0), here = POST.dry.find(([a, b]) => x >= a && x <= b);
    if (here && goal >= here[0] && goal <= here[1]) return { do: 'go', x: goal };
    const ok = p => Math.abs(p - x) / WALK + .45 < left, edge = p => POST.dry.map(([a, b]) => s > 0 ? a + 30 : b - 30).filter(e => s * (e - p) >= 0).sort((a, b) => s * (a - b))[0];
    if (!this.safe(goal) && this.tide.state !== 'in' && Math.abs(goal - x) / WALK + .6 + more + Math.abs(edge(goal) - goal) / WALK < left) return { do: 'go', x: goal };       
    const next = POST.dry.map(([a, b]) => s > 0 ? a + 40 : b - 40).filter(p => s * (p - x) > 20).sort((a, b) => s * (a - b)).filter(p => s * (goal - p) > 0 || !this.safe(goal) && !here);
    const far = [...onto, ...next].filter(ok).sort((a, b) => s * (b - a))[0]; if (far !== undefined && this.tide.state !== 'in') return { do: 'go', x: far };
    return here ? { do: 'still' } : { do: 'go', x: edge(x) ?? x };
  }
}


export const DARK = { lights: 14, street: 6, still: 3, hers: 420, door: 960 };
export class Dark extends Room {
  constructor(words) { super('dark', words, 150); this.t = 0; this.state = 'talk'; this.hi = DARK.hers + 60; this.talk.say('dark-in'); }
  get clear() { return true; }
  
  get out() { return this.state === 'talk' ? 0 : this.state === 'street' ? Math.min(DARK.lights, Math.floor(this.t / DARK.street * DARK.lights)) : DARK.lights; }
  get lamp() { return !['nothing', 'door'].includes(this.state); }
  to(s) { this.state = s; this.t = 0; this.went(); }
  act(dt, x) {
    this.t += dt;
    if (this.state === 'talk' && this.talk.quiet) this.to('street');
    else if (this.state === 'street' && this.t > DARK.street + .6) this.to('paper');
    else if (this.state === 'nothing' && this.t > DARK.still) { this.to('door'); this.hi = DARK.door + 40; }
    else if (this.state === 'door' && x > DARK.door - 60) { if (!this.read) { this.read = true; this.talk.say('dark-receipt'); } else if (this.talk.quiet) this.done = true; }
    return null;
  }
  use(x) { if (this.state !== 'paper' || !near(x, DARK.hers)) return false; this.to('nothing'); return true; }
  
  way() { return this.state === 'paper' ? { do: 'hand', x: DARK.hers } : this.state === 'door' ? { do: 'go', x: DARK.door } : { do: 'free' }; }
}

export const ORDER = ['stair', 'office', 'post', 'light', 'dark'];           
export const ROOMS = { stair: Stair, office: Office, post: Post, dark: Dark };
