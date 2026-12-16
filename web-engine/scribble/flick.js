




import { PIECE_H, PIECE_W } from './layout.js';
import { TAP_R } from './smudgies.js';



export const FLICK_SPEED = 500;
export const FLICK_WINDOW = 0.1; 

export const FLY_MIN = 700;
export const FLY_MAX = 2400;
export const FLY_THROW = 1.2; 
export const FLY_LIFE = 1.2; 


export function createTrail() {
  return [];
}


export function pushTrail(trail, x, y, t) {
  trail.push({ x, y, t });
  while (trail.length > 2 && t - trail[1].t > FLICK_WINDOW) trail.shift();
}


export function velocityOf(trail) {
  const n = trail.length;
  if (n < 2) return { vx: 0, vy: 0, speed: 0 };
  const last = trail[n - 1];
  let first = trail[n - 2];
  for (let i = n - 2; i >= 0; i--) {
    if (last.t - trail[i].t > FLICK_WINDOW) break;
    first = trail[i];
  }
  const dt = last.t - first.t;
  if (dt <= 1e-6) return { vx: 0, vy: 0, speed: 0 };
  const vx = (last.x - first.x) / dt;
  const vy = (last.y - first.y) / dt;
  return { vx, vy, speed: Math.hypot(vx, vy) };
}


function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const a = dx * dx + dy * dy;
  const t = a < 1e-9 ? 0 : Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / a));
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}







export function flickSmudgies(sm, x0, y0, x1, y1, vx, vy, { grabbed = null } = {}) {
  const speed = Math.hypot(vx, vy);
  if (!(speed >= FLICK_SPEED)) return [];
  const throwAt = Math.min(FLY_MAX, Math.max(FLY_MIN, speed * FLY_THROW));
  const ux = vx / speed;
  const uy = vy / speed;
  const out = [];
  for (let i = sm.list.length - 1; i >= 0; i--) {
    const s = sm.list[i];
    const reach = TAP_R * Math.max(1, s.size || 1);
    if (s.id !== grabbed && segDist(s.x, s.y, x0, y0, x1, y1) > reach) continue;
    sm.list.splice(i, 1);
    sm.popped++;
    
    const side = (s.x - x0) * uy - (s.y - y0) * ux;
    const spin = (side >= 0 ? 1 : -1) * (7 + throwAt / 150);
    out.push({ id: s.id, kind: s.kind, size: s.size || 1, x: s.x, y: s.y, vx: ux * throwAt, vy: uy * throwAt, spin, angle: 0, t: 0 });
  }
  return out;
}


export function flyStep(f, dt) {
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.angle += f.spin * dt;
  f.t += dt;
}


export function flyGone(f) {
  const m = 20 * (f.size || 1);
  return f.t >= FLY_LIFE || f.x < -m || f.x > PIECE_W + m || f.y < -m || f.y > PIECE_H + m;
}
