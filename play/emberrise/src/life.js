

















import { AMBIENT_MAX, moteCount } from './ambience.js';

export const LANTERN_SETTLE_S = 1.5;
export const BELL_RING_S = 2;
export const CLOUD_CLOSE_S = 2;
const WALL_PARALLAX = 0.6; 
const COURSE = 28;

const PIGEON = { kind: 'pigeon', n: 3, every: [7, 11], speed: 105, size: 7, wave: 5, flap: 7 };
export const LIFE = {
  flues: {
    windows: { density: 0.36, color: [255, 168, 78], dark: [36, 22, 16] },
    lanterns: { share: 0.5, color: [255, 190, 110] },
  },
  bells: {
    ring: { dust: 6, color: [196, 214, 255] },
    birds: { ...PIGEON, color: [92, 104, 138] },
  },
  spire: {
    rubble: { every: [0.9, 1.7], max: 4, color: [168, 100, 98] },
  },
  summit: {
    birds: { kind: 'swift', n: 6, every: [4, 7], speed: 165, size: 6, wave: 22, flap: 11, color: [46, 24, 44] },
    part: { radius: 78 },
  },
  night: {
    windows: { density: 0.3, color: [255, 206, 130], dark: [14, 18, 32] },
    ring: { dust: 5, color: [170, 190, 240] },
    birds: { ...PIGEON, n: 2, color: [70, 78, 112] },
  },
};

export const lifeOf = (id, look) => LIFE[id] || LIFE[look] || LIFE.flues;


export const lifePool = (id, look = id) => Math.max(0, AMBIENT_MAX - moteCount(look));

function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; };
}
const hash = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const between = (r, [a, b]) => a + r() * (b - a);

export function createLife(id, look = id, seed = 11) {
  const cfg = lifeOf(id, look);
  const r = rng(seed);
  const l = {
    id, cfg, pool: lifePool(id, look), seed,
    clock: 0,
    lit: new Map(), 
    kicks: new Map(), 
    rings: new Map(), 
    dust: [], flocks: [], rubble: [],
    ws: [],
    nextFlock: cfg.birds ? between(r, [0.4, 1.6]) : Infinity,
    nextRubble: cfg.rubble ? between(r, [0.2, 0.8]) : Infinity,
    r,
  };
  l.count = () => l.dust.length + l.rubble.length + l.flocks.reduce((a, f) => a + f.birds.length, 0);
  l.snapshot = () => ({
    clock: l.clock, lit: [...l.lit], kicks: [...l.kicks], rings: [...l.rings],
    dust: l.dust, flocks: l.flocks, rubble: l.rubble, nextFlock: l.nextFlock, nextRubble: l.nextRubble,
  });
  return l;
}


export function windowsIn(l, camY, V) {
  const w = l.cfg.windows;
  if (!w) return [];
  const course = COURSE * V.scale;
  const C = camY * WALL_PARALLAX * V.scale;
  const lo = Math.floor((C - course) / course);
  const hi = Math.ceil((V.h + C + course) / course);
  const out = [];
  for (let n = lo; n <= hi; n++) {
    if (hash(n, l.seed) > w.density) continue;
    const left = hash(n, 2) < 0.5;
    const band = 0.05 + 0.08 * hash(n, 3);
    out.push({
      id: n,
      x: left ? V.fieldW * band : V.fieldW * (1 - band),
      y: V.h + C - (n + 0.5) * course,
      left,
      lantern: !!l.cfg.lanterns && hash(n, 4) < l.cfg.lanterns.share,
    });
  }
  return out;
}


export function wakeWindows(l, ws, emberY, t = l.clock) {
  l.ws = ws;
  for (const w of ws) if (w.y > emberY && !l.lit.has(w.id)) l.lit.set(w.id, t);
  return l;
}


export function lanternAngle(k, t, reduced = false) {
  if (!k || reduced) return 0;
  const d = t - k.t0;
  if (d < 0) return 0;
  return k.amp * Math.exp(-3.2 * d) * Math.sin(Math.PI * 2 * 1.4 * d);
}


export function bellAngle(k, t, reduced = false) {
  if (!k || reduced) return 0;
  const d = t - k.t0;
  if (d < 0) return 0;
  return k.amp * Math.exp(-2.4 * d) * Math.sin(Math.PI * 2 * 1.2 * d);
}


export function partOffset(m, ember, radius, dt) {
  let ox = m.ox || 0;
  let oy = m.oy || 0;
  if (ember) {
    const dx = m.x - ember.x;
    const dy = m.y - ember.y;
    const d = Math.hypot(dx, dy);
    if (d < radius) {
      const ux = d > 0.01 ? dx / d : 1;
      const uy = d > 0.01 ? dy / d : 0;
      const tx = ux * (radius - d);
      const ty = uy * (radius - d);
      const k = Math.min(1, dt * 8);
      return { ox: ox + (tx - ox) * k, oy: oy + (ty - oy) * k };
    }
  }
  const f = Math.exp(-1.6 * dt);
  ox *= f;
  oy *= f;
  return { ox, oy };
}

function spawnFlock(l, V, fromLeft) {
  const b = l.cfg.birds;
  const room = l.pool - l.count();
  const n = Math.min(b.n, room);
  if (n <= 0) return;
  const r = l.r;
  const dir = (fromLeft ?? r() < 0.5) ? 1 : -1;
  const birds = [];
  for (let i = 0; i < n; i++) birds.push({ dx: -dir * i * 16 * V.scale * (0.7 + r() * 0.6), dy: (r() - 0.5) * 22 * V.scale, ph: r() * 6 });
  l.flocks.push({ x: dir > 0 ? -30 * V.scale : V.fieldW + 30 * V.scale, y: V.h * (0.1 + 0.3 * r()), vx: dir * b.speed * V.scale, age: 0, birds });
}



export function lifeEvent(l, ev, t = l.clock, reduced = false) {
  if (reduced) return l;
  if (ev.type === 'bounce' && l.cfg.lanterns) {
    for (const w of l.ws) {
      if (!w.lantern || Math.abs(w.y - ev.y) > 90) continue;
      l.kicks.set(w.id, { t0: t, amp: 0.45 * (w.x < ev.x ? -1 : 1) });
    }
  }
  if (ev.type === 'bell' && l.cfg.ring) {
    l.rings.set(ev.key ?? `${ev.x},${ev.y}`, { t0: t, amp: 0.28 });
    const n = Math.min(l.cfg.ring.dust, l.pool - l.count());
    for (let i = 0; i < n; i++) {
      l.dust.push({ x: ev.x + (l.r() - 0.5) * 40, y: ev.y + l.r() * 12, vx: (l.r() - 0.5) * 10, vy: 26 + l.r() * 30, age: 0, life: 1.4 + l.r() * 0.6, size: 1.5 + l.r() * 1.5 });
    }
    if (l.cfg.birds && l.flocks.length === 0 && ev.fieldW) spawnFlock(l, { fieldW: ev.fieldW, h: ev.h, scale: ev.scale || 1 }, ev.x < ev.fieldW / 2);
  }
  return l;
}



export function stepLife(l, dt, V, ember, reduced = false, air = null) {
  if (reduced) return l;
  l.clock += dt;
  for (const p of l.dust) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  l.dust = l.dust.filter((p) => p.age < p.life);
  const b = l.cfg.birds;
  if (b) {
    for (const f of l.flocks) { f.age += dt; f.x += f.vx * dt; }
    l.flocks = l.flocks.filter((f) => f.x > -160 * V.scale && f.x < V.fieldW + 160 * V.scale);
    if (l.clock >= l.nextFlock) {
      if (l.flocks.length === 0) spawnFlock(l, V);
      l.nextFlock = l.clock + between(l.r, b.every);
    }
  }
  const rb = l.cfg.rubble;
  if (rb) {
    for (const p of l.rubble) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; }
    l.rubble = l.rubble.filter((p) => p.y < V.h + 40 * V.scale);
    if (l.clock >= l.nextRubble) {
      if (l.rubble.length < rb.max && l.count() < l.pool) {
        const r = l.r;
        const left = r() < 0.5;
        const band = 0.03 + 0.24 * r();
        const pts = [];
        for (let i = 0; i < 5; i++) pts.push(0.6 + r() * 0.4);
        l.rubble.push({ x: V.fieldW * (left ? band : 1 - band), y: -20 * V.scale, vx: (left ? -1 : 1) * r() * 8, vy: (150 + r() * 90) * V.scale, rot: r() * 6, spin: (r() - 0.5) * 4, size: (6 + r() * 8) * V.scale, pts, age: 0 });
      }
      l.nextRubble = l.clock + between(l.r, rb.every);
    }
  }
  if (l.cfg.part && air) {
    const R = l.cfg.part.radius * V.scale;
    for (const m of air.list) {
      if (m.kind !== 'wisp') continue;
      const o = partOffset(m, ember, R, dt);
      m.ox = o.ox;
      m.oy = o.oy;
    }
  }
  return l;
}


export const birdY = (l, f, bd) => f.y + bd.dy + Math.sin(f.age * 2.2 + bd.ph) * (l.cfg.birds ? l.cfg.birds.wave : 0);
