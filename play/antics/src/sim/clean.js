


import { MODULE } from './home.js';
import { emit } from './moves.js';
import { begin, free } from './social.js';
import { gathered } from './warm.js';
import { breathe } from './year.js';

export const FOG = { first: 1020, every: 3600, visit: 300, alone: 100, stroke: 4, tap: 7.5, enough: 0.5 };


export const WITHERS = 300; 
const COLS = 18, ROWS = 14;


const cell = (f, i) => ({ x: f.x0 + ((i % COLS) + 0.5) * (MODULE.w / COLS), y: f.y0 - (Math.floor(i / COLS) + 0.5) * (MODULE.h / ROWS) });
export function beginFog(c) {
  if (c.fog || c.trouble || c.rain || c.flight || (c.warm && c.brood.length && !gathered(c))) return null; 
  const homes = c.modules.filter(([col, row]) => c.rooms.some((id) => id.startsWith(`${col}.${row}`))), [col, row] = homes[c.fogs % homes.length]; 
  c.fogs++; c.fogIn = FOG.every;
  c.fog = { n: c.fogs, x0: (col - 0.5) * MODULE.w, y0: -row * MODULE.h, age: 0, wiped: Array(COLS * ROWS).fill(false), strokes: [], helped: false };
  emit(c, 'fog');
  return c.fog;
}

export const fogSpot = (c) => c.fog && { x: c.fog.x0 + MODULE.w / 2, y: c.fog.y0 - MODULE.h / 2, z: MODULE.d / 2, size: 5 };

export function foggy(c, x, y) {
  const f = c.fog;
  if (!f) return false;
  const i = Math.floor(((x - f.x0) / MODULE.w) * COLS), j = Math.floor(((f.y0 - y) / MODULE.h) * ROWS);
  return i >= 0 && i < COLS && j >= 0 && j < ROWS && !f.wiped[j * COLS + i];
}

export const onPane = (c, x, y) => !!c.fog && x >= c.fog.x0 && x < c.fog.x0 + MODULE.w && y <= c.fog.y0 && y > c.fog.y0 - MODULE.h;

export function wipe(c, x, y, r = FOG.stroke) {
  const f = c.fog;
  if (!f) return false;
  f.helped = true; f.strokes.push({ x, y, r });
  f.wiped = f.wiped.map((was, i) => { const p = cell(f, i); return was || Math.hypot(p.x - x, p.y - y) < r; });
  let near = 2;
  for (const a of c.ants) { 
    if (!near) break;
    if (a.zone !== 'nest' || a.path || a.load || a.carry || a.call || a.digs || !free(a) || a.smelt > c.t || Math.hypot(a.x - x, a.y - y) > r + 2) continue;
    a.smelt = c.t + 6; begin(c, a, 'sniff'); near--;
  }
  if (f.wiped.filter(Boolean).length < f.wiped.length * FOG.enough) return false;
  c.fog = null; breathe(c); emit(c, 'clear', { helped: true });
  return true;
}

const refused = (c, l) => c.refused.includes(l.kind) && l.left > 0 && !c.ants.some((a) => a.leaf === l.id);

export const withered = (l) => Math.min(1, (l.dry ?? 0) / WITHERS);
export const oldLeaves = (c) => c.leaves.filter((l) => l.dry >= WITHERS);
function wither(c, dt) { for (const l of c.leaves) if (refused(c, l)) l.dry = Math.min(WITHERS, (l.dry ?? 0) + dt); }

export function liftOut(c, id) {
  const l = oldLeaves(c).find((o) => o.id === id);
  if (!l || c.ants.some((a) => a.leaf === id)) return null;
  c.leaves.splice(c.leaves.indexOf(l), 1);
  emit(c, 'lifted', { id });
  return l;
}


export function clean(c) {
  wither(c, 1);
  if (c.fog) { 
    if (++c.fog.age > FOG.alone + (c.fog.helped ? 30 : 0)) { c.fog = null; breathe(c); emit(c, 'clear', { helped: false }); }
    return;
  }
  if ((c.fogIn -= 1) <= 0) beginFog(c);
}

export function cleanAway(c, seconds) { wither(c, seconds); c.fogIn = Math.max(FOG.visit, c.fogIn - seconds); }
