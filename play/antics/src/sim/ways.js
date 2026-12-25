



import { DEN, footLine, isOpen, MODULE, moundOf, openness, reserved, TUNNEL } from './home.js';

const WALL = 1; 
const SLAB = 0.8; 
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


function taken(home, col, row) {
  const x0 = (col - 0.5) * MODULE.w - 4, x1 = x0 + MODULE.w + 8, y1 = -row * MODULE.h + 4, y0 = y1 - MODULE.h - 8;
  const inside = (p) => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1;
  return {
    gardens: home.rooms.filter((r) => r.kind === 'garden' && inside(r)).map((r) => ({ y: r.y, x: moundOf(r).x, hw: moundOf(r).hw })),
    rooms: home.rooms.filter(inside).map((r) => ({ r, k: 1 })),
    tunnels: [...home.edges.filter((e) => e.pts.some(inside)).map((e) => e.pts), ...reserved(home, col, row)].map((pts) => ({ pts, from: 0, to: pts.length })),
  };
}


export function growWay(home, dug, id, rnd, tries = 1200) {
  const pick = (list) => list[Math.floor(rnd() * list.length)], open = (n) => isOpen(home, n, dug);
  const rooms = home.rooms.filter((r) => open(r.id) && r.kind !== 'waste'), near = new Map();
  for (let t = 0; t < tries; t++) {
    const R = pick(rooms), e = pick(home.edgesAt(R.id).filter((q) => (q.way ? q.way.open : open(q.a) && open(q.b))));
    if (!e) continue;
    const [col, row] = home.modules[R.module], run = e.a === R.id ? e.pts : e.pts.slice().reverse(), i = Math.floor(run.length * (0.25 + 0.7 * rnd()));
    if (i < 4 || i > run.length - 3) continue;
    const side = Math.sign(run[3].x - run[0].x) || 1; 
    const key = `${col},${row}`, all = near.get(key) ?? taken(home, col, row);
    near.set(key, all);
    const box = { x0: (col - 0.5) * MODULE.w + 1.3, x1: (col + 0.5) * MODULE.w - 1.3, y0: -(row + 1) * MODULE.h + WALL, y1: -row * MODULE.h - (row ? WALL : 1.3) };
    const start = run.slice(0, i + 1).filter((_, k) => k % 4 === 0 || k === i).map((p) => [p.x, p.y]), to = t % 4 === 3 ? pick(rooms.filter((r) => r.id !== R.id && r.kind !== 'den' && r.module === R.module)) : null;
    const goes = to ? toRoom(run[i], side, to, rnd) : wander(run[i], run[i - 1], side, rnd);
    if (!goes) continue;
    const pts = [...start, ...goes].map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
    const line = footLine(pts, 0, 0, 1), own = to ? { ...all, rooms: all.rooms.filter((q) => q.r !== to) } : all;
    if (!fits(line, run[i], side, own, box, !!to)) continue;
    if (!to && !denFits(line[line.length - 1], all, box)) continue;
    return { id, module: R.module, m: side, from: R.id, ...(to ? { to: to.id } : {}), pts, done: 0, wide: 0, open: false };
  }
  return null;
}


function wander(p, before, side, rnd) {
  const len = 6 + rnd() * 9, slope = (rnd() - 0.55) * 0.7, dive = (rnd() < 0.65 ? -1 : 1) * (0.7 + rnd() * 0.8), away = 1.5 + rnd() * 4, out = [];
  let phi = Math.atan2(p.y - before.y, (p.x - before.x) * side), x = p.x, y = p.y;
  if (Math.abs(phi) > 1.7) return null;
  for (let s = 0; s < len; s++) {
    const want = s > len - 3 ? 0 : s < away ? dive : slope + Math.sin(s * 0.9 + p.x) * 0.2;
    phi += clamp(want - phi, -0.55, 0.55);
    x += Math.cos(phi) * side; y += Math.sin(phi);
    if (s % 2 || s > len - 2) out.push([x, y]);
  }
  out.push([x + side * 1.2, y]);
  return out;
}

function toRoom(p, side, room, rnd) {
  const wall = [room.x - side * (room.hw + 0.5), room.y], floor = [room.x - side * room.hw * 0.72, room.y], far = (wall[0] - p.x) * side;
  if (far < 1.5 || far > 14 || Math.abs(p.y - room.y) > 14) return null;
  const f = 0.3 + rnd() * 0.4;
  return [[p.x + far * f * side, p.y + (room.y - p.y) * (0.2 + rnd() * 0.6)], wall, floor];
}


function fits(line, fork, side, all, box, joins) {
  let at = 0, best = Infinity;
  line.forEach((p, i) => { const d = Math.hypot(p.x - fork.x, p.y - fork.y); if (d < best) { best = d; at = i; } });
  const last = line.length - 1;
  if ((last - at) * 0.4 < 5) return false;
  for (let i = at; i <= last; i++) {
    const p = line[i], x = p.x + p.nx * TUNNEL, y = p.y + p.ny * TUNNEL, s = (i - at) * 0.4, left = joins ? (last - i) * 0.4 : 99;
    if (p.ny < -0.12) return false;
    if (x < box.x0 + TUNNEL || x > box.x1 - TUNNEL || y < box.y0 + TUNNEL || y > box.y1 - TUNNEL) return false;
    if (all.gardens.some((g) => p.y < g.y - 0.3 && Math.hypot(Math.max(0, Math.abs(x - g.x) - g.hw), Math.max(0, g.y - SLAB - y)) < TUNNEL)) return false;
    if (openness(x, y, all, false) < Math.min(TUNNEL + WALL, 0.55 * s - 1.6, 0.55 * left - 1.6)) return false;
  }
  return true;
}
function denFits(end, all, box) {
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI, x = end.x + Math.cos(a) * DEN.hw, y = end.y + Math.sin(a) * DEN.h;
    if (x < box.x0 || x > box.x1 || y > box.y1 || openness(x, y, all, false) < WALL) return false;
  }
  return end.y > box.y0;
}
