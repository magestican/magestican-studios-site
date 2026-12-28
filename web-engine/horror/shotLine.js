










import { AIM_LATCH } from './aimLatch.js';
import { clearShot } from './backOff.js';

export const THREAT = Object.freeze({
  reach: 7,        
  nearer: 1.5,     
  heard: 8,        
});

const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const awake = (b) => !!b.anim && b.anim.state !== 'dormant';




export const ASLEEP_FAR = 11;
export const farAsleep = (b, d) => d > ASLEEP_FAR && !awake(b);


export function outranks(b, target, player) {
  if (!target) return true;
  if (b === target || !awake(b) || far(b, player) > THREAT.reach) return false;
  return !awake(target) || far(b, player) + THREAT.nearer <= far(target, player);
}






export const CLOSE = 3;   
export const comesAtHim = (b, player) => !!b.alive && !b.apparition && far(b, player) <= CLOSE && (b.entering ? !!b.mesh?.visible : awake(b));





export const insideWall = (b) => !!b.entering && !!b.mesh && !b.mesh.visible;


export function aimedAt(b, target, { off = 0, targets = 1 } = {}) {
  return !!target && (b === target || (targets > 1 && Math.abs(off) <= AIM_LATCH.acquireArc));
}


export function hearsShot(level, player, b) {
  return !!b.posted && b.alive && !b.entering && !awake(b) && far(b, player) <= THREAT.heard && clearShot(level, player, b);
}







export function boltFrame(b, him) {
  const d = far(b, him) || 1e-6;
  const fx = (him.x - b.x) / d; const fz = (him.z - b.z) / d;
  return (x, y, z) => ({ x: (x - b.x) * fz - (z - b.z) * fx, y, z: (x - b.x) * fx + (z - b.z) * fz });
}
