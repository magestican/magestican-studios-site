



import { sec, FIELD_W, FIELD_H, FORWARD_DROP } from './data.js';
import { order, place } from './battle.js';

export const LOOK = sec(20);  
export const BEAT = sec(1.2); 
export const COUNT = 3 * BEAT;
export const AGAIN = sec(8);  
export const MOST = sec(75);  
const AHEAD = 14000;          
const DEPTH = 80000;
const EDGE = 24000;
const WIDE = 60000; 


export const openSetup = (look = LOOK) => ({ left: look + COUNT, ready: [], moved: 0 });

export const placing = (b) => !!b.setup && b.setup.left > COUNT;


export function zoneOf(b, cmdId) {
  const c = b.commanders[cmdId]; const up = c.side === 0 ? -1 : 1;
  const mid = c.at || { x: Math.trunc(FIELD_W / 2), y: b.landing[c.side].y + up * FORWARD_DROP };
  const [front, back] = [mid.y + up * AHEAD, mid.y - up * (DEPTH - AHEAD)];
  return {
    x0: c.at ? Math.max(6000, mid.x - WIDE) : EDGE, x1: c.at ? Math.min(FIELD_W - 6000, mid.x + WIDE) : FIELD_W - EDGE,
    y0: Math.max(6000, Math.min(front, back)), y1: Math.min(FIELD_H - 6000, Math.max(front, back)), line: mid.y,
  };
}

export const nearest = (z, x, y) => ({ x: into(x, z.x0, z.x1), y: into(y, z.y0, z.y1) });
const into = (v, a, z) => Math.max(a, Math.min(z, Math.round(v)));


export function putDown(b, cmdId, { ids, x, y }) {
  if (!placing(b)) return 0;
  const c = b.commanders[cmdId]; const z = zoneOf(b, cmdId); const s = b.setup; const { rally } = c;
  b.setup = null; const n = order(b, cmdId, { ids, type: 'go', x: into(x, z.x0, z.x1), y: into(y, z.y0, z.y1) }); b.setup = s; c.rally = rally; 
  for (const u of b.units) {
    if (u.cmd !== cmdId || !ids.includes(u.id) || u.state !== 'field') continue;
    place(b, u, into(u.gx, z.x0, z.x1), into(u.gy, z.y0, z.y1));
    b.events.push({ kind: 'land', id: u.id, x: u.x, y: u.y, side: u.side });
  }
  if (n) { s.moved = 20; s.left = Math.max(s.left, Math.min(COUNT + AGAIN, Math.max(COUNT + 1, COUNT + MOST - b.stood))); s.ready = s.ready.filter((id) => id !== cmdId); }
  return n;
}


export function callReady(b, cmdId) {
  const s = b.setup; if (!placing(b) || s.ready.includes(cmdId)) return 0;
  s.ready.push(cmdId); return 1;
}


export function runSetup(b, settle) {
  const s = b.setup; b.stood += 1; s.left -= 1;
  const people = b.commanders.filter((c) => c.isPlayer); 
  if (s.left > COUNT && people.length && people.every((c) => s.ready.includes(c.id))) s.left = COUNT;
  if (s.moved) { s.moved -= 1; settle(); for (const u of b.units) if (u.state === 'field') { u.gx = u.x; u.gy = u.y; } } 
  if (s.left <= 0) b.setup = null;
}
