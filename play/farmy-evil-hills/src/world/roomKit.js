











import * as THREE from 'three';
import { cylGeo, heap, readyGeometry } from './geo.js';

const HALF = Math.PI / 2;
export const DARK = 0x23282a; export const METAL = 0xa7ada9; export const PAPER = 0xd9cfb0; const ENAMEL = 0xc4c6b8;

const OFFICE = 0xb0c0c6; const OFFICE_FRONT = 0xc8d6da;

export const pick = (spec, n) => (Math.abs(Math.round((spec.x || 0) * 31) + Math.round((spec.z || 0) * 17)) % n);
export const group = (...heaps) => { const g = new THREE.Group(); for (const h of heaps) g.add(h.mesh()); return g; };

export const flies = (a, n, spec, rx, y, rz) => {
  for (let i = 0; i < n; i += 1) {
    const x = rx * Math.cos(i * 2.4); const z = rz * Math.sin(i * 2.4);
    a.live('fly', [x, y, z], pick(spec, 7) + i * 1.9, () => a.box(0.016, 0.011, 0.014, x, y, z, { hex: 0x0c0a08 }), 0.26);
  }
};

export const steaming = (g, y, r) => { g.userData.wisp = { y, r }; return g; };

export const roll = (len, rL, rR, ry, rz, segs = 8, tile = 0.5) => {
  const q = cylGeo(rL, rR, len, segs, tile); q.rotateY(Math.PI / segs); q.rotateZ(HALF); q.scale(1, ry, rz); return q;
};

const lying = (len, rL, rR, ry) => {
  const q = roll(len, rL, rR, ry, 1.05, 10, 0.6); const p = q.attributes.position; const low = Math.cos(Math.PI / 10) * ry;
  for (let i = 0; i < p.count; i += 1) p.setY(i, p.getY(i) + low * (rL + (rR - rL) * (p.getX(i) / len + 0.5)));
  return q;
};

export const stand = (rTop, rBot, h, sz, segs = 9, tile = 0.5) => { const q = cylGeo(rTop, rBot, h, segs, tile); q.scale(1, 1, sz); return q; };

export const ROOM_KIT = {
  
  medCabinet(k, spec, flat) {
    const a = heap(flat); const w = 0.6; const d = 0.4; const h = 1.6;
    for (const s of [-1, 1]) {
      a.box(0.03, h - 0.1, d, s * (w / 2 - 0.015), 0.1 + (h - 0.1) / 2, 0, { hex: ENAMEL });
      for (const f of [-1, 1]) a.box(0.04, 0.1, 0.04, s * (w / 2 - 0.03), 0.05, f * (d / 2 - 0.03), { hex: 0x6d726e });
    }
    a.box(w, 0.04, d, 0, h - 0.02, 0, { hex: ENAMEL }); a.box(w - 0.04, 0.03, d - 0.02, 0, 0.115, 0, { hex: ENAMEL });
    a.box(w - 0.04, h - 0.14, 0.02, 0, 0.86, -d / 2 + 0.01, { hex: 0x7f8a82 });
    for (const y of [0.74, 1.14]) a.box(w - 0.06, 0.025, d - 0.05, 0, y, 0, { hex: 0x9aa098 });
    
    for (const s of [-1, 1]) {
      a.box(w / 2 - 0.035, 0.57, 0.02, s * (w / 4 - 0.005), 0.43, d / 2 - 0.01, { hex: 0xcfd1c3 });
      a.box(0.016, 0.12, 0.025, s * 0.035, 0.6, d / 2 + 0.01, { hex: 0x5a5f5c });
    }
    a.box(0.17, 0.055, 0.008, 0, 0.41, d / 2 + 0.003, { hex: 0xb83a2c }); a.box(0.055, 0.17, 0.008, 0, 0.41, d / 2 + 0.003, { hex: 0xb83a2c });
    
    const frame = (x0, ang) => {
      const c = Math.cos(ang); const s = Math.sin(ang); const L = w / 2 - 0.035; const dir = -Math.sign(x0);
      const bar = (u, y, bw, bh) => a.box(bw, bh, 0.02, x0 + dir * u * c, y, d / 2 - 0.01 + u * s, { ry: -dir * ang, hex: 0xcfd1c3 });
      bar(0.015, 1.155, 0.03, 0.78); bar(L - 0.015, 1.155, 0.03, 0.78); bar(L / 2, 1.53, L, 0.03); bar(L / 2, 0.78, L, 0.03);
    };
    frame(-(w / 2 - 0.03), 0);
    if (pick(spec, 2)) a.live('door', [w / 2 - 0.03, 1.15, d / 2 - 0.01], pick(spec, 6), () => frame(w / 2 - 0.03, 0.9), 0.16); else frame(w / 2 - 0.03, 0);
    
    const glass = [0x7a4a22, 0x3f6f58, 0x7a4a22, 0xcfc8ae, 0x466a86, 0x7a4a22];
    for (let i = 0; i < 9; i += 1) {
      if ((i + pick(spec, 5)) % 5 === 0) continue;                   
      const y = i < 5 ? 0.755 : 1.155; const x = i < 5 ? -0.21 + i * 0.1 : -0.2 + (i - 5) * 0.12; const bh = 0.13 + ((i * 7) % 4) * 0.025;
      const z = ((i * 5) % 3) * 0.04 - 0.02;
      a.put(cylGeo(0.032, 0.034, bh, 6, 0.3), x, y + bh / 2, z, { hex: glass[i % 6] }); a.put(cylGeo(0.014, 0.016, 0.04, 5, 0.3), x, y + bh + 0.02, z, { hex: 0x2c2a26 });
      a.box(0.045, bh * 0.45, 0.004, x, y + bh * 0.45, z + 0.034, { hex: PAPER });
    }
    return group(a);
  },

  
  sink(k, spec, flat) {
    const a = heap(flat); const steel = heap(k.mat.steel); const w = 0.6; const d = 0.5;
    for (const s of [-1, 1]) steel.box(0.045, 0.7, 0.045, s * 0.24, 0.35, 0.17);
    steel.box(0.5, 0.04, 0.04, 0, 0.22, 0.17);
    const bowl = (y, hh, bw, bd, hex) => {
      for (const s of [-1, 1]) { a.box(0.045, hh, bd, s * (bw / 2 - 0.022), y, 0, { hex }); a.box(bw - 0.09, hh, 0.045, 0, y, s * (bd / 2 - 0.022), { hex }); }
    };
    bowl(0.79, 0.2, w, d, ENAMEL); bowl(0.89, 0.03, w + 0.02, d + 0.01, 0xd6d8ca);
    a.box(w - 0.06, 0.03, d - 0.06, 0, 0.705, 0, { hex: 0x8f938a });
    a.put(cylGeo(0.035, 0.035, 0.012, 7, 0.3), 0, 0.726, 0.02, { hex: DARK });
    a.box(0.05, 0.012, 0.18, 0.015, 0.727, -0.1, { hex: 0x7a4b2c });   
    a.box(w, 0.42, 0.03, 0, 1.08, -d / 2 + 0.015, { hex: 0xb4b8ac });
    for (const s of [-1, 1]) {
      a.put(cylGeo(0.016, 0.02, 0.1, 6, 0.3), s * 0.13, 0.95, -0.2, { hex: METAL }); a.box(0.09, 0.02, 0.02, s * 0.13, 1.005, -0.2, { hex: s > 0 ? 0xa5392a : 0x3c5f86 });
      a.box(0.02, 0.02, 0.06, s * 0.13, 1.005, -0.2, { hex: METAL });
    }
    a.box(0.03, 0.14, 0.03, 0, 0.96, -0.19, { hex: METAL }); a.box(0.03, 0.03, 0.17, 0, 1.03, -0.12, { hex: METAL }); a.box(0.03, 0.05, 0.03, 0, 1.0, -0.05, { hex: METAL });
    a.put(cylGeo(0.03, 0.03, 0.24, 6, 0.3), 0, 0.59, 0.02, { hex: 0x6b706c }); a.put(roll(0.12, 0.05, 0.05, 1, 1, 6), 0, 0.46, 0.02, { hex: 0x6b706c });
    a.box(0.05, 0.05, 0.26, 0, 0.47, -0.11, { hex: 0x6b706c });
    return group(steel, a);
  },

  
  filingCabinet(k, spec, flat) {
    const w = 0.5; const h = spec.h || 1.5; const d = 0.6; const paint = heap(k.mat.steel); const a = heap(flat);
    paint.box(w, h - 0.05, d - 0.03, 0, 0.05 + (h - 0.05) / 2, -0.015, { tile: 0.7, hex: OFFICE }); a.box(w - 0.05, 0.05, d - 0.08, 0, 0.025, -0.02, { hex: DARK });
    a.box(w - 0.03, h - 0.09, 0.006, 0, 0.05 + (h - 0.05) / 2, d / 2 - 0.028, { hex: DARK });
    const each = (h - 0.1) / 4; const open = pick(spec, 4);
    for (let i = 0; i < 4; i += 1) {
      const y = 0.075 + each * (i + 0.5); const out = i === open ? 0.2 : 0; const z = d / 2 - 0.012 + out;
      paint.box(w - 0.05, each - 0.025, 0.024, 0, y, z, { tile: 0.7, hex: OFFICE_FRONT });
      a.box(0.15, 0.022, 0.03, 0, y + 0.02, z + 0.024, { hex: METAL }); a.box(0.12, 0.05, 0.004, 0, y + 0.085, z + 0.014, { hex: PAPER });
      if (!out) continue;
      for (const s of [-1, 1]) paint.box(0.015, each - 0.09, out, s * (w / 2 - 0.045), y - 0.02, d / 2 - 0.02 + out / 2, { tile: 0.7, hex: OFFICE });
      a.box(w - 0.1, 0.012, out, 0, y - 0.1, d / 2 - 0.02 + out / 2, { hex: DARK });
      for (let f = 0; f < 5; f += 1) a.box(w - 0.12 - (f % 2) * 0.05, 0.2, 0.012, (f % 2) * 0.015, y + 0.015 + ((f * 3) % 4) * 0.012, d / 2 + 0.01 + f * 0.034, { rx: 0.08, hex: f % 3 ? 0xb8a472 : PAPER });
    }
    return group(paint, a);
  },

  
  switchboard(k, spec, flat) {
    const w = 0.4; const h = spec.h || 1.8; const d = 0.24; const steel = heap(k.mat.steel); const a = heap(flat);
    steel.box(w, h, d - 0.03, 0, h / 2, -0.015, { tile: 0.6 }); const z = d / 2 - 0.03;
    a.box(w - 0.06, h * 0.62, 0.014, 0, h * 0.62, z + 0.005, { hex: 0x33393a });
    for (const s of [-1, 1]) {
      const dial = cylGeo(0.062, 0.062, 0.02, 9, 0.3); dial.rotateX(HALF); a.put(dial, s * 0.085, h * 0.86, z + 0.02, { hex: 0xd2cdb6 });
      a.live('needle', [s * 0.085, h * 0.86 - 0.01, z + 0.033], pick(spec, 6) + s, () => a.box(0.008, 0.055, 0.006, s * 0.085 + 0.01, h * 0.86 + 0.012, z + 0.033, { rz: s * 0.7 - 0.2, hex: 0x9c2f22 }), 0.5);
    }
    for (let r = 0; r < 2; r += 1) for (let i = 0; i < 5; i += 1) {
      const off = (i * 3 + r + pick(spec, 7)) % 4 === 0;
      a.box(0.044, 0.1, 0.02, -0.116 + i * 0.058, h * 0.7 - r * 0.15, z + 0.018, { hex: 0x15181a }); a.box(0.026, 0.04, 0.03, -0.116 + i * 0.058, h * 0.7 - r * 0.15 + (off ? -0.022 : 0.022), z + 0.03, { hex: off ? 0xb23a2a : 0xb9bdb6 });
    }
    a.box(0.16, 0.2, 0.03, 0, h * 0.43, z + 0.02, { hex: 0xd0a02c }); a.box(0.03, 0.2, 0.03, 0, h * 0.43 + 0.05, z + 0.055, { rx: 0.35, hex: 0x1c1f20 }); a.box(0.09, 0.035, 0.035, 0, h * 0.43 + 0.15, z + 0.09, { hex: 0xb23a2a });
    a.box(0.22, 0.12, 0.006, 0, h * 0.2, z + 0.004, { hex: 0xd8b13a }); a.box(0.03, 0.08, 0.004, 0.0, h * 0.2, z + 0.009, { rz: 0.5, hex: 0x1c1f20 });   
    for (const s of [-1, 1]) steel.box(0.05, 0.3, 0.05, s * 0.1, h + 0.12, -0.05, { tile: 0.4 });   
    return group(steel, a);
  },

  
  chickenCrate(k, spec, flat) {
    const w = 0.7; const h = spec.h || 0.6; const d = 0.5; const wood = heap(k.mat.wood); const a = heap(flat);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wood.box(0.05, h, 0.05, sx * (w / 2 - 0.025), h / 2, sz * (d / 2 - 0.035), { tile: 0.4 });
    const row = (h - 0.06) / 4;
    for (let i = 0; i < 4; i += 1) {
      const y = 0.05 + row * (i + 0.5); const gone = i === 2 && pick(spec, 3) === 0;
      for (const s of [-1, 1]) {
        if (gone && s > 0) wood.box(w * 0.55, row * 0.6, 0.02, -w * 0.2, y - 0.03, d / 2 - 0.004, { rz: -0.22, tile: 0.5 });   
        else wood.box(w, row * 0.6, 0.02, 0, y, s * (d / 2 - 0.004), { tile: 0.5 });
        wood.box(0.02, row * 0.6, d - 0.06, s * (w / 2 - 0.004), y, 0, { tile: 0.5 });
      }
    }
    for (let i = 0; i < 5; i += 1) wood.box(w - 0.02, 0.02, 0.07, 0, h - 0.01, -0.19 + i * 0.095, { tile: 0.5, hex: i === 2 ? 0xb8b0a4 : 0xffffff });
    a.box(w - 0.08, h - 0.12, d - 0.1, 0, h / 2 - 0.02, 0, { hex: 0x1b1712 }); wood.box(w - 0.04, 0.03, d - 0.05, 0, 0.03, 0, { tile: 0.5 });
    for (let i = 0; i < 9; i += 1) a.box(0.13, 0.008, 0.012, -0.28 + i * 0.07, 0.06 + ((i * 5) % 4) * 0.035, d / 2 + 0.012 + (i % 2) * 0.012, { rz: ((i * 7) % 5 - 2) * 0.35, hex: i % 4 ? 0xc79f4a : 0xe6e0cf });
    return group(wood, a);
  },

  
  offalBin(k, spec, flat) {
    const w = 0.7; const h = spec.h || 0.8; const d = 0.6; const steel = heap(k.mat.steel); const a = heap(flat); const meat = heap(k.mat.hide || k.mat.steel);
    for (const s of [-1, 1]) {
      steel.box(w - 0.04, h - 0.18, 0.03, 0, 0.12 + (h - 0.18) / 2, s * (d / 2 - 0.035), { tile: 0.7 }); steel.box(0.03, h - 0.18, d - 0.06, s * (w / 2 - 0.035), 0.12 + (h - 0.18) / 2, 0, { tile: 0.7 });
      steel.box(w, 0.045, 0.05, 0, h - 0.06, s * (d / 2 - 0.025), { hex: 0xe8e8e8 }); steel.box(0.05, 0.045, d - 0.08, s * (w / 2 - 0.025), h - 0.06, 0, { hex: 0xe8e8e8 });
      for (const f of [-1, 1]) { const q = cylGeo(0.07, 0.07, 0.04, 8, 0.3); q.rotateZ(HALF); a.put(q, s * (w / 2 - 0.1), 0.07, f * (d / 2 - 0.1), { hex: 0x1d1f20 }); }
      a.box(0.03, 0.03, 0.22, s * (w / 2 + 0.03), h - 0.18, 0, { hex: 0x8d928f }); for (const f of [-1, 1]) a.box(0.05, 0.03, 0.03, s * (w / 2 + 0.01), h - 0.18, f * 0.1, { hex: 0x8d928f });
    }
    steel.box(w - 0.06, 0.03, d - 0.06, 0, 0.14, 0);
    
    meat.put(stand(0.12, 0.3, 0.16, 0.82), 0, h - 0.06, 0, { hex: 0xd08a7a }); meat.put(stand(0.05, 0.14, 0.14, 0.9, 7), 0.14, h + 0.0, 0.06, { rz: -0.3, hex: 0xe0a698 }); meat.put(stand(0.06, 0.13, 0.12, 0.9, 7), -0.13, h - 0.01, -0.05, { rz: 0.35, hex: 0xb8685a });
for (let i = 0; i < 4; i += 1) {   
      const x = -0.2 + i * 0.085; const top = 0.19 - Math.abs(i - 1.4) * 0.03;
      a.box(0.024, top, 0.03, x, h + 0.02 + top / 2, -0.1, { rx: -0.12, hex: 0xd8cdb0 }); a.box(0.024, 0.09, 0.028, x, h + 0.035 + top, -0.075, { rx: 0.85, hex: 0xe2d8bd });
    }
    for (const [x, len] of [[0.05, 0.34], [0.12, 0.2], [-0.2, 0.26]]) a.box(0.035, len, 0.005, x, h - 0.09 - len / 2, d / 2 - 0.017, { hex: 0x5c1d17 });
    flies(a, 7, spec, 0.24, h + 0.06, 0.16);
    return group(steel, meat, a);
  },

  



  feedSack(k, spec, flat) {
    const h = spec.h || 0.7; const cloth = heap(k.mat.hessian); const a = heap(flat); const lean = (pick(spec, 5) - 2) * 0.02;
    
    const R = [[0, 0.245, 0.17], [0.09, 0.3, 0.215], [0.32, 0.29, 0.205], [0.55, 0.265, 0.175], [0.72, 0.235, 0.12], [0.8, 0.245, 0.105], [0.93, 0.25, 0.035], [1, 0.262, 0.012]];
    const N = 16; const sq = (v) => Math.sign(v) * Math.abs(v) ** 0.55;
    const at = ([t, w, d], i) => {
      const e = ((i % N) / N) * Math.PI * 2; const u = sq(Math.cos(e)); const ear = t > 0.9 ? 0.06 * Math.abs(u) ** 3 - 0.03 : 0;
      return [u * w + lean * t * 2 + (t ? Math.sin(e * 3 + t * 9) * 0.008 : 0), t * h + ear, sq(Math.sin(e)) * d + t * 0.03];
    };
    const p = []; const uv = []; const tri = (...q) => q.forEach(([r, i]) => { p.push(...at(R[r], i)); uv.push((i / N) * 3, R[r][0] * 1.4); });
    for (let r = 0; r < R.length - 1; r += 1) for (let i = 0; i < N; i += 1) tri([r, i], [r + 1, i], [r + 1, i + 1], [r, i], [r + 1, i + 1], [r, i + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); cloth.put(readyGeometry(g), 0, 0, 0);
    a.box(0.47, 0.014, 0.075, lean * 1.9, h * 0.925, 0.028, { hex: 0x4a3418 });   
    
    const z = (t) => 0.205 - (t - 0.32) * 0.13 + t * 0.03;
    a.box(0.36, 0.2, 0.006, lean * 0.8, h * 0.4, z(0.4), { rx: -0.15, hex: 0x7c3324 });
    a.box(0.26, 0.045, 0.005, lean * 0.8, h * 0.45, z(0.45) + 0.005, { rx: -0.15, hex: 0xd6c79a }); a.box(0.19, 0.028, 0.005, lean * 0.8, h * 0.35, z(0.35) + 0.005, { rx: -0.15, hex: 0xd6c79a });
    return group(cloth, a);
  },

  



  sandbag(k) {
    const cloth = heap(k.mat.hessian); const dirt = new THREE.Color();
    const bag = (x, y, z, len, hex) => {
      const e = len * 0.17; dirt.set(hex);
      const piece = (l, a, b, at) => {
        const q = roll(l, a, b, 0.67, 1.35, 6); const p = q.attributes.position; const c = q.attributes.aColor;
        for (let i = 0; i < p.count; i += 1) { const lit = 0.16 + 0.84 * Math.min(1, Math.max(0, p.getY(i) / 0.05 + 0.45)); c.setXYZ(i, dirt.r * lit, dirt.g * lit, dirt.b * lit); }
        cloth.put(q, at, y, z);
      };
      piece(len - 2 * e, 0.1, 0.1, x); piece(e, 0.06, 0.1, x - (len - e) / 2); piece(e, 0.1, 0.06, x + (len - e) / 2);
    };
    for (const z of [-0.125, 0.125]) {
      bag(-0.18, 0.062, z, 0.36, 0x9c968c); bag(0.18, 0.062, z, 0.36, 0x857f77);
      bag(0, 0.178, z, 0.36, 0xa8a196); bag(-0.27, 0.178, z, 0.18, 0x7d7770); bag(0.27, 0.178, z, 0.18, 0x938d84);
      bag(-0.17, 0.294, z * 0.9, 0.35, 0x8b857c); bag(0.18, 0.294, z * 0.9, 0.35, 0xa39c92);
    }
    bag(-0.16, 0.41, 0, 0.34, 0xa8a196); bag(0.18, 0.41, 0.02, 0.33, 0x968f86);
    return group(cloth);
  },

  
  bodyBag(k, spec, flat) {
    const bag = heap(k.mat.vinyl); const a = heap(flat);
    
    for (const [x0, x1, r0, r1] of [[-0.9, -0.82, 0.05, 0.13], [-0.82, -0.62, 0.13, 0.14], [-0.62, -0.5, 0.14, 0.27], [-0.5, -0.12, 0.27, 0.25], [-0.12, 0.2, 0.25, 0.24], [0.2, 0.66, 0.24, 0.16], [0.66, 0.78, 0.16, 0.19], [0.78, 0.9, 0.19, 0.08]]) {
      const ry = 0.55; bag.put(lying(x1 - x0, r0, r1, ry), (x0 + x1) / 2, 0, 0);
    }

    const topAt = (rad) => rad * 0.55 * (1 + Math.cos(Math.PI / 10)) + 0.002;
    for (const [x0, x1, r0, r1] of [[-0.8, -0.62, 0.131, 0.14], [-0.62, -0.5, 0.14, 0.27], [-0.5, -0.12, 0.27, 0.25], [-0.12, 0.2, 0.25, 0.24], [0.2, 0.42, 0.24, 0.202]]) {
      const dy = topAt(r1) - topAt(r0); a.box(Math.hypot(x1 - x0, dy) + 0.01, 0.012, 0.022, (x0 + x1) / 2, (topAt(r0) + topAt(r1)) / 2, 0, { rz: Math.atan2(dy, x1 - x0), hex: 0x8d928f });
    }
    a.box(0.05, 0.016, 0.03, 0.43, topAt(0.2) + 0.004, 0.01, { hex: 0xc9a040 });
    a.box(0.16, 0.006, 0.09, -0.3, 0.268, 0.09, { rx: 0.35, hex: PAPER });                          
    for (const x of [-0.45, 0.35]) a.box(0.05, 0.02, 0.62, x, 0.02, 0, { hex: 0x2f3334 });
    flies(a, 5, spec, 0.4, 0.29, 0.05);
    return group(bag, a);
  },

  



  scaldTank(k, spec, flat) {
    const w = 1.0; const h = spec.h || 1.3; const d = 1.0; const steel = heap(k.mat.steel); const a = heap(flat); const foot = 0.22;
    for (const s of [-1, 1]) {
      steel.box(w, h - foot, 0.05, 0, foot + (h - foot) / 2, s * (d / 2 - 0.025), { tile: 0.8 }); steel.box(0.05, h - foot, d - 0.1, s * (w / 2 - 0.025), foot + (h - foot) / 2, 0, { tile: 0.8 });
      steel.box(w + 0.06, 0.06, 0.09, 0, h - 0.03, s * (d / 2 - 0.02), { hex: 0xe8e8e8 }); steel.box(0.09, 0.06, d - 0.06, s * (w / 2 - 0.02), h - 0.03, 0, { hex: 0xe8e8e8 });
      for (const f of [-1, 1]) steel.box(0.09, foot, 0.09, s * (w / 2 - 0.08), foot / 2, f * (d / 2 - 0.08));
      steel.box(w + 0.02, 0.05, 0.02, 0, foot + 0.32, s * (d / 2 + 0.005), { hex: 0xd0d0d0 });
    }
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.008); const z = -(d / 2 + 0.008);
      for (const f of [-1, 1]) a.box(0.03, h - foot - 0.06, 0.09, s * (w / 2 + 0.004), foot + (h - foot) / 2 - 0.03, f * (d / 2 - 0.045), { hex: 0x4c5452 });   
      for (const y of [foot + 0.05, foot + 0.5]) a.box(0.03, 0.07, d - 0.18, x - s * 0.004, y, 0, { hex: 0x4c5452 });
      for (let i = 0; i < 5; i += 1) a.box(0.016, 0.03, 0.03, x + s * 0.014, foot + 0.5, -0.32 + i * 0.16, { hex: 0x8d9591 });
      for (const [q, len] of [[-0.24, 0.42], [-0.13, 0.2], [0.09, 0.5], [0.2, 0.3]]) a.box(0.004, len, 0.05 + len * 0.06, x - s * 0.004, h - 0.07 - len / 2, q * s, { hex: 0x2c2620 });   
      a.box(0.09, h - foot - 0.06, 0.03, s * (w / 2 - 0.045), foot + (h - foot) / 2 - 0.03, z + 0.004, { hex: 0x4c5452 });
      a.box(0.05, 0.36, 0.004, s * 0.2, h - 0.25, z + 0.004, { hex: 0x2c2620 });
    }
    a.box(w - 0.18, 0.07, 0.03, 0, foot + 0.5, -(d / 2 + 0.004), { hex: 0x4c5452 });
    steel.box(w - 0.06, 0.04, d - 0.06, 0, foot + 0.02, 0); a.box(w - 0.1, 0.02, d - 0.1, 0, h - 0.16, 0, { hex: 0x6a6f5c });
    for (let i = 0; i < 6; i += 1) a.put(stand(0.05 + (i % 3) * 0.03, 0.05 + (i % 3) * 0.03, 0.012, 0.8, 7), -0.3 + ((i * 3) % 6) * 0.12, h - 0.147, -0.3 + i * 0.11, { hex: i % 2 ? 0x8d917a : 0x59412f });   
    for (let i = 0; i < 7; i += 1) for (const y of [foot + 0.08, h - 0.14]) a.box(0.028, 0.028, 0.014, -0.42 + i * 0.14, y, d / 2 + 0.005, { hex: 0x6f7573 });
    const face = cylGeo(0.075, 0.075, 0.03, 10, 0.3); face.rotateX(HALF); a.put(face, -0.26, h * 0.68, d / 2 + 0.015, { hex: 0xd2cdb6 }); a.live('needle', [-0.26, h * 0.68, d / 2 + 0.033], pick(spec, 6), () => a.box(0.008, 0.06, 0.006, -0.25, h * 0.68 + 0.012, d / 2 + 0.033, { rz: -0.8, hex: 0x9c2f22 }), 0.5);
    a.box(0.06, 0.06, 0.1, 0.27, h * 0.45, d / 2 + 0.04, { hex: 0x6f7573 }); for (const r of [0, 1, 2]) a.box(0.2, 0.022, 0.022, 0.27, h * 0.45, d / 2 + 0.09, { rz: r * (Math.PI / 3), hex: 0xa5392a });
    a.box(0.012, 0.3, 0.006, -0.26, h * 0.68 - 0.24, d / 2 + 0.003, { hex: 0x5c3a24 });
    return steaming(group(steel, a), h - 0.1, 0.3);
  },

  
  strawBale(k, spec) {
    const w = spec.len || 0.95; const h = spec.h || 0.5; const d = 0.5; const s = heap(k.mat.straw);
    
    const seg = w / 3;
    for (let i = 0; i < 3; i += 1) s.box(seg - 0.025, h - (i % 2) * 0.014, d - (i % 2) * 0.014, (i - 1) * seg, (h - (i % 2) * 0.014) / 2, 0, { tile: 0.6, hex: i === 1 ? 0xf0ead8 : 0xffffff });
    s.box(w - 0.05, h - 0.035, d - 0.035, 0, (h - 0.035) / 2, 0, { tile: 0.6, hex: 0x8a7a5c });
    for (const x of [-1, 1]) s.box(0.02, h - 0.008, d - 0.006, x * seg * 0.5, (h - 0.008) / 2, 0, { tile: 0.6, hex: 0x54401f });
    for (let i = 0; i < 12; i += 1) {
      const top = i % 3 === 0; const x = -w * 0.44 + ((i * 5) % 12) * (w * 0.08);
      s.box(0.15 + (i % 3) * 0.03, 0.012, 0.014, x, top ? h + 0.008 : 0.05 + ((i * 7) % 9) * 0.045, top ? ((i * 3) % 5 - 2) * 0.09 : d / 2 + 0.008, { rz: top ? 0.06 : ((i * 7) % 5 - 2) * 0.4, ry: top ? i : 0.1, hex: 0xffffff, tile: 0.4 });
    }
    return group(s);
  },

  
  vendingMachine(k, spec, flat) {
    const w = 0.8; const h = spec.h || 1.9; const d = 0.7; const steel = heap(k.mat.steel); const a = heap(flat); const z = d / 2;
    steel.box(w, h - 0.08, d - 0.08, 0, 0.08 + (h - 0.08) / 2, -0.04, { tile: 0.7 }); a.box(w - 0.06, 0.08, d - 0.14, 0, 0.04, -0.04, { hex: DARK });
    
    steel.box(w, 0.2, 0.08, 0, h - 0.1, z - 0.04, { tile: 0.7 }); steel.box(w, 0.5, 0.08, 0, 0.33, z - 0.04, { tile: 0.7 }); steel.box(0.05, h - 0.78, 0.08, -w / 2 + 0.025, 1.14, z - 0.04, { tile: 0.7 }); steel.box(0.2, h - 0.78, 0.08, w / 2 - 0.1, 1.14, z - 0.04, { tile: 0.7 });
    a.box(0.55, h - 0.78, 0.006, -0.075, 1.14, z - 0.077, { hex: 0x3a5350 });
    const goods = [0xb2452f, 0xc79a3a, 0x4d7a5a, 0x456c92, 0xb9b39c]; const gone = pick(spec, 4);
    for (let r = 0; r < 4; r += 1) {
      const y = 0.66 + r * 0.25; a.box(0.55, 0.018, 0.066, -0.075, y, z - 0.043, { hex: 0x8d928f });
      
      for (let i = 0; i < 4; i += 1) {
        const x = -0.265 + i * 0.127; a.box(0.04, 0.012, 0.004, x, y - 0.001, z - 0.008, { hex: 0xe0c050 });
        if ((i * 3 + r * 5 + gone + (i >> 1)) % 3 === 0) continue;
        a.put(cylGeo(0.036, 0.036, 0.12, 5, 0.3), x, y + 0.07, z - 0.037, { hex: goods[(r * 2 + (i > 1 ? 1 : 0)) % 5] });
        a.box(0.052, 0.012, 0.052, x, y + 0.136, z - 0.037, { hex: METAL }); a.box(0.04, 0.035, 0.004, x, y + 0.075, z - 0.003, { hex: PAPER });
      }
    }
    a.box(w - 0.12, 0.13, 0.008, 0, h - 0.1, z + 0.003, { hex: 0xb7402c }); for (let i = 0; i < 5; i += 1) a.box(0.07, 0.06, 0.005, -0.22 + i * 0.11, h - 0.1, z + 0.009, { hex: PAPER });
    a.box(0.13, 0.28, 0.012, w / 2 - 0.1, 1.2, z + 0.004, { hex: 0x2b3032 }); for (let i = 0; i < 6; i += 1) a.box(0.03, 0.03, 0.01, w / 2 - 0.125 + (i % 2) * 0.05, 1.28 - Math.floor(i / 2) * 0.05, z + 0.013, { hex: METAL }); a.box(0.05, 0.01, 0.01, w / 2 - 0.1, 1.09, z + 0.013, { hex: METAL });
    
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.003); a.box(0.006, h - 0.72, d - 0.2, x, 1.2, -0.04, { hex: 0x8e3324 });
      const sun = cylGeo(0.19, 0.19, 0.006, 8, 0.3); sun.rotateZ(HALF); a.put(sun, x + s * 0.003, 1.26, -0.04, { hex: 0xc79a3a });
      a.box(0.006, 0.36, 0.16, x + s * 0.007, 1.2, -0.04, { rx: s * 0.12, hex: 0x4a6f86 }); a.box(0.006, 0.12, 0.162, x + s * 0.01, 1.2, -0.04, { rx: s * 0.12, hex: PAPER });
      for (const f of [-1, 1]) steel.box(0.014, h - 0.1, 0.035, x, 0.05 + h / 2, -0.04 + f * (d / 2 - 0.06), { hex: 0xffffff });
      for (let i = 0; i < 2; i += 1) a.box(0.006, 0.035, 0.36, x, 0.28 + i * 0.09, -0.04, { hex: DARK });
    }
    a.box(0.46, 0.15, 0.012, -0.08, 0.32, z + 0.002, { hex: 0x101314 }); a.box(0.46, 0.07, 0.016, -0.08, 0.365, z + 0.012, { rx: -0.35, hex: 0x40474a });
    return group(steel, a);
  },

  
  desk(k, spec, flat) {
    const len = spec.len || 1.4; const h = spec.h || 0.75; const wood = heap(k.mat.wood); const steel = heap(k.mat.steel); const a = heap(flat);
    wood.box(len, 0.05, 0.7, 0, h - 0.025, 0, { tile: 0.6 }); steel.box(len - 0.8, 0.3, 0.02, 0, h - 0.2, -0.28, { hex: OFFICE });
    for (const s of [-1, 1]) {
      const x = s * (len / 2 - 0.22); steel.box(0.4, h - 0.05, 0.62, x, (h - 0.05) / 2, 0, { tile: 0.6, hex: OFFICE });
      for (let i = 0; i < 3; i += 1) { const y = 0.12 + i * 0.21; steel.box(0.36, 0.18, 0.02, x, y + 0.02, 0.318, { tile: 0.6, hex: OFFICE_FRONT }); a.box(0.12, 0.02, 0.025, x, y + 0.05, 0.337, { hex: METAL }); }
    }
    const m = pick(spec, 2) ? 1 : -1;
    a.put(cylGeo(0.075, 0.085, 0.025, 8, 0.3), m * 0.5, h + 0.012, -0.18, { hex: 0x2f3a34 }); a.box(0.018, 0.3, 0.018, m * 0.5, h + 0.16, -0.18, { rx: 0.15, hex: METAL }); a.box(0.018, 0.018, 0.16, m * 0.5, h + 0.31, -0.09, { hex: METAL }); a.put(cylGeo(0.035, 0.09, 0.09, 8, 0.3), m * 0.5, h + 0.28, 0.0, { hex: 0x3f6b4c });
    for (let i = 0; i < 5; i += 1) a.box(0.21, 0.006, 0.28, -m * 0.12 + (i % 3) * 0.05, h + 0.004 + i * 0.005, 0.03 + (i % 2) * 0.04, { ry: (i * 1.7) % 1.1 - 0.5, hex: i % 2 ? PAPER : 0xc4b98f });
    a.box(0.24, 0.05, 0.3, -m * 0.5, h + 0.025, -0.1, { ry: 0.12, hex: 0xa4573a }); a.box(0.22, 0.04, 0.29, -m * 0.5, h + 0.07, -0.1, { ry: -0.1, hex: 0x4f6f86 });
    a.put(cylGeo(0.04, 0.036, 0.09, 7, 0.3), m * 0.26, h + 0.045, 0.14, { hex: 0xc9c3ae });
    return group(wood, steel, a);
  },

  
  urn(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat);
    steel.put(cylGeo(0.2, 0.22, 0.44, 10, 0.5), 0, 0.28, 0); steel.put(cylGeo(0.06, 0.21, 0.08, 10, 0.5), 0, 0.54, 0); steel.put(cylGeo(0.232, 0.232, 0.03, 10, 0.3), 0, 0.075, 0, { hex: 0xd0d0d0 });
    for (let i = 0; i < 3; i += 1) a.box(0.04, 0.07, 0.04, Math.cos(i * 2.1 + 0.5) * 0.17, 0.035, Math.sin(i * 2.1 + 0.5) * 0.17, { hex: 0x2b2e2f });
    a.box(0.05, 0.04, 0.05, 0, 0.6, 0, { hex: 0x2b2422 }); a.box(0.03, 0.03, 0.12, 0, 0.17, 0.25, { hex: 0xb08a3c }); a.box(0.03, 0.06, 0.03, 0, 0.145, 0.3, { hex: 0xb08a3c }); a.box(0.08, 0.018, 0.018, 0, 0.2, 0.29, { hex: 0x2b2422 });
    a.box(0.022, 0.24, 0.016, 0.07, 0.32, 0.2, { hex: 0x6f4a22 }); for (const s of [-1, 1]) a.box(0.05, 0.1, 0.03, s * 0.225, 0.4, 0, { hex: 0x2b2422 });
    return steaming(group(steel, a), 0.6, 0.02);
  },
};
