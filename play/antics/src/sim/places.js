
import { pathBetween, roomId, WALK_Z } from './home.js';
import { rand } from './moves.js';

export const FIRST = roomId(0, 0, 'a');
export const gardenRooms = (c) => c.rooms.map((id) => c.home.room(id)).filter((r) => r.kind === 'garden');
export const wasteRooms = (c) => c.rooms.filter((id) => c.home.room(id).kind === 'waste');
export const spotIn = (c, r) => ({ x: r.x + (rand(c) * 2 - 1) * r.hw * 0.9, z: (rand(c) * 2 - 1) * (WALK_Z - 0.2) });


export function aGarden(c, rooms = gardenRooms(c)) {
  if (rooms.length === 1) return rooms[0];
  const load = new Map(rooms.map((r) => [r.id, 0]));
  for (const a of c.ants) if (a.zone === 'nest') { const id = load.has(a.goal) ? a.goal : a.room; if (load.has(id)) load.set(id, load.get(id) + 1); }
  const full = (r) => load.get(r.id) / r.ants, pick = () => rooms[Math.floor(rand(c) * rooms.length)], p = pick(), q = pick();
  return full(q) < full(p) ? q : p;
}

export const openMouths = (c) => c.home.mouths.filter((m) => pathBetween(c.home, m.id, FIRST, c.rooms));
export const nearestMouth = (c, x) => openMouths(c).reduce((p, m) => (p && Math.abs(p.x - x) <= Math.abs(m.x - x) ? p : m), null);


export function gardensBy(c, m) {
  const h = c.home, key = `${m.id}|${c.rooms.length}|${c.ways.length}`, kept = h.by ??= new Map();
  if (!kept.has(key)) kept.set(key, gardenRooms(c).map((r) => ({ r, len: pathBetween(h, m.id, r.id, c.rooms)?.len ?? Infinity })).sort((p, q) => p.len - q.len).slice(0, 3).map((o) => o.r));
  return kept.get(key);
}
const TRAIL = 18; 


export function trailMouth(c, x) {
  const far = (m) => Math.abs(m.x - x), long = (m) => far(m) >= TRAIL;
  return openMouths(c).reduce((p, m) => (long(p) !== long(m) ? (long(m) ? m : p) : (far(m) < far(p)) === long(m) ? m : p));
}

export const doorRooms = (c) => gardenRooms(c).filter((r) => c.home.edgesAt(r.id).some((e) => e.a.startsWith('mouth')));
