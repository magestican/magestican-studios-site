














export const CELL = 5;
export let PIECE_W = 300;
export let PIECE_H = 400;
export let COLS_PER_PIECE = PIECE_W / CELL; 
export let ROWS_PER_PIECE = PIECE_H / CELL; 
export const GAP = 12; 

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;





const COLS = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3, 12: 3 };


const WIDE_COLS = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6, 12: 6 };
export const SHAPES = Object.freeze(['tall', 'wide']);



const SPEC = /^([TL])(\d{1,2})$/;


export function isShape(shape) {
  return shape === 'tall' || shape === 'wide' || SPEC.test(String(shape));
}


export function pieceDims(shape = 'tall') {
  return String(shape).startsWith('L') && SPEC.test(shape) ? { w: 400, h: 300 } : { w: 300, h: 400 };
}


export function usePiece(shape = 'tall') {
  const d = pieceDims(shape);
  PIECE_W = d.w;
  PIECE_H = d.h;
  COLS_PER_PIECE = d.w / CELL;
  ROWS_PER_PIECE = d.h / CELL;
}

export function gridFor(n, shape = 'tall') {
  if (!Number.isInteger(n) || n < 1 || n > MAX_PLAYERS) throw new RangeError(`players must be 1..12 (1 = Quiet Painting), got ${n}`);
  const m = SPEC.exec(String(shape));
  const cols = m ? Math.max(1, Math.min(n, Number(m[2]))) : (shape === 'wide' ? WIDE_COLS : COLS)[n];
  const rows = Math.ceil(n / cols);
  return { cols, rows };
}


export function pageSize(n, shape = 'tall') {
  const { cols, rows } = gridFor(n, shape);
  const d = pieceDims(shape);
  return { w: cols * d.w + (cols + 1) * GAP, h: rows * d.h + (rows + 1) * GAP };
}





export function pieceRects(n, shape = 'tall') {
  const { cols, rows } = gridFor(n, shape);
  const { w } = pageSize(n, shape);
  const { w: pw, h: ph } = pieceDims(shape);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    const c = i % cols;
    const rowW = inRow * pw + (inRow - 1) * GAP;
    const x0 = (w - rowW) / 2;
    out.push({ seat: i, x: x0 + c * (pw + GAP), y: GAP + r * (ph + GAP), w: pw, h: ph });
  }
  return out;
}







export function pickShape(n, w, h) {
  const specs = [];
  for (const o of ['T', 'L']) for (let c = 1; c <= n; c++) specs.push(`${o}${c}`);
  const pageFit = (shape) => { const p = pageSize(n, shape); return Math.min(w / p.w, h / p.h); };
  const score = (shape) => { const d = pieceDims(shape); return Math.sqrt(pageFit(shape) * Math.min(w / d.w, h / d.h)); };
  
  
  const floor = 0.8 * Math.max(...specs.map(pageFit));
  let best = 'tall';
  let bestScore = score('tall') * 1.05;
  for (const s of specs) {
    if (pageFit(s) < floor) continue;
    const v = score(s);
    if (v > bestScore) { best = s; bestScore = v; }
  }
  return best;
}


export function seatAt(rects, x, y) {
  for (const p of rects) if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return p.seat;
  return -1;
}
