










import { CELL, COLS_PER_PIECE, ROWS_PER_PIECE, pieceRects } from './layout.js';

export const EMPTY = 0;
export const PAINT = 1;
export const BLOT = 2;

const HALF_DIAG = CELL * Math.SQRT1_2;

export function createPage(n) {
  const rects = pieceRects(n);
  return {
    n,
    rects,
    grids: rects.map(() => new Uint8Array(COLS_PER_PIECE * ROWS_PER_PIECE)),
    counts: new Int32Array(n),
  };
}

function segDist2(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - x0) * dx + (py - y0) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = x0 + t * dx - px;
  const ey = y0 + t * dy - py;
  return ex * ex + ey * ey;
}


export function cellsUnder(x0, y0, x1, y1, r) {
  const reach = r + HALF_DIAG;
  const c0 = Math.max(0, Math.floor((Math.min(x0, x1) - reach) / CELL));
  const c1 = Math.min(COLS_PER_PIECE - 1, Math.floor((Math.max(x0, x1) + reach) / CELL));
  const r0 = Math.max(0, Math.floor((Math.min(y0, y1) - reach) / CELL));
  const r1 = Math.min(ROWS_PER_PIECE - 1, Math.floor((Math.max(y0, y1) + reach) / CELL));
  const out = [];
  const reach2 = reach * reach;
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const cx = (col + 0.5) * CELL;
      const cy = (row + 0.5) * CELL;
      if (segDist2(cx, cy, x0, y0, x1, y1) <= reach2) out.push(row * COLS_PER_PIECE + col);
    }
  }
  return out;
}


export function paintStroke(page, seat, x0, y0, x1, y1, r) {
  const g = page.grids[seat];
  let added = 0;
  for (const i of cellsUnder(x0, y0, x1, y1, r)) {
    if (g[i] !== PAINT) { g[i] = PAINT; added++; }
  }
  page.counts[seat] += added;
  return added;
}


export function rubStroke(page, seat, x0, y0, x1, y1, r) {
  const g = page.grids[seat];
  const cleared = [];
  for (const i of cellsUnder(x0, y0, x1, y1, r)) {
    if (g[i] !== EMPTY) {
      if (g[i] === PAINT) page.counts[seat]--;
      g[i] = EMPTY;
      cleared.push(i);
    }
  }
  return cleared;
}





export function slurpAt(page, owner, x, y, r) {
  const hits = [];
  let total = 0;
  for (const p of page.rects) {
    if (p.seat === owner || page.counts[p.seat] <= 0) continue;
    if (x + r < p.x || x - r > p.x + p.w || y + r < p.y || y - r > p.y + p.h) continue;
    const lx = x - p.x;
    const ly = y - p.y;
    const g = page.grids[p.seat];
    const cells = [];
    for (const i of cellsUnder(lx, ly, lx, ly, r)) {
      if (g[i] === PAINT) { g[i] = EMPTY; cells.push(i); }
    }
    if (cells.length) {
      page.counts[p.seat] -= cells.length;
      total += cells.length;
      hits.push({ seat: p.seat, cells });
    }
  }
  return { hits, total };
}


export function blotAt(page, seat, lx, ly, r) {
  const g = page.grids[seat];
  const cells = [];
  for (const i of cellsUnder(lx, ly, lx, ly, r)) {
    if (g[i] === PAINT) { g[i] = BLOT; cells.push(i); }
  }
  page.counts[seat] -= cells.length;
  return cells;
}


export function alive(page) {
  const out = [];
  for (let s = 0; s < page.n; s++) if (page.counts[s] > 0) out.push(s);
  return out;
}


export function cellCentre(page, seat, i) {
  const p = page.rects[seat];
  return { x: p.x + ((i % COLS_PER_PIECE) + 0.5) * CELL, y: p.y + (Math.floor(i / COLS_PER_PIECE) + 0.5) * CELL };
}
