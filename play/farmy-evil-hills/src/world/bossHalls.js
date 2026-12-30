


















import * as THREE from 'three';
import { arenaLamps, hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { boxGeo, cylGeo, heap, quadGeo } from './geo.js';
import { cloudAt } from './idle.js';
import { DARK, METAL, PAPER, roll } from './roomKit.js';
import { ROUTE, standRouteLights } from './routeLights.js';
import { ARENA_GOODS } from '../../../../web-engine/horror/roomGoods.js';

const HALF = Math.PI / 2;
export const HALL = Object.freeze({ low: 2.62, out: 0.3, open: 0.62, over: 2.62, section: 11.2, step: 0.8 });

const rnd = (n, k = 1) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };


function bar(h, a, b, w, d, hex = null, tile = 0.6) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const n = Math.max(1, Math.ceil(L / HALL.step));
  const rz = Math.atan2(-(b[0] - a[0]), b[1] - a[1]); const rx = Math.atan2(b[2] - a[2], b[1] - a[1]);
  const o = Math.abs(b[2] - a[2]) > 1e-6 ? { rx } : { rz };
  for (let i = 0; i < n; i += 1) {
    const t = (i + 0.5) / n;
    h.put(boxGeo(w, L / n, d, tile), a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, { ...o, hex });
  }
}

function plate(h, side, wall, out, z, y, w, ht, hex = null, tile = 0.8) {
  h.put(quadGeo(w, ht, tile), side * (wall - out), y, z, { ry: -side * HALF, hex });
}
const glow = (geo, hex) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hex, fog: false, side: THREE.DoubleSide }));
  m.userData.noBake = true; return m;
};






const HALLS = {
  stock({ h, W, H, z0, z1, at, free, light, glass, row }) {
    const PITCH = 2.8; const first = Math.ceil((z0 + at) / PITCH); const TIMBER = 0xe4d2b4; const DOOR = 0xd2ba92;
    for (const s of [-1, 1]) {
      
      for (let z = z0; z < z1 - 0.01; z += 0.8) {
        const w = Math.min(0.8, z1 - z);
        for (const [y, t] of [[0.65, 1.3], [1.95, 1.3]]) plate(h.wood, s, W, 0.015, z + w / 2, y, w, t, 0xc4b08c);
      }
      
      for (let z = z0; z < z1 - 0.01; z += 0.8) { const w = Math.min(0.8, z1 - z); h.wood.put(boxGeo(0.62, 0.07, w, 0.6), s * (W - 0.31), 2.72, z + w / 2, { hex: 0xb8a584 }); }
      bar(h.wood, [s * (W - 0.6), 2.8, z0], [s * (W - 0.6), 2.8, z1], 0.12, 0.2, TIMBER);
      for (let z = z0 + 0.6; z < z1 - 0.5; z += 1.02) {
        const n = Math.round((z + at) * 3) + s; if (rnd(n) < 0.34) continue;
        const two = rnd(n, 2) > 0.62;
        for (let i = 0; i < (two ? 2 : 1); i += 1) {
          h.straw.put(boxGeo(0.46, 0.42, 0.92, 0.5), s * (W - 0.3), 2.97 + i * 0.42, z, { ry: (rnd(n, 3 + i) - 0.5) * 0.25 });
          for (const e of [-0.24, 0.24]) h.flat.box(0.475, 0.43, 0.018, s * (W - 0.3), 2.97 + i * 0.42, z + e, { hex: 0x5a4324 });
        }
      }
    }
    for (let k = first; k * PITCH < z1 + at; k += 1) {
      for (const s of [-1, 1]) {
        const z = k * PITCH - at + 1.4; if (z + 1.3 > z1 + 0.6 || z + at < 0.4 || z + at > 61) continue;
        const n = k * 2 + (s > 0 ? 1 : 0); const kicked = n % 7 === 3; const wide = 2.1; const X = (o) => s * (W - o);
        for (const e of [-1, 1]) bar(h.wood, [X(0.1), 0, z + e * (wide / 2 + 0.1)], [X(0.1), 2.68, z + e * (wide / 2 + 0.1)], 0.18, 0.18, TIMBER);
        bar(h.wood, [X(0.1), 2.36, z - wide / 2], [X(0.1), 2.36, z + wide / 2], 0.16, 0.16, TIMBER);
        
        plate(h.flat, s, W, 0.03, z, kicked ? 1.14 : 1.72, wide, kicked ? 2.28 : 1.12, 0x0b0704);
        if (!kicked) {
          for (let i = 0; i < 5; i += 1) plate(h.wood, s, W, 0.07, z - wide / 2 + (i + 0.5) * (wide / 5), 0.62, wide / 5 - 0.02, 1.1, i % 2 ? DOOR : 0xc0a67c);
          for (const y of [0.16, 1.14]) bar(h.wood, [X(0.1), y, z - wide / 2], [X(0.1), y, z + wide / 2], 0.06, 0.12, TIMBER);
          bar(h.wood, [X(0.1), 0.2, z - wide / 2 + 0.06], [X(0.1), 1.1, z + wide / 2 - 0.06], 0.05, 0.12, TIMBER);
          bar(h.wood, [X(0.11), 0.2, z + wide / 2 - 0.06], [X(0.11), 1.1, z - wide / 2 + 0.06], 0.05, 0.12, TIMBER);
          for (let i = 1; i < 7; i += 1) h.flat.box(0.025, 1.1, 0.025, X(0.09), 1.74, z - wide / 2 + (i * wide) / 7, { hex: 0x4a443a });
          h.flat.box(0.02, 0.16, 0.42, X(0.13), 0.94, z, { hex: PAPER });
          h.flat.box(0.024, 0.03, 0.3, X(0.13), 0.96, z, { hex: 0x3a2a18 });
        } else {
          
          for (let i = 0; i < 4; i += 1) h.wood.put(boxGeo(0.03, 1.2 - i * 0.16, 0.24, 0.6), X(0.14), 0.6 - i * 0.07, z - 0.85 + i * 0.3, { rx: 0.12 + i * 0.17, hex: DOOR });
          for (let i = 0; i < 3; i += 1) h.flat.box(0.025, 0.7, 0.025, X(0.16), 2.0, z + 0.1 + i * 0.3, { rx: 0.5 - i * 0.35, rz: s * 0.18, hex: 0x5a5246 });
          h.flat.box(0.03, 0.5, 0.07, X(0.05), 1.0, z + 0.55, { rx: 0.4, hex: 0x5e130c }); h.flat.box(0.03, 0.34, 0.06, X(0.05), 1.3, z + 0.35, { rx: 0.2, hex: 0x5e130c });
        }
        
        for (let i = 0; i < 2; i += 1) h.straw.put(roll(0.5 + rnd(n, i) * 0.4, 0.11, 0.07, 0.6, 1.1, 7), X(0.15), 0.05, z - 0.6 + i * 1.1, { ry: HALF });
        
        if (n % 2) h.flat.live('hang', [X(0.21), 1.9, z + wide / 2 + 0.1], n, () => {
          const x = X(0.21); const zz = z + wide / 2 + 0.1; const L = 0x7a4a22;
          for (const e of [-1, 1]) h.flat.box(0.02, 0.5, 0.03, x, 1.64, zz + e * 0.08, { rx: e * 0.12, hex: L });
          h.flat.box(0.025, 0.035, 0.25, x, 1.4, zz, { hex: L }); h.flat.box(0.025, 0.03, 0.2, x, 1.58, zz, { hex: L }); h.flat.box(0.03, 0.05, 0.05, x, 1.38, zz, { hex: 0xb08a3a });
        }, 0.12);
        if (n % 5 === 1) {
          const zz = z - wide / 2 - 0.1; h.flat.box(0.04, 0.04, 0.03, X(0.22), 2.3, zz, { hex: DARK });
          for (const y of [2.22, 1.98]) h.flat.put(cylGeo(0.07, 0.08, 0.04, 8, 0.3), X(0.2), y, zz, { hex: DARK });
          const g = glow(cylGeo(0.05, 0.055, 0.2, 8, 0.3), 0xffb45a); g.position.set(X(0.2), 2.1, zz); glass(g);
          light(X(0.6), 2.0, zz, 0xffa048, { intensity: 3.8, radius: 1.6, glass: g });
        }
      }
    }
    
    for (let k = first - 1; k * PITCH < z1 + at; k += 1) for (const s of [-1, 1]) {
      const z = k * PITCH - at + (s > 0 ? 0 : 1.4); if (z < z0 || z >= z1 || z + at < 1 || z + at > 61) continue;
      const x = s * (W - 0.74); h.flat.box(0.1, 0.03, 0.03, x + s * 0.03, 3.04, z, { hex: DARK }); h.flat.box(0.02, 0.08, 0.02, x, 3.0, z, { hex: DARK });
      h.flat.box(0.15, 0.04, 0.15, x, 2.95, z, { hex: DARK }); h.flat.box(0.15, 0.03, 0.15, x, 2.69, z, { hex: DARK });
      row.box(0.115, 0.23, 0.115, x, 2.82, z);
      if (k % 2 === 0) light(x - s * 0.25, 2.75, z, 0xffa048, { intensity: 2.6, radius: 1.3, glass: null });
    }
    
    for (let z = z0 + 0.4; z < z1; z += 0.2) {
      if (!free(z)) continue;
      for (const s of [-1, 1]) {
        bar(h.wood, [s * (W - 0.6), 2.85, z], [s * 0.8, H - 0.1, z], 0.2, 0.2, TIMBER);
        bar(h.wood, [s * (W - 0.12), 2.75, z], [s * (W - 0.12), H, z], 0.2, 0.2, TIMBER);
        bar(h.wood, [s * (W - 0.12), 3.95, z], [s * 1.35, 3.95, z], 0.12, 0.14, TIMBER);
      }
      z += 3.6;
    }
    for (const s of [-1, 1]) bar(h.wood, [s * 0.86, H - 0.12, z0], [s * 0.86, H - 0.12, z1], 0.16, 0.2, TIMBER);
  },

  processing({ h, W, H, z0, z1, at, light, glass, row }) {
    
    const T = 0.4; const white = new THREE.Color(0xd5dfdf); const blood = new THREE.Color(0x6a1712); const c = new THREE.Color();
    for (const s of [-1, 1]) {
      for (let z = z0; z < z1 - 0.01; z += 0.8) { const w = Math.min(0.8, z1 - z); plate(h.flat, s, W, 0.012, z + w / 2, 1.2, w, 2.4, 0x39454a); }
      for (let i = 0; i * T < z1 - z0 - 0.01; i += 1) for (let j = 0; j < 6; j += 1) {
        const z = z0 + (i + 0.5) * T; const n = Math.round((z + at) * 10) * 7 + j * 13 + s; if (rnd(n, 5) < 0.045) continue;   
        const run = rnd(Math.round((z + at) / 0.4), s * 3 + 9);   
        const red = Math.max(0, Math.min(0.92, (run * 3.4 + 0.7 - j) * 0.45));
        c.copy(white).multiplyScalar(0.8 + 0.2 * rnd(n)).lerp(blood, red);
        plate(h.flat, s, W, 0.022, z, (j + 0.5) * T, T - 0.03, T - 0.03, c.getHex());
      }
      bar(h.steel, [s * (W - 0.05), 2.44, z0], [s * (W - 0.05), 2.44, z1], 0.09, 0.09);
      bar(h.steel, [s * (W - 0.1), 0.07, z0], [s * (W - 0.1), 0.07, z1], 0.2, 0.14);     
      
      for (let k = Math.ceil((z0 + at) / 1.6); k * 1.6 < z1 + at; k += 1) {
        const z = k * 1.6 - at; if (z < z0 || z >= z1 || z + at < 1 || z + at > 61 || (k + (s > 0 ? 2 : 0)) % 5 === 0) continue;   
        h.flat.box(0.09, 0.05, 1.2, s * (W - 0.1), 2.52, z, { hex: METAL }); row.box(0.05, 0.05, 1.1, s * (W - 0.17), 2.52, z);
        for (const e of [-1, 1]) h.flat.box(0.07, 0.07, 0.05, s * (W - 0.165), 2.52, z + e * 0.57, { hex: METAL });
      }
      
      const X = s * (W - 0.8); const Y = H - 0.36;
      bar(h.steel, [X, Y, z0], [X, Y, z1], 0.07, 0.13);
      for (let z = z0 + 0.5; z < z1; z += 1.6) h.steel.box(0.05, 0.36, 0.05, X, H - 0.18, z);
      for (let z = z0 + 0.55; z < z1 - 0.3; z += 0.92) {
        const n = Math.round((z + at) * 5) + s * 3;
        h.steel.box(0.1, 0.1, 0.16, X, Y - 0.08, z);
        const group = Math.floor((z + at + (s > 0 ? 0 : 4)) / 3.7); if (group % 3 === 2) { h.steel.box(0.025, 0.34, 0.025, X, Y - 0.26, z); h.steel.box(0.025, 0.12, 0.025, X, Y - 0.4, z + 0.05, { rx: -0.9 }); continue; }
        const L = 1.36 + rnd(n) * 0.1; const tone = [0xf0c8bc, 0xe2b0a4, 0xf6d8cc][Math.abs(n) % 3];
        
        const part = (hp, put) => hp.live('hang', [X, Y - 0.1, z], (z + at) * 0.6 + s, put, 0.07);
        part(h.hide, () => {
          const p = (rT, rB, len, y, sz) => { const q = cylGeo(rT, rB, len, 8, 0.4); q.scale(0.72, 1, sz); h.hide.put(q, X, Y - 0.12 - y, z, { hex: tone }); };
          p(0.05, 0.1, 0.2, 0.1, 1); p(0.1, 0.25, 0.26, 0.33, 1.1); p(0.25, 0.23, 0.22, 0.57, 1.1); p(0.23, 0.28, 0.34, 0.85, 1.12); p(0.28, 0.18, L - 1.02, 1.02 + (L - 1.02) / 2, 1.1);
        });
        part(h.flat, () => {
          const x = X - s * 0.19; h.flat.box(0.05, 0.62, 0.24, x, Y - 1.04, z, { hex: 0x6a221b });
          for (let i = 0; i < 6; i += 1) h.flat.box(0.062, 0.018, 0.2, x, Y - 0.79 - i * 0.1, z, { rx: 0.18, hex: 0xa8705a });
          h.flat.put(cylGeo(0.13, 0.13, 0.02, 8, 0.3), X, Y - 0.13 - L, z, { hex: 0x5c1612 });
        });
      }
    }
    
    for (let k = Math.ceil((z0 + at) / 3.4); k * 3.4 < z1 + at - 0.5; k += 1) for (const s of [-1, 1]) {
      const z = k * 3.4 - at + (s > 0 ? 1.7 : 0.3); if (z + 0.5 > z1 || z - 0.5 < z0 || z + at < 0 || z + at > 61) continue;
      const X = (o) => s * (W - o); const n = k * 2 + (s > 0 ? 1 : 0);
      if (n % 3 === 0) {
        h.steel.box(0.06, 1.5, 0.3, X(0.05), 1.6, z);
        const g = glow(new THREE.BoxGeometry(0.05, 1.36, 0.08), 0xe6f4ff); g.position.set(X(0.1), 1.6, z); glass(g);
        light(X(0.6), 1.7, z, 0xcfe8ff, { intensity: 3.6, radius: 1.6, glass: g });
        continue;
      }
      h.steel.box(0.05, 0.08, 0.9, X(0.05), 1.95, z);
      for (let i = 0; i < 2; i += 1) {
        const zz = z - 0.22 + i * 0.46; if (rnd(n, i) < 0.2) continue;
        const col = n % 4 === 1 ? 0xc8a83a : 0xc9cdc4;
        h.flat.live('hang', [X(0.12), 1.95, zz], n + i, () => {
          h.flat.box(0.015, 0.16, 0.12, X(0.12), 1.86, zz, { hex: 0x2a2e30 });
          h.flat.box(0.03, 0.34, 0.24, X(0.13), 1.64, zz, { hex: col }); h.flat.box(0.045, 0.74, 0.4, X(0.14), 1.12, zz, { hex: col });
          h.flat.box(0.05, 0.42, 0.3, X(0.145), 0.98, zz + 0.02, { hex: 0x7a1e16 }); h.flat.box(0.05, 0.2, 0.12, X(0.145), 1.24, zz - 0.05, { hex: 0x7a1e16 });
        }, 0.1);
      }
      if (n % 2) for (let i = 0; i < 3; i += 1) { h.flat.box(0.012, 0.26 - i * 0.05, 0.045, X(0.1), 1.74 + i * 0.02, z + 0.42 + i * 0.1, { hex: METAL }); h.flat.box(0.02, 0.1, 0.03, X(0.1), 1.91, z + 0.42 + i * 0.1, { hex: 0x2c2420 }); }
    }
  },

  dark({ h, W, H, z0, z1, at, free, light, glass, rib }) {
    
    const arc = (s, z, upTo, w = 0.17) => {
      bar(h.steel, [s * (W - 0.1), 0, z], [s * (W - 0.1), 2.4, z], 0.2, w, 0xd6b2a8);
      let a = [s * (W - 0.12), 2.4, z];
      for (let i = 1; i <= upTo; i += 1) {
        const t = (i / 6) * HALF; const b = [s * (0.78 + (W - 0.9) * Math.cos(t)), 2.4 + (H - 2.46) * Math.sin(t), z];
        bar(h.steel, a, b, 0.24 - i * 0.012, w, 0xd6b2a8); a = b;
      }
      return a;
    };
    let k = 0;
    for (let z = z0 + 0.3; z < z1 - 0.1; z += 0.2) {
      if (!free(z)) continue;
      const n = Math.round((z + at) * 2); rib(z + at);
      for (const s of [-1, 1]) {
        const snapped = rnd(n, s + 4) < 0.3; const e = arc(s, z, snapped ? 3 : 6);
        if (snapped) {   
          bar(h.steel, [e[0], e[1], z], [e[0] - s * 0.3, Math.max(2.8, e[1] - 0.75), z], 0.17, 0.13, 0xd6b2a8);
          h.flat.live('hang', [e[0], e[1], z + 0.1], n, () => { for (let i = 0; i < 3; i += 1) h.flat.box(0.022, 0.6 + i * 0.12, 0.022, e[0] - s * i * 0.07, e[1] - 0.32 - i * 0.06, z + 0.1 + i * 0.03, { hex: 0x141014 }); }, 0.16);
        }
      }
      k += 1; z += 2.1;
    }
    
    for (const s of [-1, 1]) {
      for (const [y, x] of [[0.5, W - 0.05], [2.4, W - 0.08], [3.75, W - 0.5]]) bar(h.steel, [s * x, y, z0], [s * x, y, z1], 0.08, 0.1, 0xccb0a8);
      for (let j = Math.ceil((z0 + at) / 5.2); j * 5.2 < z1 + at; j += 1) {
        const z = j * 5.2 - at + (s > 0 ? 2.9 : 0.6); if (z - 1.1 < z0 || z + 1.1 > z1 || z + at < 1 || z + at > 60) continue;
        const n = j * 2 + (s > 0 ? 1 : 0); const open = n % 3 !== 1; const COLS = 9; const R = 0.62; const wide = 1.7; const X = s * (W - 0.02);
        const y0 = 1.45 + rnd(n) * 0.25; const pos = []; const edge = [];
        for (let i = 0; i <= COLS; i += 1) {
          const u = (i / COLS) * 2 - 1; const fat = Math.sqrt(Math.max(0, 1 - u * u)); const mid = y0 + u * 0.28 * (n % 2 ? 1 : -1);
          edge.push([z + u * wide / 2, mid + fat * R * (0.55 + 0.45 * rnd(n * 9 + i, 1)), mid - fat * R * (0.5 + 0.5 * rnd(n * 9 + i, 2))]);
        }
        const ROWS = 5;
        for (let i = 0; i < COLS; i += 1) for (let r = 0; r < ROWS; r += 1) {
          const p = (e, f) => [X, e[1] + (e[2] - e[1]) * (f / ROWS), e[0]]; const [A, B] = [edge[i], edge[i + 1]];
          pos.push(...p(A, r), ...p(A, r + 1), ...p(B, r + 1), ...p(A, r), ...p(B, r + 1), ...p(B, r));
        }
        const g = new THREE.BufferGeometry(); const col = new Float32Array(pos.length);
        if (open) {   
          const flat = []; for (let i = 0; i < pos.length; i += 3) flat.push(-s * (pos[i + 2] - z), pos[i + 1] - y0, 0);
          g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3)); const out = [0, 0, 0];
          for (let i = 0; i < flat.length; i += 3) { cloudAt(0, n, flat[i], flat[i + 1], R, out); col.set(out, i); }
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          const m = glow(g, 0xffffff); m.material.vertexColors = true; m.position.set(X, y0, z); m.rotation.y = -s * HALF;
          m.userData.live = [{ kind: 'cloud', at: [0, 0, 0], seed: n, amp: R, from: 0, to: flat.length / 3 }];
          glass(m); light(s * (W - 0.7), y0, z, 0xffa23c, { intensity: 4.2, radius: 1.7, glass: m });
        } else for (let i = 0; i < COLS; i += 1) plate(h.flat, s, W, 0.02, (edge[i][0] + edge[i + 1][0]) / 2, (edge[i][1] + edge[i][2]) / 2, wide / COLS + 0.01, edge[i][1] - edge[i][2], 0x050203);
        
        for (let i = 1; i < COLS; i += 1) for (const up of [1, 2]) {
          const y = edge[i][up]; const o = up === 1 ? 1 : -1; const L = 0.16 + rnd(n * 7 + i, up) * 0.2;
          h.steel.put(boxGeo(0.015, L, 0.17, 0.4), s * (W - 0.03 - L * 0.28), y + o * L * 0.36, edge[i][0], { rz: s * o * 0.62, rx: (rnd(i, n) - 0.5) * 0.7, hex: 0xb89690 });
        }
      }
      
      for (let z = z0 + 1.2; z < z1 - 0.6; z += 2.6) {
        const n = Math.round((z + at) * 3) + s; if (rnd(n, 6) < 0.35) continue;
        const x = s * (1.35 + rnd(n) * 0.5); const L = 1.0 + rnd(n, 2) * 0.7;
        h.flat.live('hang', [x, H, z], n, () => { for (let i = 0; i < 4; i += 1) h.flat.box(0.026, L - i * 0.19, 0.026, x + (i - 1.5) * 0.05, H - (L - i * 0.19) / 2, z + (i % 2) * 0.05, { rz: (i - 1.5) * 0.05, hex: i === 2 ? 0x5a1512 : 0x120f12 }); }, 0.12);
        if (n % 3 === 0) h.steel.put(boxGeo(0.7, 0.03, 0.9, 0.6), s * (W - 0.55), H - 0.5, z + 0.7, { rz: s * 0.75, hex: 0xac8a86 });   
      }
    }
  },
};


const ENDS = {
  stock(h, W, H, z, { lit, light }) {
    lit(2 * W - 0.08, H - 3.14, 0, (H + 3.12) / 2, 0.012, 0x86a8cc);   
    light(0, 3.4, z - 1.1, 0xa8c8ec, { intensity: 5, radius: 1.8, glass: null });
    for (const s of [-1, 1]) {   
      for (let i = 0; i < 4; i += 1) h.wood.box(0.25, 3.0, 0.05, s * (1.63 + i * 0.26), 1.5, z - 0.05, { hex: i % 2 ? 0x8c3f2c : 0x7a3526 });
      for (const y of [0.15, 1.5, 2.88]) h.wood.box(1.04, 0.14, 0.05, s * 2.04, y, z - 0.1, { hex: 0xd8c8a4 });
      for (const [y0, y1] of [[0.2, 1.45], [1.55, 2.82]]) bar(h.wood, [s * 1.55, y0, z - 0.1], [s * 2.52, y1, z - 0.1], 0.13, 0.05, 0xd8c8a4);
    }
    h.steel.box(2 * W, 0.08, 0.1, 0, 3.08, z - 0.08);
    for (let i = 0; i < 12; i += 1) if (i % 4 !== 1) h.wood.box(0.39, H - 3.12, 0.04, -W + 0.22 + i * 0.433, (H + 3.12) / 2, z - 0.03, { hex: i % 2 ? 0x8c3f2c : 0x7a3526 });
    lit(1.1, 0.95, 0, 3.8, 0.06, 0x9cbcdc); h.straw.box(1.0, 0.36, 0.2, 0, 3.52, z - 0.12);   
    for (const [x, y, w, t] of [[-0.6, 3.8, 0.1, 1.1], [0.6, 3.8, 0.1, 1.1], [0, 4.32, 1.3, 0.1]]) h.wood.box(w, t, 0.07, x, y, z - 0.08, { hex: 0xd8c8a4 });
  },
  processing(h, W, H, z, { lit, light }) {
    lit(3.5, 1.3, 0, 3.86, 0.05, 0xc8542c);   
    for (const s of [-1, 1]) lit(1.02, 2.8, s * 2.03, 1.6, 0.04, 0x7c3a20);
    for (const x of [-1.79, -0.9, 0.9, 1.79]) h.steel.box(0.09, 1.42, 0.06, x, 3.86, z - 0.08);
    for (const y of [3.18, 4.52]) h.steel.box(3.66, 0.08, 0.06, 0, y, z - 0.08);
    light(0, 3.3, z - 1.1, 0xff6c3a, { intensity: 5, radius: 1.8, glass: null });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) {   
      const x = s * (1.62 + i * 0.21); h.flat.live('hang', [x, 3.0, z - 0.1], i + s, () => h.flat.box(0.165, 2.8, 0.012, x, 1.6, z - 0.08 - (i % 2) * 0.02, { hex: i % 2 ? 0xb9a45a : 0xa8924a }), 0.03);
    }
    h.steel.box(2 * W, 0.12, 0.14, 0, 3.06, z - 0.1);
    const saw = cylGeo(0.62, 0.62, 0.03, 20, 0.6); saw.rotateX(HALF); h.steel.put(saw, 0, 3.86, z - 0.16);   
    for (let i = 0; i < 20; i += 1) { const t = (i * Math.PI) / 10; h.steel.box(0.09, 0.09, 0.025, Math.cos(t) * 0.62, 3.86 + Math.sin(t) * 0.62, z - 0.16, { rz: t + 0.5 }); }
    h.flat.box(0.2, 0.2, 0.12, 0, 3.86, z - 0.18, { hex: 0x9a2a1c }); h.steel.box(0.16, 0.9, 0.1, 0.45, 4.2, z - 0.08, { rz: 0.9 });
  },
  dark(h, W, H, z, { glass, light }) {
    
    const R = 0.62; const N = 12; const y0 = 3.82; const at = []; const col = [];
    const edge = (i) => { const u = (i / N) * 2 - 1; const f = Math.sqrt(1 - u * u); return [u * 2.1, f * R * (0.55 + 0.45 * rnd(i, 8)), -f * R * (0.5 + 0.5 * rnd(i, 9))]; };
    for (let i = 0; i < N; i += 1) for (let r = 0; r < 4; r += 1) {
      const p = (e, k) => [e[0], e[1] + ((e[2] - e[1]) * k) / 4, 0]; const A = edge(i); const B = edge(i + 1);
      at.push(...p(A, r), ...p(A, r + 1), ...p(B, r + 1), ...p(A, r), ...p(B, r + 1), ...p(B, r));
    }
    const rgb = [0, 0, 0]; for (let i = 0; i < at.length; i += 3) { cloudAt(0, 3, at[i], at[i + 1], R, rgb); col.push(...rgb); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const day = glow(g, 0xffffff); day.material.vertexColors = true; day.position.set(0, y0, z - 0.03); day.rotation.y = Math.PI;
    day.userData.live = [{ kind: 'cloud', at: [0, 0, 0], seed: 3, amp: R, from: 0, to: at.length / 3 }];
    glass(day); light(0, y0 - 0.3, z - 1.1, 0xffa23c, { intensity: 5, radius: 1.8, glass: day });
    for (let i = 1; i < N; i += 1) for (const k of [1, 2]) {   
      const e = edge(i); const L = 0.14 + rnd(i, k) * 0.14; const o = k === 1 ? 1 : -1;
      h.steel.put(boxGeo(0.3, L, 0.02, 0.4), e[0], y0 + e[k] + o * L * 0.3, z - 0.08, { rx: -o * 0.6, rz: (rnd(i, k + 3) - 0.5) * 0.7, hex: 0xb89690 });
    }
    for (const s of [-1, 1]) {   
      for (let i = 0; i < 3; i += 1) h.steel.put(boxGeo(0.42, 1.1, 0.03, 0.6), s * (1.72 + i * 0.26), 0.55 + i * 0.95, z - 0.12, { rx: 0.16 - i * 0.1, rz: s * (0.12 - i * 0.14), hex: 0xac8a86 });
      bar(h.steel, [s * 1.6, 0, z - 0.1], [s * 2.3, 3.0, z - 0.1], 0.2, 0.14, 0xd6b2a8); bar(h.steel, [s * 2.4, 0, z - 0.1], [s * 1.75, H, z - 0.1], 0.18, 0.14, 0xd6b8ae);
    }
    bar(h.steel, [-W + 0.15, 3.2, z - 0.1], [W - 0.15, 3.75, z - 0.1], 0.2, 0.16, 0xd6b2a8);
  },
};


export const POSTS = {
  stock(q, H, k) {
    const w = heap(k.mat.wood); const s = heap(k.mat.steel); const c = heap(k.mat.concrete); const e = q.r * 0.74; const hex = 0xe8d6b8;
    c.box(e * 2.12, 0.34, e * 2.12, 0, 0.17, 0);
    for (let y = 0.34; y < H - 0.01; y += 0.426) w.put(boxGeo(e * 2, 0.426, e * 2, 0.8), 0, y + 0.213, 0, { hex });
    for (const y of [0.95, 2.75]) s.box(e * 2.08, 0.12, e * 2.08, 0, y, 0);
    for (const d of [-1, 1]) bar(w, [0, 3.0, d * e], [0, H - 0.18, d * (e + 1.05)], 0.24, 0.22, hex);
    const out = Math.sign(q.x) || 1; bar(w, [out * e, 3.0, 0], [out * (e + 1.0), H - 0.18, 0], 0.22, 0.24, hex);
    bar(w, [0, H - 0.14, -1.7], [0, H - 0.14, 1.7], 0.3, 0.26, hex);
    return [w, s, c];
  },
  processing(q, H, k) {
    const s = heap(k.mat.steel); const p = heap(k.mat.stripes); const c = heap(k.mat.concrete); const e = q.r * 0.76; const hex = 0xc6d0d4;
    c.box(e * 2.1, 0.16, e * 2.1, 0, 0.08, 0);
    for (let y = 0.16; y < H - 0.01; y += 0.444) {
      const m = y < 1.0 ? p : s;
      
      for (const d of [-1, 1]) m.put(boxGeo(0.13, 0.444, e * 2, 0.8), d * (e - 0.065), y + 0.222, 0, { hex: m === s ? hex : null });
      s.put(boxGeo(e * 2 - 0.26, 0.444, 0.08, 0.8), 0, y + 0.222, 0, { hex: 0x8d9aa0 });
    }
    for (const y of [1.0, 2.0, 3.0]) s.box(e * 2 - 0.26, 0.05, e * 1.8, 0, y, 0, { hex: 0xaebabe });
    for (const d of [-1, 1]) bar(s, [d * (e - 0.14), 3.02, 0], [-d * (e - 0.14), 4.3, 0], 0.07, 0.3, 0x7a878c);
    s.box(e * 2.1, 0.12, e * 2.1, 0, H - 0.06, 0); for (const d of [-1, 1]) bar(s, [0, 3.7, d * e], [0, H - 0.1, d * (e + 0.7)], 0.1, 0.3, hex);
    return [s, p, c];
  },
  dark(q, H, k) {
    const c = heap(k.mat.concrete); const p = heap(k.mat.stripes); const r = heap(k.mat.rust); const R = q.r * 1.1;
    p.put(cylGeo(R + 0.01, R + 0.02, 0.44, 10, 1.1), 0, 0.22, 0);
    const drum = (y, len, a, b, dx = 0) => c.put(cylGeo(b, a, len, 9, 1.1), dx, y + len / 2, 0, { hex: 0xccc0bc });
    drum(0.44, 0.5, R, R * 0.98); drum(0.94, 0.4, R * 0.96, R * 0.8); drum(1.34, 0.26, R * 0.7, R * 0.42); drum(1.6, 0.9, R * 0.36, R * 0.3);
    drum(2.5, 0.3, R * 0.4, R * 0.74); for (let y = 2.8; y < H - 0.01; y += 0.45) drum(y, 0.45, y === 2.8 ? R * 0.86 : R * 0.97, R * 0.97);
    for (let i = 0; i < 9; i += 1) {   
      const t = (i / 9) * Math.PI * 2; const b = i % 4 === 1; const x = Math.sin(t) * R * 0.76; const z = Math.cos(t) * R * 0.76;
      r.box(0.045, 0.72, 0.045, x * 1.06, 1.42, z * 1.06, { rz: -Math.sin(t) * 0.12, rx: Math.cos(t) * 0.12 });
      if (!b) r.box(0.045, 0.86, 0.045, x * 1.05, 2.14, z * 1.05, { rz: Math.sin(t) * 0.14, rx: -Math.cos(t) * 0.14 });
    }
    for (let i = 0; i < 6; i += 1) { const t = i * 1.05 + q.z; const d = R * (0.72 + (i % 3) * 0.07); c.box(0.24, 0.2 + (i % 2) * 0.16, 0.2, Math.sin(t) * d * 0.8, 1.32 + (i % 3) * 0.1, Math.cos(t) * d * 0.8, { rx: i, rz: i * 0.7 }); }
    return [c, p, r];
  },
};





const POST_LAMPS = {
  stock: { x: 0.355, y: 2.12, colour: 0xffb45a, white: 0.25, make(f, x, y, s, r) {   
    const z = r * 0.74 + 0.055;
    f.box(0.03, 0.03, 0.16, x, y + 0.24, s * (z - 0.05), { hex: DARK }); for (const e of [-1, 1]) f.box(0.014, 0.115, 0.014, x + e * 0.03, y + 0.195, s * z, { rz: e * 0.5, hex: DARK }); f.box(0.14, 0.035, 0.1, x, y + 0.13, s * z, { hex: DARK }); f.box(0.14, 0.03, 0.1, x, y - 0.13, s * z, { hex: DARK });
    return [[0.105, 0.225, 0.085, x, y, s * z]];
  } },
  processing: { x: 0.36, y: 1.85, colour: 0xcfe8ff, white: 0.5, make(f, x, y, s, r) {   
    const z = r * 0.76; f.box(0.13, 1.0, 0.03, x, y, s * (z + 0.017), { hex: DARK }); for (const e of [-1, 1]) f.box(0.1, 0.06, 0.07, x, y + e * 0.44, s * (z + 0.045), { hex: METAL });
    return [[0.06, 0.8, 0.045, x, y, s * (z + 0.052)]];
  } },
  dark: { x: 0.28, y: 0.69, colour: ROUTE.colour, white: 0, make(f, x, y, s) {   
    f.box(0.18, 0.24, 0.1, x, y, s * 0.532, { hex: DARK });
    return [-1, 0, 1].map((i) => [0.14, 0.042, 0.02, x, y + i * 0.066, s * 0.578]);
  } },
};
export function lightPost(q, act, flat) {
  const L = POST_LAMPS[act]; const x = -(Math.sign(q.x) || 1) * L.x; const g = new THREE.Group(); const f = heap(flat);
  const pane = new THREE.MeshBasicMaterial({ color: new THREE.Color(L.colour).lerp(new THREE.Color(1, 1, 1), L.white), fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const shine = heap(pane); for (const s of [-1, 1]) for (const [w, t, d, ...p] of L.make(f, x, L.y, s, q.r)) shine.box(w, t, d, ...p);
  const m = shine.mesh(); m.userData.noBake = true; g.add(f.mesh(), m); g.userData.postLamp = act;
  const lights = [-1, 1].map((s) => ({ x: q.x + x, y: Math.max(1, L.y), z: q.z + s * 1.05, colour: hexRgb(L.colour), intensity: 5, radius: 1.2, cutoff: 2.8, kind: 'prop', mark: 'postLamp', battery: act === 'dark', glass: s < 0 ? [pane] : [] }));
  return { group: g, lights };
}


function hallRoute(ribs, W) {
  const out = []; const at = [...ribs].sort((a, b) => a - b);
  for (let i = 1; i < at.length; i += 1) {
    const z = (at[i] + at[i - 1]) / 2; if (at[i] - at[i - 1] < 0.7 || z < 1 || z > 61) continue;
    for (const side of [1, -1]) {
      if (-side === Math.sign(ARENA_GOODS.x) && Math.abs(z - ARENA_GOODS.z) < 0.9) continue;
      out.push({ x: -side * W, z, yaw: side * HALF, run: 0, u: z, side });
    }
  }
  return out;
}


const ROW = Object.freeze({ stock: 0xffc477, processing: 0xe6f4ff });

const HALL_ROUTE = 0.6;

const meshes = (heaps) => heaps.map((h) => h.mesh()).filter((m) => m.geometry.attributes.position.count);

export function buildPost(q, H, k) {
  const g = new THREE.Group(); g.add(...meshes(POSTS[k.arch.name](q, H, k)));
  for (const m of g.children) m.userData.paint = m.material === k.mat.stripes;   
  return g;
}


export function dressHall(deck, kit, flat, parent) {
  const name = kit.arch.name; const W = deck.width / 2; const H = deck.height; const lights = [];
  const from = -W; const to = deck.length + W; const n = Math.round((to - from) / HALL.section); const size = (to - from) / n;
  const lamps = arenaLamps(deck.length, deck.posts).map((l) => l.u); const ribs = [];
  for (let i = 0; i < n; i += 1) {
    const at = from + (i + 0.5) * size; const g = new THREE.Group(); g.position.set(0, 0, at); g.userData.hall = name; parent.add(g);
    const h = { flat: heap(flat) }; for (const m of ['wood', 'straw', 'steel', 'hide']) h[m] = heap(kit.mat[m]);
    const light = (x, y, z, colour, { intensity, radius, glass }) => lights.push({ x, y, z: z + at, colour: hexRgb(colour), intensity, radius, cutoff: 3.4, kind: 'prop', mark: name, glass: glass ? [glass.material] : [] });
    const pane = new THREE.MeshBasicMaterial({ color: ROW[name] ?? 0xffffff, fog: false }); const row = heap(pane);
    HALLS[name]({
      row, h, W, H, z0: -size / 2, z1: size / 2, at, light, rib: (z) => ribs.push(z),
      free: (z) => lamps.every((u) => Math.abs(u - z - at) > 0.42) && deck.posts.every((q) => Math.abs(q.z - z - at) > 1.0),
      glass: (m) => g.add(m),
    });
    const line = row.mesh(); line.userData.noBake = true;
    if (line.geometry.attributes.position.count) { g.add(line); lights.find((l) => l.z > at - size / 2 && l.z < at + size / 2)?.glass.push(pane); }
    if (i === n - 1) {
      const lit = (w, t, x, y, off, colour) => { const m = glow(new THREE.PlaneGeometry(w, t), colour); m.position.set(x, y, size / 2 - off); g.add(m); };
      ENDS[name](h, W, H, size / 2, { lit, light, glass: (m) => g.add(m) });
    }
    const made = meshes(Object.values(h)); if (made.length) g.add(...made);
  }
  if (ribs.length) lights.push(...standRouteLights(hallRoute(ribs, W), flat, parent).map((l) => ({ ...l, intensity: l.intensity * HALL_ROUTE })));
  return lights;
}


export function dressShaft(deck, kit, flat, parent) {
  const bay = deck.bays.find((b) => b.kind === 'arrival'); const half = (bay.z1 - bay.z0) / 2; const at = bay.z0 + half;
  const g = new THREE.Group(); g.position.set(0, 0, at); parent.add(g);
  const h = { flat: heap(flat) }; for (const m of ['wood', 'straw', 'steel', 'hide']) h[m] = heap(kit.mat[m]);
  HALLS[kit.arch.name]({ h, W: deck.width / 2, H: deck.height, z0: -half, z1: half, at, free: () => true, glass: () => {}, light: () => {}, rib: () => {}, row: heap(flat) });
  g.add(...meshes(Object.values(h)));
}
