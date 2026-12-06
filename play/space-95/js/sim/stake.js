
















import { TOOL_DEBUT } from './abilities.js';
import { STEP } from './constants.js';

export const STAKE = Object.freeze({
  HIP: 0.25, 
  SPEED: 40, 
  RANGE: 7, 
  COOL: 0.25, 
  WIDE: 2, 
  POST_H: 1, 
  AHEAD: 1, 
  REACH: 1.5, 
  LIFE: 6, 
  WARN: 1, 
  MAX: 2, 
  PIN: 4, 
});

const ONE_WAY = 2; 

const PINNABLE = new Set([
  'aphid',
  'aunt',
  'bandit',
  'dustmite',
  'glasswing',
  'guard',
  'ladybot',
  'nymph',
  'pillbug',
  'snailknight',
  'strider',
  'wasp',
  'weevil',
]);


export const STAKE_EVENTS = Object.freeze(['stakeFire', 'stakeStick', 'stakeGrow', 'stakeWarn', 'stakePop', 'stakeMiss', 'pin', 'unpin']);


export function stakeShift(level) {
  if (level.mode || !level.id) return false;
  return level.id > TOOL_DEBUT.stake || (level.entities ?? []).some((e) => e.kind === 'ability' && e.grant === 'stake');
}

function fresh() {
  return { prev: false, cool: 0,  shots: [],  steps: [] };
}

const free = (w, c, r) => w.code(c, r) === 0;
function lay(w, cells) {
  for (const [c, r] of cells) w.setCode(c, r, ONE_WAY);
}
function lift(w, cells) {
  for (const [c, r] of cells) if (w.code(c, r) === ONE_WAY) w.setCode(c, r, 0);
}


export function stepStakes(s, input) {
  const p = s.player;
  if (!p.abilities?.has('stake') && !s.stake) return;
  if (!s.stake) s.stake = fresh();
  const st = s.stake;
  const press = !!input.stake && !st.prev;
  st.prev = !!input.stake;
  if (st.cool > 0) st.cool -= STEP;
  if (press && st.cool <= 0 && !s.dead && p.abilities?.has('stake')) {
    st.cool = STAKE.COOL;
    const dir = p.facing < 0 ? -1 : 1;
    if (input.down && p.grounded) post(s, st, dir);
    else {
      st.shots.push({ x: p.x + (dir * p.w) / 2, y: p.y + STAKE.HIP, dir, d: 0 });
      s.events.push({ type: 'stakeFire', x: p.x, y: p.y + STAKE.HIP, dir });
    }
  }
  st.shots = st.shots.filter((sh) => fly(s, st, sh));
  for (const k of [...st.steps]) {
    k.t -= STEP;
    if (!k.warned && k.t <= STAKE.WARN) {
      k.warned = true;
      s.events.push({ type: 'stakeWarn', x: k.x, y: k.y });
    }
    if (k.t <= 0) pop(s, st, k);
  }
  for (const e of s.entities ?? []) {
    if (!(e.pinned > 0)) continue;
    e.pinned -= STEP;
    if (e.pinned <= 0) unpin(s, e, true);
  }
}


function fly(s, st, sh) {
  const w = s.world;
  const T = w.tile;
  sh.x += sh.dir * STAKE.SPEED * STEP;
  sh.d += STAKE.SPEED * STEP;
  for (const e of s.entities ?? []) {
    if (!e.alive || e.pinned > 0 || !PINNABLE.has(e.kind)) continue;
    if (Math.abs(sh.x - e.x) > e.w / 2 || sh.y < e.y || sh.y > e.y + e.h) continue;
    if (e.stompProof) {
      s.events.push({ type: 'stakeMiss', why: 'shrug', x: sh.x, y: sh.y });
      return false;
    }
    pin(s, e);
    return false;
  }
  const c = Math.floor(sh.x / T);
  const r = Math.floor(sh.y / T);
  if (w.solid(c, r)) {
    wall(s, st, sh, c);
    return false;
  }
  if (sh.d >= STAKE.RANGE) {
    s.events.push({ type: 'stakeMiss', why: 'range', x: sh.x, y: sh.y });
    return false;
  }
  return true;
}

function wall(s, st, sh, c) {
  const w = s.world;
  const T = w.tile;
  const miss = (why) => s.events.push({ type: 'stakeMiss', why, x: sh.x, y: sh.y });
  if (w.slick?.(c, Math.floor(sh.y / T))) return miss('slick');
  const row = Math.floor(sh.y / T) - 1;
  const old = st.steps.find((k) => !k.post && k.face === c && k.dir === sh.dir && Math.abs(k.row - row) <= 1);
  if (old) {
    if (old.size >= 2) return pop(s, st, old);
    const add = [c - sh.dir * (STAKE.WIDE + 1), old.row];
    if (free(w, add[0], add[1])) {
      lay(w, [add]);
      old.cells.push(add);
    }
    return grow(s, old);
  }
  const cells = [];
  for (let i = 1; i <= STAKE.WIDE; i++) cells.push([c - sh.dir * i, row]);
  if (!cells.every(([cc, rr]) => free(w, cc, rr))) return miss('blocked');
  room(s, st);
  lay(w, cells);
  const k = { post: false, face: c, dir: sh.dir, row, cells, size: 1, t: STAKE.LIFE, warned: false, x: (c + 0.5) * T, y: (row + 1) * T };
  st.steps.push(k);
  s.events.push({ type: 'stakeStick', post: false, x: k.x, y: k.y, dir: sh.dir });
}

function post(s, st, dir) {
  const p = s.player;
  const w = s.world;
  const T = w.tile;
  const old = st.steps.find((k) => k.post && Math.abs(k.x - p.x) <= STAKE.REACH && k.base >= p.y - 2.5 && k.base <= p.y + 0.5);
  if (old) {
    if (old.size >= 2) return pop(s, st, old);
    const top = Math.round((old.base + 2 * STAKE.POST_H) / T) - 1;
    for (let r = old.row + 1; r <= top; r++)
      if (!free(w, old.col, r)) return s.events.push({ type: 'stakeMiss', why: 'blocked', x: old.x, y: old.y });
    const on = p.grounded && Math.abs(p.y - old.y) < 0.05 && Math.abs(p.x - old.x) < (p.w + T) / 2;
    lift(w, old.cells);
    old.cells = [[old.col, top]];
    lay(w, old.cells);
    old.row = top;
    old.y = (top + 1) * T;
    if (on) p.y = old.y;
    return grow(s, old);
  }
  const col = Math.floor((p.x + dir * STAKE.AHEAD) / T);
  const base = p.y;
  const top = Math.round((base + STAKE.POST_H) / T) - 1;
  for (let r = Math.round(base / T); r <= top; r++)
    if (!free(w, col, r)) return s.events.push({ type: 'stakeMiss', why: 'blocked', x: (col + 0.5) * T, y: base });
  room(s, st);
  const k = {
    post: true,
    col,
    base,
    row: top,
    cells: [[col, top]],
    size: 1,
    t: STAKE.LIFE,
    warned: false,
    x: (col + 0.5) * T,
    y: (top + 1) * T,
  };
  lay(w, k.cells);
  st.steps.push(k);
  s.events.push({ type: 'stakeFire', x: p.x, y: base, dir, post: true });
  s.events.push({ type: 'stakeStick', post: true, x: k.x, y: k.y, base });
}

function grow(s, k) {
  k.size = 2;
  k.t = STAKE.LIFE;
  k.warned = false;
  s.events.push({ type: 'stakeGrow', post: k.post, x: k.x, y: k.y });
}


function room(s, st) {
  while (st.steps.length >= STAKE.MAX) pop(s, st, st.steps[0]);
}

function pop(s, st, k) {
  lift(s.world, k.cells);
  st.steps = st.steps.filter((o) => o !== k);
  s.events.push({ type: 'stakePop', post: k.post, x: k.x, y: k.y });
}

function pin(s, e) {
  const w = s.world;
  const T = w.tile;
  e.pinned = STAKE.PIN;
  e.vx = 0;
  e.vy = 0;
  const row = Math.round((e.y + e.h) / T) - 1;
  const cells = [];
  for (let c = Math.floor((e.x - e.w / 2) / T); c <= Math.floor((e.x + e.w / 2 - 1e-6) / T); c++) if (free(w, c, row)) cells.push([c, row]);
  lay(w, cells);
  e.pinCells = cells;
  s.events.push({ type: 'pin', id: e.id, kind: e.kind, x: e.x, y: e.y });
}

function unpin(s, e, say) {
  lift(s.world, e.pinCells ?? []);
  e.pinCells = null;
  e.pinned = 0;
  if (say) s.events.push({ type: 'unpin', id: e.id, x: e.x, y: e.y });
}


export function clearStakes(s) {
  const st = s.stake;
  if (st) {
    for (const k of st.steps) lift(s.world, k.cells);
    st.steps = [];
    st.shots = [];
  }
  for (const e of s.entities ?? []) if (e.pinned > 0 || e.pinCells) unpin(s, e, false);
}
