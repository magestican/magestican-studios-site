





import { stepAside } from './wayMarks.js';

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





const logsBox = (place) => {
  const xs = place.outline.map((p) => p[0]);
  const ys = place.outline.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
const onDeck = (fig, place) => inside([(fig[0] + fig[2]) / 2, fig[3]], place.deck);


export function withRaft(fig, place) {
  if (!place?.outline?.length || !onDeck(fig, place)) return fig;
  const logs = logsBox(place);
  return [Math.min(fig[0], logs[0]), Math.min(fig[1], logs[1]), Math.max(fig[2], logs[2]), Math.max(fig[3], logs[3])];
}






export function slideCrosses(from, to, place) {
  if (!from || !place?.outline?.length) return false;
  const logs = logsBox(place);
  
  for (let i = 0; i <= 24; i += 1) {
    const f = i / 24;
    const box = from.map((v, k) => v + (to[k] - v) * f);
    if (!(box[0] >= logs[2] || logs[0] >= box[2] || box[1] >= logs[3] || logs[1] >= box[3])) return true;
  }
  return false;
}





export function stepAsideRaft(tags, him, place, clear, top, bottom, left, right) {
  let first = tags.map(([, t, , b]) => [0, (t + b) / 2]);
  const waiting = place?.outline?.length && !onDeck(him, place);
  if (waiting) first = stepAside(tags, logsBox(place), clear, top, bottom, left, right);
  const moved = tags.map(([l, t, r, b], i) => [l + first[i][0], first[i][1] - (b - t) / 2, r + first[i][0], first[i][1] + (b - t) / 2]);
  
  return stepAside(moved, withRaft(him, place), clear, top, bottom, left, right, waiting ? [logsBox(place)] : [])
    .map(([dx, y], i) => [first[i][0] + dx, y]);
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
