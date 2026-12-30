






















































import {
  createSheet, palette, fill, shade, stitches, seam, rivet, patch, blit, set, get, atlas,
  speckle, quantise, mulberry32, valueNoise,
} from '../../ps1/texturePaint.mjs';
import { paintMaterial } from '../../ps1/materials.mjs';

export const XANDER_PARTS = Object.freeze({
  torso: [128, 64], pelvis: [64, 40], leg: [32, 96], sleeve: [32, 48], trap: [48, 24],
  boot: [48, 32], cuff: [24, 16], hand: [24, 24], skin: [32, 32], hair: [48, 32],
});






const FIELD = Object.freeze({
  torso: () => palette('plaid').by.red, sleeve: () => palette('plaid').by.red, trap: () => palette('plaid').by.red,
  pelvis: () => palette('denim').by.base, leg: () => palette('denim').by.base,
  boot: () => palette('leather').by.base, cuff: () => palette('leather').by.base,
  hand: () => palette('skin').by.lit, skin: () => palette('skin').by.lit,
  hair: () => palette('hair').by.base,
});





























export function xanderPlaid(w, h, seed, { period = 16, offset = [0, 0] } = {}) {
  const P = palette('plaid'); const B = P.by; const s = createSheet(w, h);
  const q = period / 16;
  const n = (k) => Math.max(1, Math.round(k * q));
  const sett = [[B.dark, n(2)], [B.red, n(6)], [B.mustard, n(1)], [B.red, n(6)], [B.redLit, n(1)]];
  const seq = [];
  for (const [c, k] of sett) for (let i = 0; i < k; i += 1) seq.push(c);
  const L = seq.length;
  const at = (i) => seq[((i % L) + L) % L];
  const is = (c, stop) => c[0] === stop[0] && c[1] === stop[1] && c[2] === stop[2];
  const cross = (a, b) => {
    const da = is(a, B.dark); const db = is(b, B.dark);
    if (da && db) return B.black;
    if (da || db) return B.dark;
    const ma = is(a, B.mustard); const mb = is(b, B.mustard);
    if (ma && mb) return B.mustardLit;
    if (ma || mb) return B.mustard;
    if (is(a, B.redLit) || is(b, B.redLit)) return B.redLit;
    return B.red;
  };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) set(s, x, y, cross(at(x + offset[0]), at(y + offset[1])));
  }
  
  return quantise(s, P);
}








const bump = (d, r) => Math.max(0, 1 - (d / r) ** 2);

const fromFront = (x, W) => Math.min(x + 0.5, W - x - 0.5);


function drift(x, y, W, seed, { round = 1.1, along = 0.07 } = {}) {
  const a = (x / W) * Math.PI * 2;
  return valueNoise(40 + round * Math.cos(a), y * along, seed) + valueNoise(80 + round * Math.sin(a), y * along + 31, seed + 5) - 1;
}


export function foldAt(x, y, W, folds) {
  let deep = 0; let lit = 0;
  for (const [x0, y0, x1, y1, depth, width] of folds) {
    const dx = x1 - x0; const dy = y1 - y0; const L = dx * dx + dy * dy || 1;
    for (const q of [x - W, x, x + W]) {
      const t = Math.max(0, Math.min(1, ((q - x0) * dx + (y - y0) * dy) / L));
      const ex = q - x0 - t * dx; const ey = y - y0 - t * dy; const ease = 1 - 0.6 * Math.abs(t * 2 - 1);   
      deep = Math.max(deep, depth * ease * (1 - Math.hypot(ex, ey) / width));
      lit = Math.max(lit, depth * 0.45 * ease * (1 - Math.hypot(ex, ey + width) / width));
    }
  }
  return deep > 0.05 ? -deep : lit;
}

const WASH = ['dark', 'deep', 'shadow', 'half', 'base', 'worn', 'lit'];

export function wornDenim(W, H, { seed = 1, wash = () => 0, folds = [] } = {}) {
  const D = palette('denim').by; const s = createSheet(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const v = 4 + drift(x, y, W, seed) * 0.9 + wash(x, y) + 1.5 * foldAt(x, y, W, folds) + ((x + y) % 3 === 0 ? -0.62 : 0.2);
      set(s, x, y, D[WASH[Math.max(0, Math.min(6, Math.round(v)))]]);
    }
  }
  return s;
}

const TAN = ['deep', 'shadow', 'half', 'base', 'worn', 'lit'];

function hide(W, H, { seed = 1, wash = () => 0, folds = [], wrap = W } = {}) {
  const L = palette('leather').by; const s = createSheet(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const v = 3 + drift(x, y, wrap, seed, { along: 0.12 }) * 0.8 + wash(x, y) + foldAt(x, y, wrap, folds);
      set(s, x, y, L[TAN[Math.max(0, Math.min(5, Math.round(v)))]]);
    }
  }
  return s;
}


export function rumple(s, { seed = 1, folds = [], wash = () => 0 } = {}) {
  const B = palette('plaid').by; const W = s.width; const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  const down = [[B.redLit, B.red], [B.red, B.redMid], [B.mustardLit, B.mustard], [B.mustard, B.mustardDim]];
  for (let y = 0; y < s.height; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const v = drift(x, y, W, seed) * 0.7 + foldAt(x, y, W, folds) + wash(x, y); const c = get(s, x, y);
      let to = null;
      if (v < -1.5 && (same(c, B.red) || same(c, B.redLit))) to = B.dark;
      else if (v < -0.42) to = (down.find(([a]) => same(a, c)) || [])[1];
      else if (v > 0.5 && same(c, B.red)) to = B.redLit;
      if (to) set(s, x, y, to);
    }
  }
  return s;
}






export function dirty(s, much, { seed = 1, wrap = s.width, thick = 0.42 } = {}) {
  const L = palette('leather').by;
  const damp = new Map([['denim', WASH], ['leather', TAN]].flatMap(([n, tones]) => tones.map((t, i) => [palette(n).by[t].slice(0, 3).join(), palette(n).by[tones[Math.max(n === 'denim' ? 1 : 0, i - 2)]]])));
  for (let y = 0; y < s.height; y += 1) {
    for (let x = 0; x < s.width; x += 1) {
      const m = much(x, y); if (m <= 0) continue;
      const v = m + drift(x, y, wrap, seed + 60, { round: 2.4, along: 0.22 }) * 0.5 - 0.5;
      if (v <= 0) continue;
      const to = v > thick && y > s.height * 0.8 ? L.deep : damp.get(get(s, x, y).slice(0, 3).join());
      if (to) set(s, x, y, to);
    }
  }
  return s;
}


function denimInto(s, denim, x, y, w, h) {
  return blit(s, denim, x, y, { x: x % denim.width, y: y % denim.height, w, h });
}




function torsoPanel(seed) {
  const [W, H] = XANDER_PARTS.torso;
  const D = palette('denim').by; const L = palette('leather').by;
  const BR = palette('brass').by;
  
  const s = rumple(xanderPlaid(W, H, seed), { seed: seed + 40, folds: [
    [30, 46, 26, 34, 1.2, 3], [36, 46, 39, 30, 1.3, 3], [92, 46, 89, 30, 1.3, 3], [98, 46, 102, 34, 1.2, 3],
    [58, 46, 56, 36, 1.1, 3], [70, 46, 73, 35, 1.1, 3], [40, 12, 47, 22, 1.2, 3], [88, 12, 81, 22, 1.2, 3], [8, 25, 20, 18, 0.9, 3], [120, 25, 108, 18, 0.9, 3],
  ], wash: (x, y) => -0.5 * bump(y - 48, 9) });
  
  const denim = wornDenim(128, 64, { seed: seed + 2, wash: (x, y) => 0.8 * bump(fromFront(x, 128), 16) * bump(y - 40, 16) - 0.7 * bump(y - 49, 4)
    + 1.4 * bump(fromFront(x, 128), 28) * bump(y - 66, 14) });
  const leather = paintMaterial('leather', { size: 128, seed: seed + 3 });

  
  const WAIST = 48;
  
  
  
  
  const BIB_TOP = 28; const BIB_W = 24;
  const SW = 5;                         

  
  denimInto(s, denim, 0, WAIST, W, H - WAIST);
  
  denimInto(s, denim, 0, BIB_TOP, BIB_W, H - BIB_TOP);
  denimInto(s, denim, W - BIB_W, BIB_TOP, BIB_W, H - BIB_TOP);
  
  
  seam(s, { from: [0, BIB_TOP], to: [BIB_W - 1, BIB_TOP], dark: D.dark, light: D.lit });
  seam(s, { from: [W - BIB_W, BIB_TOP], to: [W - 1, BIB_TOP], dark: D.dark, light: D.lit });
  seam(s, { from: [BIB_W - 1, BIB_TOP], to: [BIB_W - 1, WAIST - 1], dark: D.dark });
  seam(s, { from: [W - BIB_W, BIB_TOP], to: [W - BIB_W, WAIST - 1], dark: D.dark });
  
  
  
  
  
  
  
  
  
  
  seam(s, { from: [BIB_W - 3, BIB_TOP + 2], to: [BIB_W - 3, WAIST - 3], dark: D.worn });
  seam(s, { from: [W - BIB_W + 2, BIB_TOP + 2], to: [W - BIB_W + 2, WAIST - 3], dark: D.worn });
  
  
  
  const PY = 33; const PH = 9; const PW = 6;
  fill(s, D.shadow, { x: 0, y: PY, w: PW, h: PH }); fill(s, D.shadow, { x: W - PW, y: PY, w: PW, h: PH });
  for (let x = 0; x < PW; x += 1) {
    set(s, x, PY, D.lit); set(s, W - 1 - x, PY, D.lit);
    set(s, x, PY + PH - 1, D.dark); set(s, W - 1 - x, PY + PH - 1, D.dark);
  }
  for (let y = PY; y < PY + PH; y += 1) { set(s, PW - 1, y, D.dark); set(s, W - PW, y, D.lit); }
  
  
  for (const x0 of [BIB_W - SW - 1, W - BIB_W + 1]) {
    denimInto(s, denim, x0, 0, SW, BIB_TOP);
    seam(s, { from: [x0, 0], to: [x0, BIB_TOP - 1], dark: D.dark });
    seam(s, { from: [x0 + SW - 1, 0], to: [x0 + SW - 1, BIB_TOP - 1], dark: D.dark, light: D.lit });
    patch(s, { rect: { x: x0 - 1, y: BIB_TOP - 3, w: SW + 2, h: 5 }, colour: BR.base, light: BR.hi, dark: BR.dark });
    set(s, x0 + 1, BIB_TOP - 1, BR.dark); set(s, x0 + 2, BIB_TOP - 1, BR.dark); set(s, x0 + 3, BIB_TOP - 1, BR.dark);
  }
  
  
  for (const x0 of [50, 73]) {
    denimInto(s, denim, x0, 0, SW, WAIST);
    seam(s, { from: [x0, 0], to: [x0, WAIST - 1], dark: D.dark });
    seam(s, { from: [x0 + SW - 1, 0], to: [x0 + SW - 1, WAIST - 1], dark: D.dark, light: D.lit });
  }
  
  
  for (const x0 of [50, 67]) {
    patch(s, { rect: { x: x0, y: WAIST + 5, w: 11, h: 10 }, colour: D.base, light: D.lit, dark: D.dark });
    seam(s, { from: [x0 + 1, WAIST + 7], to: [x0 + 9, WAIST + 7], dark: D.shadow });
  }
  seam(s, { from: [64, WAIST + 2], to: [64, H - 1], dark: D.deep });
  
  
  
  
  blit(s, leather, 0, WAIST - 2, { x: 0, y: 40, w: W, h: 4 });
  fill(s, L.hi, { x: 0, y: WAIST - 2, w: W, h: 1 });
  fill(s, L.deep, { x: 0, y: WAIST + 1, w: W, h: 1 });
  
  seam(s, { from: [0, WAIST + 3], to: [W - 1, WAIST + 3], dark: D.shadow });
  for (const x of [14, 38, 62, 88, 112]) { fill(s, D.half, { x, y: WAIST - 2, w: 3, h: 5 }); fill(s, D.deep, { x: x + 2, y: WAIST - 2, w: 1, h: 5 }); }
  
  return dirty(s, (x, y) => (y > BIB_TOP + 3 && y < WAIST - 3 && (x < BIB_W - 3 || x >= W - BIB_W + 3)
    ? Math.max(0.85 * bump(x - 13, 10) * bump(y - 42, 10), 0.8 * bump(x - 112, 9) * bump(y - 40, 9)) : 0), { seed: seed + 41, thick: 9 });
}




function pelvisPanel(seed) {
  const [W, H] = XANDER_PARTS.pelvis;          
  const D = palette('denim').by;
  
  const s = wornDenim(W, H, { seed: seed + 4, wash: (x, y) => 0.7 * bump(x - 32, 15) * bump(y - 14, 14) + 1.7 * bump(fromFront(x, W), 15) * bump(y - 20, 34), folds: [
    [3, 30, 13, 16, 1.4, 3], [61, 30, 51, 16, 1.4, 3], [4, 36, 14, 27, 1.2, 2.5], [60, 36, 50, 27, 1.2, 2.5], [28, 34, 19, 24, 1.3, 3], [36, 34, 45, 24, 1.3, 3],
  ] });
  
  
  seam(s, { from: [0, 0], to: [0, H - 1], dark: D.deep });
  seam(s, { from: [2, 1], to: [2, H - 8], dark: D.worn });
  
  seam(s, { from: [32, 0], to: [32, H - 1], dark: D.deep });
  
  for (const x of [16, 48]) seam(s, { from: [x, 0], to: [x, H - 1], dark: D.deep });
  return s;
}




function legPanel(seed) {
  const [W, H] = XANDER_PARTS.leg;             
  const D = palette('denim').by;
  
  
  
  const s = wornDenim(W, H, { seed: seed + 5,
    wash: (x, y) => 1.6 * bump(fromFront(x, W), 8) * bump(y - 26, 26) + 1.9 * bump(fromFront(x, W), 8) * bump(y - 48, 9) + 0.6 * bump(x - 16, 7) * bump(y - 70, 16),
    folds: [
      [2, 6, 10, 15, 1.3, 3], [30, 5, 22, 13, 1.3, 3],
      [10, 45, 22, 47, 1.8, 2.5], [11, 52, 21, 50, 1.6, 2.5], [6, 40, 12, 44, 1.3, 2.5], [26, 40, 20, 44, 1.3, 2.5], [5, 57, 12, 53, 1.3, 2.5], [27, 57, 20, 53, 1.3, 2.5],
      [2, 82, 15, 79, 1.5, 2.5], [17, 86, 31, 82, 1.6, 2.5], [0, 89, 13, 87, 1.5, 2.2], [20, 77, 29, 75, 1.1, 2.5],
    ] });
  
  for (const x of [8, 24]) seam(s, { from: [x, 0], to: [x, H - 1], dark: D.deep });
  seam(s, { from: [25, 0], to: [25, H - 6], dark: D.worn });
  
  fill(s, D.shadow, { x: 0, y: H - 4, w: W, h: 4 });
  seam(s, { from: [0, H - 4], to: [W - 1, H - 4], dark: D.dark, light: D.worn });
  
  dirty(s, (x, y) => Math.max(0.98 * Math.max(0, (y - 70) / 26) ** 1.4, 0.8 * bump(fromFront(x, W), 7) * bump(y - 51, 8)), { seed: seed + 42 });
  return s;
}





function sleevePanel(seed) {
  const [W, H] = XANDER_PARTS.sleeve;          
  const B = palette('plaid').by;
  const s = rumple(xanderPlaid(W, H, seed + 6), { seed: seed + 43, folds: [
    [2, 6, 9, 13, 1.2, 3], [30, 6, 23, 13, 1.2, 3], [1, 30, 11, 35, 1.4, 3], [31, 24, 22, 29, 1.3, 3], [12, 26, 20, 22, 1.2, 3], [18, 36, 27, 34, 1.2, 2.5],
  ] });
  seam(s, { from: [16, 0], to: [16, H - 1], dark: B.black });    
  
  
  blit(s, xanderPlaid(W, 9, seed + 7, { offset: [5, 3] }), 0, 39);
  seam(s, { from: [0, 39], to: [W - 1, 39], dark: B.black, light: B.redLit });
  shade(s, B.dark, 0.35, { x: 0, y: 46, w: W, h: 2 });
  return s;
}





function trapPanel(seed) {
  const [W, H] = XANDER_PARTS.trap;            
  const B = palette('plaid').by; const D = palette('denim').by;
  const s = rumple(xanderPlaid(W, H, seed + 8), { seed: seed + 44 });
  blit(s, xanderPlaid(W, 4, seed + 9, { offset: [3, 6] }), 0, 1);
  seam(s, { from: [0, 5], to: [W - 1, 5], dark: B.black, light: B.redLit });
  
  
  
  const denim = wornDenim(64, 32, { seed: seed + 10, wash: () => 0.4 });
  for (const [x0, w] of [[6, 11], [31, 11]]) {
    blit(s, denim, x0, 15, { x: x0, y: 15, w, h: H - 15 });
    seam(s, { from: [x0, 15], to: [x0 + w - 1, 15], dark: D.dark, light: D.lit });
  }
  return s;
}





function bootPanel(seed) {
  const [W, H] = XANDER_PARTS.boot;
  const L = palette('leather').by; const BR = palette('brass').by; const TH = palette('thread').by;
  
  const s = hide(W, H, { seed: seed + 11, wrap: 512,
    wash: (x, y) => 1.5 * bump(y - 29, 5) * bump(x - 24, 16) - 1.3 * Math.max(0, 1 - fromFront(x, W) / 9) - 0.9 * Math.max(0, 1 - y / 7) + 0.5 * bump(x - 24, 10),
    folds: [[10, 21, 22, 22, 1.8, 2], [38, 21, 26, 22, 1.8, 2], [12, 24, 20, 24, 1.1, 1.6], [36, 24, 28, 24, 1.1, 1.6], [9, 10, 15, 14, 1.2, 2], [39, 10, 33, 14, 1.2, 2]] });
  
  
  fill(s, L.dark, { x: 0, y: 0, w: 2, h: H }); fill(s, L.dark, { x: W - 2, y: 0, w: 2, h: H });
  seam(s, { from: [3, 0], to: [3, H - 1], dark: L.deep, light: L.hi });
  seam(s, { from: [W - 4, 0], to: [W - 4, H - 1], dark: L.deep, light: L.hi });
  
  
  fill(s, L.shadow, { x: 21, y: 6, w: 6, h: 13 });
  for (const y of [8, 12, 16]) {
    rivet(s, { x: 19, y, r: 1, base: BR.base, light: BR.hi, dark: BR.dark });
    rivet(s, { x: 28, y, r: 1, base: BR.base, light: BR.hi, dark: BR.dark });
    stitches(s, { from: [21, y], to: [26, y], light: TH.base, dark: TH.dark, dash: 8, gap: 0 });
  }
  
  seam(s, { from: [4, 25], to: [W - 5, 25], dark: L.deep, light: L.hi });
  seam(s, { from: [4, 6], to: [W - 5, 6], dark: L.deep });
  
  return dirty(s, (x, y) => (x > 15 && x < 33 ? 0 : 0.85 * Math.max(0, 1 - Math.max(0, fromFront(x, W) - 3) / 7) - 0.2 * bump(y - 20, 12)), { seed: seed + 45, wrap: 512 });
}




function cuffPanel(seed) {
  const [W, H] = XANDER_PARTS.cuff;            
  const L = palette('leather').by;
  const s = hide(W, H, { seed: seed + 12, wash: (x, y) => -0.12 * Math.max(0, y - 8) });
  fill(s, L.lit, { x: 0, y: 2, w: W, h: 2 }); fill(s, L.hi, { x: 0, y: 3, w: W, h: 1 });
  seam(s, { from: [0, 5], to: [W - 1, 5], dark: L.deep });
  return s;
}












function handPanel(seed) {
  const [W, H] = XANDER_PARTS.hand;                    
  const P = palette('skin'); const S = P.by;
  const s = createSheet(W, H, S.lit);
  speckle(s, S.base, { seed: seed + 13, density: 0.03 });
  const F = 9;   
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < F; x += 1) set(s, x, y, x === 0 || x === F - 1 ? S.shadow : x === 1 || x === F - 2 ? S.base : S.lit);
  }
  for (const y of [9, 16]) fill(s, S.base, { x: 2, y, w: F - 4, h: 1 });   
  for (let x = 12; x < W; x += 1) if ((x - 12) % 3 === 2) { set(s, x, H - 4, S.base); set(s, x, H - 3, S.base); }
  return quantise(s, P);
}




function hairPanel(seed) {
  const [W, H] = XANDER_PARTS.hair;
  const P = palette('hair'); const Hh = P.by;
  const s = createSheet(W, H, Hh.base);
  
  
  
  
  
  
  
  
  
  
  
  
  
  const rnd = mulberry32(seed + 20);
  let x = 3 + Math.floor(rnd() * 4);
  let lock = 0;
  while (x < W - 3) {
    const lw = 2;
    let dx = 0;
    for (let y = 0; y < H; y += 1) {
      if (y % 8 === 0 && y > 0) dx += Math.round((rnd() - 0.5) * 2);
      const xx = x + dx;
      for (let k = 0; k < lw; k += 1) set(s, xx + k, y, Hh.shadow);
      if (lock % 2 === 0 && y < H * 0.33) set(s, xx - 1, y, Hh.hi);
    }
    x += lw + 7 + Math.floor(rnd() * 5);
    lock += 1;
  }
  
  
  for (let i = 0; i < 34; i += 1) {
    const x0 = Math.floor(rnd() * W); const y0 = Math.floor(rnd() * H * 0.7); const len = 6 + Math.floor(rnd() * 12);
    for (let y = y0; y < Math.min(H, y0 + len); y += 1) set(s, (x0 + Math.round((y - y0) * 0.12)) % W, y, i % 5 ? Hh.shadow : Hh.hi);
  }
  
  for (let y = H - 3; y < H; y += 1) shade(s, Hh.deep, 0.2 + ((y - (H - 3)) / 3) * 0.6, { x: 0, y, w: W, h: 1 });
  speckle(s, Hh.light, { seed: seed + 21, density: 0.03, rect: { x: 0, y: 0, w: W, h: Math.floor(H * 0.3) } });
  return quantise(s, P);
}


export function paintXanderParts({ seed = 7 } = {}) {
  return {
    torso: torsoPanel(seed),
    pelvis: pelvisPanel(seed),
    leg: legPanel(seed),
    sleeve: sleevePanel(seed),
    trap: trapPanel(seed),
    boot: bootPanel(seed),
    cuff: cuffPanel(seed),
    hand: handPanel(seed),
    skin: paintMaterial('skin', { size: XANDER_PARTS.skin[0], seed: seed + 14 }),
    hair: hairPanel(seed),
  };
}








export function fieldPointOf(name, sheet) {
  const want = FIELD[name] ? FIELD[name]() : null;
  if (!want) return [0.5, 0.5];
  const cx = sheet.width >> 1; const cy = sheet.height >> 1;
  const R = Math.max(sheet.width, sheet.height);
  for (let r = 0; r < R; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx; const y = cy + dy;
        if (x < 0 || y < 0 || x >= sheet.width || y >= sheet.height) continue;
        const c = get(sheet, x, y);
        if (c[0] === want[0] && c[1] === want[1] && c[2] === want[2]) return [(x + 0.5) / sheet.width, (y + 0.5) / sheet.height];
      }
    }
  }
  throw new Error(`xanderAtlas: part "${name}" has no texel of its field colour`);
}





export function paintXanderAtlas({ seed = 7, size = 256, gutter = undefined } = {}) {
  const parts = paintXanderParts({ seed });
  const A = atlas(parts, gutter === undefined ? { size } : { size, gutter });
  const rects = {};
  for (const [name, r] of Object.entries(A.rects)) rects[name] = Object.freeze({ ...r, solid: Object.freeze(fieldPointOf(name, parts[name])) });
  return { ...A, rects };
}
