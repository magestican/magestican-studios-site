




import { PAINT } from '../../../web-engine/scribble/paint.js';
import { SHAPE_IDS } from '../../../web-engine/scribble/shapes.js';


export function pointsLabel(n) {
  if (!(n > 0)) return '';
  return n === 1 ? '1 line!' : `${n} lines!`;
}


export function sturdyPaintCells(page, seat) {
  const g = page.grids[seat];
  const st = page.sturdy[seat];
  const out = [];
  for (let i = 0; i < g.length; i++) if (st[i] && g[i] === PAINT) out.push(i);
  return out;
}


export function quietShape(current) {
  const i = SHAPE_IDS.indexOf(current);
  return SHAPE_IDS[(i + 1) % SHAPE_IDS.length];
}
