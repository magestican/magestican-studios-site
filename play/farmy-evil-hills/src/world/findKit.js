







import * as THREE from 'three';
import { FIND } from '../../../../web-engine/horror/finds.js';
import { hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { boxGeo, cylGeo, heap } from './geo.js';
import { DARK, METAL, PAPER, roll, stand } from './roomKit.js';
import { glow } from './deckExtras.js';
import { deadBody } from './findBody.js';
import { pageMaterial, sheetGeo } from './findPage.js';

const HALF = Math.PI / 2; const RED = 0x6a120c; const WHITE = 0xffffff; const YELLOW = 0xd8a41c; const ICE = 0xbfe4f4;
const rnd = (n, k = 1) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };


const pool = (a, x, z, r, n = 5) => {
  a.put(cylGeo(r, r, 0.012, 11, 1), x, 0.008, z, { hex: RED });
  for (let i = 0; i < n; i += 1) { const t = i * 2.4; const q = r * (0.3 + rnd(i, 7) * 0.35); a.put(cylGeo(q, q, 0.012, 8, 1), x + Math.cos(t) * r * 0.95, 0.007, z + Math.sin(t) * r * 0.8, { hex: RED }); }
};

const runs = (a, x, y, w, len, z = 0.006) => { for (let i = 0; i < 5; i += 1) { const l = len * (0.35 + rnd(i, 3) * 0.65); a.box(0.05 + rnd(i, 4) * 0.05, l, 0.006, x - w / 2 + (i + 0.5) * (w / 5), y - l / 2, z, { hex: RED }); } };
const drum = (K, x, z, r = 0.29, h = 0.88, tint = WHITE) => {
  for (let i = 0; i < 3; i += 1) K.r.put(cylGeo(r, r, h / 3 - 0.02, 14, 0.6, { open: true }), x, h * (i + 0.5) / 3, z, { hex: tint });
  for (const y of [0.012, h / 3, (h * 2) / 3, h - 0.012]) K.r.put(cylGeo(r + 0.014, r + 0.014, 0.026, 14, 0.4), x, y, z, { hex: tint });
  K.s.put(cylGeo(r - 0.015, r - 0.015, 0.012, 14, 0.5), x, h + 0.004, z);
};

const onDrum = (K, id, x, z, y, r, k) => K.sheet(id, x, y, z + r + 0.012, { k });

const door = (K, w, h, hex, out = 0.1) => {
  for (const e of [-1, 1]) K.s.box(0.09, h + 0.09, out + 0.04, e * (w / 2 + 0.045), (h + 0.09) / 2, (out + 0.04) / 2);
  K.s.box(w + 0.18, 0.09, out + 0.04, 0, h + 0.045, (out + 0.04) / 2); K.s.box(w, h, out, 0, h / 2, out / 2, { hex, tile: 0.9 });
};


const boot = (a, x, y, z, ry, hex, tip = 0, toe = 0) => {
  const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(toe, ry, tip, 'YXZ')).setPosition(x, y, z);
  const put = (geo, py, pz, tint) => { geo.translate(0, py, pz); geo.applyMatrix4(turn); a.put(geo, 0, 0, 0, { hex: tint }); };
  put(boxGeo(0.14, 0.035, 0.38), 0.018, 0.05, 0x9a8458); put(boxGeo(0.125, 0.1, 0.24), 0.085, -0.01, hex); put(stand(0.045, 0.066, 0.075, 1.5, 8), 0.072, 0.145, hex);
  put(cylGeo(0.085, 0.066, 0.27, 9), 0.265, -0.06, hex); put(cylGeo(0.092, 0.09, 0.035, 9), 0.39, -0.06, 0x7a6a50); put(cylGeo(0.07, 0.07, 0.01, 9), 0.405, -0.06, 0x070504);
};
const bag = (K, x, y, z, ry, hex) => {   
  const { a } = K; const s = Math.sin(ry); const c = Math.cos(ry); const at = (u, v, o) => [x + u * c + o * s, y + v, z - u * s + o * c];
  a.box(0.44, 0.2, 0.22, ...at(0, 0.1, 0), { ry, hex }); a.box(0.4, 0.06, 0.15, ...at(0, 0.225, 0), { ry, hex }); a.box(0.446, 0.05, 0.226, ...at(0, 0.09, 0), { ry, hex: YELLOW });
  for (const e of [-1, 1]) { for (const u of [-0.09, 0.09]) a.box(0.022, 0.12, 0.012, ...at(u, 0.29, e * 0.05), { ry, hex: DARK }); a.box(0.2, 0.024, 0.014, ...at(0, 0.35, e * 0.05), { ry, hex: DARK }); }
};


export const FIND_KIT = Object.freeze({
  handlerNoArm(K) {   
    
    const yaw = -K.c * 1.47; const cx = -K.c * 0.08; const cz = 0.57; const e = K.c > 0 ? 0 : 1;   
    const u = e ? -0.34 : 0.34; const bx = cx + u * Math.cos(yaw) + 0.44 * Math.sin(yaw); const bz = cz - u * Math.sin(yaw) + 0.44 * Math.cos(yaw);
    K.man({ pose: 'lie', without: ['upperArm', 'foreArm', 'elbow', 'wrist', 'hand'].map((n) => n + e), wounds: 0.18, hair: [0.55, 0.45, 0.4] }, cx, cz, yaw);
    pool(K.a, bx, bz, 0.26); const gx = bx + K.c * 0.6; K.a.box(0.11, 0.025, 0.2, gx, 0.03, bz, { ry: 0.5, hex: 0xd8c04a });
    for (let i = 0; i < 4; i += 1) K.a.box(0.02, 0.022, 0.09, gx + 0.05 + i * 0.022, 0.03, bz + 0.12, { ry: 0.5 + i * 0.1, hex: 0xd8c04a });
    runs(K.a, -K.c * 0.3, 1.25, 0.6, 0.8);
  },
  burstCrates(K) {   
    const crate = (x, y, z, ry, n) => {
      const s = Math.sin(ry); const c = Math.cos(ry); const at = (u, v, o) => [x + u * c + o * s, y + v, z - u * s + o * c]; const W = 0.72; const H = 0.46; const D = 0.52; const T = 0xd8b884;
      K.a.box(W - 0.06, H - 0.06, 0.02, ...at(0, H / 2, -D / 2 + 0.03), { ry, hex: 0x120c08 });
      for (const v of [0.02, H - 0.02]) for (const o of [-D / 2, D / 2]) K.w.box(W, 0.05, 0.05, ...at(0, v, o), { ry, hex: T });
      for (const u of [-W / 2, W / 2]) for (const o of [-D / 2, D / 2]) K.w.box(0.05, H, 0.05, ...at(u, H / 2, o), { ry, hex: T });
      for (const u of [-W / 2, W / 2]) for (const v of [0.02, H - 0.02]) K.w.box(0.05, 0.05, D, ...at(u, v, 0), { ry, hex: T });
      K.w.box(W, 0.02, D, ...at(0, 0.02, 0), { ry, hex: 0x9a7c52 });
      for (let i = 0; i < 7; i += 1) {
        const u = -W / 2 + 0.09 + i * 0.09; const out = i > 1 && i < 6;
        if (!out) K.w.box(0.045, H, 0.018, ...at(u, H / 2, D / 2 + 0.02), { ry, hex: T });
        else for (const e of [-1, 1]) {   
          const l = 0.05 + rnd(i * 3 + e, n) * 0.17; K.w.box(0.045, l, 0.018, ...at(u, H / 2 + e * (H / 2 - l / 2), D / 2 + 0.05), { ry, rx: e * 0.4, rz: (rnd(i + e, n) - 0.5) * 0.3, hex: 0xf0d4a4 });
        }
      }
    };
    for (const [x, y, z, rz] of [[-0.3, 0.3, 0.68, 0.9], [0.52, 0.2, 0.66, -0.5], [0.24, 0.72, 0.64, 1.2]]) K.w.box(0.42, 0.045, 0.02, x, y, z, { rz, hex: 0xf0d4a4 });   
    crate(-0.42, 0, 0.36, 0.1, 1); crate(0.4, 0, 0.34, -0.12, 2); crate(0.36, 0.47, 0.32, 0.1, 3);
    for (let i = 0; i < 26; i += 1) K.a.box(0.06, 0.012, 0.022, -0.85 + rnd(i, 1) * 1.7, 0.012 + (i % 3) * 0.004, 0.62 + rnd(i, 2) * 0.55, { ry: i, hex: i % 4 ? 0xe8e0d0 : 0xa86a3a });
  },
  safetySign(K) {   
    K.s.box(1.46, 0.76, 0.03, 0, 1.72, 0.016); K.sheet('safety', 0, 1.72, 0.036); K.man({ pose: 'sit', wounds: 0.32, hair: [0.4, 0.34, 0.3] }, K.c * 0.05, 0.24, 0);
    pool(K.a, K.c * 0.3, 0.6, 0.26); runs(K.a, 0.1, 1.33, 0.5, 0.75);
  },
  fullTrough(K) {   
    for (const e of [-1, 1]) { K.s.box(1.7, 0.36, 0.03, 0, 0.32, 0.32 + e * 0.24, { rx: e * 0.3 }); K.s.box(0.04, 0.42, 0.56, e * 0.85, 0.27, 0.32); }
    K.s.box(1.7, 0.03, 0.4, 0, 0.14, 0.32);
    for (let i = 0; i < 6; i += 1) { const q = stand(0.05, 0.3, 0.22, 0.8, 10); K.a.put(q, -0.68 + i * 0.27, 0.53 + (i % 2) * 0.03, 0.32, { hex: i % 2 ? 0xe0b04c : 0xd49e3c }); }
    K.a.box(1.62, 0.03, 0.46, 0, 0.44, 0.32, { hex: 0xc8923a });
    for (let i = 0; i < 20; i += 1) K.a.box(0.025, 0.014, 0.02, -0.8 + rnd(i, 5) * 1.6, 0.012, 0.64 + rnd(i, 6) * 0.2, { ry: i, hex: 0xe0b04c });
    
    K.s.box(0.2, 1.5, 0.16, 0, 1.5, 0.09); K.s.box(0.26, 0.2, 0.22, 0, 0.82, 0.13, { rx: 0.3 });
  },
  handlerPecked(K) {   
    K.man({ pose: 'kneel', wounds: 0.42, hair: [0.7, 0.5, 0.35] }, K.c * 0.8, 0.4, K.c * (HALF + 0.12));
    pool(K.a, K.c * 0.55, 0.56, 0.36);
    for (let i = 0; i < 30; i += 1) K.a.box(0.08, 0.012, 0.03, -0.6 + rnd(i, 8) * 1.5, 0.022, 0.3 + rnd(i, 9) * 0.8, { ry: i * 1.3, hex: i % 5 ? 0xe8e0d0 : 0x8a1c12 });
  },
  drumP9(K) {   
    drum(K, 0.15 * K.c, 0.42, 0.31, 0.94, 0xffe08a); onDrum(K, 'drumP9', 0.15 * K.c, 0.42, 0.5, 0.31, 1.05);
    for (const x of [-0.62, 0.84]) for (const y of [0.55, 1.1]) K.s.box(0.05, 0.05, 0.1, x * K.c, y, 0.05);
    K.sheet('drumP9', 0.1 * K.c, 1.62, 0.02, { k: 1.5 });
    K.a.box(0.05, 0.04, 0.06, -0.62 * K.c, 1.3, 0.03, { hex: DARK }); for (const e of [0, 1]) K.a.live('hang', [-0.62 * K.c + e * 0.03, 1.28, 0.06], e, () => { K.a.box(0.12, 0.3, 0.03, (-0.62 + e * 0.03) * K.c, 1.12, 0.05 + e * 0.035, { hex: 0xd8481c }); for (let i = 0; i < 4; i += 1) K.a.box(0.022, 0.1, 0.026, (-0.62 + e * 0.03) * K.c - 0.045 + i * 0.03, 0.93, 0.05 + e * 0.035, { hex: 0xd8481c }); }, 0.12);
    return [0.1, 0.8];
  },
  muster(K) { K.w.box(1.76, 1.3, 0.05, 0, 1.6, 0.026, { hex: 0xc09a68 }); K.sheet('muster', 0, 1.6, 0.056); K.a.box(0.9, 0.04, 0.09, 0, 0.92, 0.07, { hex: 0x5a4028 }); for (const [x, h] of [[-0.2, 0xe8e4d2], [0.1, 0xd8452c]]) K.a.box(0.09, 0.02, 0.02, x, 0.95, 0.08, { hex: h }); },
  bentBars(K) {   
    K.a.box(1.5, 1.7, 0.012, 0, 1.05, 0.01, { hex: 0x070504 });
    for (const y of [0.2, 1.92]) K.s.box(1.66, 0.1, 0.1, 0, y, 0.05); for (const e of [-1, 1]) K.s.box(0.1, 1.82, 0.1, e * 0.78, 1.06, 0.05);
    for (let i = 0; i < 11; i += 1) {
      const x = -0.68 + i * 0.136; const near = Math.max(0, 1 - Math.abs(i - 5) / 3.6); const side = Math.sign(i - 5) * near * 0.26; const out = near * 0.24; let was = [x, 0.24, 0.06];
      for (let k = 1; k <= 8; k += 1) { const t = k / 8; const q = Math.sin(Math.PI * t); const p = [x + side * q, 0.24 + 1.64 * t, 0.06 + out * q]; K.bar(K.s, was, p, 0.036); was = p; if (i === 5 && k === 3) k = 6; }
    }
    for (let i = 0; i < 5; i += 1) K.a.box(0.02, 0.09, 0.02, -0.2 + i * 0.1, 0.75 + (i % 3) * 0.2, 0.3, { rz: i, hex: 0x4a3626 });
    runs(K.a, 0, 0.19, 0.7, 0.18, 0.11);
  },
  boots(K) {   
    const H = [0x3a2a1c, 0x2c3226, 0x4a3422, 0x242220]; const c = K.c;   
    
    const LIE = [[-0.5, 0.15, 0.36, 1.45, 0, -1.4], [0, 0.09, 0.42, 0.5, 1.5, 0], [0.42, 0.15, 0.36, -1.3, 0, -1.4], [0.74, 0.09, 0.32, -0.5, -1.5, 0],
      [-0.26, 0.29, 0.32, 1.6, 0.2, 0.5], [0.2, 0.28, 0.34, -1.5, -0.15, 0.3], [0, 0.52, 0.32, 1.3, 0, -1.2], [0.52, 0.38, 0.32, 1.5, 0.2, 1.1]];
    const STAND = [[-0.78, 0, 0.58, 1.05], [-0.58, 0, 0.68, 1.2], [0.5, 0, 0.68, -1.25], [0.72, 0, 0.58, -1.05]];
    [...LIE, ...STAND].forEach(([x, y, z, ry, tip = 0, toe = 0], i) => boot(K.a, x * c, y, z, ry * c, H[i % 4], tip * c, toe));
    for (const y of [0.35, 0.72, 1.08]) K.w.box(1.9, 0.13, 0.04, 0, y, 0.03, { hex: 0xb8925c }); for (const x of [-0.86, 0, 0.86]) K.w.box(0.1, 1.25, 0.05, x, 0.62, 0.05, { hex: 0xa07c4c });
    pool(K.a, 0.05 * K.c, 0.62, 0.3, 3);
  },
  plateNineC(K) {   
    for (const e of [-1, 1]) K.w.box(0.13, 2.36, 0.13, e * 0.69, 1.18, 0.2, { hex: 0x8a6a44 }); for (const y of [0.14, 1.72]) K.w.box(1.5, 0.12, 0.13, 0, y, 0.2, { hex: 0x8a6a44 });
    K.a.box(1.26, 1.5, 0.01, 0, 0.93, 0.16, { hex: 0x0b0704 });
    for (let i = 0; i < 6; i += 1) {   
      const x = -0.53 + i * 0.212; if (i === 0 || i === 5) { K.w.box(0.2, 1.5, 0.04, x, 0.93, 0.21, { hex: 0xb08a58 }); continue; }
      const l = 0.36 + rnd(i, 2) * 0.16; for (const e of [-1, 1]) K.w.box(0.19, l, 0.035, x, e > 0 ? 1.68 - l / 2 : 0.18 + l / 2, 0.3, { rx: e * 0.42, rz: (rnd(i, 3) - 0.5) * 0.2, hex: 0xc89c64 });
    }
    K.sheet('stallC', 0, 2.06, 0.275, { k: 1.62 }); K.w.box(1.4, 0.6, 0.05, 0, 2.06, 0.24, { hex: 0x6a4c2e });
    for (let i = 0; i < 12; i += 1) K.w.box(0.12 + rnd(i) * 0.3, 0.02, 0.05, -0.7 + rnd(i, 5) * 1.3, 0.014, 0.4 + rnd(i, 6) * 0.7, { ry: i * 1.7, hex: 0xd8b078 });
    return [0, 1.0];
  },
  chalkSmall(K) { K.w.box(1.6, 1.4, 0.05, 0, 1.5, 0.19, { hex: 0x4a3420 }); for (const y of [0.86, 2.14]) K.w.box(1.6, 0.1, 0.04, 0, y, 0.22, { hex: 0x8a6a44 }); K.sheet('chalkSmall', 0, 1.5, 0.22); return [0, 1.0]; },
  coveralls(K) {   
    K.s.box(1.5, 0.07, 0.07, 0, 2.3, 0.1); for (const x of [-0.6, 0.6]) K.s.box(0.05, 0.05, 0.1, x, 2.3, 0.05);
    for (const x of [-0.55, 0.55]) { K.a.box(0.022, 0.24, 0.022, x, 2.16, 0.12, { hex: METAL }); K.a.box(0.022, 0.022, 0.09, x, 2.05, 0.15, { hex: METAL }); K.a.box(0.022, 0.08, 0.022, x, 2.08, 0.19, { hex: METAL }); }
    K.a.box(0.03, 0.34, 0.03, 0, 2.12, 0.14, { hex: METAL }); K.a.box(0.03, 0.03, 0.12, 0, 1.96, 0.18, { hex: METAL }); K.a.box(0.03, 0.12, 0.03, 0, 2.0, 0.24, { hex: METAL });
    K.man({ pose: 'hang', head: false, without: ['hand', 'foot', 'foreArm', 'elbow', 'wrist'], wounds: 0.12, deep: 0.5 }, 0, 0.17, 0, 0.42); pool(K.a, 0, 0.3, 0.2, 3);
  },
  growthChart(K) { K.w.box(1.62, 1.26, 0.04, 0, 1.62, 0.02, { hex: 0xb08c5c }); K.sheet('growth', 0, 1.62, 0.045, { k: 1.5 }); for (const [x, y] of [[-0.68, 2.12], [0.68, 2.12]]) K.a.box(0.05, 0.05, 0.03, x, y, 0.06, { hex: 0xb02a1a }); },
  orderForty(K) {   
    K.w.box(0.86, 1.1, 0.03, 0, 1.72, 0.016, { hex: 0xa88450 }); K.sheet('order', 0, 1.72, 0.036, { k: 1.16 });
    for (const y of [0.05, 0.12]) K.w.box(1.36, 0.035, 0.62, 0, y, 0.36, { hex: 0xb8925c });
    for (let x = 0; x < 5; x += 1) for (let y = 0; y < 8; y += 1) { if (y > 5 && x > 2) continue; K.a.box(0.24, 0.075, 0.46, -0.52 + x * 0.26, 0.18 + y * 0.085, 0.36, { ry: (rnd(x, y) - 0.5) * 0.08, hex: y % 2 ? 0xc8702a : 0xa8561c }); K.a.box(0.07, 0.04, 0.006, -0.52 + x * 0.26, 0.18 + y * 0.085, 0.596, { hex: PAPER }); }
  },
  coldDoorKey(K) {   
    door(K, 1.25, 2.05, 0xdfe8ea); K.sheet('coldStore', 0, 1.62, 0.115, { k: 0.95 });
    K.a.box(1.62, 0.15, 0.06, 0, 1.12, 0.17, { hex: 0xb02a1a }); for (const e of [-1, 1]) K.a.box(0.09, 0.27, 0.11, e * 0.72, 1.12, 0.14, { hex: DARK });
    const x = -0.36 * K.c; K.a.box(0.2, 0.3, 0.05, x, 0.78, 0.12, { hex: DARK }); K.a.box(0.04, 0.05, 0.1, x, 0.8, 0.19, { hex: YELLOW }); K.a.box(0.025, 0.12, 0.1, x, 0.8, 0.26, { hex: YELLOW });
    K.a.live('hang', [x, 0.72, 0.27], 1, () => { K.a.box(0.012, 0.12, 0.012, x, 0.68, 0.27, { hex: METAL }); K.a.box(0.13, 0.17, 0.014, x, 0.54, 0.27, { hex: 0xb02a1a }); }, 0.3);
    for (let i = 0; i < 9; i += 1) K.a.box(0.03 + rnd(i) * 0.05, 0.1 + rnd(i, 2) * 0.2, 0.03, -0.58 + i * 0.145, 0.06 + rnd(i, 2) * 0.06, 0.12, { hex: ICE });
    return [0, 0.9];
  },
  frozenPeople(K) {   
    const back = glow(new THREE.PlaneGeometry(1.8, 1.2), 0x1c4a5c); back.position.set(0, 1.42, 0.014); K.lit(back);
    for (let i = 0; i < 10; i += 1) { const far = i < 5; const x = (far ? -0.62 : -0.74) + (i % 5) * 0.34 + rnd(i, 3) * 0.05; const m = K.man({ pose: 'stand', without: ['thigh', 'shin', 'knee', 'foot', 'hip'], deep: 0.12, basic: far ? 0x4a7c90 : 0x9cd0e2, dress: i % 4 === 1 ? 'nurse' : 'handler', hair: [0.5 + rnd(i) * 0.5, 0.5 + rnd(i) * 0.4, 0.5], wide: 0.86 + rnd(i, 5) * 0.12 }, x, far ? 0.05 : 0.085, 0, (far ? 0.18 : 0.02) + rnd(i, 6) * 0.1); m.userData.frozen = true; }
    for (const [x, y, w, h] of [[0, 2.08, 1.96, 0.14], [0, 0.42, 1.96, 0.86], [-0.94, 1.42, 0.12, 1.2], [0.94, 1.42, 0.12, 1.2]]) K.s.box(w, h, 0.17, x, y, 0.085, { hex: 0xdfe8ea });
    for (const x of [-0.3, 0.3]) K.s.box(0.035, 1.2, 0.05, x, 1.42, 0.15, { hex: 0xdfe8ea });
    
    for (let i = 0; i < 26; i += 1) { const e = i % 2 ? 1 : -1; const y = i % 4 < 2; const r = rnd(i, 2) * 0.34; K.a.box(0.05 + rnd(i) * 0.09, 0.05 + rnd(i, 4) * 0.08, 0.004, e * (0.86 - r), (y ? 1.98 : 0.88) - (y ? 1 : -1) * rnd(i, 3) * (0.34 - r), 0.15, { rz: i, hex: 0xe8f8ff }); }
    K.sheet('coldStore', 0, 0.55, 0.176, { k: 0.95 });
    return [0, 1.0, 0x9adcf4];
  },
  intercom(K) {   
    K.s.box(0.86, 1.1, 0.13, 0, 1.55, 0.065); K.a.box(0.78, 1.02, 0.012, 0, 1.55, 0.136, { hex: 0x2c3632 });
    for (let i = 0; i < 7; i += 1) K.a.box(0.5, 0.022, 0.02, 0, 1.3 - i * 0.045, 0.15, { hex: METAL });
    for (const e of [-1, 1]) { K.a.put(cylGeo(0.15, 0.15, 0.02, 16, 0.4), e * 0.19, 1.82, 0.15, { rx: HALF, hex: 0x0e1010 }); K.a.live('fan', [e * 0.19, 1.82, 0.165], e, () => { for (let i = 0; i < 3; i += 1) K.a.box(0.26, 0.04, 0.012, e * 0.19, 1.82, 0.165, { rz: i * Math.PI / 3, hex: 0xc8c4b4 }); }); }
    K.a.box(0.42, 0.012, 0.008, 0, 1.655, 0.155, { hex: 0x7a4a2a }); K.a.box(0.3, 0.09, 0.008, 0, 1.54, 0.146, { hex: PAPER });
    const red = glow(new THREE.CircleGeometry(0.045, 12), 0xff3a22); red.position.set(0.3, 1.52, 0.155); K.lit(red);
    const x = -0.5 * K.c; K.a.live('hang', [x, 1.2, 0.1], 2, () => { K.a.box(0.02, 0.56, 0.02, x, 0.94, 0.1, { hex: DARK }); K.a.box(0.07, 0.24, 0.06, x, 0.58, 0.1, { hex: 0x1a1a1c }); for (const e of [-1, 1]) K.a.box(0.09, 0.07, 0.1, x, 0.58 + e * 0.1, 0.12, { hex: 0x1a1a1c }); }, 0.14);
    K.a.box(0.2, 0.02, 0.02, x * 0.9, 1.2, 0.09, { hex: DARK });
    return [0, 0.95, 0xffb49c];
  },
  elevenNames(K) {   
    door(K, 1.25, 2.05, 0xbcd4dc, 0.08); K.sheet('inside', 0.08 * K.c, 1.42, 0.1, { k: 1.5 });
    for (let i = 0; i < 14; i += 1) K.a.box(0.012, 0.26 + rnd(i) * 0.3, 0.006, -0.52 * K.c + rnd(i, 2) * 0.24, 0.62 + (i % 4) * 0.28, 0.085, { rz: 0.12 * (rnd(i, 3) - 0.5), hex: i % 3 ? 0x5a6c74 : RED });
    for (let i = 0; i < 12; i += 1) K.a.box(0.04 + rnd(i, 7) * 0.06, 0.12 + rnd(i, 8) * 0.26, 0.05, -0.56 + i * 0.102, 2.0 - rnd(i, 8) * 0.1, 0.1, { hex: ICE });
    return [0, 0.95, 0xc4ecfa];
  },
  chalkArrow(K) {   
    K.a.box(1.8, 1.62, 0.02, 0, 1.55, 0.012, { hex: 0x1a2226 }); K.sheet('okaforChalk', 0, 2.02, 0.026, { k: 1.9 }); K.sheet('arrow', 0, 1.3, 0.026, { k: 1.55, flip: K.c > 0 });
    return [0, 0.9];
  },
  outgoingDrums(K) {
    K.a.box(1.86, 0.92, 0.02, 0, 1.72, 0.012, { hex: 0x1a2226 }); K.sheet('outgoing', 0, 1.72, 0.026, { k: 1.18 }); [-0.5, 0.1, 0.68].forEach((x, i) => { drum(K, x * K.c, 0.4 + (i % 2) * 0.05, 0.28, 0.86, 0xffe08a); onDrum(K, 'drumP9', x * K.c, 0.4 + (i % 2) * 0.05, 0.5, 0.28, 0.72); });
    for (let i = 0; i < 3; i += 1) K.w.box(1.85, 0.03, 0.1, 0.09 * K.c, 0.02, 0.2 + i * 0.24, { hex: 0xb8925c });
  },
  farmDrums(K) {
    [['farmKent', -0.55, 0], ['farmHellas', 0.08, 0], ['farmTycho', 0.68, 0], ['farmOrkney', -0.24, 1], ['farmLuna', 0.4, 1]].forEach(([id, x, up]) => {
      const r = 0.28; const y = up * 0.8; const h = 0.78; const X = x * K.c; const z = 0.4 - up * 0.04;
      K.r.put(cylGeo(r, r, h, 14, 0.6), X, y + h / 2, z, { hex: up ? 0xf4d890 : 0xffe08a }); for (const v of [0.02, h * 0.33, h * 0.66, h - 0.02]) K.r.put(cylGeo(r + 0.013, r + 0.013, 0.026, 14, 0.4), X, y + v, z, { hex: 0xe0b860 });
      K.sheet(id, X, y + 0.42, z + r + 0.014, { k: 1.12 });
    });
    return [0.1 * K.c, 1.0];
  },
  bloodTap(K) {   
    K.a.box(1.5, 1.5, 0.02, 0, 1.55, 0.2, { hex: 0xb8c4c0 }); for (const e of [-1, 1]) K.s.box(0.09, 2.2, 0.12, e * 0.72, 1.2, 0.2); K.s.box(1.5, 0.09, 0.12, 0, 2.26, 0.2);
    K.s.put(roll(0.7, 0.05, 0.05, 1, 1, 8), -0.32, 2.05, 0.26); K.s.box(0.12, 0.16, 0.12, 0.06, 2.0, 0.27); K.a.box(0.24, 0.04, 0.05, 0.06, 2.12, 0.29, { hex: 0xb02a1a });
    let was = [0.06, 1.94, 0.28]; for (const p of [[0.1, 1.6, 0.3], [0.22, 1.2, 0.3], [0.42, 1.05, 0.3], [0.56, 1.2, 0.29], [0.56, 1.5, 0.27]]) { K.bar(K.a, was, p, 0.06, 0x7a120c); was = p; }
    K.a.box(0.05, 0.22, 0.05, 0.56, 1.6, 0.27, { hex: METAL }); K.a.box(0.014, 0.2, 0.014, 0.56, 1.8, 0.27, { hex: 0xe8ecec });
    for (const e of [-1, 1]) K.a.box(0.06, 0.05, 0.05, e * 0.5, 1.72 - e * 0.1, 0.23, { hex: 0x6a4422 }); K.a.box(1.0, 0.07, 0.03, 0, 1.75, 0.235, { rz: -0.2, hex: 0x6a4422 });   
    runs(K.a, 0.08, 1.75, 0.5, 1.4, 0.214); K.a.put(stand(0.2, 0.15, 0.32, 0.7, 12), 0.1, 0.16, 0.2, { hex: 0xb8c0c0 }); K.a.put(stand(0.185, 0.185, 0.01, 0.7, 12), 0.1, 0.322, 0.2, { hex: 0x7a0c08 });
    return [0, 1.05];
  },
  ninePlates(K) { K.w.box(1.62, 1.12, 0.05, 0, 1.56, 0.2, { hex: 0x7a5834 }); K.sheet('plates', 0, 1.56, 0.23, { k: 0.92 }); return [0, 1.05]; },
  elevenBags(K) {   
    const H = [0x4a4c40, 0x525446, 0x5a5c4c, 0x40463c];
    [[-0.72, 0, 0.3], [-0.24, 0, 0.3], [0.24, 0, 0.3], [0.72, 0, 0.3], [-0.5, 0, 0.62], [0.02, 0, 0.62], [0.52, 0, 0.62], [-0.48, 0.24, 0.32], [0.02, 0.24, 0.32], [0.5, 0.24, 0.32], [0.04, 0.48, 0.32]].forEach(([x, y, z], i) => bag(K, x * K.c, y, z, (rnd(i, 4) - 0.5) * 0.24, H[i % 4]));
    K.sheet('job', 0.55 * K.c, 1.6, 0.012, { k: 1.4 });
  },
  elevenJobs(K) {   
    K.w.box(1.86, 1.24, 0.03, 0, 1.6, 0.016, { hex: 0xb08c5c });
    for (let i = 0; i < 11; i += 1) { const top = i < 6; const x = top ? -0.75 + i * 0.3 : -0.6 + (i - 6) * 0.3; const y = top ? 1.88 : 1.32; const rz = (rnd(i, 5) - 0.5) * 0.1; K.sheet('job', x, y, 0.036 + i * 0.001, { k: 0.94, rz }); K.a.box(0.024, 0.024, 0.02, x, y + 0.17, 0.05, { hex: 0xb02a1a }); }
  },
  contractorList(K) {   
    K.w.box(1.12, 1.24, 0.03, 0, 1.76, 0.016, { hex: 0xa88450 }); K.sheet('contractors', 0, 1.76, 0.036, { k: 1.04 });
    for (const [y, w, d] of [[0.94, 1.3, 0.3], [0.78, 1.05, 0.26], [0.62, 0.8, 0.22]]) K.s.box(w, 0.17, d, 0, y, d / 2); K.s.box(0.5, 0.4, 0.18, 0, 0.34, 0.09); K.a.box(1.2, 0.012, 0.22, 0, 1.03, 0.15, { hex: 0x1a0604 }); runs(K.a, 0, 1.0, 0.8, 0.7, 0.31);
    boot(K.a, 0.3 * K.c, 1.04, 0.16, 1.9, 0x5a3c22, 0.9);
  },
  chairDoor(K) {   
    door(K, 1.1, 2.05, 0xffffff, 0.07);
    for (let i = 0; i < 5; i += 1) { const x = -0.3 + (i % 3) * 0.3; const y = 0.75 + Math.floor(i / 2) * 0.42; K.s.put(stand(0.02, 0.19, 0.09, 1, 9), x, y, 0.1, { rx: HALF, hex: 0x7c8682 }); }
    K.a.box(0.2, 0.035, 0.05, 0.36 * K.c, 1.02, 0.13, { hex: METAL });
    const W = 0xe4e6da; const x0 = 0.28 * K.c; const lean = -0.42;   
    const at = (u, v, o) => [x0 + u, 0.05 + v * Math.cos(lean) - o * Math.sin(-lean) + 0.0, 0.62 + v * Math.sin(lean) + o * Math.cos(lean)];
    for (const u of [-0.2, 0.2]) { K.a.box(0.04, 0.46, 0.04, ...at(u, 0.23, 0.2), { rx: lean, hex: W }); K.a.box(0.04, 1.0, 0.04, ...at(u, 0.5, -0.2), { rx: lean, hex: W }); }
    K.a.box(0.46, 0.05, 0.46, ...at(0, 0.47, 0), { rx: lean, hex: 0xb8c8c0 }); for (const v of [0.68, 0.82, 0.96]) K.a.box(0.42, 0.08, 0.03, ...at(0, v, -0.2), { rx: lean, hex: W });
    return [0, 1.0];
  },
  tally(K) {   
    K.s.box(1.9, 1.36, 0.02, 0, 1.46, 0.012, { hex: 0x5c6464 }); K.sheet('marks', 0, 1.46, 0.026, { k: 1.22 });
    K.a.put(roll(0.9, 0.13, 0.13, 1, 1, 10), 0.35 * K.c, 0.13, 0.2, { hex: 0x9cb0a8 }); for (const e of [-0.25, 0.25]) K.a.put(roll(0.04, 0.137, 0.137, 1, 1, 10), 0.35 * K.c + e, 0.13, 0.2, { hex: DARK });
    for (let i = 0; i < 5; i += 1) K.a.put(cylGeo(0.045, 0.045, 0.12, 9, 0.3), (-0.3 - i * 0.12) * K.c, i === 3 ? 0.045 : 0.06, 0.14 + (i % 2) * 0.06, { rz: i === 3 ? HALF : 0, hex: i % 2 ? 0xc8ccc4 : 0xb86a3a });
  },
  nurseBag(K) {   
    const x = 0.1 * K.c; K.w.box(0.72, 0.36, 0.42, x, 0.18, 0.28, { hex: 0xb8925c });
    K.a.box(0.6, 0.34, 0.26, x, 0.55, 0.28, { hex: 0xe8eae0 }); K.a.box(0.56, 0.02, 0.22, x, 0.725, 0.28, { hex: 0x1a1a18 }); for (const e of [-1, 1]) K.a.box(0.56, 0.12, 0.02, x, 0.76, 0.28 + e * 0.15, { rx: e * 0.5, hex: 0xe8eae0 });
    K.a.box(0.2, 0.065, 0.01, x, 0.56, 0.415, { hex: 0xc02a1c }); K.a.box(0.065, 0.2, 0.01, x, 0.56, 0.415, { hex: 0xc02a1c });
    const k = x - 0.42 * K.c; K.s.box(0.05, 0.05, 0.1, k, 1.62, 0.05); K.a.live('hang', [k, 1.6, 0.1], 3, () => { K.a.box(0.012, 0.14, 0.012, k, 1.53, 0.1, { hex: METAL }); K.a.box(0.15, 0.32, 0.06, k, 1.3, 0.1, { hex: 0xf0b818 }); K.a.box(0.11, 0.05, 0.064, k, 1.36, 0.1, { hex: DARK }); K.a.box(0.03, 0.22, 0.016, k + 0.02, 1.04, 0.1, { hex: 0xd8dcd8 }); K.a.box(0.07, 0.03, 0.016, k + 0.04, 0.96, 0.1, { hex: 0xd8dcd8 }); K.a.box(0.06, 0.03, 0.016, k + 0.035, 1.02, 0.1, { hex: 0xd8dcd8 }); }, 0.2);
    for (let i = 0; i < 4; i += 1) K.a.put(roll(0.08, 0.05, 0.05, 1, 1, 9), x + (0.5 + i * 0.09) * K.c, 0.05, 0.34 + (i % 2) * 0.12, { ry: i, hex: 0xf0f0e6 });
    return [x, 0.9];
  },
  okafor(K) {   
    const cold = glow(new THREE.PlaneGeometry(0.62, 1.96), 0x9cc8dc, 0.8); cold.position.set(0.1 * K.c, 1.0, 0.012); K.lit(cold);
    K.s.box(1.7, 0.16, 0.16, 0, 2.08, 0.08); for (const e of [-1, 1]) { K.s.box(0.12, 2.0, 0.16, e * 0.82, 1.0, 0.08); }
    for (const [x, w] of [[-0.49, 0.56], [0.6, 0.34]]) { K.s.box(w, 1.98, 0.09, x * K.c, 1.0, 0.07, { hex: 0xb8c4c4 }); for (let i = 0; i < 9; i += 1) K.a.box(w, 0.09, 0.006, x * K.c, 0.28 + i * 0.2, 0.118, { rz: 0, hex: i % 2 ? DARK : YELLOW }); }
    K.man({ pose: 'sit', dress: 'nurse', skin: [0.52, 0.38, 0.32], hair: [0.2, 0.17, 0.16], wide: 0.86, wounds: 0.05 }, 0.1 * K.c, 0.26, 0);
    return [0, 1.0, 0xcfe8f4];
  },
  deliverySheet(K) { K.w.box(1.12, 1.42, 0.03, 0, 1.5, 0.016, { hex: 0xa88450 }); K.sheet('delivery', 0, 1.48, 0.036, { k: 1.25 }); K.s.box(0.3, 0.07, 0.03, 0, 2.18, 0.045); K.a.live('hang', [0.62 * K.c, 1.9, 0.05], 1, () => { K.a.box(0.008, 0.5, 0.008, 0.62 * K.c, 1.65, 0.05, { hex: PAPER }); K.a.box(0.02, 0.16, 0.02, 0.62 * K.c, 1.34, 0.05, { hex: 0xb02a1a }); }, 0.2); },
  drumHome(K) {   
    const x = 0.1 * K.c; const r = 0.31; const h = 0.92; drum(K, x, 0.42, r, h, 0xffe08a); onDrum(K, 'farmLuna', x, 0.42, 0.5, r, 1.3);
    K.a.put(cylGeo(r - 0.03, r - 0.03, 0.014, 14, 0.5), x, h + 0.012, 0.42, { hex: 0xe0b04c }); K.a.put(stand(0.05, 0.2, 0.08, 0.9, 10), x, h + 0.05, 0.4, { hex: 0xecc060 });
    K.s.put(cylGeo(r + 0.012, r + 0.012, 0.022, 16, 0.5), x - 0.44 * K.c, 0.32, 0.22, { rx: HALF - 0.24 }); K.s.put(cylGeo(0.06, 0.045, 0.12, 9, 0.3), x + 0.1, h + 0.1, 0.46, { rz: 1.1 });
    K.sheet('farmLuna', x, 1.62, 0.014, { k: 2.4 });
    for (let i = 0; i < 18; i += 1) K.a.box(0.024, 0.014, 0.02, x - 0.4 + rnd(i, 5) * 0.8, 0.012, 0.76 + rnd(i, 6) * 0.2, { ry: i, hex: 0xe0b04c });
    return [x, 0.9];
  },
  oldStall(K) {   
    for (const e of [-1, 1]) { K.w.box(0.18, 2.42, 0.2, e * 0.7, 1.22, 0.2, { hex: 0x8a6a48 }); K.a.box(0.26, 0.36, 0.26, e * 0.7, 0.18, 0.17, { hex: 0x7c7a70 }); }
    K.w.box(1.62, 0.26, 0.2, 0, 2.44, 0.2, { hex: 0x7c5c3c }); K.a.box(1.24, 1.2, 0.02, 0, 1.72, 0.12, { hex: 0x080504 });
    for (let i = 0; i < 5; i += 1) K.w.box(0.24, 1.1 - (i % 3) * 0.05, 0.06, -0.496 + i * 0.248, 0.58, 0.2, { rz: (rnd(i, 3) - 0.5) * 0.04, hex: i % 2 ? 0x9c7c56 : 0x86663f });
    for (const y of [0.3, 0.95]) K.w.box(1.24, 0.12, 0.05, 0, y, 0.25, { hex: 0x6a4c2e });
    K.w.box(1.34, 0.6, 0.04, 0, 1.98, 0.24, { hex: 0x5a4026 }); K.sheet('stallNine', 0, 1.98, 0.265, { k: 1.42 });
    for (let i = 0; i < 9; i += 1) K.a.put(roll(0.3 + rnd(i) * 0.3, 0.03, 0.02, 1, 1, 5), -0.6 + i * 0.14, 0.03, 0.2 + rnd(i, 2) * 0.08, { ry: rnd(i, 4) * 0.6 - 0.3, hex: 0xc8a050 });
    return [0, 1.05];
  },
  letterDesk(K) {   
    K.w.box(1.3, 0.06, 0.28, 0, 0.84, 0.15, { hex: 0x9c7448 }); for (const e of [-1, 1]) { K.w.box(0.07, 0.82, 0.24, e * 0.6, 0.41, 0.14, { hex: 0x7c5834 }); } K.w.box(1.14, 0.16, 0.03, 0, 0.73, 0.27, { hex: 0x86603a }); K.a.box(0.14, 0.03, 0.02, 0, 0.73, 0.292, { hex: 0xc8a050 });
    K.a.box(0.95, 1.18, 0.03, 0, 1.5, 0.2, { hex: 0x3a2a1c }); K.sheet('letter', 0, 1.5, 0.222, { k: 2.1 });
    K.a.box(0.02, 0.02, 0.16, 0.2, 0.885, 0.2, { ry: 0.9, hex: 0x1a1a1c }); K.a.put(cylGeo(0.05, 0.06, 0.03, 10, 0.3), -0.5, 0.885, 0.16, { hex: 0x2c4a3c }); K.a.box(0.02, 0.24, 0.02, -0.5, 1.0, 0.13, { hex: 0xc8a050 });
    const shade = glow(cylGeo(0.05, 0.1, 0.1, 10, 0.3), 0xbfe89c); shade.position.set(-0.5, 1.15, 0.16); K.lit(shade);
    return [0, 1.0];
  },
});



const LAMP = Object.freeze({ y: 2.42, out: 0.42, colour: 0xffe4bc, radius: 1.7, cutoff: 3.2 });

const STRONG = Object.freeze({ stock: 3.6, processing: 8, dark: 5.5 });

const BACK = Object.freeze([Math.sin(FIND.turn), -Math.cos(FIND.turn)]);
const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const UP = new THREE.Vector3(0, 1, 0); const V = new THREE.Vector3(); const ONE = new THREE.Vector3(1, 1, 1);





export function hangFinds(spots, kit, flat, parent, man = null) {
  const lights = []; const page = pageMaterial();
  for (const s of spots) {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw; g.userData.find = s.id; parent.add(g);
    const H = { s: heap(kit.mat.steel), a: heap(flat), w: heap(kit.mat.wood), r: heap(kit.mat.rust), p: heap(page) }; const glass = [];
    const K = {
      ...H, c: s.c,
      sheet: (id, x, y, z, { k = 1, ry = 0, rz = 0, flip = false } = {}) => H.p.put(sheetGeo(id, k, flip), x, y, z, { ry, rz }),
      bar: (to, a, b, w, hex = null) => { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V.length(); const q = boxGeo(w, L * 1.06, w, 0.4); q.applyMatrix4(M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q.setFromUnitVectors(UP, V.normalize()), ONE)); to.put(q, 0, 0, 0, { hex }); },
      man: (o, x, z, yaw, y = 0) => { const b = man ? deadBody(man, o) : new THREE.Group(); b.position.set(x, y, z); b.rotation.y = yaw; g.add(b); return b; },
      lit: (m) => { m.userData.noBake = true; glass.push(m); g.add(m); },
    };
    const [lx = 0, out = 0.75, colour = LAMP.colour] = FIND_KIT[s.name](K) || [];
    const over = s.hall ? 0.62 : LAMP.out; const from = s.hall ? 0.15 : 0;
    if (s.hall) {   
      for (const y of [1.0, 2.0]) K.bar(H.s, [-0.68, y, 0.16], [-0.68 + BACK[0] * 0.92, y, 0.16 + BACK[1] * 0.92], 0.07);
      H.s.box(0.05, 0.6, 0.05, lx, LAMP.y - 0.17, 0.15);
    }
    H.a.box(0.03, 0.03, over - from, lx, LAMP.y + 0.1, (over + from) / 2, { hex: DARK }); H.a.put(cylGeo(0.035, 0.12, 0.12, 9, 0.3), lx, LAMP.y + 0.04, over, { hex: 0x3a4640 });
    const bulb = glow(new THREE.CircleGeometry(0.1, 10), colour); bulb.rotation.x = HALF; bulb.position.set(lx, LAMP.y - 0.018, over); K.lit(bulb);
    for (const h of Object.values(H)) { const m = h.mesh(); if (m.geometry.attributes.position.count) g.add(m); }
    const sn = Math.sin(s.yaw); const cs = Math.cos(s.yaw);
    lights.push({ x: s.x + lx * cs + out * sn, y: 2.1, z: s.z - lx * sn + out * cs, colour: hexRgb(colour), intensity: STRONG[kit.arch?.name] || STRONG.stock, radius: LAMP.radius, cutoff: LAMP.cutoff, kind: 'prop', battery: true, mark: s.id, glass: glass.map((m) => m.material) });
  }
  return lights;
}
