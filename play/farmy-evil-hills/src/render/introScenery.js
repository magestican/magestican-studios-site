






import * as THREE from 'three';

const TAU = Math.PI * 2;
const seeded = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };


export function lumpy(geo, amount, seed) {
  const p = geo.attributes.position; const n = new Map(); const rnd = seeded(seed);
  for (let i = 0; i < p.count; i += 1) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => (Math.abs(q) < 5e-4 ? 0 : q).toFixed(3)).join();
    if (!n.has(k)) n.set(k, 1 + (rnd() * 2 - 1) * amount);
    const m = n.get(k); p.setXYZ(i, p.getX(i) * m, p.getY(i) * m, p.getZ(i) * m);
  }
  return geo;
}


function collector() {
  const pos = []; const col = []; const v = new THREE.Vector3(); const c = new THREE.Color();
  const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
  const put = (geo, hex, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], within = null) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    m.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(...turn)), new THREE.Vector3(...size));
    if (within) m.premultiply(within);
    const p = g.attributes.position; c.set(hex);
    for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    if (g !== geo) g.dispose();
    geo.dispose();
  };
  const mesh = (mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  };
  return { put, mesh };
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (r, h, n = 6, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const rock = (seed, d = 1) => lumpy(new THREE.IcosahedronGeometry(1, d), 0.24, seed);
const frame = (x, z, yaw) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);


function ridge(r0, r1, height, seed) {
  const N = 120; const M = 9; const rnd = seeded(seed); const ph = Array.from({ length: 6 }, () => rnd() * TAU);
  const crest = (a) => 0.42 + 0.26 * Math.sin(3 * a + ph[0]) + 0.17 * Math.sin(7 * a + ph[1]) + 0.1 * Math.sin(17 * a + ph[2]) + 0.06 * Math.sin(31 * a + ph[3]);
  const g = Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N }, (_u, i) => {
    const u = j / M; const a = (i / N) * TAU; const r = r0 + (r1 - r0) * u + (j ? Math.sin(5 * a + ph[4]) * 2.4 : 0);
    const up = Math.sin(Math.min(1, u / 0.62) * Math.PI * 0.5) ** 2 * (u > 0.62 ? 1 - (u - 0.62) * 1.4 : 1);
    const y = j ? Math.max(0.05, crest(a) + 0.12 * Math.sin(11 * a + j * 1.9 + ph[5])) * up * height + (rnd() - 0.5) * 0.09 * height * up : -0.03;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }));
  const pos = [];
  for (let j = 0; j < M; j += 1) {
    for (let i = 0; i < N; i += 1) {
      const k = (i + 1) % N; const [a, b, c, d] = [g[j][i], g[j][k], g[j + 1][i], g[j + 1][k]];
      pos.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}


function crater(r, seed) {
  const rnd = seeded(seed); const N = 22; const rings = [[0.1, 0.02], [0.8, 0.03], [0.95, 0.2], [1.06, 0.24], [1.3, -0.02]];
  const g = rings.map(([k, y]) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * TAU; const w = 1 + (rnd() - 0.5) * 0.09;
    return [Math.cos(a) * r * k * w, y > 0.1 ? y * (0.55 + rnd() * 0.75) * Math.min(1.5, r * 0.4) : y, Math.sin(a) * r * k * w];
  }));
  const pos = [];
  for (let j = 0; j + 1 < rings.length; j += 1) {
    for (let i = 0; i < N; i += 1) { const k = (i + 1) % N; pos.push(...g[j][i], ...g[j + 1][i], ...g[j][k], ...g[j][k], ...g[j + 1][i], ...g[j + 1][k]); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}


export function groundGeometry(radius) {
  const g = new THREE.RingGeometry(0.01, radius, 48, 14); g.rotateX(-Math.PI / 2);
  return g.toNonIndexed();
}

function rocks(put, list, hex) {
  list.forEach(([x, z, s], i) => put(rock(31 + i * 7, s > 0.55 ? 2 : 1), hex, [x, s * 0.22, z], [0, i * 1.7, 0], [s, s * 0.62, s * 0.85]));
}


export function moonScenery(mat) {
  const { put, mesh } = collector(); const glows = [];
  put(ridge(27, 88, 10.5, 77), 0x6e716a);
  for (const [x, z, r] of [[-8.5, -11, 3.2], [13, -15, 4.6], [8, 10.5, 2.0], [-15, 9.5, 2.6], [-20, -3, 3.4], [2.5, -17, 2.4]]) put(crater(r, Math.round(x * 13 + 400)), 0x8f9288, [x, 0, z]);
  rocks(put, [[-11, 2.6, 0.5], [7.4, 4.6, 0.55], [12, 3, 0.4], [-4.4, 9, 0.5], [2.2, -9.4, 0.6], [-16, -5.4, 0.9], [-12.6, 5.2, 0.35], [-10.6, -1.2, 0.3],
    [9.8, 6.6, 0.8], [-6.4, 4.4, 0.28], [-7.6, 5.5, 0.42], [15, -3, 1.0], [-18, 5.6, 0.7], [-1.0, -7.4, 0.35], [5.4, 7.6, 0.3], [-3.6, 6.2, 0.2], [-22, 1.2, 1.2]], 0x8a8d84);

  
  { const at = frame(9.2, -6.2, -0.22); const R = 2.05; const L = 7.2;
    glows.push({ geo: new THREE.CylinderGeometry(R * 0.68, R * 0.68, L * 0.98, 14, 1, false, 0, Math.PI), hex: 0x6fae5c, at: [9.2, 0.02, -6.2], turn: [0, -0.22, Math.PI / 2] });
    
    const grow = seeded(1711);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 17; i += 1) {
        const h = 0.34 + grow() * 0.3; const x = -L / 2 + 0.35 + i * 0.41; const z = s * (1.5 + grow() * 0.12);
        put(rock(60 + i, 0), [0x35602f, 0x4c7a38, 0x2c5230][i % 3], [x, 0.42 + h * 0.6, z], [0, grow() * 6, 0], [0.24, h, 0.17], at);
        if (i % 4 === 1) put(rock(9, 0), 0xb8452f, [x + 0.08, 0.6 + h * 0.6, z + s * 0.16], [0, 0, 0], [0.07, 0.07, 0.07], at);
      }
    }
    for (let i = 0; i <= 8; i += 1) put(new THREE.TorusGeometry(R, 0.055, 4, 12, Math.PI), 0xc9ced1, [-L / 2 + (i * L) / 8, 0, 0], [0, Math.PI / 2, 0], [1, 1, 1], at);
    for (const a of [0.5, 1.05, 1.57, 2.09, 2.64]) put(box(L, 0.05, 0.05), 0xc9ced1, [0, Math.sin(a) * R, Math.cos(a) * R], [0, 0, 0], [1, 1, 1], at);
    for (const s of [-1, 1]) put(box(L + 0.2, 0.42, 0.16), 0x8c9096, [0, 0.2, s * R], [0, 0, 0], [1, 1, 1], at);
    put(box(0.5, 1.9, 1.3), 0x9da2a6, [-L / 2 - 0.2, 0.95, 0], [0, 0, 0], [1, 1, 1], at);
    put(box(0.06, 1.55, 0.9), 0x5e4a36, [-L / 2 - 0.48, 0.82, 0], [0, 0, 0], [1, 1, 1], at); }

  
  { const at = frame(6.6, -1.5, -0.35);
    for (const [x, z] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) put(box(0.1, 0.6, 0.1), 0x6d5238, [x, 0.3, z], [0, 0, 0], [1, 1, 1], at);
    put(box(1.8, 1.0, 1.3), 0x9a7750, [0, 1.05, 0], [0, 0, 0], [1, 1, 1], at);
    for (let i = 0; i < 5; i += 1) put(box(1.84, 0.02, 1.34), 0x5c432c, [0, 0.7 + i * 0.19, 0], [0, 0, 0], [1, 1, 1], at);
    for (const s of [-1, 1]) put(box(2.1, 0.07, 0.95), 0xa24a38, [0, 1.8, s * 0.38], [s * 0.62, 0, 0], [1, 1, 1], at);
    put(box(0.42, 0.5, 0.04), 0x1d1712, [-0.35, 0.9, 0.66], [0, 0, 0], [1, 1, 1], at);
    put(box(0.4, 0.05, 1.3), 0x8a6a45, [-0.35, 0.35, 1.2], [0.55, 0, 0], [1, 1, 1], at);
    const w = new THREE.Vector3(0.4, 1.15, 0.67).applyMatrix4(at); glows.push({ geo: new THREE.PlaneGeometry(0.36, 0.28), hex: 0xffc987, at: w.toArray(), turn: [0, -0.35, 0] }); }

  
  { const at = frame(-9.2, 7.0, 0.4);
    for (const [x, z] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) put(rod(0.09, 3.2), 0x7a5f42, [x, 1.6, z], [0, 0, 0], [1, 1, 1], at);
    for (const s of [-1, 1]) { put(box(2.5, 0.07, 0.07), 0x7a5f42, [0, 1.5, s * 0.95], [0, 0, 0.9], [1, 1, 1], at); put(box(0.07, 0.07, 2.5), 0x7a5f42, [s * 0.95, 1.5, 0], [0.9, 0, 0], [1, 1, 1], at); }
    put(box(2.5, 0.12, 2.5), 0x8a6f50, [0, 3.2, 0], [0, 0, 0], [1, 1, 1], at);
    put(rod(1.2, 2.0, 14), 0xa8adb0, [0, 4.25, 0], [0, 0, 0], [1, 1, 1], at);
    for (const y of [3.6, 4.25, 4.9]) put(rod(1.23, 0.08, 14), 0x5f6468, [0, y, 0], [0, 0, 0], [1, 1, 1], at);
    put(new THREE.ConeGeometry(1.35, 0.7, 14), 0xa24a38, [0, 5.6, 0], [0, 0, 0], [1, 1, 1], at);
    put(rod(0.07, 3.2), 0x8d9296, [0.3, 1.6, 0.3], [0, 0, 0], [1, 1, 1], at); }

  
  for (const [x, z] of [[-15.4, -0.4], [-14.9, 2.5], [-15.3, 5.3]]) {
    const at = frame(x, z, 1.35);
    put(rod(0.08, 1.7), 0x7f8488, [0, 0.85, 0], [0, 0, 0], [1, 1, 1], at);
    put(box(2.4, 0.07, 1.5), 0xb6bbbf, [0, 1.75, 0], [0.75, 0, 0], [1, 1, 1], at);
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) {
      const u = -0.87 + i * 0.58; const w = -0.36 + j * 0.72;
      put(box(0.52, 0.02, 0.66), 0x27406b, [u, 1.75 + 0.05 * Math.cos(0.75) - w * Math.sin(0.75), 0.05 * Math.sin(0.75) + w * Math.cos(0.75)], [0.75, 0, 0], [1, 1, 1], at);
    }
  }

  
  { const at = frame(-6.5, -4.5, 0);
    for (let i = 0; i < 4; i += 1) put(new THREE.TorusGeometry(2.42, 0.05, 4, 14, Math.PI), 0x858a90, [0, 0, 0], [0, (i / 4) * Math.PI + 0.12, 0], [1, 1, 1], at);
    put(rod(2.5, 0.35, 20), 0x7d8287, [0, 0.17, 0], [0, 0, 0], [1, 1, 1], at);
    const lock = frame(-7.35, -2.3, 0.3);
    put(new THREE.CylinderGeometry(0.85, 0.85, 1.9, 12, 1, false, 0, Math.PI), 0xa4a9ae, [0, 0.55, 0.1], [0, -Math.PI / 2, Math.PI / 2], [1, 1, 1], lock);
    put(box(1.7, 0.6, 1.9), 0xa4a9ae, [0, 0.3, 0.1], [0, 0, 0], [1, 1, 1], lock);
    put(box(0.95, 1.2, 0.08), 0x8c4335, [0, 0.62, 1.08], [0, 0, 0], [1, 1, 1], lock);
    put(box(1.3, 0.1, 0.6), 0x6b6f73, [0, 0.05, 1.4], [0, 0, 0], [1, 1, 1], lock);
    put(rod(0.05, 1.1), 0x7f8488, [-0.6, 2.8, -0.5], [0, 0, 0], [1, 1, 1], at);
    
    const d = new THREE.Matrix4().compose(new THREE.Vector3(-7.1, 3.5, -5.0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, 0, -0.35)), new THREE.Vector3(1, 1, 1));
    put(new THREE.CylinderGeometry(1.05, 0.25, 0.36, 16, 1, true), 0xc4c8cb, [0, 0.1, 0], [0, 0, 0], [1, 1, 1], d);
    put(rod(0.25, 0.03, 12), 0x9a9fa3, [0, -0.08, 0], [0, 0, 0], [1, 1, 1], d);
    put(rod(0.03, 0.85), 0x6b6f73, [0, 0.35, 0], [0, 0, 0], [1, 1, 1], d); put(box(0.14, 0.14, 0.14), 0xa24a38, [0, 0.8, 0], [0, 0, 0], [1, 1, 1], d); }

  
  put(box(1.08, 0.02, 0.28), 0x2b2a26, [2.6, 0.285, 1.2]);
  put(lumpy(new THREE.SphereGeometry(0.2, 10, 6), 0.12, 5), 0xd0a552, [2.55, 0.27, 1.2], [0, 0.4, 0], [2.3, 0.28, 0.62]);
  for (const s of [-1, 1]) { put(box(1.26, 0.05, 0.06), 0x5f655a, [2.6, 0.3, 1.2 + s * 0.18]); put(box(0.08, 0.34, 0.5), 0x5f655a, [2.6 + s * 0.52, 0.17, 1.2]); }

  
  for (const [x, z, s, t] of [[-1.0, -4.4, 0.6, 0.3], [-0.35, -4.75, 0.45, 0.9], [-0.95, -4.4, 0.42, 1.1], [-10.2, -4.6, 0.7, 0.2], [5.6, -3.4, 0.5, 0.6]]) put(box(s, s, s), 0x8f7350, [x, x === -0.95 ? 0.81 : s / 2, z], [0, t, 0]);
  for (const [x, z, t] of [[5.1, 2.5, 0.2], [5.35, 2.95, 1.0], [5.2, 2.7, 0.6]]) put(lumpy(new THREE.SphereGeometry(0.3, 8, 6), 0.08, 9), 0xb9a681, [x, t === 0.6 ? 0.5 : 0.18, z], [0, t, 0], [1.15, 0.62, 0.8]);
  for (const [x, z] of [[-1.6, 0.3], [-5.6, -7.2], [-5.0, -7.4]]) { put(rod(0.26, 0.8, 12), 0x5d7f86, [x, 0.4, z]); put(rod(0.275, 0.05, 12), 0x3f555a, [x, 0.6, z]); }
  for (let i = 0; i < 9; i += 1) put(rod(0.035, 0.52, 5), 0x3b3d3f, [-5.4 + i * 0.2, 0.04, -1.9 + Math.sin(i * 0.8) * 0.2 - i * 0.03], [0, Math.sin(i) * 0.3, Math.PI / 2]);
  return { mesh: mesh(mat), glows };
}


export function venusScenery(mat) {
  const { put, mesh } = collector(); const glows = [];
  put(ridge(44, 88, 15, 41), 0x7a4c38);
  rocks(put, [[-4.4, -6.4, 1.2], [8.2, -7.4, 1.0], [-3.4, 4.2, 0.6], [8.8, 3.0, 1.3], [-8, 1.4, 1.1], [-10, -12, 2.2], [13, -14, 1.9], [-1.6, -9.8, 0.7], [10.4, -2.2, 0.6],
    [-6.6, -3.0, 0.4], [16, -7, 1.5], [-15, -6, 1.8], [-2.8, -12.6, 0.5], [6.8, -13.4, 0.8], [-19, -17, 2.6], [22, -19, 2.8], [-5.2, 0.8, 0.3], [4.4, -9.0, 0.35]], 0x6b4433);
  const dark = 0x3f2d25; const mid = 0x4d382d; const S = (g, h, x, y, z, t = [0, 0, 0], k = [1, 1, 1]) => put(g, h, [x, y, z], t, k);
  
  S(box(5, 9, 4), dark, 1.6, 4.5, -37); S(box(3, 12.5, 3), mid, 4.6, 6.25, -37.5); S(box(12, 5.4, 4), dark, 12, 2.7, -38); S(box(9, 6, 4), mid, -8.5, 3, -38);
  S(box(3.4, 1.2, 3.4), dark, 4.6, 12.9, -37.5); S(box(2.2, 1.6, 2), mid, -5.0, 4.7, -34.5); S(box(1.6, 1.1, 2), mid, 8.4, 3.5, -34.3); S(box(1.2, 2.2, 1.2), dark, 12.6, 4.0, -34.2);
  
  for (const [x, h, r] of [[-14.6, 8.2, 1.7], [-18.4, 7.4, 1.7], [19.6, 6.6, 1.5]]) {
    S(rod(r, h, 14), mid, x, h / 2, -35); S(new THREE.ConeGeometry(r * 1.06, 1.5, 14), dark, x, h + 0.75, -35);
    for (let i = 1; i < 5; i += 1) S(rod(r * 1.03, 0.12, 14), dark, x, (h * i) / 5, -35);
  }
  S(box(9, 0.5, 0.6), dark, -11, 6.2, -35); S(box(7, 0.4, 0.5), dark, 16.4, 4.6, -35.4);
  
  S(rod(0.22, 9, 5, 0.06), dark, 4.6, 18, -37.5); for (const y of [15, 17, 19]) S(box(2.4 - (y - 15) * 0.35, 0.1, 0.1), dark, 4.6, y, -37.5);
  S(new THREE.SphereGeometry(1.7, 12, 5, 0, TAU, 0, 1.0), mid, 0.8, 10.2, -36, [1.9, 0, 0.5]);
  S(new THREE.SphereGeometry(3.4, 14, 6, 0, TAU, 0, Math.PI / 2), dark, -24.5, 0, -36); S(rod(0.5, 4.6, 8), dark, 9.8, 6.8, -38.5); S(rod(0.4, 3.6, 8), dark, 11.4, 6.6, -38.5);
  
  for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) S(box(0.14, 0.9, 0.14), 0x4a372c, 1.5 + s * (2.6 + i * 0.1), 0.4, -11 - i * 4.4, [0, 0, s * 0.06 * (i % 3)]);
  return { mesh: mesh(mat), glows };
}
