






export const TALL = 2 / Math.sqrt(3);
export const MAX_CELLS = 26;         

const r1 = (n) => Math.floor(n * 10) / 10;
const rowsHigh = (rows, cell, gap) => cell * TALL * (1 + 0.75 * (rows - 1)) + (rows - 1) * gap * 0.866;







export function tableLayout({ w, h, words = MAX_CELLS }) {
  const side = h < 480 && w > h * 1.3;
  const wide = !side && w >= 900;
  const mode = side ? 'side' : wide ? 'wide' : 'tall';
  const gutter = wide ? 24 : w < 350 ? 12 : 16;
  const gap = wide ? 16 : h < 540 ? 6 : 10;             
  const cellGap = wide ? 6 : 5;                         
  const head = 50;                                      
  const word = wide ? 72 : h < 540 && !side ? 46 : 56;  
  const button = wide ? 60 : h < 540 && !side ? 48 : 56;
  const list = wide ? 300 : 0;                          
  const inner = Math.min(w, 1120) - 2 * gutter;

  
  const room = side ? h - 2 * gap - 14 : 0;
  const cellMax = wide ? 168 : 132;
  const hiveW = (c) => 3 * c + 2 * cellGap;
  let col = wide ? Math.min(inner - list - 32, 620) : inner;
  let cell;
  if (side) {
    cell = Math.min((room - 2 * cellGap * 0.866) / (TALL * 2.5), cellMax, (inner * 0.52 - 2 * cellGap) / 3);
    col = inner - hiveW(cell) - 24;
  }
  
  
  const small = (rows) => {
    const cols = Math.ceil((words - 1) / rows);
    const big = 1 + 0.75 * (rows - 1);
    return { rows, cols, size: Math.min((col - (cols + 2) * 2 - (rows - 1) * 1.5) / (cols + 1 + big), wide ? 40 : 30) };
  };
  let comb = small(2);
  if (comb.size < 20) comb = small(3);
  const combH = rowsHigh(comb.rows, comb.size, 2);
  if (!side) {
    const left = h - (gap + head + gap + combH + gap + word + gap + gap + button + 14);
    cell = Math.min((left - 2 * cellGap * 0.866) / (TALL * 2.5), (col - 2 * cellGap) / 3, cellMax);
  }
  cell = r1(Math.max(44, cell));
  return {
    mode, gutter, gap, cellGap, head, word, button, list, cell, cellH: r1(cell * TALL),
    hiveW: r1(hiveW(cell)), hiveH: r1(rowsHigh(3, cell, cellGap)), col: r1(col),
    combCols: comb.cols, combRows: comb.rows, combCell: r1(comb.size), combH: r1(combH), combBig: r1(combH / TALL),
  };
}


export function tableHeight(l) {
  if (l.mode === 'side') return Math.max(l.hiveH + 2 * l.gap, l.gap + l.head + l.gap + l.combH + l.gap + l.word + l.gap + l.button + l.gap);
  return l.gap + l.head + l.gap + l.combH + l.gap + l.word + l.gap + l.hiveH + l.gap + l.button + 14;
}


export function hivePlaces({ cell, cellGap, cellH, hiveW, hiveH }) {
  const step = cell + cellGap;
  const down = cellH * 0.75 + cellGap * 0.866;
  const x = hiveW / 2; const y = hiveH / 2;
  return [
    [x, y], [x + step / 2, y - down], [x + step, y], [x + step / 2, y + down],
    [x - step / 2, y + down], [x - step, y], [x - step / 2, y - down],
  ].map(([px, py]) => ({ x: r1(px), y: r1(py) }));
}





export function combPlaces({ combCols, combRows, combCell, combBig, combH, col }, words) {
  const step = combCell + 2;
  const left = Math.ceil(combCols / 2);
  const wide = combCols * step + step + combBig + 2;                 
  const x0 = (col - wide) / 2 + step / 2;
  const middle = x0 + left * step + combBig / 2;
  const small = Array.from({ length: words - 1 }, (_, i) => {
    const row = Math.floor(i / combCols); const c = i % combCols;
    const push = ((combRows - 1 - row) % 2) * (step / 2);
    return {
      x: r1(c < left ? x0 - push + combCell / 2 + c * step : middle + combBig / 2 + 2 + push + combCell / 2 + (c - left) * step),
      y: r1((combCell * TALL) / 2 + row * (combCell * TALL * 0.75 + 1.73)),
    };
  });
  return [{ x: r1(middle), y: r1(combH / 2), big: true }, ...small];
}






export function titleComb({ w, h }, rows) {
  const side = h < 480 && w > h * 1.3;
  const gap = 4;
  const long = Math.max(...rows.map((r) => [...r].length));
  const from = side ? Math.floor(w * 0.6) : h - Math.min(270, Math.max(218, h * 0.36));
  const roomW = (side ? from : w) - 28; const roomH = (side ? h : from) - 20;
  const size = Math.floor(Math.min(roomW / (long + 0.5) - gap, (roomH / (1 + 0.75 * (rows.length - 1)) - gap) / TALL, 124));
  const step = size + gap; const down = size * TALL * 0.75 + gap * 0.866;
  const cx = (side ? from : w) / 2; const cy = (side ? h : from) / 2;
  const span = long + 0.5;
  const starts = rows.map((r, i) => Math.round((span - [...r].length) / 2 - (i % 2) / 2));
  const x0 = cx - (span * step) / 2 + step / 2;
  const y0 = cy - ((rows.length - 1) * down) / 2;
  const above = Math.ceil((y0 + size) / down); const below = Math.ceil((h - y0 + size) / down);
  const out = Math.ceil((x0 + size) / step); const across = Math.ceil((w - x0 + size) / step);
  const cells = [];
  for (let r = -above; r <= below; r += 1) {
    const odd = Math.abs(r) % 2; const line = [...(rows[r] ?? '')];
    for (let c = -out; c <= across; c += 1) {
      cells.push({ x: r1(x0 + (c + odd / 2) * step), y: r1(y0 + r * down), ch: line[c - (starts[r] ?? 0)] ?? '' });
    }
  }
  return { size, from, side, cells };
}
