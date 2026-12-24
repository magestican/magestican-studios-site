









import * as THREE from 'three';
import { boxGeo, cylGeo, quadGeo } from './kit.js';
import { bindSheet } from '../render/textures.js';

const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1); const P = new THREE.Vector3(); const C = new THREE.Color();


function heap(material) {
  const parts = [];
  const put = (geo, x, y, z, { rx = 0, ry = 0, rz = 0, hex = null } = {}) => {
    geo.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));
    if (hex !== null) { const a = geo.attributes.aColor; C.set(hex); for (let i = 0; i < a.count; i += 1) a.setXYZ(i, C.r, C.g, C.b); }
    parts.push(geo);
  };
  const mesh = () => {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['aColor', 3]]) {
      const all = new Float32Array(parts.reduce((n, q) => n + q.attributes[name].array.length, 0));
      let at = 0; for (const q of parts) { all.set(q.attributes[name].array, at); at += q.attributes[name].array.length; }
      g.setAttribute(name, new THREE.BufferAttribute(all, size));
    }
    for (const q of parts) q.dispose();
    return new THREE.Mesh(g, material);
  };
  return { put, mesh, box: (w, h, d, x, y, z, o = {}) => put(boxGeo(w, h, d, o.tile || 0.5), x, y, z, o) };
}

export const SHELF = Object.freeze({ w: 1.5, h: 2.05, d: 0.5, boards: [0.1, 0.62, 1.1, 1.7, 2.025], screen: { y: 1.43, z: 0.262 } });

const SPINES = [0x5f8068, 0xa4573a, 0xc09a48, 0x7d8488, 0x8f7f5a, 0x4f6f86];
const PAPER = 0xe6dcbc;


let page = null;
function screenPage() {
  if (page) return page;
  const W = 64; const H = 42; const data = new Uint8Array(W * H * 4);
  const words = [38, 0, 50, 44, 52, 30, 0, 48, 52, 41, 16];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const row = Math.floor((y - 4) / 3); const n = words[row] || 0;
    const ink = y >= 4 && (y - 4) % 3 < 2 && x >= 5 && x < 5 + n && (x * 7 + row * 5) % 11 > 1;
    const v = ink ? 255 : (y % 2 ? 44 : 34); const i = (y * W + x) * 4;
    data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
  }
  page = bindSheet({ width: W, height: H, data }, { repeat: false, flipY: true });
  return page;
}


export function recordsShelf(k, flat) {
  const { w, h, d, boards } = SHELF; const g = new THREE.Group();
  const steel = heap(k.mat.steel); const back = heap(k.mat.lockerPaint || k.mat.steel); const ink = heap(flat);
  for (const s of [-1, 1]) steel.box(0.05, h, d, s * (w / 2 - 0.025), h / 2, 0);
  for (const y of boards) steel.box(w - 0.1, 0.04, d - 0.02, 0, y, 0);
  back.box(w - 0.1, h - 0.1, 0.03, 0, h / 2, -d / 2 + 0.02, { tile: 0.7 });

  
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const binders = (board, x0, x1, tall) => {
    const y0 = boards[board] + 0.02; let x = x0;
    while (x < x1 - 0.05) {
      const bw = 0.05 + rnd() * 0.035; const bh = tall * (0.84 + rnd() * 0.16);
      if (x + bw > x1) break;
      if (rnd() < 0.12) { x += 0.05; continue; }        
      const z = d / 2 - 0.19 - rnd() * 0.02;
      ink.box(bw - 0.006, bh, 0.28, x + bw / 2, y0 + bh / 2, z, { hex: SPINES[Math.floor(rnd() * SPINES.length)] });
      ink.box(bw * 0.62, bh * 0.3, 0.004, x + bw / 2, y0 + bh * 0.64, z + 0.142, { hex: PAPER });
      x += bw;
    }
  };
  const archive = (board, x, bw, bh, hex) => {
    const y0 = boards[board] + 0.02;
    ink.box(bw, bh, 0.36, x, y0 + bh / 2, 0.03, { hex });
    ink.box(bw + 0.014, 0.07, 0.374, x, y0 + bh - 0.03, 0.03, { hex: 0x6b5a3a });    
    ink.box(bw * 0.5, 0.09, 0.004, x, y0 + bh * 0.42, 0.213, { hex: PAPER });
  };
  archive(0, -0.46, 0.38, 0.34, 0x9a8558); archive(0, 0.0, 0.4, 0.38, 0x8a754a); archive(0, 0.47, 0.36, 0.3, 0x9a8558);
  binders(1, -0.68, 0.18, 0.38);
  
  ink.box(0.055, 0.36, 0.28, 0.255, 0.8, 0.06, { rz: 0.22, hex: SPINES[1] });
  for (let i = 0; i < 4; i += 1) ink.box(0.27, 0.045, 0.3, 0.52 + (i % 2) * 0.015, 0.665 + i * 0.048, 0.05, { ry: (i - 1.5) * 0.06, hex: SPINES[(i * 2 + 1) % 6] });
  binders(2, -0.68, -0.42, 0.4); binders(2, 0.42, 0.68, 0.4);
  binders(3, -0.68, -0.1, 0.26); archive(3, 0.3, 0.42, 0.24, 0x8a754a);

  
  ink.box(0.74, 0.54, 0.34, 0, 1.4, 0.03, { hex: 0x77786a });
  for (const s of [-1, 1]) {
    ink.box(0.05, 0.54, 0.06, s * 0.345, 1.4, 0.23, { hex: 0x9a9a86 });
    ink.box(0.74, s > 0 ? 0.05 : 0.09, 0.06, 0, s > 0 ? 1.645 : 1.175, 0.23, { hex: 0x9a9a86 });
  }
  ink.box(0.05, 0.025, 0.01, 0.27, 1.175, 0.264, { hex: 0xc4452e });
  ink.box(0.56, 0.03, 0.17, 0, 1.135, 0.33, { rx: 0.12, hex: 0x55574c });
  for (let r = 0; r < 3; r += 1) ink.box(0.5, 0.012, 0.034, 0, 1.158 - r * 0.006, 0.285 + r * 0.045, { rx: 0.12, hex: 0xa9a893 });
  
  ink.box(0.2, 0.012, 0.2, 0.5, 1.127, 0.17, { hex: PAPER });
  ink.box(0.2, 0.17, 0.006, 0.5, 1.045, 0.268, { rx: -0.06, hex: PAPER });

  const scr = new THREE.Mesh(quadGeo(0.64, 0.42, 1, { stretch: true }), new THREE.MeshBasicMaterial({ color: 0x6ff0d8, map: screenPage() }));
  scr.position.set(0, SHELF.screen.y, SHELF.screen.z - 0.02);
  g.add(steel.mesh(), back.mesh(), ink.mesh(), scr);
  g.userData.screen = scr;
  return g;
}


export function firstAidCase(k, flat) {
  const g = new THREE.Group(); const a = heap(flat); const white = 0xe2ddcf; const red = 0xc23a2b; const dark = 0x4c4f4d;
  a.box(0.42, 0.19, 0.2, 0, -0.055, 0, { hex: white });
  a.box(0.4, 0.014, 0.19, 0, 0.047, 0, { hex: dark });
  a.box(0.42, 0.08, 0.2, 0, 0.094, 0, { hex: white });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(0.03, 0.27, 0.03, sx * 0.2, -0.015, sz * 0.09, { hex: 0x9aa09c });
  for (const s of [-1, 1]) {
    a.box(0.17, 0.056, 0.006, 0, -0.045, s * 0.102, { hex: red }); a.box(0.056, 0.17, 0.006, 0, -0.045, s * 0.102, { hex: red });
    a.box(0.045, 0.05, 0.012, s * 0.13, 0.047, 0.104, { hex: dark });
    a.box(0.022, 0.05, 0.03, s * 0.075, 0.155, 0, { hex: dark });
  }
  a.box(0.172, 0.022, 0.034, 0, 0.187, 0, { hex: dark });
  g.add(a.mesh());
  return g;
}


export function boltCrate(k, flat) {
  const g = new THREE.Group(); const wood = heap(k.mat.wood); const steel = heap(k.mat.steel); const a = heap(flat);
  for (const s of [-1, 1]) {
    for (const y of [-0.075, 0.035]) wood.box(0.4, 0.1, 0.022, 0, y, s * 0.13, { tile: 0.4 });
    for (const y of [-0.075, 0.035]) wood.box(0.022, 0.1, 0.24, s * 0.189, y, 0, { tile: 0.4 });
    steel.box(0.035, 0.24, 0.3, s * 0.13, -0.02, 0, { tile: 0.4 });
    a.box(0.15, 0.09, 0.006, 0, -0.02, s * 0.144, { hex: 0xe0a83a });
    a.box(0.1, 0.016, 0.004, 0, -0.02, s * 0.149, { hex: 0x2a2418 });
  }
  wood.box(0.38, 0.02, 0.25, 0, -0.12, 0, { tile: 0.4 });
  a.box(0.35, 0.02, 0.23, 0, 0.0, 0, { hex: 0x2a2418 });
  for (let i = 0; i < 12; i += 1) {
    const x = -0.14 + (i % 6) * 0.056; const z = i < 6 ? -0.05 : 0.055; const rz = ((i * 37) % 11 - 5) * 0.035; const rx = ((i * 53) % 9 - 4) * 0.03;
    a.put(cylGeo(0.017, 0.017, 0.2, 5, 0.3), x, 0.07, z, { rx, rz, hex: 0xd09a3c });
    a.put(cylGeo(0.002, 0.019, 0.05, 5, 0.3), x - Math.sin(rz) * 0.125, 0.193, z + Math.sin(rx) * 0.125, { rx, rz, hex: 0xc9cdc9 });
  }
  g.add(wood.mesh(), steel.mesh(), a.mesh());
  return g;
}


export function workBench(k, flat, { len = 1.5, d = 0.6, h = 0.92 } = {}) {
  const g = new THREE.Group(); const wood = heap(k.mat.wood); const steel = heap(k.mat.steel); const a = heap(flat);
  wood.box(len, 0.07, d, 0, h - 0.035, 0, { tile: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel.box(0.06, h - 0.07, 0.06, sx * (len / 2 - 0.06), (h - 0.07) / 2, sz * (d / 2 - 0.06));
  steel.box(len - 0.1, 0.03, d - 0.08, 0, 0.26, 0);
  steel.box(len - 0.12, 0.1, 0.03, 0, h - 0.12, d / 2 - 0.05);
  
  wood.box(0.42, 0.24, 0.36, -0.42, 0.395, 0, { tile: 0.4 }); a.box(0.34, 0.18, 0.3, 0.2, 0.365, 0, { ry: 0.12, hex: 0x5d6b60 });
  
  steel.box(0.16, 0.08, 0.18, 0.52, h + 0.04, 0.12); steel.box(0.18, 0.1, 0.05, 0.52, h + 0.13, 0.08); steel.box(0.18, 0.1, 0.05, 0.52, h + 0.13, 0.2);
  a.box(0.03, 0.03, 0.16, 0.52, h + 0.09, 0.3, { hex: 0x8c908c }); a.box(0.17, 0.018, 0.018, 0.52, h + 0.09, 0.375, { hex: 0x8c908c });
  
  a.box(0.4, 0.17, 0.2, -0.45, h + 0.085, -0.1, { hex: 0xa5392a }); a.box(0.41, 0.014, 0.21, -0.45, h + 0.12, -0.1, { hex: 0x4a1a14 });
  for (const s of [-1, 1]) a.box(0.018, 0.06, 0.02, -0.45 + s * 0.09, h + 0.2, -0.1, { hex: 0x3a3d3b });
  a.box(0.2, 0.018, 0.024, -0.45, h + 0.232, -0.1, { hex: 0x3a3d3b });
  
  a.box(0.3, 0.016, 0.034, 0.02, h + 0.008, 0.13, { ry: 0.35, hex: 0xaab0ac });
  for (const s of [-1, 1]) a.box(0.06, 0.02, 0.07, 0.02 + s * 0.15, h + 0.01, 0.13 - s * 0.053, { ry: 0.35, hex: 0xaab0ac });
  a.put(cylGeo(0.055, 0.06, 0.12, 7, 0.3), 0.18, h + 0.06, -0.12, { hex: 0x3f6b4c }); a.put(cylGeo(0.006, 0.014, 0.13, 5, 0.3), 0.2, h + 0.175, -0.12, { rz: -0.35, hex: 0xaab0ac });
  g.add(wood.mesh(), steel.mesh(), a.mesh());
  return g;
}
