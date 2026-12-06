







import { STEP } from './constants.js';

export const DOOR = Object.freeze({
  HALF_W: 0.9, 
  WALK: 0.4, 
});





export function stepDoors(s, input) {
  const doors = s.level.doors;
  if (!doors) return false;
  const p = s.player;
  const up = !!input.up;
  const fresh = up && !s.doorUp;
  s.doorUp = up;
  if (p.door) {
    p.door.t += STEP;
    p.vx = 0;
    if (!p.door.swapped && p.door.t >= DOOR.WALK / 2) {
      const to = doors.find((d) => d.id === p.door.to);
      p.x = to.x;
      p.y = to.y;
      p.vy = 0;
      p.lane = to.lane;
      p.door.swapped = true;
      s.events.push({ type: 'door', id: p.door.id, to: to.id, lane: to.lane, x: to.x, y: to.y });
    }
    if (p.door.t >= DOOR.WALK) p.door = null;
    return true;
  }
  if (!fresh || !p.grounded) return false;
  const d = doors.find((d) => Math.abs(p.x - d.x) <= DOOR.HALF_W && Math.abs(p.y - d.y) < 1);
  if (!d) return false;
  p.door = { id: d.id, to: d.to, t: 0, swapped: false };
  p.vx = 0;
  s.events.push({ type: 'doorIn', id: d.id, x: d.x, y: d.y });
  return true;
}
