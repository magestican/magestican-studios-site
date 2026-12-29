


import { TELL } from './beast.js';
export const ROWS = 8, LATE = .035;            
const FADE = { idle: .25, walk: .25, lift: .2, snap: .15, hurt: .15, fall: .2 };      
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

export const unpack = (meta, buf) => ({ ties: new Uint8Array(buf, 0, meta.lights * 4), frames: new Int16Array(buf, meta.lights * 4) });

export class Bones {
  
  constructor(meta, frames, { enter = false } = {}) {
    Object.assign(this, { m: meta, f: frames, n: meta.joints.length, clip: null, t: 0, from: null, faded: 0, past: [], clock: 0, away: 0 });
    this.home = this.now = Float32Array.from(meta.rest.flatMap(([x, y]) => [x, y, 0])); this.head = meta.joints.indexOf('head'); this.table = new Float32Array(ROWS * this.n * 4);
    if (enter) { this.away = this.len('walk'); this.ends = this.like('walk', this.pose('idle', 0)); }      
  }
  len(clip) { return this.m.clips[clip].n / this.m.fps; }
  
  pose(clip, t, dx = 0) {
    const c = this.m.clips[clip], at = c.loop ? ((t * this.m.fps) % c.n + c.n) % c.n : clamp(t * this.m.fps, 0, c.n - 1), i = Math.floor(at), k = at - i, w = this.n * 3;
    const a = (c.at + i) * w, b = (c.at + (i + 1 < c.n ? i + 1 : c.loop ? 0 : i)) * w, o = new Float32Array(w);
    for (let j = 0; j < w; j++) { const v = this.f[a + j] + (this.f[b + j] - this.f[a + j]) * k; o[j] = j % 3 === 2 ? v / 64 * Math.PI / 180 : v / 8 + (j % 3 ? 0 : dx); }
    return o;
  }
  
  like(clip, p) {
    let best = 0, least = Infinity;
    for (let i = 0; i < this.m.clips[clip].n; i++) { const q = this.pose(clip, i / this.m.fps); let d = 0; for (let j = 0; j < p.length; j += 3) d += (q[j] - p[j]) ** 2 + (q[j + 1] - p[j + 1]) ** 2; if (d < least) { least = d; best = i / this.m.fps; } }
    return best;
  }
  
  what(dt, { state, t, tell = TELL }) {
    const hit = this.m.clips.snap.contact / this.m.fps, down = tell - hit;
    if (state === 'tell') return t < down ? ['lift', t] : ['snap', t - down];
    if (state === 'blow') return ['snap', hit + t];
    if (state === 'hurt') return ['hurt', t];
    if (state === 'gone') return ['fall', t];
    if (this.away > 0) return ['walk', this.ends - this.away];
    if (this.clip && !['idle', 'walk'].includes(this.clip) && this.t + dt < this.len(this.clip)) return [this.clip, this.t + dt];      
    return ['idle', this.clip === 'idle' ? this.t + dt : 0];
  }
  tick(dt, act, { still = false } = {}) {
    this.clock += dt; this.away = still || act.state !== 'rest' ? 0 : Math.max(0, this.away - dt);
    if (still) {
      const { snap, lift, fall } = this.m.clips, { fps } = this.m; this.clip = this.from = null;
      this.now = act.state === 'tell' ? this.pose('lift', lift.n / fps) : act.state === 'blow' ? this.pose('snap', snap.contact / fps) : act.state === 'gone' ? this.pose('fall', fall.n / fps) : this.home;
      this.past = [[this.clock, this.now]]; return;
    }
    const [clip, t] = this.what(dt, act); if (clip !== this.clip) { this.from = this.clip && this.now; this.faded = 0; this.clip = clip; } this.t = t; this.faded += dt;
    const p = this.pose(clip, t, this.away * this.m.clips.walk.speed), u = this.from ? this.faded / FADE[clip] : 1;
    if (u < 1) { const e = ease(u); for (let j = 0; j < p.length; j++) p[j] = this.from[j] + (p[j] - this.from[j]) * e; } else this.from = null;
    this.now = p; this.past.push([this.clock, p]); while (this.past.length > 2 && this.past[1][0] < this.clock - LATE * ROWS) this.past.shift();
  }
  
  get bare() { const gone = j => Math.hypot(this.now[j * 3] - this.home[j * 3], this.now[j * 3 + 1] - this.home[j * 3 + 1]); return ease(clamp((Math.max(gone(this.head), gone(this.m.joints.indexOf('chest'))) - 14) / 60)); }
  
  rows() {
    const o = this.table, { rest } = this.m; let k = this.past.length - 1;
    for (let r = 0; r < ROWS; r++) {
      const at = this.clock - r * LATE; while (k > 0 && this.past[k][0] > at) k--;
      const [t0, a] = this.past[k] || [0, this.now], [t1, b] = this.past[k + 1] || [t0, a], u = t1 > t0 ? clamp((at - t0) / (t1 - t0)) : 0;
      for (let j = 0, i = r * this.n * 4; j < this.n; j++, i += 4) {
        const q = j * 3, turn = a[q + 2] + (b[q + 2] - a[q + 2]) * u, c = Math.cos(turn), s = Math.sin(turn), [x, y] = rest[j];
        o[i] = c; o[i + 1] = s; o[i + 2] = a[q] + (b[q] - a[q]) * u - c * x + s * y; o[i + 3] = a[q + 1] + (b[q + 1] - a[q + 1]) * u - s * x - c * y;
      }
    }
    return o;
  }
  
  jaw([x, y]) {
    const q = this.head * 3, [a, b] = this.m.rest[this.head], c = Math.cos(this.now[q + 2]), s = Math.sin(this.now[q + 2]);
    return [this.now[q] + c * (x - a) - s * (y - b) - x, this.now[q + 1] + s * (x - a) + c * (y - b) - y];
  }
}
