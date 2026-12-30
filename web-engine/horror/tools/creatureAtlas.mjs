
































import {
  atlas, createSheet, palette, gradient, noise, stripes, to15, set, valueNoise,
} from '../../ps1/texturePaint.mjs';


export const CREATURE_SPECIES = Object.freeze(['chicken', 'porker', 'cow', 'horse']);




export const CREATURE_ATLAS_PARTS = Object.freeze({
  chicken: Object.freeze(['torso', 'wing', 'neck', 'head', 'leg', 'tail', 'comb', 'beak', 'eye']),
  porker: Object.freeze(['torso', 'arm', 'head', 'leg', 'snout', 'ear', 'eye', 'tusk']),
  cow: Object.freeze(['torso', 'udder', 'tentacle', 'head', 'snout', 'leg', 'horn', 'tail', 'eye']),
  horse: Object.freeze(['barrel', 'neck', 'leg', 'tail']),
});




const P = 32;
const FINE = 64;





const HEN = Object.freeze({ dark: [36, 18, 13], deep: [67, 33, 26], shadow: [104, 54, 36], base: [138, 76, 48], lit: [169, 105, 74], hi: [208, 161, 131] });










function chickenParts(seed) {
  const f = { by: HEN };
  const s = palette('hidePig');   
  const b = palette('blood');
  const straw = palette('straw');

  
  
  
  const tones = [f.by.shadow, f.by.base, f.by.base, f.by.lit];
  const torso = createSheet(FINE * 2, FINE, f.by.base);
  plumage(torso, { seed, tones, rim: f.by.deep, shaft: f.by.hi, wide: 8, row: 7 });
  dirt(torso, seed + 2, 0.3, 1 / 22);

  const wing = createSheet(FINE, FINE, f.by.shadow);
  plumage(wing, { seed: seed + 3, tones: [f.by.deep, f.by.shadow, f.by.shadow, f.by.base], rim: f.by.dark, shaft: f.by.lit, wide: 9, row: 13 });
  dirt(wing, seed + 4, 0.3, 1 / 18);

  
  
  const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const RED = mix(b.by.fresh, s.by.base, 0.35);
  const neck = createSheet(FINE, FINE);
  hide(neck, [s.by.deep, s.by.shadow, s.by.base, s.by.lit], seed + 5, (u, v, n) => 0.62 + (n - 0.5) * 0.5 - 0.3 * bump(v, -0.4, 0.4));
  tint(neck, RED, seed + 6, (u, v, n) => 0.45 * v + (n - 0.5) * 0.5);
  bristles(neck, seed + 15, s.by.deep, { count: 60, long: 2, k: 0.45 });

  const head = createSheet(FINE, FINE);
  hide(head, [s.by.shadow, s.by.base, s.by.lit], seed + 7, (u, v, n) => 0.5 + (n - 0.5) * 0.6);
  tint(head, RED, seed + 8, (u, v, n) => 0.62 + (n - 0.5) * 0.7);

  const HORN = [122, 96, 58];
  const beak = createSheet(P, P);
  hide(beak, [mix(HORN, [30, 22, 18], 0.6), HORN, mix(HORN, [214, 190, 140], 0.5)], seed + 12, (u, v, n) => 0.75 - 0.55 * v + (n - 0.5) * 0.3);

  
  const leg = createSheet(FINE, FINE);
  plumage(leg, { seed: seed + 9, tones, rim: f.by.deep, shaft: f.by.hi, wide: 9, row: 8 });
  const [, HIDE1, HIDE2, HIDE3] = [0, straw.by.deep, straw.by.shadow, mix(straw.by.shadow, straw.by.base, 0.45)];
  for (let y = 0; y < FINE; y += 1) {
    for (let x = 0; x < FINE; x += 1) {
      if (y > FINE * 0.5 + 5 * Math.abs(((x / FINE) * 7) % 1 - 0.5) * 2) continue;
      const row = Math.floor(y / 5); const inRow = y % 5; const n = ringNoise(x, y, FINE, 0.12, 0.1, seed + 16);
      const plate = ((x + (row & 1) * 5) % 11 === 0) || inRow === 0;   
      set(leg, x, y, to15(y < 3 ? straw.by.dark : mix(plate ? HIDE1 : inRow === 4 ? HIDE3 : HIDE2, HIDE1, Math.max(0, n - 0.35))));
    }
  }

  const tail = createSheet(FINE, FINE, f.by.deep);
  plumage(tail, { seed: seed + 10, tones: [f.by.dark, f.by.deep, f.by.deep, f.by.shadow], rim: f.by.dark, shaft: f.by.base, wide: 9, row: 18 });

  const comb = createSheet(P, P, b.by.base);
  gradient(comb, b, { axis: 'y', from: 4, to: 1, dither: true });
  noise(comb, [b.by.deep, b.by.base, b.by.fresh], { seed: seed + 11, freq: 0.9 });

  
  const E = P / 2;   
  const eye = createSheet(E, E);
  for (let y = 0; y < E; y += 1) {
    for (let x = 0; x < E; x += 1) {
      const v = (y + 0.5) / E; const n = valueNoise(x * 0.4, y * 0.3, seed + 17);
      const iris = mix([128, 48, 12], [224, 134, 30], Math.min(1, Math.max(0, (v - 0.24) / 0.4)));
      const c = v < 0.12 ? RED : v < 0.24 ? [40, 14, 12] : v < 0.72 ? mix(iris, [110, 30, 14], n * 0.45) : [10, 8, 8];
      set(eye, x, y, to15(v > 0.60 && v < 0.74 && x > E * 0.66 && x < E * 0.80 ? [238, 232, 214] : c));
    }
  }

  return { torso, wing, neck, head, leg, tail, comb, beak, eye };
}








function porkerParts(seed) {
  const h = palette('hidePig');
  const b = palette('blood');
  const th = palette('thread');

  
  
  
  
  const SPINE = 0.57; const BRISTLE = [62, 44, 40]; const SOIL = [58, 43, 34]; const HORN = [44, 35, 31];
  const pink = [h.by.deep, h.by.shadow, h.by.base, h.by.lit, h.by.hi];
  const back = (u) => 0.5 + 0.5 * Math.cos((u - SPINE) * TAU);
  const torso = createSheet(FINE * 2, FINE);
  hide(torso, pink, seed, (u, v, n) => {
    const front = 1 - back(u); let fold = 0;
    for (const at of [0.24, 0.40, 0.80]) fold += Math.max(0, 1 - Math.abs(v - at - 0.05 * front - (n - 0.5) * 0.09) / 0.028);
    return 0.60 - 0.32 * back(u) ** 1.4   
      - 0.24 * fold * (0.35 + 0.65 * front) + (n - 0.5) * 0.42 - 0.18 * Math.max(0, 1 - v / 0.2);
  });
  tint(torso, [104, 56, 76], seed + 1, (u, v, n) => (n - 0.52) * 3.4);   
  
  
  const clots = (sheet, s, k = 1) => tint(sheet, SOIL, s, (u, v, n) => (n - 0.56) * 6 * k);
  clots(torso, seed + 21);
  tint(torso, SOIL, seed + 2, (u, v, n) => 0.72 - v * 2.0 + (n - 0.5) * 1.5);
  bristles(torso, seed + 12, h.by.deep, { count: 260, long: 5, k: 0.42 });
  tint(torso, BRISTLE, seed + 4, (u, v, n, hair) => (back(u) - 0.90) * 9 + (hair - 0.5) * 1.6);
  bristles(torso, seed + 14, BRISTLE, { count: 220, long: 7, k: 0.7, where: (u) => back(u) > 0.72 });
  
  sewnFlank(torso, { seed: seed + 3, hide: h, flesh: b, thread: th });

  
  const arm = createSheet(FINE, FINE);
  hide(arm, pink, seed + 5, (u, v, n) => 0.26 + 0.28 * Math.min(1, v / 0.55) + 0.12 * Math.sin(TAU * u) + (n - 0.5) * 0.5);
  tint(arm, SOIL, seed + 7, (u, v, n) => 0.95 - v * 1.8 + (n - 0.5) * 1.5);
  clots(arm, seed + 22);
  bristles(arm, seed + 6, h.by.deep, { count: 150, long: 5, k: 0.5 });
  for (let y = 0; y < FINE * 0.09; y += 1) for (let x = 0; x < FINE; x += 1) set(arm, x, y, to15(HORN));

  
  const head = createSheet(FINE, FINE);
  hide(head, pink, seed + 8, (u, v, n) => {
    const behind = 0.5 - 0.5 * Math.cos(u * TAU); const eye = Math.min(Math.abs(u - 0.13), Math.abs(u - 0.87));
    const wrinkle = Math.max(0, 1 - Math.abs(((v * 11 + (n - 0.5) * 0.8) % 1) - 0.5) / 0.16) * bump(v, 0.32, 0.66);
    return 0.56 - 0.24 * behind * Math.min(1, v / 0.4) + (n - 0.5) * 0.4 - 0.14 * wrinkle - 0.5 * Math.max(0, 1 - Math.hypot(eye / 0.09, (v - 0.66) / 0.15));
  });
  clots(head, seed + 23, 0.8);
  tint(head, BRISTLE, seed + 15, (u, v, n, hair) => (Math.min(1, v / 0.75) * (0.5 - 0.5 * Math.cos(u * TAU)) - 0.72) * 4 + (hair - 0.5) * 1.4);
  bristles(head, seed + 16, h.by.deep, { count: 90, long: 4, k: 0.45 });
  for (let x = 0; x < FINE; x += 1) {   
    const y = Math.round(FINE * 0.15 + (ringNoise(x, 3, FINE, 0.16, 1, seed + 17) - 0.5) * 7);
    lay(head, x, y, b.by.deep, 0.95); lay(head, x, y + 1, b.by.base, 0.6); lay(head, x, y - 1, b.by.base, 0.45);
    if (x % 7 === 2) for (let d = -2; d <= 2; d += 1) lay(head, x + (d > 0 ? 1 : 0), y + d, Math.abs(d) > 1 ? th.by.dark : th.by.shadow, 1);
  }

  
  const leg = createSheet(FINE, FINE);
  hide(leg, pink, seed + 13, (u, v, n) => 0.24 + 0.26 * Math.min(1, v / 0.7) + 0.10 * Math.cos(TAU * u) + (n - 0.5) * 0.5);
  tint(leg, SOIL, seed + 10, (u, v, n) => 1.15 - v * 1.7 + (n - 0.5) * 1.5);
  bristles(leg, seed + 9, h.by.deep, { count: 120, long: 5, k: 0.4 });
  hoof(leg, HORN, seed + 18, 0.115);

  const snout = createSheet(FINE, FINE);
  hide(snout, [h.by.shadow, h.by.lit, h.by.hi], seed + 11, (u, v, n) => 0.62 + (n - 0.5) * 0.5 - 0.4 * bump(v, 0.3, 0.62));
  nostrils(snout, h.by.dark);

  const ear = createSheet(FINE, FINE);
  hide(ear, pink, seed + 19, (u, v, n) => 0.46 - 0.26 * v + 0.2 * Math.cos(TAU * u) + (n - 0.5) * 0.4);

  
  const eye = createSheet(P, P, to15([168, 74, 30]));
  
  const tusk = createSheet(P, P);
  for (let y = 0; y < P; y += 1) for (let x = 0; x < P; x += 1) {
    const t = Math.min(1, (y / P) * 2.2) * (0.86 + 0.14 * ((x * 7) % 5) / 4);
    set(tusk, x, y, to15([[96, 206], [66, 190], [46, 150]].map(([gum, tip]) => gum + (tip - gum) * t)));
  }

  return { torso, arm, head, leg, snout, ear, eye, tusk };
}


function nostrils(sheet, dark) {
  for (let y = Math.floor(sheet.height * 0.86); y < sheet.height; y += 1) for (let x = 0; x < sheet.width; x += 1) set(sheet, x, y, to15(dark));
}










function cowParts(seed) {
  const c = palette('hideCow');
  const h = palette('hidePig');
  const b = palette('blood');

  
  
  const white = [c.by.grey, c.by.greyLit, c.by.white, c.by.whiteHi]; const SOIL = [92, 76, 58]; const HORN = [52, 46, 42];
  const torso = createSheet(FINE * 2, FINE);
  hide(torso, white, seed, (u, v, n) => 0.72 + (n - 0.5) * 0.5 - 0.22 * Math.max(0, 1 - v / 0.3));
  tint(torso, SOIL, seed + 2, (u, v, n) => 0.42 - v * 1.7 + (n - 0.5) * 0.9);
  
  friesian(torso, seed + 1, (u, v) => 0.50 + 0.3 * bump(u, 0.25, 0.75) * Math.max(0, 1 - v / 0.3), c.by.black, c.by.blackLit);

  
  
  
  const udder = createSheet(P, P, h.by.lit);
  const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  const RAW = mix(h.by.shadow, b.by.fresh, 0.42);
  for (let y = 0; y < P; y += 1) {
    for (let x = 0; x < P; x += 1) {
      const u = y / P; const turn = x / P;
      const n = valueAt(x, y, seed + 3, 0.17) * (1 - turn) + valueAt(x - P, y, seed + 3, 0.17) * turn;
      const up = u + (n - 0.5) * 0.30;
      set(udder, x, y, to15(up > 0.90 ? c.by.white : up > 0.80 ? mix(c.by.white, h.by.hi, 0.6)
        : u < 0.13 || up < 0.16 ? RAW : up < 0.24 ? mix(RAW, h.by.base, 0.4) : up < 0.34 ? mix(RAW, h.by.lit, 0.72)
          : n < 0.40 ? mix(h.by.base, h.by.lit, 0.4) : n < 0.64 ? h.by.lit : mix(h.by.lit, h.by.hi, 0.6)));
    }
  }
  
  for (const [x0, lean, from] of [[4, 0.22, 0.74], [12, -0.26, 0.68], [20, 0.24, 0.76], [28, -0.2, 0.70]]) {
    for (let y = Math.round(P * from); y > P * 0.32; y -= 1) {
      set(udder, ((Math.round(x0 + lean * (P * from - y)) % P) + P) % P, y, to15(mix(h.by.base, [120, 110, 138], 0.28)));
    }
  }

  
  const tentacle = createSheet(P, P, h.by.lit);
  for (let y = 0; y < P; y += 1) {
    for (let x = 0; x < P; x += 1) {
      const turn = x / P; const n = valueAt(x, y * 0.55, seed + 5, 0.30) * (1 - turn) + valueAt(x - P, y * 0.55, seed + 5, 0.30) * turn;
      set(tentacle, x, y, to15(n < 0.26 ? mix(RAW, h.by.base, 0.45) : n < 0.44 ? h.by.base : n < 0.70 ? h.by.lit : h.by.hi));
    }
  }

  const head = createSheet(P, P, c.by.white);
  noise(head, [c.by.greyLit, c.by.white, c.by.whiteHi], { seed: seed + 7, freq: 0.6 });
  patches(head, seed + 8, 0.46, c.by.black, c.by.blackLit);
  
  
  
  for (let y = Math.round(P * 0.16); y < P; y += 1) {
    const v = y / P; const half = 0.05 + 0.11 * Math.max(0, (v - 0.2) / 0.8) + 0.012 * Math.sin(y * 1.9);
    for (let x = 0; x < P; x += 1) {
      const off = Math.abs(((x + 0.5) / P) - 0.75);
      const under = Math.abs(((x + 0.5) / P) - 0.25) < 0.13;
      const t = off < half ? (off < half * 0.6 ? c.by.whiteHi : c.by.white) : (under || v > 0.86 ? c.by.greyLit : (off < half + 0.04 ? c.by.blackLit : c.by.black));
      set(head, x, y, to15(t));
    }
  }

  const snout = createSheet(P, P, h.by.hi);
  noise(snout, [h.by.lit, h.by.hi], { seed: seed + 12, freq: 1.1 });
  nostrils(snout, h.by.dark);

  const leg = createSheet(FINE, FINE);
  hide(leg, white, seed + 9, (u, v, n) => 0.74 + (n - 0.5) * 0.4);
  friesian(leg, seed + 14, () => 0.43, c.by.black, c.by.blackLit);
  tint(leg, SOIL, seed + 10, (u, v, n) => 1.0 - v * 2.7 + (n - 0.5) * 0.8);
  hoof(leg, HORN, seed + 18, 0.115);

  const horn = createSheet(P, P, c.by.greyLit);
  gradient(horn, c, { axis: 'y', from: 5, to: 3, dither: true });
  stripes(horn, [[c.by.grey, 1], [c.by.greyLit, 3]], { axis: 'x' });

  const tail = createSheet(P, P, c.by.blackLit);
  noise(tail, [c.by.black, c.by.blackLit, c.by.grey], { seed: seed + 11, freq: 0.7 });

  
  const eye = createSheet(P, P, c.by.whiteHi);
  noise(eye, [c.by.white, c.by.whiteHi, c.by.whiteHi], { seed: seed + 13, freq: 0.15 });

  return {
    torso, udder, tentacle, head, snout, leg, horn, tail, eye,
  };
}













function horseParts(seed) {
  const l = palette('leather');
  const s = palette('steel');
  const b = palette('blood');

  
  
  
  
  const tones = [l.by.deep, l.by.shadow, l.by.base, l.by.lit];
  const barrel = createSheet(FINE * 2, FINE * 2);
  hide(barrel, tones, seed, (u, v, n) => {
    const up = 0.5 + 0.5 * Math.cos((u - 0.75) * TAU); const flank = Math.sin(Math.PI * up);
    const rib = Math.max(0, Math.sin((v + 0.07 * up) * TAU * 17)) * flank * bump(v, 0.34, 0.8);
    return 0.5 + 0.16 * up - 0.1 * (1 - up) - 0.3 * rib + 0.16 * bump(v, 0.02, 0.36) * flank + 0.12 * bump(v, 0.78, 1) * flank
      - 0.5 * Math.max(0, up - 0.955) / 0.045 + (n - 0.5) * 0.5;
  });
  foam(barrel, s.by.hi, seed + 1, (u, v) => bump(v, 0.55, 0.95) * Math.max(0, Math.sin(TAU * (u - 0.25)) ** 2 - 0.2) * 0.9);

  
  const neck = createSheet(FINE, FINE * 2);
  hide(neck, tones, seed + 7, (u, v, n) => {
    const up = 0.5 + 0.5 * Math.cos((u - 0.75) * TAU);
    const cord = Math.max(0, Math.sin((u * 5 + v * 0.8) * TAU)) * bump(v, 0.02, 0.6) * 0.16;   
    return 0.56 + 0.1 * up - cord - 0.35 * Math.max(0, up - 0.93) / 0.07 * bump(v, -0.3, 0.7) + (n - 0.5) * 0.45 - 0.55 * Math.max(0, v - 0.88) / 0.12;
  });
  foam(neck, s.by.lit, seed + 8, (u, v) => bump(v, 0.05, 0.5) * 0.5);
  
  const H = neck.height;
  for (let y = Math.round(H * 0.66); y < Math.round(H * 0.91); y += 1) {
    const t = bump(y / H, 0.65, 0.92);
    for (let x = Math.round(FINE * 0.62); x < Math.round(FINE * 0.88); x += 1) {
      const off = Math.abs(x + (valueAt(3, y, seed + 9, 0.12) - 0.5) * 8 - FINE * 0.75) / (FINE * 0.085 * t + 0.01) + (valueAt(x, y, seed + 12, 0.45) - 0.5) * 0.7;
      if (off < 0.8) set(neck, x, y, to15(s.by.hi)); else if (off < 1.15) set(neck, x, y, to15(b.by.base));
    }
  }

  
  
  const leg = createSheet(FINE, FINE);
  hide(leg, tones, seed + 4, (u, v, n) => 0.2 + 0.36 * Math.min(1, Math.max(0, (v - 0.22) / 0.5)) + 0.1 * Math.sin(TAU * u) + (n - 0.5) * 0.4);
  hoof(leg, [46, 40, 36], seed + 18, 0.055);   

  
  const tail = createSheet(FINE, FINE);
  hide(tail, tones, seed + 5, (u, v, n) => 0.2 + 0.16 * Math.sin((u * 7 + (n - 0.5) * 1.6 + v * 0.4) * TAU) + (n - 0.5) * 0.2);

  return { barrel, neck, leg, tail };
}

const TAU = Math.PI * 2;

const bump = (v, from, to) => (v <= from || v >= to ? 0 : Math.sin((Math.PI * (v - from)) / (to - from)));

function ringNoise(x, y, W, fx, fy, seed) {
  const turn = Math.max(0, (x / W - 0.7) / 0.3);
  return valueNoise(x * fx, y * fy, seed) * (1 - turn) + valueNoise((x - W) * fx, y * fy, seed) * turn;
}

function hide(sheet, tones, seed, at) {
  const W = sheet.width; const H = sheet.height;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const n = ringNoise(x, y, W, 0.07, 0.05, seed) * 0.7 + ringNoise(x, y, W, 0.19, 0.12, seed + 31) * 0.3;
      const hair = (ringNoise(x, y, W, 0.85, 0.16, seed + 61) - 0.5) * 0.24;
      const k = Math.max(0, Math.min(0.999, at(x / W, y / H, n) + hair)) * (tones.length - 1); const i = Math.floor(k); const f = k - i;
      set(sheet, x, y, to15([0, 1, 2].map((c) => tones[i][c] + (tones[i + 1][c] - tones[i][c]) * f)));
    }
  }
}

function lay(sheet, x, y, to, k) {
  if (y < 0 || y >= sheet.height || k <= 0) return;
  const W = sheet.width; const X = ((Math.round(x) % W) + W) % W; const i = (y * W + X) * 4; const t = Math.min(1, k);
  set(sheet, X, y, to15([0, 1, 2].map((c) => sheet.data[i + c] + (to[c] - sheet.data[i + c]) * t)));
}

function tint(sheet, colour, seed, much) {
  const W = sheet.width; const H = sheet.height;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const n = ringNoise(x, y, W, 0.06, 0.06, seed) * 0.65 + ringNoise(x, y, W, 0.2, 0.17, seed + 41) * 0.35;
      lay(sheet, x, y, colour, Math.max(0, Math.min(0.85, much(x / W, y / H, n, ringNoise(x, y, W, 0.8, 0.14, seed + 83)))));
    }
  }
}

function bristles(sheet, seed, colour, { count, long, k, where = () => true }) {
  const W = sheet.width; const H = sheet.height;
  for (let i = 0; i < count; i += 1) {
    const r = (q) => { const t = Math.sin((i + 1) * 12.9898 + (seed + q) * 78.233) * 43758.5453; return t - Math.floor(t); };
    const x0 = r(1) * W; const y0 = Math.floor(r(2) * H); if (!where(x0 / W, y0 / H)) continue;
    const n = Math.max(2, Math.round(long * (0.5 + 0.7 * r(3)))); const lean = (r(4) - 0.5) * 0.7;
    for (let d = 0; d < n; d += 1) lay(sheet, x0 + d * lean, y0 - d, colour, k * (1 - (0.7 * d) / n));
  }
}

function hoof(sheet, horn, seed, top) {
  const W = sheet.width; const H = sheet.height;
  for (let y = 0; y < H * (top + 0.05); y += 1) {
    for (let x = 0; x < W; x += 1) {
      const n = ringNoise(x, y, W, 0.5, 0.1, seed); const edge = H * top + (n - 0.5) * 4;
      if (y < edge) set(sheet, x, y, to15(horn.map((c) => c * (0.78 + 0.5 * n + 0.25 * (1 - y / (H * top)))))); else lay(sheet, x, y, horn.map((c) => c * 0.7), 0.5);
    }
  }
}

function friesian(sheet, seed, cut, dark, edge) {
  const W = sheet.width; const H = sheet.height;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const d = cut(x / W, y / H) - (ringNoise(x, y, W, 0.045, 0.05, seed) * 0.9 + ringNoise(x, y, W, 0.5, 0.18, seed + 97) * 0.1);
      if (d > 0) { const sheen = ringNoise(x, y, W, 0.7, 0.14, seed + 7) - 0.45; lay(sheet, x, y, d < 0.012 ? edge : dark.map((c, k) => c + (edge[k] - c) * Math.max(0, sheen * 2)), 1); }
    }
  }
}

function foam(sheet, colour, seed, much) {
  const W = sheet.width; const H = sheet.height;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const n = ringNoise(x, y, W, 0.12, 0.08, seed) * 0.45 + ringNoise(x, y, W, 0.7, 0.2, seed + 5) * 0.55;
      const k = Math.max(0, Math.min(0.42, (much(x / W, y / H) + n - 1) * 1.1)); if (!k) continue;
      const i = (y * W + x) * 4; set(sheet, x, y, to15([0, 1, 2].map((c) => sheet.data[i + c] + (colour[c] - sheet.data[i + c]) * k)));
    }
  }
}






function patches(sheet, seed, cut, dark, edge) {
  const inside = [];
  for (let y = 0; y < sheet.height; y += 1) {
    for (let x = 0; x < sheet.width; x += 1) {
      
      
      
      const v = (q) => valueAt(q, y, seed, 0.16) * 0.7 + valueAt(q, y, seed + 97, 0.42) * 0.3;
      const turn = Math.max(0, (x / sheet.width - 0.7) / 0.3);
      const n = v(x) * (1 - turn) + v(x - sheet.width) * turn;
      inside.push(n < cut);
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= sheet.width || y >= sheet.height ? false : inside[y * sheet.width + x]);
  for (let y = 0; y < sheet.height; y += 1) {
    for (let x = 0; x < sheet.width; x += 1) {
      if (!at(x, y)) continue;
      const rim = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
      set(sheet, x, y, to15(rim ? edge : dark));
    }
  }
  return sheet;
}





function valueAt(x, y, seed, freq) {
  return valueNoise(x * freq, y * freq, seed);
}


function plumage(sheet, { seed, tones, rim, shaft, wide, row }) {
  const W = sheet.width; const H = sheet.height; const n = Math.round(W / wide); const w = W / n; const long = row * 2.1;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const t = H - 1 - y; let c = tones[0];
      for (let r = Math.floor(t / row) - 2; r * row <= t; r += 1) {
        const at = x / w - (r & 1) * 0.5; const k = Math.floor(at); const off = (at - k - 0.5) * 2;   
        const id = valueNoise((((k % n) + n) % n) * 7.31 + 0.5, (r + 3) * 5.17 + 0.5, seed);
        const end = long * (1 - 0.42 * off * off) * (0.92 + 0.16 * id);
        const d = t - r * row; if (d >= end) continue;   
        c = end - d <= 1.2 ? rim : Math.abs(off) * w < 1 && d > row && end - d > 3 ? shaft
          : tones[Math.max(0, Math.min(tones.length - 1, Math.floor(((id - 0.2) / 0.6) * tones.length)))];
        break;
      }
      set(sheet, x, y, to15(c));
    }
  }
  return sheet;
}


function dirt(sheet, seed, strength, freq) {
  const W = sheet.width; const n = (x, y) => valueAt(x, y, seed, freq) * 0.7 + valueAt(x, y, seed + 31, freq * 2.3) * 0.3;
  for (let y = 0; y < sheet.height; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const turn = Math.max(0, (x / W - 0.6) / 0.4); const k = 1 - strength * (n(x, y) * (1 - turn) + n(x - W, y) * turn); const i = (y * W + x) * 4;
      set(sheet, x, y, [0, 1, 2].map((c) => Math.round(sheet.data[i + c] * k)));
    }
  }
}


function twice(sheet) {
  const W = sheet.width; const H = sheet.height; const out = createSheet(W * 2, H * 2);
  const at = (x, y) => { const i = (Math.max(0, Math.min(H - 1, y)) * W + ((x + W) % W)) * 4; return [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]]; };
  const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const e = at(x, y); const u = at(x, y - 1); const d = at(x, y + 1); const l = at(x - 1, y); const r = at(x + 1, y);
      const slope = !same(u, d) && !same(l, r);
      set(out, x * 2, y * 2, slope && same(l, u) ? l : e); set(out, x * 2 + 1, y * 2, slope && same(u, r) ? r : e);
      set(out, x * 2, y * 2 + 1, slope && same(l, d) ? l : e); set(out, x * 2 + 1, y * 2 + 1, slope && same(d, r) ? r : e);
    }
  }
  return out;
}


const HAIR = Object.freeze({ torso: 0.34, barrel: 0.34, arm: 0.26, leg: 0.3, neck: 0.26, head: 0.26, ear: 0.26, tail: 0.4 });
const BARE = 0.08;


function finer(sheet, name, seed) {
  let s = twice(sheet);
  if (name === 'torso' || name === 'barrel') {
    const big = twice(s); s = createSheet(FINE * 2, FINE);
    for (let y = 0; y < FINE; y += 1) for (let x = 0; x < FINE * 2; x += 1) { const i = (y * 2 * FINE * 2 + x) * 4; set(s, x, y, [big.data[i], big.data[i + 1], big.data[i + 2]]); }
  }
  const much = HAIR[name] ?? BARE; const W = s.width;
  for (let y = 0; y < s.height; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const n = valueNoise(x * 0.8, y * 0.22, seed + 61); const i = (y * W + x) * 4; const k = 1 + much * (n - 0.5);
      set(s, x, y, [0, 1, 2].map((c) => Math.max(0, Math.min(255, Math.round(s.data[i + c] * k)))));
    }
  }
  return s;
}






function sewnFlank(sheet, { seed, hide: h, flesh: b, thread: th }) {
  const W = sheet.width; const H = sheet.height;
  const lay = (x, y, to, k) => {
    const Y = Math.round(y); if (Y < 0 || Y >= H || k <= 0) return;
    const X = ((Math.round(x) % W) + W) % W; const i = (Y * W + X) * 4; const t = Math.min(1, k);
    set(sheet, X, Y, to15([0, 1, 2].map((c) => sheet.data[i + c] + (to[c] - sheet.data[i + c]) * t)));
  };
  const line = (y) => W * (0.30 + 0.08 * (y / H)) + (valueAt(3, y, seed, 0.13) - 0.5) * 7;
  const gape = (y) => 0.7 + 7 * bump(y / H, 0.42, 0.74) ** 1.4;   
  for (let y = 2; y < H - 3; y += 1) {
    for (let x = -14; x <= 14; x += 1) {
      const X = Math.round(line(y)) + x; const n = valueAt(X, y, seed + 7, 0.4); const off = Math.abs(X - line(y)) + (n - 0.5) * 2.6; const w = gape(y);
      if (off > w + 1.3) lay(X, y, b.by.base, 0.42 * Math.max(0, 1 - (off - w - 1.3) / 5));   
      else if (off > w) lay(X, y, w > 2 ? h.by.hi : b.by.deep, w > 2 ? 0.35 : 0.5);   
      else lay(X, y, w < 2 || off > w - 1.2 ? b.by.deep : n > 0.6 ? b.by.fresh : n > 0.36 ? b.by.base : b.by.deep, 0.95);
    }
  }
  
  for (const [dx, len] of [[-4, 15], [0, 24], [3, 11]]) {
    const top = Math.round(H * 0.5); const x0 = line(top) + dx;
    for (let d = 0; d < len; d += 1) lay(x0 + (valueAt(d, dx + 9, seed + 11, 0.2) - 0.5) * 3, top - d, b.by.base, 0.85 * (1 - d / len) + 0.1);
  }
  
  for (let y = 5; y < H - 5; y += 5) {
    const r = valueAt(y, 5, seed + 17, 1.7); const at = y + Math.round(r * 2); const w = gape(at); const lean = (r - 0.5) * 0.9;
    for (let x = -4; x <= 4; x += 1) {
      if (w > 2 && (!x || Math.abs(x) > 3)) continue;
      const far = w > 2 ? Math.sign(x) * (w + Math.abs(x) * 0.8) : x;
      lay(line(at) + far, at + x * lean, Math.abs(x) > 2 ? th.by.dark : th.by.base, 1);
    }
  }
}

const PAINTERS = {
  chicken: chickenParts, porker: porkerParts, cow: cowParts, horse: horseParts,
};








export function paintCreatureAtlas(species, { seed = 11, size = 256 } = {}) {
  const paint = PAINTERS[species];
  if (!paint) throw new Error(`paintCreatureAtlas: no painter for "${species}" (have ${CREATURE_SPECIES.join(', ')})`);
  const parts = paint(seed);
  for (const [n, sheet] of Object.entries(parts)) if (sheet.width === P && n !== 'eye' && n !== 'beak' && n !== 'tusk') parts[n] = finer(sheet, n, seed);
  
  
  
  
  
  
  
  for (const sheet of Object.values(parts)) {
    for (let i = 0; i < sheet.data.length; i += 4) {
      const q = to15([sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]]);
      sheet.data[i] = q[0]; sheet.data[i + 1] = q[1]; sheet.data[i + 2] = q[2];
    }
  }
  const names = CREATURE_ATLAS_PARTS[species];
  for (const n of names) {
    if (!parts[n]) throw new Error(`paintCreatureAtlas: ${species} declares part "${n}" and paints nothing for it`);
  }
  for (const n of Object.keys(parts)) {
    if (!names.includes(n)) throw new Error(`paintCreatureAtlas: ${species} paints "${n}", which is not in CREATURE_ATLAS_PARTS`);
  }
  return atlas(parts, { size });
}


export function paintBestiary(opts = {}) {
  const out = {};
  for (const s of CREATURE_SPECIES) out[s] = paintCreatureAtlas(s, opts);
  return out;
}
