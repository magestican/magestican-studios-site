







import * as THREE from 'three';
import { cylGeo, heap, readyGeometry } from './geo.js';
import { DARK, METAL, PAPER, flies, group, pick, roll, stand } from './roomKit.js';
import { rod, wheel } from './plainKit.js';

const HALF = Math.PI / 2; const TAU = Math.PI * 2;
const RAW = 0x6e1f1a; const BLOOD = 0x3c0f0c; const WET = 0x7fa0a8; const STRAW = 0xc9a14e; const BLACK = 0x060707; const YELLOW = 0xd8a52a; const RED = 0xa8362a;


const patch = (rx, rz, { seed = 0, rough = 0.16, segs = 14, rings = 1, tile = 1, square = 1 } = {}) => {
  const full = (v) => Math.sign(v) * Math.abs(v) ** square;
  const at = (i, k) => { const t = ((i % segs) / segs) * TAU; const w = (k / rings) * (1 - rough * (0.5 + 0.3 * Math.sin(t * 3 + seed) + 0.2 * Math.sin(t * 5 + seed * 2.7))); return [full(Math.cos(t)) * rx * w, full(Math.sin(t)) * rz * w]; };
  const p = []; const add = (...q) => { for (const [x, z] of q) p.push(x, 0, z); };
  for (let k = 0; k < rings; k += 1) for (let i = 0; i < segs; i += 1) {
    add(at(i, k), at(i + 1, k + 1), at(i, k + 1)); if (k) add(at(i, k), at(i + 1, k), at(i + 1, k + 1));
  }
  const g = new THREE.BufferGeometry(); const n = p.length / 3; const uv = new Float32Array(n * 2); const up = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { uv[i * 2] = p[i * 3] / tile; uv[i * 2 + 1] = -p[i * 3 + 2] / tile; up[i * 3 + 1] = 1; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3));
  return readyGeometry(g);
};

const hoop = (r0, r1, segs = 10) => { const g = new THREE.RingGeometry(r0, r1, segs).toNonIndexed(); g.rotateX(-HALF); return readyGeometry(g); };

const inside = (geo) => {
  for (const name of ['position', 'uv']) { const a = geo.attributes[name]; const n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c += 1) { const v = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, v); } }
  geo.computeVertexNormals(); return geo;
};
const along = (to, r, path, hex, segs = 5) => { for (let i = 1; i < path.length; i += 1) rod(to, r, path[i - 1], path[i], hex, segs); };

const disc = (r, d, segs = 10) => { const q = cylGeo(r, r, d, segs, 0.3); q.rotateX(HALF); return q; };

const drip = (a, [x, y, z], far, seed, hex = WET, ring = 0.09) => {
  a.live('fall', [x, y, z], seed, () => a.box(0.012, 0.036, 0.012, x, y, z, { hex }), far);
  if (ring) a.live('ring', [x, y - far + 0.006, z], seed, () => a.put(hoop(ring * 0.78, ring), x, y - far + 0.006, z, { hex }));
};

const lean = (to, w, d, foot, top, { from = 0, till = 1, x = 0, off = 0, ...o } = {}) => {
  const dy = top[0] - foot[0]; const dz = top[1] - foot[1]; const L = Math.hypot(dy, dz); const m = (from + till) / 2;
  to.box(w, L * (till - from), d, x, foot[0] + dy * m - (dz / L) * off, foot[1] + dz * m + (dy / L) * off, { rx: Math.atan2(dz, dy), ...o });
};

const wallBehind = (spec) => spec.back ?? (spec.r || 0.4) + 0.06;


const drum = (skin, a, r, h, tint) => {
  const S = 12; const band = [0.02, 0.33, 0.66, 0.98].map((k) => k * h);
  for (let i = 0; i < 3; i += 1) skin.put(cylGeo(r - 0.008, r - 0.008, band[i + 1] - band[i], S, 0.6, { open: true }), 0, (band[i] + band[i + 1]) / 2, 0, { hex: tint[i % tint.length] });
  for (const y of [h * 0.33, h * 0.66]) { skin.put(cylGeo(r - 0.008, r + 0.012, 0.022, S, 0.4, { open: true }), 0, y + 0.011, 0, { hex: 0xffffff }); skin.put(cylGeo(r + 0.012, r - 0.008, 0.022, S, 0.4, { open: true }), 0, y - 0.011, 0, { hex: 0x9a9088 }); }
  for (const y of [0.016, h - 0.016]) skin.put(cylGeo(r + 0.008, r + 0.008, 0.032, S, 0.4), 0, y, 0, { hex: 0xe8dcd0 });
  a.put(hoop(0, r - 0.014, S), 0, h + 0.001, 0, { hex: 0x2c2624 });
};

export const GEAR_KIT = {
  
  barrel(k, spec, flat) {
    const r = spec.r || 0.27; const h = spec.h || 0.86; const skin = heap(k.mat.rust); const steel = heap(k.mat.steel); const a = heap(flat); const n = pick(spec, 3); const turn = pick(spec, 7) * 0.5 - 1.5;
    drum(skin, a, r, h, [0xffe6cc, 0xffffff, 0xe6d2c0]);
    
    a.box(0.2, 0.13, 0.008, 0, h * 0.5, r - 0.004, { hex: 0xb9b08c }); a.box(0.15, 0.022, 0.006, 0, h * 0.5 + 0.03, r + 0.002, { hex: 0x3a3326 }); a.box(0.1, 0.022, 0.006, -0.025, h * 0.5 - 0.02, r + 0.002, { hex: 0x3a3326 });
    for (let i = 0; i < 4; i += 1) { const t = turn + i * 0.42; const L = 0.09 + ((i * 5 + n) % 4) * 0.06; a.box(0.034, L, 0.008, Math.sin(t) * (r + 0.001), h - 0.04 - L / 2, Math.cos(t) * (r + 0.001), { ry: t, hex: n === 1 ? 0xa8843e : 0x70402a }); }
    if (n === 1) {
      a.put(patch(r - 0.03, r - 0.03, { seed: 2, segs: 10 }), 0, h + 0.006, 0, { hex: 0xb08a44 }); a.put(stand(0.05, 0.15, 0.06, 0.9, 9), -0.04, h + 0.03, -0.03, { hex: 0xc49a4e });
      steel.put(cylGeo(0.055, 0.045, 0.1, 8, 0.3), 0.1, h + 0.05, 0.05, { rz: 1.1, hex: 0xffffff }); rod(a, 0.012, [0.14, h + 0.07, 0.06], [0.25, h + 0.17, 0.1], 0x5a3a20, 6);
      flies(a, 3, spec, 0.14, h + 0.07, 0.1);
    } else {
      const s = n ? 0.07 : 0;
      steel.put(cylGeo(r - 0.012, r - 0.012, 0.016, 12, 0.5), s, h + (n ? 0.03 : 0.008), 0, { rz: n ? -0.1 : 0, hex: 0xd6cfc6 });
      if (!n) for (const [x, z, q] of [[0.14, 0.1, 0.036], [-0.13, -0.1, 0.02]]) { a.put(cylGeo(q, q, 0.022, 8, 0.3), x, h + 0.024, z, { hex: METAL }); a.box(q * 1.3, 0.012, 0.012, x, h + 0.04, z, { ry: 0.6, hex: DARK }); }
      else { a.box(0.16, 0.045, 0.1, 0.02, h + 0.06, 0.02, { ry: 0.5, rz: -0.1, hex: 0x6a4a2c }); steel.box(0.3, 0.02, 0.03, -0.04, h + 0.075, -0.09, { ry: -0.3, rz: -0.1, hex: 0xffffff }); }
      
      a.live('hang', [0.1, h * 0.93, r + 0.012], pick(spec, 6), () => { a.box(0.004, 0.06, 0.004, 0.1, h * 0.93 - 0.03, r + 0.014, { hex: METAL }); a.box(0.055, 0.075, 0.004, 0.1, h * 0.93 - 0.095, r + 0.016, { hex: PAPER }); a.box(0.035, 0.01, 0.004, 0.1, h * 0.93 - 0.085, r + 0.018, { hex: 0x8a2c22 }); }, 0.5);
    }
    return group(skin, steel, a);
  },

  
  fuelDrum(k, spec, flat) {
    const r = (spec.r || 0.3) - 0.03; const h = spec.h || 0.9; const skin = heap(k.mat.rust); const a = heap(flat);
    drum(skin, a, r, h, [0xffc0a8]);
    
    for (let i = 0; i < 12; i += 1) {
      const t = ((i + 0.5) / 12) * TAU; const w = 2 * r * Math.sin(Math.PI / 12) - 0.012; const R = r * Math.cos(Math.PI / 12) - 0.005;
      const lo = h * (0.05 + ((i * 7) % 5) * 0.03); a.box(w, h * 0.3 - lo, 0.006, Math.sin(t) * R, (lo + h * 0.3) / 2, Math.cos(t) * R, { ry: t, hex: i % 3 ? 0x8f2a20 : 0x7c241c });
      a.box(w + 0.01, h * 0.24, 0.006, Math.sin(t) * R, h * 0.495, Math.cos(t) * R, { ry: t, hex: 0xc8bfa6 });
      const hi = h * (0.94 - ((i * 5) % 4) * 0.025); a.box(w, hi - h * 0.7, 0.006, Math.sin(t) * R, (hi + h * 0.7) / 2, Math.cos(t) * R, { ry: t, hex: i % 4 ? 0x9c3024 : 0x86281e });
    }
    a.box(0.13, 0.13, 0.006, 0, h * 0.495, r + 0.004, { rz: Math.PI / 4, hex: RED }); a.box(0.1, 0.1, 0.006, 0, h * 0.495, r + 0.006, { rz: Math.PI / 4, hex: 0xe8dcc0 });
    a.box(0.026, 0.06, 0.004, 0, h * 0.5, r + 0.011, { rz: 0.2, hex: 0x20140e }); a.box(0.045, 0.03, 0.004, 0, h * 0.475, r + 0.011, { hex: 0x20140e });
    
    a.put(cylGeo(0.03, 0.036, 0.03, 8, 0.3), -0.15, h + 0.015, -0.08, { hex: METAL }); rod(a, 0.016, [-0.15, h, -0.08], [-0.15, h + 0.2, -0.08], METAL, 7); a.put(stand(0.04, 0.045, 0.07, 1, 8), -0.15, h + 0.2, -0.08, { hex: 0x4f7a58 });
    along(a, 0.012, [[-0.15, h + 0.21, -0.06], [-0.18, h + 0.2, 0.06], [-0.23, h + 0.08, 0.14], [-0.235, h - 0.1, 0.175]], DARK, 5); rod(a, 0.009, [-0.15, h + 0.23, -0.08], [-0.05, h + 0.27, -0.13], METAL); a.put(cylGeo(0.015, 0.015, 0.05, 6, 0.3), -0.05, h + 0.28, -0.13, { hex: DARK });
    a.put(cylGeo(0.026, 0.026, 0.016, 8, 0.3), 0.15, h + 0.01, -0.09, { hex: METAL });
    
    a.put(patch(0.2, 0.13, { seed: pick(spec, 9), segs: 11 }), 0.05, 0.004, r + 0.1, { hex: 0x4a3c2c });
    a.put(disc(0.017, 0.08, 7), 0.08, 0.2, r + 0.03, { hex: 0xb08a3a }); rod(a, 0.011, [0.08, 0.2, r + 0.066], [0.08, 0.165, r + 0.072], 0xb08a3a, 6); a.box(0.05, 0.012, 0.012, 0.08, 0.232, r + 0.045, { hex: RED });
    a.put(cylGeo(0.055, 0.05, 0.09, 9, 0.3, { open: true }), 0.08, 0.05, r + 0.075, { hex: 0x8d928f }); a.put(hoop(0.046, 0.057, 9), 0.08, 0.096, r + 0.075, { hex: 0xc6cbc8 }); a.put(hoop(0, 0.05, 9), 0.08, 0.075, r + 0.075, { hex: 0x2a170c });
    drip(a, [0.08, 0.16, r + 0.075], 0.08, pick(spec, 5) * 0.21, 0x8a5a24, 0.035);
    return group(skin, a);
  },

  
  waterTrough(k, spec, flat) {
    const len = spec.len || 1.4; const h = spec.h || 0.6; const d = 0.55; const steel = heap(k.mat.steel); const water = heap(k.mat.water); const a = heap(flat);
    const side = pick(spec, 2) ? 1 : -1; const X = len / 2; const lo = 0.13; const wl = h - 0.055; const slope = 0.07 / (wl - lo); const zAt = (y) => d / 2 - 0.012 - (wl - y) * slope;
    
    const slab = (y0, y1, hex) => { const q = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); const p = q.attributes.position; const uv = q.attributes.uv; const N = q.attributes.normal;
      for (let i = 0; i < p.count; i += 1) { const y = p.getY(i) > 0 ? y1 : y0; const x = p.getX(i) * 2 * (X - 0.012 - (wl - y) * slope * 0.7); const z = p.getZ(i) * 2 * zAt(y); p.setXYZ(i, x, y, z); const f = Math.abs(N.getX(i)) > 0.5; uv.setXY(i, (f ? z : x) / 0.6, (Math.abs(N.getY(i)) > 0.5 ? z : y) / 0.6); }
      steel.put(readyGeometry(q), 0, 0, 0, { hex }); };
    slab(lo, lo + 0.1, 0x9c9a88); slab(lo + 0.1, wl, 0xf0f4f4);
    const tilt = Math.atan(slope); const mid = (lo + wl) / 2;
    for (const s of [-1, 1]) {
      
      for (let i = 0; i < 4; i += 1) steel.box(0.045, wl - lo - 0.05, 0.02, (i - 1.5) * (len / 4.4), mid, s * (zAt(mid) + 0.004), { rx: s * tilt, tile: 0.4, hex: i % 2 ? 0xffffff : 0xdfe5e5 });
      steel.box(len - 0.01, 0.075, 0.016, 0, h - 0.037, s * (d / 2 - 0.012), { hex: 0xffffff }); steel.box(0.016, 0.075, d - 0.02, s * (X - 0.012), h - 0.037, 0, { hex: 0xe4eaea });
      { const q = cylGeo(0.019, 0.019, len + 0.01, 7, 0.4); q.rotateZ(HALF); steel.put(q, 0, h - 0.004, s * (d / 2 - 0.006), { hex: 0xffffff }); } { const q = cylGeo(0.019, 0.019, d, 7, 0.4); q.rotateX(HALF); steel.put(q, s * (X - 0.004), h - 0.004, 0, { hex: 0xffffff }); }
      steel.box(0.05, 0.03, d - 0.16, s * (X - 0.13), lo - 0.012, 0, { hex: 0xb8bcb8 });
      for (const f of [-1, 1]) { a.box(0.045, lo + 0.03, 0.012, s * (X - 0.13), (lo + 0.03) / 2, f * 0.2, { hex: 0x4c5250 }); a.box(0.012, lo + 0.03, 0.045, s * (X - 0.13) + s * 0.018, (lo + 0.03) / 2, f * 0.185, { hex: 0x3c4240 }); a.box(0.07, 0.012, 0.07, s * (X - 0.13), 0.006, f * 0.2, { hex: DARK }); }
    }
    
    { const q = patch(1, 1, { rough: 0, segs: 4 }); q.rotateY(Math.PI / 4); q.scale((len - 0.05) / Math.SQRT2, 1, (d - 0.05) / Math.SQRT2); const p = q.attributes.position; const uv = q.attributes.uv; for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / 0.8, p.getZ(i) / 0.8); water.put(q, 0, wl + 0.004, 0); }
    for (const s of [-1, 1]) { a.box(len - 0.05, 0.014, 0.004, 0, wl + 0.016, s * (d / 2 - 0.022), { hex: 0x7c8a44 }); a.box(0.004, 0.014, d - 0.05, s * (X - 0.022), wl + 0.016, 0, { hex: 0x7c8a44 }); }
    for (let i = 0; i < 6; i += 1) { const L = 0.05 + ((i * 7 + pick(spec, 5)) % 5) * 0.035; const x = (i - 2.5) * 0.19 * (len / 1.4) + ((i * 3) % 4) * 0.02; const y = h - 0.075 - L / 2; a.box(0.02 + (i % 3) * 0.01, L, 0.004, x, y, zAt(y) + 0.003, { rx: tilt, hex: [0x7c8658, 0x8a7a58, 0x6f7a52][i % 3] }); a.box(0.012, 0.05, 0.004, x, y - L / 2 - 0.02, zAt(y - L / 2 - 0.02) + 0.003, { rx: tilt, hex: 0x8f9470 }); }
    a.put(patch(0.42, 0.15, { seed: pick(spec, 8), segs: 15, rough: 0.3 }), side * 0.2, 0.004, d / 2 - 0.02, { hex: 0x564a34 });
    
    for (let i = 0; i < 5; i += 1) { const x = -side * (0.08 + i * 0.1); const z = ((i * 7) % 5 - 2) * 0.07; a.live('bob', [x, wl + 0.01, z], i * 1.7, () => a.box(i === 2 ? 0.09 : 0.12, 0.006, i === 2 ? 0.028 : 0.01, x, wl + 0.012, z, { ry: i * 1.3, hex: i === 2 ? 0xe6e0d0 : STRAW }), 0.012); }
    
    const vx = side * (X - 0.16); steel.box(0.2, 0.09, 0.2, vx, h + 0.045, -0.12, { tile: 0.3, hex: 0xc8d2d2 }); a.box(0.21, 0.012, 0.21, vx, h + 0.093, -0.12, { hex: 0x5b6462 });
    rod(a, 0.017, [vx, 0, -d / 2 - 0.022], [vx, h + 0.06, -d / 2 - 0.022], 0xa0602e, 7); rod(a, 0.017, [vx, h + 0.055, -d / 2 - 0.03], [vx, h + 0.055, -0.2], 0xa0602e, 7); a.put(cylGeo(0.026, 0.026, 0.04, 7, 0.3), vx, 0.3, -d / 2 - 0.022, { hex: 0x7a4722 });
    rod(a, 0.013, [vx, h + 0.035, -0.03], [vx - side * 0.02, h + 0.02, 0.05], 0xb08a3a, 6); a.box(0.09, 0.05, 0.004, vx, h + 0.045, -0.018, { hex: YELLOW });
    drip(a, [vx - side * 0.02, h + 0.004, 0.052], h - 0.004 - wl, 0.3, 0xb8ccd0, 0.075);
    a.put(cylGeo(0.022, 0.022, 0.03, 7, 0.3), -side * (X - 0.25), lo + 0.06, zAt(lo + 0.06) + 0.01, { rx: HALF, hex: 0xb08a3a });
    return group(steel, water, a);
  },

  
  penGate(k, spec, flat) {
    const len = spec.len || 1.2; const h = spec.h || 1.2; const wood = heap(k.mat.wood); const a = heap(flat); const X = len / 2; const n = Math.max(3, Math.round(h / 0.36)); const v = pick(spec, 5);
    const TONE = [0xffffff, 0xd9cdbd, 0xf0e6d8, 0xc8baa8];
    for (const s of [-1, 1]) { wood.box(0.09, h, 0.08, s * (X - 0.045), h / 2, 0, { tile: 0.4, hex: TONE[(s + v + 1) % 4] }); wood.box(0.1, 0.02, 0.09, s * (X - 0.05), h - 0.01, 0, { tile: 0.4, hex: 0xe2d6c6 }); a.box(0.093, 0.1, 0.083, s * (X - 0.045), 0.05, 0, { hex: 0x2a2118 }); }
    const at = (i) => h * (0.17 + (0.72 * i) / (n - 1));
    for (let i = 0; i < n; i += 1) {
      const y = at(i); const rz = (((i * 3 + v) % 5) - 2) * 0.007; const hex = TONE[(i + v) % 4];
      if (i === 1 && v === 2) { wood.box(X * 1.1, 0.1, 0.026, -X * 0.42, y, 0.048, { tile: 0.5, hex }); wood.box(0.2, 0.05, 0.02, X * 0.17, y - 0.02, 0.048, { rz: -0.25, tile: 0.5, hex: 0xffe9c8 }); } else wood.box(len, 0.1 + ((i + v) % 2) * 0.018, 0.026, 0, y, 0.048, { rz, tile: 0.5, hex });
      for (const s of [-1, 1]) for (const f of [-1, 1]) a.box(0.013, 0.013, 0.008, s * (X - 0.045) + f * 0.02, y + f * 0.024, 0.064, { hex: 0x1c1a18 });
    }
    { const y0 = at(0); const y1 = at(n - 1); const w = len - 0.16; const L = Math.hypot(w, y1 - y0); wood.box(L, 0.085, 0.024, 0, (y0 + y1) / 2, -0.026, { rz: Math.atan2(y1 - y0, w) * (v % 2 ? 1 : -1), tile: 0.5, hex: 0xcabba6 }); }
    
    for (const i of [0, n - 1]) { a.box(0.24, 0.036, 0.008, -X + 0.13, at(i), 0.066, { hex: 0x34302c }); a.put(cylGeo(0.018, 0.018, 0.07, 7, 0.3), -X + 0.012, at(i), 0.06, { hex: 0x4a443e }); }
    const cy = at(n - 1) - 0.09; a.box(0.05, 0.05, 0.012, X - 0.045, cy + 0.03, 0.046, { hex: 0x4a443e });
    a.live('hang', [X - 0.045, cy + 0.02, 0.06], v, () => { for (let i = 0; i < 5; i += 1) a.box(i % 2 ? 0.01 : 0.026, 0.044, i % 2 ? 0.026 : 0.01, X - 0.045, cy - i * 0.036, 0.062, { hex: 0x8b8f8c }); }, 0.6);
    const tx = -X * 0.25; const ty = at(n - 1) - 0.04; a.live('hang', [tx, ty, 0.07], v + 2, () => { a.box(0.09, 0.075, 0.005, tx, ty - 0.05, 0.07, { hex: YELLOW }); a.box(0.012, 0.045, 0.004, tx - 0.014, ty - 0.05, 0.0745, { hex: 0x1c1a18 }); a.box(0.012, 0.045, 0.004, tx + 0.016, ty - 0.05, 0.0745, { hex: 0x1c1a18 }); }, 0.45);
    
    for (let i = 0; i < 4; i += 1) a.box(0.14 + (i % 2) * 0.09, 0.035, 0.004, (i - 1.5) * len * 0.2, at(0) + (i % 2) * 0.025 - 0.01, 0.063, { rz: 0.05 * (i - 1), hex: 0x6e5838 });
    for (let i = 0; i < 10; i += 1) a.box(0.13, 0.008, 0.01, ((i * 0.37 + v * 0.1) % 1 - 0.5) * (len - 0.2), 0.006 + (i % 3) * 0.006, ((i * 7) % 5 - 2) * 0.022, { ry: i * 1.1, hex: i % 3 ? STRAW : 0x9a7a38 });
    return group(wood, a);
  },

  
  penRail(k, spec, flat) {
    const len = spec.len || 1.6; const h = spec.h || 1.1; const steel = heap(k.mat.steel); const a = heap(flat); const X = len / 2 - 0.03; const v = pick(spec, 4);
    for (const s of [-1, 1]) {
      rod(steel, 0.024, [s * X, 0.03, 0], [s * X, h - 0.06, 0], 0xffffff, 7); rod(steel, 0.024, [s * X, h - 0.065, 0], [s * (X - 0.06), h - 0.02, 0], 0xffffff, 7);
      steel.box(0.06, 0.022, 0.4, s * X, 0.011, 0, { tile: 0.4, hex: 0xc4caca }); for (const f of [-1, 1]) rod(steel, 0.012, [s * X, 0.2, 0], [s * X, 0.02, f * 0.17], 0xd6dcdc);
      for (const y of [0.3, 0.8]) { a.box(0.062, 0.05, 0.062, s * X, h * y, 0, { hex: 0x5b6462 }); a.box(0.02, 0.02, 0.03, s * X, h * y, 0.04, { hex: 0xb08a3a }); }
    }
    { const q = cylGeo(0.024, 0.024, 2 * X - 0.11, 7, 0.4); q.rotateZ(HALF); steel.put(q, 0, h - 0.02, 0, { hex: 0xffffff }); }
    [0.16, 0.3, 0.46, 0.66].forEach((y, i) => { const q = cylGeo(0.017, 0.017, 2 * X, 6, 0.4); q.rotateZ(HALF); steel.put(q, 0, h * y, 0, { rz: i === 2 && v === 1 ? 0.03 : 0, hex: i % 2 ? 0xdde3e3 : 0xf6fafa }); });
    for (const x of v % 2 ? [-X / 3, X / 3] : [0]) steel.box(0.04, h - 0.18, 0.012, x, h * 0.53, 0.018, { tile: 0.4, hex: 0xc8cece });
    for (let i = 0; i < 6; i += 1) a.box(0.05 + (i % 3) * 0.05, 0.03, 0.045, (i - 2.5) * len * 0.15, h * [0.16, 0.3][i % 2], 0, { hex: i % 2 ? 0x6e5838 : 0x5c482c });
    for (let i = 0; i < 3; i += 1) { const x = (i - 1) * len * 0.27 + 0.05; const y = h * [0.46, 0.66, 0.3][i]; a.live('hang', [x, y, 0.018], i * 2 + v, () => { a.box(0.012, 0.11, 0.004, x, y - 0.05, 0.02, { rz: 0.2, hex: 0xd8c4b0 }); a.box(0.01, 0.08, 0.004, x + 0.014, y - 0.036, 0.02, { rz: -0.25, hex: STRAW }); }, 0.9); }
    a.box(0.2, 0.13, 0.006, X * 0.5, h * 0.8, 0.02, { hex: 0xc8bfa6 }); a.box(0.13, 0.03, 0.004, X * 0.5, h * 0.82, 0.0245, { hex: 0x8a2c22 }); a.box(0.15, 0.014, 0.004, X * 0.5, h * 0.775, 0.0245, { hex: 0x3a3326 });
    a.put(patch(len * 0.36, 0.13, { seed: v, segs: 15, rough: 0.35 }), 0, 0.004, 0.02, { hex: 0x5c4a30 }); for (let i = 0; i < 9; i += 1) a.box(0.14, 0.007, 0.01, ((i * 0.37) % 1 - 0.5) * (len - 0.3), 0.01 + (i % 3) * 0.004, ((i * 5) % 7 - 3) * 0.04, { ry: i * 1.3, hex: i % 3 ? STRAW : 0x9a7a38 });
    return group(steel, a);
  },

  
  heatLamp(k, spec, flat) {
    const skin = heap(k.mat.rust); const a = heap(flat);
    a.put(cylGeo(0.06, 0.05, 0.03, 9, 0.3), 0, -0.015, 0, { hex: 0x6d726e }); along(a, 0.009, [[0, -0.02, 0], [0.012, -0.18, 0.006], [-0.008, -0.34, -0.004], [0, -0.46, 0]], DARK);
    along(a, 0.004, [[0.05, -0.02, 0], [0.022, -0.44, 0]], METAL, 4); along(a, 0.004, [[-0.05, -0.02, 0], [-0.022, -0.44, 0]], METAL, 4);
    a.put(cylGeo(0.03, 0.045, 0.07, 9, 0.3), 0, -0.48, 0, { hex: 0xcfc8b4 }); skin.put(cylGeo(0.05, 0.075, 0.03, 12, 0.3, { open: true }), 0, -0.515, 0, { hex: 0xffffff });
    skin.put(cylGeo(0.075, 0.15, 0.075, 12, 0.3, { open: true }), 0, -0.567, 0, { hex: 0xffffff }); skin.put(cylGeo(0.15, 0.2, 0.09, 12, 0.3, { open: true }), 0, -0.65, 0, { hex: 0xffeede }); skin.put(cylGeo(0.206, 0.206, 0.016, 12, 0.3, { open: true }), 0, -0.7, 0, { hex: 0xffffff });
    a.put(inside(cylGeo(0.072, 0.146, 0.075, 12, 0.3, { open: true })), 0, -0.569, 0, { hex: 0xffc890 }); a.put(inside(cylGeo(0.146, 0.2, 0.095, 12, 0.3, { open: true })), 0, -0.655, 0, { hex: 0xffdcb0 });
    const wire = (t) => { const c = Math.cos(t) * 0.2; const s = Math.sin(t) * 0.2; along(a, 0.004, [[c, -0.705, s], [c * 0.4, -0.735, s * 0.4], [-c * 0.4, -0.735, -s * 0.4], [-c, -0.705, -s]], 0x4a4f4c, 4); };
    for (let i = 0; i < 3; i += 1) wire((i / 3) * Math.PI);
    for (let i = 0; i < 3; i += 1) { const t = i * 2.1 + pick(spec, 5); const at = [Math.cos(t) * 0.19, -0.72 + i * 0.02, Math.sin(t) * 0.19]; a.live('fly', at, i * 1.7 + pick(spec, 7), () => { a.box(0.02, 0.004, 0.012, at[0], at[1], at[2], { ry: t, rz: 0.4, hex: 0xd8cdb0 }); a.box(0.02, 0.004, 0.012, at[0] + 0.012, at[1], at[2], { ry: t, rz: -0.4, hex: 0xb8ab8c }); }, 0.2); }
    const g = group(skin, a);
    const bulb = cylGeo(0.075, 0.035, 0.05, 9, 0.3); const glow = new THREE.Mesh(bulb, new THREE.MeshBasicMaterial({ color: 0xffa458, fog: false }));
    glow.position.y = -0.665; glow.userData.noBake = true; g.add(glow);
    g.userData.light = { colour: 0xff7a30, intensity: 1.8, radius: 1.4, y: -0.7 };
    return g;
  },

  
  emergencyBeacon(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat);
    steel.box(0.3, 0.035, 0.24, 0, -0.0175, 0, { tile: 0.4, hex: 0xffffff }); steel.put(cylGeo(0.12, 0.105, 0.06, 10, 0.4), 0, -0.063, 0, { hex: 0xe0e6e6 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) a.put(cylGeo(0.012, 0.012, 0.014, 6, 0.3), x * 0.125, -0.04, z * 0.095, { hex: METAL });
    { const q = cylGeo(0.016, 0.016, 0.42, 6, 0.3); q.rotateZ(HALF); a.put(q, 0.33, -0.024, 0, { hex: 0x7c8482 }); } a.box(0.05, 0.04, 0.05, 0.16, -0.026, 0, { hex: 0x8f9897 }); for (const x of [0.32, 0.5]) a.box(0.02, 0.045, 0.06, x, -0.022, 0, { hex: 0x5b6462 });
    for (let i = 0; i < 6; i += 1) { const t = (i / 6) * TAU; const c = Math.cos(t); const s = Math.sin(t); along(a, 0.006, [[c * 0.108, -0.09, s * 0.108], [c * 0.108, -0.225, s * 0.108], [c * 0.04, -0.262, s * 0.04]], 0x8b9290, 4); }
    a.put(cylGeo(0.114, 0.114, 0.01, 10, 0.3, { open: true }), 0, -0.165, 0, { hex: 0x8b9290 }); a.put(cylGeo(0.045, 0.045, 0.012, 8, 0.3), 0, -0.262, 0, { hex: 0x8b9290 });
    a.live('turn', [0, -0.16, 0], pick(spec, 6), () => { for (const i of [-1, 1]) { const t = 2.2 + i * 0.32; a.box(0.06, 0.125, 0.006, Math.sin(t) * 0.09, -0.158, Math.cos(t) * 0.09, { ry: t, hex: 0x2a1010 }); } });
    const g = group(steel, a);
    const lamp = new THREE.Mesh(cylGeo(0.08, 0.055, 0.14, 9, 0.3), new THREE.MeshBasicMaterial({ color: 0xff2020, fog: false })); lamp.position.y = -0.163; lamp.userData.noBake = true; g.add(lamp);
    g.userData.light = { colour: 0xff2a30, intensity: 2.4, radius: 1.8, y: -0.2, flicker: true };
    g.userData.lamp = lamp;
    return g;
  },

  
  meatHook(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat); const n = pick(spec, 3);
    for (const s of [-1, 1]) steel.box(0.045, 0.17, 0.01, 0, -0.085, s * 0.03, { tile: 0.3, hex: 0xffffff }); { const q = wheel(0.045, 0.04, true, 10); a.put(q, 0, -0.05, 0, { hex: 0x6a706d }); } a.put(disc(0.012, 0.09, 6), 0, -0.05, 0, { hex: METAL });
    rod(steel, 0.013, [0, -0.15, 0], [0, -0.8, 0], 0xffffff, 6); a.put(cylGeo(0.028, 0.022, 0.05, 8, 0.3), 0, -0.79, 0, { hex: 0x5b6462 }); a.put(cylGeo(0.02, 0.026, 0.02, 8, 0.3), 0, -0.825, 0, { hex: METAL });
    const J = [[0, -0.82, 0], [0.012, -0.9, 0], [-0.018, -0.98, 0], [-0.03, -1.03, 0], [-0.008, -1.085, 0], [0.038, -1.1, 0], [0.078, -1.07, 0], [0.09, -1.02, 0]];
    for (let i = 1; i < J.length; i += 1) rod(a, i > 5 ? 0.0105 : 0.0145, J[i - 1], J[i], 0xaab2b0, 6); rod(a, 0.006, [0.09, -1.022, 0], [0.086, -0.975, 0], 0xe4eaea, 5);
    if (n) { a.put(stand(0.03, 0.045, 0.06, 0.8, 7), 0.04, -1.075, 0.004, { rz: 0.4, hex: RAW }); a.box(0.03, 0.07, 0.022, 0.015, -1.12, 0.004, { rz: -0.2, hex: 0x8c3a30 }); a.box(0.045, 0.018, 0.03, 0.05, -1.05, 0.004, { rz: 0.4, hex: 0xd8c0a8 }); } else a.box(0.02, 0.06, 0.02, -0.02, -1.07, 0.012, { rz: 0.2, hex: BLOOD });
    drip(a, [0.015, -1.15, 0.004], 0.7, n * 0.33 + pick(spec, 7) * 0.13, 0x7a1812, 0);
    return group(steel, a);
  },

  
  hangingChain(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat);
    steel.put(cylGeo(0.07, 0.07, 0.016, 10, 0.3), 0, -0.008, 0, { hex: 0xffffff }); for (const s of [-1, 1]) a.put(cylGeo(0.01, 0.01, 0.01, 6, 0.3), s * 0.045, -0.02, 0, { hex: METAL });
    along(a, 0.009, [[-0.022, -0.01, 0], [-0.022, -0.04, 0], [0, -0.058, 0], [0.022, -0.04, 0], [0.022, -0.01, 0]], 0x7c8482);
    const link = (y, turn, hex) => { const p = [[-0.024, -0.026], [-0.024, 0.026], [-0.01, 0.046], [0.01, 0.046], [0.024, 0.026], [0.024, -0.026], [0.01, -0.046], [-0.01, -0.046], [-0.024, -0.026]].map(([u, w]) => (turn ? [0, y + w, u] : [u, y + w, 0])); along(steel, 0.0085, p, hex, 4); };
    for (let i = 0; i < 6; i += 1) link(-0.088 - i * 0.068, i % 2 === 0, i % 2 ? 0xffffff : 0xd4dada);
    const H = -0.47; a.put(cylGeo(0.02, 0.016, 0.03, 7, 0.3), 0, H, 0, { hex: 0x7a4722 }); along(a, 0.012, [[0, H, 0], [-0.03, H - 0.035, 0], [-0.034, H - 0.075, 0], [-0.006, H - 0.105, 0], [0.032, H - 0.09, 0], [0.046, H - 0.05, 0]], 0x8d6a4c, 6);
    a.live('hang', [0, H - 0.008, 0.012], pick(spec, 6), () => rod(a, 0.005, [0.004, H - 0.01, 0.012], [0.044, H - 0.055, 0.012], METAL, 4), 0.35);
    return group(steel, a);
  },

  
  feedBucket(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat); const n = pick(spec, 4);
    a.put(cylGeo(0.035, 0.035, 0.012, 8, 0.3), 0, -0.006, 0, { hex: METAL }); rod(a, 0.008, [0, -0.01, 0], [0, -0.11, 0], 0x7c8482); along(a, 0.007, [[0, -0.105, 0], [-0.018, -0.125, 0], [-0.012, -0.15, 0], [0.014, -0.15, 0], [0.018, -0.13, 0]], 0x7c8482);
    along(a, 0.006, [[-0.162, -0.27, 0], [-0.13, -0.2, 0], [-0.07, -0.158, 0], [0, -0.145, 0], [0.07, -0.158, 0], [0.13, -0.2, 0], [0.162, -0.27, 0]], METAL, 4); { const q = cylGeo(0.013, 0.013, 0.1, 6, 0.3); q.rotateZ(HALF); a.put(q, 0, -0.148, 0, { hex: 0x6a4a2c }); }
    steel.put(cylGeo(0.158, 0.145, 0.08, 12, 0.4, { open: true }), 0, -0.3, 0, { hex: 0xffffff }); steel.put(cylGeo(0.143, 0.116, 0.15, 12, 0.4), 0, -0.415, 0, { hex: 0xe4eaea }); steel.put(cylGeo(0.152, 0.152, 0.016, 12, 0.4), 0, -0.342, 0, { hex: 0xffffff }); steel.put(cylGeo(0.122, 0.122, 0.018, 12, 0.4, { open: true }), 0, -0.49, 0, { hex: 0xb8bebe });
    steel.put(cylGeo(0.166, 0.166, 0.018, 12, 0.4, { open: true }), 0, -0.262, 0, { hex: 0xffffff }); a.put(hoop(0.14, 0.166, 12), 0, -0.253, 0, { hex: 0xb9c1c0 }); a.put(hoop(0, 0.15, 12), 0, -0.262, 0, { hex: 0xa8843e }); a.put(stand(0.03, 0.11, 0.045, 1, 9), 0.01, -0.24, 0, { hex: 0xc09a4c });
    for (const s of [-1, 1]) a.box(0.014, 0.05, 0.045, s * 0.163, -0.285, 0, { hex: 0x6f7775 });
    for (let i = 0; i < 4; i += 1) { const t = i * 1.7 + n; a.box(0.02, 0.05 + (i % 3) * 0.03, 0.005, Math.sin(t) * 0.139, -0.4, Math.cos(t) * 0.139, { ry: t, rx: 0.17, hex: i % 2 ? 0xa8843e : 0x8a5a34 }); }
    for (let i = 0; i < 3; i += 1) { const t = 0.4 + n; const x = Math.sin(t) * 0.09 + i * 0.012; const z = Math.cos(t) * 0.09; a.live('fall', [x, -0.5, z], i / 3 + n * 0.1, () => a.box(0.01, 0.014, 0.01, x, -0.5, z, { hex: 0xe8c06a }), 0.8); }
    return group(steel, a);
  },

  
  chute(k, spec, flat) {
    const h = spec.h || 2.2; const wall = -wallBehind(spec); const rust = heap(k.mat.rust); const steel = heap(k.mat.steel); const a = heap(flat); const v = pick(spec, 4);
    
    const hy = h - 0.31; a.box(0.66, 0.46, 0.02, 0, hy, wall + 0.03, { hex: BLACK });
    for (const s of [-1, 1]) { rust.box(0.09, 0.62, 0.14, s * 0.375, hy, wall + 0.07, { tile: 0.6, hex: 0xffffff }); rust.box(0.84, 0.08, 0.14, 0, hy + s * 0.27, wall + 0.07, { tile: 0.6, hex: 0xffffff }); for (const y of [-0.2, 0.2]) a.put(disc(0.016, 0.014, 5), s * 0.375, hy + y, wall + 0.145, { hex: METAL }); }
    for (let i = 0; i < 7; i += 1) a.box(0.05, 0.055, 0.006, -0.315 + i * 0.105, hy + 0.27, wall + 0.143, { rz: -0.5, hex: i % 2 ? 0x1c1a18 : YELLOW });
    const foot = [0.33, 0.12]; const top = [h - 0.3, wall + 0.2];
    lean(steel, 0.56, 0.3, foot, top, { tile: 0.7, hex: 0xf0f4f4 });
    for (const s of [-1, 1]) { lean(steel, 0.04, 0.35, foot, top, { x: s * 0.28, tile: 0.4, hex: 0xd2d8d8 }); lean(steel, 0.018, 0.02, foot, top, { x: s * 0.13, off: 0.158, tile: 0.4, hex: 0xffffff }); }
    for (const t of [0.12, 0.42, 0.72]) { lean(rust, 0.67, 0.41, foot, top, { from: t, till: t + 0.03, tile: 0.4 }); for (let i = 0; i < 3; i += 1) lean(a, 0.026, 0.02, foot, top, { from: t + 0.006, till: t + 0.022, x: (i - 1) * 0.24, off: 0.21, hex: METAL }); }
    
    lean(a, 0.26, 0.012, foot, top, { from: 0.51, till: 0.64, off: 0.156, hex: 0x8f9897 }); lean(a, 0.09, 0.016, foot, top, { from: 0.57, till: 0.585, off: 0.168, hex: DARK });
    for (let i = 0; i < 5; i += 1) { const t = 0.06 + ((i * 3 + v) % 5) * 0.05; lean(a, 0.03 + (i % 3) * 0.02, 0.006, foot, top, { from: t - 0.05, till: t + 0.12 + (i % 2) * 0.1, x: (i - 2) * 0.105, off: 0.154, hex: i % 2 ? 0x5c1d17 : 0x74271f }); }
    lean(a, 0.52, 0.27, foot, top, { from: -0.012, till: 0.002, hex: BLACK });
    
    const Z = 0.15; for (const s of [-1, 1]) {
      rust.box(0.8, 0.42, 0.04, 0, 0.25, Z + s * 0.34, { tile: 0.6, hex: 0xffffff }); rust.box(0.04, 0.42, 0.64, s * 0.38, 0.25, Z, { tile: 0.6, hex: 0xffffff }); steel.box(0.84, 0.035, 0.06, 0, 0.465, Z + s * 0.345, { hex: 0xffffff }); steel.box(0.06, 0.035, 0.66, s * 0.39, 0.465, Z, { hex: 0xffffff }); steel.box(0.08, 0.05, 0.7, s * 0.27, 0.025, Z, { hex: 0xc0c6c6 });
      for (const x of [-0.24, 0, 0.24]) steel.box(0.035, 0.36, 0.016, x, 0.24, Z + s * 0.366, { hex: 0xb8bebe }); along(a, 0.012, [[s * 0.41, 0.36, Z - 0.1], [s * 0.45, 0.33, Z - 0.09], [s * 0.45, 0.33, Z + 0.09], [s * 0.41, 0.36, Z + 0.1]], METAL, 4);
    }
    a.box(0.74, 0.05, 0.63, 0, 0.3, Z, { hex: 0x4a1511 }); const TONE = [0x8c3a30, 0xb5675a, 0x6e1f1a, 0xc98a78, 0x7a2a22];
    for (let i = 0; i < 9; i += 1) a.put(roll(0.17 + (i % 3) * 0.05, 0.05 + (i % 2) * 0.02, 0.04, 0.85, 1.1, 5), -0.27 + (i % 4) * 0.18, 0.345 + (i % 3) * 0.03, Z - 0.2 + Math.floor(i / 3) * 0.2, { ry: i * 1.3, rz: (i % 3 - 1) * 0.3, hex: TONE[(i + v) % 5] });
    rod(a, 0.016, [0.12, 0.35, Z + 0.22], [0.24, 0.53, Z + 0.3], 0xd8cdb0, 6); a.put(stand(0.028, 0.02, 0.035, 1, 7), 0.243, 0.54, Z + 0.302, { hex: 0xe4d9bd });
    a.box(0.22, 0.14, 0.006, -0.14, 0.25, Z + 0.364, { hex: YELLOW }); a.box(0.16, 0.026, 0.004, -0.14, 0.275, Z + 0.369, { hex: 0x1c1a18 }); a.box(0.11, 0.018, 0.004, -0.14, 0.23, Z + 0.369, { hex: 0x1c1a18 });
    flies(a, 5, spec, 0.24, 0.43, 0.3); drip(a, [0.17, 0.37, Z + 0.1], 0.045, v * 0.2, 0x7a1812, 0.04);
    a.live('hang', [0.3, hy - 0.2, wall + 0.155], v, () => { for (let i = 0; i < 5; i += 1) a.box(i % 2 ? 0.01 : 0.028, 0.058, i % 2 ? 0.028 : 0.01, 0.3, hy - 0.23 - i * 0.05, wall + 0.155, { hex: 0x8b8f8c }); a.box(0.03, 0.05, 0.03, 0.3, hy - 0.5, wall + 0.155, { hex: RED }); }, 0.4);
    return group(rust, steel, a);
  },

  
  steamElbow(k, spec, flat) {
    const top = spec.top || 2.8; const y = spec.y || 0.45; const pipe = heap(k.mat.pipe || k.mat.steel); const a = heap(flat); const v = pick(spec, 5); const R = 0.045;
    pipe.put(cylGeo(R, R, top - y, 9, 0.5, { open: true }), 0, y + (top - y) / 2, -0.02);
    for (const t of [0.42, 0.86]) { const q = y + (top - y) * t; a.put(cylGeo(R + 0.022, R + 0.022, 0.022, 9, 0.3), 0, q + 0.013, -0.02, { hex: 0x6f7775 }); a.put(cylGeo(R + 0.022, R + 0.022, 0.022, 9, 0.3), 0, q - 0.013, -0.02, { hex: 0x545b59 }); for (let i = 0; i < 4; i += 1) { const w = i * HALF + 0.6; a.put(cylGeo(0.007, 0.007, 0.064, 5, 0.3), Math.sin(w) * (R + 0.012), q, -0.02 + Math.cos(w) * (R + 0.012), { hex: METAL }); } }
    for (const t of [0.22, 0.68]) { const q = y + (top - y) * t; a.box(0.13, 0.035, 0.014, 0, q, -0.06, { hex: 0x4a4f4c }); a.put(cylGeo(R + 0.008, R + 0.008, 0.03, 9, 0.3), 0, q, -0.02, { hex: 0x4a4f4c }); for (const s of [-1, 1]) a.put(disc(0.01, 0.012, 6), s * 0.055, q, -0.048, { hex: METAL }); }
    
    const w = y + 0.62; pipe.put(cylGeo(R + 0.018, R + 0.018, 0.11, 9, 0.3), 0, w, -0.02); rod(a, 0.012, [0, w, 0.02], [0, w, 0.1], METAL, 6);
    for (let i = 0; i < 8; i += 1) { const t = (i / 8) * TAU; const u = ((i + 1) / 8) * TAU; rod(a, 0.011, [Math.cos(t) * 0.08, w + Math.sin(t) * 0.08, 0.1], [Math.cos(u) * 0.08, w + Math.sin(u) * 0.08, 0.1], RED, 5); } for (let i = 0; i < 2; i += 1) a.box(0.15, 0.014, 0.01, 0, w, 0.1, { rz: i * HALF + 0.4, hex: RED });
    
    const dy = y + 0.98; a.put(disc(0.056, 0.03, 10), 0, dy, 0.052, { hex: 0xb08a3a }); a.put(disc(0.047, 0.006, 10), 0, dy, 0.068, { hex: 0xd9d2bc }); a.box(0.022, 0.012, 0.004, 0.028, dy + 0.018, 0.072, { rz: 0.9, hex: RED }); a.live('needle', [0, dy, 0.074], v, () => a.box(0.006, 0.04, 0.003, 0.012, dy + 0.014, 0.074, { rz: -0.6, hex: 0x1c1a18 }), 0.5);
    
    a.put(cylGeo(R + 0.016, R + 0.016, 0.05, 9, 0.3), 0, y + 0.05, -0.02, { hex: 0x7a4326 }); a.put(stand(R + 0.004, R + 0.008, 0.085, 1.05, 9), 0, y - 0.005, -0.012, { hex: 0xb0683c }); { const q = cylGeo(R + 0.004, R, 0.12, 9, 0.3, { open: true }); q.rotateX(HALF); a.put(q, 0, y, 0.06, { hex: 0x93522f }); } { const q = cylGeo(R + 0.014, R + 0.014, 0.02, 9, 0.3); q.rotateX(HALF); a.put(q, 0, y, 0.115, { hex: 0xb0683c }); } a.put(disc(R - 0.006, 0.006, 9), 0, y, 0.127, { hex: BLACK });
    a.box(0.05, 0.03, 0.05, 0.03, y + 0.085, 0.0, { rz: 0.3, hex: 0xb9a98a }); a.live('hang', [0.045, y + 0.08, 0.03], v + 1, () => a.box(0.034, 0.14, 0.006, 0.05, y + 0.01, 0.036, { hex: 0xa89878 }), 0.5);
    for (let i = 0; i < 3; i += 1) a.box(0.016 + i * 0.006, 0.14 + i * 0.05, 0.004, (i - 1) * 0.034, y - 0.13 - i * 0.02, -0.066, { hex: 0x5a3018 });
    a.put(patch(0.17, 0.11, { seed: v, segs: 12 }), 0, 0.004, 0.09, { hex: 0x4e4634 }); drip(a, [0.01, y - 0.05, 0.105], y - 0.058, v * 0.17, 0xb8ccd0, 0.07);
    return group(pipe, a);
  },

  
  floorVent(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat); const Z = 0.1; const v = pick(spec, 5);
    a.box(0.66, 0.004, 0.3, 0, 0.003, Z, { hex: BLACK });
    for (const s of [-1, 1]) { steel.box(0.72, 0.022, 0.04, 0, 0.011, Z + s * 0.16, { tile: 0.4, hex: 0xffffff }); steel.box(0.04, 0.022, 0.3, s * 0.34, 0.011, Z, { tile: 0.4, hex: 0xe4eaea }); for (const f of [-1, 1]) a.put(cylGeo(0.011, 0.011, 0.006, 6, 0.3), s * 0.34, 0.024, Z + f * 0.16, { hex: DARK }); }
    for (let i = 0; i < 7; i += 1) steel.box(0.64, 0.004, 0.024, 0, 0.015, Z - 0.12 + i * 0.04, { rx: i === 4 && v % 2 ? 0.1 : -0.5, rz: i === 4 && v % 2 ? 0.012 : 0, tile: 0.4, hex: i % 2 ? 0xd2d8d8 : 0xffffff });
    steel.box(0.02, 0.024, 0.3, 0.02, 0.012, Z, { tile: 0.4, hex: 0xffffff });
    for (let i = 0; i < 4; i += 1) a.box(0.04 + (i % 3) * 0.02, 0.005, 0.012, -0.26 + i * 0.17, 0.027, Z + ((i * 5 + v) % 7 - 3) * 0.04, { ry: i, hex: i % 2 ? 0x6b665c : 0x8d8678 });
    for (const [x, hex, d] of [[-0.17, 0xd0583c, 1], [0.13, 0xd8cdb0, -1]]) a.live('hang', [x, 0.02, Z], v + x * 9, () => [[0, 0.03, 0.2, 0.07], [0.028, 0.088, 0.7, 0.07], [0.085, 0.115, 1.35, 0.07], [0.146, 0.106, 1.9, 0.06]].forEach(([u, y, lay, L]) => a.box(0.018, L, 0.003, x + d * u, 0.015 + y, Z + u * 0.1, { rz: -d * lay, hex })), 0.45);
    return group(steel, a);
  },

  
  drainGrate(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat); const W = 1.06; const v = pick(spec, 5); const gone = 3 + v;
    a.put(patch(0.74, 0.72, { seed: v, rough: 0.22, segs: 22, square: 0.7 }), 0.02, 0.003, 0, { hex: 0x4a2420 }); a.box(W, 0.004, W, 0, 0.005, 0, { hex: BLACK });
    for (const s of [-1, 1]) { steel.box(W + 0.05, 0.018, 0.06, 0, 0.011, s * (W / 2), { tile: 0.5, hex: 0xffffff }); steel.box(0.06, 0.018, W - 0.06, s * (W / 2), 0.011, 0, { tile: 0.5, hex: 0xe4eaea }); steel.box(W - 0.06, 0.012, 0.024, 0, 0.011, s * 0.18, { tile: 0.5, hex: 0xc8cece }); for (const f of [-1, 1]) a.put(cylGeo(0.018, 0.018, 0.006, 7, 0.3), s * (W / 2), 0.022, f * (W / 2), { hex: DARK }); }
    for (let i = 0; i < 13; i += 1) if (i !== gone) steel.box(0.026, 0.016, W - 0.06, -W / 2 + 0.03 + (i + 0.5) * ((W - 0.06) / 13), 0.013, 0, { ry: i === gone + 1 ? 0.035 : 0, tile: 0.5, hex: i % 3 ? 0xffffff : 0xd6dcdc });
    for (let i = 0; i < 8; i += 1) a.put(patch(0.06 + (i % 3) * 0.03, 0.05 + (i % 2) * 0.03, { seed: i * 2 + v, rough: 0.4, segs: 8 }), Math.sin(i * 2.1 + v) * 0.42, 0.0225 + i * 0.0004, Math.cos(i * 1.7) * 0.42, { hex: [0x541712, 0x7a2a22, 0x3a2c22][i % 3] });
    for (let i = 0; i < 6; i += 1) a.box(0.1, 0.006, 0.012, Math.cos(i * 2.4) * 0.3, 0.026, Math.sin(i * 2.4) * 0.27, { ry: i * 0.9, hex: i % 2 ? 0xd8cdb0 : 0xe6e0d0 }); a.put(roll(0.11, 0.02, 0.014, 0.8, 1, 6), 0.22, 0.036, -0.25, { ry: 0.7, hex: 0xd8cdb0 });
    const x = -W / 2 + 0.03 + (gone + 0.5) * ((W - 0.06) / 13); drip(a, [x, 0.05, 0.1], 0.04, v * 0.2, WET, 0.028);
    const g = group(steel, a); g.userData.wisp = { y: 0.05, r: 0.2 }; return g;
  },

  
  floodPool(k, spec, flat) {
    const len = spec.len || 4; const water = heap(k.mat.water); const a = heap(flat); const v = pick(spec, 7);
    water.put(patch(len / 2, 1.47, { seed: v, rough: 0.16, segs: 28, rings: 4, square: 0.55 }), 0, 0.02, 0);
    const float = (x, z, i, build) => a.live('bob', [x, 0.026, z], i * 1.3 + v, build, 0.014);
    for (let i = 0; i < 4; i += 1) { const x = (i - 1.5) * len * 0.19; const z = Math.sin(i * 2.3 + v) * 0.8; float(x, z, i, () => { a.box(0.2, 0.004, 0.27, x, 0.027, z, { ry: i * 1.1 + v, hex: i % 2 ? 0x8d8468 : 0xa89e80 }); a.box(0.13, 0.004, 0.02, x, 0.0295, z - 0.05, { ry: i * 1.1 + v, hex: 0x4a4438 }); }); }
    { const x = -len * 0.2; const z = -0.55; float(x, z, 5, () => { a.box(0.62, 0.03, 0.11, x, 0.032, z, { ry: 0.4 + v, hex: 0x6a4a2c }); a.box(0.05, 0.034, 0.11, x, 0.033, z, { ry: 0.4 + v, hex: 0x3a2417 }); }); }
    { const x = len * 0.26; const z = 0.62; float(x, z, 8, () => { a.put(roll(0.18, 0.045, 0.04, 0.8, 1, 8), x, 0.036, z, { ry: 1.1 + v, hex: 0x8a4a22 }); a.box(0.06, 0.05, 0.05, x + 0.02, 0.04, z, { ry: 1.1 + v, hex: PAPER }); }); }
    for (let i = 0; i < 9; i += 1) { const x = Math.cos(i * 2.4 + v) * len * 0.36; const z = Math.sin(i * 2.4 + v) * 1.0; float(x, z, i + 9, () => a.box(0.05 + (i % 3) * 0.02, 0.008, 0.03, x, 0.026, z, { ry: i, hex: [0x5a5248, 0xd8cdb0, 0x3a2417][i % 3] })); }
    for (let i = 0; i < 3; i += 1) drip(a, [(i - 1) * len * 0.27 + 0.1 * Math.sin(v + i), 2.85, Math.cos(i * 2 + v) * 0.75], 2.82, i * 0.37 + v * 0.11, 0x8a6a72, 0.15);
    return group(water, a);
  },

  
  fallenPanel(k, spec, flat) {
    const len = spec.len || 1.5; const wall = -wallBehind(spec); const f = 0.22; const skin = heap(k.mat.wallC); const stone = heap(k.mat.floorAlt); const a = heap(flat); const v = pick(spec, 5);
    const run = f - wall - 0.05; const foot = [0.012, f]; const top = [Math.sqrt(Math.max(0.2, 1.6 * 1.6 - run * run)), wall + 0.05]; const X = len / 2;
    lean(skin, len, 0.03, foot, top, { tile: 1 });
    
    for (const s of [-1, 1]) { lean(a, 0.035, 0.05, foot, top, { x: s * (X - 0.017), hex: 0x4a4f4c }); lean(a, len, 0.05, foot, top, { from: s > 0 ? 0.978 : 0, till: s > 0 ? 1 : 0.022, hex: 0x3c4240 }); for (const t of [0.1, 0.36, 0.64, 0.9]) lean(a, 0.022, 0.012, foot, top, { from: t, till: t + 0.014, x: s * (X - 0.018), off: 0.028, hex: METAL }); }
    const c = v % 2 ? 1 : -1; for (let i = 0; i < 5; i += 1) lean(a, 0.1 + i * 0.055, 0.006, foot, top, { from: 0.62 + i * 0.066, till: 0.69 + i * 0.066, x: c * (X - 0.09 - i * 0.027), off: 0.016, hex: BLACK });
    for (let i = 0; i < 7; i += 1) lean(a, 0.09 + (i % 3) * 0.04, 0.05, foot, top, { from: 0.66 + (i % 4) * 0.07, till: 0.71 + (i % 4) * 0.075, x: c * (X - 0.09 - (i % 3) * 0.07 - Math.floor(i / 4) * 0.05), off: 0.022, rz: (i % 3 - 1) * 0.3, hex: i % 2 ? 0xa8884a : 0x8a6c38 });
    for (let i = 0; i < 3; i += 1) lean(a, 0.014, 0.006, foot, top, { from: [0.2, 0.12, 0.26][i], till: [0.44, 0.5, 0.47][i], x: -c * (0.2 + i * 0.075), off: 0.017, hex: 0x3a2a2c });   
    { const y = foot[0] + (top[0] - foot[0]) * 0.72; const z = foot[1] + (top[1] - foot[1]) * 0.72 + 0.05; const x = c * (X - 0.2); a.live('hang', [x, y, z], v, () => { along(a, 0.009, [[x, y, z], [x - c * 0.03, y - 0.14, z + 0.05], [x + c * 0.02, y - 0.3, z + 0.06], [x - c * 0.015, y - 0.42, z + 0.06]], 0x8a2c22); along(a, 0.007, [[x + 0.03, y, z], [x + 0.05, y - 0.16, z + 0.045], [x + 0.03, y - 0.27, z + 0.05]], YELLOW); a.box(0.008, 0.03, 0.008, x - c * 0.015, y - 0.435, z + 0.06, { hex: 0xd89a5a }); }, 0.4); }
    
    for (let i = 0; i < 9; i += 1) { const s = 0.07 + ((i * 5 + v) % 4) * 0.045; stone.box(s * 1.4, s * 0.7, s, ((i * 0.41 + v * 0.13) % 1 - 0.5) * (len - 0.3), s * 0.5, 0.29 + ((i * 7) % 5) * 0.035, { ry: i * 1.2, rz: (i % 3 - 1) * 0.2, tile: 0.4, hex: i % 2 ? 0xffffff : 0xcfc8c8 }); }
    for (let i = 0; i < 6; i += 1) a.box(0.07, 0.006, 0.045, ((i * 0.29 + v * 0.2) % 1 - 0.5) * (len - 0.2), 0.005, 0.36 + (i % 3) * 0.05, { ry: i, hex: i % 2 ? 0x8a6c38 : 0x4a4f4c });
    return group(skin, stone, a);
  },

  
  burstPipe(k, spec, flat) {
    const h = spec.h || 1.6; const rust = heap(k.mat.rust); const steel = heap(k.mat.steel); const a = heap(flat); const v = pick(spec, 5); const R = 0.12; const at = h * 0.52; const back = -wallBehind(spec);
    steel.put(cylGeo(0.19, 0.19, 0.035, 12, 0.4), 0, 0.0175, 0, { hex: 0xffffff }); for (let i = 0; i < 6; i += 1) { const t = (i / 6) * TAU; a.put(cylGeo(0.018, 0.018, 0.03, 6, 0.3), Math.sin(t) * 0.157, 0.05, Math.cos(t) * 0.157, { hex: METAL }); }
    rust.put(cylGeo(R, R, at - 0.03, 12, 0.5, { open: true }), 0, 0.03 + (at - 0.03) / 2, 0, { hex: 0xffffff }); a.put(hoop(0, R - 0.004, 12), 0, at - 0.03, 0, { hex: BLACK });
    
    steel.box(0.05, 0.07, -back - R + 0.02, 0, at * 0.62, (back - R + 0.02) / 2, { hex: 0xb8bebe }); for (const y of [at * 0.62]) steel.put(cylGeo(R + 0.014, R + 0.014, 0.05, 12, 0.4, { open: true }), 0, y, 0, { hex: 0xffffff });
    a.box(0.16, 0.14, 0.012, 0.02, at * 0.32, R + 0.002, { hex: 0x5b6462 }); for (const s of [-1, 1]) steel.put(cylGeo(R + 0.01, R + 0.01, 0.018, 12, 0.4, { open: true }), 0, at * 0.32 + s * 0.05, 0, { hex: 0xe4eaea });
    
    for (let i = 0; i < 8; i += 1) { if (i === 6 || i === 5) continue; const t = (i / 8) * TAU; const L = 0.1 + ((i * 5 + v) % 4) * 0.028; const o = 0.45 + ((i * 3) % 3) * 0.2; const c = Math.sin(t); const s = Math.cos(t); const r = R + Math.sin(o) * L * 0.5; a.box(0.082, L, 0.008, c * r, at + Math.cos(o) * L * 0.4, s * r, { rx: o * s, rz: -o * c, ry: 0, hex: i % 2 ? 0xb0683c : 0x93522f }); a.box(0.05, 0.02, 0.01, c * (R + Math.sin(o) * L * 0.95), at + Math.cos(o) * L * 0.86, s * (R + Math.sin(o) * L * 0.95), { rx: o * s, rz: -o * c, hex: 0xb9c1c0 }); }
    
    { const L = h * 0.32; const t = 0.33; const x0 = -0.05; const y0 = at + 0.02; const x = x0 - Math.sin(t) * L / 2; const y = y0 + Math.cos(t) * L / 2; rust.put(cylGeo(R, R, L, 12, 0.5), x, y, 0, { rz: t, hex: 0xffffff }); const e = [x0 - Math.sin(t) * L, y0 + Math.cos(t) * L]; steel.put(cylGeo(0.165, 0.165, 0.035, 12, 0.4), e[0], e[1], 0, { rz: t, hex: 0xffffff }); a.put(hoop(0, R - 0.02, 10), e[0] - Math.sin(t) * 0.02, e[1] + Math.cos(t) * 0.02, 0, { rz: t, hex: BLACK });
      for (let i = 0; i < 6; i += 1) { const w = (i / 6) * TAU; const u = Math.sin(w) * 0.142; a.put(cylGeo(0.014, 0.014, 0.05, 6, 0.3), e[0] + Math.cos(t) * u, e[1] + Math.sin(t) * u, Math.cos(w) * 0.142, { rz: t, hex: METAL }); } }
    
    for (let i = 0; i < 5; i += 1) { const t = -0.7 + i * 0.36; const L = 0.2 + ((i * 3 + v) % 4) * 0.09; a.box(0.026, L, 0.005, Math.sin(t) * (R + 0.002), at - 0.05 - L / 2, Math.cos(t) * (R + 0.002), { ry: t, hex: i % 2 ? 0x5a3826 : 0x5f7c82 }); }
    a.put(patch(0.24, 0.24, { seed: v, segs: 13 }), 0.02, 0.004, 0.09, { hex: 0x3c4244 });
    for (const [x, z, s] of [[0.16, 0.12, 0], [0.05, 0.2, 0.45], [-0.12, 0.16, 0.75]]) drip(a, [x, at + 0.02, z], at + 0.008, s + v * 0.1, 0xa8bcc2, 0.075);
    return group(rust, steel, a);
  },

  
  cableBundle(k, spec, flat) {
    const len = spec.len || 1.6; const steel = heap(k.mat.steel); const a = heap(flat); const v = pick(spec, 4); const X = len / 2 - 0.08;
    for (const s of [-1, 1]) { steel.box(0.12, 0.014, 0.34, s * X, -0.007, 0, { tile: 0.3, hex: 0xffffff }); for (const f of [-1, 1]) { steel.box(0.026, 0.2, 0.012, s * X, -0.1, f * 0.13, { tile: 0.3, hex: 0xe4eaea }); a.put(cylGeo(0.01, 0.01, 0.01, 6, 0.3), s * (X + 0.035), -0.019, f * 0.13, { hex: METAL }); } steel.box(0.04, 0.016, 0.3, s * X, -0.2, 0, { tile: 0.3, hex: 0xffffff }); }
    const HEX = [0x1c1d1f, 0x3a3634, 0x8a2c22, 0x24272a, 0xa8842c]; const R = [0.022, 0.018, 0.011, 0.025, 0.01];
    for (let i = 0; i < 5; i += 1) {
      const sag = 0.09 + ((i * 3 + v) % 4) * 0.035; const z = (i - 2) * 0.05; const p = [];
      for (let q = 0; q <= 7; q += 1) { const u = q / 7; const e = Math.abs(u - 0.5) * 2; p.push([-len / 2 + u * len, -0.19 + R[i] - sag * (1 - e * e) , z + 0.03 * Math.sin(u * 6 + i + v)]); }
      along(a, R[i], p, HEX[i], 6);
    }
    for (const x of [-0.34, 0.02, 0.36]) { const u = Math.abs(x) / (len / 2); a.box(0.012, 0.1, 0.235, x, -0.19 - 0.13 * (1 - u * u), 0, { hex: 0x5b5a52 }); }
    { const x = (v % 2 ? 1 : -1) * 0.24; const y = -0.27; a.live('hang', [x, y, 0.06], v * 1.3, () => { along(a, 0.013, [[x, y, 0.06], [x + 0.03, y - 0.07, 0.085], [x + 0.02, y - 0.15, 0.08], [x - 0.012, y - 0.21, 0.07]], 0x24272a, 6); for (let i = 0; i < 3; i += 1) rod(a, 0.004, [x - 0.012, y - 0.205, 0.07], [x - 0.03 + i * 0.022, y - 0.245 - (i % 2) * 0.01, 0.06 + i * 0.012], 0xe09a50, 4); }, 0.5); }
    return group(steel, a);
  },
};
