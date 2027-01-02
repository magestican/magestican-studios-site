



import * as THREE from 'three';

const V = (p) => new THREE.Vector3(...p);
const CREASE = Math.cos((42 * Math.PI) / 180); 
const GROOVE = 0x121110;

const lighter = (hex, t) => { const c = new THREE.Color(hex); return c.lerp(new THREE.Color(0xffffff), t).getHex(); };

const PLATE = (() => {
  const six = [[1, 0.08], [0.56, 0.96], [-0.56, 0.96], [-1, 0.08], [-0.7, -0.94], [0.7, -0.94]]; const out = [];
  six.forEach((p, i) => {
    const before = six[(i + 5) % 6]; const after = six[(i + 1) % 6]; const to = (q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    out.push({ at: to(before, 0.07), face: 'edge' }, { at: to(after, 0.07), face: 'flat' }); if (i === 1) out.push({ at: [0.24, 0.96], face: 'inlay' }, { at: [-0.24, 0.96], face: 'flat' });
  });
  return out;
})();

const PLAIN = [[1, 0.08, 'flat'], [0.56, 0.96, 'flat'], [0.24, 0.96, 'inlay'], [-0.24, 0.96, 'flat'], [-0.56, 0.96, 'flat'], [-1, 0.08, 'flat'], [-0.7, -0.94, 'flat'], [0.7, -0.94, 'flat']].map(([x, y, face]) => ({ at: [x, y], face }));
const BARE = PLAIN.filter((p) => Math.abs(p.at[0]) !== 0.24); 
let light = false;

export const coarse = (on) => { light = on; };
export const isCoarse = () => light;
let slack = 0;

export const rough = (metres) => { slack = metres; };
const NOTHING = { pos: [], nor: [], col: [], rim: [] };

export function needed(ts, at, off) {
  const v = ts.map(at); const keep = new Set([0, ts.length - 1]);
  const split = (a, b) => {
    let worst = off; let w = -1;
    for (let i = a + 1; i < b; i += 1) { const k = (ts[i] - ts[a]) / (ts[b] - ts[a]); let d = 0; for (let j = 0; j < v[i].length; j += 1) d += (v[i][j] - v[a][j] - (v[b][j] - v[a][j]) * k) ** 2; d = Math.sqrt(d); if (d > worst) { worst = d; w = i; } }
    if (w > 0) { keep.add(w); split(a, w); split(w, b); }
  };
  split(0, ts.length - 1); return ts.filter((_, i) => keep.has(i));
}


function between(rows, t, i) {
  let k = 0; while (k < rows.length - 2 && t > rows[k + 1][0]) k += 1;
  const at = (n) => rows[Math.max(0, Math.min(rows.length - 1, n))];
  const [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
  const span = p2[0] - p1[0] || 1; const u = Math.max(0, Math.min(1, (t - p1[0]) / span));
  const slope = (a, b) => (b[0] === a[0] ? 0 : ((b[i] ?? 0) - (a[i] ?? 0)) / (b[0] - a[0])) * span;
  const m1 = slope(p0, p2); const m2 = slope(p1, p3); const a = p1[i] ?? 0; const b = p2[i] ?? 0;
  return (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * m1 + (-2 * u ** 3 + 3 * u * u) * b + (u ** 3 - u * u) * m2;
}

const AWAY = [9, 18, 9, 18, 9, 18]; 

export function skin(points, faces, colors, rims = null) {
  const pos = []; const col = []; const nor = []; const rim = []; const c = new THREE.Color();
  const A = new THREE.Vector3(); const B = new THREE.Vector3(); const C = new THREE.Vector3();
  const key = new Map(); const id = points.map((p) => { const k = p.map((v) => Math.round(v * 500)).join(); if (!key.has(k)) key.set(k, key.size); return key.get(k); });
  const around = Array.from({ length: key.size }, () => []); const kept = [];
  faces.forEach((f, n) => {
    if (id[f[0]] === id[f[1]] || id[f[1]] === id[f[2]] || id[f[0]] === id[f[2]]) return;
    A.set(...points[f[0]]); B.set(...points[f[1]]); C.set(...points[f[2]]);
    const big = B.sub(A).cross(C.sub(A)).clone(); if (big.lengthSq() < 1e-14) return;
    const face = { f, n, big, unit: big.clone().normalize() }; kept.push(face); for (const i of f) around[id[i]].push(face);
  });
  for (const { f, n, unit } of kept) {
    c.set(colors[n]); if (rims) rim.push(...(rims[n] || AWAY));
    for (const i of f) {
      A.set(0, 0, 0); for (const o of around[id[i]]) if (o.unit.dot(unit) > CREASE) A.add(o.big);
      A.normalize(); pos.push(...points[i]); nor.push(A.x, A.y, A.z); col.push(c.r, c.g, c.b);
    }
  }
  return rims ? { pos, nor, col, rim } : { pos, nor, col };
}








export function shell(path, rows, { color, form = 'plate', inlay = null, up = [0, 1, 0], n = 2.4, under = n, seams = [], lines = [], bands = [], ends = [], around = 18, along = 9, groove = 0.05 } = {}) {
  if (light) { seams = []; lines = []; around = Math.min(around, form === 'round' ? 7 : 8); along = path.length > 2 ? Math.min(along, 5) : 1; }
  const far = light && slack > 0;
  const curve = path.length > 2 ? new THREE.CatmullRomCurve3(path.map(V)) : new THREE.LineCurve3(...path.map(V));
  const long = curve.getLength();
  if (far) { if (form === 'round') around = slack > 0.2 ? 4 : 5; if (Math.max(...rows.map(([, w, h]) => Math.max(w, h))) < slack && long < 1.6) return NOTHING; } 
  const cutT = Math.min(0.03, 0.05 / Math.max(0.2, long) + 0.004); const cutA = 0.006;
  const ts = new Map(); const mark = (t, deep = 0) => { const k = Math.max(0, Math.min(1, t)); ts.set(k, Math.max(deep, ts.get(k) || 0)); };
  for (let i = 0; i <= along; i += 1) mark(i / along);
  for (const [t] of rows) mark(t);
  for (const s of seams) for (const t of [...ts.keys()]) if (Math.abs(t - s) < cutT * 2.1 && t > 0 && t < 1) ts.delete(t);
  for (const s of seams) { mark(s - cutT * 2); mark(s - cutT, 1); mark(s + cutT, 1); mark(s + cutT * 2); }
  for (const [a, b] of [...bands, ...(inlay ? [inlay] : [])]) { mark(a); mark(b); }
  const plate = form === 'plate';
  let T = [...ts.keys()].sort((a, b) => a - b);
  if (far) { 
    const hold = [...new Set([0, ...bands.flatMap(([a, b]) => [a, b]), ...(inlay ? inlay.slice(0, 2) : []), 1].map((t) => Math.max(0, Math.min(1, t))))].sort((a, b) => a - b);
    const size = (t) => { const p = curve.getPoint(t); return [p.x, p.y, p.z, ...[1, 2, 3, 4].map((i) => between(rows, t, i))]; };
    T = [0, ...hold.slice(1).flatMap((t, i) => needed(T.filter((x) => x >= hold[i] && x <= t), size, slack).slice(1))];
  }
  const as = new Map(); for (let i = 0; i < around; i += 1) as.set(i / around, 0);
  for (const l of lines) { for (const a of [...as.keys()]) if (Math.abs(a - l) < cutA * 2.1) as.delete(a); as.set(l - cutA * 2, 0); as.set(l - cutA, 1); as.set(l + cutA, 1); as.set(l + cutA * 2, 0); }
  const R = plate ? (far && !inlay ? BARE : light ? PLAIN : PLATE) : [...as.keys()].sort((a, b) => a - b);
  const points = []; const faces = []; const colors = []; const rims = plate ? [] : null; const U = V(up); const side = new THREE.Vector3(); const high = new THREE.Vector3(); const p = new THREE.Vector3();
  const bend = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e);
  for (const t of T) {
    const d = curve.getTangent(t); side.crossVectors(d, U); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); high.crossVectors(side, d);
    const [w, h, ox, oy] = [1, 2, 3, 4].map((i) => between(rows, t, i)); const at = curve.getPoint(t);
    for (const a of R) {
      const cos = plate ? 0 : Math.cos(a * Math.PI * 2); const sin = plate ? 0 : Math.sin(a * Math.PI * 2); const e = sin < 0 ? under : n;
      const deep = 1 - groove * Math.max(ts.get(t), plate ? 0 : as.get(a)); const [sx, sy] = plate ? a.at : [bend(cos, e), bend(sin, e)];
      p.copy(at).addScaledVector(side, sx * Math.max(0.004, w) * deep + ox).addScaledVector(high, sy * Math.max(0.004, h) * deep + oy);
      points.push([p.x, p.y, p.z]);
    }
  }
  const m = R.length;
  for (let i = 0; i < T.length - 1; i += 1) for (let j = 0; j < m; j += 1) {
    const k = (j + 1) % m; const cut = (ts.get(T[i]) && ts.get(T[i + 1])) || (!plate && as.get(R[j]) && as.get(R[k])); const mid = (T[i] + T[i + 1]) / 2;
    const band = bands.find(([a, b]) => mid > a && mid < b); const base = band ? band[2] : color;
    const paint = cut ? GROOVE : plate && R[j].face === 'edge' ? lighter(base, 0.22) : inlay && R[j].face === 'inlay' && mid > inlay[0] && mid < inlay[1] ? inlay[2] : base;
    const [a, b, c, d] = [i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j]; faces.push([a, c, b], [a, d, c]); colors.push(paint, paint);
    if (rims) { const [w0, w1] = [[a, b], [d, c]].map(([p0, p1]) => Math.hypot(...points[p0].map((v, x) => v - points[p1][x]))); rims.push([0, w0, w1, w1, w0, w0], [0, w0, 0, w1, w1, w1]); } 
  }
  if (far) for (const e of [0, 1]) for (let j = 1; j < m - 1; j += 1) { const a = e * (T.length - 1) * m; faces.push(e ? [a, a + j, a + j + 1] : [a, a + j + 1, a + j]); colors.push(ends[e] ?? color); } 
  else [0, T.length - 1].forEach((row, e) => {
    const mid = [0, 1, 2].map((x) => { let s = 0; for (let j = 0; j < m; j += 1) s += points[row * m + j][x]; return s / m; }); points.push(mid); const c = points.length - 1;
    for (let j = 0; j < m; j += 1) { const k = (j + 1) % m; faces.push(e ? [c, row * m + j, row * m + k] : [c, row * m + k, row * m + j]); colors.push(ends[e] ?? color); }
  });
  return skin(points, faces, colors, rims);
}


export const turned = (path, rows, color, more = {}) => shell(path, rows.map(([t, r]) => [t, r, r]), { color, form: 'round', n: 2, around: 14, along: 2, ...more });

export const ball = (at, r, color) => shell([[at[0] - r, at[1], at[2]], [at[0] + r, at[1], at[2]]], [0, 0.07, 0.25, 0.5, 0.75, 0.93, 1].map((t) => { const q = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * r; return [t, q, q]; }), { color, form: 'round', n: 2, around: 14, along: 1 });


export function join(parts) {
  const flat = parts.flat(Infinity).filter(Boolean); const out = new THREE.BufferGeometry();
  for (const [name, k] of [['position', 'pos'], ['normal', 'nor'], ['color', 'col']]) {
    const all = new Float32Array(flat.reduce((s, q) => s + q[k].length, 0)); let i = 0; for (const q of flat) { all.set(q[k], i); i += q[k].length; }
    out.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  if (flat.some((q) => q.rim)) {
    const all = new Float32Array(flat.reduce((s, q) => s + q.pos.length / 3 * 2, 0)); let i = 0;
    for (const q of flat) { const n = q.pos.length / 3 * 2; if (q.rim) all.set(q.rim, i); else for (let k = 0; k < n; k += 2) { all[i + k] = 9; all[i + k + 1] = 18; } i += n; }
    out.setAttribute('rim', new THREE.BufferAttribute(all, 2));
  }
  return out;
}
