
import { pathBetween, WALK_Z } from './home.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function rand(c) { 
  c.rng = (c.rng + 0x6d2b79f5) >>> 0;
  let x = c.rng;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export const emit = (c, type, data = {}) => { if (c.events.length < (type === 'act' ? 100 : 200)) c.events.push({ type, ...data }); };

export const turn = (h, to, k) => h + Math.atan2(Math.sin(to - h), Math.cos(to - h)) * k;


export function sendTo(c, a, place) {
  const path = pathBetween(c.home, a.room, place, c.rooms);
  if (path) Object.assign(a, { path, s: 0, hint: 0, onPath: false, goal: place, state: 'walk' });
  return !!path;
}
export function overFloor(a, x, z, d) {
  const dx = x - a.x, dz = z - a.z, left = Math.hypot(dx, dz);
  if (left <= d || left < 0.2) return true;
  a.h = turn(a.h, Math.atan2(dz, dx), 0.25);
  a.x += (dx / left) * d; a.z += (dz / left) * d;
  return false;
}
export const stroll = (a, x, z, wait) => { Object.assign(a, { gx: x, gz: clamp(z, -WALK_Z, WALK_Z), state: 'stroll', wait }); };
