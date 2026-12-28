

import { STONES, detour, nearWay } from './world.js';
import { HER, LOST, wanted } from './sea.js';
import { nearestFind } from './finds.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (list, d) => list.reduce((best, p) => (!best || far(p, d) < far(best, d) ? p : best), null);



export function aim(g) {
  if (g.phase === 'seek' && g.friend) return { kind: 'friend', id: g.who.id, x: g.friend.x, y: g.friend.y };
  if (g.phase === 'count') { const p = nearest(wanted(g), g.d); return p && { kind: 'light', colour: p.colour, x: p.x, y: p.y }; }
  const secret = (none) => { const f = nearestFind(none, g.d); return f && { ...f, find: f.kind, kind: 'find' }; };
  if (g.phase === 'roam') return g.still > LOST ? secret(g.open) : null;
  if (g.phase !== 'free') return null;
  const s = nearest(STONES.map((s, i) => ({ kind: 'stone', i, x: nearWay(s.x, g.d.x), y: s.y })).filter((s) => !g.stones.has(s.i)).concat(secret(g.found) || []), g.d);
  return s || { kind: 'leap', x: g.d.x + 240, y: 160 };
}


export function route(from, to) {
  const way = [{ x: from.x, y: from.y }];
  for (let i = 0; i < 6; i++) { const c = detour(way[way.length - 1], to, HER); if (!c) break; way.push(c); }
  way.push({ x: to.x, y: to.y }); return way;
}


export const GAP = 74, FIRST = 170, LAST = 90, MOST = 7;
export function arrows(way, run) {
  const all = way.reduce((n, p, i) => n + (i ? far(p, way[i - 1]) : 0), 0), end = Math.min(all - LAST, FIRST + GAP * MOST), out = [];
  let s = FIRST + ((run % GAP) + GAP) % GAP, gone = 0;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], long = far(a, b); if (long < 1) continue;
    for (; s < gone + long && s < end; s += GAP) {
      const u = (s - gone) / long, fade = Math.min(1, (s - FIRST) / 50, (end - s) / 60) * (1 - .55 * (s - FIRST) / (GAP * MOST));
      out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: Math.atan2(b.y - a.y, b.x - a.x), fade });
    }
    gone += long;
  }
  return out;
}



export function edge(p, from, box, seen = box) {
  if (p.x >= seen[0] && p.x <= seen[2] && p.y >= seen[1] && p.y <= seen[3]) return null; const [l, t, r, b] = box;
  const o = { x: Math.max(l, Math.min(r, from.x)), y: Math.max(t, Math.min(b, from.y)) }, dx = p.x - o.x, dy = p.y - o.y;
  const k = Math.min(1, dx > 0 ? (r - o.x) / dx : dx < 0 ? (l - o.x) / dx : 1, dy > 0 ? (b - o.y) / dy : dy < 0 ? (t - o.y) / dy : 1);
  return { x: o.x + dx * k, y: o.y + dy * k, a: Math.atan2(dy, dx) };
}


export function aside(at, body, room, [, t, , b]) {
  const hit = body.filter((p) => Math.abs(p.x - at.x) < room); if (!hit.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < room)) return 0;
  const reach = hit.map((p) => ({ y: p.y, h: Math.sqrt(room ** 2 - (p.x - at.x) ** 2) })), up = Math.min(...reach.map((q) => q.y - q.h)), down = Math.max(...reach.map((q) => q.y + q.h));
  return (up >= t ? up : down <= b ? down : at.y) - at.y;
}


export const body = (d) => [[-118, 0], [-59, 0], [0, 0], [59, 0], [118, 0], [-128, -42], [-128, 42]].map(([x, y]) => ({ x: d.x + Math.cos(d.a) * x - Math.sin(d.a) * y, y: d.y + Math.sin(d.a) * x + Math.cos(d.a) * y }));



export const NOSE = 150;
export function beside(x, her, friend, rx, half) {
  const hold = (v, at, room) => Math.max(at - room, Math.min(at + room, v));
  return hold(hold(x, friend, Math.max(0, half - rx)), her, Math.max(0, half - NOSE));
}
