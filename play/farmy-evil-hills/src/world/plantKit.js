






import { cylGeo, heap } from './geo.js';
import { DARK, METAL, PAPER, group, pick, roll, stand } from './roomKit.js';

const HALF = Math.PI / 2;
const BONE = 0xd8cdb0; const RAW = 0x6e1f1a; const FAT = 0xe0cdb4;

const facing = (r, d, segs = 9) => { const q = cylGeo(r, r, d, segs, 0.3); q.rotateX(HALF); return q; };

const joint = (meat, a, x, y, z, s, ry) => {
  meat.put(roll(0.3 * s, 0.07 * s, 0.13 * s, 0.9, 1, 7), x, y + 0.11 * s, z, { ry, hex: 0xd49a8a });
  const dx = Math.cos(ry); const dz = -Math.sin(ry);
  a.put(roll(0.012, 0.115 * s, 0.115 * s, 0.9, 1, 7), x + dx * 0.153 * s, y + 0.11 * s, z + dz * 0.153 * s, { ry, hex: RAW });
  a.put(roll(0.02, 0.03 * s, 0.03 * s, 1, 1, 6), x + dx * 0.156 * s, y + 0.11 * s, z + dz * 0.156 * s, { ry, hex: BONE });
};

export const PLANT_KIT = {
  
  hangingCarcass(k, spec, flat) {
    const steel = heap(k.mat.steel); const meat = heap(k.mat.hide); const a = heap(flat); const tone = [0xffffff, 0xeadcd6, 0xf4d8cc][pick(spec, 3)];
    const m = (q, x, y, z, o = {}) => meat.put(q, x, y, z, { hex: tone, ...o });
    steel.put(cylGeo(0.015, 0.015, 0.9, 5, 0.2), 0, -0.45, 0); steel.box(0.05, 0.22, 0.05, 0, -0.98, 0); steel.box(0.045, 0.16, 0.045, 0.05, -1.02, 0, { rz: -0.7 });
    steel.box(0.42, 0.03, 0.03, 0, -1.09, 0);
    for (const s of [-1, 1]) {
      a.box(0.05, 0.07, 0.06, s * 0.17, -1.09, 0, { hex: DARK }); m(cylGeo(0.036, 0.06, 0.24, 7, 0.4), s * 0.16, -1.23, 0, { rz: s * 0.12 });
      m(cylGeo(0.06, 0.135, 0.22, 8, 0.4), s * 0.125, -1.43, 0, { rz: s * 0.12 }); m(stand(0.135, 0.13, 0.24, 1.05, 8), s * 0.108, -1.64, 0);
      m(cylGeo(0.06, 0.045, 0.26, 7, 0.4), s * 0.175, -2.38, 0.09, { rz: s * 0.1, rx: -0.2 }); a.box(0.06, 0.06, 0.07, s * 0.165, -2.53, 0.118, { hex: DARK });
    }
    m(stand(0.21, 0.2, 0.26, 0.74, 10), 0, -1.82, 0); m(stand(0.2, 0.245, 0.3, 0.76, 10), 0, -2.1, 0); m(stand(0.245, 0.15, 0.18, 0.76, 10), 0, -2.34, 0);
    a.put(stand(0.1, 0.085, 0.06, 0.8, 8), 0, -2.45, 0, { hex: RAW }); a.box(0.045, 0.05, 0.045, 0, -2.47, -0.01, { hex: BONE });
    
    a.box(0.15, 0.66, 0.05, 0, -2.0, 0.15, { rx: -0.05, hex: 0x35100e });
    for (const s of [-1, 1]) a.box(0.028, 0.68, 0.055, s * 0.083, -2.0, 0.152, { rx: -0.05, hex: FAT });
    for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) a.box(0.062, 0.016, 0.012, s * 0.04, -1.98 - i * 0.065, 0.178, { rz: s * 0.4, hex: BONE });
    return group(steel, meat, a);
  },

  
  freezerRack(k, spec, flat) {
    const len = spec.len || 1.8; const h = spec.h || 2.0; const steel = heap(k.mat.steel); const meat = heap(k.mat.hide); const a = heap(flat); const n = pick(spec, 4);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) steel.box(0.05, h, 0.05, sx * (len / 2 - 0.05), h / 2, sz * 0.27);
      for (const y of [0.6, 1.2, 1.8]) steel.box(0.03, 0.03, 0.5, sx * (len / 2 - 0.05), y, 0);
    }
    for (const y of [0.3, 0.9, 1.5]) {
      for (const sz of [-1, 1]) steel.box(len - 0.1, 0.05, 0.04, 0, y, sz * 0.27);
      for (let i = 0; i < 4; i += 1) steel.box(len - 0.1, 0.02, 0.085, 0, y + 0.012, -0.19 + i * 0.127, { hex: 0xd8dcdc });
      a.box(len - 0.12, 0.014, 0.05, 0, y + 0.03, 0.268, { hex: 0xc2d2d8 });
      for (let i = 0; i < 5; i += 1) a.box(0.02, 0.05 + ((i * 3 + n) % 4) * 0.02, 0.012, -len * 0.38 + i * len * 0.19, y - 0.045, 0.285, { hex: 0xc2d2d8 });
    }
    const spots = [[-0.5, 0.33], [0.05, 0.33], [0.52, 0.33], [-0.5, 0.93], [0.05, 0.93], [0.52, 0.93], [-0.45, 1.53], [0.45, 1.53]];
    spots.forEach(([x, y], i) => {
      const w = (i * 3 + n) % 4; if (w === 3) return;                                   
      if (w < 2) { joint(meat, a, x, y, 0.02, 1 + (i % 2) * 0.15, ((i * 7) % 5) * 0.5 - 0.5); return; }
      a.box(0.4, 0.24, 0.36, x, y + 0.14, 0, { ry: 0.08, hex: 0x9a7a4e }); a.box(0.405, 0.02, 0.06, x, y + 0.255, 0, { ry: 0.08, hex: 0xc9b486 }); a.box(0.16, 0.09, 0.006, x + 0.01, y + 0.14, 0.186, { ry: 0.08, hex: PAPER });
    });
    return group(steel, meat, a);
  },

  
  conveyorSection(k, spec, flat) {
    const len = spec.len || 2.4; const h = spec.h || 0.9; const steel = heap(k.mat.steel); const belt = heap(k.mat.rubber); const a = heap(flat);
    belt.box(len - 0.2, 0.05, 0.56, 0, h - 0.055, 0, { tile: 0.6 }); belt.box(len - 0.2, 0.03, 0.56, 0, h - 0.24, 0, { tile: 0.6 });
    for (const s of [-1, 1]) {
      const end = cylGeo(0.105, 0.105, 0.56, 9, 0.5); end.rotateX(HALF); belt.put(end, s * (len / 2 - 0.105), h - 0.14, 0);
      steel.box(len, 0.13, 0.05, 0, h - 0.1, s * 0.335); steel.box(len, 0.035, 0.09, 0, h - 0.02, s * 0.345, { hex: 0xe8e8e8 });
      for (const f of [-1, 1]) { steel.box(0.07, h - 0.16, 0.07, s * (len / 2 - 0.25), (h - 0.16) / 2, f * 0.3); steel.box(0.13, 0.025, 0.13, s * (len / 2 - 0.25), 0.0125, f * 0.3); }
      steel.box(0.04, 0.04, 0.6, s * (len / 2 - 0.25), 0.25, 0);
    }
    const rolls = Math.max(3, Math.round(len / 0.4));
    for (let i = 1; i < rolls; i += 1) a.put(facing(0.035, 0.64, 6), -len / 2 + (i * len) / rolls, h - 0.14, 0, { hex: 0x7b817e });
    a.box(0.34, 0.2, 0.26, len * 0.12, h - 0.42, 0.05, { hex: 0x44605a }); a.put(roll(0.12, 0.09, 0.09, 1, 1, 8), len * 0.12 + 0.22, h - 0.42, 0.05, { hex: 0x33393a }); a.box(0.06, 0.12, 0.2, len * 0.12, h - 0.28, 0.05, { hex: 0x33393a });
    a.box(0.1, 0.13, 0.05, -len * 0.22, h - 0.12, 0.385, { hex: 0xd0a02c }); a.put(facing(0.03, 0.03, 8), -len * 0.22, h - 0.11, 0.42, { hex: 0xb3271e });
    const x = (pick(spec, 3) - 1) * 0.5; a.box(0.36, 0.006, 0.3, x, h - 0.028, 0.05, { ry: 0.3, hex: 0x3b1512 });
    a.box(0.3, 0.05, 0.22, x + 0.02, h - 0.005, 0.02, { ry: 0.25, hex: 0xb06a5c }); a.box(0.3, 0.02, 0.05, x, h + 0.025, -0.07, { ry: 0.25, hex: FAT });
    return group(steel, belt, a);
  },

  
  generator(k, spec, flat) {
    const h = spec.h || 1.4; const rust = heap(k.mat.rust); const steel = heap(k.mat.steel); const a = heap(flat);
    for (const s of [-1, 1]) {
      steel.box(1.5, 0.1, 0.1, 0, 0.05, s * 0.36); steel.box(1.38, 0.05, 0.05, 0, h - 0.25, s * 0.36);
      for (const x of [-0.66, 0.66]) steel.box(0.06, h - 0.32, 0.06, x, 0.1 + (h - 0.32) / 2, s * 0.36);
    }
    rust.box(0.62, 0.62, 0.52, -0.27, 0.42, 0, { tile: 0.7 }); rust.box(0.5, 0.16, 0.36, -0.27, 0.81, 0, { tile: 0.5 });
    for (let i = 0; i < 5; i += 1) a.box(0.03, 0.13, 0.42, -0.47 + i * 0.1, 0.83, 0, { hex: 0x3b3f3e });   
    steel.put(roll(0.5, 0.25, 0.25, 1, 1, 10), 0.31, 0.42, 0); steel.put(roll(0.06, 0.28, 0.28, 1, 1, 10), 0.09, 0.42, 0); steel.put(roll(0.05, 0.25, 0.19, 1, 1, 10), 0.585, 0.42, 0);
    steel.box(0.4, 0.14, 0.3, 0.31, 0.15, 0); a.put(roll(1.1, 0.17, 0.17, 0.85, 1.3, 10), 0, h - 0.13, 0, { hex: 0x55655a });
    for (const x of [-0.36, 0.36]) { steel.box(0.07, 0.05, 0.7, x, h - 0.255, 0); a.box(0.05, 0.3, 0.45, x, h - 0.13, 0, { hex: 0x3b453f }); }   
    a.put(cylGeo(0.05, 0.05, 0.035, 8, 0.3), -0.3, h + 0.025, 0, { hex: 0xb23a2a });
    
    a.put(facing(0.2, 0.05, 12), -0.34, 0.44, 0.275, { hex: DARK }); a.put(facing(0.045, 0.03, 8), -0.34, 0.44, 0.315, { hex: 0xb23a2a });
    a.live('fan', [-0.34, 0.44, 0.306], 0, () => { for (let i = 0; i < 3; i += 1) a.box(0.34, 0.05, 0.012, -0.34, 0.44, 0.306, { rz: i * (Math.PI / 3) + 0.2, hex: 0x8d928f }); });
    a.put(cylGeo(0.28, 0.24, 0.006, 9, 0.5), 0.05, 0.005, 0.2, { hex: 0x14110f });
    a.box(0.4, 0.34, 0.06, 0.42, 0.82, 0.37, { hex: 0x4a5a50 });
    for (const s of [-1, 1]) {
      a.put(facing(0.055, 0.02), 0.42 + s * 0.085, 0.89, 0.405, { hex: 0xd2cdb6 }); a.live('needle', [0.42 + s * 0.085, 0.885, 0.418], s, () => a.box(0.007, 0.045, 0.004, 0.42 + s * 0.085, 0.9, 0.418, { rz: s * 0.6, hex: 0x9c2f22 }), 0.5);
      a.box(0.03, 0.03, 0.08, 0.42 + s * 0.15, h - 0.25, 0.37, { hex: 0x4a5a50 });
    }
    [0xb3271e, 0x3f8f4e, 0xc9a040, DARK].forEach((hex, i) => a.box(0.035, 0.035, 0.02, 0.31 + i * 0.07, 0.75, 0.405, { hex }));
    a.put(cylGeo(0.035, 0.035, h - 0.72, 7, 0.3), -0.6, 0.66 + (h - 0.72) / 2, -0.2, { hex: 0x4b3a30 }); a.box(0.22, 0.05, 0.05, -0.5, 0.68, -0.2, { hex: 0x4b3a30 });
    return group(rust, steel, a);
  },

  
  toolBench(k, spec, flat) {
    const len = spec.len || 1.6; const h = spec.h || 0.9; const wood = heap(k.mat.wood); const steel = heap(k.mat.steel); const a = heap(flat); const m = pick(spec, 2) ? 1 : -1;
    for (let i = 0; i < 3; i += 1) wood.box(len, 0.07, 0.225, 0, h - 0.035, -0.235 + i * 0.235, { tile: 0.6, hex: [0xffffff, 0xe4dccf, 0xf2ece0][i] });
    wood.box(len - 0.24, 0.03, 0.5, 0, 0.2, 0, { tile: 0.6 }); steel.box(len - 0.2, 0.06, 0.03, 0, h - 0.13, 0.3);
    for (const s of [-1, 1]) { for (const f of [-1, 1]) steel.box(0.07, h - 0.07, 0.07, s * (len / 2 - 0.09), (h - 0.07) / 2, f * 0.28); steel.box(0.05, 0.05, 0.5, s * (len / 2 - 0.09), 0.2, 0); }
    a.box(0.42, 0.13, 0.4, -m * 0.35, h - 0.14, 0.17, { hex: 0x4a5a50 }); a.box(0.36, 0.01, 0.12, -m * 0.35, h - 0.09, 0.3, { hex: DARK }); a.box(0.12, 0.02, 0.025, -m * 0.35, h - 0.13, 0.38, { hex: METAL });
    
    a.box(0.14, 0.05, 0.16, m * 0.55, h + 0.025, 0.2, { hex: 0x3c5566 }); for (const z of [0.18, 0.29]) a.box(0.15, 0.1, 0.035, m * 0.55, h + 0.09, z, { hex: 0x4d6a7e });
    a.box(0.022, 0.022, 0.16, m * 0.55, h + 0.06, 0.29, { hex: METAL }); a.box(0.15, 0.016, 0.016, m * 0.55, h + 0.06, 0.365, { hex: METAL });
    
    const z = -0.31; a.box(len - 0.1, 0.55, 0.025, 0, h + 0.275, -0.33, { hex: 0x5d5340 });
    a.box(0.025, 0.26, 0.02, -0.55, h + 0.3, z, { hex: 0xa07a48 }); a.box(0.13, 0.045, 0.035, -0.55, h + 0.44, z, { hex: METAL });
    for (const [x, l] of [[-0.35, 0.24], [-0.24, 0.18]]) { a.box(0.026, l, 0.012, x, h + 0.33, z, { hex: METAL }); for (const s of [-1, 1]) a.box(0.055, 0.04, 0.014, x, h + 0.33 + (s * l) / 2, z, { hex: METAL }); }
    a.box(0.34, 0.09, 0.008, 0.1, h + 0.36, z, { rz: -0.08, hex: 0xb8bdb8 }); a.box(0.1, 0.12, 0.022, 0.31, h + 0.345, z, { rz: -0.08, hex: 0x7c3324 });
    a.box(0.05, 0.3, 0.004, 0.52, h + 0.3, z - 0.004, { hex: 0x8b7f63 }); a.box(0.15, 0.06, 0.004, 0.52, h + 0.44, z - 0.004, { hex: 0x8b7f63 });
    a.box(0.36, 0.13, 0.19, -m * 0.3, h + 0.065, -0.12, { ry: 0.1, hex: 0xa5392a }); a.box(0.37, 0.03, 0.2, -m * 0.3, h + 0.145, -0.12, { ry: 0.1, hex: 0x8c2f22 }); a.box(0.16, 0.04, 0.02, -m * 0.3, h + 0.18, -0.12, { ry: 0.1, hex: METAL });
    a.box(0.2, 0.005, 0.26, m * 0.12, h + 0.004, 0.08, { ry: -0.35, hex: 0x4a3a2c });
    return group(wood, steel, a);
  },

  
  bunk(k, spec, flat) {
    const len = spec.len || 1.9; const steel = heap(k.mat.steel); const a = heap(flat); const m = pick(spec, 2) ? 1 : -1; const e = len / 2 - 0.03;
    for (const s of [-1, 1]) {
      steel.box(len - 0.04, 0.05, 0.04, 0, 0.47, s * 0.4); steel.box(0.035, 0.035, 0.8, s * e, s === m ? 0.9 : 0.68, 0);
      for (const f of [-1, 1]) steel.box(0.045, s === m ? 0.92 : 0.7, 0.045, s * e, s === m ? 0.46 : 0.35, f * 0.4);
    }
    for (let i = 0; i < 4; i += 1) steel.box(0.02, 0.4, 0.02, m * e, 0.69, -0.24 + i * 0.16);
    a.box(len - 0.12, 0.03, 0.76, 0, 0.485, 0, { hex: 0x5b605e }); a.box(len - 0.12, 0.13, 0.78, 0, 0.565, 0, { hex: 0xa8a795 });
    for (let i = 0; i < 6; i += 1) a.box(0.035, 0.132, 0.784, -len * 0.4 + i * len * 0.16, 0.566, 0, { hex: 0x74808a });   
    a.box(0.34, 0.09, 0.56, m * (e - 0.24), 0.67, 0, { rz: m * 0.08, hex: 0xc9c7b6 }); a.box(0.2, 0.012, 0.3, m * (e - 0.24), 0.712, 0.02, { rz: m * 0.08, hex: 0xaeac9b });
    a.box(0.42, 0.006, 0.34, m * 0.08, 0.635, 0.14, { ry: 0.4, hex: 0x6f5a42 });
    const bx = -m * (len * 0.27); a.box(len * 0.36, 0.05, 0.84, bx, 0.65, 0, { hex: 0x4f5f58 }); a.box(0.16, 0.1, 0.8, bx + m * len * 0.17, 0.68, 0, { rz: 0.25, hex: 0x5d6f67 });
    a.box(len * 0.34, 0.26, 0.02, bx, 0.53, 0.43, { hex: 0x46554f }); a.box(len * 0.34, 0.03, 0.024, bx, 0.45, 0.431, { hex: 0x8f8a6c });
    return group(steel, a);
  },

  
  noticeBoard(k, spec, flat) {
    const wood = heap(k.mat.wood); const a = heap(flat); const n = pick(spec, 5);
    a.box(1.2, 0.9, 0.02, 0, 1.5, 0.015, { hex: 0x6a5238 });
    for (const s of [-1, 1]) { wood.box(1.26, 0.045, 0.04, 0, 1.5 + s * 0.45, 0.025); wood.box(0.045, 0.86, 0.04, s * 0.608, 1.5, 0.025); }
    const sheets = [[-0.42, 1.68, 0.24, 0.32, PAPER], [-0.12, 1.72, 0.2, 0.26, 0xc9c0a2], [0.2, 1.7, 0.28, 0.2, 0xc9a24a], [0.46, 1.62, 0.18, 0.3, PAPER],
      [-0.4, 1.28, 0.26, 0.2, 0xb8655a], [-0.06, 1.33, 0.24, 0.34, 0xd2cab0], [0.28, 1.36, 0.2, 0.26, 0x8fa5b0]];
    sheets.forEach(([x, y, w, h, hex], i) => {
      const rz = ((i * 3 + n) % 5 - 2) * 0.05; a.box(0.02, 0.02, 0.014, x, y + h / 2 - 0.025, 0.034, { hex: i % 2 ? 0xb23a2a : 0x3c5f86 });
      if (i === n) { a.box(0.07, 0.035, 0.003, x, y + h / 2 - 0.025, 0.028, { rz: 0.3, hex }); return; }   
      
      a.live('flap', [x, y + h / 2 - 0.02, 0.028], n + i * 1.3, () => {
        a.box(w, h, 0.004, x, y, 0.028, { rz, hex });
        for (let l = 0; l < Math.floor(h / 0.055) - 1; l += 1) a.box(w * (l === 0 ? 0.6 : 0.78 - ((l * 3 + i) % 3) * 0.12), l === 0 ? 0.022 : 0.01, 0.002, x, y + h / 2 - 0.065 - l * 0.045, 0.032, { rz, hex: 0x4a4338 });
      }, 0.6);
    });
    return group(wood, a);
  },
};
