





import * as THREE from 'three';
import { boxGeo, cylGeo, heap } from './geo.js';
import { rod } from './plainKit.js';

const HALF = Math.PI / 2; const C = new THREE.Color();

const THROUGH = 1.7;
export const tint = (hex) => { C.set(hex).multiplyScalar(THROUGH); C.r = Math.min(1, C.r); C.g = Math.min(1, C.g); C.b = Math.min(1, C.b); return C.getHex(); };


export function iron(kit, [w, h, d], hex, sheet = 'steel') {
  const a = heap(kit.mat[sheet]); a.put(boxGeo(w, h, d, 0.4), 0, 0, 0, { hex: tint(hex) }); return a.mesh();
}

export const PEN_WINDOW = Object.freeze({ wide: 2.6, deep: 0.65, high: 2.1, sill: 0.42 });





export function penWindow(kit, flat) {
  const { wide: W, deep: D, high: H, sill: S } = PEN_WINDOW; const X = W / 2;
  const steel = heap(kit.mat.steel); const wood = heap(kit.mat.wood); const a = heap(flat); const g = new THREE.Group();
  for (const s of [-1, 1]) {
    steel.box(0.07, H, 0.07, s * X, H / 2, D, { tile: 0.4, hex: 0xffffff }); steel.box(0.07, H, 0.05, s * X, H / 2, 0.025, { tile: 0.4, hex: 0xd6dcdc });
    steel.box(0.05, 0.06, D, s * X, H - 0.03, D / 2, { tile: 0.4, hex: 0xe4eaea });
    for (const z of [0.23, 0.44]) rod(steel, 0.017, [s * X, S, z], [s * X, H - 0.05, z], 0xf0f6f6, 6);
    for (const [i, y] of [0.11, 0.31].entries()) wood.box(0.035, 0.19, D - 0.03, s * X, y, D / 2, { tile: 0.5, hex: i ? 0xd9cdbd : 0xf0e6d8 });
    a.box(0.09, 0.02, 0.12, s * X, 0.01, D, { hex: 0x3a3e3c });
  }
  for (let i = 1; i < 8; i += 1) rod(steel, 0.017, [-X + (W * i) / 8, S, D], [-X + (W * i) / 8, H - 0.05, D], i % 3 ? 0xf0f6f6 : 0xd0d6d6, 6);
  steel.box(W, 0.05, 0.04, 0, S + 0.02, D, { tile: 0.4, hex: 0xffffff }); steel.box(W, 0.045, 0.035, 0, 1.32, D, { tile: 0.4, hex: 0xe4eaea });
  steel.box(W + 0.08, 0.06, 0.07, 0, H - 0.03, D, { tile: 0.4, hex: 0xffffff });
  for (const [i, y] of [0.11, 0.31].entries()) wood.box(W - 0.06, 0.19, 0.035, 0, y, D, { rz: i ? 0.006 : -0.004, tile: 0.5, hex: i ? 0xffffff : 0xcabba6 });
  
  a.box(0.62, 0.2, 0.012, 0.42, H - 0.17, D + 0.03, { hex: 0xd8a52a }); a.box(0.54, 0.035, 0.006, 0.42, H - 0.125, D + 0.038, { hex: 0x1c1a18 }); a.box(0.38, 0.03, 0.006, 0.36, H - 0.2, D + 0.038, { hex: 0x1c1a18 });
  for (let i = 0; i < 6; i += 1) a.box(0.09 + (i % 3) * 0.05, 0.03, 0.045, (i - 2.5) * 0.4, [1.32, S + 0.05][i % 2], D, { hex: i % 2 ? 0x6e5838 : 0x5c482c });
  for (let i = 0; i < 16; i += 1) a.box(0.18, 0.008, 0.012, ((i * 0.37) % 1 - 0.5) * (W - 0.1), 0.012 + (i % 3) * 0.006, D + (((i * 5) % 7) - 2.4) * 0.05, { ry: i * 1.1, hex: i % 3 ? 0xc9a14e : 0x9a7a38 });
  for (let i = 0; i < 3; i += 1) { const x = (i - 1) * 0.65 + 0.16; a.live('hang', [x, 1.3, D + 0.03], i * 2, () => { a.box(0.012, 0.13, 0.004, x, 1.24, D + 0.03, { rz: 0.15, hex: 0xd8c4b0 }); }, 0.7); }
  g.add(steel.mesh(), wood.mesh(), a.mesh());
  
  const back = new THREE.PlaneGeometry(W - 0.06, H - 0.06, 14, 8).toNonIndexed(); const p = back.attributes.position; const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i) / X; const y = (p.getY(i) + H / 2) / H; const seam = Math.floor(i / 6) % 14 % 3 ? 1 : 0.72;
    const k = seam * Math.max(0, 1 - x * x) * Math.max(0.05, 1 - ((y - 0.3) / 0.62) ** 2);
    col[i * 3] = 0.004 + 0.3 * k; col[i * 3 + 1] = 0.005 + 0.15 * k; col[i * 3 + 2] = 0.006 + 0.05 * k;
  }
  back.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const glow = new THREE.Mesh(back, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  glow.position.set(0, H / 2, 0.03); glow.userData.noBake = true; g.add(glow);
  return g;
}


export function ventFrame(kit, flat) {
  const s = heap(kit.mat.steel); const a = heap(flat);
  s.box(0.74, 0.055, 0.055, 0, 0.47, 0.045, { tile: 0.4, hex: 0xffffff }); s.box(0.74, 0.05, 0.08, 0, 0.03, 0.05, { tile: 0.4, hex: 0xd6dcdc });
  for (const x of [-1, 1]) {
    s.box(0.055, 0.44, 0.05, x * 0.342, 0.25, 0.042, { tile: 0.4, hex: 0xe8eeee });
    for (const y of [0.07, 0.43]) { const q = cylGeo(0.013, 0.013, 0.012, 6, 0.3); q.rotateX(HALF); a.put(q, x * 0.342, y, 0.071, { hex: 0x1c1a18 }); }
    a.box(0.02, 0.1, 0.004, x * 0.342 + 0.006, 0.375, 0.0685, { hex: 0x6a3a1c });
  }
  for (let i = 0; i < 4; i += 1) a.box(0.03 + (i % 2) * 0.03, 0.02, 0.012, (i - 1.4) * 0.17, 0.05, 0.088, { hex: i % 2 ? 0x5c1c14 : 0x4a3a22 });
  const g = new THREE.Group(); g.add(s.mesh(), a.mesh()); return g;
}


export function ventLouvres(kit) {
  const s = heap(kit.mat.steel); const g = new THREE.Group();
  for (let i = 0; i < 5; i += 1) {
    const y = 0.095 + i * 0.077; const rz = i === 3 ? 0.05 : 0; const hex = [0xffffff, 0xd9dfdf, 0xf0f4f4, 0xcfd5d5, 0xe8eeee][i];
    s.box(0.62, 0.052, 0.008, 0, y, 0.05, { rx: 0.62, rz, tile: 0.35, hex }); s.box(0.62, 0.01, 0.022, 0, y - 0.022, 0.071, { rz, tile: 0.35, hex: 0xffffff });
  }
  for (const x of [-0.17, 0.17]) s.box(0.024, 0.38, 0.006, x, 0.25, 0.03, { tile: 0.35, hex: 0xb8bebe });
  g.add(s.mesh()); return g;
}
