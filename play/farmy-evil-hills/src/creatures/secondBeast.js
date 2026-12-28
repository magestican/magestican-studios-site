






export const SECOND = 10;


export function secondBeast(birds, target, him, within = SECOND) {
  if (!target) return null;
  let best = null; let far = within;
  for (const b of birds) {
    if (b === target || !b.alive) continue;
    const d = Math.hypot(b.x - him.x, b.z - him.z);
    if (d < far) { far = d; best = b; }
  }
  return best && { x: best.x, z: best.z, kind: best.kind };
}


export const CLIMB = 2.5;






export function lensToGun(was, up, target, him, near = CLIMB) {
  if (!up) return false;
  return was || !(target && target.entering && Math.hypot(target.x - him.x, target.z - him.z) < near);
}
