







import * as THREE from 'three';
import { boxGeo, cylGeo, readyGeometry } from './geo.js';
import { DARK, METAL, PAPER } from './roomKit.js';

const HALF = Math.PI / 2;

export const glow = (geo, hex, k = 1) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), fog: false, side: THREE.DoubleSide }));
  m.userData.noBake = true;
  return m;
};

export const disc = (r, d, segs = 14) => { const q = cylGeo(r, r, d, segs, 0.4); q.rotateX(HALF); return q; };

const cut = (pts) => {
  const s = new THREE.Shape(); for (let i = 0; i < pts.length; i += 2) s[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
  return readyGeometry(new THREE.ShapeGeometry(s).toNonIndexed());
};

const stroke = (a, x0, y0, x1, y1, z, w, hex) => a.box(Math.hypot(x1 - x0, y1 - y0), w, 0.006, (x0 + x1) / 2, (y0 + y1) / 2, z, { rz: Math.atan2(y1 - y0, x1 - x0), hex });

const lampOver = (s, y, w, hex) => {
  s.box(w, 0.04, 0.09, 0, y, 0.13); for (const e of [-1, 1]) s.box(0.03, 0.03, 0.1, e * w * 0.35, y, 0.05);
  const t = glow(new THREE.BoxGeometry(w * 0.88, 0.028, 0.05), hex); t.position.set(0, y - 0.036, 0.13); return [t];
};
const WOOD = 0x8a6438; const RED = 0xa52a1c; const STRAW = [0xb89438, 0xd0ac4c, 0x967628]; const RUBBER = 0xd8d4c4; const BLOOD = 0x6a120c;
const COLD = 0xdfeaff; const WARM = 0xff9448; const ICE = 0xbfe4ff;
const lit = (colour, intensity, y = 2.05) => ({ colour, intensity, radius: 1.3, at: [0, y, 0.55] });

export const EXTRAS = Object.freeze({
  
  toolRack: { w: 1.5, light: lit(COLD, 3.2), make(s, a, n) {
    for (const y of [1.0, 2.0]) a.box(1.5, 0.13, 0.035, 0, y, 0.02, { hex: WOOD });
    const heads = [
      (x, hex, z) => { a.box(0.24, 0.035, 0.03, x, 1.3, z, { hex }); for (let i = 0; i < 4; i += 1) a.box(0.018, 0.34, 0.018, x - 0.105 + i * 0.07, 1.13, z, { hex }); },          
      (x, hex, z) => { a.box(0.24, 0.26, 0.022, x, 1.17, z, { hex }); a.box(0.15, 0.1, 0.022, x, 1.0, z, { hex }); },                                                      
      (x, hex, z) => { a.box(0.34, 0.06, 0.05, x, 1.24, z, { hex: hex === DARK ? DARK : WOOD }); a.box(0.32, 0.17, 0.04, x, 1.13, z, { hex: hex === DARK ? DARK : STRAW[2] }); },   
    ];
    for (let i = 0; i < 4; i += 1) {
      const x = -0.54 + i * 0.36; const gone = i === n % 4; const z = gone ? 0.044 : 0.085; const kind = (i + n) % 3;
      a.box(0.03, 0.03, 0.12, x - 0.035, 2.02, 0.07, { hex: METAL }); a.box(0.03, 0.03, 0.12, x + 0.035, 2.02, 0.07, { hex: METAL });
      if (gone) a.box(0.3, 1.2, 0.006, x, 1.55, 0.036, { hex: 0xb8b09a });   
      a.box(0.035, 0.86, 0.035, x, 1.7, z, { hex: gone ? DARK : 0xa87c48 }); heads[kind](x, gone ? DARK : METAL, z);
    }
    return lampOver(s, 2.36, 0.8, 0xeef4ff);
  } },
  
  hayRack: { w: 1.5, light: lit(COLD, 3.2), make(s, a, n) {
    for (let i = 0; i < 84; i += 1) {
      const u = ((i * 37 + n * 13) % 100) / 100; const v = ((i * 61 + n * 7) % 100) / 100;
      a.box(0.3 + (i % 4) * 0.08, 0.024, 0.03, -0.46 + u * 0.92, 1.36 + v * 0.5, 0.05 + v * 0.09, { rz: ((i * 29) % 11 - 5) * 0.16, hex: STRAW[i % 3] });
    }
    s.box(1.46, 0.06, 0.05, 0, 1.92, 0.185); s.box(1.46, 0.06, 0.05, 0, 1.26, 0.06);
    for (let i = 0; i < 9; i += 1) s.box(0.024, 0.68, 0.024, -0.68 + i * 0.17, 1.59, 0.135, { rx: 0.17 });
    for (let i = 0; i < 7; i += 1) {
      const x = -0.55 + i * 0.18 + ((n + i) % 3) * 0.02; const l = 0.2 + ((i * 5 + n) % 4) * 0.06;
      a.live('hang', [x, 1.3, 0.1], n + i * 1.3, () => a.box(0.016, l, 0.016, x, 1.3 - l / 2, 0.1, { rz: ((i % 3) - 1) * 0.2, hex: STRAW[i % 3] }), 0.3);
    }
    return lampOver(s, 2.3, 0.8, 0xeef4ff);
  } },
  
  harness: { w: 1.4, light: lit(COLD, 3.2), make(s, a, n) {
    a.box(1.4, 0.13, 0.035, 0, 2.05, 0.02, { hex: WOOD });
    for (const x of [-0.36, 0.25, 0.55]) a.box(0.04, 0.05, 0.14, x, 2.04, 0.08, { hex: METAL });
    for (let i = 0; i < 18; i += 1) {   
      const t = -HALF + ((i + 0.5) / 18 - 0.5) * 5.7; const x = -0.36 + Math.cos(t) * 0.23; const y = 1.62 + Math.sin(t) * 0.36;
      a.box(0.14, 0.12, 0.13, x, y, 0.085, { rz: Math.atan2(Math.sin(t) * 0.36, Math.cos(t) * 0.23), hex: i % 6 === 2 ? 0x8a2c1c : 0x4a2c18 });
    }
    a.box(0.05, 0.12, 0.05, -0.36, 1.99, 0.1, { hex: 0xc8a040 });
    [[0.25, 0xb89a68], [0.55, 0x3c5a8a]].forEach(([x, hex], k) => a.live('hang', [x, 2.03, 0.12], n + k * 2.3, () => {
      for (let i = 0; i < 12; i += 1) { const t = i * Math.PI / 6; a.box(0.12, 0.05, 0.05, x + Math.cos(t) * 0.1, 1.76 + Math.sin(t) * 0.24, 0.11, { rz: Math.atan2(Math.cos(t) * 0.24, -Math.sin(t) * 0.1), hex }); }
      a.box(0.03, 0.42, 0.03, x + 0.07, 1.36, 0.11, { hex }); a.box(0.05, 0.08, 0.04, x + 0.07, 1.12, 0.11, { hex: METAL });
    }, 0.2));
    return lampOver(s, 2.36, 0.8, 0xeef4ff);
  } },
  
  feedClock: { w: 1.2, light: lit(COLD, 3.2, 1.9), make(s, a, n) {
    s.put(disc(0.25, 0.09, 18), 0, 2.06, 0.05); a.put(disc(0.215, 0.012, 18), 0, 2.06, 0.1, { hex: 0xe8e4d4 });
    for (let i = 0; i < 12; i += 1) { const t = i * Math.PI / 6; a.box(i % 3 ? 0.03 : 0.055, 0.014, 0.004, Math.cos(t) * 0.175, 2.06 + Math.sin(t) * 0.175, 0.109, { rz: t, hex: DARK }); }
    stroke(a, 0, 2.06, -0.09, 2.13, 0.113, 0.022, DARK); stroke(a, 0, 2.06, 0.03, 2.22, 0.115, 0.016, DARK);
    for (let k = 0; k < 3; k += 1) {
      const x = -0.4 + k * 0.4; a.box(0.34, 0.5, 0.02, x, 1.42, 0.02, { hex: WOOD });
      a.live('hang', [x, 1.64, 0.035], n + k * 1.7, () => {
        a.box(0.29, 0.42, 0.005, x, 1.42, 0.035, { hex: PAPER });
        for (let r = 0; r < 7; r += 1) { a.box(0.15, 0.014, 0.003, x - 0.04, 1.57 - r * 0.05, 0.04, { hex: 0x6a665c }); if (k * 7 + r < 9 + (n % 3)) stroke(a, x + 0.075, 1.565 - r * 0.05, x + 0.11, 1.59 - r * 0.05, 0.041, 0.014, RED); }
      }, 0.1);
      a.box(0.12, 0.04, 0.03, x, 1.65, 0.045, { hex: METAL });
    }
    return lampOver(s, 2.42, 0.5, 0xeef4ff);
  } },
  
  knifeRack: { w: 1.5, light: lit(WARM, 3.4), make(s, a, n) {
    a.box(1.44, 0.95, 0.012, 0, 1.68, 0.008, { hex: 0xb8b4a8 }); s.box(1.5, 0.09, 0.05, 0, 1.98, 0.035);
    const BLADE = 0xc4ccd4;
    for (let i = 0; i < 6; i += 1) {
      const x = -0.6 + i * 0.24; const gone = i === (n * 2 + 1) % 6; const l = [0.36, 0.5, 0.28, 0.44, 0.32, 0.5][i];
      for (let k = 0; k < 2; k += 1) { const d = 0.1 + ((i * 7 + k * 5 + n) % 5) * 0.07; a.box(0.018, d, 0.004, x - 0.03 + k * 0.05, 1.93 - l - d / 2, 0.018, { hex: BLOOD }); }
      if (gone) continue;
      a.box(0.045, 0.17, 0.035, x, 2.08, 0.085, { hex: i % 2 ? 0x2a1c14 : RED });
      if (i % 3 === 0) { a.box(0.19, l * 0.75, 0.014, x + 0.05, 1.99 - l * 0.375, 0.075, { hex: BLADE }); a.put(disc(0.018, 0.018, 8), x + 0.11, 1.93, 0.075, { hex: DARK }); }   
      else a.put(cut([-0.03, 0, -0.03, -l * 0.8, 0.03, -l, 0.035, 0]), x, 1.99, 0.075, { hex: BLADE });
    }
    s.box(1.44, 0.03, 0.16, 0, 1.2, 0.08); s.box(1.44, 0.07, 0.015, 0, 1.23, 0.155);
    return lampOver(s, 2.36, 0.8, 0xffc890);
  } },
  
  aprons: { w: 1.5, light: lit(WARM, 3.4), make(s, a, n) {
    s.box(1.5, 0.05, 0.05, 0, 2.12, 0.1); for (const e of [-1, 1]) s.box(0.05, 0.12, 0.11, e * 0.7, 2.12, 0.05);
    for (let k = 0; k < 3; k += 1) {
      const x = -0.48 + k * 0.48; const hex = [RUBBER, 0x8c98a0, RUBBER][k];
      a.live('hang', [x, 2.1, 0.1], n * 1.1 + k * 1.9, () => {
        for (const e of [-1, 1]) stroke(a, x + e * 0.02, 2.12, x + e * 0.1, 1.94, 0.1, 0.02, DARK);
        a.put(cut([-0.11, 1.95, -0.12, 1.7, -0.2, 1.6, -0.21, 0.98, 0.21, 0.96, 0.2, 1.6, 0.12, 1.7, 0.11, 1.95]), x, 0, 0.1, { hex });
        const wet = (k + n) % 3;   
        if (wet) { a.put(cut([-0.13, 1.5, -0.17, 1.2, -0.05, 1.04, 0.09, 1.13, 0.15, 1.38, 0.03, 1.62]), x, 0, 0.106, { hex: BLOOD }); for (let i = 0; i < 3; i += 1) a.box(0.022, 0.12 + i * 0.05, 0.003, x - 0.08 + i * 0.08, 1.05 - i * 0.02, 0.106, { hex: BLOOD }); }
        else for (let i = 0; i < 5; i += 1) a.box(0.03, 0.024, 0.003, x - 0.1 + ((i * 7 + n) % 9) * 0.025, 1.2 + i * 0.09, 0.106, { hex: BLOOD });
      }, 0.16);
    }
    return lampOver(s, 2.4, 0.8, 0xffc890);
  } },
  
  cutChart: { w: 1.6, light: lit(WARM, 3.4), make(s, a) {
    a.box(1.6, 1.06, 0.02, 0, 1.66, 0.015, { hex: DARK }); a.box(1.52, 0.98, 0.01, 0, 1.66, 0.028, { hex: 0xe4dcc0 });
    
    a.put(cut([-0.66, 1.62, -0.6, 1.55, -0.48, 1.52, -0.38, 1.44, -0.36, 1.22, -0.26, 1.22, -0.24, 1.42, 0.02, 1.38, 0.24, 1.42, 0.3, 1.22, 0.41, 1.22, 0.43, 1.46, 0.54, 1.6, 0.52, 1.84, 0.38, 1.96, 0.05, 2.0, -0.28, 1.96, -0.4, 1.9, -0.46, 2.0, -0.51, 1.86, -0.58, 1.74, -0.66, 1.72]), 0, 0, 0.036, { hex: 0xc8665a });
    a.box(0.022, 0.022, 0.004, -0.5, 1.75, 0.041, { hex: DARK }); stroke(a, 0.53, 1.76, 0.6, 1.82, 0.038, 0.02, 0xc8665a); stroke(a, 0.6, 1.82, 0.57, 1.89, 0.038, 0.02, 0xc8665a);
    const dots = (x0, y0, x1, y1) => { for (let i = 0; i < 7; i += 1) { const p = i / 7; const q = p + 0.08; stroke(a, x0 + (x1 - x0) * p, y0 + (y1 - y0) * p, x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 0.042, 0.016, 0xfff4dc); } };
    dots(-0.37, 1.92, -0.33, 1.44); dots(-0.12, 1.99, -0.14, 1.4); dots(0.18, 1.99, 0.18, 1.41); dots(-0.13, 1.7, 0.18, 1.7); dots(0.18, 1.66, 0.52, 1.66);
    for (const [x, y] of [[-0.24, 1.72], [0.03, 1.84], [0.03, 1.54], [0.34, 1.8]]) a.put(disc(0.045, 0.004, 10), x, y, 0.042, { hex: 0xe4dcc0 });
    for (const x of [-0.72, 0.72]) for (const y of [1.21, 2.11]) a.box(0.03, 0.03, 0.02, x, y, 0.035, { hex: METAL });
    return lampOver(s, 2.38, 0.8, 0xffc890);
  } },
  
  basin: { w: 1.2, light: lit(WARM, 3.4, 1.8), make(s, a, n) {
    s.box(1.1, 0.2, 0.02, 0, 0.98, 0.19); s.box(1.1, 0.03, 0.2, 0, 0.88, 0.1); for (const e of [-1, 1]) s.box(0.02, 0.2, 0.2, e * 0.54, 0.98, 0.1); s.box(1.14, 0.03, 0.025, 0, 1.085, 0.2);
    s.put(cylGeo(0.035, 0.035, 0.86, 7, 0.4), 0.2, 0.44, 0.07);
    for (const x of [-0.28, 0.28]) { a.box(0.035, 0.035, 0.13, x, 1.26, 0.075, { hex: METAL }); a.box(0.035, 0.07, 0.035, x, 1.235, 0.13, { hex: METAL }); a.box(0.1, 0.02, 0.02, x, 1.295, 0.07, { hex: METAL }); }
    a.live('fall', [-0.28, 1.19, 0.13], n * 0.3, () => a.box(0.014, 0.035, 0.014, -0.28, 1.19, 0.13, { hex: 0xb8d0dc }), 0.26);
    s.box(0.94, 0.62, 0.025, 0, 1.78, 0.014); a.box(0.88, 0.56, 0.006, 0, 1.78, 0.03, { hex: 0x5c7480 });
    a.put(cut([-0.44, 1.5, -0.2, 1.5, 0.12, 2.06, -0.16, 2.06]), 0, 0, 0.034, { hex: 0x8aa4ae });   
    for (let i = 0; i < 9; i += 1) { const t = i * 0.7 + n; const l = 0.16 + ((i * 5 + n) % 4) * 0.05; const at = (r) => [0.14 + Math.cos(t) * r, Math.min(2.05, Math.max(1.51, 1.84 + Math.sin(t) * r))]; stroke(a, ...at(0.02), ...at(l), 0.037, 0.009, DARK); }
    a.put(cut([0.08, 1.8, 0.17, 1.78, 0.2, 1.88, 0.11, 1.9]), 0, 0, 0.039, { hex: DARK });
    a.box(0.16, 0.24, 0.015, -0.42, 1.0, 0.205, { hex: 0xb8a890, rz: 0.06 }); a.box(0.13, 0.08, 0.005, -0.42, 0.95, 0.214, { hex: BLOOD, rz: 0.06 });
    return lampOver(s, 2.24, 0.6, 0xffc890);
  } },
  
  phone: { w: 0.8, light: lit(ICE, 3), make(s, a, n) {
    s.box(0.66, 0.92, 0.03, 0, 1.68, 0.018); a.box(0.4, 0.52, 0.12, -0.06, 1.74, 0.085, { hex: RED }); a.box(0.32, 0.1, 0.02, -0.06, 1.92, 0.15, { hex: DARK });
    for (let i = 0; i < 12; i += 1) a.box(0.045, 0.035, 0.012, -0.12 + (i % 3) * 0.06, 1.8 - Math.floor(i / 3) * 0.055, 0.15, { hex: PAPER });
    for (const y of [1.64, 1.86]) a.box(0.05, 0.03, 0.09, 0.19, y, 0.12, { hex: METAL });
    a.live('hang', [0.02, 1.48, 0.12], n, () => {   
      for (let i = 0; i < 11; i += 1) a.box(0.045, 0.028, 0.03, 0.02 + (i % 2 ? 0.012 : -0.012), 1.46 - i * 0.042, 0.12, { rz: i % 2 ? 0.5 : -0.5, hex: DARK });
      a.box(0.055, 0.24, 0.045, 0.02, 0.86, 0.12, { rz: 0.12, hex: RED }); for (const e of [-1, 1]) a.box(0.08, 0.07, 0.07, 0.02 - e * 0.014, 0.86 + e * 0.12, 0.135, { rz: 0.12, hex: RED });
    }, 0.5);
    const call = glow(new THREE.BoxGeometry(0.06, 0.03, 0.02), 0xff4a2a); call.position.set(-0.19, 1.56, 0.15); call.userData.live = { kind: 'blink', seed: n * 0.37, amp: 1 };
    return [...lampOver(s, 2.3, 0.5, 0xdff0ff), call];
  } },
  
  crew: { w: 1.5, light: lit(ICE, 3), make(s, a, n) {
    s.box(1.5, 1.0, 0.03, 0, 1.66, 0.018); a.box(1.42, 0.92, 0.01, 0, 1.66, 0.036, { hex: 0x5a4a34 });
    const SKIN = [0xc89878, 0x8a5c40, 0xe0b494, 0x6a4430]; const HAIR = [0x2a1c14, 0x8a6030, 0x1a1614, 0x9a948c]; const COAT = [0x3c5a8a, 0x7a3a2c, 0x5c6a50, 0x6a6a72];
    for (let i = 0; i < 10; i += 1) {
      const x = -0.54 + (i % 5) * 0.27; const y = i < 5 ? 1.88 : 1.45; const p = (i * 7 + n * 3) % 10; if (p === 4) { a.box(0.02, 0.02, 0.02, x, y + 0.15, 0.045, { hex: RED }); continue; }   
      const one = () => {
        a.box(0.22, 0.34, 0.006, x, y, 0.046, { hex: 0xe8e4d8 }); a.box(0.18, 0.23, 0.004, x, y + 0.03, 0.05, { hex: 0x9cb0bc });
        a.box(0.15, 0.08, 0.004, x, y - 0.045, 0.054, { hex: COAT[(i + n) % 4] }); a.box(0.075, 0.1, 0.004, x, y + 0.04, 0.056, { hex: SKIN[(i * 3 + n) % 4] }); a.box(0.09, 0.035, 0.004, x, y + 0.095, 0.058, { hex: HAIR[(i + n * 2) % 4] });
        if (p < 7) for (const e of [-1, 1]) stroke(a, x - 0.09, y + e * 0.12, x + 0.09, y - e * 0.12, 0.063, 0.02, 0xc8281a);
      };
      if (p === 8) a.live('hang', [x, y + 0.15, 0.045], n + i, one, 0.35); else one();
      a.box(0.02, 0.02, 0.02, x, y + 0.15, 0.06, { hex: 0xd8b030 });
    }
    return lampOver(s, 2.34, 0.8, 0xdff0ff);
  } },
  
  plan: { w: 1.5, light: lit(ICE, 3), make(s, a, n) {
    s.box(1.5, 1.02, 0.03, 0, 1.66, 0.018); a.box(1.42, 0.94, 0.01, 0, 1.66, 0.036, { hex: 0x1c3450 });
    const line = (...p) => { for (let i = 0; i + 3 < p.length; i += 2) stroke(a, p[i], p[i + 1], p[i + 2], p[i + 3], 0.045, 0.05, 0xa8cce0); };
    line(-0.6, 1.3, -0.6, 1.62, -0.28, 1.62, -0.28, 1.94, 0.12, 1.94, 0.12, 1.58, 0.5, 1.58, 0.5, 2.0);
    for (const [x, y, w, h] of [[-0.42, 1.42, 0.2, 0.18], [-0.48, 1.86, 0.22, 0.2], [0.3, 1.8, 0.2, 0.2], [0.02, 1.4, 0.26, 0.2], [0.42, 1.36, 0.2, 0.16]]) { a.box(w, h, 0.004, x, y, 0.044, { hex: 0xa8cce0 }); a.box(w - 0.03, h - 0.03, 0.004, x, y, 0.048, { hex: 0x2c4c70 }); }
    [[-0.48, 1.86], [0.02, 1.4], [0.3, 1.8], [0.42, 1.36]].forEach(([x, y], i) => { if ((i + n) % 4 === 0) return; for (const e of [-1, 1]) stroke(a, x - 0.12, y - e * 0.11, x + 0.12, y + e * 0.11, 0.054, 0.03, 0xe03a22); });
    const here = glow(new THREE.CircleGeometry(0.035, 10), 0xffb03a); here.position.set(-0.28, 1.76, 0.056); here.userData.live = { kind: 'blink', seed: n * 0.21, amp: 1 };
    return [...lampOver(s, 2.36, 0.8, 0xdff0ff), here];
  } },
  
  clawed: { w: 1.6, light: lit(ICE, 3), make(s, a, n) {
    const up = n % 2 ? 1 : -1; const S = [];
    for (let k = 0; k < 4; k += 1) {
      const y = 1.24 + k * 0.17; const x0 = -0.74 + (k % 2) * 0.1; const x1 = 0.72 - ((k * 3 + n) % 4) * 0.09; const at = (t) => [x0 + (x1 - x0) * t, y + up * (t - 0.5) * 0.5 + Math.sin(t * 9 + k) * 0.018];
      for (let i = 0; i < 6; i += 1) {   
        const w = 0.075 * Math.sin(((i + 0.7) / 6.4) * Math.PI) + 0.012; const p = at(i / 6); const q = at((i + 1.06) / 6);
        stroke(a, ...p, ...q, 0.008, w, 0x060708); S.push([p, q, w]);
      }
    }
    S.forEach(([p, q, w], i) => s.box(Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.96, 0.03, 0.012, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - w / 2 - 0.01, 0.026, { rz: Math.atan2(q[1] - p[1], q[0] - p[0]), rx: 0.7 + (i % 3) * 0.15 }));
    a.live('hang', [0.5, 1.9, 0.03], n, () => a.box(0.05, 0.22, 0.012, 0.5, 1.8, 0.04, { rz: 0.2, hex: METAL }), 0.25);   
    return lampOver(s, 2.34, 0.6, 0xdff0ff);
  } },
  
  corner: { w: 0.36, make(s, a, n, hex) {
    s.box(0.34, 0.2, 0.03, 0, 2.26, 0.018); for (const e of [-1, 1]) s.box(0.03, 0.2, 0.1, e * 0.15, 2.26, 0.06);
    for (const y of [2.2, 2.26, 2.32]) s.box(0.32, 0.012, 0.012, 0, y, 0.115);
    const t = glow(boxGeo(0.25, 0.12, 0.06), hex); t.position.set(0, 2.26, 0.06); return [t];
  } },
});


export const ACT_EXTRAS = Object.freeze([['toolRack', 'hayRack', 'harness', 'feedClock'], ['knifeRack', 'aprons', 'cutChart', 'basin'], ['phone', 'crew', 'plan', 'clawed']]);
export const extrasFor = (level) => ACT_EXTRAS[Math.min(2, Math.floor((level - 1) / 4))];
