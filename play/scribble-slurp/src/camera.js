





import { PAINT } from '../../../web-engine/scribble/paint.js';

export const CAM_ZOOM = 1.8;
export const CAM_BOX = 0.3; 
const CAM_RATE = 14; 
const PHONE_MAX_W = 700; 


export function cameraOn({ coarse, width }) {
  return Boolean(coarse) && width < PHONE_MAX_W;
}


function nudge(o, p, lo, hi) {
  if (p < lo) return o + (lo - p);
  if (p > hi) return o - (p - hi);
  return o;
}


function clampAxis(o, len, a, w) {
  if (len <= w) return a + (w - len) / 2;
  return Math.min(a, Math.max(a + w - len, o));
}





export function cameraTarget({ prev, base, size, area, zoom = CAM_ZOOM, focus, lead = 0, box = CAM_BOX }) {
  const s = base.s * zoom;
  let x;
  let y;
  if (prev && Math.abs(prev.s - s) < 1e-9) {
    x = prev.x;
    y = prev.y;
  } else {
    x = area.x + area.w / 2 - focus.x * s;
    y = area.y + area.h / 2 - focus.y * s;
  }
  x = nudge(x, x + focus.x * s, area.x + area.w * box, area.x + area.w * (1 - box));
  const yLo = area.y + area.h * box;
  const yHi = Math.max(yLo, Math.min(area.y + area.h * (1 - box), area.y + area.h - lead));
  y = nudge(y, y + focus.y * s, yLo, yHi);
  return { x: clampAxis(x, size.w * s, area.x, area.w), y: clampAxis(y, size.h * s, area.y, area.h), s };
}


export function easeView(v, t, dt, reduced) {
  if (reduced || !v) return { ...t };
  const k = 1 - Math.exp(-CAM_RATE * dt);
  return { x: v.x + (t.x - v.x) * k, y: v.y + (t.y - v.y) * k, s: v.s + (t.s - v.s) * k };
}


export function nearestDrinkable(page, seat, x, y, centre) {
  let best = null;
  let bestD = Infinity;
  for (let s = 0; s < page.n; s++) {
    if (s === seat || page.counts[s] <= 0) continue;
    const g = page.grids[s];
    for (let i = 0; i < g.length; i++) {
      if (g[i] !== PAINT) continue;
      const c = centre(page, s, i);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD) { bestD = d; best = { x: c.x, y: c.y, seat: s }; }
    }
  }
  return best;
}





export function edgeHint({ view, area, from, to, pad = 18 }) {
  const tx = view.x + to.x * view.s;
  const ty = view.y + to.y * view.s;
  if (tx >= area.x && tx <= area.x + area.w && ty >= area.y && ty <= area.y + area.h) return null;
  const fx = Math.min(area.x + area.w - pad, Math.max(area.x + pad, view.x + from.x * view.s));
  const fy = Math.min(area.y + area.h - pad, Math.max(area.y + pad, view.y + from.y * view.s));
  const dx = tx - fx;
  const dy = ty - fy;
  let k = Infinity; 
  if (dx > 0) k = Math.min(k, (area.x + area.w - pad - fx) / dx);
  if (dx < 0) k = Math.min(k, (area.x + pad - fx) / dx);
  if (dy > 0) k = Math.min(k, (area.y + area.h - pad - fy) / dy);
  if (dy < 0) k = Math.min(k, (area.y + pad - fy) / dy);
  if (!Number.isFinite(k)) return null;
  return { x: fx + dx * k, y: fy + dy * k, angle: Math.atan2(dy, dx), pad };
}
