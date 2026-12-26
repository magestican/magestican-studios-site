










import { FIELD_W, EMBER_R } from './sim.js';

export const DRAG_GAIN = 1.4;
export const TAP_SLOP = 12; 

const inField = (x) => Math.max(EMBER_R, Math.min(FIELD_W - EMBER_R, x));


export function createSteer() {
  let id = null; 
  let last = 0;
  let target = null;
  return {
    down(pointer, x, emberX) {
      if (id != null) return;
      id = pointer;
      last = x;
      target = inField(emberX);
    },
    move(pointer, x) {
      if (pointer !== id) return;
      
      if (target != null) target = inField(target + (x - last) * DRAG_GAIN);
      last = x;
    },
    up(pointer) { if (pointer === id) id = null; },
    point(x) { target = inField(x); },
    read(axis) {
      if (axis) target = null;
      return { axis, target };
    },
    clear() { id = null; target = null; },
  };
}
