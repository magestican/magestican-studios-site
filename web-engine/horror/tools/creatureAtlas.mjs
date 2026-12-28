
































import {
  atlas, createSheet, palette, gradient, noise, speckle, shade, stripes, grime,
  dither, scratches, seam, stitches, blood, to15, set, valueNoise,
} from '../../ps1/texturePaint.mjs';


export const CREATURE_SPECIES = Object.freeze(['chicken', 'porker', 'cow', 'horse']);




export const CREATURE_ATLAS_PARTS = Object.freeze({
  chicken: Object.freeze(['torso', 'wing', 'neck', 'head', 'leg', 'tail', 'comb']),
  porker: Object.freeze(['torso', 'arm', 'head', 'leg', 'snout', 'ear']),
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

  const neck = createSheet(P, P, s.by.base);
  gradient(neck, s, { axis: 'y', from: 4, to: 2, dither: true });
  noise(neck, [s.by.shadow, s.by.base, s.by.lit], { seed: seed + 5, freq: 0.7 });
  
  dither(neck, s.by.deep, b.by.deep, 0.35, [0, Math.round(P * 0.62), P, P]);
  speckle(neck, b.by.rim, { seed: seed + 6, density: 0.05 });

  const head = createSheet(P, P, s.by.lit);
  noise(head, [s.by.base, s.by.lit, s.by.hi], { seed: seed + 7, freq: 0.8 });
  grime(head, { seed: seed + 8, strength: 0.2 });

  const leg = createSheet(P, P, straw.by.shadow);
  stripes(leg, [[straw.by.deep, 1], [straw.by.shadow, 2], [straw.by.base, 1]], { axis: 'y' });
  scratches(leg, straw.by.dark, { seed: seed + 9, count: 10, minLen: 3, maxLen: 7 });

  const tail = createSheet(FINE, FINE, f.by.deep);
  plumage(tail, { seed: seed + 10, tones: [f.by.dark, f.by.deep, f.by.deep, f.by.shadow], rim: f.by.dark, shaft: f.by.base, wide: 9, row: 18 });

  const comb = createSheet(P, P, b.by.base);
  gradient(comb, b, { axis: 'y', from: 4, to: 1, dither: true });
  noise(comb, [b.by.deep, b.by.base, b.by.fresh], { seed: seed + 11, freq: 0.9 });

  return { torso, wing, neck, head, leg, tail, comb };
}








function porkerParts(seed) {
  const h = palette('hidePig');
  const b = palette('blood');
  const th = palette('thread');

  let torso = createSheet(P, P, h.by.base);
  gradient(torso, h, { axis: 'y', from: 4, to: 2, dither: true });
  round(torso, [h.by.shadow, h.by.base, h.by.base, h.by.lit], seed, 0.22);   
  
  
  
  
  
  speckle(torso, h.by.deep, { seed: seed + 1, density: 0.025 });
  scratches(torso, h.by.shadow, { seed: seed + 2, count: 12, minLen: 2, maxLen: 5, angle: -1.35, jitter: 0.5 });
  grime(torso, { seed: seed + 4, strength: 0.35, freq: 1 / 10 });
  
  torso = finer(torso, 'torso', seed);
  sewnFlank(torso, { seed: seed + 3, hide: h, flesh: b, thread: th });

  const arm = createSheet(P, P, h.by.lit);
  gradient(arm, h, { axis: 'x', from: 4, to: 2, dither: true });
  round(arm, [h.by.shadow, h.by.base, h.by.lit, h.by.lit], seed + 5, 0.22);
  speckle(arm, h.by.deep, { seed: seed + 6, density: 0.02 });
  grime(arm, { seed: seed + 7, strength: 0.28 });

  const head = createSheet(P, P, h.by.base);
  noise(head, [h.by.shadow, h.by.base, h.by.base, h.by.lit], { seed: seed + 8, freq: 0.28, octaves: 2 });
  seam(head, { from: [4, Math.round(P * 0.30)], to: [P - 5, Math.round(P * 0.34)], dark: b.by.deep, light: h.by.hi });
  stitches(head, {
    from: [4, Math.round(P * 0.30)], to: [P - 5, Math.round(P * 0.34)],
    light: th.by.base, dark: th.by.dark, dash: 1, gap: 3,
  });

  const leg = createSheet(P, P, h.by.shadow);
  
  
  coat(leg, seed + 13, (up) => (up > 0.42 ? [h.by.shadow, h.by.base, h.by.base] : up > 0.2 ? [h.by.shadow, h.by.shadow, h.by.base] : [h.by.dark, h.by.dark, h.by.shadow]), MUD);
  speckle(leg, h.by.deep, { seed: seed + 9, density: 0.04 });
  grime(leg, { seed: seed + 10, strength: 0.5, freq: 1 / 6 });

  const snout = createSheet(P, P, h.by.hi);
  noise(snout, [h.by.lit, h.by.hi], { seed: seed + 11, freq: 1.1 });
  speckle(snout, h.by.shadow, { seed: seed + 12, density: 0.08 });
  nostrils(snout, h.by.dark);

  const ear = createSheet(P, P, h.by.deep);
  gradient(ear, h, { axis: 'y', from: 1, to: 3, dither: true });

  return { torso, arm, head, leg, snout, ear };
}


function nostrils(sheet, dark) {
  for (let y = Math.floor(P * 0.86); y < P; y += 1) for (let x = 0; x < P; x += 1) set(sheet, x, y, to15(dark));
}










function cowParts(seed) {
  const c = palette('hideCow');
  const h = palette('hidePig');
  const b = palette('blood');

  const torso = createSheet(P, P, c.by.white);
  noise(torso, [c.by.whiteHi, c.by.white, c.by.greyLit], { seed, freq: 0.4, octaves: 2 });
  
  
  
  
  
  
  
  patches(torso, seed + 1, 0.52, c.by.black, c.by.blackLit);
  grime(torso, { seed: seed + 2, strength: 0.3, freq: 1 / 8, tint: [1, 0.96, 0.9] });

  
  
  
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

  const leg = createSheet(P, P, c.by.whiteHi);
  patches(leg, seed + 9, 0.44, c.by.black, c.by.blackLit);
  grime(leg, { seed: seed + 10, strength: 0.55, freq: 1 / 6 });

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
  for (let y = 0; y < Math.round(FINE * 0.07); y += 1) for (let x = 0; x < FINE; x += 1) set(leg, x, y, to15(l.by.lit));   

  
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







const LEG = Object.freeze({ round: 0.13, up: 0.34 });
const MUD = Object.freeze({ round: 0.22, up: 0.09 });
function coat(sheet, seed, tones, grain = LEG) {
  const W = sheet.width; const H = sheet.height;
  const n = (x, y) => valueNoise(x * grain.round, y * grain.up, seed) * 0.75 + valueNoise(x * grain.round * 2.3, y * grain.up * 2.3, seed + 31) * 0.25;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const turn = x / W;   
      const v = n(x, y) * (1 - turn) + n(x - W, y) * turn;
      const [dark, mid, light] = tones(y / H + (v - 0.5) * 0.3);
      set(sheet, x, y, to15(v < 0.4 ? dark : v < 0.62 ? mid : light));
    }
  }
}


function round(sheet, tones, seed, freq) {
  const v = (x, y) => valueAt(x, y, seed, freq) * 0.7 + valueAt(x, y, seed + 31, freq * 2.2) * 0.3;
  for (let y = 0; y < sheet.height; y += 1) {
    for (let x = 0; x < sheet.width; x += 1) {
      const turn = Math.max(0, (x / sheet.width - 0.7) / 0.3); const n = v(x, y) * (1 - turn) + v(x - sheet.width, y) * turn;
      set(sheet, x, y, to15(tones[Math.max(0, Math.min(tones.length - 1, Math.floor(((n - 0.2) / 0.6) * tones.length)))]));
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
  for (const [n, sheet] of Object.entries(parts)) if (sheet.width === P && n !== 'eye') parts[n] = finer(sheet, n, seed);
  
  
  
  
  
  
  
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
