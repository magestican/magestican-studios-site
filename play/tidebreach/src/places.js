


import { shell, turned } from './armour.js';

const TAU = Math.PI * 2;
const pick = (r, list) => list[Math.floor(r() * list.length)];




function stack(r, s) {
  const parts = []; const n = 2 + Math.round(r() * 2); let high = 0;
  for (let i = 0; i < n; i += 1) {
    const a = r() * TAU; const off = i ? s * 0.6 : 0; const w = s * (i ? 0.34 + r() * 0.2 : 0.74); const h = s * (i ? 0.55 + r() * 0.6 : 1.5 + r() * 0.7); high = Math.max(high, h);
    const [x, z] = [Math.cos(a) * off, Math.sin(a) * off]; const lean = (r() - 0.5) * s * 0.4; const rows = [[0, w * 1.15, w * 1.1]]; const steps = 5;
    for (let k = 1; k < steps; k += 1) { const t = k / steps; const q = w * (1.05 - 0.55 * t) * (0.9 + r() * 0.24); rows.push([t - 0.04, q * 1.08, q], [t + 0.03, q * 0.93, q * 0.88]); } 
    rows.push([1, w * 0.24, w * 0.2]);
    parts.push(shell([[x, -1.5, z], [x + lean * 0.3, h * 0.5, z], [x + lean, h, z]], rows, { color: pick(r, [0x6b6250, 0x5d5646, 0x776b55]), form: 'round', n: 3.4, around: 7, along: 5, bands: [[0.86, 1, pick(r, [0x4a5a2a, 0x54622e])]] }));
    for (let k = 0; k < 5; k += 1) { const b = r() * TAU; const q = w * 0.86; const top = h * (0.5 + r() * 0.35); const [cx, cz] = [Math.cos(b), Math.sin(b)]; const X = x + lean * 0.5; parts.push(shell([[X + cx * q * 0.8, top, z + cz * q * 0.8], [X + cx * q * 1.1, top * 0.6, z + cz * q * 1.1], [X + cx * q * 1.24, top * 0.18, z + cz * q * 1.24]], [[0, 0.7, 0.12], [0.5, 0.5, 0.1], [1, 0.08, 0.04]], { color: pick(r, [0x5f6a26, 0x6e6a2a, 0x4c5a24]), up: [cx, 0.01, cz] })); } 
  }
  return [parts, high];
}


function smoker(r, s) {
  const parts = []; const n = 3 + Math.round(r() * 3); let high = 0;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU + r(); const off = i ? s * (0.45 + r() * 0.25) : 0; const h = s * (i ? 0.8 + r() * 0.9 : 1.9 + r() * 0.5); const w = s * (i ? 0.26 + r() * 0.1 : 0.4); high = Math.max(high, h);
    const [x, z] = [Math.cos(a) * off, Math.sin(a) * off]; const [lx, lz] = [(r() - 0.5) * s * 0.4, (r() - 0.5) * s * 0.3];
    parts.push(shell([[x, -1, z], [x + lx * 0.3, h * 0.45, z + lz], [x + lx, h, z + lz * 0.6]], [[0, w * 1.9, w * 1.8], [0.18, w * 1.15, w], [0.42, w * 0.95, w * 1.05], [0.6, w * 0.6, w * 0.66], [0.85, w * 0.62, w * 0.55], [1, w * 0.4, w * 0.4]],
      { color: pick(r, [0x2c2624, 0x3a302b, 0x241f1e]), form: 'round', n: 2.2, around: 7, along: 5, bands: [[0.84, 1, pick(r, [0xb07a2c, 0x9a5a24])]], ends: [0x1a1210, 0xff6a1e] }));
  }
  parts.push(shell([[-s * 0.9, 0, 0], [0, 0.4, 0], [s * 0.9, 0, 0]], [[0, s * 0.3, 0.5], [0.5, s * 0.85, 1.3], [1, s * 0.3, 0.5]], { color: 0x2a2321, form: 'round', n: 2, around: 7 }));
  return [parts, high];
}


function salt(r, s) {
  const parts = []; const n = 7 + Math.round(r() * 3); let high = 0;
  for (let i = 0; i < n; i += 1) {
    const a = i * 2.4 + r() * 0.8; const out = Math.sqrt(i / n); const off = s * 0.74 * out; const h = s * (1.9 - 1.35 * out) * (0.7 + r() * 0.55); const w = s * (0.36 - 0.12 * out) * (0.85 + r() * 0.3); high = Math.max(high, h); const [x, z] = [Math.cos(a) * off, Math.sin(a) * off]; const rows = []; const steps = 5;
    for (let k = 0; k <= steps; k += 1) { const t = k / steps; const q = w * (1.35 - 1.15 * t ** 0.8) * (0.86 + r() * 0.3); rows.push([t, q, q * (0.8 + r() * 0.35)]); }
    parts.push(shell([[x, -0.8, z], [x + (r() - 0.5) * s * 0.12, h * 0.5, z], [x + (r() - 0.4) * Math.cos(a) * s * 0.2, h, z + (r() - 0.4) * Math.sin(a) * s * 0.2]], rows, { color: pick(r, [0xf2eee4, 0xdcd3c4, 0xefe2d4]), form: 'round', n: 2.6, around: 7, along: 5, bands: [[0, 0.2, 0xc09c84], [0.2, 0.34, 0xd8c0aa]] }));
  }
  parts.push(shell([[-s, 0, 0], [0, 0.5, 0], [s, 0, 0]], [[0, s * 0.3, 0.3], [0.5, s * 0.95, 0.9], [1, s * 0.3, 0.3]], { color: 0xe9e2d6, form: 'round', n: 2, around: 7 }));
  return [parts, high];
}

const PAINT = [[0x7f97a1, 0xa4472f], [0xa05a38, 0x7c3a26], [0x7d8a6c, 0xa8492c], [0x5b7284, 0xb5562f]]; 

function hull(r, path, w, d, up) {
  const [side, red] = pick(r, PAINT); const o = { form: 'round', up, around: 8, along: 5 };
  return [shell(path, [[0, w, d * 0.56, 0, d * 0.44], [0.4, w, d * 0.56, 0, d * 0.44], [0.68, w * 0.8, d * 0.58, 0, d * 0.48], [0.88, w * 0.38, d * 0.54, 0, d * 0.64], [1, w * 0.03, d * 0.4, 0, d * 0.94]], { ...o, color: side, n: 7, ends: [0x15100d, side] }),
    shell(path, [[0, w * 0.95, d * 0.5, 0, -d * 0.5], [0.4, w * 0.95, d * 0.5, 0, -d * 0.5], [0.68, w * 0.72, d * 0.5, 0, -d * 0.44], [0.86, w * 0.26, d * 0.42, 0, -d * 0.24], [0.95, w * 0.02, d * 0.3, 0, d * 0.02]], { ...o, color: red, n: 6, under: 2, ends: [0x15100d, red] }),
    shell(path, [[0, w * 1.02, d * 0.05, 0, -d * 0.06], [0.4, w * 1.02, d * 0.05, 0, -d * 0.06], [0.68, w * 0.81, d * 0.05, 0, -d * 0.05], [0.86, w * 0.4, d * 0.05], [0.95, w * 0.05, d * 0.04, 0, d * 0.06]], { ...o, color: 0xc9bea4, n: 7 }),
    shell(path, [[0, w * 0.86, d * 0.05, 0, d * 0.99], [0.4, w * 0.86, d * 0.05, 0, d * 0.99], [0.68, w * 0.68, d * 0.05, 0, d * 1.05], [0.88, w * 0.28, d * 0.05, 0, d * 1.17]], { ...o, color: 0x8a6a4c, n: 7 })];
}

function wreck(r, s, kind) {
  const parts = []; const turn = r() * TAU; const k = kind % 3; const RUST = [0x8a4c30, 0x9a5a36];
  if (k === 0) { 
    const [x, z] = [Math.cos(turn) * s, Math.sin(turn) * s]; const h = s * 1.7; parts.push(...hull(r, [[-x * 0.95, -s * 0.55, -z * 0.95], [x * 0.95, h * 0.88, z * 0.95]], s * 0.42, s * 0.46, [0, 1, 0]));
    parts.push(turned([[x * 0.1, h * 0.55, z * 0.1], [-x * 0.35, h * 1.15, -z * 0.35]], [[0, 0.4], [1, 0.16]], 0x8a6a4c)); return [parts, h];
  }
  const long = s * 1.3; const [x, z] = [Math.cos(turn) * long, Math.sin(turn) * long]; const [nx, nz] = [-z / long, x / long];
  if (k === 1) { 
    const d = s * 0.42; const lean = (r() < 0.5 ? 1 : -1) * 0.22; const up = [nx * lean, 1, nz * lean]; const on = (t, v, across = 0) => [x * t + nx * (lean * v + across), d * 0.7 + v, z * t + nz * (lean * v + across)];
    parts.push(...hull(r, [on(-1, 0), on(0, 0), on(1, s * 0.06)], s * 0.4, d, up));
    const box = (t0, t1, v, w, hh, color) => parts.push(shell([on(t0, v), on(t1, v)], [[0, w, hh], [1, w * 0.94, hh]], { color, form: 'round', n: 9, around: 8, up }));
    box(-0.82, -0.28, d + s * 0.13, s * 0.33, s * 0.14, 0xd8ccb0); box(-0.76, -0.38, d + s * 0.38, s * 0.28, s * 0.13, 0xcabda0); box(-0.44, -0.36, d + s * 0.41, s * 0.285, s * 0.05, 0x181b1c); box(0.02, 0.24, d + s * 0.06, s * 0.2, s * 0.07, 0x54483a); box(0.34, 0.52, d + s * 0.06, s * 0.17, s * 0.07, 0x54483a);
    parts.push(turned([on(-0.66, d + s * 0.45), on(-0.7, d + s * 0.95)], [[0, s * 0.11], [1, s * 0.1]], 0xa4472f, { bands: [[0.72, 1, 0x1b1b1a]] }));
    parts.push(turned([on(0.29, d), on(0.27, d + s * 1.15)], [[0, 0.42], [1, 0.14]], 0x8a6a4c), turned([on(0.28, d + s * 0.2), on(0.62, d + s * 0.75, s * 0.2)], [[0, 0.24], [1, 0.14]], 0x8a6a4c), turned([on(0.275, d + s * 0.92, -s * 0.22), on(0.275, d + s * 0.92, s * 0.22)], [[0, 0.14], [1, 0.14]], 0x8a6a4c));
    return [parts, d * 1.7 + s];
  }
  const w = s * 0.5; const up = [nx, 0.28, nz]; parts.push(...hull(r, [[x * 0.02, w * 0.62, z * 0.02], [x * 1.05, w * 0.72, z * 1.05]], w * 0.9, w, up)); 
  parts.push(turned([[-x, 0.3, -z], [x * 0.1, 0.5, z * 0.1]], [[0, 0.5], [1, 0.6]], RUST[0]));
  for (let i = 0; i < 7; i += 1) { const t = -0.08 - i * 0.14; const q = w * (1.25 - i * 0.07); const [fx, fz] = [x * t, z * t]; for (const e of [-1, 1]) { const cut = (i * 5 + (e > 0 ? 2 : 0)) % 4 ? 1 : 0.6; parts.push(turned([[fx, 0, fz], [fx + nx * q * e, q * 0.5, fz + nz * q * e], [fx + nx * q * 0.98 * e, q * 1.75 * cut, fz + nz * q * 0.98 * e]], [[0, 0.5], [1, 0.26]], RUST[i % 2], { along: 5 })); } }
  return [parts, w * 1.8];
}


function basalt(r, s) {
  const parts = []; const w = Math.max(1.5, s * 0.235); let high = 0; const shift = (r() - 0.5) * s * 0.5;
  for (let q = -3; q <= 3; q += 1) for (let p = -3; p <= 3; p += 1) {
    const x = w * 1.74 * (q + p / 2); const z = w * 1.5 * p; const d = Math.hypot(x, z) / s; if (d > 0.97) continue;
    const h = s * (0.35 + 1.45 * Math.max(0, 1 - Math.hypot(x - shift, z) / s) ** 0.8) * (0.72 + r() * 0.45); high = Math.max(high, h);
    parts.push(turned([[x, -1, z], [x + (r() - 0.5) * 0.25, h, z]], [[0, w], [1, w * 0.97]], pick(r, [0x6c7586, 0x5a6273, 0x7d8594, 0x626a7b]), { around: 6, along: 1, ends: [0x222222, pick(r, [0xa9b3c4, 0x949eb0])] }));
  }
  return [parts, high];
}


const AVENUE = {
  sky: 0x393a37, haze: 0x4b4a45, density: 0.0017, air: 1, sun: [0xf6e6d0, 4.3], dome: [0x98a09f, 0x37302a, 1.15], foam: 0x3a2e21, track: 0x120e0a,
  floor: { mudA: [0.026, 0.021, 0.016], mudB: [0.082, 0.068, 0.052], silt: [0.142, 0.124, 0.099], moss: [0.026, 0.030, 0.016], slab: [0.108, 0.100, 0.084], street: 1, wet: 0 },
  wall: [1, 1, 1], foot: [0.018, 0.022, 0.013], litter: [0x5d574c, 0x4a4339, 0x6b5f4c, 0x3c372f], map: ['#2a251e', '#77705f', '#0f1614'],
};
export const PLACES = {
  avenue: AVENUE,
  kelp: {
    sky: 0x38462f, haze: 0x47573c, density: 0.0021, air: 1, sun: [0xeaf0c4, 3.5], dome: [0x93b08c, 0x28301c, 1.25], foam: 0x2f3a20, track: 0x0c1208, rock: stack,
    floor: { mudA: [0.014, 0.024, 0.012], mudB: [0.046, 0.068, 0.030], silt: [0.104, 0.116, 0.062], moss: [0.020, 0.052, 0.014], slab: [0.07, 0.085, 0.055], street: 0.35, wet: 0.02 },
    wall: [0.85, 1.45, 0.8], foot: [0.014, 0.030, 0.010], litter: [0x4a5a34, 0x6a5a3c, 0x39482a, 0x7a4a3a], map: ['#1e2a17', '#6b7a4c', '#0d1a14'],
  },
  vents: {
    sky: 0x33201a, haze: 0x50301f, density: 0.0022, air: 1, sun: [0xffb07a, 3.0], dome: [0x80706a, 0x4e2413, 1.05], foam: 0x2a1e18, track: 0x080606, rock: smoker, define: 'CRACKS',
    floor: { mudA: [0.009, 0.008, 0.008], mudB: [0.036, 0.030, 0.028], silt: [0.070, 0.055, 0.047], moss: [0.030, 0.012, 0.006], slab: [0.05, 0.045, 0.04], street: 0, wet: -0.04 },
    wall: [1.5, 0.85, 0.6], foot: [0.016, 0.009, 0.007], litter: [0x2c2624, 0x3f2f26, 0x6a3a20, 0x1f1b1a], map: ['#1c1513', '#54453c', '#3a1208'],
  },
  salt: {
    sky: 0xaaa99f, haze: 0xb7b0a0, density: 0.0017, air: 1, sun: [0xfff2da, 4.2], dome: [0xb9c6cc, 0x9a8f7c, 1.3], foam: 0xb3a998, track: 0x6d6254, rock: salt, define: 'PANS',
    floor: { mudA: [0.24, 0.215, 0.185], mudB: [0.42, 0.39, 0.345], silt: [0.56, 0.53, 0.485], moss: [0.33, 0.22, 0.17], slab: [0.4, 0.4, 0.4], street: 0, wet: -0.06 },
    wall: [1.9, 2.5, 2.5], foot: [0.30, 0.24, 0.19], litter: [0xe2dace, 0x8d7a64, 0xcdbfae, 0x6b5a48], map: ['#544d42', '#cfc7b6', '#1f3c3e'],
  },
  hulls: {
    sky: 0x3d474c, haze: 0x525c62, density: 0.0020, air: 1, sun: [0xe6ecee, 4.7], dome: [0x9fadb6, 0x3c3832, 1.8], foam: 0x3d3a34, track: 0x100e0c, rock: wreck,
    floor: { mudA: [0.026, 0.023, 0.021], mudB: [0.072, 0.060, 0.050], silt: [0.120, 0.112, 0.102], moss: [0.060, 0.026, 0.012], slab: [0.08, 0.07, 0.06], street: 0, wet: 0.07 },
    wall: [0.9, 1.15, 1.35], foot: [0.062, 0.044, 0.032], litter: [0x6a3a26, 0x3f4f57, 0x7b4a2c, 0x38322c], map: ['#2b2824', '#8a5136', '#101c22'],
  },
  storm: {
    sky: 0x232c42, haze: 0x3c4865, density: 0.0019, air: 0.95, sun: [0xd6dcea, 4.4], dome: [0x98a2ba, 0x2a2f3e, 1.8], foam: 0x272c38, track: 0x0a0c12, rock: basalt, define: 'TILES',
    floor: { mudA: [0.018, 0.021, 0.028], mudB: [0.056, 0.063, 0.080], silt: [0.104, 0.115, 0.138], moss: [0.022, 0.038, 0.035], slab: [0.135, 0.150, 0.180], street: 0, wet: 0.02 },
    wall: [0.6, 0.8, 1.5], foot: [0.012, 0.015, 0.020], litter: [0x3c424e, 0x565b66, 0x2c313c, 0x6a5a48], map: ['#161b26', '#5d6779', '#0a1422'],
  },
};

export const placeOf = (b) => PLACES[b.place?.id] || AVENUE;
