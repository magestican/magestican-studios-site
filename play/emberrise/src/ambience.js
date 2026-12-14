












export const AMBIENT_MAX = 30;
export const FLICKER_MAX_HZ = 2;



export const PLACES = {
  flues: {
    motes: [
      { kind: 'smoke', n: 10, vy: -26, vx: 6, size: [18, 34], color: [120, 100, 92], alpha: 0.16 },
      { kind: 'soot', n: 12, vy: 70, vx: 10, size: [2, 4], color: [40, 28, 24], alpha: 0.7 },
    ],
    glow: { hz: 1.3, depth: 0.1, color: [255, 160, 70] },
  },
  bells: {
    motes: [
      { kind: 'dust', n: 18, vy: 22, vx: 4, size: [1.5, 3], color: [190, 210, 255], alpha: 0.35 },
      { kind: 'feather', n: 3, vy: 30, vx: 14, size: [4, 7], color: [200, 205, 220], alpha: 0.4 },
    ],
    glow: { hz: 0.4, depth: 0.06, color: [150, 180, 255] },
  },
  spire: {
    motes: [
      { kind: 'grit', n: 16, vy: 110, vx: -8, size: [2, 4], color: [120, 90, 96], alpha: 0.6 },
      { kind: 'glint', n: 8, vy: 90, vx: 6, size: [1.5, 2.5], color: [255, 190, 150], alpha: 0.55 },
    ],
    glow: { hz: 0.8, depth: 0.1, color: [255, 90, 70] },
  },
  summit: {
    motes: [
      { kind: 'wisp', n: 9, vy: 60, vx: 0, size: [30, 60], color: [255, 230, 240], alpha: 0.12 },
    ],
    glow: { hz: 0.25, depth: 0.08, color: [255, 210, 120] },
  },
};

export const placeOf = (climbId) => PLACES[climbId] || PLACES.flues;


export function moteCount(climbId) {
  const n = placeOf(climbId).motes.reduce((a, m) => a + m.n, 0);
  return Math.min(AMBIENT_MAX, n);
}


export function glowAt(climbId, t, reducedMotion = false) {
  const g = placeOf(climbId).glow;
  if (reducedMotion) return 1;
  const hz = Math.min(g.hz, FLICKER_MAX_HZ);
  const depth = Math.min(g.depth, 0.1);
  return 1 - depth * 0.5 * (1 - Math.cos(t * hz * Math.PI * 2));
}


function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; };
}

export function createAmbience(climbId, w, h, seed = 7) {
  const r = rng(seed);
  const list = [];
  let left = AMBIENT_MAX;
  for (const m of placeOf(climbId).motes) {
    for (let i = 0; i < m.n && left > 0; i++, left--) {
      list.push({
        kind: m.kind, color: m.color, alpha: m.alpha,
        x: r() * w, y: r() * h,
        vx: m.vx * (0.5 + r()), vy: m.vy * (0.6 + r() * 0.8),
        size: m.size[0] + r() * (m.size[1] - m.size[0]),
        sway: r() * Math.PI * 2,
      });
    }
  }
  return { climbId, w, h, list };
}


export function stepAmbience(a, dt, reducedMotion = false) {
  if (reducedMotion) return a;
  for (const p of a.list) {
    p.sway += dt;
    p.x += (p.vx + Math.sin(p.sway) * 6) * dt;
    p.y += p.vy * dt;
    if (p.y < -p.size * 2) p.y = a.h + p.size;
    if (p.y > a.h + p.size * 2) p.y = -p.size;
    if (p.x < -p.size * 2) p.x = a.w + p.size;
    if (p.x > a.w + p.size * 2) p.x = -p.size;
  }
  return a;
}
