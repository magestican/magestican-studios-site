









import { cylGeo, heap } from './geo.js';
import { LOCKER_DOOR } from '../../../../web-engine/horror/steelLook.js';
import { HALL_H as ROOF } from '../constants.js';
import { DARK, METAL, PAPER, group, pick } from './roomKit.js';

const WORN = 0xffffff; const BODY = 0xb9b9b9; const SHADE = 0x6c6c6c; const RUST = 0x8f4f2c; const DEEP = 0x34302e;
const GRAIN = 0x7d7658; const GRAIN_LIT = 0x9a9270; const CLOTH = 0x5d6470;


const rustFoot = (u0, u1, n, seed, put) => {
  const w = (u1 - u0) / n;
  for (let i = 0; i < n; i += 1) put(u0 + (i + 0.5) * w, w, 0.05 + ((i * 7 + seed * 5) % 6) * 0.026);
};


const funnel = (top, bot, h) => {
  const q = cylGeo(top * Math.SQRT2, bot * Math.SQRT2, h, 4, 0.6);
  q.rotateY(Math.PI / 4); q.computeVertexNormals();
  return q;
};

export const STEEL_KIT = {
  
  locker(k, spec, flat) {
    const h = spec.h || 2.0; const w = 0.72; const d = 0.42; const n = pick(spec, 6);
    const p = heap(k.mat.lockerPaint || k.mat.steel); const a = heap(flat); const t = 0.7;
    a.box(w - 0.06, 0.08, d - 0.07, 0, 0.04, -0.02, { hex: DARK });                                   
    p.box(w, 0.03, d, 0, 0.095, 0, { tile: t, hex: SHADE });
    p.box(w - 0.02, h - 0.14, 0.02, 0, h / 2 + 0.03, -d / 2 + 0.01, { tile: t, hex: SHADE });
    
    p.box(w + 0.02, 0.025, d + 0.02, 0, h - 0.05, 0, { tile: t, rx: 0.16, hex: WORN });
    for (const s of [-1, 1]) {
      const x = s * (w / 2);
      p.box(0.02, h - 0.16, d - 0.01, x - s * 0.012, h / 2 + 0.01, 0, { tile: t, hex: SHADE });
      
      for (const f of [-1, 1]) p.box(0.02, h - 0.17, 0.04, x, h / 2 + 0.005, f * (d / 2 - 0.02), { tile: t, hex: WORN });
      for (const y of [0.15, 0.98, h - 0.13]) p.box(0.018, 0.05, d - 0.06, x, y, 0, { tile: t, hex: WORN });
      for (const [y, ph] of [[0.565, 0.68], [1.43, 0.72]]) p.box(0.012, ph, d - 0.17, x, y, 0, { tile: t, hex: BODY });
      for (let i = 0; i < 4; i += 1) a.box(0.004, 0.014, 0.17, x + s * 0.007, 1.68 - i * 0.045, 0, { hex: DEEP });   
      rustFoot(-d / 2, d / 2, 6, n + s, (u, pw, ph) => a.box(0.006, ph, pw, x + s * 0.012, 0.08 + ph / 2, u, { hex: RUST }));
      p.box(0.035, h - 0.18, 0.02, x - s * 0.018, h / 2 + 0.01, d / 2 - 0.008, { tile: t, hex: WORN });               
      a.box(0.006, 0.12, 0.17, x + s * 0.008, 1.3, 0.0, { hex: n % 2 ? 0xc79a2c : PAPER, rx: ((n + s) % 3 - 1) * 0.05 });   
      for (let i = 0; i < 3; i += 1) a.box(0.004, 0.012, 0.12 - i * 0.03, x + s * 0.012, 1.33 - i * 0.03, 0.0, { hex: DARK });
    }
    
    p.box(w - 0.05, 0.02, d - 0.06, 0, 1.66, -0.01, { tile: t, hex: SHADE });
    a.box(w - 0.06, 0.02, 0.02, 0, 1.56, -0.08, { hex: METAL });
    a.box(0.2, 0.62, 0.07, 0.17, 1.2, -0.1, { hex: CLOTH, rz: 0.04 }); a.box(0.08, 0.5, 0.06, 0.05, 1.2, -0.08, { hex: 0x4e5560, rz: -0.08 });
    return group(p, a);
  },

  
  feedHopper(k, spec, flat) {
    const h = spec.h || 1.9; const n = pick(spec, 4); const top = h * 0.95 + 0.25; const foot = h * 0.55 + 0.25; const mid = (top + foot) / 2; const hh = top - foot; const r = 0.45;
    const s = heap(k.mat.steel); const u = heap(k.mat.rust); const a = heap(flat); const t = 0.7;
    
    for (const e of [-1, 1]) {
      s.box(2 * r - 0.04, hh, 0.02, 0, mid, e * (r - 0.03), { tile: t, hex: 0x808080 }); s.box(0.02, hh, 2 * r - 0.04, e * (r - 0.03), mid, 0, { tile: t, hex: 0x808080 });
      for (let i = -2; i <= 2; i += 1) {
        s.box(0.05, hh - 0.14, 0.03, i * 0.155, mid, e * (r - 0.012), { tile: t, hex: 0xe6e6e6 }); s.box(0.03, hh - 0.14, 0.05, e * (r - 0.012), mid, i * 0.155, { tile: t, hex: 0xe6e6e6 });
      }
      for (const y of [top - 0.03, foot + 0.03]) { u.box(2 * r + 0.05, 0.06, 0.05, 0, y, e * r, { tile: t }); u.box(0.05, 0.06, 2 * r - 0.05, e * r, y, 0, { tile: t }); }
      
      for (const f of [-1, 1]) {
        s.box(0.06, top - 0.04, 0.06, e * (r - 0.02), (top - 0.04) / 2, f * (r - 0.02), { tile: 0.4, hex: WORN });
        s.box(0.13, 0.02, 0.13, e * (r - 0.03), 0.01, f * (r - 0.03), { tile: 0.4, hex: SHADE });
        s.box(0.025, 0.03, 1.2, e * (r - 0.02), 0.74, 0, { tile: 0.4, rx: f * 0.8, hex: BODY });
      }
      
      a.box(0.012, 0.2, 0.3, e * (r + 0.01), mid + 0.1, 0.02, { hex: 0xc79a2c }); for (let i = 0; i < 3; i += 1) a.box(0.006, 0.022, 0.22 - i * 0.05, e * (r + 0.018), mid + 0.155 - i * 0.05, 0.02, { hex: DARK });
    }
    const full = 0.16 + n * 0.09;
    a.box(0.075, 0.5, 0.012, 0.232, mid, r + 0.008, { hex: DEEP }); a.box(0.055, full, 0.012, 0.232, mid - 0.24 + full / 2, r + 0.012, { hex: GRAIN_LIT });
    
    a.box(2 * r - 0.08, 0.02, 2 * r - 0.08, 0, top - 0.12, 0, { hex: GRAIN }); a.put(cylGeo(0.05, 0.34, 0.12, 8, 0.4), 0, top - 0.06, -0.12, { hex: GRAIN_LIT });
    
    u.put(funnel(r - 0.03, 0.12, foot - 0.36), 0, 0.36 + (foot - 0.36) / 2, 0); s.box(0.26, 0.1, 0.26, 0, 0.35, 0, { tile: 0.4, hex: BODY });
    s.box(0.3, 0.02, 0.42, 0, 0.35, 0.1, { tile: 0.4, hex: WORN }); a.box(0.2, 0.03, 0.03, 0, 0.35, 0.32, { hex: 0xa52a1c });
    
    for (const e of [-1, 1]) { u.box(0.66, 0.14, 0.03, 0, 0.08, e * 0.3, { tile: 0.5 }); u.box(0.03, 0.14, 0.6, e * 0.32, 0.08, 0, { tile: 0.5 }); }
    a.box(0.62, 0.1, 0.58, 0, 0.055, 0, { hex: GRAIN }); a.put(cylGeo(0.06, 0.26, 0.15, 8, 0.4), 0, 0.17, 0.02, { hex: GRAIN_LIT });
    a.put(cylGeo(0.02, 0.2, 0.05, 7, 0.4), 0.1, 0.028, 0.36, { hex: GRAIN }); a.put(cylGeo(0.02, 0.13, 0.035, 6, 0.4), -0.2, 0.02, 0.38, { hex: GRAIN });
    
    for (let i = 0; i < 9; i += 1) {
      const x = 0.1 + ((i * 7) % 5 - 2) * 0.012; const z = 0.345 + (i % 3) * 0.008;
      a.live('fall', [x, 0.34, z], i / 9, () => a.box(0.014, 0.02, 0.014, x, 0.34, z, { hex: GRAIN_LIT }), 0.29);
    }
    
    u.put(cylGeo(0.07, 0.07, ROOF - top + 0.02, 8, 0.5), 0, (ROOF + top - 0.02) / 2, -0.12); for (const y of [top + 0.02, ROOF - 0.03]) s.put(cylGeo(0.095, 0.095, 0.05, 8, 0.4), 0, y, -0.12, { hex: BODY });
    return group(s, u, a);
  },
};





export function lockerDoor(k, spec = {}, flat = undefined) {
  const { leaf, vent, handle } = LOCKER_DOOR; const n = pick(spec, 6); const z = leaf.d / 2; const t = 0.7;
  const p = heap(k.mat.lockerPaint || k.mat.steel); const a = heap(flat);
  p.box(leaf.w, leaf.h, leaf.d - 0.012, 0, 0, -0.006, { tile: t, hex: SHADE });
  for (const s of [-1, 1]) {
    p.box(0.05, leaf.h, 0.02, s * (leaf.w / 2 - 0.025), 0, z - 0.006, { tile: t, hex: WORN });
    p.box(leaf.w - 0.1, 0.05, 0.02, 0, s * (leaf.h / 2 - 0.025), z - 0.006, { tile: t, hex: WORN });
  }
  p.box(leaf.w - 0.1, 0.045, 0.02, 0, 0.36, z - 0.006, { tile: t, hex: WORN });
  p.box(leaf.w - 0.17, 0.86, 0.016, 0, -0.13, z - 0.008, { tile: t, hex: BODY });
  
  for (const y of [vent.y, -0.74]) {
    const vh = y > 0 ? vent.h : 0.2; const slats = Math.round(vh / 0.05);
    a.box(vent.w, vh, 0.006, vent.x, y, z - 0.008, { hex: 0x0b0c0c });
    for (let i = 0; i < slats; i += 1) p.box(vent.w, 0.03, 0.008, vent.x, y - vh / 2 + (i + 0.5) * (vh / slats), z + 0.002, { tile: t, rx: 0.6, hex: WORN });
  }
  rustFoot(-leaf.w / 2, leaf.w / 2, 8, n, (u, w, h) => a.box(w, h, 0.004, u, -leaf.h / 2 + h / 2, z + 0.006, { hex: RUST }));
  a.box(0.15, 0.065, 0.008, 0.02, 0.24, z + 0.004, { hex: METAL }); a.box(0.125, 0.045, 0.008, 0.02, 0.24, z + 0.007, { hex: PAPER }); a.box(0.08, 0.01, 0.004, 0.01, 0.243, z + 0.012, { hex: DARK });
  a.box(0.07, 0.26, 0.01, handle.x, handle.y, z + 0.005, { hex: 0x4a4e4e });
  a.box(handle.w, handle.h, 0.018, handle.x, handle.y, z + handle.d - 0.009, { hex: METAL }); a.box(0.02, 0.03, handle.d, handle.x, handle.y + handle.h / 2 - 0.02, z + handle.d / 2, { hex: METAL });
  
  if (n === 0) { a.box(0.2, 0.26, 0.004, 0.08, -0.12, z + 0.006, { rz: 0.09, hex: PAPER }); for (let i = 0; i < 5; i += 1) a.box(0.13 - (i % 3) * 0.02, 0.012, 0.003, 0.07, -0.05 - i * 0.034, z + 0.009, { rz: 0.09, hex: 0x54504a }); a.box(0.07, 0.03, 0.003, 0.07, 0.0, z + 0.011, { rz: -0.4, hex: 0xc79a2c }); }
  if (n === 1) for (let i = 0; i < 9; i += 1) a.box(0.008, 0.09, 0.003, -0.08 + i * 0.026, 0.02 - (i > 4 ? 0.13 : 0), z + 0.002, { rz: ((i * 5) % 3 - 1) * 0.08, hex: 0xd6d2c8 });   
  if (n === 2) { a.box(0.1, 0.42, 0.03, -leaf.w / 2 + 0.03, -0.42, z + 0.012, { rz: 0.07, hex: CLOTH }); a.box(0.105, 0.05, 0.034, -leaf.w / 2 + 0.018, -0.62, z + 0.012, { rz: 0.07, hex: 0x3f4550 }); }   
  if (n === 3) for (const [y, rz] of [[0.0, 0.5], [-0.2, -0.42]]) a.box(leaf.w - 0.12, 0.06, 0.004, 0.02, y, z + 0.008 + y * 0.01, { rz, hex: 0xc79a2c });   
  if (n === 4) { a.box(0.17, 0.045, 0.003, 0.07, -0.02, z + 0.003, { hex: 0xb83a2c }); a.box(0.045, 0.17, 0.003, 0.07, -0.02, z + 0.004, { hex: 0xb83a2c }); }
  if (n === 5) for (let i = 0; i < 4; i += 1) a.box(0.022, 0.34 - (i % 2) * 0.08, 0.003, 0.0 + i * 0.05, -0.2 + (i % 2) * 0.03, z + 0.002, { rz: -0.24, hex: 0x1c1a18 });   
  
  for (const e of [-1, 1]) { p.box(0.045, leaf.h, 0.014, e * (leaf.w / 2 - 0.023), 0, -z - 0.001, { tile: t, hex: WORN }); p.box(leaf.w - 0.09, 0.045, 0.014, 0, e * (leaf.h / 2 - 0.023), -z - 0.001, { tile: t, hex: WORN }); }
  p.box(leaf.w - 0.09, 0.05, 0.014, 0, -0.2, -z - 0.001, { tile: t, hex: WORN });
  a.box(0.2, 0.27, 0.01, 0.04, 0.5, -z - 0.002, { hex: 0x3a3e3e }); a.box(0.17, 0.24, 0.01, 0.04, 0.5, -z - 0.005, { hex: 0x8fa3a8 });
  a.box(0.14, 0.1, 0.004, -0.06, 0.16, -z - 0.002, { rz: 0.1, hex: PAPER }); a.box(0.11, 0.07, 0.004, -0.06, 0.16, -z - 0.004, { rz: 0.1, hex: 0x6d8a5a });
  return group(p, a);
}





export function hallFrame(k, span, high) {
  const s = heap(k.mat.steel); const y = heap(k.mat.stripes); const t = 0.5; const D = 0.24; const beam = 0.34; const under = high - beam;
  for (const e of [-1, 1]) {
    const z = e * (span / 2 - 0.11);
    s.box(0.03, under, 0.17, 0, under / 2, z, { tile: t, hex: SHADE });
    for (const f of [-1, 1]) {
      s.box(D, under, 0.028, 0, under / 2, z + f * 0.096, { tile: t, hex: BODY });
      for (const x of [-1, 1]) {
        s.box(0.016, under, 0.034, x * (D / 2 - 0.004), under / 2, z + f * 0.096, { tile: t, hex: WORN });      
        s.box(0.03, 0.03, 0.03, x * 0.15, 0.03, z + f * 0.13, { hex: WORN });                                    
      }
    }
    for (const h of [1.25, 2.05]) {
      s.box(D - 0.03, 0.025, 0.17, 0, h, z, { tile: t, hex: BODY });
      for (const x of [-1, 1]) s.box(0.034, 0.034, 0.02, x * 0.07, h - 0.09, z - e * 0.112, { hex: WORN });
    }
    s.box(0.36, 0.022, 0.32, 0, 0.011, z, { tile: t, hex: SHADE });
    y.box(D + 0.03, 0.62, 0.25, 0, 0.4, z, { tile: 0.7 }); for (const h of [0.08, 0.72]) s.box(D + 0.05, 0.03, 0.27, 0, h, z, { tile: t, hex: WORN });
    
    s.box(0.09, 0.05, 0.62, 0, under - 0.2, z - e * 0.31, { tile: t, rx: e * 0.72, hex: BODY }); s.box(0.03, 0.2, 0.2, 0, under - 0.1, z - e * 0.2, { tile: t, hex: SHADE });
  }
  s.box(0.03, beam, span, 0, high - beam / 2, 0, { tile: t, hex: SHADE });
  for (const h of [high - 0.016, under + 0.016]) s.box(0.26, 0.032, span, 0, h, 0, { tile: t, hex: BODY });
  for (const x of [-1, 1]) {
    s.box(0.016, 0.038, span, x * 0.127, under + 0.016, 0, { tile: t, hex: WORN });
    s.box(0.026, 0.026, span - 0.4, x * 0.06, high - 0.1, 0, { tile: 0.3, hex: DEEP });                            
  }
  const ribs = Math.max(2, Math.round(span / 0.9));
  for (let i = 1; i < ribs; i += 1) {
    const z = -span / 2 + (i * span) / ribs;
    s.box(0.24, beam - 0.06, 0.025, 0, high - beam / 2, z, { tile: t, hex: BODY });
    for (const x of [-1, 1]) for (const f of [-1, 1]) s.box(0.02, 0.034, 0.034, x * 0.026, high - 0.22, z + f * 0.08, { hex: WORN });
  }
  for (const x of [-1, 1]) y.box(0.012, 0.17, 1.1, x * 0.133, high - beam / 2 - 0.01, 0, { tile: 0.7 });            
  return group(s, y);
}
