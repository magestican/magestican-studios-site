


import { ROWS, FRAMES, CELL, GLOWS, GLOW_CELL, WINGS, WING_CELL } from './fx-bits.js';

const TAU = Math.PI * 2, clip = v => Math.max(0, Math.min(1, v)), ease = t => 1 - (1 - t) ** 3, soft = t => t * t * (3 - 2 * t), hump = t => Math.sin(Math.PI * t), mix = (a, b, t) => a + (b - a) * t;
const part = (t, a, b) => clip((t - a) / (b - a)), fade = (t, from) => t > from ? clip((1 - t) / (1 - from)) : 1;
const seeded = n => { let r = n * 9301 + 49297; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
let cv, g, live = [], calmed = false, words = () => [], bits = null, night = null, swallowed = null, u = 1; 
export const calm = v => { calmed = v; };

export function mount(canvas, spots) { cv = canvas; g = cv.getContext('2d'); if (spots) words = spots; if (globalThis.Image) { bits = new Image(); bits.src = 'assets/fx/bits.webp'; } }
export function size(w, h, dpr) { cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }


const here = () => !bits || (bits.complete && bits.naturalWidth > 0); 

const more = n => Math.round(n * u ** .8);


function bit(kind, i, x, y, s, { turn = 0, rot = 0, a = 1, h = 0, long = 1, face = false } = {}) {
  if (a <= .01 || s < 1 || !here()) return;
  const row = ROWS.indexOf(kind), col = (i % 2) * FRAMES + (((Math.floor(turn * FRAMES) + (face ? 0 : i * 3)) % FRAMES) + FRAMES) % FRAMES; s *= 1.25 * u * (1 + h / 160);
  dark(x + h * .3 + s * .06, y + h * .42 + s * .12, s * .92, a * .5 / (1 + h / 26));
  g.save(); g.globalAlpha = a; g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(bits, col * CELL, row * CELL, CELL, CELL, -s / 2, -s * long / 2, s, s * long); g.restore();
}
function light(name, x, y, s, a, long = 1) {
  if (a <= .01 || s < 1 || !here()) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(bits, GLOWS.indexOf(name) * GLOW_CELL, ROWS.length * CELL, GLOW_CELL, GLOW_CELL, x - s / 2, y - s * long / 2, s, s * long); g.restore();
}
function dark(x, y, s, a) { g.save(); g.globalAlpha = a; g.drawImage(bits, GLOWS.length * GLOW_CELL, ROWS.length * CELL, GLOW_CELL, GLOW_CELL, x - s / 2, y - s / 2, s, s); g.restore(); }

function moth(gold, x, y, s, beat, a) {
  if (a <= .01 || s < 2 || !here()) return; const { x: at, hinge, wide } = WINGS[+gold], k = s / 2 / wide, D = WING_CELL * k;
  dark(x + s * .06, y + s * .14, s * .95, a * .4);
  for (const m of [1, -1]) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(m * beat, 1); g.drawImage(bits, at, ROWS.length * CELL, WING_CELL, WING_CELL, -hinge * k, -D / 2, D, D); g.restore(); }
  const b = s * .3 / u; bit('fur', 0, x, y + s * .07, b * .8, { a, face: true, long: 1.7 }); bit('fur', 1, x, y - s * .1, b * .85, { a, face: true });
}

function plate({ x, y, w, h }) { const c = w * .1, X = x - w / 2, Y = y - h / 2; g.moveTo(X + c, Y); for (const [i, j] of [[w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]]) g.lineTo(X + i, Y + j); g.closePath(); }

function toss(kind, i, x, y, ang, far, high, s, t) {
  if (t <= 0 || t >= 1) return; const fly = clip(t / .62), up = fly < .74 ? 4 * (fly / .74) * (1 - fly / .74) : .8 * ((fly - .74) / .26) * (1 - (fly - .74) / .26), d = far * u * (1 - (1 - fly) ** 2);
  bit(kind, i, x + Math.cos(ang) * d, y + Math.sin(ang) * d, s, { turn: fly * 1.3, h: Math.max(0, up) * high * u, a: fade(t, .8) });
}

function drift(kind, i, x, y, down, s, t, wide = 13) {
  if (t <= 0 || t >= 1) return; const p = i * 1.7 + t * 6;
  bit(kind, i, x + Math.sin(p) * wide * u * t, y + (down * t ** 1.4 + Math.cos(p * 2) * 3) * u, s, { turn: t * 1.2 + i * .13, h: (1 - t) * 18 * u, a: Math.min(1, t * 8) * fade(t, .78) });
}

function edge(b, p) {
  let q = ((p % 1) + 1) % 1 * 2 * (b.w + b.h); const L = b.x - b.w / 2, T = b.y - b.h / 2;
  if (q < b.w / 2) return [b.x - q, T + b.h, 0, 1]; q -= b.w / 2; if (q < b.h) return [L, T + b.h - q, -1, 0]; q -= b.h;
  if (q < b.w) return [L + q, T, 0, -1]; q -= b.w; if (q < b.h) return [L + b.w, T + q, 1, 0]; return [L + b.w - (q - b.h), T + b.h, 0, 1];
}

function spark(P, w, color, t, seed, wild = 7) {
  if (P.length < 2) return; const r = seeded(seed + Math.floor(t * 11)), Q = P.map(([x, y], i) => i && i < P.length - 1 ? [x + (r() - .5) * wild * 2 * u, y + (r() - .5) * wild * 2 * u] : [x, y]);
  g.save(); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter'; const a = g.globalAlpha;
  for (const [k, c, o] of [[5, color, .16], [2.4, color, .55], [.8, '#fff', 1]]) { g.globalAlpha = a * o; g.strokeStyle = c; g.lineWidth = w * k * u ** .6; g.beginPath(); Q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  g.restore();
}
const line = (x1, y1, x2, y2, n) => Array.from({ length: n + 1 }, (_, i) => [mix(x1, x2, i / n), mix(y1, y2, i / n)]);

function ripple(x, y, r, w, a) {
  if (r <= 1 || a <= .01) return; const d = r * .7;
  for (const [k, c1, c2, o] of [[1.9, '#dffffa', '#04343a', .3], [1, '#f2fffc', '#0c6f73', .95]]) {
    const q = g.createLinearGradient(x - d, y - d, x + d, y + d); q.addColorStop(0, c1); q.addColorStop(.5, '#5fd6cb'); q.addColorStop(1, c2);
    g.globalAlpha = a * o; g.strokeStyle = q; g.lineWidth = w * k; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  }
  g.globalAlpha = 1;
}

function whorl(x, y, s, open, a, n = 5) { for (let i = 0; i < n; i++) { const q = i * TAU / n - 1.57, r = s * (.12 + .24 * open) * u; bit('petal', i, x + Math.cos(q) * r, y + Math.sin(q) * r, s * (.62 + .22 * open), { rot: q + 1.57, a, face: true }); } }


const DRAW = {
  
  wolf(t, b, { to, gold }) {
    const up = soft(part(t, 0, .5)), from = Math.max(0, up - .5), P = s => { const L = []; for (let q = from; q <= up + .001; q += .055) L.push(edge(b, s * q * .5)); return L; };
    if (t < .62) { g.globalAlpha = fade(t / .62, .8); for (const s of [1, -1]) { const L = P(s), h = L.at(-1); spark(L, 1.5, '#5aa8ff', t, 3 + s, 4); light('storm', h[0], h[1], 34 * u, .9 * fade(t / .62, .8)); } g.globalAlpha = 1; }
    const n = gold ? 9 : 6; for (let i = 0; i < n; i++) { const p = .12 + .76 * i / (n - 1), [x, y, ox, oy] = edge(b, p), at = Math.min(p, 1 - p); toss(i % 3 === 1 ? 'fur' : 'iron', i, x, y, Math.atan2(oy, ox) + (i % 2 ? .5 : -.4), 15 + i % 3 * 7, 22, i % 3 === 1 ? 17 : 13 + i % 2 * 4, part(t, at, at + .62)); }
    const jump = part(t, .46, .8); if (jump <= 0 || jump >= 1) return;
    const top = [b.x, b.y - b.h / 2], goal = to.length ? to.map(a => [a.x, a.y]) : (gold ? [-1.1, 0, 1.1] : [-.6, .6]).map(d => [b.x + d * b.w, b.y - b.h * (d ? .92 : 1.12)]);
    goal.forEach(([x, y], i) => { const go = clip(jump * 2.6); g.globalAlpha = fade(jump, .55); spark(line(...top, mix(top[0], x, go), mix(top[1], y, go), 7), gold ? 1.7 : 1.1, '#5aa8ff', t, 20 + i, 7); g.globalAlpha = 1; if (go === 1) { light('storm', x, y, 58 * u, fade(jump, .4)); if (to.length) for (let k = 0; k < 4; k++) toss('iron', k + i, x, y, k * 1.7 + i, 22, 20, 12, part(t, .6, 1)); } });
  },
  
  stag(t, b, { to, gold, n }) {
    const many = more(30), r = seeded(12), out = fade(t, .86), leaves = Math.max(1, Math.min(6, n || 1));
    for (let i = 0; i < many; i++) { const s = 9 + 13 * r() ** 1.6, off = (r() - .35) * 6, p = .5 + (i % 2 ? 1 : -1) * (.5 - (i + .5 + (r() - .5) * 1.3) / many * .43), grow = ease(part(t, i / many * .42, i / many * .42 + .22)), [x, y, ox, oy] = edge(b, p); bit('moss', i, x + ox * off * u, y + oy * off * u, s * grow, { a: out, rot: r() * 6 }); }
    for (let i = 0; i < leaves; i++) { const p = .5 + (i - (leaves - 1) / 2) * .075, [x, y] = edge(b, p), on = ease(part(t, .44 + i * .04, .64 + i * .04)); if (on > 0) { if (gold) light('amber', x, y - 6 * u, 44 * u, on * .6 * fade(t, .7)); bit('oakleaf', i, x, y - 9 * on * u, 23 * on, { rot: (i - (leaves - 1) / 2) * .5, a: out, h: 5, face: true }); } }
    if (to[0]) { const a = to[0], [x, y] = edge(b, a.x > b.x ? .75 : .25), [X, Y] = edge(a, a.x > b.x ? .25 : .75); for (let i = 0; i < 9; i++) { const q = i / 8; bit('moss', i, mix(x, X, q), mix(y, Y, q) + Math.sin(q * 6) * 4, 12 * ease(part(t, .4 + q * .25, .6 + q * .25)), { a: out }); } const [lx, ly] = edge(a, .5), on = ease(part(t, .7, .84)); bit('oakleaf', 0, lx, ly - 9 * on, 23 * on, { a: out, h: 5, face: true }); }
  },
  
  jelly(t, b, { to, gold }) {
    const goal = to.length ? to : [-1, 1].map(s => ({ x: b.x + s * b.w * .42, y: b.y + b.h * .66 })), r = seeded(7), awake = gold ? part(t, .66, .84) * fade(t, .9) : 0;
    for (const a of goal) light('sea', a.x, a.y, 84 * u, awake * .7);
    for (let i = 0; i < 20; i++) {
      const a = goal[i % 2 % goal.length], k = i >> 1, px = (r() - .5) * b.w * .9, py = (r() - .5) * b.h * .9, s0 = .16 * (1 - (py / b.h + .5)), p = part(t, s0, s0 + .56), q = soft(p), turn = k * TAU / 5 - 1.57, ring = k < 5 ? 1 : .55, close = part(t, .72, .95), R = 13 * ring * (1 - close * .6) * u;
      const x = mix(b.x + px, a.x + Math.cos(turn) * R, q) + Math.sin(p * 7 + i) * 15 * u * hump(p), y = mix(b.y + py, a.y + Math.sin(turn) * R, q) - hump(p) * 12 * u;
      bit('petal', i, x, y, mix(20, 17, q), { turn: (1 - p) * (1.2 + i % 5 * .17), face: true, rot: q * (turn + 1.57), h: hump(p) * 22, a: Math.min(1, t * 9) * fade(t, .92) });
    }
    if (gold) for (const a of goal) bit('pearl', 1, a.x, a.y, 14 * awake, { a: awake });
  },
  
  knight(t, b, { to, gold, n }) {
    const a = to[0] || { x: b.x, y: b.y - b.h * .95, w: b.w, h: b.h }, many = Math.max(1, n || 2), X = a.x + a.w * .42, Y = a.y + a.h * .4, vx = b.x - b.w * .04, vy = b.y - b.h * .285, end = gold ? .7 : .85;
    const run = (x0, y0, x1, y1, p, s, i, bow) => { if (p <= 0 || p >= 1) return; const at = q => [mix(x0, x1, q) + hump(q) * bow * u, mix(y0, y1, q) - hump(q) * 10 * u], q = p * p * (1.6 - .6 * p), [x, y] = at(q), [x2, y2] = at(Math.min(1, q + .03)); if (s > 20) light('violet', x, y, s * 2.1 * u, .55 * Math.min(1, p * 7, (1 - p) * 7)); bit('ink', i, x, y, s * (p > .85 ? (1 - p) / .15 : Math.min(1, p * 7)), { rot: Math.atan2(y2 - y, x2 - x) - 1.57, long: 1 + hump(p) * .5, h: hump(p) * 16 }); };
    for (let i = 0; i < many; i++) { const s0 = i * .14; run(X, Y, vx, vy, part(t, s0, s0 + end - .2), 34, i, i % 2 ? 22 : -22); for (let k = 0; k < 4; k++) run(X + (k - 1.5) * 5, Y, vx, vy, part(t, s0 + .05 + k * .03, s0 + end - .14 + k * .02), 16, k, (k - 1.5) * 20); }
    const lit = part(t, .4, end) * fade(t, .82); const wide = to[0] ? 1.9 : 1; light('violet', vx, vy, b.w * .75 * wide, lit, .45); light('violet', vx, vy, b.w * .5 * wide, lit, to[0] ? .3 : .16); if (to[0]) light('violet', vx, vy, b.w * .5, lit);
    if (gold) for (let i = 0; i < many; i++) run(vx, vy, b.x + b.w * .4, b.y + b.h * .4, part(t, .62 + i * .08, .9 + i * .08), 28, i, 24);
  },
  
  
  moth(t, b, { to, gold }) {
    const held = !to[0], a = to[0] || { x: b.x, y: b.y - b.h * .5 }, r = seeded(4), n = 34, away = held ? 1 : soft(part(t, .66, 1)), cx = mix(b.x, a.x, away), cy = mix(b.y, a.y, away) - (held ? 0 : hump(away) * 26 * u), S = b.w * (held ? .56 : 1.5 * (1 - away * .35)), stands = part(t, .4, .54);
    light('amber', cx, cy, S * 1.3, Math.min(1, stands, (1 - t) * 8) * .6);
    for (let i = 0; i < n; i++) {
      let px = r() - .5, py = r() - .5; const far = r(), ang = r() * TAU; if (held) { const [x, y] = edge(b, .5 + px); px = (x - b.x) / b.w; py = (y - b.y) / b.h; }
      const s0 = (px + 1 - py) * .07, p = part(t, s0, s0 + .34), e = soft(p), x = mix(b.x + px * b.w, cx + Math.cos(ang) * S * .34 * far, e), y = mix(b.y + py * b.h, cy + Math.sin(ang) * S * .24 * far, e) - hump(p) * 16 * u;
      bit(gold && i % 4 === 1 ? 'goldleaf' : i % 3 ? 'paper' : 'ash', i, x, y, mix(i % 3 ? 14 : 17, 8, e), { turn: p * (1 + i % 7 * .11), h: hump(p) * 14 + 4, a: Math.min(1, (t - s0) * 14) * (1 - part(t, .46, .6)) });
    }
    moth(gold, cx, cy, S * mix(.6, 1, ease(stands)), .66 + .34 * Math.cos(part(t, .5, 1) * TAU * 2.5), stands * fade(t, .92));
    if (!held) for (let i = 0; i < 6; i++) { const from = .68 + i * .035, q = soft(part(from, .66, 1)); drift(gold ? 'goldleaf' : 'ash', i, mix(b.x, a.x, q), mix(b.y, a.y, q) - hump(q) * 26 * u, 20, 9, part(t, from, .92 + i * .015), 7); }
    const front = part(t, 0, .34); if (front < 1 && !held) light('amber', b.x + (front - .5) * b.w, b.y - (front - .5) * b.h, 70 * u, hump(front) * .8);
  },
  
  queen(t, b, { to, gold }) {
    const a = to[0] || { x: b.x, y: b.y + b.h * (gold ? .08 : .14), w: b.w, h: b.h }, go = soft(part(t, 0, .56)), x = mix(b.x, a.x, go), y = mix(to[0] ? b.y : b.y + b.h * .3, a.y, go), W = b.w * (to[0] ? mix(.6, 1.05, go) : .5), ang = to[0] ? Math.atan2(a.y - b.y, a.x - b.x) + 1.57 : 0, high = part(t, 0, .12) * fade(part(t, 0, .8), .68), r = seeded(9);
    g.save(); g.translate(x, y); g.rotate(ang);
    const lip = v => v * v * W * (to[0] ? .2 : .08) + Math.sin(v * 7 + t * 13) * 2.4 * u;
    for (const [row, w, o] of [[2, .72, .4], [1, .88, .7], [0, 1, 1]]) for (let i = 0; i < 7; i++) { const v = (i % 2 ? 1 : -1) * Math.ceil((6 - i) / 2) / 3 * w; bit('breaker', i + row, v * W, lip(v) + row * W * .3, W * (.78 - row * .06) * (1 - .42 * v * v) / u, { turn: .05 + .09 * Math.sin(t * 9 + i * 1.3 + row), face: true, rot: v * (to[0] ? .35 : .1), a: high * o, h: row ? 0 : 6 }); }
    for (let i = 0; i < 13; i++) { const v = (i / 6 - 1) * .97, j = r(); if (i % 3 === 2) bit('pearl', i, v * W, lip(v) - W * .22 - j * 5, 7 + j * 5, { a: high, h: 8 }); else bit('drop', i, v * W, lip(v) - W * .24 - j * 13 * hump(part(t, .1, .7)), 13 + j * 9, { rot: Math.PI + v * .8, a: high, h: 10 }); }
    g.restore();
    for (let i = 0; i < 12; i++) toss(i % 4 === 3 ? 'coral' : i % 4 === 1 ? 'pearl' : 'drop', i, a.x, a.y, to[0] ? i * TAU / 12 + .2 : i % 2 * Math.PI + (i % 3 - 1) * .16, 30 + i % 3 * 13, 30, i % 4 === 3 ? 21 : 13, part(t, .5, 1));
    if (gold) for (let i = 0; i < 8; i++) { const [cx, cy, ox, oy] = edge(a, .06 + i / 8), on = ease(part(t, .58 + i * .015, .76 + i * .015)); bit('coral', i, cx - ox * 3, cy - oy * 3, 24 * on, { rot: Math.atan2(oy, ox) + 1.57, face: true, a: fade(t, .9) }); }
  },
  
  bell(t, b, { to, gold, n }) {
    const many = Math.max(1, n || (gold ? 2 : 1)), a = to[0] || { x: b.x, y: b.y + b.h * .8 };
    for (let k = 0; k < many; k++) {
      const s0 = k * .26, len = 1 - (many - 1) * .26; for (let i = 0; i < 3; i++) { const p = part(t, s0 + i * .07, s0 + len * (.8 + i * .08)); ripple(b.x, b.y, ease(p) * (190 + i * 14) * u ** .5 + b.w * .3 * Math.min(1, p * 9), (5 - i) * (1 - p) + .8, p > 0 ? (1 - p) * .95 : 0); }
      const p = part(t, s0 + .12, s0 + len), q = soft(p); if (p > 0 && p < 1) { const x = mix(b.x, a.x, q) + (k ? 1 : -1) * hump(p) * 34 * u, y = mix(b.y, a.y, q); if (gold) light('amber', x, y, 62 * u, hump(p) * .8); bit('ring', k, x, y, 34 + hump(p) * 10, { turn: p * 2, h: hump(p) * 40, a: Math.min(1, p * 8) * fade(p, .88) }); }
    }
    for (let i = 0; i < 6; i++) toss('drop', i, b.x, b.y, i * TAU / 6 + .5, 44, 28, 18, part(t, .02, .7));
  },
  
  weaver(t, b, { to, gold, ends }) {
    const a = to[0] || { x: b.x, y: b.y - b.h * .1, w: b.w, h: b.h }, r = seeded(6), [mineAt, friendAt] = ends || [a, b], dx = friendAt.x - a.x, dy = friendAt.y - a.y, far = Math.hypot(dx, dy) || 1, bow = Math.min(46, 16 + far * .3) * u, large = to[0] ? b.w / 56 / u : .8;
    for (let i = 0; i < 24; i++) {
      const mine = i % 2, k = i >> 1, gx = (k % 3 - 1) * .31, gy = ((k / 3 | 0) - 1.5) * .25, from = mine ? b : a, dest = mine ? mineAt : friendAt, s0 = r() * .16, p = soft(part(t, s0, s0 + .72)), side = mine ? 1 : -1, wide = 1 + hump(p) * 1.1;
      const x = mix(from.x, dest.x, p) + gx * b.w * wide - dy / far * bow * hump(p) * side, y = mix(from.y, dest.y, p) + gy * b.h * wide + dx / far * bow * hump(p) * side + (r() - .5) * 14 * hump(p);
      bit('pane', k + mine, x, y, (25 + r() * 4) * large, { turn: p * 2, face: true, rot: (r() - .5) * 3 * hump(p) + k * 1.57, h: hump(p) * 30, a: Math.min(1, t * 10) * fade(t, .86) });
    }
    if (gold) { const p = part(t, .6, 1); if (p > 0) for (let i = 0; i < 4; i++) { const [x, y] = edge(friendAt, .12 + i * .25 + p * .3); light('sea', x, y, 110 * u, hump(p) * .6); } }
  },
  
  giant(t, b, { gold, n }) {
    if (n === 1) { for (let i = 0; i < 14; i++) { const [x, y, ox, oy] = edge(b, i / 14); toss('salt', i, x, y, Math.atan2(oy, ox) + (i % 3 - 1) * .4, 26 + i % 4 * 9, 34, 15 + i % 3 * 5, part(t, .02 + i % 3 * .03, 1)); } return; }
    const many = more(24); for (let i = 0; i < many; i++) { const p = (i % 2 ? 1 : -1) * (i + .5) / many * .42, [x, y, ox, oy] = edge(b, p), s0 = i / many * .5, on = ease(part(t, s0, s0 + .18)); bit('salt', i, x - ox * 2 * u, y - oy * 2 * u, (15 + i * 7 % 9) * on, { rot: i, a: fade(t, .88) }); }
    if (gold) for (let i = 0; i < 6; i++) { const on = ease(part(t, .4 + i * .03, .6 + i * .03)), x = b.x + (i - 2.5) * b.w * .23, y = b.y - b.h * .54; light('amber', x, y, 34 * u, on * .4 * fade(t, .8)); bit('salt', i, x, y, 24 * on, { rot: i * .4, a: fade(t, .88), h: 3 }); }
  },
  
  bolt(t, b, { to, gold, n }) {
    const [a, next] = to.length ? to : [{ x: b.x, y: b.y - b.h * .28 }], hit = (x1, y1, q, from, w, seed) => {
      const p = part(t, from, from + .5); if (p <= 0 || p >= 1) return; const go = clip(p * 5); g.globalAlpha = fade(p, .4); spark(line(x1, y1, mix(x1, q.x, go), mix(y1, q.y, go), 8), w, '#ffae1f', t, seed, 10);
      if (go === 1) { light('amber', q.x, q.y, 105 * u * (w > 1.6 ? 1 : .7), fade(p, .3)); for (let i = 0; i < 4; i++) { const k = i * 1.6 + seed; spark(line(q.x, q.y, q.x + Math.cos(k) * 34 * u, q.y + Math.sin(k) * 34 * u, 4), .7, '#ffae1f', t, seed + i, 5); } } g.globalAlpha = 1;
    };
    const top = to.length ? [b.x, b.y - b.h * .45] : [b.x + b.w * .3, b.y - b.h * .8]; hit(...top, a, 0, gold ? 2.7 : 2.1, 5); for (let i = 0; i < 9; i++) toss('stone', i, a.x + Math.cos(i * TAU / 9 + .3) * 20 * u, a.y + Math.sin(i * TAU / 9 + .3) * 26 * u, i * TAU / 9 + .3, 30 + i % 3 * 15, 40, 14 + i % 3 * 6, part(t, .1, .86));
    if (next && n) { hit(a.x, a.y, next, .3, gold ? 2.7 : 1, 11); for (let i = 0; i < (gold ? 8 : 4); i++) toss('stone', i, next.x, next.y, i * 1.5, 28, 30, 14, part(t, .4, 1)); }
  },
  
  root(t, b, { to, gold }) {
    const a = to[0] || b, out = fade(t, .88), arm = (P, s0, w) => {
      const p = ease(part(t, s0, s0 + .5)), n = Math.floor((P.length - 1) * p); if (n < 1) return;
      for (let i = 0; i <= n; i += 2) { const [x0, y0] = P[Math.max(0, i - 1)], [x1, y1] = P[Math.min(P.length - 1, i + 1)], thin = 1 - i / P.length * .62; bit('bark', i >> 1, ...P[i], w * 2.5 * thin * Math.min(1, (P.length * p - i) / 3), { rot: Math.atan2(y1 - y0, x1 - x0) + 1.57, turn: i % 4 ? .9 : 0, face: true, long: 1.2, a: out }); }
    };
    
    const round = P => P.map((_, i) => { const N = P.slice(Math.max(0, i - 3), i + 4); return [N.reduce((v, q) => v + q[0], 0) / N.length, N.reduce((v, q) => v + q[1], 0) / N.length]; }), along = (p0, p1, off) => round(Array.from({ length: 28 }, (_, i) => { const q = i / 27, [x, y, ox, oy] = edge(a, mix(p0, p1, q)), d = (1 - q) * 14 + 3 + Math.sin(q * 9 + off) * 3; return [x + ox * d * u, y + oy * d * u]; }));
    arm(along(-.2, .2, 0), 0, 9); arm(along(.06, .42, 2), .1, 8); arm(along(-.06, -.42, 4), .18, 8);
    if (gold) { arm(along(.3, .62, 1), .26, 7); arm(along(-.3, -.62, 3), .3, 7); const on = ease(part(t, .5, .7)); light('amber', a.x, a.y + a.h * .5, 60 * u, on * .7 * out); for (let i = 0; i < 3; i++) bit('bark', i, a.x + (i - 1) * 9 * u, a.y + a.h * .53, 24 * on, { rot: i * 2, a: out, h: 3 }); }
    for (let i = 0; i < 7; i++) toss('bark', i, a.x + (i - 3) * a.w * .2, a.y + a.h * .55, 1.57 + (i - 3) * .3, 20, 22, 12, part(t, .02 + i * .02, .74));
  },
  
  eclipse(t, b, { to, gold }) {
    const a = to[0] || { x: b.x, y: b.y - b.h * .16 }, R = (to[0] ? 72 : b.w * .3), over = soft(part(t, 0, .36)), back = part(t, .76, .97), off = back * back, x = mix(a.x + R * 2.6, a.x, over) - off * R * 2.6, y = mix(a.y - R * 1.4, a.y, over) - off * R * 1.4, full = part(t, .3, .42) * (1 - back), W = cv.clientWidth, H = cv.clientHeight;
    for (let i = 0; i < 14; i++) { const q = i * TAU / 14, p = part(t, .34 + i % 4 * .03, .8), d = mix(R * 1.75, R * 1.02, soft(p)); if (p > 0) bit('rim', i, a.x + Math.cos(q + p * .7) * d, a.y + Math.sin(q + p * .7) * d, 21, { turn: p, h: (1 - p) * 26, a: Math.min(1, p * 6) * (1 - back) }); }
    light('red', x, y, R * 5.4, full * .9); const s = gold && to[1] && { x: to[1].x, y: to[1].y, w: to[1].w, h: to[1].h }, disc = Math.min(1, part(t, 0, .12) * 2) * fade(t, .94), sun = (dx, r0, r1, c, o) => { const q = g.createRadialGradient(x - dx, y - dx * 1.2, r0, x - dx, y - dx * 1.2, r1); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.globalAlpha = full * o; g.fillStyle = q; g.beginPath(); g.arc(x - dx, y - dx * 1.2, r1, 0, TAU); g.fill(); };
    sun(R * .05, R * .8, R * 1.75, '#ff2e4d', .75); sun(R * .04, R * .97, R * 1.22, '#ff8a5a', .9); sun(R * .035, R * .985, R * 1.05, '#fff1e4', 1);
    g.globalAlpha = disc; const q = g.createRadialGradient(x - R * .3, y - R * .35, R * .1, x, y, R); q.addColorStop(0, '#241519'); q.addColorStop(.7, '#0a0507'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.globalAlpha = 1;
    light('red', x - R * .64, y - R * .77, R * 1.5, full * .9); light('amber', x - R * .64, y - R * .77, R * (gold && !to[0] ? 2 : .8), full);
    
    if (s) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); plate(s); g.fill(); g.restore(); const on = part(t, .42, .56) * (1 - back); const foot = s.y + s.h / 2, ray = g.createLinearGradient(0, 0, 0, foot); ray.addColorStop(0, '#ffd98a22'); ray.addColorStop(.8, '#ffe9b8ff'); ray.addColorStop(1, '#ffd98a00');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = ray; for (const k of [1.25, 1, .75]) { g.globalAlpha = on * .13; g.beginPath(); g.moveTo(s.x - s.w * .12 * k, -9); g.lineTo(s.x + s.w * .12 * k, -9); g.lineTo(s.x + s.w * .6 * k, foot); g.lineTo(s.x - s.w * .6 * k, foot); g.fill(); } g.restore(); light('amber', s.x, s.y - s.h * .1, 120, on * .3); }
    
    if (to[0]) swallowed = m => disc > .5 && Math.hypot(m.x - x, m.y - y) < R && !(Math.abs(m.x - b.x) < b.w * .6 && Math.abs(m.y - b.y) < b.h * .6) && !(gold && s && Math.abs(m.x - s.x) < s.w * .7 && Math.abs(m.y - s.y) < s.h * .7);
    night = () => { const d = g.createRadialGradient(x, y, R * .9, x, y, R * 5); d.addColorStop(0, '#12040a'); d.addColorStop(1, '#030205'); g.globalAlpha = .74 * Math.min(1, over * 1.2) * (1 - back); g.fillStyle = d; g.beginPath(); g.rect(0, 0, W, H); if (s) plate(s); g.fill('evenodd'); };
  },
  
  bud(t, b) { whorl(b.x, b.y + b.h * .1, 34, ease(part(t, .1, .7)), Math.min(1, t * 6) * fade(t, .75)); },
  
  land(t, b, { of, n }) { const M = MATTER[of] || ['stone'], many = 3 + Math.min(7, n || 1); for (let i = 0; i < many; i++) { const [x, y, ox, oy] = edge(b, (i + .5) / many * .9 - .45); toss(M[i % M.length], i, x, y, Math.atan2(oy, ox) + (i % 3 - 1) * .35, 11 + i % 3 * 7, 16, 16 + i % 2 * 5, part(t, 0, 1)); } },
  
  leaf(t, b, { n }) { for (let i = 0; i < 9; i++) { const [x, y, ox, oy] = edge(b, n ? .3 + i * .05 : i / 9 + .04), s0 = i % 5 * .07; drift('goldleaf', i, x + ox * 9 * u, y + oy * 5 * u, n ? -95 : 34 + i % 3 * 13, 17 + i % 3 * 4, part(t, s0, s0 + .7), n ? 24 : 9); } },
};

export const MATTER = { wolf: ['iron', 'fur'], stag: ['moss', 'oakleaf'], jelly: ['petal'], knight: ['ink'], moth: ['ash', 'paper'], queen: ['coral', 'pearl', 'drop'], bell: ['ring', 'drop'], weaver: ['pane'], giant: ['salt'], bolt: ['stone'], root: ['bark'], eclipse: ['rim'], bud: ['petal'] };
export const DRAWN = Object.keys(DRAW);
export const MS = { wolf: 1000, stag: 1300, jelly: 1400, knight: 1150, moth: 1350, queen: 1250, bell: 1300, weaver: 1050, giant: 1250, bolt: 950, root: 1200, eclipse: 1700, bud: 650, land: 620, leaf: 1500 };


function one(e, t) { const { x, y, w, h } = e.box, b = { x, y, w, h }; u = Math.max(.8, ((w || 56) / 56) ** .55); g.save(); g.globalAlpha = 1; DRAW[e.name](t, b, e); g.restore(); }

function free() {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = '#000';
  for (const m of words()) { if (swallowed?.(m)) continue; const { x, y, w, h, r } = m; for (const [e, a] of [[5, .3], [2.5, .45], [0, 1]]) { g.globalAlpha = a; g.beginPath(); g.roundRect(x - w / 2 - e, y - h / 2 - e, w + 2 * e, h + 2 * e, r + e); g.fill(); } } 
  g.globalAlpha = 1;
  g.restore();
}
function show(list) { 
  g.clearRect(0, 0, cv.clientWidth, cv.clientHeight); night = swallowed = null; for (const [e, t] of list) one(e, t); if (list.length) free();
  if (night) { g.save(); g.globalCompositeOperation = 'destination-over'; night(); g.restore(); }
}
const event = (name, box, o) => ({ name, box, gold: !!o.gold, n: o.n || 0, of: o.of, ends: o.ends, to: [o.to || []].flat() });

export const still = list => show(list.map(([name, t, box, o = {}]) => [event(name, box, o), t]));

const whole = (name, o) => MS[name] * (o.gold ? 1.2 : 1);

export const time = (name, o = {}) => whole(name, o) * (calmed ? .5 : .72);

export function play(name, box, o = {}) {
  if (!DRAW[name]) return Promise.resolve();
  const ms = whole(name, o), t0 = performance.now(), was = live.length; live.push({ ...event(name, box, o), ms, t0, above: o.above });
  if (o.gold && name !== 'leaf' && !calmed) live.push({ ...event('leaf', box, {}), ms: MS.leaf, t0, above: o.above });
  if (!was) requestAnimationFrame(frame);
  return new Promise(r => setTimeout(r, time(name, o)));
}
const HELD = .55; 
function frame(now) {
  live = live.filter(e => now - e.t0 < e.ms); if (cv.style) cv.style.zIndex = live.some(e => e.above) ? 75 : '';
  show(live.map(e => [e, calmed ? HELD : clip((now - e.t0) / e.ms)])); if (live.length) requestAnimationFrame(frame);
}

export function stop() { live = []; if (g) show([]); }
