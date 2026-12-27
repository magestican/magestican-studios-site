



import { LEAVES } from '../sim/species.js';

export const STALK = 0.6; 
const BASE = -0.88, LONG = 1.84;

const SHAPE = {
  bramble: (t) => 0.58 * Math.sin(Math.PI * t ** 0.75) ** 0.8,
  rose: (t) => 0.67 * Math.sin(Math.PI * t ** 0.85) ** 0.7,
  oak: (t) => 0.55 * Math.sin(Math.PI * t ** 1.25) ** 0.6,
  petal: (t) => 0.68 * Math.sin(Math.PI * t ** 1.25) ** 0.72,
  mint: (t) => 0.55 * Math.sin(Math.PI * t ** 0.8) ** 0.7,
  orange: (t) => LONG * Math.sqrt(t * (1 - t)), 
};
export const leafWidth = (kind, t) => (t <= 0 || t >= 1 ? 0 : SHAPE[kind](t));

export const unitOf = (kind) => (1.7 * LEAVES[kind].size) / LONG;
export const heightAt = (kind, x) => STALK + (x - BASE) * unitOf(kind);

export const widthAt = (kind, y) => Math.max(0.07, leafWidth(kind, (y - STALK) / (LONG * unitOf(kind))) * unitOf(kind));

export const bowAt = (x, y) => 0.07 * x * x + 0.013 * y * y;
export const bowSlope = [0.14, 0.026]; 


export function biteSpots(pieces, inside) {
  
  const pts = [];
  for (let x = -1; x <= 1; x += 0.08) for (let y = -1; y <= 1; y += 0.08) if (inside(x, y)) pts.push({ x, y, d: Infinity });
  const blade = []; 
  for (let x = -0.88; x <= 1; x += 0.04) for (let y = -0.92; y <= 0.92; y += 0.04) if (inside(x, y)) blade.push({ x, y });
  if (!pts.length) return { spots: [], blade, r: 0 };
  const spots = [];
  let next = pts.reduce((a, b) => (Math.hypot(b.x, b.y) > Math.hypot(a.x, a.y) ? b : a));
  while (spots.length < pieces) {
    spots.push({ x: next.x, y: next.y });
    for (const p of pts) p.d = Math.min(p.d, Math.hypot(p.x - next.x, p.y - next.y));
    next = pts.reduce((a, b) => (b.d > a.d ? b : a));
  }
  return { spots, blade, r: Math.max(...pts.map((p) => p.d)) + 0.05 };
}



export function nextBite({ spots, blade, r }, gone, side) {
  const eaten = [...gone].map((i) => spots[i]);
  let high = null;
  for (const p of blade) if ((!high || p.x + 0.1 * side * p.y > high.x + 0.1 * side * high.y) && eaten.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > r)) high = p;
  const by = spots.map((s, i) => ({ i, v: s.x + 0.35 * side * s.y + (high && Math.hypot(s.x - high.x, s.y - high.y) <= r ? 9 : 0) })).filter((b) => !gone.has(b.i)).sort((a, b) => b.v - a.v);
  if (!by.length) return -1;
  const left = blade.filter((p) => eaten.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > r));
  let best = by[0].i, least = Infinity;
  for (const { i } of by.slice(0, 4)) { 
    const n = loose(left.filter((p) => Math.hypot(spots[i].x - p.x, spots[i].y - p.y) > r));
    if (n < least) { least = n; best = i; }
    if (n < 3) break;
  }
  return best;
}
const cell = (p) => Math.round((p.x + 1) * 25) * 100 + Math.round((p.y + 1) * 25);

export function loose(points) {
  if (!points.length) return 0;
  const todo = new Set(points.map(cell)), way = [cell(points.reduce((a, b) => (b.x < a.x ? b : a)))];
  todo.delete(way[0]);
  while (way.length) { const at = way.pop(); for (const d of [1, -1, 100, -100, 101, 99, -99, -101]) if (todo.delete(at + d)) way.push(at + d); }
  return todo.size;
}
const ROWS = 48;


export function rims(kind, spots, gone, r) {
  const eaten = [...gone].map((i) => spots[i]), u = unitOf(kind), there = (x, y) => eaten.every((s) => Math.hypot(s.x - x, s.y - y) > r);
  return [-1, 1].map((side) => {
    const w = new Array(ROWS + 1).fill(0);
    let top = STALK;
    for (let i = 0; i <= ROWS; i++) {
      const x = BASE + (LONG * i) / ROWS;
      let y = leafWidth(kind, i / ROWS);
      while (y > 0 && !there(x, y * side)) y -= 0.02;
      if (!there(x, Math.max(0, y) * side)) break;
      w[i] = Math.max(0, y) * u; top = heightAt(kind, x);
    }
    return { top, w, unit: u };
  });
}

export function rimAt({ w, unit }, h) {
  const t = Math.max(0, Math.min(ROWS, ((h - STALK) / (LONG * unit)) * ROWS)), i = Math.min(ROWS - 1, Math.floor(t));
  return Math.max(0.07, w[i] + (w[i + 1] - w[i]) * (t - i));
}
