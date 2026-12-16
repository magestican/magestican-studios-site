







import { CELL, COLS_PER_PIECE, PIECE_H, PIECE_W, ROWS_PER_PIECE } from './layout.js';

export const BAND = 9; 

const CX = PIECE_W / 2;
const CY = PIECE_H / 2;

function curve(n, f, closed = true) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(f((i / n) * (closed ? Math.PI * 2 : 1)));
  return pts;
}

const SHAPES = {
  star: [curve(10, (t) => {
    const k = Math.round((t / (Math.PI * 2)) * 10);
    const r = k % 2 === 0 ? 125 : 52;
    const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
    return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  })],
  heart: [curve(48, (t) => [CX + 7.2 * 16 * Math.sin(t) ** 3,
    CY - 10 - 7.2 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))])],
  house: [[[55, 190], [150, 90], [245, 190], [245, 330], [55, 330], [55, 190], [245, 190]],
    [[125, 330], [125, 260], [175, 260], [175, 330]]],
  fish: [curve(40, (t) => [CX - 15 + 85 * Math.cos(t), CY + 55 * Math.sin(t)]),
    [[205, 200], [265, 150], [265, 250], [205, 200]]],
  flower: [curve(80, (t) => {
    const r = 40 + 75 * Math.abs(Math.cos(2.5 * t));
    return [CX + Math.cos(t) * r, CY - 30 + Math.sin(t) * r];
  }), [[CX, CY + 85], [CX, 375]]],
  spiral: [curve(90, (u) => {
    const a = u * Math.PI * 6;
    return [CX + Math.cos(a) * (8 + u * 120), CY + Math.sin(a) * (8 + u * 120)];
  }, false)],
  wave: [0, 1, 2].map((k) => curve(30, (u) => [25 + u * 250, 110 + k * 90 + Math.sin(u * Math.PI * 4) * 28], false)),
  crown: [[[50, 300], [50, 130], [100, 210], [150, 100], [200, 210], [250, 130], [250, 300], [50, 300]]],
  rocket: [[[150, 50], [205, 140], [205, 290], [95, 290], [95, 140], [150, 50]],
    [[95, 230], [55, 320], [95, 290]], [[205, 230], [245, 320], [205, 290]],
    curve(24, (t) => [150 + 25 * Math.cos(t), 170 + 25 * Math.sin(t)])],
  tree: [[[150, 50], [235, 170], [190, 170], [255, 280], [45, 280], [110, 170], [65, 170], [150, 50]],
    [[130, 280], [130, 360], [170, 360], [170, 280]]],
  snail: [curve(70, (u) => {
    const a = u * Math.PI * 4;
    return [175 + Math.cos(a) * (6 + u * 70), 190 + Math.sin(a) * (6 + u * 70)];
  }, false), [[40, 265], [260, 265]], [[40, 265], [45, 215], [95, 230]], [[60, 220], [50, 170]], [[75, 225], [85, 175]]],
  cat: [curve(40, (t) => [CX + 95 * Math.cos(t), CY + 30 + 85 * Math.sin(t)]),
    [[72, 180], [70, 80], [125, 140]], [[175, 140], [230, 80], [228, 180]]],
};

export const SHAPE_IDS = Object.freeze(Object.keys(SHAPES));



const LAND_K = 0.75;
const landLines = new Map();


export function shapeLines(id) {
  const lines = SHAPES[id] || [];
  if (PIECE_W <= PIECE_H) return lines;
  if (!landLines.has(id)) {
    landLines.set(id, lines.map((pl) => pl.map(([x, y]) => [PIECE_W / 2 + (x - CX) * LAND_K, PIECE_H / 2 + (y - CY) * LAND_K])));
  }
  return landLines.get(id);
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

const masks = new Map();


export function guideMask(id) {
  const key = `${id}|${PIECE_W}`;
  if (masks.has(key)) return masks.get(key);
  const mask = new Uint8Array(COLS_PER_PIECE * ROWS_PER_PIECE);
  const lines = shapeLines(id);
  const b2 = BAND * BAND;
  for (let row = 0; row < ROWS_PER_PIECE; row++) {
    for (let col = 0; col < COLS_PER_PIECE; col++) {
      const x = (col + 0.5) * CELL;
      const y = (row + 0.5) * CELL;
      outer: for (const pl of lines) {
        for (let k = 1; k < pl.length; k++) {
          if (segDist2(x, y, pl[k - 1][0], pl[k - 1][1], pl[k][0], pl[k][1]) <= b2) {
            mask[row * COLS_PER_PIECE + col] = 1;
            break outer;
          }
        }
      }
    }
  }
  masks.set(key, mask);
  return mask;
}


export function dealShapes(n, seed) {
  let s = (seed >>> 0) || 1;
  const rand = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const ids = [...SHAPE_IDS];
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return Array.from({ length: n }, (_, i) => ids[i % ids.length]);
}
