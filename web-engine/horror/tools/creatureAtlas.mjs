
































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










function chickenParts(seed) {
  const f = palette('feather');
  const s = palette('hidePig');   
  const b = palette('blood');
  const straw = palette('straw');

  const torso = createSheet(P, P, f.by.base);
  gradient(torso, f, { axis: 'y', from: 4, to: 1, dither: true });
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  noise(torso, [f.by.shadow, f.by.base, f.by.lit], { seed, freq: 1.1, octaves: 1, spread: 0.8 });
  for (let row = 0; row < P; row += 6) {
    dither(torso, f.by.deep, f.by.hi, 0.5, [0, row, P, 2]);
    dither(torso, f.by.lit, f.by.base, 0.4, [0, row + 3, P, 2]);
  }
  speckle(torso, f.by.dark, { seed: seed + 1, density: 0.05 });
  grime(torso, { seed: seed + 2, strength: 0.22, freq: 1 / 9 });

  const wing = createSheet(P, P, f.by.shadow);
  stripes(wing, [[f.by.deep, 2], [f.by.shadow, 2], [f.by.base, 2], [f.by.lit, 1]], { axis: 'x' });
  noise(wing, [f.by.dark, f.by.shadow, f.by.base], { seed: seed + 3, freq: 0.6 });
  
  
  
  
  speckle(wing, f.by.hi, { seed: seed + 12, density: 0.22, over: [f.by.base, f.by.lit] });
  grime(wing, { seed: seed + 4, strength: 0.3 });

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

  const tail = createSheet(P, P, f.by.deep);
  stripes(tail, [[f.by.dark, 2], [f.by.deep, 2], [f.by.shadow, 1]], { axis: 'x' });
  noise(tail, [f.by.dark, f.by.deep], { seed: seed + 10, freq: 0.5 });

  const comb = createSheet(P, P, b.by.base);
  gradient(comb, b, { axis: 'y', from: 4, to: 1, dither: true });
  noise(comb, [b.by.deep, b.by.base, b.by.fresh], { seed: seed + 11, freq: 0.9 });

  return { torso, wing, neck, head, leg, tail, comb };
}








function porkerParts(seed) {
  const h = palette('hidePig');
  const b = palette('blood');
  const th = palette('thread');

  const torso = createSheet(P, P, h.by.base);
  gradient(torso, h, { axis: 'y', from: 4, to: 2, dither: true });
  round(torso, [h.by.shadow, h.by.base, h.by.base, h.by.lit], seed, 0.22);   
  
  
  
  
  
  speckle(torso, h.by.deep, { seed: seed + 1, density: 0.025 });
  scratches(torso, h.by.shadow, { seed: seed + 2, count: 12, minLen: 2, maxLen: 5, angle: -1.35, jitter: 0.5 });
  
  seam(torso, { from: [Math.round(P * 0.30), 2], to: [Math.round(P * 0.38), P - 3], dark: b.by.deep, light: h.by.hi });
  stitches(torso, {
    from: [Math.round(P * 0.30), 2], to: [Math.round(P * 0.38), P - 3],
    light: th.by.base, dark: th.by.dark, dash: 1, gap: 3,
  });
  blood(torso, { x: Math.round(P * 0.34), y: Math.round(P * 0.55), r: 4, seed: seed + 3, pal: b, drips: 2 });
  grime(torso, { seed: seed + 4, strength: 0.35, freq: 1 / 10 });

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
  coat(leg, seed + 13, (up) => (up > 0.5 ? [h.by.shadow, h.by.base, h.by.base] : [h.by.dark, h.by.shadow, h.by.base]));   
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

  const barrel = createSheet(P, P, l.by.base);
  gradient(barrel, l, { axis: 'y', from: 2, to: 4, dither: true });
  noise(barrel, [l.by.shadow, l.by.base, l.by.lit], { seed, freq: 0.4, octaves: 2 });
  speckle(barrel, l.by.deep, { seed: seed + 6, density: 0.08 });
  
  dither(barrel, l.by.lit, s.by.hi, 0.35, [Math.round(P * 0.55), 0, Math.round(P * 0.80), P]);
  speckle(barrel, s.by.hi, { seed: seed + 1, density: 0.16, rect: [Math.round(P * 0.55), 0, Math.round(P * 0.25), P] });
  grime(barrel, { seed: seed + 2, strength: 0.25, freq: 1 / 9 });

  const neck = createSheet(P, P, l.by.base);
  
  
  noise(neck, [l.by.shadow, l.by.base, l.by.lit], { seed: seed + 7, freq: 0.3, octaves: 2 });
  speckle(neck, s.by.lit, { seed: seed + 8, density: 0.07, rect: [0, Math.round(P * 0.15), P, Math.round(P * 0.3)] });
  speckle(neck, b.by.base, { seed: seed + 3, density: 0.04 });
  
  for (let y = Math.round(P * 0.68); y < Math.round(P * 0.90); y += 1) {
    const half = P * 0.05 + (valueAt(3, y, seed + 9, 0.3) - 0.5) * P * 0.06;
    for (let x = Math.round(P * 0.75 - half); x <= Math.round(P * 0.75 + half); x += 1) set(neck, x, y, to15(s.by.hi));
  }
  dither(neck, l.by.shadow, l.by.deep, 0.5, [0, Math.round(P * 0.90), P, P]);

  
  
  const leg = createSheet(P, P, l.by.shadow);
  coat(leg, seed + 4, (up) => (up > 0.62 ? [l.by.shadow, l.by.base, l.by.lit]
    : up > 0.4 ? [l.by.deep, l.by.shadow, l.by.base] : [l.by.deep, l.by.shadow, l.by.shadow]));
  for (let y = 0; y < Math.round(P * 0.07); y += 1) for (let x = 0; x < P; x += 1) set(leg, x, y, to15(l.by.lit));   

  const tail = createSheet(P, P, l.by.deep);
  stripes(tail, [[l.by.deep, 2], [l.by.shadow, 1]], { axis: 'x' });
  noise(tail, [l.by.deep, l.by.shadow], { seed: seed + 5, freq: 0.8 });

  return { barrel, neck, leg, tail };
}







const LEG = Object.freeze({ round: 0.13, up: 0.34 });
function coat(sheet, seed, tones) {
  const W = sheet.width; const H = sheet.height;
  const n = (x, y) => valueNoise(x * LEG.round, y * LEG.up, seed) * 0.75 + valueNoise(x * LEG.round * 2.3, y * LEG.up * 2.3, seed + 31) * 0.25;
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

const PAINTERS = {
  chicken: chickenParts, porker: porkerParts, cow: cowParts, horse: horseParts,
};









export function paintCreatureAtlas(species, { seed = 11, size = 128 } = {}) {
  const paint = PAINTERS[species];
  if (!paint) throw new Error(`paintCreatureAtlas: no painter for "${species}" (have ${CREATURE_SPECIES.join(', ')})`);
  const parts = paint(seed);
  
  
  
  
  
  
  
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
