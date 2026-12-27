









export const FINGER_PX = 14;

export const MARGIN_MAX = 0.02;


export const marginFor = (widthPx) => Math.min(MARGIN_MAX, FINGER_PX / Math.max(1, widthPx));

export function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}


export function edgeDistance(poly, x, y) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j];
    const [bx, by] = poly[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}


export function isHit(outline, x, y, margin = 0) {
  if (![x, y].every(Number.isFinite)) return false;
  const m = Math.max(0, Math.min(MARGIN_MAX, Number(margin) || 0));
  return outline.some((poly) => inside(poly, x, y) || edgeDistance(poly, x, y) <= m);
}


export function ringOf(outline) {
  const pts = outline.flat();
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  return { x, y, r: Math.max(...pts.map((p) => Math.hypot(p[0] - x, p[1] - y))) };
}
