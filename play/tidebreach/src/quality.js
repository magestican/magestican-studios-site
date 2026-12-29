




export const TIER_ABOVE_MS = Object.freeze({ high: 21, medium: 40 });
export const SETTINGS = Object.freeze({
  high: Object.freeze({ pixelRatio: 2, effects: 1, shadows: true, picture: 2 }),
  medium: Object.freeze({ pixelRatio: 1.25, effects: 0.6, shadows: true, picture: 1 }),
  low: Object.freeze({ pixelRatio: 1, effects: 0.35, shadows: false, picture: 0 }),
});
export const MEASURE_MS = 2000;
export const MEASURE_MIN_FRAMES = 20;

export function tierFor(ms) {
  if (!(ms > TIER_ABOVE_MS.high)) return 'high';
  return ms <= TIER_ABOVE_MS.medium ? 'medium' : 'low';
}


export function decideTier(samples, n, elapsedMs) {
  if (n < MEASURE_MIN_FRAMES || elapsedMs < MEASURE_MS) return null;
  const sorted = samples.slice(0, n).filter((x) => x > 0).sort((a, b) => a - b);
  const median = sorted[sorted.length >> 1] || 0;
  return { tier: tierFor(median), median };
}
