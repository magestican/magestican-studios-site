

import { REACH, Room } from './rooms.js';
export { KIND } from './rooms.js';

export const DARK = { back: .6, all: 1.5 };                                  
export const near = (a, b, r = REACH) => Math.abs(a - b) <= r;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export class Place extends Room {
  
  constructor(id, words, { end, start = 90, tells = [] }) { super(id, words, start); Object.assign(this, { end, hi: end, tells, caught: 0, fell: 0 }); }
  
  once(key, o) { if (!this.talk.said.has(key)) this.talk.say(key, o); }
  
  no(key) { this.slips = 9; this.wrong = this.age; if (!this.talk.has(key)) this.talk.say(key, { now: true }); }
  
  strike(put, key) { this.caught++; this.hit(this.x); this.held = true; this.fell = 0; this.to = put; this.slips = 9; this.went(); if (key) this.once(key, { now: true }); return null; }
  
  get out() { return this.held && !this.trip ? Math.min(1, this.fell / .3, (DARK.all - this.fell) / .4) : 0; }
  
  take(secs, then) { this.held = true; this.trip = { t: 0, secs, then }; this.went(); }
  
  get gone() { return this.trip ? clamp(this.trip.t / this.trip.secs) : 0; }
  
  clock() {}
  live() { return null; }
  
  get open() { return true; }
  act(dt, x, moves) {
    this.clock(dt, x);
    if (this.trip) { const w = this.trip; if ((w.t += dt) >= w.secs) { this.trip = null; this.held = false; w.then(); } return null; }
    if (this.held) { const f = this.fell; this.fell += dt; if (this.fell > DARK.all) this.held = false; return f < DARK.back && this.fell >= DARK.back ? { put: this.to, bite: this.caught > 1 } : null; }
    for (const [at, key] of this.tells) if (x > at && !this.talk.said.has(key)) { this.talk.say(key); this.went(); }
    const e = this.live(dt, x, moves); if (this.open && !this.held && x >= this.end - 60 && this.talk.quiet) this.done = true; return e || null;
  }
}
