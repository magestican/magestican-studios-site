









import { COLLAPSE } from './horseCollapse.js';

export const LANDING = Object.freeze({
  life: 3.6,           
  maxDust: 40,
  maxChips: 14,
  gravity: 8.87,       
  
  
  
  
  
  missed: Object.freeze({ after: 0, dust: 30, hide: 0, chips: 14, from: [0.6, 0.95], reach: [0.9, 2.2], alpha: 0.8 }),
  crushed: Object.freeze({ after: COLLAPSE.fall, dust: 30, hide: 8, chips: 6, from: [0.9, 1.4], reach: [0.8, 2.0], alpha: 0.75 }),
});


const rng = (seed) => {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};






export function rockBurst({ x, z, kind = 'missed', radius = 0.95, wall = Infinity, back = 1.5, calm = false, seed = 1 }) {
  const k = LANDING[kind];
  if (calm) return { after: k.after, dust: [], chips: [] };
  const r = rng(seed);
  const span = (a, b) => a + (b - a) * r();
  const round = (i, n) => { const a = ((i + r() * 0.8) / n) * Math.PI * 2; return { dx: Math.cos(a), dz: Math.sin(a) }; };
  const dust = [];
  const chips = [];
  for (let i = 0; i < k.dust; i += 1) {
    dust.push({
      x, z, wall, ...round(i, k.dust),
      from: radius * span(...k.from), reach: span(...k.reach),
      y: span(0.1, 0.35), rise: span(0.15, 1.0),
      size: span(0.55, 0.9), grow: span(1.1, 1.9), after: k.after,
      alpha: k.alpha * span(0.6, 1), life: span(0.55, 1) * (LANDING.life - k.after),
    });
  }
  
  for (let i = 0; i < k.hide; i += 1) {
    dust.push({
      x, z, wall, ...round(i, k.hide),
      from: radius * 0.5, reach: span(0.4, 0.9), y: back + span(-0.1, 0.15), rise: -0.5,
      size: span(0.3, 0.45), grow: span(0.5, 0.9), after: 0, alpha: 0.6, life: span(0.6, 1),
    });
  }
  for (let i = 0; i < k.chips; i += 1) {
    const size = 0.07 + 0.17 * r() * r();
    const up = span(2.2, 3.6);
    const y0 = size * 0.5 + 0.06;
    const rest = size * 0.35;   
    chips.push({
      x, z, wall, ...round(i, k.chips),
      from: radius * 0.9, size, up, y0, rest, after: k.after, out: span(1.0, 2.6),
      down: (up + Math.sqrt(up * up + 2 * LANDING.gravity * (y0 - rest))) / LANDING.gravity,
      spin: [span(-9, 9), span(-9, 9)], turn: r() * Math.PI * 2,
    });
  }
  return { after: k.after, dust, chips };
}

const inHall = (x, wall, pad) => Math.max(pad - wall, Math.min(wall - pad, x));


export function dustAt(d, since) {
  const t = Math.max(0, since - d.after);
  const run = d.from + d.reach * (1 - Math.exp(-3.4 * t));
  const u = Math.min(1, t / d.life);
  return {
    x: inHall(d.x + d.dx * run, d.wall, 0.15),
    y: d.y + d.rise * (1 - Math.exp(-1.4 * t)),
    z: d.z + d.dz * run,
    size: d.size + d.grow * (1 - Math.exp(-2.2 * t)),
    alpha: since < d.after ? 0 : d.alpha * Math.min(1, 0.4 + t / 0.08) * (1 - u) ** 1.4,
  };
}


export function chipAt(c, since) {
  const t = Math.max(0, since - c.after);
  const air = Math.min(t, c.down);
  const scrape = 0.12 * c.out * (1 - Math.exp(-9 * Math.min(1, Math.max(0, t - c.down))));
  const run = c.from + c.out * air + scrape;
  return {
    x: inHall(c.x + c.dx * run, c.wall, 0.12),
    y: t >= c.down ? c.rest : c.y0 + c.up * t - 0.5 * LANDING.gravity * t * t,
    z: c.z + c.dz * run,
    shown: since >= c.after,
    rx: c.spin[0] * air, ry: c.turn, rz: c.spin[1] * air,
  };
}
