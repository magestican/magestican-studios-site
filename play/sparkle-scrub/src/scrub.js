



import { CARTS, ALL_THINGS, CRITTERS, thingById } from './things.js';



export const GRID = 48;



export const CLEAN_AT = 0.16;


export const COUNT_FROM = 0.25;



export const FINISH_AT = 0.94;


export const WAKE_AT = 0.5;




export const RESIDUE = 0.1;
export function stampAlpha(passes, spacing, radius) {
  if (!(passes > 0 && spacing > 0 && radius > 0)) throw new Error('stampAlpha needs positive passes, spacing, radius');
  const a = 1 - Math.pow(RESIDUE, spacing / (radius * passes));
  return Math.min(0.9, Math.max(0.01, a));
}



export function strokeStamps(a, b, spacing, carry = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const out = [];
  let d = spacing - carry;
  while (d <= len) {
    const t = d / len;
    out.push({ x: a.x + dx * t, y: a.y + dy * t });
    d += spacing;
  }
  const rest = len - (d - spacing);
  return { stamps: out, carry: len === 0 ? carry : rest };
}


export function makeGrid(init) {
  if (!init || init.length !== GRID * GRID) throw new Error(`makeGrid needs ${GRID * GRID} cells`);
  const counted = new Uint8Array(GRID * GRID);
  let total = 0;
  for (let i = 0; i < init.length; i++) {
    if (init[i] >= COUNT_FROM) { counted[i] = 1; total++; }
  }
  return { init: Float32Array.from(init), counted, clean: new Uint8Array(GRID * GRID), total, cleaned: 0 };
}


export function measure(grid, alpha) {
  const newly = [];
  for (let i = 0; i < alpha.length; i++) {
    if (!grid.counted[i] || grid.clean[i]) continue;
    if (alpha[i] <= grid.init[i] * CLEAN_AT) {
      grid.clean[i] = 1;
      grid.cleaned++;
      newly.push(i);
    }
  }
  return { newly, fraction: cleanFraction(grid) };
}

export function cleanFraction(grid) {
  return grid.total === 0 ? 1 : grid.cleaned / grid.total;
}

export function isFinished(grid) {
  return cleanFraction(grid) >= FINISH_AT;
}



export function dirtNear(grid, alpha, at, r = 2) {
  const cx = Math.round(at[0] * (GRID - 1));
  const cy = Math.round(at[1] * (GRID - 1));
  let now = 0;
  let was = 0;
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= GRID || y >= GRID) continue;
      const i = y * GRID + x;
      now += grid.clean[i] ? 0 : alpha[i];
      was += grid.init[i];
    }
  }
  return was === 0 ? 0 : now / was;
}

export function shouldWake(grid, alpha, at) {
  return dirtNear(grid, alpha, at) < WAKE_AT;
}





export const STORE_KEY = 'sparkle-scrub:v1';

export function freshProgress() {
  
  
  return { cart: 0, index: 0, round: 0, cleaned: {}, critters: {}, seed: 1, gems: 0, golden: {}, facts: {} };
}


export function parseProgress(text) {
  const p = freshProgress();
  if (!text) return p;
  let raw;
  try { raw = JSON.parse(text); } catch { return p; }
  if (!raw || typeof raw !== 'object') return p;
  if (Number.isInteger(raw.cart) && raw.cart >= 0 && raw.cart < CARTS.length) p.cart = raw.cart;
  if (Number.isInteger(raw.index) && raw.index >= 0 && raw.index < CARTS[p.cart].things.length) p.index = raw.index;
  if (Number.isInteger(raw.round) && raw.round >= 0) p.round = raw.round;
  if (Number.isInteger(raw.seed) && raw.seed > 0) p.seed = raw.seed;
  if (raw.cleaned && typeof raw.cleaned === 'object') {
    for (const [id, n] of Object.entries(raw.cleaned)) if (thingById(id) && Number.isInteger(n) && n > 0) p.cleaned[id] = n;
  }
  if (raw.critters && typeof raw.critters === 'object') {
    for (const [k, n] of Object.entries(raw.critters)) if (typeof k === 'string' && Number.isInteger(n) && n > 0) p.critters[k] = n;
  }
  if (Number.isInteger(raw.gems) && raw.gems > 0) p.gems = raw.gems;
  
  if (typeof raw.bubble === 'string' && raw.bubble.length < 20) p.bubble = raw.bubble;
  if (raw.golden && typeof raw.golden === 'object') {
    for (const [k, v] of Object.entries(raw.golden)) if (CRITTERS[k] && v === 1) p.golden[k] = 1;
  }
  if (raw.facts && typeof raw.facts === 'object') {
    for (const [k, n] of Object.entries(raw.facts)) if (CRITTERS[k] && (n === 1 || n === 2)) p.facts[k] = n;
  }
  return p;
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

export function cartOrder(cartIndex, round, seed) {
  const things = CARTS[cartIndex].things.slice();
  if (round === 0) return things;
  const r = rng(seed * 997 + round * 131 + cartIndex * 17);
  for (let i = things.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [things[i], things[j]] = [things[j], things[i]];
  }
  return things;
}

export function currentThing(p) {
  return cartOrder(p.cart, p.round, p.seed)[p.index];
}



export function finishThing(p, thingId, fled = []) {
  p.cleaned[thingId] = (p.cleaned[thingId] || 0) + 1;
  for (const k of fled) p.critters[k] = (p.critters[k] || 0) + 1;
  p.index++;
  let cartDone = false;
  if (p.index >= CARTS[p.cart].things.length) {
    cartDone = true;
    p.index = 0;
    p.cart++;
    if (p.cart >= CARTS.length) { p.cart = 0; p.round++; }
  }
  return { cartDone };
}

export function shelfCount(p) {
  return ALL_THINGS.filter((t) => p.cleaned[t.id]).length;
}

export function critterKinds(p) {
  return Object.keys(p.critters).length;
}
