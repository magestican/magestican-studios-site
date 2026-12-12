





export { RIDE_SPEED } from './walks.js';

export const LIE = Object.freeze({ deg: -14, sy: 0.8 }); 

const mean = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];


function lie([x, y], [cx, cy]) {
  const a = (LIE.deg * Math.PI) / 180;
  const [dx, dy] = [x - cx, (y - cy) * LIE.sy];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}






export function raftPlace(at, n, pt) {
  const size = at.k / pt[2];
  const w = n.w * size;
  const h = n.h * size;
  const s = w / n.wide; 
  const raw = (left, top) => n.deck.map(([x, y]) => [left + x * s, top + y * s]);
  
  const [mx, my] = mean(raw(0, 0).map((p) => lie(p, [w / 2, h / 2])));
  const [left, top] = [at.x - mx, at.y - my];
  const c = [left + w / 2, top + h / 2];
  const deck = raw(left, top).map((p) => lie(p, c));
  const corners = [[left, top], [left + w, top], [left + w, top + h], [left, top + h]].map((p) => lie(p, c));
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  const outline = (n.outline ?? []).map(([x, y]) => lie([left + x * s, top + y * s], c));
  return { left, top, w, h, foot: top + h, deck, deckMid: mean(deck), outline,
    seen: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) } };
}


export function inside([x, y], poly, margin = 0) {
  let sign = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const [a, b] = [poly[i], poly[(i + 1) % poly.length]];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const d = (ex * (y - a[1]) - ey * (x - a[0])) / Math.hypot(ex, ey); 
    if (Math.abs(d) < margin) return false;
    const s = Math.sign(d);
    if (sign && s !== sign) return false;
    sign = s;
  }
  return true;
}
