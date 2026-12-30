
import { Place, clamp, near } from './place.js';



export const WHO = ['lift', 'hold', 'crouch'];
export const TRENCH = {
  walks: 230, end: 4560,
  parts: [
    { from: 0, gate: 1320, wait: [420, 610, 800], jobs: [{ x: 1140, who: 'lift' }] },
    { from: 1400, gate: 2720, wait: [1580, 1770, 1960], jobs: [{ x: 2260, who: 'lift' }, { x: 2540, who: 'hold' }] },
    { from: 2800, gate: 4300, wait: [2980, 3170, 3360], jobs: [{ x: 3640, who: 'lift' }, { x: 3880, who: 'hold' }, { x: 4120, who: 'crouch' }] },
  ],
};
export class Trench extends Place {
  static asks = 'sharing'; static says = ['trench-in', 'trench-lift', 'trench-hold', 'trench-three', 'trench-out', 'trench-wrong', 'trench-alone'];
  constructor(words) { super('rib-trench', words, { end: TRENCH.end, tells: [[TRENCH.parts[1].from, 'trench-hold'], [TRENCH.parts[2].from, 'trench-three']] }); this.part = 0; this.at = {}; this.over = []; this.knows = new Set(); this.enter(); WHO.forEach((w, i) => { this.at[w] = this.to[w]; }); this.talk.say('trench-in'); }
  get now() { return TRENCH.parts[this.part]; }
  
  get hi() { const j = this.now?.jobs.find(j => !this.done1.has(j.who)); return j ? j.x + 40 : TRENCH.end; } set hi(v) {}
  get help() { return this.part; }
  
  enter() { this.with = null; this.done1 = new Map(); this.to = Object.fromEntries(WHO.map((w, i) => [w, this.now ? this.now.wait[i] : TRENCH.end - 60 - 150 * i])); }
  
  does(who, x) {
    this.done1.set(who, x); this.to[who] = x; if (this.with === who) this.with = null; this.heard.push('gate'); if (this.done1.size < this.now.jobs.length) return;
    for (const j of this.now.jobs) this.knows.add(j.who); this.over.push(this.part); this.part++; const say = ['trench-lift', null, 'trench-out'][this.part - 1]; if (say) this.talk.say(say, { now: true }); this.freed = this.age; this.later = 1.2;
  }
  
  works(who) { return this.done1.has(who); }
  use(x) {
    if (!this.now) return false; const job = this.now.jobs.find(j => near(x, j.x) && !this.done1.has(j.who)), who = this.with;
    if (job && who === job.who) { this.slips = 0; this.does(who, job.x); return true; }
    if (job) { if (who) { this.with = null; this.to[who] = this.now.wait[WHO.indexOf(who)]; this.no('trench-wrong'); } else this.no('trench-alone'); return true; }
    const w = WHO.filter(w => w !== who && !this.done1.has(w) && near(x, this.at[w])).sort((a, b) => Math.abs(this.at[a] - x) - Math.abs(this.at[b] - x))[0]; if (!w) return false;
    if (who) this.to[who] = this.now.wait[WHO.indexOf(who)]; this.with = w; this.heard.push('step'); return true;
  }
  live(dt, x) {
    if (this.later !== undefined && (this.later -= dt) <= 0) { this.later = undefined; this.enter(); }
    const own = this.later === undefined && x > (this.now?.from ?? Infinity) && this.now.jobs.find(j => !this.done1.has(j.who));
    if (own && this.knows.has(own.who) && this.with !== own.who) { this.to[own.who] = own.x; if (near(this.at[own.who], own.x, 3)) this.does(own.who, own.x); }
    for (const w of WHO) { const to = this.with === w ? x - 112 : this.to[w], off = to - this.at[w]; if (Math.abs(off) > (this.with === w ? 24 : 2)) this.at[w] += Math.sign(off) * Math.min(Math.abs(off), TRENCH.walks * dt * (Math.abs(off) > 200 ? 1.4 : 1)); }
    return null;
  }
  way(x) {
    if (!this.now) return { do: 'go', x: TRENCH.end }; if (x < this.now.from + 60) return { do: 'go', x: this.now.from + 90 }; if (this.later !== undefined) return { do: 'still' };
    const job = this.now.jobs.find(j => !this.done1.has(j.who) && !this.knows.has(j.who)); if (!job) return { do: 'still' }; return this.with === job.who ? { do: 'hand', x: job.x } : { do: 'hand', x: this.at[job.who] };
  }
}



const pair = (from, list, more) => ({ from, gate: from + 820, things: list.map(([name, up = true, low = true, turned = false], i) => ({ name, up, low, turned, x: from + 220 + 190 * i })), ...more });
export const TENTS = {
  end: 5560, every: 5.4, lit: 2.2,                                           
  parts: [
    pair(80, [['lamp'], ['drum', true, false], ['helmet']]),
    pair(980, [['bugle', false, true], ['map'], ['sword', true, false]]),
    pair(1880, [['drum'], ['helmet'], ['sword', true, true, true]], { kind: 'turned' }),
    pair(2780, [['map', false, true], ['lamp'], ['barrel', true, false]], { kind: 'dark' }),
    pair(3680, [['helmet', true, false], ['map', true, false], ['bugle', false, true]], { kind: 'cart', cart: 3710, brings: ['bugle', 'helmet', 'map'] }),
    pair(4580, [['drum'], ['order'], ['sword']]),
  ],
};
const HOW = { turned: 'tents-turned', cart: 'tents-cart' };
export class Tents extends Place {
  static asks = 'comparing'; static says = ['tents-in', 'tents-one', 'tents-two', 'tents-half', 'tents-bought', 'tents-turned', 'tents-dark', 'tents-cart', 'tents-same', 'tents-out', 'tents-wrong'];
  constructor(words) { super('rib-tents', words, { end: TENTS.end, tells: ['tents-two', 'tents-turned', 'tents-dark', 'tents-cart', 'tents-same'].map((key, i) => [TENTS.parts[i + 1].from, key]) }); this.part = 0; this.holds = null; this.found = new Map(); this.talk.say('tents-in'); }
  get now() { return TENTS.parts[this.part]; }
  get hi() { return this.now ? this.now.gate - 60 : TENTS.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return Math.min(2, this.part); }
  
  get burns() { return this.now?.kind !== 'dark' || this.age % TENTS.every < TENTS.lit; }
  
  get asked() { const all = this.now?.things || [], odd = all.filter(t => t.up !== t.low || t.turned); return (odd.length ? odd : all.filter(t => t.name === 'order')).filter(t => !this.found.has(t.x)); }
  
  get brings() { return this.now?.brings?.find(n => this.asked.some(t => t.name === n)); }
  use(x) {
    const p = this.now; if (!p) return false; if (p.cart && near(x, p.cart)) { if (this.holds || !this.brings) return false; this.holds = this.brings; this.heard.push('step'); return true; }
    const t = p.things.find(t => near(x, t.x)); if (!t || this.found.has(t.x)) return false; if (!this.burns) { this.no('tents-dark'); return true; }
    if (p.cart ? this.holds !== t.name : !this.asked.includes(t)) { this.no(HOW[p.kind] || 'tents-wrong'); return true; }
    this.holds = null; for (const o of p.cart ? this.asked : [t]) this.found.set(o.x, this.age); this.slips = 0; this.heard.push('light'); if (this.asked.length) { if (this.part === 1) this.talk.say('tents-half', { now: true }); return true; }
    const say = ['tents-one', 'tents-bought', null, null, null, 'tents-out'][this.part++]; if (say) this.talk.say(say, { now: true }); return true;
  }
  way(x) {
    const p = this.now; if (!p) return { do: 'go', x: TENTS.end }; if (x < p.from + 60 && !p.cart) return { do: 'go', x: p.from + 90 }; const t = this.asked[0];
    if (p.cart) return { do: 'hand', x: this.holds ? this.asked.find(t => t.name === this.holds).x : p.cart };
    return { do: this.age % TENTS.every < TENTS.lit - .7 || p.kind !== 'dark' ? 'hand' : near(x, t.x, 20) ? 'still' : 'go', x: t.x };
  }
}


export const BOY = { from: 300, tires: 1000, boy: 2060, end: 3400, speed: 88, reach: 230, least: 70, holds: 7, dark: 8 };
export class Boy extends Place {
  static asks = 'staying near'; static says = ['boy-in', 'boy-arm', 'boy-why', 'boy-found', 'boy-dark', 'boy-out', 'boy-stop'];
  constructor(words) { super('rib-boy', words, { end: BOY.end }); this.goblin = BOY.from; this.arm = 1; this.has = false; this.lost = 0; this.talk.say('boy-in'); }
  get hi() { return this.home ? BOY.end : Math.min(BOY.end - 120, this.goblin + 420); } set hi(v) {}
  get home() { return this.goblin >= BOY.end - 160; }
  get open() { return this.home; }
  get help() { return this.has ? 2 : this.goblin > BOY.tires ? 1 : 0; }
  
  get reach() { return (this.has ? .82 : 1) * BOY.reach * (.3 + .7 * this.arm); }
  get lit() { return Math.abs(this.x - this.goblin) <= this.reach && this.arm > .12; }
  use() { if (this.goblin < BOY.tires || this.arm > .7 || this.home) return false; this.arm = 1; this.heard.push('light'); return true; }
  live(dt, x) {
    if (this.home) { this.once('boy-out', { now: true }); return null; } const g = this.goblin; if (g > BOY.tires) this.arm = clamp(this.arm - dt / (this.has ? BOY.dark : BOY.holds));
    if (g > BOY.tires) this.once('boy-arm', { now: true }); if (g > 1500) this.once('boy-why');
    if (g >= BOY.boy && !this.has) { this.once('boy-found', { now: true }); this.arm = 1; if (this.talk.quiet) { this.has = true; this.took = this.age; this.once('boy-dark'); this.went(); } return null; }
    if (this.lit) { this.goblin += BOY.speed * dt; this.lost = 0; } else if ((this.lost += dt) > 1.6 && !this.talk.has('boy-stop') && this.lost - dt <= 1.6) this.no('boy-stop'); return null;
  }
  way(x) {
    if (this.home) return { do: 'go', x: BOY.end }; const g = this.goblin, off = x - g; if (this.arm < .45 && g > BOY.tires) return { do: 'hand', x: Math.abs(off) < 130 ? x + Math.sign(off || 1) * 6 : g + 105 };
    return off < 50 || off > 150 ? { do: 'go', x: g + 105 } : { do: 'still' };
  }
}
export const ORDER = ['rib-trench', 'rib-tents', 'light', 'rib-boy'];
export const ROOMS = { 'rib-trench': Trench, 'rib-tents': Tents, 'rib-boy': Boy };
