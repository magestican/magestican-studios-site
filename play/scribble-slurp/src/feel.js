







import { GULP_SEC } from '../../../web-engine/scribble/match.js';





export const MIN_BODY_PX = 30;
export const BODY_K = 0.7;
export const PRESS_SEC = 0.3;
export const DROP_SEC = 0.35;


export function fxUnder(f) {
  return f.kind === 'drop';
}






export function bodyRadius(pageR, viewS, grow, scale, size = 1) {
  return Math.max(pageR * viewS * grow * BODY_K, MIN_BODY_PX / 2) * scale * size;
}


export function lungePulse(t) {
  if (!(t > 0) || t >= GULP_SEC) return 1;
  const q = t / GULP_SEC;
  return 1 + 0.25 * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q * 0.5);
}


export function pickDrops(hits, max = 6) {
  const out = [];
  if (!hits?.length) return out;
  const per = Math.max(1, Math.floor(max / hits.length));
  for (const h of hits) {
    const n = Math.min(per, h.cells.length);
    for (let k = 0; k < n && out.length < max; k++) out.push({ seat: h.seat, i: h.cells[Math.floor((k * h.cells.length) / n)] });
  }
  return out;
}
