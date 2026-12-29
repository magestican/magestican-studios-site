


import { shell, turned, ball, skin, isCoarse } from './armour.js';

const WHITE = [0x8f8778, 0x7d776b, 0x9b907c]; 
const GLASS = [0x15160f, 0x1c1c15, 0x100f0c, 0x2a281e];
const mixHex = (a, b, t) => [16, 8, 0].reduce((s, k) => s | (Math.round(((a >> k) & 255) + (((b >> k) & 255) - ((a >> k) & 255)) * t) << k), 0);

const wobble = (r, waves) => { const w = waves.map(([n, a]) => [n, a, r() * 6.28]); return (a) => w.reduce((s, [n, k, o]) => s + k * Math.sin(a * n + o), 0); };


export function tower(r, { w, d, floors, n = 2.6, taper = 0.12, twist = 0, bite = 0, hurt = 0, m = 56, H = 3.7, lip = 0.55 } = {}) {
  const points = []; const faces = []; const colors = []; const parts = []; const rag = wobble(r, isCoarse() ? [[2, 0.06], [5, 0.06]] : [[3, 0.05], [7, 0.05], [13, 0.05]]);
  const base = Math.min(2.9, w * 0.19); const heart = Math.min(w, d) * 0.46; const GONE = 2.6;
  const back = (a, f) => base + (heart - base) * Math.max(0, Math.min(1, (f - cut(a)) / GONE)); 
  const cut = (a) => { const near = (1 + Math.cos(a - hurt)) / 2; return floors * (1 - bite * near ** 1.6 * (1 + rag(a)) - Math.abs(rag(a)) * (bite ? 0.5 : 0)); };
  const bend = (v) => Math.sign(v) * Math.abs(v) ** (2 / n);
  const at = (a, y, out) => { const t = y / (floors * H); const s = 1 - taper * t * t; const q = a + twist * t; const [x, z] = [bend(Math.cos(a)) * (w / 2) * s, bend(Math.sin(a)) * (d / 2) * s]; const l = Math.hypot(x, z) || 1; const k = (l + out) / l; const [c, e] = [Math.cos(q - a), Math.sin(q - a)]; return [(x * c - z * e) * k, y, (x * e + z * c) * k]; };
  const quad = (a, b, c, e, color) => { const i = points.length; points.push(a, b, c, e); faces.push([i, i + 1, i + 2], [i, i + 2, i + 3]); colors.push(color, color); };
  const white = WHITE[Math.floor(r() * 3)]; const blind = wobble(r, [[2, 0.5], [5, 0.5]]);
  const stands = (f) => Array.from({ length: m }, (_, j) => cut(((j + 0.5) / m) * Math.PI * 2)).some((top) => f <= top); 
  for (let f = 0; f <= floors; f += 1) for (let j = 0; j < m && stands(f); j += 1) {
    const [a, b] = [(j / m) * Math.PI * 2, ((j + 1) / m) * Math.PI * 2]; const top = cut((a + b) / 2); const y = f * H;
    const lost = f > top; const ledge = f - top; const inner = lost ? 0 : 1;
    if (f - cut(a) >= GONE && f - cut(b) >= GONE) continue;
    const scorch = Math.max(0, 1 - Math.abs(ledge) / 1.6) * (bite ? 0.55 : 0); const wall = mixHex(white, 0x3b3a3c, scorch);
    if (inner) { 
      quad(at(a, y - lip, lip), at(a, y + lip, lip), at(b, y + lip, lip), at(b, y - lip, lip), wall);
      quad(at(a, y + lip, lip), at(a, y + lip, -Math.min(3, w * 0.2)), at(b, y + lip, -Math.min(3, w * 0.2)), at(b, y + lip, lip), mixHex(wall, 0xffffff, 0.08));
      quad(at(a, y - lip, -1), at(a, y - lip, lip), at(b, y - lip, lip), at(b, y - lip, -1), 0x4d4940);
      if (f < floors && f + 1 <= top) {
        const g = GLASS[Math.floor(Math.abs(blind(a + f * 0.7)) * 3.99) % 4];
        quad(at(a, y + 0.5, -0.5), at(a, y + H - 0.5, -0.5), at(b, y + H - 0.5, -0.5), at(b, y + 0.5, -0.5), r() < 0.05 ? 0x070605 : g);
        if (j % 4 === 0) { const e = a + 0.018; for (const [u, v, o1, o2] of [[a, a, -0.5, 0.75], [a, e, 0.75, 0.75], [e, e, 0.75, -0.5]]) quad(at(u, y, o1), at(u, y + H, o1), at(v, y + H, o2), at(v, y, o2), white); }
      }
    }
    
    if (f >= top - 2.5 || f === floors) {
      const [u, v] = [-back(a, f), -back(b, f)]; const [p, q] = [at(a, y + 0.5, u), at(b, y + 0.5, v)];
      quad(p, at(a, y + 0.5, -heart), at(b, y + 0.5, -heart), q, mixHex(0x8a8272, 0x38332b, lost ? 0.36 : 0.12)); quad(at(a, y - 0.35, u), p, q, at(b, y - 0.35, v), 0x4a443a);
    }
  }
  parts.push(skin(points, faces, colors));
  if (bite) { const s = Math.min(w, d) * 0.17; const h = floors * H * (1 - bite * 0.95); parts.push(turned([[0, 0, 0], [0, h, 0]], [[0, s], [1, s]], 0x5d574c)); } 
  if (bite && !isCoarse()) for (let i = 0; i < 9; i += 1) { 
    const a = hurt + (r() - 0.5) * 2.4; const f = Math.max(1, Math.round(cut(a) + r())); const s = at(a, f * H, -2.5); const e = at(a, f * H - r() * 3, 1.5 + r() * 3); const u = at(a + 0.05, f * H + 0.8, 0.5);
    parts.push(turned([s, u, e], [[0, 0.1], [1, 0.05]], 0x4b3a34, { around: 5, along: 5 }));
  }
  if (!bite) parts.push(shell([[0, floors * H, 0], [0, floors * H + 5, 0]], [[0, w * 0.3, d * 0.3], [0.7, w * 0.26, d * 0.26], [1, w * 0.12, d * 0.12]], { color: white, up: [0, 0, 1], seams: [0.4] }), turned([[0, floors * H + 4, 0], [0, floors * H + 17, 0]], [[0, 0.5], [1, 0.08]], 0x34312b));
  return parts;
}


export const shard = (r, s) => shell([[-s, 0, 0], [0, s * 0.18, 0], [s, 0, s * 0.1]], [[0, s * 0.5, s * 0.1], [0.2 + r() * 0.2, s * 0.75, s * 0.14], [0.8, s * 0.6, s * 0.14], [1, s * 0.42, s * 0.1]], { color: WHITE[Math.floor(r() * 3)], along: 6 });

const FOAM = 0xf7fdfc;
function sheet(rows, cols, place, paint, closed) {
  const points = []; const faces = []; const colors = [];
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) points.push(place(i / rows, (closed && j === cols ? 0 : j) / cols));
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = i * (cols + 1) + j; const c = paint((i + 0.5) / rows, (j + 0.5) / cols); faces.push([a, a + 1, a + cols + 2], [a, a + cols + 2, a + cols + 1]); colors.push(c, c); }
  return skin(points, faces, colors);
}

export function crown(r, s) {
  const parts = [];
  for (const [k, tall] of [[0.8, 0.28], [0.5, 1.2], [0.34, 2], [0.2, 2.7]]) {
    const tip = wobble(r, [[4, 0.16], [7, 0.16], [13, 0.12], [23, 0.07]]);
    const high = (a) => tall * (1 + tip(a)) * s * 1.7;
    parts.push(sheet(12, 72, (t, j) => { const a = j * Math.PI * 2; const h = high(a); const o = k * s * (0.62 + 0.5 * t ** 2.2) * (1 + tip(a) * 0.4 * t); return [Math.cos(a) * o, h * (t * 1.25 - 0.42 * t * t), Math.sin(a) * o]; }, (t) => mixHex(0x7fd8c6, FOAM, Math.min(1, t * 1.5)), true));
    for (let i = 0; i < 34; i += 1) { const a = r() * 6.28; const o = k * s * (0.7 + r() * 1.5); parts.push(ball([Math.cos(a) * o, high(a) * (0.75 + r() * 0.5), Math.sin(a) * o], s * (0.03 + r() * 0.07), FOAM)); }
  }
  return parts;
}

export function wake(r, s, long = 6) {
  return [-1, 1].map((side) => {
    const edge = wobble(r, [[4, 0.2], [9, 0.18], [19, 0.12]]);
    return [sheet(9, 60, (v, u) => { const h = s * 1.5 * Math.sin(Math.min(1, u * 5) * 1.57) * (1 - u) ** 0.8 * (1 + edge(u * 3)); const b = v * 1.9; return [side * s * (0.45 + u * 1.7) + side * h * (1 - Math.cos(b)) * 0.6, h * Math.sin(b), u * s * long - s * 0.6 + v * h * 0.5]; }, (v) => mixHex(0x86dccb, FOAM, Math.min(1, v * 2.2))),
      Array.from({ length: 22 }, () => { const u = r() * 0.8; const h = s * 1.5 * (1 - u); return ball([side * s * (0.9 + u * 1.7 + r() * 0.9), h * (0.7 + r() * 0.7), u * s * long + r() * s], s * (0.025 + r() * 0.06), FOAM); })];
  });
}

export const foam = (r, s, long, height) => Array.from({ length: 11 }, (_, i) => {
  const side = i % 2 ? 1 : -1; const from = r() * 0.55; const len = 0.25 + r() * 0.45; const out = 0.35 + r() * 0.5; const w = s * (0.12 + r() * 0.26); const edge = wobble(r, [[3, 0.3], [7, 0.25], [13, 0.15]]);
  return sheet(3, 44, (v, u) => { const t = from + u * len; const x = side * s * (0.4 + t * 2.6 * out) + (v - 0.5) * w * 2 * Math.sin(u * 3.14) * (1 + edge(u * 4 + v * 2)) + edge(u * 2) * s * 0.12; const z = t * s * long; return [x, height(x, z), z]; }, () => 0xe9f8f4);
});
