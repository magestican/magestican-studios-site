



import { RUN_SPEED } from '../sim/constants.js';

export const smooth = ( a,  b,  v) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

const WAVE = { height: 1.0, k: (2 * Math.PI) / 12, beats: 2 }; 





export function bridgeY({ hill, clock }, b, x, t) {
  const env = smooth(b.x0, b.x0 + 5, x) * (1 - smooth(b.x1 - 5, b.x1, x));
  const turn = (2 * Math.PI * (t - clock.phase)) / (WAVE.beats * clock.beat);
  return hill(x) + env * (0.5 + WAVE.height * Math.sin(WAVE.k * (x - RUN_SPEED * clock.phase) - turn));
}


export const within = (list, x) => list.some((p) => x > p.x0 && x < p.x1);





export function groundAt(map, x, t) {
  if (within(map.pits, x)) return null;
  for (const b of map.bridges) if (x >= b.x0 && x <= b.x1) return bridgeY(map, b, x, t);
  return map.hill(x);
}
