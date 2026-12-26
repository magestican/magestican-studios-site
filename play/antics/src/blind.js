


export const DOWN = 240; 
export const TAKES = 6; 
const DAWN = [5.5, 7], DUSK = [18.5, 20], LATE = 21.5, EARLY = 4; 
const FIRST = 0.35, LAST = 0.85; 

export const createBlind = () => ({ down: false, k: 0, left: 0 });
export function pull(b, down = !b.down) { b.down = down; b.left = down ? DOWN : 0; }

export function tick(b, dt) {
  if (b.down && (b.left -= dt) <= 0) pull(b, false);
  const want = b.down ? 1 : 0, was = b.k;
  b.k = Math.max(0, Math.min(1, b.k + Math.max(-dt / TAKES, Math.min(dt / TAKES, want - b.k))));
  return b.k !== was;
}
const between = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

export function hourWith(b, hour) {
  const { k } = b;
  if (!k || hour >= DUSK[1] || hour < DAWN[0]) return hour;
  if (hour < DAWN[1]) return between(hour, EARLY, k); 
  if (hour >= DUSK[0]) return between(hour, LATE, k);
  if (k < FIRST) return between(hour, DUSK[0], k / FIRST);
  return k < LAST ? between(DUSK[0], DUSK[1], (k - FIRST) / (LAST - FIRST)) : between(DUSK[1], LATE, (k - LAST) / (1 - LAST));
}

export const cloth = (b) => { const t = Math.min(1, b.k / 0.6); return t * t * (3 - 2 * t); };
