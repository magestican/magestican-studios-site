


import { larderAt } from '../sim/home.js';
import { MOST } from '../sim/stores.js';

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const CUTTINGS = 2; 
export const MOST_CUTTINGS = MOST.leaf * CUTTINGS;
const TRIES = 40;
export const CRUMB = { big: [0.13, 0.24], flat: 1, steep: 0.85 }, CUT = { big: [0.42, 0.56], flat: 0.13, steep: 0.8 }; 



export function lay(h, n, { big, flat, steep }, laid = []) {
  for (let i = laid.length; i < n; i++) {
    const k = big[0] + hash(i, 3) * (big[1] - big[0]);
    let best = null;
    for (let t = 0; t < TRIES; t++) {
      const ang = hash(i, 11 + t) * Math.PI * 2, out = Math.sqrt(hash(i, 51 + t)), x = h.x + Math.cos(ang) * out * (h.rx - k), z = h.z + Math.sin(ang) * out * (h.rz - k);
      let y = k * 0.7 * flat;
      for (const o of laid) { const d = Math.hypot(o.x - x, o.z - z), far = (o.k + k) * 0.8; if (d < far) y = Math.max(y, o.y + flat * Math.sqrt(far * far - d * d)); }
      const cost = y + steep * out * h.rx;
      if (!best || cost < best.cost) best = { x, y, z, k, ang, out, cost };
    }
    laid.push(best);
  }
  return laid;
}
const lots = new Map();

export function places(r, h, n, how) {
  const at = `${r.id} ${h.x}`; if (!lots.has(at)) lots.set(at, []);
  return lay(h, n, how, lots.get(at));
}

export const cuttings = (r) => places(r, larderAt(r), MOST_CUTTINGS, CUT);

const COMES = 0.35, GOES = 0.16; 

export class LeafHeap {
  constructor() { this.of = null; this.kinds = []; this.t = 0; this.fresh = false; }
  
  see(c, dt) {
    const want = c.larder, n = want.length * CUTTINGS, kinds = this.kinds, is = (i) => want[Math.floor(i / CUTTINGS)];
    if (this.of !== c) { this.of = c; this.kinds = Array.from({ length: n }, (_, i) => is(i)); this.t = COMES; this.fresh = false; return this; }
    this.t += dt;
    for (let k = 0; k < 8; k++) { 
      let same = 0; while (same < kinds.length && same < n && kinds[same] === is(same)) same++;
      if (same < kinds.length) { if (this.t < GOES) return this; this.t = this.t < COMES ? this.t - GOES : 0; kinds.pop(); this.fresh = false; }
      else if (kinds.length < n) { if (this.t < COMES) return this; this.t = Math.min(this.t - COMES, COMES); kinds.push(is(kinds.length)); this.fresh = true; }
      else { this.t = Math.min(this.t, COMES); return this; }
    }
    return this;
  }
  get grown() { return this.fresh ? Math.min(1, this.t / COMES) : 1; }
}

const LAYS = 5, CLEARS = 90; 

export class TrashHeaps {
  constructor() { this.of = null; this.has = new Map(); }
  see(c, rooms, each, dt) {
    if (this.of !== c) { this.of = c; this.has = new Map(rooms.map((r) => [r.id, each])); }
    return rooms.map((r) => {
      const was = this.has.get(r.id) ?? 0, now = was < each ? Math.min(each, was + dt * LAYS) : Math.max(each, was - dt * CLEARS);
      this.has.set(r.id, now);
      return Math.round(now);
    });
  }
}
