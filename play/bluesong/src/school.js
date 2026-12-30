





import { FRIENDS, FRONT } from './friends.js';
import { archAt, ringAt, roundAt } from './together.js';
import { SLABS, floorAt, nearWay, rock } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const FALL = 800, WHALE = 9;
export const PUSH = 1500, FASTEST = 1150;      

export const room = (f, scale = 1) => ({ rx: f.size / 2 * scale * f.body[0], ry: f.size / 2 * scale * f.body[1] });


export const PLACE = [[-52, 122], [44, -138], [78, 146], [-128, -128], [-158, 124], [312, 196], [214, -112], [-352, -152], [-436, 134]];
const BODY = FRIENDS.map((f) => room(f, f.pod));

const REACH = Array.from({ length: 11 }, (_, n) => { const r = { up: 90, down: 90, left: 60, right: 60 }; for (let k = 0; k < Math.min(n, WHALE); k++) { const [x, y] = PLACE[k], { rx, ry } = BODY[k]; if (y > 0) r.up = Math.max(r.up, y + ry); else r.down = Math.max(r.down, ry - y); r.left = Math.max(r.left, rx - x); r.right = Math.max(r.right, x + rx); } return r; });



function water(g, x, y, half, rocks = SLABS) {
  let lo = Math.max(floorAt(x - half), floorAt(x), floorAt(x + half)) + 34, hi = -14;
  for (const [i, s] of rocks.entries()) {
    const mid = nearWay(s.x, x), off = Math.abs(x - mid) - s.a - half * .6; if (off > 280) continue; const k = soft(1 - off / 280);
    const over = off < 30 && Math.abs(y - s.y) > s.b * .5 ? y > s.y : g.school.over[i] ?? g.d.y > s.y; if (over) lo = Math.max(lo, mix(lo, s.y + s.b + 16, k)); else hi = Math.min(hi, mix(hi, s.y - s.b - 16, k));
  }
  return { lo, hi };
}

function lane(y, { lo, hi }, r) {
  const high = Math.max(120, hi - lo), q = Math.min(1, high / (r.up + r.down)), at = clamp(y, lo + r.down * q, hi - r.up * q); return { at, q };
}

const start = (g) => ({ x: g.d.x, y: g.d.y, vx: 0, vy: 0, side: g.d.vx < 0 ? -1 : 1, turn: g.d.vx < 0 ? -1 : 1, mid: 0, over: [] });


function lead(g, dt) {
  const s = g.school ||= start(g), d = g.d, r = REACH[Math.min(g.done, WHALE)];
  SLABS.forEach((b, i) => { const off = Math.abs(nearWay(b.x, d.x) - d.x) - b.a; if (off < 320 && (off > -60 || s.over[i] === undefined)) s.over[i] = d.y > b.y; });
  s.away = d.vx * s.side < -90 ? (s.away || 0) + dt : 0; if (s.away > .9) { s.side = -s.side; s.away = 0; }
  s.turn += clamp(s.side - s.turn, -1.5 * dt, 1.5 * dt); s.mid = mix(s.mid, (r.right - r.left) / 2, 1 - Math.exp(-dt * 1.2));
  const half = (r.left + r.right) / 2, w = g.awake; const at = lane(d.y, water(g, d.x, d.y, 60), r).at, out = clamp((Math.abs(d.y - at) - 20) / 140, 0, 1);      
  s.out = mix(s.out || 0, out, 1 - Math.exp(-dt * 3)); let tx = d.x - s.turn * (100 + half * (.42 + .62 * s.out) + 60 * s.out), ty = d.y, vx = d.vx, vy = d.air ? 0 : d.vy;
  if (w) { const by = s.x < w.x ? -1 : 1; tx = w.x + by * (w.rx + 60 + half * .72); ty = w.y; vx = vy = 0; }
  if (g.end?.jump && g.t > g.end.jump + 3.6) { tx = d.x - 1150; s.turn = s.side = 1; }      
  if (g.phase === 'finale' || d.air) ty = Math.min(ty, -120);
  const k = w ? 1.5 : 3.1, ax = clamp(k * k * (tx - s.x) + 2 * k * (vx - s.vx), -PUSH, PUSH), ay = clamp(k * k * (ty - s.y) + 2 * k * (vy - s.vy), -PUSH, PUSH);
  s.vx += ax * dt; s.vy += ay * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r = r;
}


function wish(g, k, p) {
  const s = g.school, b = BODY[k], calm = g.t * (.5 + .07 * (k % 4)) + k * 2.4;
  if (g.ring) return { ...ringAt(g.ring, k), round: !!g.ring.spin };      
  if (g.join) { const mine = g.join.k === k, to = mine ? roundAt(g.join, 1) : archAt(g.join, k, g.pod.length - 1), at = water(g, to.x, g.join.y, b.rx * .8); return { ...to, y: clamp(to.y, at.lo + b.ry, Math.max(at.lo + b.ry, at.hi - b.ry)), round: mine }; }
  const x = p.x + (p.vx || 0) * .25, at = water(g, x, p.y, b.rx * .8, k === WHALE ? [] : SLABS);
  if (k === WHALE && g.end?.jump) return { x: g.d.x - 260, y: -b.ry - 230, vx: g.d.vx, vy: 0, by: true };      
  if (k === WHALE) {      
    const free = floorAt(s.x) + b.ry + 40, y = Math.min(s.y, g.d.air ? 0 : g.d.y + g.d.vy * .25), most = clamp(y - free, 0, 470), deep = most * soft((water(g, s.x, s.y, 60).hi - y + most - b.ry) / 480); s.whale ??= -s.side; if (deep > 380 || (p.x - g.d.x) * s.whale < -200) s.whale = deep > 380 ? -s.turn : Math.sign(p.x - g.d.x);
    return { x: g.d.x + s.whale * (20 + Math.min(580, (470 - deep) * 1.7)), y: clamp(y - deep, at.lo + b.ry, at.hi - b.ry) };
  }
  const whale = g.pod[WHALE]; if (whale && p.y > whale.y) { const u = Math.abs(whale.x - x) - BODY[WHALE].rx - b.rx * .7; if (u < 240) at.lo = Math.max(at.lo, mix(at.lo, Math.min(whale.y + BODY[WHALE].ry + 14, at.hi - 240), soft(1 - u / 240))); }
  const [px, py] = PLACE[k], { at: y, q } = lane(s.y, at, s.r), wide = 1 + (1 - q) * .8;
  const to = y + py * q + 8 * Math.sin(calm * 1.3 + 1), Y = clamp(to, at.lo + b.ry, Math.max(at.lo + b.ry, at.hi - b.ry)); return { x: s.x + (px - s.mid) * wide + 9 * Math.sin(calm), y: Y, own: Math.abs(Y - to) > 1 };      
}


function near(a, b) {
  const lean = (a.rx > b.rx ? a : b).lean || 0, c = Math.cos(lean), s = Math.sin(lean), x = b.x - a.x, y = b.y - a.y, sx = a.rx + b.rx, sy = a.ry + b.ry;
  const u = (x * c + y * s) / sx, v = (y * c - x * s) / sy, m = (Math.abs(u) ** 2.4 + Math.abs(v) ** 2.4) ** (1 / 2.4); if (m < .02) return { m: .02, x: 0, y: 1, sx, sy };
  const gx = Math.sign(u) * Math.abs(u) ** 1.4 / sx, gy = Math.sign(v) * Math.abs(v) ** 1.4 / sy, n = Math.hypot(gx, gy) || 1, X = gx / n, Y = gy / n; return { m, x: X * c - Y * s, y: X * s + Y * c, sx, sy };
}

function part(a, n, to, reach, share, dt, was, hard) {
  if (n.m >= reach) return; const k = (reach - n.m) / (reach - 1), gap = Math.max(0, was); const by = (hard * Math.min(1.6, k) ** 2 + gap * 5 * Math.min(1, k)) * share * dt; a.ax += n.x * to * by; a.ay += n.y * to * by;
}


export function school(g, dt, them) {
  while (g.pod.length < g.done) g.pod.push(place(g, g.pod.length));
  lead(g, dt); const all = g.pod.map((p, k) => { p.vx ??= 0; p.vy ??= 0; p.ax = p.ay = 0; return { p, k, x: p.x, y: p.y, lean: p.lean || 0, ...BODY[k] }; }), s = g.school;
  for (const a of all) {
    const { p, k } = a, w = wish(g, k, p); a.far = Math.hypot(w.x - p.x, w.y - p.y); p.held = !g.ring || g.ring.spin || a.far < 160 ? 0 : (p.held || 0) + ((p.vx * (w.x - p.x) + p.vy * (w.y - p.y)) / a.far < 70 && g.since > 1 ? dt : 0); if (p.air) continue;
    const quick = (k === WHALE ? 1.5 : 2.6 + .25 * (k % 4)) * (p.new > 0 ? .55 : 1) * (w.round ? 2 : 1), ff = g.ring || g.awake || g.join ? 0 : 1, sx = w.round || w.by ? w.vx : s.vx * ff, sy = w.round || w.by ? w.vy : s.vy * (w.own ? 0 : ff); if (p.new > 0) p.new -= dt;
    if (p.jump && g.t > p.jump) { const need = Math.sqrt(2 * FALL * (k === WHALE ? 240 : 90 + 22 * (k % 4))); p.ay += clamp((need - p.vy) * 6, 0, PUSH) * dt; p.ax += clamp(((w.by ? w.vx + 1.5 * (w.x - p.x) : s.vx) - p.vx) * 3, -PUSH, PUSH) * dt; if (g.t > p.jump + (k === WHALE ? 4 : 2.5)) p.jump = 0; continue; }
    p.ax += (quick * quick * (w.x - p.x) + 2 * quick * (sx - p.vx)) * dt; p.ay += (quick * quick * (w.y - p.y) + 2 * quick * (sy - p.vy)) * dt;
    const m = Math.hypot(p.ax, p.ay), most = PUSH * (w.round ? 1.7 : .8) * dt; if (m > most) { p.ax *= most / m; p.ay *= most / m; }
  }
  const hard = g.ring || g.join ? 900 : 1200;      
  const late = (a) => a.p.held > .6;      
  const much = g.ring?.spin ? .8 : 2.6; for (let i = 0; i < all.length; i++) {      
    const a = all[i];
    for (let j = i + 1; j < all.length; j++) { const b = all[j]; if (Math.abs(a.x - b.x) > (a.rx + b.rx) * 1.7) continue; if (late(a) || late(b) || (b.k === WHALE && g.ring && !g.ring.spin && a.far > 160)) continue; const n = near(a, b), k = b.k === g.join?.k || (b.k === WHALE && (b.p.jump || b.p.air)) ? 0 : a.k === g.join?.k ? 1 : a.rx * a.ry / (a.rx * a.ry + b.rx * b.ry), close = -((b.p.vx - a.p.vx) * n.x + (b.p.vy - a.p.vy) * n.y); part(b.p, n, 1, 1.4, much * k, dt, close, hard); part(a.p, n, -1, 1.4, much * (1 - k), dt, close, hard); }
    for (const it of them) { if (it.not === a.k || (it.she && (late(a) || a.k === g.join?.k || (g.ring && a.k === 8)))) continue; const o = it.near ? it.near(a) : it, n = near(o, a), close = -((a.p.vx - (it.vx || 0)) * n.x + (a.p.vy - (it.vy || 0)) * n.y); part(a.p, n, 1, a.k === WHALE && (a.p.jump || a.p.air) ? 1.05 : it.near ? 1.9 : 1.5, 2.6, dt, close, hard); }
  }
  for (const a of all) {
    const { p } = a, y0 = p.y, most = PUSH * 2 * dt, m = Math.hypot(p.ax, p.ay); if (m > most) { p.ax *= most / m; p.ay *= most / m; }
    if (p.air) { p.ax = a.k === WHALE ? clamp((g.d.vx - p.vx) * 2, -PUSH, PUSH) * dt : p.ax * .3; p.ay = -FALL * dt; } p.vx += p.ax; p.vy += p.ay; const v = Math.hypot(p.vx, p.vy); if (v > FASTEST) { p.vx *= FASTEST / v; p.vy *= FASTEST / v; }
    p.x += p.vx * dt; p.y += p.vy * dt; solid(g, a, dt);
    if (!p.air && y0 <= 0 && p.y > 0) { if (p.jump) { p.air = true; p.jump = 0; } else { p.y = -.5; p.vy = Math.min(0, p.vy); } } else if (p.air && p.y <= 0) { p.air = false; p.vy *= .7; p.y = -.5; }
    look(p, a.k, dt);
  }
}


function solid(g, a, dt) {
  const { p, rx, ry } = a, slow = 420 * dt, high = Math.hypot(ry * Math.cos(a.lean), rx * .8 * Math.sin(a.lean)), low = Math.max(floorAt(p.x - rx * .7), floorAt(p.x), floorAt(p.x + rx * .7)) + high + 6 - p.y;
  if (low > -40 && p.vy < 0) p.vy *= Math.exp(-dt * (low > 0 ? 9 : 4)); if (low > 0) { p.y += Math.min(low, slow); if (low > ry) p.y += low - ry; }
  if (!p.air && !p.jump) { const top = p.y + high * .9 + 6; if (top > 0) { if (p.vy > 0) p.vy *= Math.exp(-dt * 7); p.y -= Math.min(top, slow * .7); } }
  const by = a.k !== WHALE && rock(p.x, p.y, rx * .92, ry * .92); if (by) { const n = Math.hypot(by.x, by.y) || 1, into = (p.vx * by.x + p.vy * by.y) / n; if (into < 0) { const k = 1 - Math.exp(-dt * 12); p.vx -= by.x / n * into * k; p.vy -= by.y / n * into * k; } const go = Math.min(n, slow + Math.max(0, n - ry * .5)); p.x += by.x / n * go; p.y += by.y / n * go; }
}

const LONG = ['fish', 'narwhal', 'whale', 'ray', 'turtle'];

function look(p, k, dt) {
  const id = FRIENDS[k].id, v = Math.hypot(p.vx, p.vy); if (FRONT.includes(id)) p.way = 1; else if (Math.abs(p.vx) > 46) { if (Math.sign(p.vx) !== (p.way || 1)) { p.back = (p.back || 0) + dt; if (p.back > .22) { p.way = Math.sign(p.vx); p.back = 0; } } else p.back = 0; } p.way ||= 1;
  p.turn = mix(p.turn ?? p.way, p.way, 1 - Math.exp(-dt * 3.5)); p.tilt = mix(p.tilt || 0, v > 30 ? Math.atan2(p.vy, Math.max(110, Math.abs(p.vx))) * (LONG.includes(id) ? .8 : .22) * soft((v - 30) / 90) : 0, 1 - Math.exp(-dt * 3.2)); p.lean = p.tilt * p.turn;
}


export function place(g, k) { g.school ||= Object.assign(start(g), { x: g.d.x - 200 * (g.d.vx < 0 ? -1 : 1), r: REACH[Math.min(g.done, WHALE)] }); const s = g.school; s.r ||= REACH[Math.min(g.done, WHALE)]; s.mid = (s.r.right - s.r.left) / 2; const p = { x: s.x + (k === WHALE ? 0 : PLACE[k][0] - s.mid), y: s.y + (k === WHALE ? -400 : PLACE[k][1]), vx: 0, vy: 0 }, w = wish(g, k, p); return { x: w.x, y: w.y, vx: 0, vy: 0 }; }


export function leapAfter(g, all = false) { let n = 0; g.pod.forEach((p, k) => { if (!p.air && k !== WHALE && (all || p.y > -330)) p.jump = g.t + .1 + .13 * n++; }); }
