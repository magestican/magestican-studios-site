





import { along, broodAt, freePlace, holeAt, pathBetween, queenAt } from './home.js';
import { FIRST } from './places.js';
import { clamp, emit } from './moves.js';

export const PACE = 3.4; 
export const DIGS_IN = 3; 
const EVERY = 2, YOUNG = 13; 


export function emptied(c) {
  Object.assign(c, { ants: [], brood: [], garden: 0, founding: { put: null, t: 0, laid: 0 } });
  return c;
}
export const waitsForQueen = (c) => !!c.founding && !c.founding.put;


export function putQueen(c, x, y = 0) {
  if (!waitsForQueen(c)) return false;
  const { home } = c;
  Object.assign(c.founding, { put: { x: clamp(x, home.x0 + 2.5, home.x1 - 2.5), y: clamp(y, -1.6, 2.2) }, t: 0 });
  emit(c, 'queen');
  return true;
}


function wayOf(c) {
  const { put } = c.founding, mouth = c.home.mouths.reduce((a, b) => (Math.abs(b.hole.x - put.x) < Math.abs(a.hole.x - put.x) ? b : a));
  const path = pathBetween(c.home, mouth.id, FIRST, c.rooms), end = path.pts.at(-1), q = queenAt(c), hole = holeAt(mouth);
  return { put, path, end, q, hole, over: Math.hypot(hole - put.x, put.y), floor: Math.abs(q.x - end.x) };
}
export const walkOf = (c) => { const w = wayOf(c); return (w.over + w.path.len + w.floor) / PACE; };


export function queenNow(c) {
  const q = queenAt(c), home = { zone: 'nest', x: q.x, y: q.y, z: q.z, h: q.m > 0 ? 0.25 : Math.PI - 0.25, nx: 0, ny: 1 };
  if (!c.founding) return home;
  if (!c.founding.put) return null;
  const w = wayOf(c); let s = c.founding.t * PACE;
  if (s < w.over) { const k = s / w.over; return { zone: 'arena', walks: true, x: w.put.x + (w.hole - w.put.x) * k, y: w.put.y * (1 - k), h: Math.atan2(-w.put.y, w.hole - w.put.x) }; }
  if ((s -= w.over) < w.path.len) { const o = along(w.path, s); return { zone: 'nest', walks: true, path: w.path, onPath: true, s, x: o.x, y: o.y, z: 0, nx: o.nx, ny: o.ny, tx: o.tx, ty: o.ty }; }
  if ((s -= w.path.len) < w.floor) { const k = s / w.floor, to = w.q.x - w.end.x; return { ...home, walks: true, x: w.end.x + to * k, z: w.q.z * k, h: Math.atan2(w.q.z, to) }; }
  return home;
}


function next(c) {
  const { start } = c.species, have = (k) => c.ants.filter((a) => a.caste === k).length / start[k];
  return c.ants.length < 3 || have('minim') <= have('media') ? 'minim' : 'media';
}


function inHerWay(c, id) {
  const [a] = c.ants;
  return c.ants.length < 4 && a?.newborn ? (place) => { const o = broodAt(c.home, { id, place }); return Math.abs(o.x - a.x) < 1.2 && o.z > a.z - 1.6; } : undefined;
}


export function found(c, dt, hatch) {
  const F = c.founding, { start } = c.species, family = start.minim + start.media;
  if (!F.put) return;
  F.t += dt;
  const at = F.t - walkOf(c); if (at < 0) return;
  if (!F.home) { F.home = true; emit(c, 'settled'); }
  c.garden = Math.min(start.garden, start.garden * (at / (DIGS_IN + family * EVERY + YOUNG)));
  while (F.laid < family && at >= DIGS_IN + F.laid * EVERY) { F.laid++; const id = c.nextId++; c.brood.push({ id, place: freePlace(c.brood, id, inHerWay(c, id)), age: 0, span: YOUNG }); emit(c, 'egg'); }
  for (const b of c.brood) b.age += dt / b.span;
  for (let i = c.brood.length - 1; i >= 0; i--) if (c.brood[i].age >= 1) hatch(i, next(c));
  if (c.ants.length < family) return;
  c.garden = start.garden; c.founding = null;
  for (const [, left] of start.brood) { const id = c.nextId++; c.brood.push({ id, place: freePlace(c.brood, id), age: 0, span: left }); } 
  emit(c, 'founded');
}
