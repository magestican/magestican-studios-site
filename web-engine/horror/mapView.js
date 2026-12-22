






import { mapAxes, mapProject } from './minimap.js';
import { runRect } from './level.js';






export function mapLens(w, h) {
  return { pitch: 0.92, eye: 34, focal: w * 0.92, cx: w / 2, cy: h * 0.7 };
}

const CELL = 2;          


export function createTrail(deck) {
  return {
    deck,
    runs: deck.runs.map((r) => {
      const q = runRect(r);
      const len = r.axis === 'z' ? q.z1 - q.z0 : q.x1 - q.x0;
      return new Array(Math.max(1, Math.ceil(len / CELL))).fill(false);
    }),
    rooms: new Set(),
  };
}

const inside = (m, x, z) => x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1;


export function stepTrail(trail, x, z) {
  trail.deck.runs.forEach((r, i) => {
    const q = runRect(r);
    if (!inside(q, x, z)) return;
    const c = Math.floor((r.axis === 'z' ? z - q.z0 : x - q.x0) / CELL);
    const cells = trail.runs[i];
    for (const k of [c - 1, c, c + 1]) if (k >= 0 && k < cells.length) cells[k] = true;
  });
  for (const m of [...trail.deck.rooms, ...(trail.deck.halls || [])]) if (inside(m, x, z)) trail.rooms.add(m);
}


export function walkedRects(trail) {
  const out = [];
  trail.deck.runs.forEach((r, i) => {
    const q = runRect(r); const cells = trail.runs[i];
    const end = r.axis === 'z' ? q.z1 : q.x1;
    for (let a = 0; a < cells.length; a += 1) {
      if (!cells[a]) continue;
      let b = a; while (b + 1 < cells.length && cells[b + 1]) b += 1;
      const lo = (r.axis === 'z' ? q.z0 : q.x0) + a * CELL;
      const hi = Math.min(end, lo + (b - a + 1) * CELL);
      out.push(r.axis === 'z' ? { x0: q.x0, x1: q.x1, z0: lo, z1: hi } : { x0: lo, x1: hi, z0: q.z0, z1: q.z1 });
      a = b;
    }
  });
  for (const m of trail.rooms) out.push({ x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 });
  return out;
}






export function markAt(x, z, player, bearing, lens, w, h, m) {
  const p = mapProject(x, 0, z, player, lens.cx, lens.cy, bearing, lens);
  const box = { l: m.l ?? m, r: w - (m.r ?? m), t: m.t ?? m, b: h - (m.b ?? m) };
  if (p && p[0] >= box.l && p[0] <= box.r && p[1] >= box.t && p[1] <= box.b) return { x: p[0], y: p[1], pinned: false };
  
  
  const { forward, right } = mapAxes(bearing);
  const dx = x - player.x; const dz = z - player.z;
  let ux = dx * right.x + dz * right.z; let uy = -(dx * forward.x + dz * forward.z);
  const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n;
  let t = Infinity;
  if (ux > 1e-6) t = Math.min(t, (box.r - lens.cx) / ux);
  if (ux < -1e-6) t = Math.min(t, (box.l - lens.cx) / ux);
  if (uy > 1e-6) t = Math.min(t, (box.b - lens.cy) / uy);
  if (uy < -1e-6) t = Math.min(t, (box.t - lens.cy) / uy);
  return { x: lens.cx + ux * t, y: lens.cy + uy * t, pinned: true };
}


export function isHunting(b) {
  return !!(b.alive && b.anim && (b.kind === 'horse' || b.anim.state !== 'dormant') && !(b.fatigue && b.fatigue.gaveUp));
}
