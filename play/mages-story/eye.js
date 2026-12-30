
import { KIND, Place, near } from './place.js';



export const STREET = {
  wide: 240, sees: 1.7, swing: .7, end: 5230, walls: [[-400, 240], [1260, 1460], [3230, 3430], [4910, 5700]],
  fronts: [{ x: 750 }, { x: 1970 }, { x: 2720 }, { x: 3940, tie: 4 }, { x: 4400, tie: 3, side: 1 }],      
};
export class Street extends Place {
  static asks = 'screening'; static says = ['street-in', 'street-one', 'street-two', 'street-why', 'street-rope', 'street-out', 'street-hit'];
  constructor(words) { super('eye-street', words, { end: STREET.end, tells: [[1270, 'street-two'], [3240, 'street-rope'], [4920, 'street-out']] }); this.fronts = STREET.fronts.map(f => ({ ...f, side: f.side ?? -1, t: STREET.swing })); this.seen = 0; this.safe = 90; this.talk.say('street-in'); }
  get help() { return this.x < 1260 ? 0 : this.x < 3230 ? 1 : 2; }
  
  hides(x, pad = -this.pad) { return STREET.walls.some(([a, b]) => x >= a + pad && x <= b - pad) || this.fronts.some(f => f.t < STREET.swing ? near(x, f.x) : (x - f.x) * f.side >= Math.max(0, pad) - 20 && (x - f.x) * f.side <= STREET.wide - pad); }
  use(x) {
    const f = this.fronts.find(f => near(x, f.x)); if (!f || f.t < STREET.swing) return false; for (const o of f.tie === undefined ? [f] : [f, this.fronts[f.tie]]) { o.side = -o.side; o.t = 0; }
    this.heard.push('gate'); const n = this.fronts.indexOf(f); if (n === 0) this.once('street-one', { now: true }); if (n === 2) this.once('street-why', { now: true }); return true;
  }
  live(dt, x) {
    for (const f of this.fronts) f.t = Math.min(STREET.swing, f.t + dt); if (this.hides(x)) { this.seen = Math.max(0, this.seen - 2.5 * dt); if (this.hides(x, 30)) this.safe = x; return null; }
    if ((this.seen += dt) < STREET.sees + this.patience - KIND.wait) return null; this.seen = 0; return this.strike(this.safe, 'street-hit');
  }
  way(x) { if (this.held || this.fronts.some(f => f.t < STREET.swing && near(x, f.x))) return { do: 'still' }; const f = this.fronts.find(f => f.side < 0 && f.x > x - 60); return f ? { do: 'hand', x: f.x } : { do: 'go', x: STREET.end }; }
}



export const POSE = {
  from: 800, stops: 230, speed: 150, lifts: 1.7, wide: 80, end: 4300,
  stones: [{ x: 560, gate: 900, face: -1, arm: false }, { x: 1360, gate: 1700, face: 1, arm: true }, { x: 2160, gate: 2500, face: -1, arm: true }, { x: 2960, gate: 3300, face: 1, arm: true, mirror: true }, { x: 3760, gate: 4100, face: -1, arm: false, mirror: true }],
};
export class Pose extends Place {
  static asks = 'posing'; static says = ['pose-in', 'pose-one', 'pose-arm', 'pose-why', 'pose-mirror', 'pose-out', 'pose-hit'];
  constructor(words) { super('eye-pose', words, { end: POSE.end, tells: [[960, 'pose-arm'], [2560, 'pose-mirror']] }); this.n = 0; this.face = 1; this.arm = false; this.old = 90; this.warden = null; this.passed = []; this.talk.say('pose-in'); }
  get now() { return POSE.stones[this.n]; }
  get hi() { return this.now ? this.now.gate - 60 : POSE.end; } set hi(v) {}
  get help() { return [0, 1, 1, 2, 2, 2][this.n]; }
  get round() { return this.n; }
  on(x) { return !!this.now && near(x, this.now.x, POSE.wide + this.pad); }
  
  right(x) { return this.on(x) && this.face === this.now.face && this.arm === this.now.arm; }
  
  use(x) { if (!this.on(x) || this.talk.now) return false; this.arm = !this.arm; this.heard.push('step'); return true; }
  live(dt, x, moves) {
    if (moves && x !== this.old) this.face = Math.sign(x - this.old); this.old = x; const s = this.now; if (!s || !this.talk.quiet) return null;
    if (!this.warden) { if (this.on(x)) this.warden = { x: s.x + POSE.from, t: 0 }; return null; } const w = this.warden; if (w.x > s.x + POSE.stops) { w.x -= POSE.speed * dt; return null; }
    if ((w.t += dt) < POSE.lifts + this.patience - KIND.wait) return null; this.warden = null; if (!this.right(x)) { this.old = s.x - 220; return this.strike(this.old, 'pose-hit'); }
    this.passed.push({ x: w.x, at: this.age }); this.n++; this.slips = 0; this.went(); this.heard.push('gate'); const say = { 1: 'pose-one', 2: 'pose-why', 5: 'pose-out' }[this.n]; if (say) this.talk.say(say, { now: true }); return null;
  }
  way(x) {
    const s = this.now; if (this.held) return { do: 'still' }; if (!s) return { do: 'go', x: POSE.end }; const turn = { do: 'go', x: s.x - s.face * 35 }; if (!near(x, s.x, 70)) return turn; if (this.talk.now) return { do: 'still' };
    if (this.face !== s.face) { const to = x + s.face * 45; return near(to, s.x, 75) ? { do: 'go', x: to } : turn; } return this.arm === s.arm ? { do: 'still' } : { do: 'hand', x };
  }
}



export const MINUTE = {
  secs: 15, end: 3520,
  parts: [
    { from: 0, gate: 1000, things: [{ name: 'cup', x: 520, a: 5, b: 7.6 }] },
    { from: 1080, gate: 2060, things: [{ name: 'loaf', x: 1420, a: 3, b: 5.6 }, { name: 'dog', x: 1680, a: 8, b: 11 }] },
    { from: 2140, gate: 3160, things: [{ name: 'key', x: 2440, a: 2.5, b: 5 }, { name: 'cart', x: 2670, a: 6.5, b: 9 }, { name: 'lock', x: 2900, a: 11, b: 13.8 }] },
  ],
};
export class Minute extends Place {
  static asks = 'timing'; static says = ['minute-in', 'minute-one', 'minute-two', 'minute-wish', 'minute-three', 'minute-out', 'minute-wait', 'minute-first', 'minute-again'];
  constructor(words) { super('eye-minute', words, { end: MINUTE.end, tells: [[MINUTE.parts[1].from, 'minute-two'], [MINUTE.parts[2].from, 'minute-three']] }); this.part = 0; this.t = 0; this.did = new Set(); this.talk.say('minute-in'); }
  get now() { return MINUTE.parts[this.part]; }
  get hi() { return this.now ? this.now.gate - 60 : MINUTE.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.part; }
  get round() { return this.part; }
  
  get next() { return this.now?.things.find(t => !this.did.has(t.name)); }
  
  self(t) { return this.part > 0 && t === this.now?.things.at(-1); }
  
  ripe(t) { return this.t >= t.a && this.t <= t.b; }
  use(x) {
    const t = this.now?.things.find(t => near(x, t.x) && !this.did.has(t.name)); if (!t) return false; if (!this.ripe(t)) { if (this.talk.now) return false; this.no('minute-wait'); return true; } if (t !== this.next) { this.no('minute-first'); return true; } return this.does(t);
  }
  does(t) {
    this.did.add(t.name); this.slips = 0; this.heard.push('light'); if (this.next) return true;
    this.talk.say(['minute-one', 'minute-wish', 'minute-out'][this.part], { now: true }); this.heard.push('gate'); this.part++; this.did = new Set(); return true;
  }
  live(dt, x) {
    const n = this.next; if (n && this.self(n) && this.ripe(n) && near(x, n.x, 45)) { this.does(n); this.went(); } if ((this.t += dt) < MINUTE.secs) return null; this.t -= MINUTE.secs; this.turned = this.age; if (this.now) this.heard.push('desk-bell'); if (this.did.size) this.once('minute-again', { now: true }); return null;
  }
  way(x) {
    const t = this.next; if (!t) return { do: 'go', x: MINUTE.end }; if (x < this.now.from + 60) return { do: 'go', x: this.now.from + 90 };
    return !this.self(t) && this.t > t.a + .15 && this.t < t.b - .1 ? { do: 'hand', x: t.x } : near(x, t.x, 30) ? { do: 'still' } : { do: 'go', x: t.x };
  }
}
export const ORDER = ['eye-street', 'eye-pose', 'eye-minute', 'light'];
export const ROOMS = { 'eye-street': Street, 'eye-pose': Pose, 'eye-minute': Minute };
