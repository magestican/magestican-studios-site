

import { MODULE } from '../sim/home.js';

export const CELL = 0.5;



export function clip(nx, ny, x0, y0, cell, f) {
  const v = new Float32Array((nx + 1) * (ny + 1)), id = new Map(), pts = [], tris = [], rim = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(x0 + i * cell, y0 + j * cell);
  const point = (key, make) => { let n = id.get(key); if (n === undefined) { n = pts.length; pts.push(make()); id.set(key, n); } return n; };
  const corner = (i, j) => point(j * (nx + 1) + i, () => [x0 + i * cell, y0 + j * cell]);
  const cross = (i, j, k, l) => { 
    if (k < i || l < j) [i, j, k, l] = [k, l, i, j];
    return point(-1 - ((j * (nx + 1) + i) * 2 + (l > j ? 1 : 0)), () => {
      const a = v[j * (nx + 1) + i], b = v[l * (nx + 1) + k], t = a / (a - b);
      return [x0 + (i + (k - i) * t) * cell, y0 + (j + (l - j) * t) * cell];
    });
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], solid = at.map(([a, b]) => v[b * (nx + 1) + a] > 0);
    if (!solid.includes(true)) continue;
    const poly = [];
    let out = -1, first = -1; 
    for (let k = 0; k < 4; k++) {
      const a = at[k], b = at[(k + 1) % 4];
      if (solid[k]) poly.push(corner(...a));
      if (solid[k] === solid[(k + 1) % 4]) continue;
      const p = cross(...a, ...b);
      poly.push(p);
      if (solid[k]) out = p; else if (out >= 0) { rim.push([out, p]); out = -1; } else first = p;
    }
    if (out >= 0 && first >= 0) rim.push([out, first]);
    for (let k = 1; k + 1 < poly.length; k++) tris.push(poly[0], poly[k], poly[k + 1]);
  }
  return { pts, tris, rim };
}


export const soilGrid = (col, row, open) => clip(MODULE.w / CELL, MODULE.h / CELL, (col - 0.5) * MODULE.w, -(row + 1) * MODULE.h, CELL, open);


export function near(parts, col, row, pad = 4) {
  const x0 = (col - 0.5) * MODULE.w - pad, x1 = (col + 0.5) * MODULE.w + pad, y1 = -row * MODULE.h + pad, y0 = -(row + 1) * MODULE.h - pad;
  const inside = (p) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;
  return {
    rooms: parts.rooms.filter(({ r }) => r.x + r.hw > x0 && r.x - r.hw < x1 && r.y + r.h > y0 && r.y < y1),
    tunnels: parts.tunnels.filter((t) => { for (let i = t.from; i < t.to; i++) if (inside(t.pts[i])) return true; return false; }),
  };
}

export const soilKey = (parts) => [...parts.rooms.map(({ r, k }) => `${r.id}:${Math.round(k * 40)}`), ...parts.tunnels.map((t) => `${t.e.id}:${t.from}-${t.to}`)].join('|');
