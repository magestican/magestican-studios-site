

const STEP = 0.78, SLOW = 1 / 42, SPAN = 90, FEWEST = 1;
export function createSharp(dots) { return { most: dots, dots, was: dots, n: 0, sum: 0, before: 0, done: false, skip: 120 }; }

export function frameTook(s, dt) {
  if (s.done || dt > 0.25) return 0; 
  if (s.skip > 0) { s.skip--; return 0; } 
  s.sum += dt; if (++s.n < SPAN) return 0;
  const mean = s.sum / s.n; s.n = s.sum = 0;
  if (s.before) {
    if (mean > s.before * 0.93) { s.done = true; s.dots = s.was; return s.dots; }
    s.before = 0;
  }
  if (mean < SLOW) return 0;
  if (s.dots <= FEWEST) { s.done = true; return 0; }
  s.before = mean; s.was = s.dots; s.dots = Math.max(FEWEST, s.dots * STEP); s.skip = 10;
  return s.dots;
}
