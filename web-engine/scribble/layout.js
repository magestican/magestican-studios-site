








export const PIECE_W = 300;
export const PIECE_H = 400;
export const CELL = 5;
export const COLS_PER_PIECE = PIECE_W / CELL; 
export const ROWS_PER_PIECE = PIECE_H / CELL; 
export const GAP = 12; 

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;





const COLS = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3, 12: 3 };


const WIDE_COLS = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6, 12: 6 };
export const SHAPES = Object.freeze(['tall', 'wide']);

export function gridFor(n, shape = 'tall') {
  if (!Number.isInteger(n) || n < 1 || n > MAX_PLAYERS) throw new RangeError(`players must be 1..12 (1 = Quiet Painting), got ${n}`);
  const cols = (shape === 'wide' ? WIDE_COLS : COLS)[n];
  const rows = Math.ceil(n / cols);
  return { cols, rows };
}


export function pageSize(n, shape = 'tall') {
  const { cols, rows } = gridFor(n, shape);
  return { w: cols * PIECE_W + (cols + 1) * GAP, h: rows * PIECE_H + (rows + 1) * GAP };
}





export function pieceRects(n, shape = 'tall') {
  const { cols, rows } = gridFor(n, shape);
  const { w } = pageSize(n, shape);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    const c = i % cols;
    const rowW = inRow * PIECE_W + (inRow - 1) * GAP;
    const x0 = (w - rowW) / 2;
    out.push({ seat: i, x: x0 + c * (PIECE_W + GAP), y: GAP + r * (PIECE_H + GAP), w: PIECE_W, h: PIECE_H });
  }
  return out;
}


export function pickShape(n, w, h) {
  const fit = (shape) => { const p = pageSize(n, shape); return Math.min(w / p.w, h / p.h); };
  return fit('wide') > fit('tall') * 1.05 ? 'wide' : 'tall';
}


export function seatAt(rects, x, y) {
  for (const p of rects) if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return p.seat;
  return -1;
}
