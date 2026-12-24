












import { BACK_OFF, clearShot } from './backOff.js';
import { outranks } from './shotLine.js';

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
