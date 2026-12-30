



import { floorAt, nearWay } from './world.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const ROUND = 4.2, WELCOME = 2.8;      
const HER = 46, ARCH = 330, DRIFT = 44;

const spread = (n) => Math.min(.62, 2.9 / Math.max(1, n - 1));      


export function setOut(g, k, { rx, ry }) {
  const p = g.pod[k], d = g.d, RX = Math.min(170 + rx * .4, Math.max(380 - rx, (rx + 130) / 2)), RY = 120 + ry * .7, low = Math.max(floorAt(p.x - RX), floorAt(p.x), floorAt(p.x + RX)), least = low + RY + Math.max(170, ry + 40);
  const x = p.x, y = clamp(p.y, least, Math.max(least, -(RY + ry + 50))), a = Math.atan2(d.y - y, d.x - x), r = ((-TAU / 4 - a) / TAU % 1 + 1) % 1, long = [r, 1 - r, 1 + r, 2 - r].filter((q) => q >= .75).sort((m, n) => m - n)[0], way = long === r || long === 1 + r ? 1 : -1;
  const them = g.pod.map((q, i) => ({ i, x: q.x, y: q.y })).filter((q) => q.i !== k), arch = RY + ry + 80, gap = (ry + HER + 60) / 2, others = them.length > 0, over = -y, under = y - low, most = arch + 70;
  const side = over >= most && under >= most && others ? (them.reduce((n, q) => n + q.y - y, 0) >= 0 ? 1 : -1) : over >= under ? 1 : -1, row = them.sort((m, n) => side * (n.x - m.x)).map((q) => q.i);      
  const up = others ? arch + 125 : RY + ry + 40, down = RY + ry + 60;
  return { k, t: 0, row, x, y, a, way, turn: TAU * long, rx: RX, ry: RY, gap, side, arch, body: { rx, ry }, from: [{ x: d.x - x, y: d.y - y }, { x: 0, y: p.y - y }], half: { x: Math.max(RX + rx + 40, others ? ARCH * Math.sin(Math.min(TAU / 4, spread(them.length) * (them.length - 1) / 2)) + 75 : 0), y: (up + down) / 2 }, mid: side * (up - down) / 2 };
}

export function roundAt(j, who, t = j.t) {
  const at = (t) => { const u = clamp(t / ROUND, 0, 1), a = j.a + who * TAU / 2 + j.way * j.turn * mix(u, soft(u), .5), k = soft(u / .22), o = j.from[who]; return { x: mix(o.x, Math.cos(a) * j.rx, k) + j.way * DRIFT * Math.max(0, t - ROUND), y: mix(o.y, Math.sin(a) * mix(j.ry, j.gap, soft((u - .68) / .32)), k) }; }, p = at(t), q = at(t + .05);
  return { x: j.x + p.x, y: j.y + p.y, vx: (q.x - p.x) / .05, vy: (q.y - p.y) / .05 };
}

export const greetAt = (i) => ROUND + .9 + .2 * i;
export function archAt(j, i, n) { const a = j.side * TAU / 4 + (j.row.indexOf(i) - (n - 1) / 2) * spread(n), hop = clamp((j.t - greetAt(i)) / .6, 0, 1); return { x: j.x + Math.cos(a) * ARCH, y: j.y + Math.sin(a) * j.arch + 52 * Math.sin(Math.PI * hop) }; }


export const DEEP = [16450, 17350], STEP = 1.25, COME = 4, WAIT = 8;      
const HOLD = 1.5, TURN = 5.6, LEAPS = 11.5, BREACH = 6.2;      

export function ringAt(r, k) { if (k === 9) return { x: r.x, y: r.y - 690, vx: 0, vy: 0 }; const a = r.turn + r.first + r.way * (k === 8 ? 8.3 : k) / 9.6 * TAU; return { x: r.x + Math.cos(a) * r.rx, y: r.y + Math.sin(a) * r.ry, vx: -Math.sin(a) * r.rx * r.spin, vy: Math.cos(a) * r.ry * r.spin }; }
export function gather(g) {
  const mid = nearWay((DEEP[0] + DEEP[1]) / 2, g.d.x), half = (DEEP[1] - DEEP[0]) / 2, x = clamp(g.d.x, mid - half, mid + half);
  const r = g.ring = { x, y: floorAt(x) + 950, rx: 280, ry: 400, turn: 0, spin: 0, first: 0, way: 1 };
  let least = Infinity, best = null; for (const way of [1, -1]) for (let n = 0; n < 27; n++) {      
    Object.assign(r, { first: n / 27 * TAU, way }); const far = g.pod.slice(0, 9).reduce((s, p, k) => { const at = ringAt(r, k); return s + (at.x - p.x) ** 2 + (at.y - p.y) ** 2; }, 0) + (Math.abs(ringAt(r, 8).y - r.y) > 80 ? 1e9 : 0); if (far < least) { least = far; best = { first: r.first, way }; }
  }
  Object.assign(r, best); g.end = { lit: 0, count: 0, whole: 0, jump: 0 };
}

export function ending(g, say) {
  const e = g.end, r = g.ring, t = g.t;
  if (!e.count) { const there = Math.hypot(g.d.x - r.x, g.d.y - r.y) < 160 && g.pod.every((p, k) => { const at = ringAt(r, k); return Math.hypot(p.x - at.x, p.y - at.y) < 110; }); if (g.since > WAIT || (g.since > COME && there)) { e.count = t; say(g, 'muster'); } return false; }
  if (e.lit < 10) { if (t > e.count + 1.6 + e.lit * STEP) { const p = g.pod[e.lit]; e.lit++; e.at = t; say(g, 'friend', { n: e.lit, x: p.x, y: p.y }); } return false; }
  if (!e.whole) { if (t > e.at + HOLD) { e.whole = t; g.lit = true; say(g, 'whole', { x: r.x, y: r.y }); } return false; }
  if (!e.jump) { const turned = (s) => .5 * Math.sin(TAU * soft((s - e.whole - .5) / (TURN - .5))); r.turn = turned(t); r.spin = (turned(t + .05) - r.turn) / .05; if (t > e.whole + TURN) { e.jump = t; g.ring = null; say(g, 'jump'); } return false; }
  if (!e.breach && t > e.jump + BREACH) { e.breach = t; g.pod[9].jump = t; }
  return t > e.jump + LEAPS;
}

export function leads(g) {
  const e = g.end, d = g.d, r = g.ring; if (r) return { x: r.x - 70 * Math.sign(ringAt(r, 8).x - r.x) + Math.cos(g.t * .8) * 44, y: r.y + Math.sin(g.t * .8) * 80, fast: 1.3 };
  const s = g.t - e.jump, up = (s > 1.4 && s < 4.6) || (s > 6.4 && s < 9.2); return up ? { x: d.x + 200, y: d.y + 420, fast: 1.75 } : { x: d.x + 300, y: s < 2 ? -560 : -480, fast: 1.25 };
}
