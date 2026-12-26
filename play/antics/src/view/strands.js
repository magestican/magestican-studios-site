


import { openness } from '../sim/home.js';

export const DEEP = 0.35; 
export const REACH = 4.4; 
const STEP = 0.4, UNDER = -0.8; 
const buried = (p, parts) => p.y < UNDER && openness(p.x, p.y, parts) >= DEEP;
const TURNS = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8, 2.3, -2.3, Math.PI];
const FINE = Array.from({ length: 63 }, (_, i) => ((i + 1) >> 1) * (i % 2 ? 0.1 : -0.1)); 
const MOST = Math.round(REACH / STEP);
const APART = 1; 
const FURTHER = [2, 2, 2, 2, 6]; 
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const ease = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };


function openings(end, before, parts) {
  const way = Math.atan2(end.y - before.y, end.x - before.x), seen = new Map();
  const at = (turn, i) => ({ x: end.x + Math.cos(way + turn) * STEP * i, y: end.y + Math.sin(way + turn) * STEP * i });
  const earth = (turn, n) => { const key = `${turn},${n}`; if (!seen.has(key)) seen.set(key, buried(at(turn, n), parts)); return seen.get(key); };
  return { way, at, earth };
}




function onward({ way, at, earth }, lean, more, taken, further) {
  
  const cost = ({ turn, n }) => n * STEP + Math.abs(turn - lean) * 0.9 + 4 * Math.max(0, Math.sin(way + turn) - 0.4);
  const crowd = (p) => taken.reduce((s, q) => s + Math.max(0, 1 - Math.hypot(p.x - q.x, p.y - q.y) / APART), 0);
  
  const look = (turns) => turns.flatMap((turn) => { let n = 1; while (n <= MOST && !earth(turn, n)) n++; return n > MOST ? [] : [{ turn, first: n, c: cost({ turn, n }) }]; }), ways = look(TURNS);
  const alone = ways.reduce((a, w) => (a && a.c <= w.c ? a : w), null); 
  let best = null;
  const choose = (among) => { for (const { turn, first, c } of among) for (let n = first; n <= Math.min(first + 5, MOST) && earth(turn, n); n++) {
    if (first > alone.first + further) continue;
    const all = c + 0.15 * Math.abs(n - first - more) + 2.5 * crowd(at(turn, n));
    if (!best || all < best.all) best = { all, turn, n, first };
  } };
  choose(ways);
  if (!best) return { pts: [], open: 0 };
  if (crowd(at(best.turn, best.n)) > 0.6) choose(look(FINE));
  return { pts: Array.from({ length: best.n }, (_, i) => at(best.turn, i + 1)), open: best.first };
}

function stretch(run, own) {
  let best = [], now = [];
  for (const p of run) { now = own.includes(p) ? [...now, p] : []; if (now.length > best.length) best = now; }
  return best;
}
const SHARED = 0.7; 

export function crossings(runs) {
  const laid = [], out = [];
  for (const run of [...runs].sort((a, b) => b.length - a.length)) {
    const own = run.filter((p) => laid.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > SHARED));
    const mine = own.length >= run.length / 2 ? run : own.some((p) => laid.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 0.9)) ? stretch(run, own) : []; 
    if (mine.length < 2) continue;
    const kept = mine.map((p) => ({ ...p })); out.push(kept); laid.push(...kept);
  }
  
  
  const by = new Map(); 
  for (const p of runs.flat()) {
    let near = null, d = SHARED;
    for (const run of out) run.forEach((q, i) => { const e = Math.hypot(p.x - q.x, p.y - q.y); if (e < d) { d = e; near = [run, i]; } });
    if (!near) continue;
    const q = near[0][near[1]], b = by.get(q) ?? [q.x, q.x, q.y, q.y];
    by.set(q, [Math.min(b[0], p.x), Math.max(b[1], p.x), Math.min(b[2], p.y), Math.max(b[3], p.y)]);
  }
  for (const [q, [x0, x1, y0, y1]] of by) { q.lift = Math.hypot(x1 - x0, y1 - y0) / 2; q.x = (x0 + x1) / 2; q.y = (y0 + y1) / 2; }
  return out;
}





const CARRY = [[-2.9, -1.15, 0.26, 0.3], [2.9, 1.15, 0.2, 0.7], [-1.15, -2.9, 0.12, 0.3, [0, 0]], [1.15, 2.9, 0.15, 0.7, [1, 1]], [-3.5, 3.4, 0.07, 0.5, [0, 1]]], FAR = 3;


const BACK = 0.8;
const CLINGS = 0.6; 
const MORE = [0, 5, 2, 4, 1]; 
const SIDE = [[0, 0.3, -1], [3, 0.7, 1], [1, 0.5, 0]]; 




export function strands(run, parts) {
  const n = run.length, last = n - 1, seed = run[0].x + run[0].y * 1.7, flip = hash(seed, 1) > 0.5 ? -1 : 1, s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y));
  const len = s[last], head = openings(run[0], run[1], parts), tail = openings(run[last], run[last - 1], parts);
  const carry = [], ends = [[], []];
  CARRY.forEach(([from, to, thick, mid, into], k) => {
    const h = (i) => hash(seed, k * 7 + i), grow = h(2) > 0.5 ? 0.35 : -0.35;
    const centre = len * (mid + (h(3) - 0.5) * 0.3), wide = k > 3 ? Math.max(5, len * 1.2) : Math.max(2, len * 0.6);
    const lead = into?.map((o, end) => (carry[o].open[end] > FAR ? carry[o] : null)) ?? [], none = { pts: [], open: 0 };
    const leans = [(h(4) - 0.5) * 1.6, (h(6) - 0.5) * 1.6], [start, end] = [head, tail].map((o, e) => {
      if (lead[e]) return none;
      const grown = (lean) => onward(o, lean, MORE[(k + 2 * e) % 5], ends[e], FURTHER[k]), own = grown(leans[e]);
      const got = into && k < 4 && own.open > FAR ? grown(carry[into[e]].leans[e]) : own; if (got.pts.length) ends[e].push(got.pts.at(-1));
      return got; 
    }), pre = start.pts, post = end.pts;
    const way = [ 
      ...pre.map((p, i) => ({ ...p, nx: run[0].nx, ny: run[0].ny, d: -STEP * (i + 1), in: (i + 1) / pre.length })).reverse(),
      ...run.map((p, i) => ({ x: p.x, y: p.y, nx: p.nx, ny: p.ny, d: s[i], lift: p.lift })),
      ...post.map((p, i) => ({ ...p, nx: run[last].nx, ny: run[last].ny, d: len + STEP * (i + 1), in: (i + 1) / post.length }))];
    const line = way.map((p, i) => {
      const over = ease((p.d - centre) / wide + 0.5), r = thick * (1 + grow * (1 - (2 * i) / (way.length - 1)));
      const under = (1 - (p.in ?? 0)) * (r + 0.02 + (k > 1 ? 0.2 * Math.sin(Math.PI * over) : 0) + Math.sin(i * 0.8 + k * 2.1) * 0.02); 
      const low = Math.max(0, under - (p.lift ?? 0)); 
      return { x: p.x - p.nx * low, y: p.y - p.ny * low, z: flip * (from + (to - from) * over) + Math.sin(p.d * 0.9 + k * 1.7 + seed) * 0.22, r, w: k > 3 ? r : r + (BACK - r) * (1 - ease((p.in ?? 0) * 1.4)) };
    });
    const join = (o, i, dir) => { 
      const p = line[dir < 0 ? 0 : line.length - 1], q = o.line[i];
      return Array.from({ length: FAR }, (_, j) => { const w = ease((j + 1) / FAR), a = o.line[i + dir * (j + 1)]; return { x: a.x + (p.x - q.x) * (1 - w), y: a.y + (p.y - q.y) * (1 - w), z: a.z + (p.z - q.z) * (1 - w), r: p.r * (1 - 0.25 * (j + 1)), w: p.w + (p.r * 0.25 - p.w) * w }; });
    };
    const before = lead[0] ? join(lead[0], lead[0].first, -1).reverse() : [], after = lead[1] ? join(lead[1], lead[1].first + last, 1) : [];
    carry.push({ line: [...before, ...line, ...after], first: pre.length + before.length, open: [start.open, end.open], leans });
  });
  const on = (k, i) => carry[k].line[carry[k].first + i], out = carry.map((o) => o.line);
  { 
    const a = Math.floor(n * 0.2), b = Math.max(a + 1, Math.floor(last * 0.85)), p = on(0, a), q = on(1, b);
    out.push(Array.from({ length: 7 }, (_, i) => { const u = i / 6; return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u - Math.sin(Math.PI * u) * 0.25, z: p.z + (q.z - p.z) * ease(u), r: 0.085 - 0.055 * u }; }));
  }
  for (const [k, share, to] of SIDE) { 
    const i = Math.floor(n * share), from = on(k, i), a = run[Math.max(0, i - 1)], b = run[Math.min(last, i + 1)], dir = to || (hash(seed, 50) > 0.5 ? 1 : -1);
    const way = Math.atan2((b.y - a.y) * dir, (b.x - a.x) * dir), down = Math.cos(way) * run[i].ny >= Math.sin(way) * run[i].nx ? -1 : 1, off = (hash(seed, k + 60) - 0.5) * 2.4;
    const at = (turn, j) => { const w = way + down * turn * Math.min(1, j / 3); return { x: from.x + Math.cos(w) * STEP * j, y: from.y + Math.sin(w) * STEP * j }; };
    let best = null;
    for (const turn of [0.5, 0.9, 1.3, 1.7]) for (let j = 2; j < (best?.j ?? 9); j++) if (buried(at(turn, j), parts)) best = { turn, j };
    if (best) out.push([{ ...from, r: 0.09 }, ...Array.from({ length: best.j }, (_, j) => ({ ...at(best.turn, j + 1), z: from.z + (off * (j + 1)) / best.j, r: 0.09 * (1 - (0.6 * (j + 1)) / best.j) }))]);
  }
  for (const [i, line] of out.entries()) for (const way of [1, -1]) { 
    const at = (j) => line[way > 0 ? j : line.length - 1 - j], end = at(0);
    if (out.some((l, o) => o !== i && l.some((q) => Math.hypot(end.x - q.x, end.y - q.y, end.z - q.z) < 0.05))) continue; 
    for (let j = 0; j < line.length; j++) { const e = openness(at(j).x, at(j).y, parts); if (e < -CLINGS) break; at(j).dust = ease((e + CLINGS) / CLINGS); }
  }
  return out;
}






export function solid(lines) {
  const out = lines.map((line, i) => ({
    line, pts: line.slice(1).flatMap((b, j) => [0, 0.25, 0.5, 0.75].map((k) => { const a = line[j], m = (f) => f(a) + (f(b) - f(a)) * k; return { x: m((p) => p.x), y: m((p) => p.y), z: m((p) => p.z), r: m((p) => p.r + 0.2 * (p.dust ?? 0)), w: m((p) => (p.w ?? p.r) + 0.2 * (p.dust ?? 0)) }; })), 
    on: lines.flatMap((l, o) => (o < i && [line[0], line.at(-1)].some((e) => l.some((q) => Math.hypot(e.x - q.x, e.y - q.y, e.z - q.z) < 0.02)) ? [o] : [])),
  }));
  for (const o of out) o.on = o.on.map((k) => out[k]);
  return out;
}
export const BODY = [-1.1, -0.6, -0.1, 0.4, 0.9, 1.4].flatMap((f) => [0.35, 0.75].map((u) => [f, u])); 
const NEAR = 7, SPARE = 1, MOST_HID = 8, BACK_HID = 6; 
const dot = (o, p, v) => (o.x - p[0]) * v[0] + (o.y - p[1]) * v[1] + (o.z - p[2]) * v[2];

export function covers(root, her, lens) {
  const { p, f, u } = her, s = her.size ?? 1, near = root.pts.filter((o) => Math.hypot(o.x - p[0], o.y - p[1]) < NEAR), out = [];
  if (near.length) BODY.forEach(([a, b], n) => {
    const g = [0, 1, 2].map((k) => p[k] + s * (a * f[k] + b * u[k])), d = [lens.x - g[0], lens.y - g[1], lens.z - g[2]], far = Math.hypot(...d);
    if (near.some((o) => {
      const e = [(o.x - g[0]) / o.r, (o.y - g[1]) / o.r, (o.z - g[2]) / o.w], q = [d[0] / far / o.r, d[1] / far / o.r, d[2] / far / o.w], t = (e[0] * q[0] + e[1] * q[1] + e[2] * q[2]) / (q[0] ** 2 + q[1] ** 2 + q[2] ** 2);
      return t > 0.05 && t < far && Math.hypot(e[0] - t * q[0], e[1] - t * q[1], e[2] - t * q[2]) < 1;
    })) out.push(n);
  });
  return out;
}

export const carries = (root, { p, f, u, size: s = 1 }) => root.pts.some((o) => o.w > 0.3 && Math.abs(o.z - p[2]) < o.w + 0.5 * s && Math.abs(dot(o, p, f)) < 1.2 * s && Math.abs(dot(o, p, u)) < 0.4);







export function going(list, her, lens, others = []) {
  const own = new Map(list.map((o) => [o, covers(o, her, lens)])), stem = (o) => [o, ...o.on.flatMap(stem)], hid = new Set(), stay = new Set(), held = new Set();
  const all = list.map((o) => { const with_ = stem(o); return { with_, by: [...new Set(with_.flatMap((q) => own.get(q)))], bears: carries(o, her), under: [her, ...others].filter((a) => carries(o, a)), gone: with_.some((q) => q.gone > 0) }; })
    .sort((a, b) => a.gone - b.gone || b.bears - a.bears || a.by.length - b.by.length);
  all.forEach(({ with_, by, bears, under, gone }) => {
    const little = hid.size + by.filter((n) => !hid.has(n)).length <= SPARE;
    const floor = bears && !held.has(her) && by.length <= (gone ? BACK_HID : MOST_HID); 
    if (!(floor || (gone ? little && under.some((a) => !held.has(a)) : little || !by.length))) return;
    for (const a of under) held.add(a); for (const q of with_) { stay.add(q); for (const n of own.get(q)) hid.add(n); }
  });
  return new Set(list.filter((o) => !stay.has(o)));
}
