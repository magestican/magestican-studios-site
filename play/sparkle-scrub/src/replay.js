











import { CARTS } from './things.js';



export const LINGER_S = 7;

export const WANDER_SPEED = 42;

export const CATCH_R_MIN = 44;

export const GOLDEN_CHANCE = 0.12;

export const GEM_COLOURS = Object.freeze(['#ff5fa2', '#4fc3ff', '#ffd23f', '#7be08a', '#b98cff']);

export function catchRadius(size) {
  return Math.max(CATCH_R_MIN, size * 1.1);
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}


export function crittersFor(thing, cartIndex, round, seed) {
  if (round === 0) return thing.critters.map((c) => ({ kind: c.kind, at: c.at, golden: false }));
  const pool = [...new Set(CARTS[cartIndex].things.flatMap((t) => t.critters.map((c) => c.kind)))];
  const r = rng(hash(thing.id) ^ (seed * 7919 + round * 104729));
  return thing.critters.map((c) => ({
    kind: pool[Math.floor(r() * pool.length)],
    at: c.at,
    golden: r() < GOLDEN_CHANCE,
  }));
}


export function gemsFor(thing, cartIndex, round, seed) {
  const r = rng(hash(`gem:${thing.id}`) ^ (seed * 31337 + round * 7 + cartIndex * 13));
  const n = r() < 0.5 ? 1 : 2;
  const out = [];
  for (let tries = 0; out.length < n && tries < 60; tries++) {
    const at = [0.25 + r() * 0.5, 0.25 + r() * 0.5];
    const clear = (p) => Math.hypot(p[0] - at[0], p[1] - at[1]) >= 0.18;
    if (thing.critters.every((c) => clear(c.at)) && out.every((g) => clear(g.at))) {
      out.push({ at, colour: GEM_COLOURS[Math.floor(r() * GEM_COLOURS.length)] });
    }
  }
  if (!out.length) out.push({ at: [0.5, 0.5], colour: GEM_COLOURS[0] });
  return out;
}


export function catchCritter(p, kind, golden) {
  const first = !p.critters[kind];
  p.critters[kind] = (p.critters[kind] || 0) + 1;
  if (golden) p.golden[kind] = 1;
  return first;
}

export function takeGems(p, n) {
  p.gems = (p.gems || 0) + n;
}

export function goldenKinds(p) {
  return Object.keys(p.golden || {}).sort();
}



export function firstTap(handlers) {
  for (const h of handlers) if (h()) return true;
  return false;
}




export const BUBBLES = Object.freeze([
  { id: 'clear', at: 0, fill: 'rgba(255,255,255,0.7)', ring: 'rgba(150,200,235,0.9)' },
  { id: 'pink', at: 4, fill: 'rgba(255,190,225,0.75)', ring: 'rgba(240,90,160,0.9)' },
  { id: 'mint', at: 10, fill: 'rgba(200,250,220,0.75)', ring: 'rgba(60,190,120,0.9)' },
  { id: 'lemon', at: 18, fill: 'rgba(255,245,170,0.8)', ring: 'rgba(235,175,20,0.9)' },
  { id: 'rainbow', at: 30, fill: null, ring: null },
]);

export function openBubbles(p) {
  return BUBBLES.filter((b) => (p.gems || 0) >= b.at);
}


export function bubbleOf(p) {
  const b = BUBBLES.find((x) => x.id === p.bubble);
  return b && (p.gems || 0) >= b.at ? b : BUBBLES[0];
}

export function pickBubble(p, id) {
  const b = BUBBLES.find((x) => x.id === id);
  if (!b || (p.gems || 0) < b.at) return false;
  p.bubble = id;
  return true;
}


export function newlyOpened(before, after) {
  return BUBBLES.filter((b) => b.at > before && b.at <= after);
}




export const POP_REACH = 20;

export const POP_WAIT_S = 9;


export function dropAt(d) {
  const k = Math.min(1, Math.max(0, (d.t - d.delay) / 0.3));
  return {
    out: d.t >= d.delay,
    x: d.x + (d.tx - d.x) * k,
    y: d.y + (d.ty - d.y) * k - Math.sin(k * Math.PI) * 60,
    r: d.r * (0.4 + 0.6 * k),
  };
}



export function bubblesHit(drops, x, y, px = x, py = y) {
  const dx = x - px;
  const dy = y - py;
  const len2 = dx * dx + dy * dy;
  const hit = [];
  for (const d of drops) {
    const p = dropAt(d);
    if (!p.out || d.popped || d.fade) continue;
    const k = len2 ? Math.min(1, Math.max(0, ((p.x - px) * dx + (p.y - py) * dy) / len2)) : 0;
    const gap = Math.hypot(px + dx * k - p.x, py + dy * k - p.y) - p.r;
    if (gap < POP_REACH) hit.push({ d, gap, x: p.x, y: p.y, r: p.r });
  }
  hit.sort((a, b) => a.gap - b.gap);
  return len2 ? hit : hit.slice(0, 1);
}
