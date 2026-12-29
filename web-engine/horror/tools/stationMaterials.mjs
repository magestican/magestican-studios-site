


























import {
  createSheet, palette, fill, gradient, shade, noise, speckle, stripes, weave, twill,
  seam, rivet, scratches, crack, grime, quantise, blood, dither, hex, set, get, hash2, mulberry32,
} from '../../ps1/texturePaint.mjs';
import { paintMaterial } from '../../ps1/materials.mjs';

const R = (size, f) => Math.max(1, Math.round(size * f));
const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));


export function bytes(c) {
  if (typeof c === 'number') return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  return hex(c);
}






export const RAMP_K = Object.freeze([0.42, 0.62, 0.82, 1.0, 1.18, 1.36]);
export const RAMP_NAMES = Object.freeze(['dark', 'deep', 'shadow', 'base', 'lit', 'hi']);
export function ramp(colour, { k = RAMP_K } = {}) {
  const b = bytes(colour);
  const stops = k.map((f) => Object.freeze([clampByte(b[0] * f), clampByte(b[1] * f), clampByte(b[2] * f)]));
  const by = {};
  RAMP_NAMES.forEach((n, i) => { by[n] = stops[i]; });
  return Object.freeze({ name: 'ramp', stops: Object.freeze(stops), by: Object.freeze(by) });
}





export const FONT = Object.freeze({
  '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '..#', '..#', '..#'],
  '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['###', '#..', '#..', '#..', '###'], D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '###', '#..', '###'], F: ['###', '#..', '###', '#..', '#..'],
  G: ['###', '#..', '#.#', '#.#', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'], J: ['..#', '..#', '..#', '#.#', '###'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
  O: ['###', '#.#', '#.#', '#.#', '###'], P: ['###', '#.#', '###', '#..', '#..'],
  Q: ['###', '#.#', '#.#', '###', '..#'], R: ['###', '#.#', '##.', '#.#', '#.#'],
  S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
  ' ': ['...', '...', '...', '...', '...'], '-': ['...', '...', '###', '...', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'], '.': ['...', '...', '...', '...', '.#.'],
});


export function textWidth(str, scale = 1) { return (str.length * 4 - 1) * scale; }


export function text(sheet, str, { x = 0, y = 0, scale = 1, colour, shadow = null } = {}) {
  const C = bytes(colour); const S = shadow === null ? null : bytes(shadow);
  const chars = String(str).toUpperCase();
  for (let i = 0; i < chars.length; i += 1) {
    const g = FONT[chars[i]] || FONT[' '];
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        if (g[row][col] !== '#') continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            const px = x + (i * 4 + col) * scale + sx; const py = y + row * scale + sy;
            if (S) set(sheet, px + 1, py + 1, S);
            set(sheet, px, py, C);
          }
        }
      }
    }
  }
  return sheet;
}









const HAZARD_YELLOW = [214, 172, 44];
const HAZARD_BLACK = [28, 26, 22];

const STEEL_STOPS = [[74, 79, 86], [98, 103, 111], [107, 113, 121], [115, 121, 130], [123, 129, 138], [131, 137, 146], [140, 146, 155]];
const WATER_STOPS = [[6, 9, 14], [12, 17, 24], [20, 28, 38], [34, 46, 58]];












const FINE_K = Object.freeze([0.3, 0.38, 0.46, 0.53, 0.59, 0.65, 0.71, 0.77, 0.83, 0.89, 0.95, 1.01, 1.08, 1.16, 1.25, 1.36]);
const fine = (colour) => ramp(colour, { k: FINE_K }).stops;
const mixed = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
const smooth = (t) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); };


function wrapNoise(x, y, size, cx, cy, seed) {
  const u = (x / size) * cx; const v = (y / size) * cy; const x0 = Math.floor(u); const y0 = Math.floor(v);
  const sx = smooth(u - x0); const sy = smooth(v - y0); const at = (i, j) => hash2(((x0 + i) % cx + cx) % cx, ((y0 + j) % cy + cy) % cy, seed);
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * sx; const bot = at(0, 1) + (at(1, 1) - at(0, 1)) * sx;
  return top + (bot - top) * sy;
}
const each = (s, rect, fn) => {
  const b = rect || { x: 0, y: 0, w: s.width, h: s.height };
  for (let y = b.y; y < b.y + b.h; y += 1) for (let x = b.x; x < b.x + b.w; x += 1) { const k = fn(x, y); if (k !== 1) { const p = get(s, x, y); set(s, x, y, [p[0] * k, p[1] * k, p[2] * k]); } }
};


function wear(s, { seed, k = 0.84, drift = 0.07, grain = 0.05, cells = [3, 3], rect = null }) {
  each(s, rect, (x, y) => {
    const n = 0.65 * wrapNoise(x, y, s.width, cells[0], cells[1], seed) + 0.35 * wrapNoise(x, y, s.width, cells[0] * 2 + 1, cells[1] * 2 + 1, seed + 7);
    return k * (1 + (n - 0.5) * 2 * drift + (hash2(x, y, seed + 13) - 0.5) * 2 * grain);
  });
}


function dirtAlong(s, { seed, axis = 'x', at, reach, amount = 0.25, side = 0 }) {
  const n = s.width;
  each(s, null, (x, y) => {
    const across = axis === 'x' ? y : x; const along = axis === 'x' ? x : y;
    let d = across - at; d -= Math.round(d / n) * n;
    if (side && d < 0) return 1;
    const far = Math.abs(d) / (reach * (0.45 + 1.1 * wrapNoise(along, 0, n, 9, 1, seed)));
    return far >= 1 ? 1 : 1 - amount * (1 - smooth(far));
  });
}


function weep(s, colour, { x, y, len, w = 2, strength = 0.5, seed = 1 }) {
  const n = s.width;
  for (let j = 0; j < len; j += 1) {
    const f = j / len; const half = w * (1 - 0.6 * f) / 2 + 0.5; const cx = x + (wrapNoise(j, 0, 128, 11, 1, seed) - 0.5) * 2;
    for (let i = -Math.ceil(half); i <= Math.ceil(half); i += 1) {
      const t = strength * (1 - f) ** 1.3 * Math.max(0, 1 - Math.abs(i) / (half + 0.6)) * (0.7 + 0.6 * hash2(i + 50, j, seed));
      const px = ((Math.round(cx + i) % n) + n) % n; const py = (((y + j) % n) + n) % n;
      if (t > 0.02) set(s, px, py, mixed(get(s, px, py), colour, Math.min(1, t)));
    }
  }
}


function runs(s, colour, { seed, count }) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i += 1) weep(s, colour, { x: Math.floor(rnd() * s.width), y: Math.floor(rnd() * s.height), len: R(s.height, 0.45 + rnd() * 0.5), w: 3 + rnd() * 8, strength: 0.26 + rnd() * 0.26, seed: seed + i });
}


function chips(s, { seed, count, axis = 'x', at, off = 3, under, lip }) {
  const rnd = mulberry32(seed); const n = s.width;
  for (let i = 0; i < count; i += 1) {
    const a = Math.floor(rnd() * n); const d = Math.round((rnd() - 0.5) * 2 * off); const w = 1 + Math.floor(rnd() * 3); const h = 1 + Math.floor(rnd() * 2);
    const x = axis === 'x' ? a : at + d; const y = axis === 'x' ? at + d : a;
    for (let q = 0; q <= h; q += 1) for (let p = 0; p < w; p += 1) set(s, (x + p + n) % n, (y + q + n) % n, q === h ? lip : under);
  }
}


function settle(s, stops, { seed = 1, step = 0.13 } = {}) {
  each(s, null, (x, y) => 1 + (hash2(x, y, seed + 31) - 0.5) * step);
  return quantise(s, stops);
}

const rustOn = (wall) => { const U = palette('rust').by; return [0.25, 0.45, 0.65, 0.85].map((t) => mixed(mixed(wall, [0, 0, 0], 0.2), U.deep, t)); };

export const RECIPES = {
  
  wallPlate(size, seed, pal) {
    const P = ramp(pal.wall); const G = P.by; const U = palette('rust').by;
    const s = createSheet(size, size); const h = R(size, 0.5);
    fill(s, G.base);
    wear(s, { seed, cells: [2, 3], drift: 0.15, k: 0.82 });
    dirtAlong(s, { seed: seed + 1, at: h, reach: R(size, 0.22), amount: 0.34, side: 1 });
    dirtAlong(s, { seed: seed + 2, axis: 'y', at: h, reach: R(size, 0.06), amount: 0.2 });
    runs(s, G.dark, { seed: seed + 6, count: R(size, 0.09) });
    const rnd = mulberry32(seed + 3); const step = R(size, 0.25);
    for (let i = 0; i < R(size, 0.08); i += 1) weep(s, G.dark, { x: Math.floor(rnd() * size), y: h + 1, len: R(size, 0.12 + rnd() * 0.4), w: 1 + rnd() * 3, strength: 0.25 + rnd() * 0.25, seed: seed + 20 + i });
    seam(s, { from: [0, h], to: [size - 1, h], dark: G.dark, light: G.base });
    seam(s, { from: [h, 0], to: [h, size - 1], dark: G.dark, light: G.base });
    chips(s, { seed: seed + 4, count: R(size, 0.06), at: h, under: G.dark, lip: G.lit });
    chips(s, { seed: seed + 5, count: R(size, 0.05), axis: 'y', at: h, under: G.dark, lip: G.lit });
    const rr = size >= 128 ? 2 : 1;
    for (let i = 0; i < 4; i += 1) {
      const at = R(size, 0.125) + i * step;
      
      if (i % 2) weep(s, U.deep, { x: at, y: h, len: R(size, 0.16 + rnd() * 0.16), w: 3, strength: 0.8, seed: seed + 40 + i });
      rivet(s, { x: at, y: h - rr - 1, r: rr, base: G.base, light: G.lit, dark: G.dark });
      rivet(s, { x: h - rr - 1, y: at, r: rr, base: G.base, light: G.lit, dark: G.dark });
    }
    return settle(s, [...fine(pal.wall), ...rustOn(G.base)], { seed });
  },
  
  wallRibbed(size, seed, pal) {
    const P = ramp(pal.wall); const G = P.by; const U = palette('rust').by;
    const s = createSheet(size, size);
    const rib = Math.max(2, R(size, 0.0625));
    stripes(s, [[G.deep, 1], [G.shadow, 1], [G.base, rib - 4], [G.lit, 2]], { axis: 'x' });
    const rail = R(size, 0.72); const deep = Math.max(2, R(size, 0.03));
    wear(s, { seed, k: 0.88, cells: [4, 2], drift: 0.09, grain: 0.04 });
    runs(s, G.dark, { seed: seed + 8, count: R(size, 0.06) });
    dirtAlong(s, { seed: seed + 1, at: rail + deep, reach: R(size, 0.2), amount: 0.32, side: 1 });
    const rnd = mulberry32(seed + 2);
    for (let i = 0; i < R(size, 0.07); i += 1) weep(s, G.dark, { x: Math.floor(rnd() * size), y: rail + deep, len: R(size, 0.12 + rnd() * 0.3), w: 2, strength: 0.35, seed: seed + 10 + i });
    for (let i = 0; i < R(size, 0.04); i += 1) weep(s, U.deep, { x: Math.floor(rnd() * (size / rib)) * rib + 1, y: 0, len: R(size, 0.14 + rnd() * 0.36), w: 2, strength: 0.75, seed: seed + 30 + i });
    fill(s, G.lit, { x: 0, y: rail, w: size, h: deep });
    wear(s, { seed: seed + 3, k: 0.92, cells: [5, 1], rect: { x: 0, y: rail, w: size, h: deep } });
    seam(s, { from: [0, rail - 1], to: [size - 1, rail - 1], dark: G.dark, light: null });
    seam(s, { from: [0, rail + deep], to: [size - 1, rail + deep], dark: G.dark, light: null });
    return settle(s, [...fine(pal.wall), ...rustOn(G.base)], { seed });
  },
  
  wallBand(size, seed, pal) {
    const P = ramp(pal.wall); const G = P.by; const T = ramp(pal.trim).by;
    const s = createSheet(size, size);
    const y0 = R(size, 0.36); const y1 = R(size, 0.62); const band = { x: 0, y: y0, w: size, h: y1 - y0 };
    fill(s, G.base);
    
    
    const pale = 0.3 * T.base[0] + 0.59 * T.base[1] + 0.11 * T.base[2] > 150;
    fill(s, pale ? T.shadow : T.base, band);
    wear(s, { seed, cells: [3, 2], drift: 0.15, grain: 0.06, k: 0.86 });
    runs(s, G.dark, { seed: seed + 8, count: R(size, 0.09) });
    dirtAlong(s, { seed: seed + 1, at: y1, reach: R(size, 0.2), amount: 0.28, side: 1 });
    dirtAlong(s, { seed: seed + 2, at: y0, reach: R(size, 0.05), amount: 0.18 });
    const rnd = mulberry32(seed + 3);
    for (let i = 0; i < R(size, 0.07); i += 1) weep(s, G.dark, { x: Math.floor(rnd() * size), y: y1, len: R(size, 0.1 + rnd() * 0.3), w: 1 + rnd() * 2, strength: 0.35, seed: seed + 10 + i });
    crack(s, G.deep, { x: R(size, 0.3), y: R(size, 0.02), len: R(size, 0.3), seed: seed + 4, angle: Math.PI * 0.45 });
    seam(s, { from: [0, y0 - 1], to: [size - 1, y0 - 1], dark: G.deep, light: null });
    seam(s, { from: [0, y1], to: [size - 1, y1], dark: G.deep, light: null });
    
    for (const [k, at] of [[5, y0 + 2], [6, y1 - 3]]) chips(s, { seed: seed + k, count: R(size, 0.1), at, off: 2, under: G.shadow, lip: G.base });
    return settle(s, [...fine(pal.wall), ...fine(pal.trim)], { seed });
  },
  
  floorGrating(size, seed, pal) {
    const P = ramp(pal.floor); const F = P.by;
    const s = createSheet(size, size);
    
    
    
    fill(s, [8, 8, 8]);
    noise(s, [null, F.dark, null, null], { seed, freq: 1 / R(size, 0.05), spread: 1.6 });
    const cell = Math.max(4, R(size, 0.0625)); const bar = size >= 128 ? 2 : 1;
    for (let x = 0; x < size; x += cell) {
      fill(s, F.base, { x, y: 0, w: bar, h: size });
      fill(s, F.lit, { x, y: 0, w: 1, h: size });
    }
    for (let y = 0; y < size; y += cell) {
      fill(s, F.base, { x: 0, y, w: size, h: bar });
      fill(s, F.lit, { x: 0, y, w: size, h: 1 });
    }
    wear(s, { seed: seed + 1, k: 0.86, cells: [2, 2] });
    return settle(s, [...fine(pal.floor), [8, 8, 8]], { seed });
  },
  
  floorConcrete(size, seed, pal, { litter = 'straw' } = {}) {
    const P = ramp(pal.floor); const C = P.by;
    const s = createSheet(size, size); const stops = [...fine(pal.floor)];
    fill(s, C.base);
    wear(s, { seed, k: 0.88, drift: 0.13, grain: 0.1, cells: [2, 2] });
    speckle(s, C.deep, { seed: seed + 1, density: 0.02 });
    speckle(s, C.lit, { seed: seed + 2, density: 0.02 });
    crack(s, C.dark, { x: R(size, 0.2), y: R(size, 0.1), len: R(size, 0.7), seed, angle: Math.PI * 0.4 });
    crack(s, C.dark, { x: R(size, 0.75), y: R(size, 0.9), len: R(size, 0.35), seed: seed + 3, angle: -Math.PI * 0.6 });
    if (litter === 'water') {
      
      const wet = WATER_STOPS[1];
      for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
        const n = 0.5 * wrapNoise(x, y, size, 1, 3, seed + 5) + 0.3 * wrapNoise(x, y, size, 4, 5, seed + 6) + 0.2 * wrapNoise(x, y, size, 11, 9, seed + 8);
        const t = 0.7 * smooth((n - 0.3) / 0.42); if (t > 0) set(s, x, y, mixed(get(s, x, y), wet, t));
      }
      for (const t of [0.2, 0.35, 0.5, 0.65]) stops.push(mixed(C.base, wet, t));
    }
    settle(s, stops, { seed });
    if (litter === 'straw') {
      const T = palette('straw').by;
      scratches(s, T.shadow, { seed: seed + 7, count: R(size, 0.3), minLen: R(size, 0.02), maxLen: R(size, 0.07) });
      scratches(s, T.base, { seed: seed + 5, count: R(size, 0.3), minLen: R(size, 0.03), maxLen: R(size, 0.09) });
      scratches(s, T.lit, { seed: seed + 6, count: R(size, 0.12), minLen: R(size, 0.02), maxLen: R(size, 0.06) });
    }
    return s;
  },
  
  floorTiles(size, seed, pal) {
    const P = ramp(pal.floor); const F = P.by;
    const s = createSheet(size, size); const tile = Math.max(6, R(size, 0.25));
    for (let y = 0; y < size; y += tile) for (let x = 0; x < size; x += tile) { const k = 0.95 + 0.1 * hash2(x, y, seed); fill(s, F.base.map((c) => c * k), { x, y, w: tile, h: tile }); }
    wear(s, { seed, k: 0.92, drift: 0.1, grain: 0.045, cells: [2, 2] });
    for (let at = 0; at < size; at += tile) for (const axis of ['x', 'y']) dirtAlong(s, { seed: seed + at + (axis === 'x' ? 1 : 2), axis, at, reach: R(size, 0.05), amount: 0.22 });
    for (let x = 0; x < size; x += tile) fill(s, F.dark, { x, y: 0, w: 1, h: size });
    for (let y = 0; y < size; y += tile) fill(s, F.dark, { x: 0, y, w: size, h: 1 });
    
    scratches(s, F.lit, { seed: seed + 1, count: R(size, 0.12), minLen: R(size, 0.02), maxLen: R(size, 0.06), angle: 0.2, jitter: 0.1 });
    return settle(s, fine(pal.floor), { seed });
  },
  
  ceilingTrunking(size, seed, pal) {
    const P = ramp(pal.ceiling); const C = P.by;
    const s = createSheet(size, size);
    fill(s, C.base);
    const h = R(size, 0.5);
    
    const y0 = R(size, 0.4); const y1 = R(size, 0.6);
    fill(s, C.lit, { x: 0, y: y0, w: size, h: y1 - y0 });
    wear(s, { seed, cells: [2, 3] });
    for (const at of [y0, y1]) dirtAlong(s, { seed: seed + at, at, reach: R(size, 0.1), amount: 0.25 });
    dirtAlong(s, { seed: seed + 2, axis: 'y', at: h, reach: R(size, 0.05), amount: 0.2 });
    seam(s, { from: [h, 0], to: [h, size - 1], dark: C.dark, light: C.base });
    seam(s, { from: [0, y0], to: [size - 1, y0], dark: C.dark, light: C.lit });
    seam(s, { from: [0, y1], to: [size - 1, y1], dark: C.dark, light: null });
    const rr = size >= 128 ? 2 : 1;
    for (let i = 0; i < 6; i += 1) rivet(s, { x: R(size, 0.08) + i * R(size, 0.17), y: (y0 + y1) >> 1, r: rr, base: C.base, light: C.lit, dark: C.dark });
    return settle(s, fine(pal.ceiling), { seed });
  },
  
  pipe(size, seed, pal, { rusty = true } = {}) {
    const P = rusty ? palette('rust') : palette('steel'); const B = P.by;
    const s = createSheet(size, size);
    
    gradient(s, P, { rect: { x: 0, y: 0, w: size, h: R(size, 0.35) }, axis: 'y', from: 1, to: 5, dither: true });
    gradient(s, P, { rect: { x: 0, y: R(size, 0.35), w: size, h: size - R(size, 0.35) }, axis: 'y', from: 5, to: 1, dither: true });
    
    const fx = R(size, 0.5);
    fill(s, B.dark, { x: fx - 2, y: 0, w: 4, h: size });
    fill(s, B.hi, { x: fx - 3, y: 0, w: 1, h: size });
    fill(s, B.hi, { x: fx + 2, y: 0, w: 1, h: size });
    speckle(s, B.dark, { seed, density: 0.03 });
    scratches(s, B.deep, { seed: seed + 1, count: R(size, 0.06), minLen: R(size, 0.05), maxLen: R(size, 0.2), angle: Math.PI / 2, jitter: 0.05 });
    grime(s, { seed: seed + 2, strength: 0.25, freq: 1 / R(size, 0.2) });
    return quantise(s, P);
  },
  




  rustedIron(size, seed) {
    const P = palette('rust'); const U = P.by; const s = createSheet(size, size);
    fill(s, U.deep);
    noise(s, [U.dark, null, null, null, null, U.shadow, U.shadow], { seed, freq: 1 / R(size, 0.3), octaves: 2, spread: 1.4 });
    scratches(s, U.dark, { seed: seed + 1, count: R(size, 0.16), minLen: R(size, 0.12), maxLen: R(size, 0.5), angle: Math.PI / 2, jitter: 0.03 });
    scratches(s, U.base, { seed: seed + 2, count: R(size, 0.06), minLen: R(size, 0.05), maxLen: R(size, 0.2), angle: Math.PI / 2, jitter: 0.03 });
    speckle(s, U.base, { seed: seed + 3, density: 0.008 });
    grime(s, { seed: seed + 4, strength: 0.22, freq: 1 / R(size, 0.3) });
    return quantise(s, P);
  },
  
  door(size, seed, pal) {
    const P = ramp(pal.trim); const D = P.by; const S = palette('steel').by; const Br = palette('brass').by;
    const s = createSheet(size, size);
    fill(s, D.base);
    
    const ix = R(size, 0.12); const iy = R(size, 0.1); const iw = size - 2 * ix; const ih = R(size, 0.5);
    seam(s, { from: [ix, iy], to: [ix + iw, iy], dark: D.dark, light: D.hi });
    seam(s, { from: [ix, iy + ih], to: [ix + iw, iy + ih], dark: D.dark, light: D.hi });
    seam(s, { from: [ix, iy], to: [ix, iy + ih], dark: D.dark, light: D.hi });
    seam(s, { from: [ix + iw, iy], to: [ix + iw, iy + ih], dark: D.dark, light: D.hi });
    
    const wx = R(size, 0.3); const wy = R(size, 0.2); const ww = R(size, 0.4); const wh = R(size, 0.16);
    fill(s, [10, 12, 14], { x: wx, y: wy, w: ww, h: wh });
    fill(s, [40, 48, 56], { x: wx + 2, y: wy + 2, w: R(size, 0.08), h: 1 });
    seam(s, { from: [wx, wy - 1], to: [wx + ww, wy - 1], dark: D.dark, light: D.hi });
    seam(s, { from: [wx, wy + wh], to: [wx + ww, wy + wh], dark: D.dark, light: D.hi });
    
    fill(s, S.base, { x: 0, y: R(size, 0.8), w: size, h: size - R(size, 0.8) });
    stripes(s, [[S.base, 3], [S.shadow, 1], [S.lit, 1]], { rect: { x: 0, y: R(size, 0.8), w: size, h: size - R(size, 0.8) }, axis: 'y' });
    seam(s, { from: [0, R(size, 0.8) - 1], to: [size - 1, R(size, 0.8) - 1], dark: D.dark, light: null });
    
    const hx = R(size, 0.8); const hy = R(size, 0.66);
    fill(s, Br.base, { x: hx, y: hy, w: R(size, 0.1), h: Math.max(2, R(size, 0.03)) });
    set(s, hx, hy, Br.hi);
    wear(s, { seed, cells: [2, 3], k: 0.86 });
    dirtAlong(s, { seed: seed + 1, at: R(size, 0.8), reach: R(size, 0.14), amount: 0.3 });
    settle(s, [...fine(pal.trim), S.deep, S.base, S.shadow, S.lit, Br.base, Br.hi, [10, 12, 14], [40, 48, 56]], { seed });
    blood(s, { x: R(size, 0.55), y: R(size, 0.5), r: R(size, 0.05), seed: seed + 50, drips: 3 });
    return s;
  },
  
  grille(size, seed) {
    const P = palette('steel'); const S = P.by;
    const s = createSheet(size, size);
    fill(s, S.shadow);
    const louvre = Math.max(3, R(size, 0.0625));
    stripes(s, [[[8, 9, 10], 1], [S.dark, 1], [S.base, louvre - 3], [S.lit, 1]], { axis: 'y' });
    const fr = Math.max(2, R(size, 0.05));
    fill(s, S.base, { x: 0, y: 0, w: size, h: fr }); fill(s, S.base, { x: 0, y: size - fr, w: size, h: fr });
    fill(s, S.base, { x: 0, y: 0, w: fr, h: size }); fill(s, S.base, { x: size - fr, y: 0, w: fr, h: size });
    seam(s, { from: [fr, fr], to: [size - fr, fr], dark: S.dark, light: S.hi });
    seam(s, { from: [fr, size - fr], to: [size - fr, size - fr], dark: S.dark, light: null });
    grime(s, { seed, strength: 0.3, freq: 1 / R(size, 0.2) });
    return quantise(s, [...P.stops, [8, 9, 10]]);
  },
  
  sign(size, seed, pal, { line1 = 'DECK', line2 = '01' } = {}) {
    
    const [tr, tg, tb] = [16, 8, 0].map((q) => (pal.trim >> q) & 255); const k = Math.min(1, 62 / (0.3 * tr + 0.59 * tg + 0.11 * tb));
    const dark = k > 0.6 ? pal.trim : (Math.round(tr * k) << 16) | (Math.round(tg * k) << 8) | Math.round(tb * k);
    const P = ramp(dark); const D = P.by;
    const s = createSheet(size, size);
    fill(s, D.deep);
    const border = Math.max(3, R(size, 0.08));
    const period = Math.max(4, R(size, 0.0625));
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const onBorder = x < border || y < border || x >= size - border || y >= size - border;
        if (!onBorder) continue;
        set(s, x, y, ((((x + y) % period) + period) % period) < period / 2 ? HAZARD_YELLOW : HAZARD_BLACK);
      }
    }
    wear(s, { seed, k: 0.9, cells: [2, 2] });
    const worn = (c) => [0.7, 0.85, 1].map((k) => c.map((v) => v * k));
    settle(s, [...fine(dark), ...worn(HAZARD_YELLOW), ...worn(HAZARD_BLACK)], { seed });
    const big = Math.max(1, Math.floor((size - 2 * border - 4) / textWidth(line2, 1)));
    const small = Math.max(1, Math.floor((size - 2 * border - 4) / textWidth(line1, 1)));
    const ink = [236, 232, 220]; const ink2 = [12, 12, 12];
    const w1 = textWidth(line1, small); const w2 = textWidth(line2, big);
    text(s, line1, { x: (size - w1) >> 1, y: border + R(size, 0.06), scale: small, colour: ink, shadow: ink2 });
    text(s, line2, { x: (size - w2) >> 1, y: border + R(size, 0.06) + 5 * small + R(size, 0.08), scale: big, colour: ink, shadow: ink2 });
    return s;
  },
  
  deckLamp(size, seed, pal, { line = '01', down = false } = {}) {
    const glass = [11, 15, 14]; const s = createSheet(size, size); fill(s, glass);
    noise(s, [null, [15, 20, 18], null, null], { seed, freq: 1 / R(size, 0.1), spread: 1 }); quantise(s, [glass, [15, 20, 18]]);
    const scale = Math.max(1, Math.floor((size * 0.84) / textWidth(line, 1)));
    text(s, line, { x: (size - textWidth(line, scale)) >> 1, y: R(size, 0.09), scale, colour: [255, 186, 82] });
    const ink = down ? [255, 186, 82] : [62, 46, 24]; const h = R(size, 0.17); const top = size - R(size, 0.08) - h;
    for (let y = 0; y < h; y += 1) { const half = Math.round((1 - y / h) * h); fill(s, ink, { x: (size >> 1) - half, y: top + y, w: half * 2, h: 1 }); }
    return s;
  },
  
  deckFigure(size, seed, pal, { figure = '0' } = {}) {
    const s = createSheet(size, size); const ink = [232, 226, 206];
    fill(s, ink); noise(s, [[20, 20, 20], ink, ink, ink, ink, ink, ink], { seed, freq: 1 / R(size, 0.05), spread: 1 });
    const mask = createSheet(size, size); const scale = Math.floor(size / 5);
    text(mask, figure, { x: (size - scale * 3) >> 1, y: (size - scale * 5) >> 1, scale, colour: [255, 255, 255] });
    for (let i = 0; i < s.data.length; i += 4) {
      const worn = s.data[i] < 110; s.data[i + 3] = mask.data[i] > 0 && !worn ? 255 : 0;
      [s.data[i], s.data[i + 1], s.data[i + 2]] = ink;
    }
    return s;
  },
  




  restArea(size, seed) {
    const plate = [18, 104, 62]; const worn = [13, 82, 49]; const rim = [140, 255, 190]; const ink = [244, 250, 240];
    const s = createSheet(size, size);
    fill(s, plate);
    noise(s, [null, worn, null, null], { seed, freq: 1 / R(size, 0.09), spread: 1 });
    quantise(s, [plate, worn]);
    const b = Math.max(2, R(size, 0.03));
    fill(s, rim, { x: 0, y: 0, w: size, h: b }); fill(s, rim, { x: 0, y: size - b, w: size, h: b });
    fill(s, rim, { x: 0, y: 0, w: b, h: size }); fill(s, rim, { x: size - b, y: 0, w: b, h: size });
    const arm = R(size, 0.27); const bar = R(size, 0.1); const top = R(size, 0.07);
    fill(s, ink, { x: (size - arm) >> 1, y: top + ((arm - bar) >> 1), w: arm, h: bar });
    fill(s, ink, { x: (size - bar) >> 1, y: top, w: bar, h: arm });
    const scale = Math.max(1, Math.floor((size * 7) / 128));
    const x = (size - textWidth('REST', scale)) >> 1;
    text(s, 'REST', { x, y: R(size, 0.38), scale, colour: ink });
    text(s, 'AREA', { x, y: R(size, 0.68), scale, colour: ink });
    return s;
  },
  
  hazardStripes(size, seed) {
    const s = createSheet(size, size);
    const period = Math.max(6, R(size, 0.125));
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) set(s, x, y, ((((x + y) % period) + period) % period) < period / 2 ? HAZARD_YELLOW : HAZARD_BLACK);
    }
    grime(s, { seed, strength: 0.35, freq: 1 / R(size, 0.15) });
    return quantise(s, [HAZARD_YELLOW, [150, 122, 34], HAZARD_BLACK, [14, 13, 11]]);
  },
  
  hessian(size, seed) {
    const P = ramp(0x84725a); const T = P.by;
    const s = createSheet(size, size);
    weave(s, [[T.shadow, 2], [T.deep, 1]], [[T.base, 2], [T.shadow, 1]], { mix: 'twill' });
    speckle(s, T.dark, { seed, density: 0.04 });
    grime(s, { seed: seed + 1, strength: 0.3, freq: 1 / R(size, 0.2) });
    return quantise(s, P);
  },
  
  woodSlats(size, seed) {
    const P = palette('leather'); const W = P.by;      
    const s = createSheet(size, size);
    const plank = Math.max(6, R(size, 0.17));
    stripes(s, [[W.dark, 1], [W.shadow, 1], [W.base, plank - 3], [W.lit, 1]], { axis: 'x' });
    scratches(s, W.shadow, { seed, count: R(size, 0.5), minLen: R(size, 0.1), maxLen: R(size, 0.4), angle: Math.PI / 2, jitter: 0.03 });
    scratches(s, W.lit, { seed: seed + 1, count: R(size, 0.25), minLen: R(size, 0.08), maxLen: R(size, 0.3), angle: Math.PI / 2, jitter: 0.03 });
    speckle(s, W.dark, { seed: seed + 2, density: 0.015 });
    grime(s, { seed: seed + 3, strength: 0.3, freq: 1 / R(size, 0.2) });
    return quantise(s, P);
  },
  
  rubberBelt(size, seed) {
    const P = ramp(0x3a3d40); const B = P.by;
    const s = createSheet(size, size);
    stripes(s, [[B.dark, 1], [B.base, 4], [B.lit, 1]], { axis: 'y' });
    scratches(s, B.hi, { seed, count: R(size, 0.06), minLen: R(size, 0.04), maxLen: R(size, 0.15), angle: 0, jitter: 0.1 });
    grime(s, { seed: seed + 1, strength: 0.3, freq: 1 / R(size, 0.2) });
    quantise(s, P);
    blood(s, { x: R(size, 0.4), y: R(size, 0.45), r: R(size, 0.07), seed: seed + 60, drips: 0 });
    return s;
  },
  



  brushedSteel(size, seed) {
    const s = createSheet(size, size); const T = STEEL_STOPS;
    const rnd = mulberry32(seed + 1);
    
    const waves = [[1, 1], [1, -2], [2, 1], [3, -1], [2, 3]].map(([u, v]) => [u, v, rnd() * Math.PI * 2]);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        let n = 0;
        for (const [u, v, ph] of waves) n += Math.sin((u * x + v * y) / size * Math.PI * 2 + ph);
        set(s, x, y, T[n < -1.9 ? 2 : n > 1.9 ? 4 : 3]);
      }
    }
    let len = 1;
    for (let i = 0; i < size * 6; i += 1) {
      
      const y = (i >> 1) % size; const x0 = Math.floor(rnd() * size); const d = i % 2 ? 1 : -1;
      if (d < 0) len = R(size, 0.06 + rnd() * 0.16);
      for (let x = x0; x < x0 + len; x += 1) {
        const p = get(s, x % size, y); const at = T.findIndex((c) => c[0] === p[0]);
        set(s, x % size, y, T[Math.max(1, Math.min(5, at + d))]);
      }
    }
    speckle(s, T[0], { seed: seed + 2, density: 0.006 });
    
    scratches(s, T[6], { seed: seed + 3, count: R(size, 0.1), minLen: R(size, 0.06), maxLen: R(size, 0.2), angle: 0, jitter: 0.02 });
    return s;
  },
  
  water(size, seed) {
    const s = createSheet(size, size);
    noise(s, WATER_STOPS, { seed, freq: 1 / R(size, 0.2), spread: 1.3 });
    const rnd = mulberry32(seed + 3);
    for (let i = 0; i < R(size, 0.08); i += 1) {
      crack(s, [64, 78, 92], { x: R(size, rnd()), y: R(size, rnd()), len: R(size, 0.15 + rnd() * 0.2), seed: seed + 100 + i, angle: (rnd() - 0.5) * 0.6, wander: 0.15 });
    }
    return quantise(s, [...WATER_STOPS, [64, 78, 92]]);
  },
  
  vinyl(size, seed) {
    const P = ramp(0x2a2a2e); const V = P.by;
    const s = createSheet(size, size);
    fill(s, V.base);
    noise(s, [null, V.shadow, null, null, V.lit], { seed, freq: 1 / R(size, 0.15), spread: 1.4 });
    const rnd = mulberry32(seed + 1);
    for (let i = 0; i < 4; i += 1) {
      crack(s, V.hi, { x: R(size, rnd()), y: R(size, rnd()), len: R(size, 0.3), seed: seed + 10 + i, angle: rnd() * Math.PI, wander: 0.2 });
    }
    const zx = R(size, 0.5);
    for (let y = 0; y < size; y += 2) { set(s, zx, y, V.hi); set(s, zx + 1, y + 1, V.dark); }
    grime(s, { seed: seed + 2, strength: 0.2, freq: 1 / R(size, 0.2) });
    return quantise(s, P);
  },
};

export const STATION_RECIPES = Object.freeze(Object.keys(RECIPES));


export const ARCHETYPE_SURFACES = Object.freeze({
  stock: { floor: 'floorConcrete', litter: 'straw', pipeRusty: true },
  processing: { floor: 'floorTiles', litter: null, pipeRusty: false },
  dark: { floor: 'floorGrating', litter: 'water', pipeRusty: true },
});






export function stationKit(arch, { size = 128, seed = 1, deckNo = 1 } = {}) {
  const pal = arch.palette;
  const surf = ARCHETYPE_SURFACES[arch.name] || ARCHETYPE_SURFACES.stock;
  const small = Math.max(64, size >> 1);
  const kit = {
    wallA: RECIPES.wallPlate(size, seed + 1, pal),
    wallB: RECIPES.wallRibbed(size, seed + 2, pal),
    wallC: RECIPES.wallBand(size, seed + 3, pal),
    floor: RECIPES[surf.floor](size, seed + 4, pal, { litter: surf.litter }),
    floorAlt: RECIPES.floorConcrete(size, seed + 5, pal, { litter: surf.litter }),
    ceiling: RECIPES.ceilingTrunking(size, seed + 6, pal),
    pipe: RECIPES.pipe(small, seed + 7, pal, { rusty: surf.pipeRusty }),
    door: RECIPES.door(size, seed + 8, pal),
    grille: RECIPES.grille(small, seed + 9, pal),
    sign: RECIPES.sign(size, seed + 10, pal, { line1: arch.name === 'processing' ? 'PROC' : arch.name === 'dark' ? 'DECK' : 'STOCK', line2: String(deckNo).padStart(2, '0') }),
    stripes: RECIPES.hazardStripes(small, seed + 11),
    hessian: RECIPES.hessian(small, seed + 12),
    wood: RECIPES.woodSlats(small, seed + 13),
    rubber: RECIPES.rubberBelt(small, seed + 14),
    water: RECIPES.water(size, seed + 15),
    vinyl: RECIPES.vinyl(small, seed + 16),
    steel: RECIPES.brushedSteel(small, seed + 17),
    rust: RECIPES.rustedIron(small, seed + 18),
    concrete: paintMaterial('concrete', { size: small, seed: seed + 19 }),
    straw: paintMaterial('straw', { size: small, seed: seed + 20 }),
    brass: paintMaterial('brass', { size: small, seed: seed + 21 }),
  };
  return kit;
}

export const KIT_NAMES = Object.freeze([
  'wallA', 'wallB', 'wallC', 'floor', 'floorAlt', 'ceiling', 'pipe', 'door', 'grille', 'sign', 'stripes',
  'hessian', 'wood', 'rubber', 'water', 'vinyl', 'steel', 'rust', 'concrete', 'straw', 'brass',
]);


export function meanHue(sheet) {
  let r = 0; let g = 0; let b = 0; const n = sheet.width * sheet.height;
  for (let i = 0; i < n; i += 1) { r += sheet.data[i * 4]; g += sheet.data[i * 4 + 1]; b += sheet.data[i * 4 + 2]; }
  r /= n; g /= n; b /= n;
  return { mean: [r, g, b], hue: hueOf([r, g, b]), sat: satOf([r, g, b]) };
}
export function hueOf([r, g, b]) {
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const d = max - min;
  if (d === 0) return 0;
  let h;
  if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return h;
}
export function satOf([r, g, b]) {
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}
export function hueDistance(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }


export const _ops = Object.freeze({ dither, get, hash2, twill });
