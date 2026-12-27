





import { stackMesh } from '../ps1Mesh.mjs';

const mid = (r) => [0, 1, 2].map((k) => r.pts.reduce((s, p) => s + p[k], 0) / r.pts.length);


function facing(r) {
  const c = [0, 0, 0];
  r.pts.forEach((p, i) => {
    const q = r.pts[(i + 1) % r.pts.length];
    for (let k = 0; k < 3; k += 1) c[k] += p[(k + 1) % 3] * q[(k + 2) % 3] - p[(k + 2) % 3] * q[(k + 1) % 3];
  });
  return c;
}


export function solid(rings, { capFirst = false, capLast = false } = {}) {
  const a = mid(rings[0]); const b = mid(rings[rings.length - 1]);
  const n = rings.map(facing).reduce((m, c) => (Math.hypot(...c) > Math.hypot(...m) ? c : m), [0, 0, 0]);
  const insideOut = (b[0] - a[0]) * n[0] + (b[1] - a[1]) * n[1] + (b[2] - a[2]) * n[2] > 0;
  return insideOut ? stackMesh([...rings].reverse(), { capFirst: capLast, capLast: capFirst }) : stackMesh(rings, { capFirst, capLast });
}






export function ringX(x, rz, ry, n, { cy = 0, cz = 0, v = 0 } = {}) {
  const pts = []; const uv = [];
  for (let j = 0; j < n; j += 1) {
    const a = -(j / n) * Math.PI * 2;
    pts.push([x, cy + Math.cos(a) * ry, cz + Math.sin(a) * rz]);
    uv.push([j / n, v]);
  }
  return { pts, uv };
}


export function ringY(y, rx, rz, n, { cx = 0, cz = 0, v = 0 } = {}) {
  return { pts: ringX(0, rz, rx, n).pts.map(([, a, b]) => [cx + a, y, cz + b]), uv: Array.from({ length: n }, (_, j) => [j / n, v]) };
}





export const folded = (r, end) => ({ ...r, uv: r.uv.map(([u, v]) => [u, 2 * end - v]) });
