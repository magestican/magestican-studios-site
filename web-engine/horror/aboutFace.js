












import { BACK_OFF, clearShot } from './backOff.js';
import { outranks } from './shotLine.js';
import { wrapAngle, yawFor } from './moveFrame.js';

export const ABOUT = Object.freeze({
  reach: 7,        
  after: 0.4,      
});


export function atHisBack({ level, player, target, animals, firing, sinceShot, dx = 0, dz = 0, range = Infinity }) {
  if (player.dead || player.struggle || !(firing || sinceShot < ABOUT.after)) return null;
  let best = null; let near = Math.min(ABOUT.reach, range);
  const m = Math.hypot(dx, dz);
  for (const b of animals) {
    if (!b.alive || b.entering || b.apparition || b.kind === 'horse') continue;
    const x = b.x - player.x; const z = b.z - player.z; const d = Math.hypot(x, z);
    if (!(d > 1e-6) || d > near) continue;
    
    if (!outranks(b, target, player)) continue;
    if (m > 1e-6 && (dx * x + dz * z) / (m * d) > BACK_OFF.enter) continue;
    if (!clearShot(level, player, b)) continue;
    near = d; best = b;
  }
  return best;
}






export const SQUARE = Object.freeze({ start: 0.12, done: 0.03 });






export const WAIST = Object.freeze({ most: 1.25, rate: 9 });
export function waistTo(was, player, at, dt) {
  if (at === undefined) return was;
  const off = at ? wrapAngle(yawFor(at.x - player.x, at.z - player.z) - player.yaw) : 0;
  
  const to = Math.abs(off) > WAIST.most * 1.3 ? 0 : Math.max(-WAIST.most, Math.min(WAIST.most, off));
  return was + (to - was) * (1 - Math.exp(-WAIST.rate * dt));
}






export const layGun = (gun, pitch, roll = 0) => gun.rotation.set(0, pitch, roll);





export const WARY = Object.freeze({ reach: 14 });   
export function waryOf(player, beast) {
  if (!beast || !beast.alive) return null;
  const x = beast.x - player.x; const z = beast.z - player.z;
  return Math.hypot(x, z) < WARY.reach && Math.abs(wrapAngle(yawFor(x, z) - player.yaw)) < WAIST.most * 1.3 ? beast : null;
}






export const SIDE_ON = Object.freeze({ from: 0.15, full: 0.5, rate: 7, over: 0.4 });
export function sideOnTo(was, { up, upright, side, over = 0 }, dt) {
  const share = (v) => Math.max(0, Math.min(1, v));
  const to = up && upright ? share((side - SIDE_ON.from) / (SIDE_ON.full - SIDE_ON.from)) * share(1 - over / SIDE_ON.over) : 0;
  return was + (to - was) * (1 - Math.exp(-SIDE_ON.rate * dt));
}

export function squaresUp(was, player, target, still) {
  if (!still || !target || !target.alive) return false;
  const off = wrapAngle(yawFor(target.x - player.x, target.z - player.z) - player.yaw);
  return Math.abs(off) > (was ? SQUARE.done : SQUARE.start);
}
