







import { EMBER_R } from './sim.js';


export function stageBand(rect, L) {
  const r = EMBER_R * L.scale;
  let top = rect.top + r;
  let bottom = rect.bottom - r;
  if (bottom < top) top = bottom = (rect.top + rect.bottom) / 2;
  return { top, bottom, mid: (top + bottom) / 2 };
}



const FOLLOW = 0.06;


export function attractCam(cam, emberY, L, band) {
  const want = emberY - (L.h - band.mid) / L.scale;
  let c = cam == null ? want : cam + (want - cam) * FOLLOW;
  
  const lo = emberY - (L.h - band.top) / L.scale;
  const hi = emberY - (L.h - band.bottom) / L.scale;
  if (c < lo) c = lo;
  if (c > hi) c = hi;
  return c;
}



export const WARM_S = 4;
export function warmAttract(s, input, stepFn, dt = 1 / 60) {
  for (let i = 0; i < WARM_S / dt && !s.done && !s.failed; i++) stepFn(s, input(s));
  s.events.length = 0;
  return s;
}
