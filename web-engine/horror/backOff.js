










import { insideLevel } from './level.js';

export const BACK_OFF = Object.freeze({
  enter: -0.35,    
  leave: -0.1,     
  speed: 0.8,      
});






export function throughRoomWall(level, a, b) {
  const dx = b.x - a.x; const dz = b.z - a.z;
  for (const m of level.rooms || []) {
    for (const [wall, from, step, lo, hi, across, slope] of [
      [m.x0, a.x, dx, m.z0, m.z1, a.z, dz], [m.x1, a.x, dx, m.z0, m.z1, a.z, dz],
      [m.z0, a.z, dz, m.x0, m.x1, a.x, dx], [m.z1, a.z, dz, m.x0, m.x1, a.x, dx]]) {
      if ((from - wall) * (from + step - wall) >= 0) continue;   
      const at = across + slope * ((wall - from) / step);
      if (at <= lo || at >= hi) continue;
      const door = from === a.x && step === dx && slope === dz && Math.abs(m.door.x - wall) < 1e-6
        && Math.abs(at - m.door.z) < m.door.w / 2;
      if (!door) return true;
    }
  }
  return false;
}


export function openBetween(level, a, b, step = 0.3) {
  if (throughRoomWall(level, a, b)) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step));
  for (let i = 1; i < n; i += 1) {
    if (!insideLevel(level, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0)) return false;
  }
  return true;
}






export function clearShot(level, a, b, last = 1) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  if (d <= last) return true;
  const k = (d - last) / d;
  return openBetween(level, a, { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
}


export function backsOff(was, { level, player, target, dx, dz, run, firing }) {
  if (!target || !target.alive || (run && !firing)) return false;
  const m = Math.hypot(dx, dz);
  const tx = target.x - player.x; const tz = target.z - player.z; const d = Math.hypot(tx, tz);
  if (!(m > 1e-6) || !(d > 1e-6)) return false;
  if ((dx * tx + dz * tz) / (m * d) > (was ? BACK_OFF.leave : BACK_OFF.enter)) return false;
  return openBetween(level, player, target);
}








export const DOOR_BACK = Object.freeze({ near: 1.7, gone: 2.3, slack: 0.25, out: 0.3, straight: 0.9 });
export function throughDoor(level, player, dx, dz, it = null) {
  const m = Math.hypot(dx, dz); const own = { dx, dz }; const D = DOOR_BACK;
  const share = (v, none, all) => Math.min(1, Math.max(0, (v - none) / (all - none)));
  if (!(m > 1e-6)) return own;
  for (const { door, side, x0, x1, z0, z1 } of level.rooms || []) {
    if (player.x < x0 || player.x > x1 || player.z < z0 || player.z > z1) continue;
    const out = (-dx * side) / m; const deep = (player.x - door.x) * side; const aside = player.z - door.z;
    if (out <= D.out) return own;
    const miss = Math.max(Math.abs(aside), Math.abs(aside + (dz / m) * (deep / out)));
    const away = it ? (dx * (player.x - it.x) + dz * (player.z - it.z)) / (m * Math.max(1e-6, Math.hypot(player.x - it.x, player.z - it.z))) : 0;
    const k = Math.max(share(miss, D.gone, D.near), share(away, D.straight, 0.98)) * share(out, D.out, 0.5) * share(miss, D.slack / 2, D.slack * 1.5);
    if (k === 0) return own;
    const tx = -side * Math.max(0.15, deep);
    const tz = -Math.sign(aside) * Math.max(0, Math.abs(aside) - D.slack); const t = Math.hypot(tx, tz);
    const wx = (dx / m) * (1 - k) + (tx / t) * k; const wz = (dz / m) * (1 - k) + (tz / t) * k; const w = Math.hypot(wx, wz);
    return w > 1e-6 ? { dx: (wx / w) * m, dz: (wz / w) * m } : own;
  }
  return own;
}


export const phaseAfter = (phase, ground, stride) => (((phase + ground / stride) % 1) + 1) % 1;


export function bootLands(prev, now, back = false) {
  const half = (v) => ((v % 0.5) + 0.5) % 0.5;
  if (Math.abs(now - prev) > 0.4) return true;
  return back ? half(now) > half(prev) : half(now) < half(prev);
}
