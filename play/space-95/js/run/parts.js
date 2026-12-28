
import * as THREE from 'three';





export const LEVELS = 3;
let level = 0;

export const GUIDE = -1;

export function drawnAt(at, make) {
  const before = level;
  level = at;
  try {
    return make();
  } finally {
    level = before;
  }
}

export const fine = ( n) => (level < 0 ? n * 3 : n);

const round = ( n, least = 8) =>
  level > 0 && n > least ? Math.max(least, Math.ceil(n / 2 ** level / 4) * 4) : n < 8 ? n : fine(n);

const along = ( n, least = 1) => (level > 0 ? Math.min(n, Math.max(least, Math.ceil(n / 2 ** level))) : fine(n));

export const some = ( n) => (level > 0 ? along(n) : n);

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();






export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, g = 0 } = {}) {
  const k = typeof s === 'number' ? [s, s, s] : s;
  M.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(r[0], r[1], r[2])), new THREE.Vector3(...k));
  const out = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M);
  const n = out.attributes.position.count;
  const c = new THREE.Color(color);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(g), 1));
  return out;
}


export function merge(parts) {
  const out = new THREE.BufferGeometry();
  for (const [name, size] of  ([
    ['position', 3],
    ['normal', 3],
    ['color', 3],
    ['aGlow', 1],
    ...(parts.some((p) => p.attributes.aSkin)
      ? [
          ['uv', 2],
          ['aSkin', 3],
        ]
      : []),
  ])) {
    const all = parts.map(
      (p) =>  (p.attributes[name]?.array ?? new Float32Array(p.attributes.position.count * size)),
    );
    const data = new Float32Array(all.reduce((a, b) => a + b.length, 0));
    let at = 0;
    for (const a of all) {
      data.set(a, at);
      at += a.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  return out;
}

export const ball = (w = 14, h = 10) => {
  if (level <= 0) return new THREE.SphereGeometry(1, fine(w), fine(h));
  return w > 8 ? new THREE.SphereGeometry(1, round(w), 2 * along(h / 2, 2)) : new THREE.SphereGeometry(1, 4, level > 1 ? 2 : 4);
};
export const cone = (n = 7) => new THREE.ConeGeometry(1, 1, level > 0 && n < 5 ? 3 : round(n), 1, level > 0).translate(0, 0.5, 0);
export const rod = (top = 1, n = 9) => new THREE.CylinderGeometry(top, 1, 1, round(n)).translate(0, 0.5, 0);
export const lathe = ( pts, n = 20) =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    round(n),
  );




export function turned(pts, n = 32, k = 4) {
  
  const line = [];
  let from = 0;
  for (let i = 1; i < pts.length; i++) {
    if (!pts[i][2] && i < pts.length - 1) continue;
    const run = pts.slice(from, i + 1);
    const curve = new THREE.CatmullRomCurve3(
      run.map(([x, y]) => new THREE.Vector3(x, y, 0)),
      false,
      'centripetal',
    );
    
    for (const p of curve.getPoints(run.length === 2 ? 1 : (run.length - 1) * along(k))) line.push([Math.max(0, p.x), p.y]);
    from = i;
  }
  return lathe(line, n).rotateY(Math.PI); 
}
export const tube = ( pts, r = 0.05, n = 24, m = 6) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), along(n, 6), r, along(m, 3));




export function sweep(pts, n = 28, m = 14) {
  const [rows, cols] = [along(n, 8), along(m, 5)];
  const line = new THREE.CatmullRomCurve3(pts.map(([x, y, , , z = 0]) => new THREE.Vector3(x, y, z)));
  const thick = new THREE.CatmullRomCurve3(pts.map(([, , r, d]) => new THREE.Vector3(r, d ?? r, 0)));
  
  const pos = [];
  
  const index = [];
  for (let i = 0; i <= rows; i++) {
    const p = line.getPoint(i / rows);
    const r = thick.getPoint(i / rows);
    const way = line.getTangent(i / rows);
    const l = Math.hypot(way.x, way.y) || 1;
    for (let k = 0; k <= cols; k++) {
      const a = (k / cols) * Math.PI * 2;
      pos.push(p.x - (way.y / l) * Math.cos(a) * r.x, p.y + (way.x / l) * Math.cos(a) * r.x, p.z + Math.sin(a) * r.y);
      const v = i * (cols + 1) + k;
      if (i < rows && k < cols) index.push(v, v + cols + 1, v + 1, v + 1, v + cols + 1, v + cols + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export const hoop = ( r,  t, m = 10, n = 36, arc = Math.PI * 2) =>
  new THREE.TorusGeometry(r, t, along(m, 4), round(n), arc);
export const ring = ( n,  f) =>
  Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i));

export const box = ( w,  h,  d) => new THREE.BoxGeometry(w, h, d);

export const slab = (pts, d, soft = 0.025, hole = undefined) => {
  const flat = ( l) => l.map(([x, y]) => new THREE.Vector2(x, y));
  const board = new THREE.Shape(flat(pts));
  if (hole) board.holes.push(new THREE.Path(flat(hole)));
  return new THREE.ExtrudeGeometry(board, {
    depth: d - 2 * soft,
    bevelEnabled: true,
    bevelSize: soft,
    bevelThickness: soft,
    bevelSegments: along(2),
  }).translate(0, 0, soft - d / 2);
};

export const rounded = (pts, r, steps = 4) => {
  const k = along(steps);
  return pts.flatMap((p, i) => {
    const toward = ( q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const t = Math.min(r, l / 2) / l;
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const [a, b] = [toward(pts[(i + pts.length - 1) % pts.length]), toward(pts[(i + 1) % pts.length])];
    return Array.from({ length: k + 1 }, (_, j) => {
      const t = j / k;
      return [0, 1].map((c) => (1 - t) ** 2 * a[c] + 2 * t * (1 - t) * p[c] + t * t * b[c]);
    });
  });
};

export const block = ( w,  h,  d, soft = 0.02) => {
  const [x, y] = [w / 2 - soft, h / 2 - soft];
  const corners = [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ];
  return slab(rounded(corners, soft * 1.5, 2), d, soft);
};
