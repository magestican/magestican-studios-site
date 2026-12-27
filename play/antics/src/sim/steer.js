


import { besideHole, WALK_Z } from './home.js';
import { clamp } from './moves.js';
import { dropR } from './water.js';

export const SPACE = 0.72; 

const THICK = 0.25, ENDS = 0.62; 


export function overlap(a, b) {
  const R = THICK * (a.s + b.s), dx = b.x - a.x, dz = b.z - a.z, la = ENDS * a.s, lb = ENDS * b.s;
  if (dx * dx + dz * dz > (R + la + lb) ** 2) return null;
  const ax = Math.cos(a.h), az = Math.sin(a.h), bx = Math.cos(b.h), bz = Math.sin(b.h), turned = ax * bz - az * bx;
  if (Math.abs(turned) > 0.01 && Math.abs((dx * bz - dz * bx) / turned) < la && Math.abs((dx * az - dz * ax) / turned) < lb) { const d = Math.hypot(dx, dz); return d > 0.01 ? { deep: R, x: dx / d, z: dz / d } : { deep: R, x: 0, z: 1 }; } 
  let top = null, least = R;
  const see = (x, z) => { const d = Math.hypot(x, z); if (d < least) { least = d; top = d > 0.01 ? { deep: R - d, x: x / d, z: z / d } : { deep: R, x: 0, z: 1 }; } };
  for (const k of [-1, 1]) { 
    const px = dx + k * lb * bx, pz = dz + k * lb * bz, t = clamp(px * ax + pz * az, -la, la); see(px - t * ax, pz - t * az);
    const qx = k * la * ax - dx, qz = k * la * az - dz, u = clamp(qx * bx + qz * bz, -lb, lb); see(u * bx - qx, u * bz - qz);
  }
  return top;
}


export function touching(s, other, ahead) {
  const R = THICK * (s + other), o = ENDS * other, c = Math.min(1, Math.abs(ahead)), side = Math.sqrt(1 - c * c);
  return ENDS * s + (R * c <= o * side ? R / side : o * c + Math.sqrt(Math.max(0, R * R - (o * side) ** 2)));
}
export const GLASS = 0.9; 
const LOOK = 1.6; 
const TURN = 5.5; 
const FAN = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.9, -1.9, 2.6, -2.6];
const wrap = (h) => Math.atan2(Math.sin(h), Math.cos(h));


export function lookRound(c, low) {
  const { castes } = c.species;
  c.home.out = c.ants.filter((a) => a.zone === 'arena' && (!a.leaf || low.has(a))).map((a) => [a, besideHole(c.home, a.x, a.y)]).map(([a, [x, y]]) => ({ a, x, y, vx: a.leaf ? 0 : a.vx ?? 0, vy: a.leaf ? 0 : a.vy ?? 0, r: castes[a.caste].scale * SPACE }));
}


export function steer(c, a, tx, ty, speed, dt, { past = 0, not = 0 } = {}) {
  const dx = tx - a.x, dy = ty - a.y, left = Math.hypot(dx, dy), step = speed * dt;
  if (left <= Math.max(step, past)) { if (!past) { a.x = tx; a.y = ty; } return true; }
  const want = Math.atan2(dy, dx), r = c.species.castes[a.caste].scale * SPACE, T = Math.min(LOOK, (left + 0.4) / speed);
  const near = [], [mx, my] = besideHole(c.home, a.x, a.y);
  for (const o of c.home.out ?? []) {
    if (o.a === a || o.a.id === not) continue;
    const px = o.x - mx, py = o.y - my;
    if (px * px + py * py < 26) near.push({ px, py, vx: o.vx, vy: o.vy, n: r + o.r });
  }
  const pass = near.length ? 1.7 : 6; 
  const still = (s, n) => { const px = s.x - a.x, py = s.y - a.y; if (Math.hypot(px, py) < n + speed * T) near.push({ px, py, vx: 0, vy: 0, n }); };
  for (const s of c.home.stones) still(s, s.r + r * 0.6);
  for (const d of c.drops) if (d.id !== a.drop) still(d, dropR(d) + r * 0.6);
  for (const m of c.home.mouths) still(m.hole, m.hole.r + r * 0.4);
  const X0 = c.home.x0 + 0.4 + GLASS, X1 = c.home.x1 - 0.4 - GLASS, Y = WALK_Z - GLASS;
  let best = want, go = 0, top = Infinity;
  for (const k of [1, 0.5, 0]) for (const off of k ? FAN : [0]) {
    const h = want + off, ux = Math.cos(h) * speed * k, uy = Math.sin(h) * speed * k;
    let cost = Math.abs(off) + 0.22 * Math.abs(wrap(h - a.h)) + (1 - k) * (k ? 1.7 : pass) - (off > 0 ? 0.12 : 0); 
    for (const o of near) {
      const wx = ux - o.vx, wy = uy - o.vy, ww = wx * wx + wy * wy, t = ww > 1e-6 ? clamp((o.px * wx + o.py * wy) / ww, 0, T) : 0;
      const d = Math.hypot(o.px - wx * t, o.py - wy * t), now = Math.hypot(o.px, o.py);
      if (d >= o.n) continue;
      if (now < o.n) cost += 1.5 * (1 - now / o.n) + (2.5 * (ux * o.px + uy * o.py)) / (now * speed || 1); 
      else cost += (0.7 + 2.6 * (1 - d / o.n)) * (1.25 - t / LOOK);
    }
    const ahead = Math.min(1.1, left / speed), ex = a.x + ux * ahead, ey = a.y + uy * ahead;
    cost += 2.5 * (Math.max(0, Math.abs(ey) - Math.max(Y, Math.abs(ty))) + Math.max(0, ex - Math.max(X1, tx), Math.min(X0, tx) - ex));
    if (cost < top) { top = cost; best = h; go = k; }
  }
  const off = wrap(best - a.h), most = (left < 1.2 ? 2.2 : 1) * TURN * dt;
  a.h += clamp(off, -most, most);
  a.go = clamp(go, (a.go ?? 1) - 7 * dt, (a.go ?? 1) + 4 * dt); 
  const d = step * a.go * Math.max(0.25, Math.cos(best - a.h));
  let x = a.x + Math.cos(a.h) * d, y = a.y + Math.sin(a.h) * d;
  for (const s of [...c.home.stones, ...c.home.mouths.map((m) => m.hole), ...c.drops.map((o) => ({ x: o.x, y: o.y, r: dropR(o) }))]) { 
    const e = Math.hypot(x - s.x, y - s.y);
    if (e < s.r) { x = s.x + ((x - s.x) / (e || 1)) * s.r; y = s.y + ((y - s.y) / (e || 1)) * s.r; }
  }
  a.x = clamp(x, c.home.x0 + 0.4, c.home.x1 - 0.4); a.y = clamp(y, -WALK_Z, WALK_Z);
  return false;
}

export const lean = (c, a, h, speed, dt) => { steer(c, a, a.x + Math.cos(h) * 4, a.y + Math.sin(h) * 4, speed, dt); };
