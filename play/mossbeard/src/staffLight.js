





import { FLAME } from './staffLight.data.js';
import { SPENDABLE } from './world.js';

const CELL = [285, 440]; 


export const STAFF_STEPS = SPENDABLE;

const clamp01 = (v) => Math.min(1, Math.max(0, v));





export function staffLight(s) {
  const spent = s?.spent?.length ?? 0;
  const back = Math.min(spent, s?.restored ?? 0);
  const warm = clamp01(1 - (spent - back) / STAFF_STEPS);
  const flags = s?.flags ?? [];
  const cold = flags.includes('heard-hush') && !flags.includes('restored') ? clamp01(1 - warm) : 0;
  return { warm, ember: clamp01(1 - warm), cold };
}


export function flameAt(clip, frame) {
  const pts = FLAME[clip] ?? FLAME.idle;
  const [x, y] = pts[Math.min(pts.length - 1, Math.max(0, frame))];
  return [(x / CELL[0]) * 100, (y / CELL[1]) * 100];
}
