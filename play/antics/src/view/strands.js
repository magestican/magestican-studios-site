


import { openness } from '../sim/home.js';

export const LANES = [-2.9, -1.15, 1.15, 2.9];
export const DEEP = 0.35; 
const STEP = 0.4, REACH = 16; 
const buried = (p, parts) => openness(p.x, p.y, parts) >= DEEP;


function onward(end, before, parts) {
  const l = Math.hypot(end.x - before.x, end.y - before.y) || 1, dx = (end.x - before.x) / l, dy = (end.y - before.y) / l, out = [];
  for (let i = 1; i <= REACH; i++) {
    const p = { x: end.x + dx * STEP * i, y: end.y + dy * STEP * i - 0.006 * i * i };
    out.push(p);
    if (buried(p, parts)) return out;
  }
  const up = [], lean = dx >= 0 ? 0.12 : -0.12;
  for (let i = 1; i < 60; i++) {
    const p = { x: end.x + lean * i * STEP, y: end.y + STEP * i };
    up.push(p);
    if (buried(p, parts)) break;
  }
  up.forEach((p, i) => { p.hang = Math.sin((Math.PI * (i + 1)) / up.length); }); 
  return up;
}

export function strands(run, parts) {
  const mid = run.map((p) => ({ x: p.x - p.nx * 0.27, y: p.y - p.ny * 0.27 })), n = mid.length;
  const line = [...onward(mid[0], mid[1], parts).reverse(), ...mid, ...onward(mid[n - 1], mid[n - 2], parts)];
  return LANES.map((z, k) => line.map((p, i) => ({ x: p.x + (p.hang ?? 0) * (Math.sin(i * 0.55 + k * 2.3) * 0.34 + Math.sin(i * 0.21 + k) * 0.22), y: p.y + Math.sin(i * 0.8 + k * 2.1) * 0.05, z: z + Math.sin(i * 0.45 + k * 1.7 + run[0].x) * 0.32 })));
}
