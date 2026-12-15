









import { PIECE_W, PIECE_H } from './layout.js';
import { PAINT, blotAt } from './paint.js';
import { rng } from './bot.js';

export const SPAWN_FIRST = 8;
export const SPAWN_GAP_START = 9;
export const SPAWN_GAP_MIN = 5;
export const MAX_START = 2;
export const MAX_LATE = 4; 
export const LATE_SEC = 120;
export const WALK = 26; 
export const BLOT_DELAY = 2.5; 
export const BLOT_GAP = 1.4;
export const BLOT_R = 9;
export const TAP_R = 34; 






export function createSmudgies(seed = 1, { origin = null } = {}) {
  return { list: [], nextId: 1, t: 0, spawnIn: SPAWN_FIRST, rand: rng(seed), popped: 0, origin };
}

function nearestPaintLocal(grid, cols, cell, x, y) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== PAINT) continue;
    const cx = ((i % cols) + 0.5) * cell;
    const cy = (Math.floor(i / cols) + 0.5) * cell;
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
  }
  return best;
}





export function smudgeTick(sm, page, dt, { cols, cell }) {
  const events = [];
  sm.t += dt;
  const max = sm.t >= LATE_SEC ? MAX_LATE : MAX_START;
  const hasPaint = page.counts[0] > 0;
  sm.spawnIn -= dt;
  if (sm.spawnIn <= 0 && hasPaint && sm.list.length < max) {
    const gap = Math.max(SPAWN_GAP_MIN, SPAWN_GAP_START - sm.t / 30);
    sm.spawnIn = gap * (0.85 + sm.rand() * 0.3);
    const o = sm.origin;
    const x = o ? o.x + (sm.rand() - 0.5) * 16 : PIECE_W * (0.15 + sm.rand() * 0.7);
    const s = { id: sm.nextId++, x, y: o ? o.y : PIECE_H + 10, sit: 0, blotIn: BLOT_DELAY };
    sm.list.push(s);
    events.push({ type: 'spawn', id: s.id, x: s.x, y: s.y });
  } else if (sm.spawnIn <= 0) {
    sm.spawnIn = 1;
  }
  const grid = page.grids[0];
  for (const s of sm.list) {
    const t = nearestPaintLocal(grid, cols, cell, s.x, s.y);
    if (!t) {
      if (!sm.origin) { s.y = Math.min(PIECE_H + 10, s.y + WALK * dt); continue; }
      const hx = sm.origin.x - s.x;
      const hy = sm.origin.y - s.y;
      const hd = Math.hypot(hx, hy);
      if (hd > 1) { const st = Math.min(hd, WALK * dt); s.x += (hx / hd) * st; s.y += (hy / hd) * st; }
      continue;
    }
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d > BLOT_R * 0.6) {
      const stp = Math.min(d, WALK * dt);
      s.x += (dx / d) * stp;
      s.y += (dy / d) * stp;
      s.sit = 0;
      continue;
    }
    s.sit += dt;
    if (s.sit >= s.blotIn) {
      s.blotIn = s.sit + BLOT_GAP;
      const cells = blotAt(page, 0, s.x, s.y, BLOT_R);
      if (cells.length) events.push({ type: 'blot', id: s.id, cells });
    }
  }
  return events;
}


export function tapSmudgie(sm, x, y) {
  let best = -1;
  let bestD = TAP_R * TAP_R;
  sm.list.forEach((s, i) => {
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d <= bestD) { bestD = d; best = i; }
  });
  if (best < 0) return null;
  const [s] = sm.list.splice(best, 1);
  sm.popped++;
  return s;
}
