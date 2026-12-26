


export const STRIDE = 16;      

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const GOLD = hex('#ffd060'), WHITE = hex('#e8fbff');


export const ramp = (...list) => { const c = list.map(hex); return (u) => { const p = clamp(u, 0, 1) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(p)); return lerp3(c[i], c[i + 1], p - i); }; };

export function through(pts) {
  const n = pts.length - 1, get = (i) => pts[clamp(i, 0, n)];
  return (u) => {
    const p = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(p)), t = p - i, a = get(i - 1), b = get(i), c = get(i + 1), d = get(i + 2);
    return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
  };
}

function keys(o) {
  const at = Object.keys(o).map(Number).sort((a, b) => a - b), v = at.map((k) => o[k]);
  const line = (s) => { let i = 0; while (i < at.length - 2 && s > at[i + 1]) i++; return mix(v[i], v[i + 1], clamp((s - at[i]) / (at[i + 1] - at[i]), 0, 1)); };
  return (s) => (line(s - .018) + 2 * line(s) + line(s + .018)) / 4;
}



const BURN = { part: .5, wide: .3, glow: 1.55, size: .8 };
class Lights {
  constructor(seed) { this.p = []; this.skins = []; this.leant = 0; let s = seed * 7919 + 13; this.r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }      
  
  round(rim) { return rim && !this.leant ? (this.r() < .5 ? 0 : Math.PI) + (this.r() - .5) * .9 : this.r() * TAU; }
  light(p, n, { c = WHITE, size = 1, glow = 1, flex = [0, 0, 0], phase = 0 } = {}) { return [...p, ...norm(n), ...c, size * (.62 + .85 * this.r() ** 2), this.r(), phase, glow, ...flex]; }
  add(p, n, look) { this.p.push(this.light(p, n, look)); }
  
  skin(n, give, burn = 1) { for (let made = 0, tries = 0; made < n && tries < n * 30; tries++) { const l = give(false); if (l) { this.p.push(l); made++; } } if (burn) this.skins.push([n * BURN.part * burn, give]); }
  
  tube(n, way, rad, style, not, burn) {
    let big = 0; for (let i = 0; i <= 40; i++) big = Math.max(big, ...rad(i / 40));
    this.skin(n, (rim) => {
      const u = this.r(), [a, b] = rad(u); if (!rim && this.r() > (a + b) / 2 / big + .06) return null;
      const o = way(u), t = norm(way(Math.min(1, u + .01)).map((v, k) => v - way(Math.max(0, u - .01))[k])), side = norm(cross([0, 0, 1], t)), f = this.round(rim), c = Math.cos(f), s = Math.sin(f);
      const fall = (rad(Math.max(0, u - .02))[0] - rad(Math.min(1, u + .02))[0]) * 3;
      const p = [o[0] + side[0] * a * c, o[1] + side[1] * a * c, o[2] + b * s]; if (not && not(p, u, f, rim)) return null;
      return this.light(p, [side[0] * c / a + t[0] * fall / a, side[1] * c / a + t[1] * fall / a, s / b], style(u, f, p));
    }, burn);
  }
  
  fin(n, lead, trail, thick, style, burn = 1.3) {
    const bez = ([a, b, c], t) => lerp3(lerp3(a, b, t), lerp3(b, c, t), t), wide = Math.hypot(...lead[0].map((v, k) => v - trail[0][k]));
    const face = norm(cross(lead[2].map((v, k) => v - lead[0][k]), trail[0].map((v, k) => v - lead[0][k])));
    this.skin(n, (rim) => {
      const u = this.r(), a = bez(lead, u), b = bez(trail, u), chord = Math.hypot(...a.map((v, k) => v - b[k])); if (!rim && this.r() > chord / wide + .12) return null;
      const v = rim || this.r() < .3 ? (this.r() < .5 ? this.r() * .035 : 1 - this.r() * .035) : this.r(), side = this.r() < .5 ? -1 : 1, puff = thick * Math.sin(Math.PI * v) * (1 - u * .8) * side, out = norm(a.map((q, k) => q - b[k])), edge = (v - .5) * -2, e = Math.abs(edge) ** 4 + u ** 8;
      const l = this.light(lerp3(a, b, v).map((q, k) => q + face[k] * puff), face.map((q, k) => q * side * (1 - e) + out[k] * Math.sign(edge) * e), style(u, v)); if (rim) l.edge = true; return l;
    }, burn);
  }
  ball(n, o, r, style, not, burn) {
    this.skin(n, (rim) => {
      const y = this.r() * 2 - 1, f = this.round(rim), w = Math.sqrt(1 - y * y), d = [w * Math.cos(f), y, w * Math.sin(f)], p = d.map((v, k) => o[k] + v * r[k]);
      return not && not(p, d) ? null : this.light(p, d.map((v, k) => v / r[k]), style(d, p));
    }, burn);
  }
  
  dot(n, o, r, look) { for (let i = 0; i < n; i++) { const f = this.r() * TAU, q = r * Math.sqrt(this.r()); this.add([o[0] + Math.cos(f) * q, o[1] + Math.sin(f) * q, o[2]], [.5, .2, o[2] < 0 ? -.8 : .8], look); } }
  
  eye(o, r, look = {}, tall = .62, side = o[2]) {
    const z = side < 0 ? -.9 : .9; for (let i = 0; i < 80; i++) { const u = this.r() * 2 - 1, v = (this.r() * 2 - 1) * (1 - u * u); this.add([o[0] + u * r * 1.15, o[1] + v * r * tall, o[2]], [.4, .2, z], { ...look, c: hex('#ffe6a6'), size: .7, glow: 2.4 }); }
    for (let i = 0; i < 44; i++) { const u = i / 43; this.add([o[0] + (u * 2 - 1) * r * 1.6, o[1] + r * (.75 + .85 * Math.sin(Math.PI * u)), o[2]], [.4, .2, z], { ...look, c: GOLD, size: .6, glow: 2.1 }); }
  }
  line(n, way, r, look) { for (let i = 0; i < n; i++) { const u = this.r(), o = way(u); this.add([o[0] + (this.r() - .5) * r, o[1] + (this.r() - .5) * r, (o[2] || 0)], [.9, .3, .4], typeof look === 'function' ? look(u) : look); } }
  
  lean(a) { this.leant = a; return this; }
  leaned(l) { const c = Math.cos(this.leant), s = Math.sin(this.leant); for (const i of [0, 3, 13]) { const y = l[i + 1], z = l[i + 2]; l[i + 1] = y * c - z * s; l[i + 2] = y * s + z * c; } return l; }
  done() {
    const p = this.p.map((l) => this.leaned(l));
    for (const [n, give] of this.skins) for (let made = 0, tries = 0; made < n && tries < n * 40; tries++) {
      const l = give(true); if (!l) continue; this.leaned(l); if (!l.edge && Math.abs(l[5]) > BURN.wide) continue; l[9] *= BURN.size; l[12] = BURN.glow * Math.min(1.1, .6 + .4 * l[12]); p.push(l); made++;
    }
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return new Float32Array(p.flat());
  }
}

const hole = (x, y, r) => (p) => Math.hypot((p[0] - x) / 1.2, p[1] - y) < r;


function cetacean(L, { n, back, belly, wide, arch = () => 0, skin, beat, eye, dorsal, pec, fluke = 1, mouth, under, grain = 1, glow = () => 1 }) {
  const B = keys(back), U = keys(belly), W = keys(wide), at = (s) => 1 - 2 * s, sway = (s) => beat * (.06 + 1.15 * Math.max(0, s - .18) ** 1.9), beatAt = (s, more = {}) => ({ flex: [0, sway(s), 0], phase: s * 2.3, ...more });
  const mid = (s) => arch(s), hid = eye ? hole(eye[0], eye[1] + eye[2] * .3, eye[2] * 1.75) : () => false;
  let big = 0; for (let i = 0; i <= 50; i++) big = Math.max(big, B(i / 50) + U(i / 50));
  L.skin(n, (rim) => {
    const s = L.r(), up = B(s), down = U(s); if (!rim && L.r() > (up + down) / big + .05) return null;
    const f = L.round(rim), c = Math.cos(f), h = c > 0 ? up : down, w = W(s), p = [at(s), mid(s) + c * h, Math.sin(f) * w]; if (hid(p)) return null;
    const fall = (c > 0 ? B(s - .02) - B(s + .02) : U(s - .02) - U(s + .02)) / .08, low = c < -.15;
    return L.light(p, [-fall * Math.abs(c) * 1.2, c, Math.sin(f) * h / w], beatAt(s, { c: skin(s, c), size: grain, glow: glow(s, c, f) * (low ? .8 : 1) }));
  });
  const F = fluke, tail = (z) => { const y = mid(1), q = z * 1.05; return [[[-.84, y, .02 * z], [-.98, y + .02 + q * .1, .24 * z * F], [-1.24, y + .015 + q * .3 * F, .42 * z * F]], [[-1.0, y, 0], [-1.0, y + .01 + q * .08, .16 * z * F], [-1.24, y + .015 + q * .3 * F, .42 * z * F]]]; };
  for (const z of [-1, 1]) { const [a, b] = tail(z); L.fin(n * .055, a, b, .02, (u) => ({ c: skin(1 + u * .1, .3), flex: [0, sway(1.02) * (1 + u * .25), 0], phase: 2.45 + u * .7, size: .7, glow: .6 })); }
  if (dorsal) { const [x, h, long, sweep] = dorsal, s = (1 - x) / 2, y = mid(s) + B(s) * .93; L.fin(n * .05, [[x + long * .5, y, 0], [x - sweep * .25, y + h * .75, 0], [x - sweep, y + h, 0]], [[x - long * .5, y - .02, 0], [x - long * .42, y + h * .4, 0], [x - sweep, y + h, 0]], .025, (u) => beatAt(s, { c: skin(s, 1), glow: 1.15 })); }
  if (pec) { const [x, y, long, w] = pec, s = (1 - x) / 2; for (const z of [-1, 1]) L.fin(n * .05, [[x + w * .5, y, z * W(s) * .8], [x + .02, y - long * .5, z * (W(s) + long * .32)], [x - long * .62, y - long * .8, z * (W(s) + long * .55)]], [[x - w * .5, y, z * W(s) * .8], [x - w * .55, y - long * .3, z * (W(s) + long * .2)], [x - long * .62, y - long * .8, z * (W(s) + long * .55)]], .022, (u) => ({ c: skin(s + u * .3, -.2), flex: [-.02 * u, .07 * u * z, .05 * u], phase: 1 + z * .4, glow: 1.1 })); }
  if (eye) for (const z of [-1, 1]) { const s = (1 - eye[0]) / 2; L.eye([eye[0], eye[1], z * W(s) * .98], eye[2], beatAt(s)); }
  if (mouth) for (const z of [-1, 1]) L.line(80, (u) => { const [x, y] = through(mouth)(u), s = (1 - x) / 2; return [x, y, z * W(s) * .95]; }, .008, (u) => ({ ...beatAt(.1), c: lerp3(GOLD, WHITE, .35), size: .75, glow: 1.5 }));
  if (under) under(L, { B, U, W, mid, at, beatAt });
}

const SEA = ramp('#63ffd8', '#4fdcff', '#3f9dff', '#5a78ff', '#8f7bff', '#a583ff');
export const ANIMALS = {
  dolphin(L) {
    cetacean(L, {
      n: 9500, grain: .74, beat: .3, arch: (s) => .035 * Math.sin(Math.PI * clamp(s * 1.1, 0, 1)) - .035 * Math.max(0, 1 - s / .13),
      back: { 0: .012, .02: .03, .1: .046, .118: .07, .14: .118, .18: .152, .26: .178, .4: .2, .52: .192, .66: .142, .8: .082, .92: .042, 1: .03 },
      belly: { 0: .012, .02: .03, .1: .05, .16: .1, .25: .155, .38: .19, .5: .18, .65: .125, .8: .07, .92: .036, 1: .026 },
      wide: { 0: .014, .02: .034, .1: .05, .16: .115, .25: .16, .4: .185, .55: .165, .7: .105, .85: .05, .95: .026, 1: .02 },
      skin: (s, c) => lerp3(SEA(s * 1.02 + .08 * Math.sin(s * 19 + c * 3)), WHITE, c < -.25 ? .16 : 0), eye: [.655, .035, .024], dorsal: [-.04, .22, .27, .3], pec: [.42, -.12, .36, .17], fluke: 1.02,
      mouth: [[.985, -.04], [.85, -.045], [.76, -.05], [.7, -.035], [.675, -.012]],
      under: (L, { at, beatAt, B, W, mid }) => { for (let i = 0; i < 260; i++) { const s = .3 + .36 * L.r() ** 1.2, g = .3 + .5 * Math.sin(s * 21) * .3; for (const z of [1, -1]) L.add([at(s), mid(s) + B(s) * (g + (L.r() - .5) * .12), z * W(s) * .9], [.6, .6, .5 * z], beatAt(s, { c: L.r() < .7 ? GOLD : WHITE, size: .9, glow: .75 })); } },
    });
  },
  seahorse(L) {
    const S = ramp('#ffd060', '#ffb27a', '#ff8fc0', '#c79aff', '#7fd4ff'), way = through([[.1, .74, 0], [-.1, .62, 0], [-.14, .4, 0], [-.02, .16, 0], [.07, -.1, 0], [.02, -.38, 0], [-.12, -.62, 0], [-.1, -.86, 0], [.08, -.94, 0], [.17, -.8, 0], [.07, -.71, 0]]);
    const R = keys({ 0: .1, .1: .1, .2: .12, .32: .19, .42: .21, .52: .15, .62: .09, .75: .058, .9: .036, 1: .02 }), fl = (u) => ({ flex: [.05 * u, 0, .03], phase: u * 3 });
    L.tube(2300, way, (u) => [R(u), R(u) * .72], (u) => ({ c: S(u), glow: .75 + .6 * Math.max(0, Math.cos(u * 95)), ...fl(u) }));
    L.ball(620, [.17, .75, 0], [.17, .125, .11], () => ({ c: S(0) }), hole(.2, .785, .062));
    L.tube(330, through([[.28, .73, 0], [.44, .67, 0], [.62, .6, 0]]), (u) => [.05 - .02 * u + .03 * u ** 6, .045 - .015 * u + .025 * u ** 6], () => ({ c: S(.08) }));
    for (let i = 0; i < 5; i++) L.tube(46, through([[.02 + i * .05, .84, 0], [-.06 + i * .075, 1.0 + .03 * (i % 2), 0]]), (u) => [.022 * (1 - u) + .006, .02 * (1 - u) + .006], () => ({ c: GOLD, glow: 1.3 }));
    L.fin(420, [[-.16, .34, 0], [-.4, .42, 0], [-.46, .26, 0]], [[-.06, .02, 0], [-.3, .0, 0], [-.46, .26, 0]], .01, (u, v) => ({ c: S(.75), glow: .7 + .8 * Math.max(0, Math.cos(v * 40)), flex: [0, .04 * u, .16 * u], phase: v * 5 }));
    for (const z of [.1, -.1]) { L.eye([.2, .77, z], .03); } L.line(70, (u) => through([[.02, .1], [.1, -.05], [.09, -.25]])(u).concat(.17), .03, { c: GOLD, glow: 1 });
  },
  turtle(L) {
    const S = ramp('#ffe07a', '#8dff9a', '#3fe6a6', '#35c9d8'), pat = (p) => { const a = p[0] * 5.2, b = p[2] * 5.2; return Math.max(Math.cos(a * 2.2), Math.cos(a * 1.1 + b * 1.9), Math.cos(a * 1.1 - b * 1.9)); };
    L.ball(2600, [0, .05, 0], [.66, .27, .54], (d, p) => { const g = pat(p); return { c: g > .86 ? GOLD : S(.45 + d[0] * -.35), glow: g > .86 ? 1.5 : .62, size: g > .86 ? 1.05 : .9 }; }, (p) => p[1] < -.06);
    L.ball(500, [0, -.03, 0], [.6, .1, .48], () => ({ c: S(.2), glow: .5 }), (p) => p[1] > -.02);
    L.tube(260, through([[.52, 0, 0], [.72, .06, 0]]), () => [.1, .1], () => ({ c: S(.5) })); L.ball(520, [.86, .11, 0], [.19, .145, .13], () => ({ c: S(.42) }), hole(.9, .15, .062));
    for (const z of [.115, -.115]) L.eye([.9, .14, z], .032);
    for (const z of [-1, 1]) {
      L.fin(560, [[.5, -.02, .34 * z], [.62, -.06, .85 * z], [.02, -.14, 1.2 * z]], [[.22, -.02, .42 * z], [.22, -.06, .72 * z], [.02, -.14, 1.2 * z]], .035, (u, v) => ({ c: S(.55 + u * .4), flex: [.05 * u, .34 * u ** 1.3, 0], phase: u * .8, glow: Math.cos(u * 26) * Math.cos(v * 16) > .3 ? 1.35 : .85 }));
      L.fin(240, [[-.42, -.02, .28 * z], [-.62, -.05, .55 * z], [-.88, -.08, .62 * z]], [[-.56, -.02, .16 * z], [-.72, -.05, .32 * z], [-.88, -.08, .62 * z]], .03, (u) => ({ c: S(.8), flex: [0, .12 * u, 0], phase: 2 }));
    }
    L.fin(60, [[-.62, 0, .05], [-.75, 0, .02], [-.86, 0, 0]], [[-.62, 0, -.05], [-.75, 0, -.02], [-.86, 0, 0]], .02, () => ({ c: S(.8) })); L.lean(.34);
  },
  jellyfish(L) {
    const S = ramp('#ffe6fb', '#ff9fe6', '#b58bff', '#6d8bff'), pulse = (x, z, k) => ({ flex: [-x * .17 * k, .05 * k, -z * .17 * k], phase: 0 });
    L.skin(2300, () => { const q = Math.acos(1 - L.r() * 1.18), f = L.r() * TAU, w = .66 * Math.sin(q), p = [w * Math.cos(f), .22 + .58 * Math.cos(q), w * Math.sin(f)], rib = Math.cos(f * 12) > .8; return L.light(p, [p[0] / .43, (p[1] - .22) / .34, p[2] / .43], { c: S(q / 1.8 * .75), glow: rib ? 1.25 : .72, ...pulse(p[0], p[2], clamp(q / 1.7, 0, 1) ** 2) }); });
    for (let i = 0; i < 420; i++) { const f = L.r() * TAU, x = .65 * Math.cos(f), z = .65 * Math.sin(f); L.add([x, .13 + .035 * Math.cos(f * 16), z], [x, 0, z * .5], { c: GOLD, glow: 1.3, ...pulse(x, z, 1) }); }
    for (let k = 0; k < 4; k++) { const f = k / 4 * TAU + .5; L.ball(110, [.22 * Math.cos(f), .42, .22 * Math.sin(f)], [.11, .05, .08], () => ({ c: S(.1), glow: .7 }), null, .7); }
    for (let k = 0; k < 4; k++) { const f = k / 4 * TAU + .3, x = .15 * Math.cos(f), z = .13 * Math.sin(f); L.tube(330, (u) => [x * (1 + u) + .07 * Math.sin(u * 9 + k), .2 - u * .95, z], (u) => [.075 * (1 - u) + .02, .05 * (1 - u) + .015], (u) => ({ c: S(.15 + u * .6), flex: [.16 * u, 0, .08 * u], phase: u * 3.4, glow: .95 })); }
    for (let k = 0; k < 14; k++) { const f = k / 14 * TAU, x = .62 * Math.cos(f), z = .62 * Math.sin(f), long = 1.05 + .35 * L.r(); L.line(90, (u) => [x * (1 - .25 * u) + .04 * Math.sin(u * 11 + k * 2), .14 - long * u, z], .012, (u) => ({ c: S(.4 + .6 * u), size: .8, flex: [.24 * u, .03, .1 * u], phase: u * 4 + .4, glow: 1.05 * (1 - u * .6) })); }
  },
  crab(L) {
    const S = ramp('#ffd88a', '#ff9a55', '#ff5f55', '#e0508c'), scut = (x, u) => ({ flex: [.02, .06 * u, 0], phase: x * 5 });
    L.ball(2000, [0, 0, 0], [.56, .34, .36], (d, p) => ({ c: S(.42 - d[1] * .32), glow: Math.cos(p[0] * 17) * Math.cos(p[1] * 19) > .75 ? 1.5 : .8 }));
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) L.tube(210, through([[.4 * s, -.1 - k * .03, .12 - k * .1], [(.82 - k * .08) * s, .12 - k * .1, .12 - k * .1], [(1.02 - k * .13) * s, -.24 - k * .07, .1 - k * .1], [(1.0 - k * .17) * s, -.56, .1 - k * .1]]), (u) => [.052 * (1 - u * .8), .045 * (1 - u * .8)], (u) => ({ c: S(.55 + u * .4), ...scut(k * .3 * s + (s > 0 ? .6 : 0), u) }));
      L.tube(300, through([[.42 * s, .12, .16], [.78 * s, .2, .2], [.86 * s, .46, .2]]), (u) => [.07, .065], () => ({ c: S(.5), flex: [0, .04, 0], phase: s }));
      L.ball(520, [.84 * s, .64, .2], [.17, .19, .12], () => ({ c: S(.3), flex: [0, .05, 0], phase: s }), (p) => p[1] > .68 && Math.abs(p[0] - .84 * s) < .055 + (p[1] - .68) * .35);
      for (const [a, b] of [[.12, .02], [-.12, .03]]) L.tube(170, through([[(.84 + a) * s, .72, .2], [(.84 + a * 1.35) * s, .9, .2], [(.84 + b) * s, 1.04, .2]]), (u) => [.07 * (1 - u) + .012, .06 * (1 - u) + .012], () => ({ c: S(.15), flex: [a * -.25, .05, 0], phase: s, glow: 1.15 }));
      L.tube(80, through([[.16 * s, .28, .2], [.19 * s, .5, .22]]), () => [.026, .026], () => ({ c: S(.4) })); L.ball(150, [.19 * s, .57, .22], [.085, .085, .085], () => ({ c: S(.2), glow: .5 }), hole(.19 * s, .57, .05)); L.eye([.19 * s, .555, .31], .034, {}, .9);
    }
    L.line(60, (u) => [-.13 + .26 * u, -.06 - .06 * Math.sin(u * Math.PI), .36], .012, { c: GOLD, glow: 1.4 });
  },
  starfish(L) {
    const S = ramp('#fff0a0', '#ffc04a', '#ff8a3c', '#ff5f7a');
    for (let k = 0; k < 5; k++) {
      const f = Math.PI / 2 + k / 5 * TAU, c = Math.cos(f), s = Math.sin(f), tip = (u) => ({ flex: [-s * .12 * u * u, c * .12 * u * u, .1 * u], phase: k * .7 + u });
      L.tube(760, (u) => [c * u * .98, s * u * .98, 0], (u) => [.25 * (1 - u) ** .8 + .065 * (1 - u ** 6) + .004, .15 * (1 - u) ** .7 + .04 * (1 - u ** 6) + .004], (u) => ({ c: S(u), ...tip(u), glow: .85 }), (p, u, f, rim) => rim && u < .24);
      for (let i = 0; i < 9; i++) { const u = .1 + i * .1; L.dot(14, [c * u * .98, s * u * .98, .16], .02, { c: WHITE, glow: .95, size: .8, ...tip(u) }); }
    }
  },
  ray(L) {
    const S = ramp('#7af6ff', '#4fb4ff', '#5d7dff', '#a07bff'), flap = (z) => ({ flex: [0, .42 * Math.abs(z) ** 1.5, 0], phase: Math.abs(z) * 1.5 });
    for (const s of [-1, 1]) {
      L.fin(1500, [[.6, 0, .06 * s], [.42, 0, .8 * s], [-.22, 0, 1.22 * s]], [[-.62, 0, .03 * s], [-.22, 0, .45 * s], [-.22, 0, 1.22 * s]], .13, (u, v) => ({ c: S(u * .7 + v * .3), ...flap(u * 1.2), glow: .85 }));
      L.tube(120, through([[.52, 0, .2 * s], [.7, -.01, .24 * s], [.86, -.03, .15 * s]]), (u) => [.05 * (1 - u * .6), .045 * (1 - u * .6)], () => ({ c: S(.1), glow: 1.1 })); for (const side of [-1, 1]) L.eye([.46, .1, .24 * s], .032, flap(.24), .62, side);      
      for (let i = 0; i < 170; i++) { const u = L.r(), z = .16 + .5 * u; L.add([.12 - .2 * u + .05 * Math.sin(u * 9) + (L.r() - .5) * .06, .1, z * s], [.8, .5, .2], { c: GOLD, glow: .9, ...flap(z) }); }
    }
    L.ball(900, [0, 0, 0], [.62, .15, .24], (d) => ({ c: S(.35 - d[0] * .3), glow: .8 })); L.line(260, (u) => [-.6 - u * 1.05, .03 * Math.sin(u * 4), 0], .02, (u) => ({ c: S(.6 + .4 * u), flex: [0, .12 * u, .1 * u], phase: 1 + u * 3, size: .9 })); L.lean(.62);
  },
  fish(L) {
    const S = ramp('#fff3a0', '#ffd83e', '#ffb03a'), blue = hex('#59c8ff'), sway = (s) => ({ flex: [.03 * s, 0, .22 * Math.max(0, s - .25)], phase: s * 2.4 }), H = keys({ 0: .03, .05: .12, .2: .34, .42: .47, .62: .38, .8: .19, .92: .1, 1: .09 });
    const band = (s) => Math.abs(s - .27) < .045 || Math.abs(s - .56) < .05;
    L.tube(2700, (u) => [.85 - 1.45 * u, 0, 0], (u) => [H(u), H(u) * .36 + .01], (u) => ({ c: band(u) ? blue : S(u), glow: band(u) ? 1.35 : .85, ...sway(u) }), hole(.58, .08, .085));
    L.fin(620, [[-.54, .05, 0], [-.8, .3, 0], [-1.05, .46, 0]], [[-.54, -.02, 0], [-.8, .03, 0], [-1.05, .46, 0]], .01, (u, v) => ({ c: S(.6), glow: .8 + .7 * Math.max(0, Math.cos(v * 28)), ...sway(1.05 + u * .3) }));
    L.fin(620, [[-.54, -.05, 0], [-.8, -.3, 0], [-1.05, -.46, 0]], [[-.54, .02, 0], [-.8, -.03, 0], [-1.05, -.46, 0]], .01, (u, v) => ({ c: S(.6), glow: .8 + .7 * Math.max(0, Math.cos(v * 28)), ...sway(1.05 + u * .3) }));
    L.fin(420, [[.38, .4, 0], [.1, .78, 0], [-.42, .72, 0]], [[-.32, .28, 0], [-.3, .5, 0], [-.42, .72, 0]], .01, (u, v) => ({ c: blue, glow: .8 + .7 * Math.max(0, Math.cos(v * 34)), ...sway(.5) }));
    L.fin(320, [[.12, -.44, 0], [-.05, -.7, 0], [-.42, -.68, 0]], [[-.32, -.28, 0], [-.3, -.46, 0], [-.42, -.68, 0]], .01, (u, v) => ({ c: blue, glow: .8 + .7 * Math.max(0, Math.cos(v * 34)), ...sway(.5) }));
    L.fin(150, [[.22, -.06, .17], [.08, .08, .3], [-.14, .02, .34]], [[.2, -.16, .17], [.06, -.16, .28], [-.14, .02, .34]], .01, (u) => ({ c: WHITE, glow: 1, flex: [.05 * u, .1 * u, 0], phase: 0 }));
    for (const z of [.11, -.11]) L.eye([.58, .065, z], .045, {}, .8); L.line(40, (u) => [.83 - .1 * u, -.05 - .03 * Math.sin(u * 3), .06], .01, { c: WHITE, glow: 1.3 });
  },
  octopus(L) {
    const S = ramp('#ffb3f2', '#d78bff', '#9a7bff', '#5f8cff');
    L.ball(2000, [0, .52, 0], [.4, .5, .36], (d, p) => ({ c: S(.35 - d[1] * .3), glow: Math.cos(p[0] * 21 + 1) * Math.cos(p[1] * 18) > .78 ? 1.6 : .8, flex: [0, .03 * (1 + d[1]), 0] }), (p) => [-.16, .16].some((x) => p[2] > 0 && hole(x, .3, .085)(p)));
    for (const x of [-.16, .16]) { L.eye([x, .28, .34], .048, {}, .85); }
    for (let k = 0; k < 8; k++) {
      const q = (k - 3.5) / 3.5, s = Math.sign(q), a = Math.abs(q), z = (k % 2 ? -.16 : .16), way = through([[.24 * q, .12, z], [.56 * q, -.1 + .08 * a, z], [.92 * q, -.4 + .22 * a, z * .8], [1.18 * q, -.76 + .44 * a, z * .6], [1.3 * q + .05 * s, -1.0 + .6 * a, z * .5], [1.4 * q + .13 * s, -.94 + .66 * a, z * .5], [1.36 * q + .1 * s, -.84 + .66 * a, z * .5]]);
      const sway = (u) => ({ flex: [.13 * u, .07 * u, 0], phase: u * 3 + k * .75 }); L.tube(460, way, (u) => [.085 * (1 - u) ** .8 + .02, .08 * (1 - u) ** .8 + .02], (u) => ({ c: S(.3 + u * .7), ...sway(u), glow: .95 }));
      for (let i = 0; i < 9; i++) { const u = .16 + i * .085, p = way(u); L.dot(9, [p[0], p[1], p[2] + .09], .014, { c: GOLD, glow: 1.2, size: .9, ...sway(u) }); }
    }
  },
  narwhal(L) {
    const S = ramp('#d8fff2', '#7dffd0', '#4fdcd8', '#4f9dff', '#7d86ff');
    cetacean(L, {
      n: 5200, grain: .85, beat: .24, arch: (s) => .03 * Math.sin(Math.PI * s),
      back: { 0: .02, .02: .09, .06: .15, .12: .19, .25: .225, .4: .235, .55: .21, .7: .15, .82: .09, .93: .045, 1: .03 }, belly: { 0: .02, .02: .08, .06: .13, .14: .18, .3: .225, .45: .22, .6: .175, .75: .11, .88: .055, 1: .028 },
      wide: { 0: .02, .02: .085, .06: .14, .15: .19, .4: .22, .6: .18, .75: .11, .9: .045, 1: .02 }, skin: (s, c) => lerp3(S(s), WHITE, c < -.2 ? .4 : 0), eye: [.76, .02, .026], pec: [.56, -.14, .27, .17], fluke: .95,
      glow: (s, c, f) => (c > -.1 && Math.sin(s * 71 + f * 3) * Math.sin(f * 7 + s * 23) > .55 ? 1.6 : .8), mouth: [[.99, -.04], [.93, -.06], [.87, -.045]],
      under: (L) => { L.tube(620, (u) => [.98 + .86 * u, .02 + .07 * u, .02], (u) => [.03 * (1 - u) + .006, .03 * (1 - u) + .006], (u, f) => ({ c: GOLD, glow: Math.cos(u * 60 + f) > .2 ? 1.6 : .6, flex: [0, .012, 0], phase: 0 })); },
    });
  },
  


  whale(L) {
    const S = ramp('#58ffcf', '#4fe6ff', '#4fdcff', '#46b4ff', '#7f9bff', '#a583ff', '#5fd0ff'), at = (x, z, y = 0) => [(8.6 - x) / 17.4, (z - 10.6) / 17.4, y / 17.4];
    const part = (x) => clamp((1 - x) / 2.1, 0, 1.1), sway = (x) => .2 * (.05 + 1.15 * Math.max(0, part(x) - .25) ** 1.9), on = (p, more = {}) => ({ flex: [0, sway(p[0]), 0], phase: part(p[0]) * 2.3, ...more });
    const patch = (p, f) => S(clamp(part(p[0]) * .72 + .3 * Math.max(0, Math.cos(f)) * clamp(part(p[0]) * 2.2 - .5, 0, 1) + .16 * Math.sin(p[0] * 7 + f * 2) + .1 * Math.sin(p[0] * 17 - f * 3), 0, 1)), k = 1 / 17.4;
    const body = through([at(-8.7, 10.3), at(-6.6, 10.5), at(-4.0, 10.8), at(1.6, 11.3), at(8.6, 12.0), at(15.5, 13.6), at(21, 16.0)]), R = through([[.9], [2.75], [3.55], [3.95], [2.95], [1.35], [.5]]);
    const full = (p, more) => on(p, { size: .55 + .55 * L.r() ** 3, glow: 1.1 + .88 * L.r(), ...more });      
    L.tube(21000, body, (u) => [R(u)[0] * k, R(u)[0] * k * .8], (u, f, p) => full(p, { c: patch(p, f) }), hole(.665, .02, .036), .85);
    const jaw = through([at(-9.6, 7.4), at(-6.4, 6.3), at(-2.4, 6.4), at(2.2, 7.7)]), J = through([[.3], [1.25], [1.75], [1.3]]);
    L.tube(4200, jaw, (u) => [J(u)[0] * k * .8, J(u)[0] * k * 1.3], (u, f, p) => full(p, { c: S(.15 + .3 * u) }));
    for (const z of [-1, 1]) {
      for (let i = 0; i < 9; i++) L.line(150, (u) => { const q = through([at(-8.4 + .1 * i, 7.0 - .16 * i), at(-4, 5.9 + .1 * i), at(2, 6.6 + .34 * i), at(8.4 - .3 * i, 8.7 + .32 * i)])(u); return [q[0], q[1], z * (.07 + .11 * Math.sin(Math.PI * Math.min(1, u + .1)))]; }, .004, (u) => ({ c: S(i % 3 * .2), size: .6, glow: .85, flex: [0, sway(.5 - u), 0], phase: .6 }));      
      for (let i = 0; i < 30; i++) { const x = -7.4 + 6.4 * i / 29; L.line(11, (u) => at(x + .2 * u, 8.7 - 1.3 * u, z * 1.9), .003, { c: S(.3), size: .55, glow: .75 }); }      
      const eye = at(-3, 10.8, z * 3.0); L.eye(eye, .025, on(eye)); L.eye(eye, .02, on(eye));
      const long = (u) => on([.2, 0], { flex: [-.03 * u, .13 * u * z, .05 * u], phase: 1 + z * .3, c: S(.12 + .4 * u), size: .7 + .5 * L.r() ** 2, glow: 1.95 });
      L.fin(2400, [at(.2, 8.7, 2.6 * z), at(2.0, 5.9, 3.9 * z), at(6.0, 4.0, 4.7 * z)], [at(3.7, 8.5, 2.6 * z), at(5.2, 6.7, 3.7 * z), at(6.2, 4.15, 4.7 * z)], .035, long);      
      L.fin(2200, [at(19.6, 15.8, .2 * z), at(21.6, 17.6, 3.6 * z), at(26.95, 19.5, 7.4 * z)], [at(22.8, 16.0, 0), at(24.6, 16.2, 2.4 * z), at(27, 19.4, 7.4 * z)], .03, (u) => ({ c: S(.8 + .2 * u), size: .7 + .4 * L.r() ** 2, glow: 1.9, ...((x) => ({ flex: [0, sway(x), 0], phase: part(x) * 2.3 }))(-.70 - .34 * u) }));      
    }
    for (let i = 0; i < 46; i++) {      
      const f = L.r() * TAU, h = 3 + 4 * L.r(), way = through([at(.4, 14.9), at(.4 + .1 * h * Math.cos(f), 14.9 + .85 * h), at(.8 + .5 * h * Math.cos(f), 14.9 + 1.02 * h, .3 * h * Math.sin(f)), at(1.2 + .95 * h * Math.cos(f), 14.7 + .6 * h, .4 * h * Math.sin(f))]);
      L.line(24, way, .012, (u) => ({ c: S(L.r() < .3 ? .9 : .3), size: .62, glow: .95 - .5 * u, flex: [.02 * u, .035 * u, 0], phase: u * 4 + i }));
    }
    for (let i = 0; i < 90; i++) { const x = -6 + 21 * L.r(), top = 6.6 + Math.max(0, x) * .3, h = 1 + 4 * L.r(), z = (L.r() - .5) * 4; L.line(12, (u) => at(x + .3 * u, top - h * u, z), .01, (u) => ({ c: S(L.r()), size: .5, glow: .5 * (1 - u), flex: [.02 * u, .02, 0], phase: u * 3 + i })); }      
  },
  
  shoal(L) { for (let i = 0; i < 420; i++) { const f = L.r() * TAU, q = Math.sqrt(L.r()), z = L.r() * 2 - 1, x = q * Math.cos(f) * 1.1, y = q * Math.sin(f) * .34; for (let k = 0; k < 3; k++) L.add([x - k * .018, y, z * .4], [.8, .5, .3], { c: SEA(.15 + L.r() * .5), size: 1 - k * .28, glow: 1 - k * .2, flex: [.05, .11, .1], phase: x * 3 + y * 2 }); } },
};

let made = {};
export function animal(id) { if (!made[id]) { const L = new Lights(Object.keys(ANIMALS).indexOf(id) + 1); ANIMALS[id](L); made[id] = L.done(); } return made[id]; }
