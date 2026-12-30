
import { Place, near } from './place.js';



export const SORT = {
  speed: 120, gap: 250, before: 380, after: 240, end: 3800,
  rounds: [
    { from: 0, gate: 1000, men: [{ x: 640, edge: 'teeth' }], queue: [0], at: 1 },
    { from: 1080, gate: 2100, men: [{ x: 1470, edge: 'round' }, { x: 1680, edge: 'teeth' }, { x: 1890, edge: 'step' }], queue: [1, 2, 0], at: 1 },
    { from: 2180, gate: 3440, men: [{ x: 2600, edge: 'step' }, { x: 2810, edge: 'point' }, { x: 3020, edge: 'round' }], queue: [2, 0, 1], at: 2 },
  ],
};
export class Sort extends Place {
  static asks = 'switching'; static says = ['sort-in', 'sort-one', 'sort-three', 'sort-first', 'sort-two', 'sort-out', 'sort-wrong'];
  constructor(words) { super('cog-sort', words, { end: SORT.end, tells: [[SORT.rounds[1].from, 'sort-three'], [SORT.rounds[2].from, 'sort-two']] }); this.round = 0; this.falls = []; this.whole = new Set(); this.enter(); this.talk.say('sort-in'); }
  enter() { this.arms = []; this.due = [...(this.now?.queue || [])]; this.up = new Set(); }
  get now() { return SORT.rounds[this.round]; }
  get belt() { const m = this.now.men; return [m[0].x - SORT.before, m.at(-1).x + SORT.after]; }
  get hi() { return this.now ? this.now.gate - 60 : SORT.end; } set hi(v) {}
  get help() { return this.round; }
  use(x) {
    if (!this.now) return false; const i = this.now.men.findIndex(m => near(x, m.x)); if (i < 0 || this.whole.has(this.now.men[i].x)) return false;
    if (!this.up.delete(i)) this.up.add(i); this.heard.push('trap'); return true;
  }
  
  again(arm) { arm.x = Math.min(this.belt[0] - 60, ...this.arms.filter(a => a !== arm).map(a => a.x - SORT.gap)); }
  live(dt, x) {
    if (!this.now || x < this.now.from) return null; const { men, at } = this.now;
    if (this.due.length && this.arms.length < at) { const a = { man: this.due.shift(), x: 0 }; this.arms.push(a); this.again(a); }
    const left = men.map((_, i) => i).filter(i => !this.whole.has(men[i].x) && !this.up.has(i)), own = this.arms.find(a => a.man === left[0]); if (men.length > 1 && left.length === 1 && own && this.next(left[0]) === own) { this.up.add(left[0]); this.heard.push('trap'); }      
    for (const a of [...this.arms]) {
      const was = a.x; a.x += SORT.speed * dt; const i = men.findIndex((m, i) => this.up.has(i) && was < m.x && a.x >= m.x); if (a.x > this.belt[1]) this.again(a); if (i < 0) continue;
      this.up.delete(i); this.falls.push({ edge: men[a.man].edge, x: men[i].x, right: i === a.man, t: this.age }); if (i !== a.man) { this.no('sort-wrong'); this.again(a); continue; }
      this.arms.splice(this.arms.indexOf(a), 1); this.whole.add(men[i].x); this.slips = 0; this.went(); this.heard.push('arm');
      if (!this.arms.length && !this.due.length) { this.talk.say(['sort-one', 'sort-first', 'sort-out'][this.round], { now: true }); this.round++; this.enter(); return null; }
    }
    return null;
  }
  
  next(i) { const m = this.now.men[i]; return this.arms.filter(a => a.x < m.x - 6).sort((a, b) => b.x - a.x)[0]; }
  way(x) {
    if (!this.now) return { do: 'go', x: SORT.end }; const { men, from } = this.now; if (x < from + 30) return { do: 'go', x: from + 60 };
    for (const i of this.up) { const a = this.next(i); if (a && a.man !== i) return { do: 'hand', x: men[i].x }; }      
    for (const a of this.arms) if (!this.up.has(a.man) && this.next(a.man) === a) return { do: 'hand', x: men[a.man].x };
    return { do: 'still' };
  }
}


export const PIPES = {
  beat: 2.4, storey: 330, again: 5, end: 1560,
  floors: [{ plate: 760, pipes: [420] }, { plate: 540, pipes: [200, 980] }, { plate: 640, pipes: [240, 860, 1080], worn: true, twin: [860, 1080] }, { plate: 760, pipes: [300, 1120], broken: 1120 }],      
};
export class Pipes extends Place {
  static asks = 'pressure'; static says = ['pipes-in', 'pipes-half', 'pipes-whose', 'pipes-worn', 'pipes-missing', 'pipes-wheel', 'pipes-out'];
  constructor(words) { super('cog-pipes', words, { end: PIPES.end }); this.floor = 0; this.t = 0; this.beats = 0; this.shut = new Map(); this.high = 0; this.wheel = false; this.talk.say('pipes-in'); }
  get now() { return PIPES.floors[this.floor]; }
  get hi() { return this.now ? 1300 : PIPES.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.floor; }
  
  get others() { return this.now ? this.now.pipes.filter(p => !this.shut.has(p)).length : 0; }
  
  get share() { return 1 / (1 + this.others); }
  
  left(p) { return this.now?.worn && this.shut.has(p) ? PIPES.again - (this.beats - this.shut.get(p)) : null; }
  get level() { const t = this.gone; return this.floor + (!this.trip ? 0 : this.high === 1 ? t * t * (3 - 2 * t) : this.high * Math.sin(Math.PI * t)); }
  use(x) { const p = !this.held && this.now?.pipes.find(p => near(x, p)); if (!p) return false; if (p === this.now.broken && !this.wheel) { this.no('pipes-missing'); return true; } const open = this.shut.has(p); for (const q of this.now.twin?.includes(p) ? this.now.twin : [p]) if (open) this.shut.delete(q); else this.shut.set(q, this.beats); this.heard.push('valve'); return true; }
  clock(dt, x) {
    if ((this.t += dt) < PIPES.beat) return; this.t -= PIPES.beat; this.beats++; this.beaten = this.age; this.heard.push('beat');
    if (this.now?.worn) for (const [p, n] of this.shut) if (this.beats - n >= PIPES.again) this.shut.delete(p);
    if (this.held || !this.now || !near(x, this.now.plate, 60)) return; this.high = this.share;
    this.take(this.high === 1 ? 1.2 : .9, () => { if (this.high < 1) { if (this.now.broken) { if (this.wheel) return; if (this.high === .5) { this.wheel = true; this.slips = 0; this.heard.push('light'); this.talk.say('pipes-wheel', { now: true }); } else this.no('pipes-missing'); return; } this.slips = 9; this.once('pipes-half', { now: true }); return; } this.floor++; this.slips = 0; this.shut.clear(); this.talk.say(['pipes-whose', 'pipes-worn', 'pipes-missing', 'pipes-out'][this.floor - 1], { now: true }); });
  }
  way(x) {
    if (!this.now) return { do: 'go', x: PIPES.end }; if (this.held) return { do: 'still' };
    const p = this.now.pipes.filter(p => !this.shut.has(p) && (p !== this.now.broken || this.wheel)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; if (p !== undefined) return { do: 'hand', x: p };
    return near(x, this.now.plate, 30) ? { do: 'still' } : { do: 'go', x: this.now.plate };
  }
}



export const CHAIR = { x: 900, lean: 35, room: 80, warn: 1.7, stays: 1.5, both: 3.4, offers: [['left'], ['right'], ['left', 'right'], ['right', 'left'], ['both']], end: 1640 };
export class Chair extends Place {
  static asks = 'refusing'; static says = ['chair-in', 'chair-sit', 'chair-arm', 'chair-legs', 'chair-eyes', 'chair-heart', 'chair-lights', 'chair-up', 'chair-hit'];
  constructor(words) { super('cog-chair', words, { end: CHAIR.end }); this.sat = false; this.over = false; this.n = 0; this.k = 0; this.phase = 'talk'; this.t = 0; this.talk.say('chair-in'); }
  get strapped() { return this.sat && !this.over; }
  get lo() { return this.strapped ? CHAIR.x - CHAIR.room : 60; } set lo(v) {}
  get hi() { return this.over ? CHAIR.end : this.strapped ? CHAIR.x + CHAIR.room : CHAIR.x + 60; } set hi(v) {}
  get open() { return this.over; }
  get help() { return this.strapped ? [0, 1, 1, 2, 2][this.n] : 0; }
  
  get side() { return this.strapped && this.phase !== 'talk' ? CHAIR.offers[this.n][this.k] : null; }
  get clear() { return !!this.side; }
  
  get jar() { return !this.side ? 0 : this.phase === 'warn' ? Math.min(1, this.t / (this.side === 'both' ? CHAIR.both : CHAIR.warn)) : 1; }
  away(x) { return this.side === 'left' ? x >= CHAIR.x + CHAIR.lean : this.side === 'right' ? x <= CHAIR.x - CHAIR.lean : false; }
  offer() { this.phase = 'talk'; this.k = 0; this.talk.say(['chair-arm', 'chair-legs', 'chair-eyes', 'chair-heart', 'chair-lights'][this.n]); }
  use(x) {
    if (!this.sat) { if (!near(x, CHAIR.x)) return false; this.sat = true; this.talk.say('chair-sit', { now: true }); this.offer(); return true; }
    if (this.side !== 'both') return false; this.over = true; this.talk.say('chair-up', { now: true }); this.heard.push('strap'); return true;
  }
  live(dt, x) {
    if (!this.strapped) return null; this.t += dt; if (this.phase === 'talk') { if (this.talk.quiet) { this.phase = 'warn'; this.t = 0; } return null; }      
    if (this.phase === 'warn') { if (this.jar < 1) return null; this.phase = 'press'; this.t = 0; }
    if (this.risks(!this.away(x), dt)) { this.phase = 'talk'; return this.strike(CHAIR.x, 'chair-hit'); } if (this.t < CHAIR.stays || !this.away(x)) return null;
    this.went(); this.slips = 0; this.heard.push('jar'); if (++this.k < CHAIR.offers[this.n].length) { this.phase = 'warn'; this.t = 0; } else { this.n++; this.offer(); } return null;
  }
  way(x) {
    if (this.held) return { do: 'still' }; if (!this.sat) return { do: 'hand', x: CHAIR.x }; if (this.over) return { do: 'go', x: CHAIR.end };
    if (!this.side) return { do: 'still' }; if (this.side === 'both') return { do: 'hand', x }; const to = CHAIR.x + 62 * (this.side === 'left' ? 1 : -1); return Math.abs(x - to) < 24 || this.away(x) && Math.abs(x - CHAIR.x) > 50 ? { do: 'still' } : { do: 'go', x: to };
  }
}
export const ORDER = ['cog-sort', 'cog-pipes', 'cog-chair', 'light'];
export const ROOMS = { 'cog-sort': Sort, 'cog-pipes': Pipes, 'cog-chair': Chair };
