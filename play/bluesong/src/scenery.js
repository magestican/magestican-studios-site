




import { hex } from './shapes.js';
import { PERIOD } from './gl.js';
import { GEMS, HILLS, PLACES, RIDE, RIDES, SLABS, STONES, WIDE, WORLD, hillAt, nearWay, riverAt, roofAt, sandAt } from './world.js';

const TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const C = Object.fromEntries(Object.entries({ teal: '#4dffc8', cyan: '#4fdcff', blue: '#4f8dff', violet: '#a583ff', gold: '#ffd060', pink: '#ff8fd0', white: '#dff4ff', green: '#5dffa0', rose: '#ff7fa0', ice: '#b8f0ff', pale: '#48b4ff' }).map(([n, h]) => [n, hex(h)]));
const dice = (seed) => { let s = seed * 9973; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };


export function open(seed = 5) {
  const r = dice(seed), behind = [], front = [], some = (...l) => C[l[Math.floor(r() * l.length)]];
  const put = (to, x, y, depth, height, c, size, { soft = 0, kind = 0, bright = 1 } = {}) => to.push(((x % PERIOD) + PERIOD) % PERIOD, y, depth, height, ...c, size, r(), soft, kind, bright);
  for (let i = 0; i < 260; i++) put(behind, r() * PERIOD, 40 + r() ** .7 * 1500, .05, 0, some('white', 'white', 'cyan', 'violet'), .7 + 1.5 * r() ** 3, { kind: 2, bright: .35 + .8 * r() });
  for (let i = 0; i < 2600; i++) { const d = .3 + r() * .6; put(behind, r() * PERIOD, r() * 1800, d, 0, some('cyan', 'cyan', 'blue', 'teal', 'violet'), 1.0 + 1.3 * d * r(), { bright: .44 }); }
  for (let i = 0; i < 5200; i++) put(behind, r() * PERIOD, r() * 1800, .92 + r() * .16, 0, some('cyan', 'cyan', 'teal', 'blue', 'cyan', 'violet'), 1.1 + 2.6 * r() ** 3, { bright: .72 });
  for (let i = 0; i < 110; i++) { const d = .35 + r() * .35; put(behind, r() * PERIOD, r() * 1800, d, 0, some('teal', 'blue', 'violet', 'violet'), 8 + 34 * r() ** 1.4, { soft: 1, kind: 3, bright: .13 + .12 * r() }); }
  const currents = [[430, 90, 2, .4, .62, 1100, ['cyan', 'blue', 'cyan', 'white']], [900, 130, 1, 2.2, .74, 1200, ['cyan', 'teal', 'blue', 'cyan']], [1250, 110, 2, 4.1, .52, 1000, ['blue', 'violet', 'cyan', 'violet']], [1580, 80, 3, 1.1, .82, 900, ['cyan', 'teal', 'cyan', 'blue']]];
  for (const [mid, sway, turns, off, d, n, c] of currents) for (let i = 0; i < n; i++) {
    const x = r() * PERIOD, a = x * TAU / PERIOD, wide = 26 + 46 * (.5 + .5 * Math.sin(a * 5 + off)), out = (r() + r() + r() - 1.5) * wide * 1.6; put(behind, x, mid + Math.sin(a * turns + off) * sway + Math.sin(a * 5 + off * 2) * 24 + out, d, 0, some(...c), 1.1 + 1.6 * r() ** 2, { bright: .7 * Math.max(.25, 1 - Math.abs(out) / (wide * 1.7)) });
  }
  
  
  const pairs = [['teal', 'cyan'], ['teal', 'green'], ['cyan', 'violet'], ['cyan', 'teal'], ['blue', 'violet']];
  for (let k = 0; k < 40; k++) {
    const bank = k % 5 > 2, x = (k + r()) * PERIOD / 40, y = (k * .618034 % 1) * 1800, d = [.5, .72, .95][k % 3], w = bank ? 210 + 150 * r() : 90 + 80 * r(), h = bank ? 20 + 18 * r() : 190 + 190 * r(), [a, b] = pairs[Math.floor(r() * 5)], bow = r() * TAU, threads = Math.round(w / 7);
    for (let i = 0; i < 520; i++) {
      const q = bank ? r() + r() + r() - 1.5 : Math.round((r() * 2 - 1) * threads) / threads, u = bank ? r() + r() - 1 : r() ** 1.5, fall = bank ? 1 - Math.abs(q) / 1.6 : (1 - .75 * u) * (1 - .5 * q * q);
      put(behind, x + q * w + (bank ? 0 : (r() - .5) * 5), (y + Math.sin(q * 2.4 + bow) * (bank ? 26 : 34) + (bank ? u * h : -u * h * (.55 + .45 * Math.abs(Math.sin(q * 23 + bow)))) + 1800) % 1800, d, 0, C[r() < .5 + .5 * q ? a : b], 1.7 + 2.3 * r() ** 2, { kind: .3, bright: 1.35 * fall });
    }
  }
  for (let i = 0; i < 46; i++) put(front, r() * PERIOD, r() * 1800, 1.5 + r() * .5, 0, some('teal', 'blue', 'violet', 'cyan', 'blue', 'violet', 'teal'), 18 + 52 * r() ** 1.5, { soft: 1, kind: 3, bright: .12 + .11 * r() });
  for (let i = 0; i < 90; i++) put(front, r() * PERIOD, r() * 1800, 1.25 + r() * .3, 0, some('cyan', 'teal', 'violet'), 3 + 3 * r(), { soft: .45, kind: 3, bright: .22 });
  return { behind: new Float32Array(behind), front: new Float32Array(front) };
}

const FAR = .34, MID = .58, NIGH = .82, HERE = 1;      
const BODY = { [FAR]: [.046, .225, .315, 1], [MID]: [.030, .160, .245, 1], [NIGH]: [.018, .108, .180, 1], [HERE]: [.014, .086, .145, 1] };      


class Plot {
  constructor(i) { this.i = i; this.x0 = i * WIDE; this.tint = PLACES[i].tint; this.tri = { [FAR]: [], [MID]: [], [NIGH]: [], [HERE]: [] }; this.near = []; this.far = []; this.r = dice(i * 7919 + 11); }
  some(...l) { return C[l[Math.floor(this.r() * l.length)]]; }
  foot(x, d) { return d === HERE ? sandAt(x) : hillAt(x, HILLS[d === FAR ? 0 : d === MID ? 1 : 2]); }
  
  low(x, half, d) { let y = 1e9; for (let k = -1; k <= 1; k += .25) y = Math.min(y, this.foot(x + k * half / d, d)); return y; }
  
  root(x, half, d, y) { return Math.min(0, this.low(x, half, d) - y) - 30; }
  
  body(d, k = 1, cover = 1, by = [1, 1, 1]) { const b = BODY[d], a = b[3] * cover; return [0, 1, 2].map((j) => b[j] * k * by[j] * this.tint[j] * a).concat(a); }
  glow(c, k) { return [c[0] ** 1.5 * k, c[1] ** 1.5 * k, c[2] ** 1.5 * k, 0]; }
  light(X, Y, d, dx, dy, c, size, bright, { h = 0, soft = 0, kind = 1 } = {}) { (d >= .8 ? this.near : this.far).push(X + dx / d, Y + dy, d, h, ...c, size, this.r(), soft, kind, bright); }
  corner(d, X, Y, [dx, dy], c, lamp, h) { this.tri[d].push(X + dx / d, Y + dy, d, lamp, ...c, h); }
  
  strip(d, X, Y, n, fn, lamp = 0) { let p = fn(0); for (let i = 1; i <= n; i++) { const q = fn(i / n); for (const [e, k] of [[p, 0], [p, 1], [q, 0], [q, 0], [p, 1], [q, 1]]) this.corner(d, X, Y, [e[k * 2], e[k * 2 + 1]], e[4 + k], lamp, e[6 + k] || 0); p = q; } }
  
  flat(d, X, Y, pts, c, { lamp = 0, h = 0 } = {}) { const many = Array.isArray(c[0]); for (let i = 1; i + 1 < pts.length; i++) for (const k of [0, i, i + 1]) this.corner(d, X, Y, pts[k], many ? c[k] : c, lamp, h); }
  disc(d, X, Y, rx, ry, c0, c1, { n = 20, lamp = 0, sharp = 1, h = 0 } = {}) { const at = (i) => { const a = i / n * TAU, s = Math.sin(a), k = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** sharp * rx, k * ry]; }; for (let i = 0; i < n; i++) { this.corner(d, X, Y, [0, 0], c0, lamp, h); this.corner(d, X, Y, at(i), c1, lamp, h); this.corner(d, X, Y, at(i + 1), c1, lamp, h); } }
  halo(d, X, Y, r, c, k, more = {}) { this.disc(d, X, Y, r, r, this.glow(c, k), [0, 0, 0, 0], { lamp: 1, ...more }); }
  
  along(d, X, Y, many, fn, c, size, bright, { loose = 1.5, h = null } = {}) { const n = Math.max(1, Math.round(many)); for (let i = 0; i < n; i++) { const [x, y] = fn((i + this.r()) / n); this.light(X, Y, d, x + (this.r() - .5) * loose * 2, y + (this.r() - .5) * loose * 2, Array.isArray(c[0]) ? c[Math.floor(this.r() * c.length)] : c, size * (.75 + .6 * this.r()), bright * (.7 + .5 * this.r()), { h: h ? h(y) : 0 }); } }
  
  shaft(d, x, top, bottom, w0, w1, slant, c, k) { const soft = [0, .2, .4, .6, .8, 1], a = (t) => (1 - t * t) ** 2; for (const side of [-1, 1]) for (let j = 0; j < 5; j++) this.strip(d, x, 0, 10, (u) => { const m = slant * u, w = (w0 + (w1 - w0) * u) * .62 * side, e = k * (1 - u) ** 1.2 * Math.min(1, u * 7 + .25), y = top + (bottom - top) * u; return [m + w * soft[j], y, m + w * soft[j + 1], y, this.glow(c, e * a(soft[j])), this.glow(c, e * a(soft[j + 1]))]; }, .5); }

  
  ground(cols, { kelp = 0, tufts = [], thick = 1 } = {}) {
    const r = this.r;
    for (const h of HILLS) {
      const d = h.depth, dim = .22 + d * .26;
      for (let i = 0; i < 2300 * d * thick; i++) { const x = this.x0 + r() * WIDE, down = r() ** 2.6 * 120; this.light(x, this.foot(x, d), d, 0, 2 - down, this.some(...cols), .9 + r() * .9, (dim + .22) * (1 - down / 135)); }
      if (kelp) for (let x = this.x0 + 60; x < this.x0 + WIDE; x += (190 + r() * 200) / d / kelp) this.weed(d, x, (70 + r() * 130) * (.5 + d), dim * .85);
      if (tufts.length) for (let x = this.x0 + r() * 200; x < this.x0 + WIDE; x += (150 + r() * 170) / d) { const c = this.some(...tufts), w = (14 + r() * 18) * (.5 + d), y = this.foot(x, d); for (let i = 0; i < 90; i++) { const f = r() * PI, q = r() ** .4; this.light(x, y, d, Math.cos(f) * w * q, Math.sin(f) * w * .8 * q - 3, c, 1.15, dim * 1.15); } }
    }
    for (let i = 0; i < 2800 * thick; i++) { const x = this.x0 + r() * WIDE, down = r() ** 2 * 46; this.light(x, sandAt(x), HERE, 0, -down, this.some(...cols), 1.15 + r() * .8, .52 * (1 - down / 60)); }
  }
  clear(x, room = 120) { return STONES.every((s) => Math.abs(nearWay(s.x, x) - x) > room); }
  weed(d, x, tall, dim, c = this.some('teal', 'teal', 'green', 'cyan')) {      
    const r = this.r, y = this.foot(x, d) - 8, lean = (r() - .5) * 50, n = tall * .55, bow = (h) => lean * (h / tall) ** 2;
    for (let i = 0; i < n; i++) { const h = tall * i / n; this.light(x, y, d, bow(h) + (r() - .5) * 3, h, c, 1.5, dim, { h }); }
    for (let h = 30, side = 1; h < tall; h += 22, side = -side) for (let i = 0; i < 20; i++) { const u = r(), long = (30 + 14 * Math.sin(h)) * (1 - .4 * h / tall) * (.4 + .6 * d), wide = Math.sin(u * PI) * 5.5 * (r() < .5 ? 1 : -1); this.light(x, y, d, bow(h) + side * u * long, h + u * long * .72 + wide, c, 1.25, dim * (.6 + .6 * u), { h: h + u * 20 }); }
  }

  
  blades(d, x, n, tall, dim) {      
    const r = this.r, y = this.foot(x, d) - 12;
    for (let j = 0; j < n; j++) { const dx = (j - n / 2) * 11 + r() * 9, t = tall * (.6 + .6 * r()), lean = (r() - .5) * 70, w = 4 + 3 * r(), at = (u) => [dx + lean * u * u, t * u], a = this.body(d, 1.15), b = this.body(d, 2.1);
      this.strip(d, x, y, 5, (u) => { const [px, py] = at(u), q = w * (1 - u ** 2); const c = a.map((v, k) => v + (b[k] - v) * u); return [px - q, py, px + q, py, c, c, py, py]; });
      if (j % 2 === 0) this.along(d, x, y, 13, at, [C.teal, C.green, C.cyan], 1.35, dim, { loose: .8, h: (h) => h }); }
  }
  shell(d, x, R) {      
    const y = this.low(x, R * .5, d) + 4, ribs = 9, edge = (u) => { const a = PI * (.06 + .88 * u), q = R * (1 + .045 * Math.abs(Math.sin(u * PI * ribs))); return [Math.cos(a) * q * 1.05, Math.sin(a) * q + 18]; };
    this.strip(d, x, y, 54, (u) => { const [ex, ey] = edge(u), k = .5 + .5 * Math.abs(Math.sin(u * PI * ribs)); return [ex * .1, 10, ex, ey, this.body(d, 1.3, 1, [2.4, 1, 1.3]), this.body(d, 1.8 + 1.5 * k, 1, [2.6, 1.05, 1.35])]; });
    for (let i = 0; i <= ribs; i++) this.along(d, x, y, 40, (u) => { const [ex, ey] = edge(i / ribs); return [ex * (.12 + .88 * u), 10 + (ey - 10) * u]; }, [C.violet, C.pink, C.cyan], 1.4, .55);
    this.along(d, x, y, 420, edge, [C.white, C.pink, C.cyan], 1.9, .95, { loose: 2 });
    this.halo(d, x, y + R * .3, R * .85, C.cyan, .5); this.disc(d, x, y + R * .27, R * .21, R * .21, [.80, .92, .98, .95], [.30, .55, .72, .95], { lamp: 1 });
    this.strip(d, x, y - 14, 30, (u) => { const a = PI * u, e = [Math.cos(a) * R * .98, -Math.sin(a) * R * .10 + 8]; return [e[0], e[1] + 22 + 26 * Math.sin(a), e[0], e[1] - 110, this.body(d, 2.3, 1, [2.2, 1, 1.25]), this.body(d, 1, 1, [1.6, 1, 1.2])]; });
    this.along(d, x, y - 14, 240, (u) => { const a = PI * u; return [Math.cos(a) * R * .98, -Math.sin(a) * R * .10 + 30 + 26 * Math.sin(a)]; }, [C.white, C.cyan, C.pink], 1.7, .85);
  }
  bay() {
    const r = this.r, x = this.x0;
    for (const [d, at, w, k] of [[MID, 260, 230, .16], [MID, 760, 330, .20], [FAR, 1150, 420, .15], [MID, 1560, 260, .18], [NIGH, 1980, 300, .15], [MID, 2330, 240, .17]]) this.shaft(d, x + at, 6, -860, w * .45, w * 1.25, -190, C.ice, k);
    for (const [at, w, tall] of [[300, 170, 330], [900, 230, 430], [1700, 200, 360], [2300, 180, 420]]) this.stack(FAR, x + at, w, tall);
    this.stack(MID, x + 640, 150, 280); this.stack(MID, x + 2060, 170, 330);
    this.shell(NIGH, x + 1290, 165); this.shell(MID, x + 205, 80);      
    for (let at = 30; at < WIDE; at += 70 + r() * 90) if (Math.abs(at - 420) > 100) this.blades(MID, x + at, 7, 110, .4);
    for (let at = 20; at < WIDE; at += 80 + r() * 120) if (Math.abs(at - 1290) > 230) this.blades(NIGH, x + at, 8, 130, .5);
    for (let at = 40; at < WIDE; at += 90 + r() * 170) if (this.clear(x + at, 60) && Math.abs(at - 1290) > 270 && Math.abs(at - 420) > 120) this.blades(HERE, x + at, 9, 125, .66);
    this.ground(['teal', 'cyan', 'cyan', 'green'], { tufts: ['pink', 'violet', 'teal'] });
  }
  stack(d, x, w, tall) {      
    const y = this.foot(x, d) - 40, s = this.r() * 9, at = (o) => (u) => w * (.40 + .60 * (1 - u) ** .75) * (1 + .15 * Math.sin(u * 6 + s + o) + .07 * Math.sin(u * 15 + s * 2 + o)) * Math.sqrt(1 - Math.max(0, u) ** 5), left = at(0), right = at(2.4), down = this.root(x, w * 1.2, d, y) / tall, lift = (u) => u < 0 ? 0 : u;
    this.strip(d, x, y, 26, (v) => { const u = down + (1 - down) * v, k = lift(u); return [-left(k), u * tall, right(k) * .15, u * tall, this.body(d, .85 + .35 * k), this.body(d, 1.05 + .9 * k)]; }); this.strip(d, x, y, 26, (v) => { const u = down + (1 - down) * v, k = lift(u); return [right(k) * .15, u * tall, right(k), u * tall, this.body(d, 1.05 + .9 * k), this.body(d, .8 + .45 * k)]; });
    this.along(d, x, y, 90 * d + 60, (u) => [right(u), u * tall], [C.cyan, C.blue, C.teal], 1.3, .3 + .2 * d); this.along(d, x, y, 60, (u) => [-left(.5 + .5 * u), (.5 + .5 * u) * tall], [C.cyan, C.blue], 1.3, .3 + .2 * d);
  }

  
  
  blade(d, x, y, n, way, wide, H, dots = 0) {
    const e = (u) => { const [ax, ay] = way(Math.max(0, u - .02)), [bx, by] = way(Math.min(1, u + .02)), l = Math.hypot(bx - ax, by - ay) || 1, s = bx < ax ? -1 : 1, [px, py] = way(u), q = wide(u); return [px, py, -(by - ay) / l * q * s, (bx - ax) / l * q * s]; };
    this.strip(d, x, y, n, (u) => { const [px, py, ox, oy] = e(u); return [px - ox, py - oy, px, py, this.body(d, .85 + .4 * u), this.body(d, 1.15 + .6 * u), H, H]; }); this.strip(d, x, y, n, (u) => { const [px, py, ox, oy] = e(u); return [px, py, px + ox, py + oy, this.body(d, 1.7 + .9 * u), this.body(d, 2.1 + 1.3 * u), H, H]; });
    if (dots) this.along(d, x, y, dots, (u) => { const [px, py, ox, oy] = e(u); return [px + ox, py + oy]; }, [C.green, C.teal, C.cyan], 1.3, .3 + .25 * d, { h: () => H, loose: .8 });
  }
  
  leaf(d, x, y, px, py, side, s, kind, H) {
    const r = this.r, dots = d > .5 ? 24 * s : 0;
    if (kind === 0) { const long = (215 + 60 * r()) * s, up = .75 + .3 * r(), ph = r() * 6; this.blade(d, x, y, 12, (u) => [px + side * long * .72 * u, py + long * (up * u - .42 * u * u) + Math.sin(u * 8 + ph) * 6 * u * s], (u) => 15 * s * Math.sin(PI * Math.min(1, u ** .75)) ** .7, H, dots * 1.4); }
    else if (kind === 1) { const long = (120 + 40 * r()) * s, up = .2 + .4 * r(); this.blade(d, x, y, 14, (u) => [px + side * long * u, py + long * (up * u - .25 * u ** 3)], (u) => 2 * s + 36 * s * Math.sin(PI * clamp((u - .22) / .78, 0, 1)) ** .62, H, dots * 1.3); }
    else for (let j = 0; j < 5; j++) { const f = -.35 + j * .36 + .1 * r(), long = (92 + 44 * Math.sin(PI * (j + .5) / 5)) * s, c = Math.cos(f), v = Math.sin(f); this.blade(d, x, y, 7, (u) => [px + side * long * (c * u + .10 * u * u), py + long * (v * u - .14 * u * u)], (u) => 8.5 * s * Math.sin(PI * Math.min(1, u * .94 + .06)) ** .8, H, dots * .4); }
  }
  
  lantern(d, x, y, px, py, side, big, c, H) {
    const lx = px + side * big * 1.9, ly = py - big * 1.5, m = { lamp: 1, h: H }, X = x + lx / d, Y = y + ly, dark = this.body(d, .8), rim = this.body(d, 1.8);
    this.strip(d, x, y, 8, (u) => { const ax = px + side * big * 1.9 * u, ay = py + big * .7 * Math.sin(PI * u * .75), q = 1.4 + 2 * d * (1 - u); return [ax, ay - q, ax, ay + q, dark, rim, H, H]; }); this.strip(d, x, y, 1, (u) => { const ay = py + big * .5 + (ly + big * 1.1 - py - big * .5) * u; return [lx - 1.2, ay, lx + 1.2, ay, rim, rim, H, H]; });
    this.halo(d, X, Y, big * 5.2, c, .40, { h: H }); this.halo(d, X, Y, big * 2.3, c, .5, { h: H });
    this.disc(d, X, Y, big * .92, big * 1.12, [.86 + .14 * c[0], .9 + .1 * c[1], .92 + .08 * c[2], 1], [c[0] ** 1.3 * .72, c[1] ** 1.3 * .72, c[2] ** 1.3 * .78, 1], { ...m, n: 22 });
    for (const s of [-.55, 0, .55]) this.strip(d, X, Y, 8, (u) => { const v = (u * 2 - 1), bx = s * big * .92 * Math.sqrt(1 - v * v * .98), q = big * .035 + .4; return [bx - q, v * big * 1.1, bx + q, v * big * 1.1, [.02, .10, .14, .5], [.02, .10, .14, .5], H, H]; }, 0);
    for (const [v, w0, w1, t] of [[1.0, .62, .34, .32], [-1.24, .30, .46, .24]]) this.strip(d, X, Y, 1, (u) => { const q = big * (w0 + (w1 - w0) * u); return [-q, big * (v + t * u), q, big * (v + t * u), dark, rim, H, H]; });
    this.light(X, Y - big * 1.75, d, 0, 0, c, 4.5 * (.4 + .6 * d), .9, { h: H });
  }
  giant(d, x, k = 1) {      
    const r = this.r, y = this.low(x, 40, d) - 30, tall = (-70 - 90 * r() - y) * k, w = 26 * d + 3, ph = r() * 9, at = (u) => [Math.sin(u * 5 + ph) * 26 * d + Math.sin(u * 2.1 + ph) * 34 * d, u * tall], kind = Math.floor(r() * 3), step = [150, 165, 135][kind];
    this.strip(d, x, y, 26, (u) => { const [px, py] = at(u), q = w * (.62 - .4 * u) * .5 * Math.min(1, (1 - u) * 5) ** .7, c = this.body(d, .9 + .9 * u), e = this.body(d, 1.3 + 1.3 * u); return [px - q, py, px + q, py, c, e, py * .6, py * .6]; });
    let side = r() < .5 ? 1 : -1, n = Math.floor(r() * 3); const lamps = [];
    for (let h = 110 + r() * 90; h < tall * .97; h += (step + r() * 70) * (.6 + .4 * d)) { const [px, py] = at(h / tall), H = py * .6; this.leaf(d, x, y, px, py, side, (.4 + .6 * d) * (1.1 - .4 * h / tall), kind, H); if (n++ % 3 === 1) lamps.push([px, py, -side, H]); side = -side; }
    for (const [px, py, s, H] of lamps) { const q = r(), c = q < .42 ? C.white : q < .66 ? C.cyan : q < .84 ? [1, .74, .88] : [.80, .72, 1]; this.lantern(d, x, y, px, py, s, (15 + 7 * r()) * (.42 + .58 * d), c, H); }
    if (d > .5) this.along(d, x, y, tall * .16, at, [C.teal, C.green], 1.4, .26 + .2 * d, { h: (h) => h * .6, loose: 4 });
  }
  forest() {
    const r = this.r, x = this.x0;
    for (const at of [500, 1250, 2050]) this.shaft(FAR, x + at, 0, -1000, 160, 420, 90, C.green, .13);
    for (let at = 60; at < WIDE; at += 215 + r() * 130) this.giant(FAR, x + at);
    for (let at = 110; at < WIDE; at += 330 + r() * 170) this.giant(MID, x + at);
    for (let at = 210; at < WIDE - 60; at += 560 + r() * 200) this.giant(NIGH, x + at);
    for (const at of [330, 1180, 2330]) this.giant(HERE, x + at, .42 + .2 * r());
    this.ground(['teal', 'green', 'cyan', 'teal'], { kelp: 1.4, tufts: ['violet', 'teal'], thick: .8 });
    for (let at = 60; at < WIDE; at += 130 + r() * 140) if (this.clear(x + at, 70)) this.weed(HERE, x + at, 120 + r() * 170, .5);
  }

  
  fan(d, x, R, c, by) {      
    const r = this.r, y = this.low(x, 14, d) - 6, s = r() * 9, rim = (u) => { const a = -PI / 2 + TAU * u, q = R * .70 * (1 + .035 * Math.sin(a * 5 + s) + .018 * Math.sin(a * 12 + s * 2)); return [Math.cos(a) * q * 1.12, Math.sin(a) * q + R * .86]; };
    this.strip(d, x, y, 4, (u) => { const q = R * (.075 - .04 * u), h = -40 + u * (R * .4 + 40); return [-q, h, q, h, this.body(d, .9, 1, by), this.body(d, 1.4, 1, by)]; });
    this.strip(d, x, y, 48, (u) => { const [ex, ey] = rim(u); return [0, R * .34, ex, ey, this.body(d, .8, .9, by), this.body(d, 1.15 + 1.1 * (ey / R / 1.6), .70, by)]; });
    const grow = (x0, y0, f, long, k) => { const m = Math.max(5, long * .55); for (let i = 0; i < m; i++) { const u = i / m; this.light(x, y, d, x0 + Math.cos(f) * long * u, y0 + Math.sin(f) * long * u, c, 1 + k * .22, .34 + .32 * d, { h: 0 }); } if (k > 0) for (const t of [-.36, .33]) grow(x0 + Math.cos(f) * long, y0 + Math.sin(f) * long, f + t + (r() - .5) * .16, long * .70, k - 1); };
    for (const f of [.20, .5, .80]) grow(0, R * .22, PI * f, R * (f === .5 ? .37 : .31), d > .5 ? 4 : 3); this.along(d, x, y, R * 1.7, rim, [c, C.white, c], 1.4, .5 + .3 * d, { loose: 2 });
  }
  plate(d, x, w, by, c) {      
    const r = this.r, y = this.low(x, w * .3, d) - 10; let h = w * .34; const shelves = 1 + Math.floor(r() * 2); h = w * .52;
    for (let i = 0; i < shelves; i++) {
      const q = w * (.92 - i * .30), off = (r() - .5) * w * .2 * (i ? 1 : 0), th = q * .20, low = (u) => h - q * .42 * Math.sin(PI * u) ** 1.7, top = (u) => [off - Math.cos(PI * u) * q, h + th * Math.sin(PI * u) ** .6 * .9 + 3 * Math.sin(u * 13 + i) * Math.sin(PI * u)];
      this.strip(d, x, y, 6, (u) => { const k = i ? h * (.55 + .45 * u) : -40 + (h + 40) * u, s = q * (.24 - .08 * Math.sin(PI * u)); return [off * u - s, k, off * u + s, k, this.body(d, .85, 1, by), this.body(d, 1.25, 1, by)]; });
      this.strip(d, x, y, 26, (u) => { const [tx, ty] = top(u); return [tx, low(u), tx, ty, this.body(d, .9, 1, by), this.body(d, 2.5, 1, by)]; });
      this.along(d, x, y, q * (.7 + d), top, [c, c, C.white], 1.45, .42 + .4 * d, { loose: 2 }); h += w * (.44 + .08 * r());
    }
  }
  tubes(d, x0, tall, by, c) {      
    const r = this.r; for (const j of [0, 5, 1, 4, 2, 3]) {
      const dx = (j - 2.5) * tall * .16 + r() * 8, t = tall * (.5 + .55 * r()), w = tall * .085, lean = (j - 2.5) * tall * .07, at = (u) => [lean * Math.max(0, u) ** 2, t * u], x = x0 + dx / d, y = this.low(x, w * 2, d) - 4, down = -50 / t;
      this.strip(d, x, y, 10, (v) => { const u = down + (1 - down) * v, [px, py] = at(u), q = w * (.75 + .35 * Math.max(0, u) + .05 * Math.sin(u * 14 + j)); return [px - q, py, px + q, py, this.body(d, .9 + .6 * u, 1, by), this.body(d, 1.4 + 1.3 * u, 1, by)]; });
      const [tx, ty] = at(1); this.disc(d, x + tx / d, y + ty, w * 1.12, w * .46, [.02, .05, .09, 1], this.body(d, 3.0, 1, by), { n: 16 }); this.along(d, x, y, 24, (u) => [tx + Math.cos(u * TAU) * w * 1.1, ty + Math.sin(u * TAU) * w * .42], [c, C.white], 1.5, .5 + .35 * d);
    }
  }
  dome(d, x, R, by, c) { const y = this.foot(x, d) - 16, down = this.root(x, R, d, y); this.strip(d, x, y, 24, (u) => { const a = PI * u; return [Math.cos(a) * R, down, Math.cos(a) * R, Math.sin(a) ** .8 * R * .72, this.body(d, 1, 1, by), this.body(d, 2.2, 1, by)]; }); for (let i = 0; i < R * 6; i++) { const f = this.r() * PI, q = this.r() ** .3, wave = Math.sin(f * 16 + q * 9) > 0 ? 1 : .3; this.light(x, y, d, Math.cos(f) * R * q, Math.sin(f) ** .8 * R * .72 * q, c, 1.3, (.24 + .26 * d) * wave); } }
  coral() {
    const r = this.r, x = this.x0, BY = { rose: [4.7, .66, .72], pink: [3.7, .66, .98], violet: [2.4, .74, 1.4], teal: [.7, 1.4, 1.15] }, kinds = [['rose', C.rose], ['pink', C.pink], ['violet', C.violet], ['pink', C.pink], ['teal', C.teal]];
    const grow = (d, at, k) => { const [by, c] = kinds[Math.floor(r() * kinds.length)], steep = Math.abs(this.foot(x + at + 90 * k / d, d) - this.foot(x + at - 90 * k / d, d)) > 70 * k, what = r() * (steep ? .38 : 1); if (what < .38) this.fan(d, x + at, 150 * k, c, BY[by]); else if (what < .66) this.plate(d, x + at, 120 * k, BY[by], c); else if (what < .84) this.tubes(d, x + at, 140 * k, BY[by], c); else this.dome(d, x + at, 78 * k, BY[by], c); };
    for (const at of [420, 1300, 2150]) this.shaft(MID, x + at, 0, -930, 120, 330, -130, C.pink, .10);
    for (let at = 40; at < WIDE; at += 290 + r() * 130) grow(FAR, at, 1.15 + r() * .6);
    for (let at = 120; at < WIDE; at += 230 + r() * 130) grow(MID, at, .8 + r() * .55);
    for (let at = 60; at < WIDE; at += 270 + r() * 150) grow(NIGH, at, .9 + r() * .6);
    const arch = SLABS[0]; for (const s of [-1, 1]) this.leg(arch.x + s * 128, arch.y, 46, s);
    for (let at = 90; at < WIDE; at += 210 + r() * 170) if (this.clear(x + at, 90) && Math.abs(x + at - arch.x) > 260 && Math.abs(x + at - 5900) > 130 && Math.abs(x + at - 7000) > 130) grow(HERE, at, .42 + r() * .25);
    for (let i = 0; i < 9; i++) { const u = (i / 8 - .5) * 1.7, X = arch.x + u * arch.a, top = arch.y + arch.b * (1 - Math.abs(u) ** 4) ** .25; for (let k = 0; k < 60; k++) { const f = r() * PI, q = r() ** .4 * (13 + 9 * Math.sin(i * 5)); this.light(X, top - 8, HERE, Math.cos(f) * q, Math.sin(f) * q, kinds[i % 5][1], 1.35, .6); } }
    this.ground(['cyan', 'pink', 'teal', 'violet'], { tufts: ['pink', 'violet', 'rose', 'teal', 'pink'] });
  }
  leg(X, mid, w, side) {      
    const y = this.low(X, w * 1.6, HERE) - 40, edge = roofAt(X)?.lo ?? mid, top = edge + 44, t = top - y, sway = (u) => side * 30 * Math.sin(PI * u) ** 1.3, half = (s) => (u) => w * (1.5 - .8 * Math.sin(PI * u) ** .8 + .15 * u ** 7) * (1 + .09 * Math.sin(u * 9 + X + s * 2) + .04 * Math.sin(u * 21 + s)), c = (k, u) => { const f = clamp((top - y - t * u) / 38, 0, 1); return this.body(HERE, k).map((v) => v * f); };
    for (const [s, k0, k1] of [[-1, 1.15, 1.75], [1, 1.75, 1.05]]) { const e = half(s), a = (u) => sway(u) + (s < 0 ? -e(u) : w * .1), b = (u) => sway(u) + (s < 0 ? w * .1 : e(u)); this.strip(HERE, X, y, 26, (u) => [a(u), t * u, b(u), t * u, c(k0, u), c(k1, u)]); this.along(HERE, X, y, 150, (v) => { const u = v * (t - 44) / t; return [sway(u) + s * e(u), t * u]; }, [C.cyan, C.teal, C.blue], 1.5, .5); }
  }

  
  window(d, X, Y, w, h, c = [.96, .90, .88]) { this.disc(d, X, Y, w * 4.6, h * 2.1, [.12, .15, .16, 0], [0, 0, 0, 0], { lamp: 1, n: 16 }); this.disc(d, X, Y, w, h, [...c, .96], c.map((v, k) => v * [.62, .72, .78][k]).concat(.92), { lamp: 1, sharp: 1.6, n: 16 }); }
  windows(d, X, Y, n, gap, w, h) { for (let i = 0; i < n; i++) this.window(d, X + (i - (n - 1) / 2) * gap / d, Y, w, h * (1 - .18 * Math.abs(i - (n - 1) / 2))); }
  tower(d, x, w, tall, { round = 1, rows = 2 } = {}) {      
    const y = this.foot(x, d) - 60, down = this.root(x, w, d, y), L = this.body(d, 1.0), S = this.body(d, 1.55), cap = 10 + 10 * d, up = (u) => down + (tall - down) * u;
    this.strip(d, x, y, 3, (u) => [-w, up(u), w * .2, up(u), this.body(d, .8 + .3 * u), S]); this.strip(d, x, y, 3, (u) => [w * .2, up(u), w, up(u), S, this.body(d, .75 + .25 * u)]);
    const lid = (half, y0, y1) => this.strip(d, x, y, 1, (u) => [(u * 2 - 1) * half, y0, (u * 2 - 1) * half, y1, L, this.body(d, 2.1)]); lid(w * 1.16, tall, tall + cap); lid(w * 1.06, tall + cap, tall + cap * 1.8);
    const base = tall + cap * 1.8, R = w * .98, arc = (u) => { const a = PI * (1 - u); return [Math.cos(a) * R, base + Math.sin(a) ** .9 * R * round]; };
    this.strip(d, x, y, 24, (u) => { const [ex, ey] = arc(u), k = Math.max(0, 1 - Math.abs(u - .36) * 2.1); return [ex, base, ex, ey, this.body(d, 1.1 + .5 * k), this.body(d, 1.5 + 1.1 * k)]; });
    if (round > .8) this.strip(d, x, y, 3, (u) => { const q = w * .09 * (1 - u); return [-q, base + R * round - 4 + u * w * .55, q, base + R * round - 4 + u * w * .55, S, S]; });
    this.along(d, x, y, 70 + w * d, arc, [C.cyan, C.blue, C.violet], 1.35, .34 + .34 * d); this.along(d, x, y, 50 + w * .8 * d, (u) => [(u * 2 - 1) * w * 1.16, tall + cap], [C.cyan, C.teal], 1.3, .34 + .34 * d);
    for (let j = 0; j < rows; j++) { const n = w * d > 60 ? 3 : 2; this.windows(d, x, y + tall * (.86 - j * .3), n, w * .52, w * .105 + 2, w * .24 + 4); }
  }
  hall(d, x, bays, gap, tall) {      
    const y = this.foot(x, d) - 60, down = this.root(x, bays * gap / 2, d, y), wide = bays * gap, up = (u) => down + (spring - down) * u, col = gap * .13, spring = tall * .62, R = gap / 2 - col, L = this.body(d, 1), S = this.body(d, 1.7);
    for (let i = 0; i <= bays; i++) { const X = (i - bays / 2) * gap; this.strip(d, x, y, 4, (u) => [X - col, up(u), X + col * .1, up(u), this.body(d, .8 + .2 * u), S]); this.strip(d, x, y, 4, (u) => [X + col * .1, up(u), X + col, up(u), S, this.body(d, .8)]); this.strip(d, x, y, 1, (u) => [X - col * 1.6 + u * col * 3.2, spring - 5, X - col * 1.6 + u * col * 3.2, spring + 9, S, this.body(d, 2)]); for (const s of [-1, 1]) this.along(d, x, y, 34 * d + 14, (u) => [X + s * col, spring * u], [C.cyan, C.blue], 1.25, .3 + .28 * d); }
    for (let i = 0; i < bays; i++) { const X = (i + .5 - bays / 2) * gap, arch = (u) => { const a = PI * (1 - u); return [X + Math.cos(a) * R, spring + Math.sin(a) * R]; }; this.strip(d, x, y, 14, (u) => { const [ax, ay] = arch(u); return [ax, ay, ax, tall, this.body(d, 1.5), L]; }); this.along(d, x, y, 40 * d + 18, arch, [C.cyan, C.teal, C.violet], 1.35, .36 + .32 * d); this.along(d, x, y, 8, (u) => [X, spring + R * (1 - u * .8)], C.cyan, 1, .3); this.window(d, x + X / d, y + spring + R * .12, gap * .045 + 2, gap * .10 + 4); }
    this.strip(d, x, y, 1, (u) => [(u - .5) * wide - gap * .15 + u * gap * .3, tall - 1, (u - .5) * wide - gap * .15 + u * gap * .3, tall + 20 * d + 8, S, this.body(d, 2)]); for (let i = 0; i <= bays; i++) { const X = (i - bays / 2) * gap; this.strip(d, x, y, 1, (u) => [X - col * .8 + u * col * 1.6, tall - 1, X - col * .8 + u * col * 1.6, spring, L, L]); }
    this.along(d, x, y, wide * .3 * d + 40, (u) => [(u - .5) * (wide + gap * .3), tall + 20 * d + 8], [C.cyan, C.teal, C.blue], 1.4, .4 + .3 * d);
  }
  column(d, x, w, tall, broken = true) { const y = this.foot(x, d) - 24, down = this.root(x, w, d, y), jag = (u) => tall + (broken ? 16 * Math.sin(u * 9 + x) + 26 * u : 0); for (let k = 0; k < 5; k++) { const a = -w + k * w * .4, b = a + w * .4; this.flat(d, x, y, [[a, down], [b, down], [b, jag(k / 4)], [a, jag(k / 4 - .1)]], [this.body(d, .75 + .2 * (k % 2)), this.body(d, 1 + .2 * (k % 2)), this.body(d, 1.9 - .16 * k), this.body(d, 1.5 - .16 * k)]); } for (const s of [-1, 1]) this.along(d, x, y, tall * .3, (u) => [s * w, tall * u], [C.cyan, C.blue, C.teal], 1.35, .3 + .3 * d); this.along(d, x, y, 34, (u) => [(u * 2 - 1) * w, jag(u)], [C.cyan, C.white], 1.4, .4 + .3 * d); if (!broken) this.strip(d, x, y, 1, (u) => [(u * 2 - 1) * w * 1.35, tall - 4, (u * 2 - 1) * w * 1.35, tall + 18, this.body(d, 1.6), this.body(d, 2.2)]); }
  city() {
    const r = this.r, x = this.x0, gate = SLABS[1];
    for (const [at, w] of [[700, 260], [1500, 360], [2200, 260]]) this.shaft(FAR, x + at, 0, -1250, w * .6, w * 1.4, -120, C.cyan, .13);
    for (const [at, w, t, round] of [[90, 74, 560, 1], [420, 120, 700, .9], [760, 62, 480, 1.25], [1040, 98, 860, 1], [1390, 150, 610, .8], [1760, 70, 920, 1.3], [2060, 112, 690, 1], [2420, 84, 800, 1.1]]) this.tower(FAR, x + at, w, t, { round, rows: 3 });
    this.hall(FAR, x + 1390, 6, 92, 330); this.hall(FAR, x + 420, 5, 84, 300);
    for (const [at, w, t, round] of [[640, 96, 600, 1], [1330, 82, 740, 1.15], [1900, 128, 520, .85], [2480, 88, 660, 1]]) this.tower(MID, x + at, w, t, { round, rows: 2 });
    this.hall(MID, x + 1000, 3, 128, 330); this.hall(MID, x + 2210, 3, 120, 300); this.hall(MID, x + 330, 2, 130, 310);
    this.hall(NIGH, x + 1470, 2, 190, 400); for (const [at, t] of [[620, 330], [760, 210], [1150, 280], [1900, 380], [2040, 180], [2360, 290]]) this.column(NIGH, x + at, 27, t);
    for (const s of [-1, 1]) this.column(HERE, gate.x + s * 142, 36, gate.y - gate.b - sandAt(gate.x + s * 142) + 30, false); for (const s of [-.6, -.2, .2, .6]) this.window(HERE, gate.x + s * gate.a, gate.y, 9, 25);
    for (const at of [780, 1130, 1830, 2370]) if (this.clear(x + at, 70)) this.column(HERE, x + at, 24, 90 + r() * 110);
    this.ground(['cyan', 'blue', 'cyan', 'teal'], { kelp: .5, tufts: ['violet', 'teal'], thick: .8 });
  }

  
  crystal(d, X, Y, h, w, lean, c, up = 1, k = 1, root = 0, fade = false) {      
    const o = -root / h, p = (sx, u) => [sx * w + lean * u * h, up * u * h], tip = p(.1, 1), a = this.glow(c, .20 * k).slice(0, 3), dark = [...a.map((v) => v * .55), .94], foot = fade ? [0, 0, 0, 0] : dark, light = [...a.map((v) => v * 1.9), .94], pale = [...a.map((v) => v * 3.1 + .02), .96];
    this.flat(d, X, Y, [p(-1, o), p(-.15, o), p(-.15, .72), p(-1, .66)], [foot, foot, pale, light], { lamp: 1 }); this.flat(d, X, Y, [p(-.15, o), p(1, o), p(1, .62), p(-.15, .72)], [foot, foot, light, light], { lamp: 1 }); this.flat(d, X, Y, [p(-1, .66), p(-.15, .72), tip], [light, pale, pale], { lamp: 1 }); this.flat(d, X, Y, [p(-.15, .72), p(1, .62), tip], [light, dark, light], { lamp: 1 });
    for (const [s, e] of [[p(-1, 0), p(-1, .66)], [p(-.15, 0), p(-.15, .72)], [p(1, 0), p(1, .62)], [p(-1, .66), tip], [p(1, .62), tip], [p(-.15, .72), tip]]) this.along(d, X, Y, Math.hypot(e[0] - s[0], e[1] - s[1]) * .42 + 4, (u) => [s[0] + (e[0] - s[0]) * u, s[1] + (e[1] - s[1]) * u], [c, C.white, c], 1.35, .42 + .4 * d, { loose: .6 });
  }
  
  cluster(d, X, Y, size, c, up = 1, ground = null, k = 1) { const r = this.r; this.halo(d, X, Y + up * size * .4, size * 1.7, c, .30); for (const [dx, h, lean] of [[-.52, .55, -.45], [.5, .62, .42], [-.24, .84, -.2], [.27, .9, .2], [0, 1.15, .02]]) { const x = X + dx * size / d, w = size * .15, y = ground ? Math.max(ground(x - w / d), ground(x), ground(x + w / d)) : this.low(x, w * 1.5, d); this.crystal(d, x, y - up * 8, size * h * (.85 + .3 * r()), w, lean, c, up, k, 40); } }
  hang(d, x0, x1, low, seed, gap) {      
    const mid = this.x0 + 1250, n = Math.round((x1 - x0) * d / 9), tooth = (x) => { const u = x * .011 + seed, f = (v) => Math.max(0, 1 - Math.abs(((v % 1) + 1) % 1 - .5) * 2.6) ** 1.7; return 150 * f(u) + 210 * f(u * .43 + .3) + 26 * Math.sin(u * 5); };
    const under = (x) => { const hole = clamp((Math.abs(x - mid) * d - gap) / 90, 0, 1), end = clamp(Math.min(x - x0, x1 - x) / 170, 0, 1); return low + 210 * (1 - Math.min(hole, end)) - tooth(x) * Math.min(hole, end); };
    const cover = (x) => Math.min(clamp((Math.abs(x - mid) * d - gap + 40) / 60, 0, 1), clamp(Math.min(x - x0, x1 - x) / 120, 0, 1));
    for (const [y, ca, cb, ka, kb] of [[(x) => low + 330, .0, 1, 1.3, 1], [null, 1, 1, 1, .8]]) this.strip(d, x0, 0, n, (u) => { const x = x0 + (x1 - x0) * u, q = cover(x), X = (x - x0) * d, m = low + 170; return y ? [X, y(x), X, m, this.body(d, ka, ca * q), this.body(d, kb, cb * q)] : [X, m, X, Math.min(m, under(x)), this.body(d, ka, ca * q), this.body(d, kb, cb * q)]; });
    this.along(d, x0, 0, (x1 - x0) * d * .9, (u) => { const x = x0 + (x1 - x0) * u; return cover(x) > .9 ? [(x - x0) * d, under(x)] : [0, 900]; }, [C.violet, C.blue, C.cyan], 1.35, .32 + .3 * d); return under;
  }
  threads(d, x, top, n) { const r = this.r; for (let j = 0; j < n; j++) { const dx = (j - n / 2) * (17 + 8 * r()), long = 60 + 190 * r() ** 1.3, k = Math.round(long / 13); for (let i = 1; i <= k; i++) this.light(x, top, d, dx + Math.sin(i * .9 + j) * 1.2, -long * i / k, i === k ? C.white : C.cyan, i === k ? 3.6 : 1.5 + .6 * (i / k), (i === k ? 1 : .55) * (.4 + .6 * d)); this.light(x, top, d, dx, -long, C.cyan, 13 * (.4 + .6 * d), .16, { soft: 0 }); } }      
  cave() {
    const r = this.r, x = this.x0, a = x + 60, b = x + 2560;
    this.shaft(FAR, x + 1250, 10, -1330, 210, 420, 30, C.ice, .30); this.shaft(NIGH, x + 1250, 10, -1330, 210, 470, -40, C.ice, .34); this.shaft(HERE, x + 1250, 0, -1280, 170, 330, 25, C.ice, .16);
    const f0 = this.hang(FAR, a, b, -560, .2, 120), f1 = this.hang(MID, a, b, -610, 1.7, 150), f2 = this.hang(NIGH, a + 60, b - 60, -640, 3.1, 190);
    for (let at = 200; at < 2450; at += 150 + r() * 130) if (Math.abs(at - 1250) > 330) this.threads(FAR, x + at, f0(x + at), 6);
    for (let at = 160; at < 2450; at += 170 + r() * 130) if (Math.abs(at - 1250) > 300) this.threads(MID, x + at, f1(x + at), 6);
    for (let at = 230; at < 2350; at += 210 + r() * 150) if (Math.abs(at - 1250) > 270) this.threads(NIGH, x + at, f2(x + at), 5);
    for (const s of [SLABS[2], SLABS[3]]) for (const u of [-.72, -.36, .12, .5, .8]) { const X = s.x + u * s.a; if (this.clear(X, 60)) this.threads(HERE, X, s.y - s.b * (1 - Math.abs(u) ** 4) ** .25 + 6, 4); }
    const cols = [C.violet, C.pink, C.blue, C.cyan, C.violet];
    for (const [d, step, size] of [[FAR, 300, 150], [MID, 330, 130], [NIGH, 400, 120]]) for (let at = 90 + r() * 120, i = 0; at < WIDE - 60; at += step * (.7 + .6 * r()) , i++) this.cluster(d, x + at, this.foot(x + at, d) - 12, size * (.7 + .6 * r()), cols[Math.floor(r() * 5)]);
    for (const at of [330, 860, 1040, 1700, 2100]) if (this.clear(x + at, 90)) this.cluster(HERE, x + at, sandAt(x + at) - 6, 58 + r() * 34, cols[Math.floor(r() * 5)]);
    for (const at of [420, 780, 1720, 2160]) this.cluster(MID, x + at, f1(x + at), 96, cols[Math.floor(r() * 5)], -1, f1);
    this.ground(['violet', 'blue', 'cyan', 'violet'], { tufts: ['violet', 'blue', 'pink'], thick: .8 });
  }

  
  berg(d, x, w, up, down) {      
    const r = this.r, s = r() * 9, X = (u) => (u * 2 - 1) * w, bump = (q) => .80 + .14 * Math.sin(q * 4.2 + s) + .05 * Math.sin(q * 9 + s * 2), top = (q) => up * Math.max(0, 1 - Math.abs(q) ** 2.4) ** .6 * (.78 + .2 * Math.sin(q * 3.1 + s) + .08 * Math.sin(q * 7.3 + s * 2)) + 3, low = (q) => -down * Math.max(0, 1 - Math.abs(q) ** 1.5) ** .8 * bump(q) / bump(0) - 10;
    const by = d === FAR ? [.15, .46, .66] : d === MID ? [.17, .54, .78] : [.20, .60, .88], ice = (k, a = 1) => [...by.map((v) => v * k * a), a], plane = (q, f, o) => .88 + .12 * Math.tanh(1.8 * Math.sin(q * f + s + o)) - .10 * q;
    this.strip(d, x, 0, 34, (u) => { const q = u * 2 - 1, k = plane(q, 4.4, 0); return [X(u), 2, X(u), top(q), ice(.80 * k), ice(1.22 * k)]; });
    this.strip(d, x, 0, 34, (u) => { const q = u * 2 - 1, l = low(q); return [X(u), 2, X(u), l * .45, ice(.80 * plane(q, 4.4, 0)), ice(.60 * plane(q, 3.4, 1.6))]; }); this.strip(d, x, 0, 34, (u) => { const q = u * 2 - 1, l = low(q), k = plane(q, 3.4, 1.6); return [X(u), l * .45, X(u), l, ice(.60 * k), ice(.46 * k, .92)]; });
    this.along(d, x, 0, w * 1.1, (u) => [X(u), low(u * 2 - 1)], [C.ice, C.cyan, C.white], 1.35, .3 + .3 * d, { loose: 1.2 }); this.along(d, x, 0, w * .8, (u) => [X(u), top(u * 2 - 1)], [C.ice, C.white], 1.35, .4 + .3 * d, { loose: 1.2 });
  }
  ice() {
    const r = this.r, x = this.x0;
    for (const at of [380, 900, 1480, 2100]) this.shaft(FAR, x + at, 0, -1000, 170, 380, -60, C.ice, .16);
    for (const [at, w, u, l] of [[150, 90, 70, 330], [520, 150, 120, 520], [980, 110, 80, 400], [1400, 170, 140, 600], [1850, 120, 90, 440], [2330, 150, 130, 540]]) this.berg(FAR, x + at, w, u, l);
    for (const [at, w, u, l] of [[330, 180, 120, 470], [860, 130, 80, 330], [1290, 210, 150, 610], [1760, 120, 70, 360], [2220, 190, 130, 500]]) this.berg(MID, x + at, w, u, l);
    for (const [at, w, u, l] of [[90, 130, 60, 260], [640, 190, 110, 400], [1640, 210, 120, 450], [2440, 150, 90, 330]]) this.berg(NIGH, x + at, w, u, l);
    for (const s of STONES) if (s.hangs && s.place === this.i) this.berg(HERE, s.x, 105, 55, -(s.y + 34) + 50);
    for (const [d, step, size] of [[MID, 380, 120], [NIGH, 420, 110]]) for (let at = 120; at < WIDE; at += step * (.7 + .6 * r())) this.cluster(d, x + at, this.foot(x + at, d) - 12, size * (.6 + .5 * r()), r() < .7 ? C.pale : C.violet, 1, null, 2.3);
    this.ground(['ice', 'cyan', 'white', 'cyan'], { tufts: ['cyan', 'ice', 'violet'], thick: .9 });
    for (let i = 0; i < 700; i++) this.light(x + r() * WIDE, -20 - r() * 1000, .82 + r() * .1, 0, 0, C.white, 1 + 1.6 * r() ** 2, .4);
  }

  
  vent(d, x, tall, c, rise) {      
    const r = this.r, y = this.foot(x, d) - 30, w = tall * .22, s0 = r() * 9, by = [1.5, 1.1, 1.15];
    for (const [dx, k, f] of [[-.95 - .3 * r(), .50 + .16 * r(), .8], [.85 + .4 * r(), .36 + .2 * r(), .75], [0, 1, 1]]) {
      const X = x + dx * w * 1.5 / d, t = tall * k, s = s0 + dx * 3, side = (o) => (u) => w * f * (2.1 - 1.5 * Math.max(0, u) ** .45) * (1 + .17 * Math.sin(u * 7 + s + o) + .09 * Math.sin(u * 17 + s * 2 + o)), L = side(0), R = side(2.1), down = this.root(X, w * 2.2, d, y) / t;
      for (const [a, b, k0, k1] of [[(u) => -L(u), (u) => -L(u) * .1, .8, 1.35], [(u) => -L(u) * .1, R, 1.35, .75]]) this.strip(d, X, y, 18, (v) => { const u = down + (1 - down) * v, g = 1 + 1.1 * Math.max(0, u) ** 2; return [a(u), t * u, b(u), t * u, this.body(d, k0 * g, 1, by), this.body(d, k1 * g, 1, by)]; });
      for (const [e, m] of [[L, -1], [R, 1]]) this.along(d, X, y, t * .4, (u) => [e(u) * m, t * u], [C.blue, C.violet, C.cyan], 1.35, .26 + .26 * d); this.halo(d, X, y + t, w * f * 1.1, c, .55);
      if (k < 1) for (let i = 0; i < 26; i++) this.light(X, y + t, d, (r() - .5) * w * .5, 0, r() < .3 ? C.white : c, (1.4 + 3 * r() ** 2) * (.4 + .6 * d), .7, { h: rise * .6 * (.5 + .6 * r()), kind: 5 });
    }
    this.halo(d, x, y + tall + 10, tall * .95, c, .62);
    for (let i = 0; i < 130; i++) this.light(x, y + tall, d, (r() - .5) * w * .7, 0, r() < .3 ? C.white : c, (1.6 + 5.5 * r() ** 2.6) * (.4 + .6 * d), .9, { h: rise * (.5 + .6 * r()), kind: 5 }); for (let i = 0; i < 16; i++) this.light(x, y + tall, d, (r() - .5) * w, 0, c, (9 + 11 * r()) * (.4 + .6 * d), .30, { h: rise * (.6 + .5 * r()), kind: 5, soft: 1 });
  }
  whorl(d, x, y, R, c, turn) { const r = this.r; this.halo(d, x, y, R * 1.15, c[0], .17); for (let i = 0; i < 1500; i++) { const u = r() ** .75, arm = Math.floor(r() * 3) * TAU / 3, a = arm + u * 4.4 * turn + (r() + r() - 1) * .55, q = R * (.05 + u), dx = Math.cos(a) * q, dy = Math.sin(a) * q * .5; this.light(x, y, d, dx * .96 - dy * .3, dy + dx * .28, r() < .2 ? C.white : c[Math.floor(r() * c.length)], .9 + 1.9 * r() ** 4, .75 * (1.1 - u * .7)); } }      
  deep() {
    const r = this.r, x = this.x0;
    this.whorl(FAR, x + 620, -760, 190, [C.blue, C.cyan, C.violet], 1); this.whorl(FAR, x + 1420, -1080, 230, [C.violet, C.pink, C.blue], -1); this.whorl(FAR, x + 2160, -700, 170, [C.cyan, C.teal, C.blue], 1);
    for (let i = 0; i < 1500; i++) { const d = [FAR, MID, NIGH][Math.floor(r() * 3)], big = r() ** 6; this.light(x + r() * WIDE, -240 - r() * 1600, d, 0, 0, this.some('cyan', 'blue', 'violet', 'white', 'cyan'), 1.3 + 3.6 * big, .5 + .5 * big); if (big > .5) this.light(x + r() * WIDE, -300 - r() * 1500, d, 0, 0, this.some('blue', 'cyan', 'violet'), 15, .2); }
    for (const [at, w, t] of [[250, 200, 560], [820, 150, 700], [1300, 260, 520], [1900, 190, 760], [2400, 230, 600]]) this.stack(FAR, x + at, w, t); for (const [at, w, t] of [[560, 130, 420], [1640, 150, 520], [2250, 140, 460]]) this.stack(MID, x + at, w, t);
    const cols = [C.cyan, C.violet, C.pink, C.teal]; for (let at = 330, i = 0; at < WIDE; at += 420, i++) this.vent(FAR, x + at, 150, cols[i % 4], 900);
    for (let at = 700, i = 1; at < WIDE; at += 460 + r() * 120, i++) this.vent(MID, x + at, 150, cols[i % 4], 950); for (const [at, c] of [[640, C.cyan], [1010, C.pink], [1620, C.violet], [2050, C.cyan]]) this.vent(NIGH, x + at, 165, c, 1100);
    this.vent(HERE, x + 520, 90, C.cyan, 1000); this.vent(HERE, x + 2080, 80, C.violet, 1000);
    this.ground(['blue', 'cyan', 'violet', 'blue'], { tufts: ['violet', 'blue', 'cyan'], thick: .8 });
  }
  
  gems() { STONES.forEach((s, i) => { if (s.place !== this.i) return; const up = s.hangs ? -1 : 1, c = [C.cyan, C.violet, C.pink][i % 3]; for (const [dx, h, w, lean] of GEMS) { const free = !s.hangs && !roofAt(s.x) && s.y > sandAt(s.x) + 60; if (free) this.crystal(HERE, s.x + dx * .8, s.y - 40, h * .55, w * .9, lean, c, -1, 1.3, 14); this.crystal(HERE, s.x + dx, s.y - up * 34, h, w, lean, c, up, 1.7, 26, s.hangs); } }); }
  
  rivers() {
    for (const r of RIDES) for (const s of [-1, 1]) {
      const mid = nearWay(r.x, this.x0 + WIDE / 2); if (Math.floor((((mid + s * 300) % WORLD) + WORLD) % WORLD / WIDE) !== this.i) continue;
      const X = mid + s * RIDE / 2, at = (u) => { const x = X + (u - .5) * RIDE; return [x - X, riverAt(clamp(x, mid - RIDE + 1, mid + RIDE - 1))]; };
      for (const [off, half, k, c, wave] of [[0, 92, .20, C.cyan, 0], [0, 46, .22, C.teal, 0], [-26, 9, .42, C.white, 1], [18, 12, .40, C.cyan, 2.4], [44, 7, .34, C.violet, 4]]) for (const e of [-1, 1]) for (const [t0, t1] of [[0, .5], [.5, 1]]) this.strip(HERE, X, 0, 40, (u) => { const [dx, v] = at(u), y = v.y + off + (off ? 13 * Math.sin((X + dx - mid) * .011 + wave) : 0), g = (t) => this.glow(c, k * v.much * (1 - t * t) ** 2); return [dx, y + e * half * t0, dx, y + e * half * t1, g(t0), g(t1)]; }, -1);
    }
  }
  done() { return { cuts: [FAR, MID, NIGH, HERE].map((d) => this.tri[d].length / 9), x: this.x0 + WIDE / 2, forms: new Float32Array([FAR, MID, NIGH, HERE].flatMap((d) => this.tri[d])), near: new Float32Array(this.near), far: new Float32Array(this.far) }; }
}


export function place(i) { const p = new Plot(i); p[PLACES[i].id](); p.gems(); p.rivers(); return p.done(); }
