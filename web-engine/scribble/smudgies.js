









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






export const KINDS = {
  plain: { size: 1, walk: 1, blot: 1, hits: 1 },
  quick: { size: 0.8, walk: 1.8, blot: 0.8, hits: 1 },
  chunky: { size: 1.35, walk: 0.6, blot: 1, hits: 2 },
};
export const QUICK_FROM = 15;
export const CHUNKY_FROM = 30;


export function kindAt(t, r) {
  if (t < QUICK_FROM) return 'plain';
  if (t < CHUNKY_FROM) return r < 0.35 ? 'quick' : 'plain';
  return r < 0.3 ? 'quick' : r < 0.55 ? 'chunky' : 'plain';
}






export function createSmudgies(seed = 1, { origin = null, max = MAX_LATE } = {}) {
  return { list: [], nextId: 1, t: 0, spawnIn: SPAWN_FIRST, rand: rng(seed), popped: 0, origin, max };
}




export const FAIR_MAX = 6;




export const SMUDGIE_SPACING = 36;




export const SIT_BOX = { left: 14, right: 14, top: 19, bottom: 15 };



function nearestPaintLocal(grid, cols, cell, x, y, taken = [], k = 1) {
  let best = null;
  let bestD = Infinity;
  let free = null;
  let freeD = Infinity;
  const near = (SMUDGIE_SPACING * Math.max(1, k)) ** 2;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== PAINT) continue;
    const cx = ((i % cols) + 0.5) * cell;
    const cy = (Math.floor(i / cols) + 0.5) * cell;
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
    if (d < freeD && !taken.some((p) => (p.x - cx) ** 2 + (p.y - cy) ** 2 < near)) { freeD = d; free = { x: cx, y: cy }; }
  }
  const t = free || best;
  return t && sitSpot(t, k);
}



export function sitSpot(p, k = 1) {
  return {
    x: Math.min(PIECE_W - SIT_BOX.right * k, Math.max(SIT_BOX.left * k, p.x)),
    y: Math.min(PIECE_H - SIT_BOX.bottom * k, Math.max(SIT_BOX.top * k, p.y)),
  };
}


export function spacingOf(p, q) {
  return SMUDGIE_SPACING * Math.max(1, ((p.size || 1) + (q.size || 1)) / 2);
}



function keepApart(list, onPage = false) {
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      const p = list[a];
      const q = list[b];
      if (!onPage && (!p.out || !q.out)) continue;
      let dx = q.x - p.x;
      let dy = q.y - p.y;
      let d = Math.hypot(dx, dy);
      const room = spacingOf(p, q);
      if (d >= room) continue;
      if (d < 0.01) { dx = q.id > p.id ? 1 : -1; dy = 0; d = 1; }
      const push = (room - d) / 2 + 0.01;
      p.x -= (dx / d) * push;
      p.y -= (dy / d) * push;
      q.x += (dx / d) * push;
      q.y += (dy / d) * push;
      
      
      
      for (const s of [p, q]) if (onPage || s.sit > 0) Object.assign(s, sitSpot(s, s.size || 1));
    }
  }
}





export function smudgeTick(sm, page, dt, { cols, cell, seat = 0 }) {
  const events = [];
  sm.t += dt;
  const max = Math.min(sm.max ?? MAX_LATE, MAX_START + Math.floor(sm.t / MAX_STEP_SEC));
  const hasPaint = page.counts[seat] > 0;
  sm.spawnIn -= dt;
  if (sm.spawnIn <= 0 && hasPaint && sm.list.length < max) {
    const gap = Math.max(SPAWN_GAP_MIN, SPAWN_GAP_START - sm.t / 40);
    sm.spawnIn = gap * (0.85 + sm.rand() * 0.3);
    const o = sm.origin;
    const x = o ? o.x + (sm.rand() - 0.5) * 16 : PIECE_W * (0.15 + sm.rand() * 0.7);
    
    const kind = sm.t < QUICK_FROM ? 'plain' : kindAt(sm.t, sm.rand());
    const K = KINDS[kind];
    
    
    const y = o ? o.y : PIECE_H - SIT_BOX.bottom * K.size;
    const s = { id: sm.nextId++, kind, size: K.size, hits: K.hits, x: o ? x : sitSpot({ x, y }, K.size).x, y, sit: 0, blotIn: BLOT_DELAY * K.blot };
    sm.list.push(s);
    events.push({ type: 'spawn', id: s.id, kind, x: s.x, y: s.y });
  } else if (sm.spawnIn <= 0) {
    sm.spawnIn = 1;
  }
  const grid = page.grids[seat];
  const taken = [];
  for (const s of sm.list) {
    if (s.rub) s.rub = Math.max(0, s.rub - SCRUB_FADE * dt);
    const k = s.size || 1;
    const walk = WALK * (KINDS[s.kind] || KINDS.plain).walk;
    const t = nearestPaintLocal(grid, cols, cell, s.x, s.y, taken, k);
    s.out = !!t;
    if (t) taken.push(t);
    if (!t) {
      
      
      if (!sm.origin) { Object.assign(s, sitSpot(s, k)); continue; }
      const hx = sm.origin.x - s.x;
      const hy = sm.origin.y - s.y;
      const hd = Math.hypot(hx, hy);
      if (hd > 1) { const st = Math.min(hd, walk * dt); s.x += (hx / hd) * st; s.y += (hy / hd) * st; }
      continue;
    }
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const d = Math.hypot(dx, dy);
    
    if (d > 0) {
      const stp = Math.min(d, walk * dt);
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
      const cells = blotAt(page, seat, s.x, s.y, BLOT_R * k);
      if (cells.length) events.push({ type: 'blot', id: s.id, cells });
    }
  }
  
  
  for (let k = 0; k < 6; k++) keepApart(sm.list, !sm.origin);
  return events;
}






export function tapSmudgie(sm, x, y) {
  const best = nearestIndex(sm, x, y);
  if (best < 0) return null;
  return hitAt(sm, best);
}


function nearestIndex(sm, x, y) {
  let best = -1;
  let bestD = Infinity;
  sm.list.forEach((s, i) => {
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    const reach = TAP_R * Math.max(1, s.size || 1);
    if (d <= reach * reach && d <= bestD) { bestD = d; best = i; }
  });
  return best;
}





export function smudgieAt(sm, x, y) {
  const i = nearestIndex(sm, x, y);
  return i < 0 ? null : sm.list[i];
}


export function hitSmudgie(sm, id) {
  const i = sm.list.findIndex((s) => s.id === id);
  return i < 0 ? null : hitAt(sm, i);
}


function hitAt(sm, i) {
  const hit = sm.list[i];
  hit.rub = 0;
  if ((hit.hits || 1) > 1) {
    hit.hits -= 1;
    hit.size = 1;
    hit.sit = 0; 
    hit.blotIn = BLOT_DELAY;
    return hit;
  }
  hit.hits = 0;
  const [s] = sm.list.splice(i, 1);
  sm.popped++;
  return s;
}




export const SCRUB_NEED = 40;

export const SCRUB_FADE = 20;


function lengthInside(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const a = dx * dx + dy * dy;
  if (a < 1e-9) return 0;
  const fx = x0 - cx;
  const fy = y0 - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * c;
  if (disc <= 0) return 0;
  const sq = Math.sqrt(disc);
  const t0 = Math.max(0, (-b - sq) / (2 * a));
  const t1 = Math.min(1, (-b + sq) / (2 * a));
  return t1 > t0 ? (t1 - t0) * Math.sqrt(a) : 0;
}






export function scrubSmudgies(sm, x0, y0, x1, y1) {
  const out = [];
  for (let i = sm.list.length - 1; i >= 0; i--) {
    const s = sm.list[i];
    const reach = TAP_R * Math.max(1, s.size || 1);
    const inside = lengthInside(x0, y0, x1, y1, s.x, s.y, reach);
    if (inside <= 0) continue;
    s.rub = (s.rub || 0) + inside;
    s.rubT = sm.t;
    if (s.rub >= SCRUB_NEED) out.push(hitAt(sm, i));
  }
  return out;
}
