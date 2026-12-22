








import { clearOfProps, insideLevel, progressAt, routeLength, routePointAt } from './level.js';

export const SPACING = Object.freeze({ apart: 2.6, rest: 9, step: 1.2, lift: 7 });

const inBox = (m, x, z) => x > m.x0 && x < m.x1 && z > m.z0 && z < m.z1;

const nearDoor = (level, p) => {
  const rest = level.rooms.find((m) => m.kind === 'safe');
  return !!rest && Math.hypot(p.x - rest.door.x, p.z - rest.door.z) < SPACING.rest;
};






export function ambushCorner(level, first, n, roll, postAt) {
  const k = first + Math.floor(roll * (n - first));
  if (!nearDoor(level, postAt(k))) return k;
  const free = [];
  for (let i = first; i < n; i += 1) if (!nearDoor(level, postAt(i))) free.push(i);
  return free.length ? free[Math.floor(roll * free.length)] : -1;
}


export function spaceOut(level, list, obstacles = []) {
  const at = list.map((b) => ({ x: b.x, z: b.z }));
  const fixed = list.map((b) => !!b.posted || level.rooms.some((m) => inBox(m, b.x, b.z)));
  const end = routeLength(level) - SPACING.lift;
  const nearRest = (p) => nearDoor(level, p);
  const done = new Set(at.map((_, i) => i).filter((i) => fixed[i]));
  const crowded = (p) => [...done].some((j) => Math.hypot(at[j].x - p.x, at[j].z - p.z) < SPACING.apart);
  const moves = [];
  at.forEach((p, i) => {
    if (fixed[i]) return;
    if (nearRest(p) || crowded(p)) {
      for (let s = progressAt(level, p.x, p.z) + SPACING.step; s <= end; s += SPACING.step) {
        const q = routePointAt(level, s);
        if (nearRest(q) || crowded(q) || !insideLevel(level, q.x, q.z) || !clearOfProps(obstacles, q.x, q.z)) continue;
        at[i] = { x: q.x, z: q.z };
        moves.push({ i, x: q.x, z: q.z });
        break;
      }
    }
    done.add(i);
  });
  return moves;
}
