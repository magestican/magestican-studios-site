



import { emit } from './moves.js';
import { lowPlants } from './home.js';
import { leafy, LEAVES } from './species.js';
import { nightOf } from './hours.js';

export const BRANCH = { leaves: 5, at: [-4.5, -2.2, 0.2, 2.2, 4.6], long: 11.4, 
  lean: [-0.42, -0.17, 0.06, 0.24, 0.45], deep: [-0.15, 0.3, -0.15, 0.3, -0.15] }; 
export const NIGHT_OVER = 5 * 3600; 
const BEHIND = -1.4, HOLE = 3.6, ROOM = 0.4; 


export const canBranch = (c) => nightOf(c) > 0.5 && !c.founding && !c.rain && !c.branch?.fresh;
export const branchLeaves = (c) => (c.branch ? c.leaves.filter((l) => l.twig === c.branch.id && l.left > 0) : []);
export const isBare = (c) => !!c.branch && !branchLeaves(c).length;

export function branchKind(c) {
  const kinds = Object.keys(LEAVES).filter((k) => leafy(k) && LEAVES[k].like > 0 && !c.refused.includes(k));
  return kinds.includes(c.loves) ? c.loves : kinds[c.nextId % kinds.length] ?? 'bramble';
}

function clash(c, x, y) {
  const hard = [...c.home.stones.map((s) => ({ x: s.x, y: s.y, r: s.r + ROOM })), ...c.home.mouths.map((m) => ({ x: m.hole.x, y: m.hole.y, r: HOLE }))];
  const front = c.home.modules.filter(([, row]) => row === 0).flatMap(([col]) => lowPlants(col)).filter((p) => p.y > y && Math.abs(p.x - x) < BRANCH.long / 2).length; 
  const soft = [...c.leaves.filter((l) => l.left > 0).map((l) => l.x), ...c.drops.map((d) => d.x)];
  return BRANCH.at.reduce((n, o) => n + 100 * hard.filter((s) => Math.hypot(x + o - s.x, y - s.y) < s.r).length + soft.filter((q) => Math.abs(x + o - q) < 1.8).length, 1.5 * front);
}

export function giveBranch(c, x) {
  if (!canBranch(c)) return null;
  const half = BRANCH.long / 2 + 1, lo = c.home.x0 + half, hi = c.home.x1 - half, from = Math.max(lo, Math.min(hi, x));
  let best = null;
  for (const y of [BEHIND, 1.8]) for (let d = 0; d <= hi - lo; d += 0.5) for (const q of d ? [from + d, from - d] : [from]) {
    if (q < lo || q > hi) continue;
    const n = clash(c, q, y); 
    const cost = n + d * 0.1 + (y === BEHIND ? 0 : 3);
    if (!best || cost < best.cost) best = { x: q, y, cost };
  }
  const id = c.nextId++, kind = branchKind(c);
  for (const l of c.leaves) if (l.twig) delete l.twig; 
  c.branch = { id, x: best.x, y: best.y, kind, fresh: true, told: false };
  BRANCH.at.forEach((o, i) => c.leaves.push({ id: c.nextId++, kind, x: best.x + o, y: best.y + BRANCH.deep[i], lean: BRANCH.lean[i], h: [-1.4, 0.7, -0.5, 1.5, -0.9][i], left: LEAVES[kind].pieces, twig: id }));
  emit(c, 'branch', { id });
  return c.branch;
}

export function keepBranch(c) { if (c.branch?.fresh && nightOf(c) < 0.5) c.branch.fresh = false; }

export function bareNews(c, away = 0) {
  if (away >= NIGHT_OVER && c.branch) c.branch.fresh = false;
  if (!c.branch || c.branch.told || !isBare(c)) return false;
  return c.branch.told = true;
}
