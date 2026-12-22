














const HI = 1.3; const LO = 0.72;

const FLATS = [[0.82, 0.1, 0.56, 0.80], [-0.6, -0.2, 0.77, 0.82], [-0.35, 0.15, -0.92, 0.80], [0.1, -0.99, 0.05, 0.84]];







export const STONE_KEEP = 0.4;
export function stoneSheet(sheet, keep = STONE_KEEP) {
  const data = new Uint8ClampedArray(sheet.data); const mean = [0, 0, 0]; const n = data.length / 4;
  for (let i = 0; i < data.length; i += 1) if (i % 4 < 3) mean[i % 4] += data[i] / n;
  for (let i = 0; i < data.length; i += 1) if (i % 4 < 3) data[i] = Math.round(mean[i % 4] + (data[i] - mean[i % 4]) * keep);
  return { ...sheet, width: sheet.width, height: sheet.height, data };
}

const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const shade = (ny) => LO + (HI - LO) * (0.5 + 0.5 * ny);


export function rockRadius(x, y, z, radius) {
  const lump = 0.5 + 0.5 * Math.sin(x * 2.7 + 1.3) * Math.cos(z * 3.1 - 0.4) * Math.cos(y * 2.2 + 0.7);
  const chip = 0.5 + 0.5 * Math.sin(x * 7.3 + y * 5.1 + 0.9) * Math.sin(z * 6.7 - y * 4.3);
  let r = radius * (0.80 + 0.14 * lump + 0.06 * chip);
  for (const [nx, ny, nz, d] of FLATS) {
    const c = x * nx + y * ny + z * nz;
    if (c > 0.05) r = Math.min(r, (radius * d) / c);
  }
  return r;
}

export function boulderShape({ radius, detail = 2, tile = 1.1 }) {
  const t = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
  let tris = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6],
    [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7],
    [9, 8, 1]].map((f) => f.map((i) => V[i]));
  const mid = (a, b) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  for (let k = 0; k < detail; k += 1) {
    tris = tris.flatMap(([a, b, c]) => {
      const ab = mid(a, b); const bc = mid(b, c); const ca = mid(c, a);
      return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
    });
  }
  const n = tris.length * 3;
  const position = new Float32Array(n * 3); const normal = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2); const colour = new Float32Array(n * 3);
  let at = 0;
  for (const tri of tris) {
    const P = tri.map((d) => { const r = rockRadius(...d, radius); return d.map((c) => c * r); });
    const e = P[1].map((c, i) => c - P[0][i]); const f = P[2].map((c, i) => c - P[0][i]);
    const N = unit([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]);
    
    const A = N.map(Math.abs);
    const [u, v] = A[1] >= A[0] && A[1] >= A[2] ? [0, 2] : (A[0] >= A[2] ? [2, 1] : [0, 1]);
    for (const p of P) {
      
      const out = Math.hypot(...p) / radius;
      const c = shade(N[1]) * (0.72 + 0.28 * Math.min(1, Math.max(0, (out - 0.8) / 0.16)));
      position.set(p, at * 3); normal.set(N, at * 3); colour.set([c, c, c], at * 3);
      uv.set([p[u] / tile, p[v] / tile], at * 2);
      at += 1;
    }
  }
  return { position, normal, uv, colour };
}








export function boulderStrap({ radius, a, b, w = 0.16, lift = 0.03, segs = 28, tile = 0.5 }) {
  const side = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const position = []; const normal = []; const uv = []; const colour = [];
  const at = (i, s) => {
    const t = (i / segs) * Math.PI * 2;
    const d = a.map((c, k) => c * Math.cos(t) + b[k] * Math.sin(t));
    
    let r = 0;
    for (const q of [-1, -0.5, 0, 0.5, 1]) {
      const p = unit(d.map((c, k) => c + side[k] * ((q * w) / 2 / radius)));
      r = Math.max(r, rockRadius(...p, radius));
    }
    return { p: d.map((c, k) => c * (r + lift) + side[k] * ((s * w) / 2)), q: d.map((c, k) => c * (r - 0.22 * radius) + side[k] * ((s * w) / 2)), d };
  };
  const wraps = Math.max(1, Math.round((2 * Math.PI * radius) / tile));
  for (let i = 0; i < segs; i += 1) {
    for (const [j, s] of [[i, -1], [i + 1, -1], [i + 1, 1], [i, -1], [i + 1, 1], [i, 1]]) {
      const { p, d } = at(j, s);
      position.push(...p); normal.push(...d);
      uv.push((j / segs) * wraps, (s * w) / 2 / tile);
      const c = shade(d[1]);
      colour.push(c, c, c);
    }
    for (const s of [-1, 1]) {
      const P = [at(i, s), at(i + 1, s)];
      const quad = [[0, 'q'], [1, 'q'], [1, 'p'], [0, 'q'], [1, 'p'], [0, 'p']];
      for (const [e, f] of s > 0 ? quad.reverse() : quad) {
        position.push(...P[e][f]); normal.push(...side.map((c) => c * s));
        uv.push(((i + e) / segs) * wraps, (s * w) / 2 / tile + (f === 'q' ? 0.1 : 0));
        const c = shade(P[e].d[1]) * 0.7;
        colour.push(c, c, c);
      }
    }
  }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), uv: Float32Array.from(uv), colour: Float32Array.from(colour) };
}


export function boulderHang(arena, y = arena.boulderHeight) {
  return { top: y + arena.boulderR, foot: y - arena.boulderR, cable: arena.height - (y + arena.boulderR) };
}











export function rockInSight({ x, y, z }, radius, roof) {
  const base = y - radius; const focus = [1.7, 1.15, 0.1];
  return {
    rock: { circles: [{ x, z, r: radius }], h: y + radius, base, focus },
    cable: { circles: [{ x, z, r: 0.1 }], h: roof, base, focus },
  };
}
