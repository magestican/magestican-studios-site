









import { PIECE_W, PIECE_H } from './layout.js';
import { PAINT, blotAt } from './paint.js';
import { rng } from './bot.js';






export const SPAWN_FIRST = 3;
export const SPAWN_GAP_START = 3;
export const SPAWN_GAP_MIN = 1.6;
export const SPAWN_GAP_FLOOR = SPAWN_GAP_MIN * 0.85;
export const MAX_START = 4;
export const MAX_LATE = 12; 
export const MAX_STEP_SEC = 8;
export const WALK = 32; 
export const BLOT_DELAY = 2.5; 
export const BLOT_GAP = 1.4;
export const BLOT_R = 9;
export const TAP_R = 34; 






export function createSmudgies(seed = 1, { origin = null } = {}) {
  return { list: [], nextId: 1, t: 0, spawnIn: SPAWN_FIRST, rand: rng(seed), popped: 0, origin };
}




export const SMUDGIE_SPACING = 36;




export const SIT_BOX = { left: 14, right: 14, top: 19, bottom: 15 };



function nearestPaintLocal(grid, cols, cell, x, y, taken = []) {
  let best = null;
  let bestD = Infinity;
  let free = null;
  let freeD = Infinity;
  const near = SMUDGIE_SPACING * SMUDGIE_SPACING;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== PAINT) continue;
    const cx = ((i % cols) + 0.5) * cell;
    const cy = (Math.floor(i / cols) + 0.5) * cell;
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
    if (d < freeD && !taken.some((p) => (p.x - cx) ** 2 + (p.y - cy) ** 2 < near)) { freeD = d; free = { x: cx, y: cy }; }
  }
  const t = free || best;
  return t && sitSpot(t);
}



function sitSpot(p) {
  return {
    x: Math.min(PIECE_W - SIT_BOX.right, Math.max(SIT_BOX.left, p.x)),
    y: Math.min(PIECE_H - SIT_BOX.bottom, Math.max(SIT_BOX.top, p.y)),
  };
}



function keepApart(list) {
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      const p = list[a];
      const q = list[b];
      if (!p.out || !q.out) continue;
      let dx = q.x - p.x;
      let dy = q.y - p.y;
      let d = Math.hypot(dx, dy);
      if (d >= SMUDGIE_SPACING) continue;
      if (d < 0.01) { dx = q.id > p.id ? 1 : -1; dy = 0; d = 1; }
      const push = (SMUDGIE_SPACING - d) / 2 + 0.01;
      p.x -= (dx / d) * push;
      p.y -= (dy / d) * push;
      q.x += (dx / d) * push;
      q.y += (dy / d) * push;
      
      
      for (const s of [p, q]) if (s.sit > 0) Object.assign(s, sitSpot(s));
    }
  }
}





export function smudgeTick(sm, page, dt, { cols, cell }) {
  const events = [];
  sm.t += dt;
  const max = Math.min(MAX_LATE, MAX_START + Math.floor(sm.t / MAX_STEP_SEC));
  const hasPaint = page.counts[0] > 0;
  sm.spawnIn -= dt;
  if (sm.spawnIn <= 0 && hasPaint && sm.list.length < max) {
    const gap = Math.max(SPAWN_GAP_MIN, SPAWN_GAP_START - sm.t / 40);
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
  const taken = [];
  for (const s of sm.list) {
    const t = nearestPaintLocal(grid, cols, cell, s.x, s.y, taken);
    s.out = !!t;
    if (t) taken.push(t);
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
    
    if (d > 0) {
      const stp = Math.min(d, WALK * dt);
      s.x += (dx / d) * stp;
      s.y += (dy / d) * stp;
    }
    if (d > BLOT_R * 0.6) {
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
  
  
  for (let k = 0; k < 6; k++) keepApart(sm.list);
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
