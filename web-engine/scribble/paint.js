










import { CELL, COLS_PER_PIECE, ROWS_PER_PIECE, pieceRects, usePiece } from './layout.js';

export const EMPTY = 0;
export const PAINT = 1;
export const BLOT = 2;




export const STURDY_SEC = 0.5;

export const STURDY_BLOTS = 3;

export const LINE_MIN = 30;
export const LINE_CAP = 12;

const HALF_DIAG = CELL * Math.SQRT1_2;

export function createPage(n, shape = 'tall') {
  usePiece(shape); 
  const rects = pieceRects(n, shape);
  return {
    n,
    shape,
    rects,
    grids: rects.map(() => new Uint8Array(COLS_PER_PIECE * ROWS_PER_PIECE)),
    counts: new Int32Array(n),
    sturdy: rects.map(() => new Uint8Array(COLS_PER_PIECE * ROWS_PER_PIECE)), 
    wear: rects.map(() => new Float32Array(COLS_PER_PIECE * ROWS_PER_PIECE)), 
    guides: rects.map(() => null), 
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
  const guide = page.guides[seat];
  const st = page.sturdy[seat];
  for (const i of cellsUnder(x0, y0, x1, y1, r)) {
    if (g[i] !== PAINT) { g[i] = PAINT; added++; }
    if (guide && guide[i]) st[i] = 1;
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
      page.sturdy[seat][i] = 0;
      page.wear[seat][i] = 0;
      cleared.push(i);
    }
  }
  return cleared;
}





export function slurpAt(page, owner, x, y, r, dt = STURDY_SEC) {
  const hits = [];
  let total = 0;
  for (const p of page.rects) {
    if (p.seat === owner || page.counts[p.seat] <= 0) continue;
    if (x + r < p.x || x - r > p.x + p.w || y + r < p.y || y - r > p.y + p.h) continue;
    const lx = x - p.x;
    const ly = y - p.y;
    const g = page.grids[p.seat];
    const st = page.sturdy[p.seat];
    const wear = page.wear[p.seat];
    const cells = [];
    for (const i of cellsUnder(lx, ly, lx, ly, r)) {
      if (g[i] !== PAINT) continue;
      if (st[i] && (wear[i] += dt) < STURDY_SEC - 1e-4) continue; 
      g[i] = EMPTY;
      st[i] = 0;
      wear[i] = 0;
      cells.push(i);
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
  const st = page.sturdy[seat];
  const wear = page.wear[seat]; 
  const cells = [];
  for (const i of cellsUnder(lx, ly, lx, ly, r)) {
    if (g[i] !== PAINT) continue;
    if (st[i] && (wear[i] += 1) < STURDY_BLOTS) continue; 
    g[i] = BLOT;
    cells.push(i);
  }
  page.counts[seat] -= cells.length;
  return cells;
}






export function linePoints(page, seat) {
  const g = page.grids[seat];
  const seen = new Uint8Array(g.length);
  const stack = [];
  let points = 0;
  for (let start = 0; start < g.length; start++) {
    if (g[start] !== PAINT || seen[start]) continue;
    let size = 0;
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop();
      size++;
      const col = i % COLS_PER_PIECE;
      const row = (i - col) / COLS_PER_PIECE;
      for (let dr = -1; dr <= 1; dr++) {
        const rr = row + dr;
        if (rr < 0 || rr >= ROWS_PER_PIECE) continue;
        for (let dc = -1; dc <= 1; dc++) {
          const cc = col + dc;
          if (cc < 0 || cc >= COLS_PER_PIECE || (dr === 0 && dc === 0)) continue;
          const j = rr * COLS_PER_PIECE + cc;
          if (g[j] === PAINT && !seen[j]) { seen[j] = 1; stack.push(j); }
        }
      }
    }
    if (size >= LINE_MIN) points++;
  }
  return Math.min(LINE_CAP, points);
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
