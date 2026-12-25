
import { rgb } from './gl.js';

export const GREEN = '#4dffa6', CYAN = '#4fdcff', VIOLET = '#a583ff', GOLD = '#ffd060', PALE = '#f3ead2', WARM = '#ffe9b0', GREY = '#7f93b8';
export const WING = [GREEN, CYAN, VIOLET, GOLD];
export const HUE = { tree: GREEN, web: VIOLET, wave: CYAN, wolf: VIOLET, eye: CYAN, cog: GOLD, flame: '#ff9d5c', moon: PALE, rib: VIOLET, wing: GOLD, sun: GOLD };
const TAU = Math.PI * 2;
export const rand = (a = 0, b = 1) => a + (b - a) * Math.random();
export const bell = (s = 1) => s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
export const pairs = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
export const arc = (x, y, r, a = 0, b = TAU, n = 60) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(a + (b - a) * i / n), y + r * Math.sin(a + (b - a) * i / n)]);

export function along(p, step) {
  const out = []; let left = 0;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], dx = p[i][0] - x0, dy = p[i][1] - y0, l = Math.hypot(dx, dy);
    let d = left; for (; d < l; d += step) out.push([x0 + dx * d / l, y0 + dy * d / l]);
    left = d - l;
  }
  return out;
}

export function bend(pts, n = 12) {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let q = 0; q < n; q++) { const t = q / n; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  }
  o.push(pts[pts.length - 1]); return o;
}

export class Ink {
  constructor(from = null) { this.a = []; this.from = from; }              
  get n() { return this.a.length / 11; }
  dot(x, y, c, size, gain, order = Math.random(), src = null) {
    const f = src || (this.from ? this.from(x, y) : [x + bell(70), y + bell(70)]);
    this.a.push(x, y, f[0], f[1], c[0], c[1], c[2], gain, size, Math.random(), order);
  }
  
  tint(x, y, { colors = WING, seed = 0, span = 210 } = {}) {
    const t = Math.floor((x * .8 + y) / span + seed + bell(.22)), n = colors.length; return rgb(colors[((t % n) + n) % n]);
  }
  col(c, x, y) { return typeof c === 'string' ? (this.memo ||= {})[c] ||= rgb(c) : this.tint(x, y, c); }
  path(p, c, step = 2.6, size = .8, gain = 1, stray = .5, line = .35) {
    for (const [x, y] of along(p, step)) { const X = x + bell(stray), Y = y + bell(stray); this.dot(X, Y, this.col(c, X, Y), size * rand(.6, 1.5), gain * rand(.25, 1.3)); }
    if (line) for (const [x, y] of along(p, 1.5)) this.dot(x, y, this.col(c, x, y), .42, line * gain * .8);
    return this;
  }
  drift(n, [x0, y0, x1, y1], c = {}, s0 = .5, s1 = 1.4, gain = .8) {
    for (let i = 0; i < n; i++) { const x = rand(x0, x1), y = rand(y0, y1); this.dot(x, y, this.col(c, x, y), rand(s0, s1), gain * rand(.2, 1)); }
    return this;
  }
  
  fill(p, n, c, gain = 1, dens = null) {
    const g = Ink.g ||= document.createElement('canvas').getContext('2d'), s = new Path2D(); p.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) { const x = rand(x0, x1), y = rand(y0, y1); if (!g.isPointInPath(s, x, y) || (dens && Math.random() > dens(x, y))) continue; i++; this.dot(x, y, this.col(c, x, y), rand(.5, 1.4), gain * rand(.15, 1)); }
    return this;
  }
  
  swarm(p, mid, c = { colors: [GOLD, WARM, GREEN], span: 70 }, wide = 1, step = 2) {
    for (const [d, g] of [[1.5, 1], [6, .6], [14, .3]]) for (const [x, y] of along(p, step)) {
      const vx = x - mid[0], vy = y - mid[1], l = Math.hypot(vx, vy) || 1, q = Math.abs(d * wide + bell(d * .6 * wide)), X = x + vx / l * q, Y = y + vy / l * q;
      this.dot(X, Y, this.col(c, X, Y), rand(.5, 1.2), g * rand(.2, 1));
    }
    return this;
  }
  
  letters(text, font, size, x, y, c, away = 0) {
    const k = 2, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    g.font = `${size * k}px ${font}`; g.fontKerning = 'none'; const m = g.measureText(text), pad = size * .3 * k;
    cv.width = Math.ceil(m.width + pad * 2); cv.height = Math.ceil(size * 1.7 * k); g.font = `${size * k}px ${font}`; g.fontKerning = 'none';
    const base = cv.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    g.lineWidth = Math.max(1.4, size * .022) * k; g.strokeStyle = '#fff'; g.strokeText(text, pad, base); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillText(text, pad, base);
    const d = g.getImageData(0, 0, cv.width, cv.height).data, at = [];
    for (let i = 3; i < d.length; i += 4) if (d[i] > rand(8, 250)) at.push((i - 3) / 4);
    if (!at.length) return this;
    const X = i => x + (i % cv.width - cv.width / 2) / k, Y = i => y + (Math.floor(i / cv.width) - cv.height / 2) / k;
    const n = Math.min(at.length, size * size * (size >= 70 ? .09 : .13) * text.length + 60);
    for (let i = 0; i < n; i++) { const q = at[Math.random() * at.length | 0], a = X(q) + rand(-.4, .4), b = Y(q) + rand(-.4, .4); this.dot(a, b, this.col(c, a, b), rand(.45, 1.05), rand(.2, 1.2), (a - x + m.width / k / 2) / (m.width / k + 1) * .8 + rand(0, .2)); }
    for (let i = 0; i < away; i++) { const q = at[Math.random() * at.length | 0], go = -Math.log(1 - Math.random()), a = X(q) + go * size * .55, b = Y(q) - go * size * .22 + bell(4); this.dot(a, b, this.col(c, a, b), .7, .7 / (1 + go)); }
    return this;
  }
}


export const placed = (x, y, u) => p => p.map(([s, z]) => [x + s * u, y - z * u]);

export function lightDoor(ink, shape, x, foot, h, on, c) {
  const to = placed(x, foot, h), ring = to(pairs(shape.door.ring)), col = c || (on ? GOLD : CYAN);
  ink.path(ring, on ? col : { seed: x * .01, span: h * 1.6 }, on ? 1.5 : 2.2, .75, on ? 1.25 : .8, .45, .8);
  for (const [w, p] of shape.door.lattice) ink.path(to(pairs(p)), col, 3.2, .4, (on ? .5 : .36) * Math.min(1.5, w / 2), .1, .75);
  if (on) ink.path([[x, foot - 2], [x, foot - h * .78]], '#fff2cc', 1, 1.2, 1.3, .3, 1.2);
  return ring;
}
export function key(ink, shape, x, y, h, c = GOLD, gain = 1) {
  const b = h * .36, to = placed(x, y + b, b), big = h > 70, s = big ? .6 : .5;
  ink.path(to(pairs(shape.key.ring)), c, 1.4, s, 1.1 * gain, .25, 1);
  if (big) for (const [, p] of shape.key.lattice) ink.path(to(pairs(p)), c, 3, .4, .45 * gain, .1, .8);
  for (const m of [1, -1]) ink.path(Array.from({ length: 91 }, (_, i) => [x + m * h * .034 * Math.sin(i / 90 * .94 * 7 * Math.PI), y + b + (h - b) * i / 90 * .94]), c, 1.5, s, gain, .2, 1);
  for (const [z, L] of [[.80, .13], [.92, .17]]) ink.path([[x + h * .02, y + h * z], [x + h * L, y + h * (z - .015)], [x + h * L * .96, y + h * (z + .045)]], c, 1.4, s, 1.1 * gain, .2, 1);
  if (big) for (let i = 0; i < 140; i++) ink.dot(x + bell(h * .16), rand(y - 8, y + h + 14), rgb(c), .6, rand(.05, .5));
}

const maskLeft = bend([[0, .86], [-.42, .90], [-.80, .70], [-.93, .30], [-.88, -.08], [-.74, -.40], [-.50, -.62], [-.30, -.56], [-.20, -.70], [0, -.98]]);
const maskRight = [...bend([[0, .86], [.42, .90], [.80, .70], [.93, .30], [.90, .06]]), [.80, -.02], [.84, -.16], [.68, -.20], [.70, -.36], [.52, -.34], ...bend([[.46, -.52], [.30, -.56], [.20, -.70], [0, -.98]])];
export const MASK = [...maskLeft, ...maskRight.slice().reverse()];
export const maskEye = m => arc(0, 0, 1, 0, TAU, 40).map(([c, s]) => [m * (.44 + .27 * c), .13 + .115 * s * (s > 0 ? 1 : .75) + .027 * c]);

export function mask(ink, x, y, h, full, fill = GREEN, detail = true, gain = 1) {
  const u = h / 2, to = placed(x, y, u), level = -.98 + 1.88 * full, path = new Path2D(); MASK.forEach(([s, z], i) => path[i ? 'lineTo' : 'moveTo'](s, z));
  const test = mask.g ||= document.createElement('canvas').getContext('2d'), eyes = [1, -1].map(m => { const p = new Path2D(); maskEye(m).forEach(([s, z], i) => p[i ? 'lineTo' : 'moveTo'](s, z)); return p; });
  const F = rgb(fill), B = rgb('#d9d3c4'), n = Math.min(9000, h * h * .062 * gain + 260), E = v => Math.exp(-v * v), clip = v => Math.min(1, Math.max(0, v));
  for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
    const s = rand(-1, 1), z = rand(-1, 1), a = Math.abs(s);
    if (!test.isPointInPath(path, s, z) || test.isPointInPath(eyes[0], s, z) || test.isPointInPath(eyes[1], s, z)) continue;
    
    const dens = .10 + .30 * clip((z - .35) / .3) * (1 - a ** 2.4) + E(s / .09) * clip((.34 - z) / .3) * clip((z + 1) / .3) + .95 * E((z - (.36 - .22 * (a - .42) ** 2)) / .06) * clip((a - .06) / .12)
      + .8 * Math.exp(-(((a - .52) / .26) ** 2 + ((z + .20 + .3 * (a - .5)) / .07) ** 2)) - .3 * Math.exp(-(((a - .44) / .36) ** 2 + ((z - .13) / .19) ** 2));
    if (Math.random() > dens) continue;
    i++; const wet = z < level + .05 * Math.sin(8 * s);
    ink.dot(x + s * u, y - z * u, wet ? F : B, rand(.4, 1), rand(.1, .9) * (wet ? 1.1 : .75), (1 - z) / 2);
  }
  ink.path(to(MASK), PALE, 1.6, .55, .9 * gain, .3, .8);
  for (const m of [1, -1]) ink.path(to(maskEye(m)), GOLD, 1.5, .6, .95 * gain, .25, .9);
  if (detail) {
    for (const l of [[[.30, .89], [.36, .74], [.26, .62], [.42, .50], [.34, .38], [.45, .27]], [[.52, .02], [.46, -.10], [.58, -.18], [.52, -.34]], [[.36, .74], [.52, .68], [.56, .58]]]) ink.path(to(l), GOLD, 1.5, .7, 1, .3, 1.2);
    for (let i = 0; i < 9; i++) { const s = rand(.90, 1.35), z = rand(-.62, .02), r = rand(.02, .055), t = rand(0, 6); ink.path(to([0, 2.2, 4, 6.283].map(e => [s + r * Math.cos(t + e), z + r * Math.sin(t + e)])), PALE, 1.6, .5, .6, .2, .7); }
  }
}

export const VESSEL = {
  mana(ink, x, y, h, full) {                                                  
    const u = h / 2, half = [[-.22, .98], [-.20, .62], [-.62, .20], [-.66, -.38], [-.34, -.86], [0, -.98]];
    ink.path(placed(x, y, u)(bend([...half, ...half.slice(0, -1).reverse().map(([s, z]) => [-s, z])])), PALE, 1.4, .5, .8, .2, .9);
    for (let i = 0; i < h * h * .5; i++) { const s = rand(-.6, .6), z = rand(-.95, .3); if ((s / .6) ** 2 + ((z + .30) / .66) ** 2 < 1 && z < -.95 + 1.6 * full) ink.dot(x + s * u, y - z * u, rgb(GREEN), .7, rand(.1, .9)); }
  },
  steam(ink, x, y, h, full) {                                                 
    const r = h / 2, at = (q, t) => [x + r * q * Math.cos(t), y + r * q * Math.sin(t)]; ink.path(arc(x, y, r), GOLD, 1.4, .6, .9, .2, .9);
    for (let i = 0; i < 9; i++) { const t = Math.PI * (.8 + 1.4 * i / 8); ink.path([at(.72, t), at(.9, t)], i / 8 <= full ? PALE : GREY, 1.2, .5, .9, .1, .9); }
    const t = Math.PI * (.8 + 1.4 * full); ink.path([at(-.18, t), at(.66, t)], WARM, .9, .7, 1.3, .1, 1.2);
  },
  spirit(ink, x, y, h, full) {                                                
    const u = h / 2, to = placed(x, y, u); ink.path(to([[-.40, .70], [-.62, .42], [-.62, -.80], [-.48, -.96], [.48, -.96], [.62, -.80], [.62, .42], [.40, .70], [-.40, .70]]), PALE, 1.4, .5, .8, .25, .9);
    for (const b of [.78, .90]) ink.path(to(Array.from({ length: 14 }, (_, i) => { const a = -.46 + .92 * i / 13; return [a, b + .04 * Math.sin(a * 14)]; })), VIOLET, 1.3, .5, .9, .2, .8);
    for (let i = 0; i < h * h * .5; i++) { const t = Math.random() ** .67; ink.dot(x + bell(.2 * u) * t + .1 * u * Math.sin(5 * t), y + u * .78 - (1 - t) * u * 1.5 * full ** .3, rgb(VIOLET), .7, rand(.1, 1)); }
  },
};
export function fly(ink, s, c) {                                              
  for (const [a, L] of [[1.15, 1], [1.95, .86], [-1.15, 1], [-1.95, .86]]) for (const b of [1, -1])
    ink.path(Array.from({ length: 9 }, (_, i) => { const r = .05 + .95 * i / 8, w = .07 * b * Math.sin(Math.PI * r); return [s * (L * r * Math.cos(a) - w * Math.sin(a)), s * (L * r * Math.sin(a) + w * Math.cos(a))]; }), c, 1.4, .5, .6, .1, .5);
  ink.path([[s * .35, 0], [-s * 1.25, 0]], PALE, 1.1, .7, 1.1, .1, .8); ink.dot(s * .35, 0, rgb(PALE), Math.max(.9, s * .11), 2);
}

export const HANG = {
  bioh(ink, x, y, h) {                                                        
    for (let i = 0; i < 11; i++) {
      const a = (i - 5) / 5, L = h * (1.02 - .28 * Math.abs(a) + .08 * Math.sin(5 * i)); if (Math.abs(a) <= .3) continue;
      const p = Array.from({ length: 40 }, (_, q) => { const t = q / 39; return [x + a * h * .40 * (1 - .28 * t) + 5 * Math.sin(4 * t + i), y - 14 + L * t]; }), e = p[39], w = 1.57 + a;
      ink.path(p, { seed: i * .4, span: 300 }, 2.2, .6, .85, 1, .4);
      ink.path(Array.from({ length: 21 }, (_, q) => { const t = q / 20 * TAU, u = Math.cos(t), v = .42 * Math.sin(t) * Math.abs(Math.sin(t)) ** .4; return [e[0] + 9 * (u * Math.cos(w) - v * Math.sin(w)), e[1] + 9 * (1 + u * Math.sin(w) + v * Math.cos(w))]; }), GREEN, 1.5, .6, 1, .3, .7);
    }
  },
  mechanos(ink, x, y, h) {                                                    
    const cy = y + h * .5, r = h * .53, rim = [];
    for (let q = 0; q < 26; q++) for (const [u, k] of [[-.30, .93], [-.20, 1.03], [.20, 1.03], [.30, .93]]) { const e = TAU * (q + u) / 26; rim.push([x + r * k * Math.cos(e), cy + r * k * Math.sin(e)]); }
    ink.path([...rim, rim[0]], GOLD, 2, .6, .8, .4, .7).path(arc(x, cy, r * .84), GOLD, 2.2, .5, .6, .4, .5);
  },
  scavengers(ink, x, y, h) {                                                  
    const a = h * .40, b = h * .52, cy = y + h * .48;
    const e = bend([[-1, -.96], [-.4, -1.02], [.3, -.94], [1, -1], [.93, -.4], [1.02, .2], [.92, .74], [.70, 1.02], [.52, .80], [.30, 1.10], [.08, .86], [-.18, 1.14], [-.42, .84], [-.66, 1.04], [-.94, .82], [-1.02, .1], [-.94, -.5], [-1, -.96]], 7);
    ink.path(e.map(([u, v]) => [x + a * u, cy + b * v]), VIOLET, 1.8, .7, .9, .8, .6);
    for (let i = 4; i < 62; i += 3) { const [u, v] = e[i]; ink.path([[x + a * u * .97, cy + b * v * .97], [x + a * u * .87, cy + b * v * .91]], CYAN, 1.5, .5, .8, .1, .8); }
  },
};
