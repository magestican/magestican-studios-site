






import { cylGeo, heap } from './geo.js';
import { DARK, METAL, PAPER, group, pick, roll, stand } from './roomKit.js';

const HALF = Math.PI / 2;
const RAW = 0x6e1f1a; const BONE = 0xd8cdb0; const RIM = 0xe6eaea; const PLASTIC = 0xcfd3c4;

export const wheel = (r, d, along = false, segs = 9) => { const q = cylGeo(r, r, d, segs, 0.3); if (along) q.rotateX(HALF); else q.rotateZ(HALF); return q; };

export const rod = (to, r, [x0, y0, z0], [x1, y1, z1], hex, segs = 5) => {
  const dx = x1 - x0; const dy = y1 - y0; const dz = z1 - z0; const L = Math.hypot(dx, dy, dz);
  const q = cylGeo(r, r, L, segs, 0.3); q.rotateX(Math.acos(dy / L)); q.rotateY(Math.atan2(dx, dz));
  to.put(q, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { hex });
};
const cup = (a, x, y, z, hex, fallen = 0) => {
  if (fallen) { const q = cylGeo(0.036, 0.03, 0.09, 7, 0.3); q.rotateZ(HALF); a.put(q, x, y + 0.036, z, { ry: fallen, hex }); return; }
  a.put(cylGeo(0.036, 0.03, 0.09, 7, 0.3), x, y + 0.045, z, { hex }); a.put(cylGeo(0.029, 0.029, 0.004, 7, 0.3), x, y + 0.091, z, { hex: 0x2a1a10 });
  a.box(0.03, 0.045, 0.012, x + 0.045, y + 0.045, z, { hex });
};

export const PLAIN_KIT = {
  
  steelTable(k, spec, flat) {
    const len = spec.len || 1.6; const h = spec.h || 0.9; const d = 0.7; const steel = heap(k.mat.steel); const meat = heap(k.mat.hide); const a = heap(flat);
    const side = pick(spec, 2) ? 1 : -1; const X = len / 2;
    steel.box(len, 0.045, d, 0, h - 0.03, 0, { tile: 0.8, hex: 0xf2f4f4 });
    for (const s of [-1, 1]) {
      steel.box(len, 0.03, 0.025, 0, h + 0.005, s * (d / 2 - 0.0125), { hex: RIM }); steel.box(0.025, 0.03, d - 0.05, s * (X - 0.0125), h + 0.005, 0, { hex: RIM });
      for (const f of [-1, 1]) { steel.put(cylGeo(0.027, 0.027, h - 0.09, 7, 0.4), s * (X - 0.08), 0.04 + (h - 0.09) / 2, f * 0.28); a.put(cylGeo(0.036, 0.042, 0.04, 7, 0.3), s * (X - 0.08), 0.02, f * 0.28, { hex: DARK }); }
      steel.box(0.03, 0.03, 0.53, s * (X - 0.08), h - 0.08, 0);
    }
    steel.box(len, 0.13, 0.02, 0, h + 0.06, -d / 2 + 0.01, { tile: 0.8 });
    steel.box(len - 0.12, 0.025, 0.56, 0, 0.27, 0, { tile: 0.8, hex: 0xc6cccc });
    
    a.box(0.52, 0.035, 0.36, side * 0.3, h + 0.015, 0.05, { hex: 0xd6cfb4 }); a.box(0.3, 0.003, 0.2, side * 0.33, h + 0.034, 0.08, { ry: 0.2, hex: 0x8a2c22 });
    meat.put(roll(0.32, 0.075, 0.12, 0.85, 1, 8), side * 0.26, h + 0.135, 0.03, { ry: 0.35, hex: 0xd49a8a });
    a.put(roll(0.02, 0.105, 0.105, 0.85, 1, 8), side * 0.26 + 0.155, h + 0.135, 0.03 - 0.056, { ry: 0.35, hex: RAW }); a.put(roll(0.03, 0.03, 0.03, 1, 1, 6), side * 0.26 + 0.162, h + 0.135, 0.03 - 0.059, { ry: 0.35, hex: BONE });
    a.box(0.012, 0.11, 0.2, side * 0.5, h + 0.075, 0.08, { rx: -0.35, hex: 0xc2c8c8 }); a.box(0.024, 0.03, 0.13, side * 0.5, h + 0.165, 0.215, { rx: -0.35, hex: 0x3a2417 });
    
    const tx = -side * 0.42; a.box(0.36, 0.014, 0.26, tx, h + 0.002, 0.02, { hex: 0x8f9897 });
    for (const s of [-1, 1]) { a.box(0.36, 0.035, 0.012, tx, h + 0.018, 0.02 + s * 0.13, { hex: 0xb4bcbb }); a.box(0.012, 0.035, 0.26, tx + s * 0.18, h + 0.018, 0.02, { hex: 0xb4bcbb }); }
    for (let i = 0; i < 4; i += 1) meat.put(stand(0.045, 0.058, 0.03, 1.5, 7), tx - 0.12 + i * 0.08, h + 0.026, 0.02 + ((i * 5) % 3 - 1) * 0.03, { ry: i, hex: i % 2 ? 0xb5574a : 0x9c4038 });
    for (let i = 0; i < 3; i += 1) { a.box(0.02, 0.15 + i * 0.02, 0.006, -side * (0.05 - i * 0.055), h + 0.09, -d / 2 + 0.024, { hex: 0xccd2d2 }); a.box(0.024, 0.09, 0.018, -side * (0.05 - i * 0.055), h + 0.2, -d / 2 + 0.026, { hex: 0x3a2417 }); }
    const bx = side * (X - 0.42); a.put(cylGeo(0.14, 0.11, 0.24, 10, 0.4, { open: true }), bx, 0.4, 0.05, { hex: 0x9aa3a2 }); a.put(cylGeo(0.145, 0.145, 0.018, 10, 0.4), bx, 0.512, 0.05, { hex: 0xb9c1c0 }); a.put(cylGeo(0.122, 0.122, 0.006, 10, 0.4), bx, 0.523, 0.05, { hex: 0x5c1d17 });
    a.box(0.3, 0.12, 0.22, -side * 0.35, 0.345, 0.02, { hex: 0xb89a62 }); a.box(0.12, 0.05, 0.004, -side * 0.35, 0.35, 0.132, { hex: PAPER });
    return group(steel, meat, a);
  },

  



  hoseReel(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat); const y = 0.62; const RED = 0xa8362a; const HOSE = [0xe2d3a2, 0xb9a672];
    steel.box(0.6, 0.94, 0.012, 0, 0.51, -0.174, { tile: 0.8, hex: 0xf2f4f4 });
    for (const s of [-1, 1]) { a.box(0.6, 0.035, 0.008, 0, 0.51 + s * 0.45, -0.164, { hex: RED }); a.box(0.035, 0.87, 0.008, s * 0.28, 0.51, -0.164, { hex: RED }); }
    steel.box(0.12, 0.62, 0.05, 0, 0.31, -0.143, { tile: 0.4 }); steel.box(0.36, 0.03, 0.34, 0, 0.015, -0.01, { tile: 0.4 }); steel.box(0.05, 0.4, 0.04, 0, 0.21, 0.155, { tile: 0.4 }); steel.box(0.05, 0.26, 0.04, 0, 0.51, 0.155, { tile: 0.4 });
    for (let i = 0; i < 4; i += 1) { const q = cylGeo(i === 2 ? 0.232 : 0.245, i === 2 ? 0.232 : 0.245, 0.048, 12, 0.4); q.rotateX(HALF); a.put(q, 0, y, -0.078 + i * 0.052, { hex: HOSE[i % 2] }); }
    for (const s of [-1, 1]) {
      const z = s * 0.115;
      for (let i = 0; i < 12; i += 1) { const t = (i / 12) * Math.PI * 2; a.box(0.152, 0.03, 0.022, Math.sin(t) * 0.284, y + Math.cos(t) * 0.284, z, { rz: -t, hex: RED }); }
      
      const cheek = cylGeo(0.15, 0.15, 0.012, 12, 0.4); cheek.rotateX(HALF); a.put(cheek, 0, y, z, { hex: 0x8a2a20 });
      for (let i = 0; i < 2; i += 1) a.box(0.036, 0.55, 0.016, 0, y, z, { rz: (i / 2) * Math.PI + 0.5, hex: RED });
      const hub = cylGeo(0.055, 0.055, 0.03, 9, 0.3); hub.rotateX(HALF); a.put(hub, 0, y, z + s * 0.012, { hex: METAL });
    }
    a.box(0.022, 0.16, 0.018, 0.05, y + 0.055, 0.185, { rz: -0.75, hex: METAL }); { const q = cylGeo(0.016, 0.016, 0.08, 6, 0.3); q.rotateX(HALF); a.put(q, 0.108, y + 0.112, 0.225, { hex: DARK }); }
    
    const path = [[-0.24, y, 0.03], [-0.255, 0.36, 0.07], [-0.23, 0.12, 0.12], [-0.16, 0.026, 0.19], [0.02, 0.026, 0.25], [0.15, 0.026, 0.22]];
    for (let i = 1; i < path.length; i += 1) rod(a, 0.024, path[i - 1], path[i], HOSE[0], 6);
    rod(a, 0.026, [0.14, 0.03, 0.223], [0.2, 0.034, 0.205], 0xc79a3a, 7); rod(a, 0.017, [0.19, 0.034, 0.208], [0.285, 0.036, 0.18], 0xd8ad4a, 7);
    a.put(cylGeo(0.03, 0.03, 0.2, 7, 0.3), 0, 0.77, -0.15, { hex: 0x6f7775 }); a.box(0.13, 0.025, 0.025, 0, 0.88, -0.135, { hex: RED });   
    return group(steel, a);
  },

  
  canteenTable(k, spec, flat) {
    const len = spec.len || 1.6; const h = spec.h || 0.75; const d = 0.8; const wood = heap(k.mat.wood); const steel = heap(k.mat.steel); const a = heap(flat); const n = pick(spec, 4);
    for (let i = 0; i < 4; i += 1) wood.box(len, 0.035, d / 4 - 0.01, 0, h - 0.0175, -d / 2 + (i + 0.5) * (d / 4), { tile: 0.6, hex: [0xffffff, 0xe6ddd0, 0xf6efe4, 0xdcd2c4][(i + n) % 4] });
    for (const s of [-1, 1]) {
      const x = s * (len / 2 - 0.22); steel.box(0.05, 0.04, d - 0.1, x, h - 0.055, 0); steel.box(0.06, 0.035, d - 0.08, x, 0.0175, 0);
      for (const f of [-1, 1]) steel.box(0.035, Math.hypot(h - 0.1, 0.22), 0.035, x, (h - 0.04) / 2, f * 0.19, { rx: -f * Math.atan2(0.22, h - 0.1) });
    }
    steel.box(len - 0.44, 0.035, 0.035, 0, h * 0.36, 0);
    const tray = (x, z, ry, hex) => {
      const c = Math.cos(ry); const s = Math.sin(ry); const at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
      a.box(0.4, 0.012, 0.28, x, h + 0.006, z, { ry, hex });
      for (const f of [-1, 1]) { let [px, pz] = at(0, f * 0.14); a.box(0.4, 0.022, 0.01, px, h + 0.014, pz, { ry, hex }); [px, pz] = at(f * 0.2, 0); a.box(0.01, 0.022, 0.28, px, h + 0.014, pz, { ry, hex }); }
      const [px, pz] = at(-0.06, 0); a.put(cylGeo(0.105, 0.075, 0.018, 10, 0.3), px, h + 0.02, pz, { hex: 0xd9d9cc }); a.put(cylGeo(0.06, 0.07, 0.022, 7, 0.3), px, h + 0.036, pz, { hex: 0x7b4a2a }); a.put(cylGeo(0.03, 0.036, 0.02, 6, 0.3), px + 0.05, h + 0.034, pz + 0.035, { hex: 0x6f8a3a });
      const [fx, fz] = at(0.1, 0.01); a.box(0.014, 0.006, 0.17, fx, h + 0.016, fz, { ry: ry + 0.1, hex: METAL });
      const [gx, gz] = at(0.15, -0.07); cup(a, gx, h + 0.012, gz, 0xb9b6a4);
    };
    tray(-0.42, 0.18, 0.12, 0x8a4a34); if (n % 2) tray(0.44, -0.18, 3.0, 0x4d6b62); else { a.box(0.24, 0.006, 0.17, 0.42, h + 0.003, -0.14, { ry: 0.4, hex: PAPER }); a.box(0.2, 0.005, 0.05, 0.43, h + 0.008, -0.17, { ry: 0.4, hex: 0x3a3d3c }); }
    cup(a, 0.1, h, 0.2, 0xc9c4ae, 0.6); a.put(cylGeo(0.1, 0.1, 0.003, 9, 0.3), 0.21, h + 0.002, 0.24, { hex: 0x3b2413 });   
    a.put(cylGeo(0.034, 0.04, 0.15, 7, 0.3), -0.02, h + 0.075, -0.08, { hex: 0xa83328 }); a.put(cylGeo(0.012, 0.03, 0.05, 6, 0.3), -0.02, h + 0.175, -0.08, { hex: 0xd9d2bc }); a.put(cylGeo(0.026, 0.03, 0.075, 7, 0.3), 0.07, h + 0.037, -0.1, { hex: 0xd6d6cc });
    return group(wood, steel, a);
  },

  
  ivStand(k, spec, flat) {
    const a = heap(flat); const H = spec.h || 1.7; const turn = pick(spec, 5) * 0.25; const STEEL = 0xb9c0be;
    for (let i = 0; i < 5; i += 1) {
      const t = (i / 5) * Math.PI * 2 + turn; const s = Math.sin(t); const c = Math.cos(t);
      rod(a, 0.014, [0, 0.12, 0], [s * 0.2, 0.065, c * 0.2], STEEL); a.put(wheel(0.03, 0.022, false, 7), s * 0.21, 0.03, c * 0.21, { ry: t, hex: DARK });
    }
    a.put(cylGeo(0.026, 0.032, 0.09, 7, 0.3), 0, 0.13, 0, { hex: 0x7c8482 }); a.put(cylGeo(0.018, 0.018, 0.85, 7, 0.3), 0, 0.575, 0, { hex: STEEL }); a.put(cylGeo(0.027, 0.027, 0.05, 7, 0.3), 0, 1.0, 0, { hex: 0x3c4443 }); a.put(cylGeo(0.012, 0.012, H - 1.02, 6, 0.3), 0, 1.0 + (H - 1.02) / 2, 0, { hex: 0xd3d9d7 });
    a.box(0.36, 0.018, 0.018, 0, H - 0.03, 0, { hex: 0xd3d9d7 }); for (const s of [-1, 1]) a.box(0.016, 0.045, 0.016, s * 0.172, H - 0.013, 0, { hex: 0xd3d9d7 });
    
    const x = 0.15; a.box(0.012, 0.045, 0.012, x, H - 0.055, 0, { hex: METAL }); a.box(0.075, 0.03, 0.02, x, H - 0.085, 0, { hex: PLASTIC }); a.box(0.15, 0.1, 0.032, x, H - 0.145, 0, { hex: 0xa9b7b0 });
    a.box(0.16, 0.15, 0.062, x, H - 0.265, 0, { hex: 0xeaf6f2 }); a.box(0.11, 0.035, 0.05, x, H - 0.355, 0, { hex: 0xdcebe6 });
    for (const f of [-1, 1]) { a.box(0.09, 0.075, 0.003, x, H - 0.25, f * 0.033, { hex: 0x3f76a0 }); a.box(0.07, 0.012, 0.003, x, H - 0.235, f * 0.0345, { hex: 0xf2f2ea }); a.box(0.05, 0.012, 0.003, x, H - 0.26, f * 0.0345, { hex: 0xf2f2ea }); }
    a.box(0.02, 0.05, 0.02, x + 0.03, H - 0.39, 0, { hex: PLASTIC }); a.box(0.02, 0.035, 0.02, x - 0.03, H - 0.385, 0, { hex: 0xb2452f });
    a.put(cylGeo(0.017, 0.013, 0.075, 7, 0.3), x + 0.03, H - 0.45, 0, { hex: 0xdcebe6 });
    const path = [[x + 0.03, H - 0.485, 0], [x + 0.045, 0.95, 0.03], [x + 0.02, 0.7, 0.07], [0.09, 0.53, 0.09], [0.03, 0.56, 0.07], [0.0, 0.72, 0.045], [-0.03, 0.88, 0.03]];
    for (let i = 1; i < path.length; i += 1) rod(a, 0.0075, path[i - 1], path[i], 0xdfe9e3, 5);
    a.box(0.035, 0.05, 0.03, x + 0.044, 1.0, 0.028, { hex: 0x4d8fb8 }); a.box(0.02, 0.05, 0.016, -0.034, 0.91, 0.03, { hex: 0xc8713a });
    return group(a);
  },

  
  chair(k, spec, flat) {
    const wood = heap(k.mat.wood); const a = heap(flat); const TUBE = [0x7d8886, 0x7d8886, 0x8f4a34][pick(spec, 3)]; const X = 0.195;
    for (const s of [-1, 1]) {
      rod(a, 0.015, [s * X, 0.012, 0.195], [s * (X - 0.015), 0.43, 0.165], TUBE, 6); rod(a, 0.015, [s * X, 0.012, -0.205], [s * (X - 0.015), 0.43, -0.15], TUBE, 6); rod(a, 0.015, [s * (X - 0.015), 0.42, -0.15], [s * (X - 0.02), 0.9, -0.205], TUBE, 6);
      rod(a, 0.013, [s * (X - 0.015), 0.425, 0.17], [s * (X - 0.015), 0.425, -0.155], TUBE); rod(a, 0.01, [s * (X - 0.004), 0.15, 0.185], [s * (X - 0.004), 0.15, -0.187], TUBE);
      for (const z of [0.195, -0.205]) a.put(cylGeo(0.02, 0.022, 0.03, 6, 0.3), s * X, 0.015, z, { hex: DARK });
      wood.box(0.12, 0.018, 0.38, s * 0.15, 0.452, 0.01, { rz: s * 0.09, tile: 0.4, hex: 0xe2c39a });
      wood.box(0.13, 0.17, 0.016, s * 0.123, 0.8, -0.178, { ry: -s * 0.2, rx: -0.115, tile: 0.4, hex: 0xe2c39a });
    }
    rod(a, 0.012, [-X, 0.15, 0], [X, 0.15, 0], TUBE); wood.box(0.2, 0.018, 0.4, 0, 0.446, 0.01, { tile: 0.4, hex: 0xe8cba3 }); wood.box(0.38, 0.03, 0.03, 0, 0.435, 0.19, { rx: 0.7, tile: 0.4, hex: 0xcfae84 });
    wood.box(0.14, 0.17, 0.016, 0, 0.8, -0.19, { rx: -0.115, tile: 0.4, hex: 0xe8cba3 });
    return group(wood, a);
  },

  
  overturnedTrolley(k, spec, flat) {
    const steel = heap(k.mat.steel); const a = heap(flat); const L = 1.16; const W = 0.46; const n = pick(spec, 3);
    for (const [x, hex] of [[-0.36, 0xd2d8d8], [0.0, 0xe6eaea], [0.36, 0xffffff]]) {
      steel.box(0.018, W, L, x, W / 2 + 0.01, 0, { tile: 0.7, hex });
      for (const s of [-1, 1]) { steel.box(0.05, W, 0.014, x + 0.025, W / 2 + 0.01, s * (L / 2), { hex }); steel.box(0.05, 0.014, L, x + 0.025, W / 2 + 0.01 + s * (W / 2 - 0.007), 0, { hex }); }
    }
    for (const y of [0.025, W - 0.005]) for (const z of [-1, 1]) {
      const q = cylGeo(0.017, 0.017, 0.84, 6, 0.3); q.rotateZ(HALF); a.put(q, 0, y, z * (L / 2 - 0.03), { hex: METAL });
      const up = y > 0.1; a.box(0.05, 0.05, 0.03, -0.435, up ? y : 0.06, z * (L / 2 - 0.05), { rz: 0.3, hex: 0x5b6462 });
      a.put(wheel(0.058, 0.026, up ? z > 0 : z < 0, 9), -0.465, up ? y : 0.06, z * (L / 2 - 0.05), { hex: 0x1d1f20 });
    }
    rod(a, 0.014, [0.45, 0.09, L / 2 - 0.03], [0.45, W - 0.06, L / 2 - 0.03], METAL, 6);
    
    a.put(cylGeo(0.17, 0.17, 0.004, 11, 0.4), 0.2, 0.004, 0.62, { hex: 0x4a1511 }); a.put(cylGeo(0.09, 0.09, 0.004, 9, 0.4), 0.05, 0.005, 0.7, { hex: 0x4a1511 });
    a.put(stand(0.1, 0.075, 0.045, 0.6, 9), -0.2, 0.025, 0.68, { ry: 0.5, hex: 0xc3cac9 });
    for (let i = 0; i < 4; i += 1) { const x = -0.32 + i * 0.2; const z = 0.635 + ((i * 7 + n) % 4) * 0.035; const hex = [0x7a4a22, 0x3f6f58, 0xcfc8ae, 0x7a4a22][i]; const q = cylGeo(0.03, 0.032, 0.12, 7, 0.3); q.rotateZ(HALF); a.put(q, x, 0.032, z, { ry: i * 1.1 + n, hex }); }
    a.box(0.17, 0.1, 0.12, 0.18, 0.06, 0.12, { ry: 0.5, rz: 0.1, hex: 0xd8dace }); a.box(0.06, 0.018, 0.004, 0.2, 0.066, 0.183, { ry: 0.5, hex: 0xb83a2c });
    a.put(roll(0.09, 0.045, 0.045, 1, 1, 8), -0.16, 0.05, -0.18, { ry: 0.9, hex: 0xe6e2d2 }); a.box(0.05, 0.004, 0.34, -0.14, 0.012, 0.02, { ry: 0.35, hex: 0xe6e2d2 });
    for (let i = 0; i < 3; i += 1) a.box(0.2, 0.004, 0.27, 0.12 + i * 0.09, 0.005 + i * 0.004, -0.34 + i * 0.07, { ry: i * 0.7 + n, hex: i % 2 ? 0xc9bf9e : PAPER });
    return group(steel, a);
  },

  
  carcassTrolley(k, spec, flat) {
    const h = spec.h || 1.4; const steel = heap(k.mat.steel); const meat = heap(k.mat.hide); const a = heap(flat); const D = 0.55;
    for (const s of [-1, 1]) {
      steel.box(0.05, 0.05, D, s * 0.36, 0.14, 0, { tile: 0.4 }); steel.box(0.76, 0.05, 0.045, 0, 0.14, s * (D / 2 - 0.03), { tile: 0.4 });
      steel.box(0.05, h - 0.17, 0.05, s * 0.36, 0.16 + (h - 0.17) / 2, 0, { tile: 0.4 });
      for (const f of [-1, 1]) {
        a.box(0.045, 0.05, 0.05, s * 0.35, 0.1, f * 0.21, { hex: 0x5b6462 }); a.put(wheel(0.055, 0.03), s * 0.35, 0.055, f * 0.21, { hex: 0x1d1f20 });
        rod(steel, 0.013, [s * 0.36, 0.165, f * 0.22], [s * 0.36, 0.52, f * 0.02], 0xffffff);
      }
    }
    steel.box(0.78, 0.055, 0.055, 0, h - 0.0275, 0, { tile: 0.4 }); rod(steel, 0.015, [-0.36, 0.95, -0.1], [0.36, 0.95, -0.1], 0xffffff, 6); for (const s of [-1, 1]) steel.box(0.03, 0.03, 0.1, s * 0.36, 0.95, -0.055);
    a.box(0.6, 0.012, 0.4, 0, 0.165, 0, { hex: 0x87908e }); for (const s of [-1, 1]) { a.box(0.6, 0.035, 0.012, 0, 0.18, s * 0.2, { hex: 0xaab2b0 }); a.box(0.012, 0.035, 0.4, s * 0.3, 0.18, 0, { hex: 0xaab2b0 }); }
    a.put(stand(0.19, 0.19, 0.004, 0.7, 10), 0.03, 0.174, 0.02, { hex: 0x5c1d17 });
    
    const m = (q, x, y, z, o = {}) => meat.put(q, x, y, z, { hex: 0xe8a898, ...o });
    for (const [x, y] of [[-0.07, h - 0.11], [0.12, h - 0.11]]) { a.box(0.014, 0.12, 0.014, x, y, 0, { hex: METAL }); a.box(0.014, 0.014, 0.05, x, y - 0.055, 0.02, { hex: METAL }); }
    m(stand(0.055, 0.12, 0.13, 0.9, 8), -0.05, h - 0.22, 0, { rz: -0.15 }); m(stand(0.12, 0.17, 0.2, 0.85, 9), -0.02, h - 0.37, 0); m(stand(0.17, 0.145, 0.2, 0.75, 9), 0.0, h - 0.56, 0); m(stand(0.145, 0.185, 0.2, 0.7, 9), 0.01, h - 0.75, -0.01); m(stand(0.185, 0.12, 0.16, 0.7, 9), 0.02, h - 0.92, -0.01);
    m(cylGeo(0.06, 0.04, 0.2, 7, 0.4), 0.13, h - 1.03, 0.03, { rz: 0.3 }); a.put(stand(0.085, 0.06, 0.07, 0.8, 8), 0.0, h - 1.03, -0.01, { hex: RAW }); a.box(0.03, 0.06, 0.03, 0.0, h - 1.075, 0, { hex: BONE });
    a.put(stand(0.05, 0.05, 0.05, 1, 7), -0.055, h - 0.155, 0, { hex: BONE });
    a.box(0.17, 0.44, 0.03, 0.015, h - 0.74, 0.118, { rx: -0.02, hex: 0x4a1511 }); for (const s of [-1, 1]) a.box(0.026, 0.46, 0.036, 0.015 + s * 0.093, h - 0.74, 0.118, { hex: 0xe0cdb4 });
    for (let i = 0; i < 6; i += 1) a.box(0.16, 0.018, 0.018, 0.015, h - 0.58 - i * 0.06, 0.136, { rz: 0.16, hex: BONE });
    a.box(0.1, 0.055, 0.004, -0.09, h - 0.44, 0.146, { hex: 0x4c4f8f });   
    return group(steel, meat, a);
  },
};
