



import { heapAt, moundOf, onFloor, pathBetween, queenAt } from './home.js';
import { LEAVES } from './species.js';
import { rand, sendTo } from './moves.js';
import { FIRST, openMouths, wasteRooms } from './places.js';
import { begin, beside, free, go, inTheWay, nose, ownTime, size, washSister } from './social.js';
import { grown } from './ground.js';
import { touching } from './steer.js';
import { QUEEN } from './colony.js';




export const beforeHer = (c, a, x, z) => { const q = queenAt(c); return a.room === FIRST && size(c, a) > 0.6 && z > q.z && Math.abs(x - q.x) < 2.2; };

function covered(c, a, x, z) {
  let n = (inTheWay(c, a, x, z) ? 2 : 0) + (beforeHer(c, a, x, z) ? 2 : 0);
  for (const o of c.ants) {
    if (o === a || o.zone !== 'nest' || o.room !== a.room || (o.path && o.onPath)) continue;
    const [ox, oz] = o.state === 'stroll' ? [o.gx, o.gz] : [o.x, o.z], need = (size(c, a) + size(c, o)) * 0.6 + 0.2;
    n += (Math.max(0, need - Math.abs(ox - x)) / need) * (Math.abs(oz - z) < 1.2 ? 1.5 : 1);
  }
  return n;
}

export function apart(c, a, place, tries = 7) {
  let best = null, least = Infinity;
  for (let i = 0; i < tries && least > 0; i++) { const p = place(), n = covered(c, a, p.x, p.z); if (n < least) { least = n; best = p; } }
  return best;
}

export const top = (c, a, r, share = 0.6) => { const m = moundOf(r); return apart(c, a, () => ({ x: m.x + (rand(c) * 2 - 1) * m.hw * share, z: (rand(c) * 2 - 1) * 2.6 })); };

export function pick(c, a, what, more = {}) {
  const r = c.home.room(a.room), p = top(c, a, r);
  if (what === 'serve') p.x = moundOf(r).x + Math.sign(queenAt(c).x - moundOf(r).x) * moundOf(r).hw * (0.3 + 0.25 * rand(c)); 
  return go(c, a, { kind: 'pick', what, ...more }, p.x, p.z, 0);
}

export function dine(c, a) {
  const r = c.home.room(a.room), m = moundOf(r), half = r.hw * 0.9 - m.hw - 0.6;
  const p = apart(c, a, () => ({ x: onFloor(r, m.x + (a.x < m.x ? -1 : 1) * (rand(c) < 0.8 ? 1 : -1) * (m.hw + 0.6 + rand(c) * Math.max(0.5, half))), z: (rand(c) * 2 - 1) * 3 }));
  a.load = 'tuft';
  go(c, a, { kind: 'eat' }, p.x, p.z, 0);
}

function edge(c, a, r) {
  const m = moundOf(r), at = [-1, 1].map((s) => onFloor(r, m.x + s * (m.hw + 0.9))).filter((x) => r.id !== FIRST || Math.abs(x - queenAt(c).x) > 4);
  const clear = at.filter((x) => !inTheWay(c, a, x, 0)), of = clear.length ? clear : at; 
  return of[Math.floor(rand(c) * of.length)];
}

export function clearAway(c, a) {
  a.load = 'waste';
  const len = (id) => pathBetween(c.home, a.room, id, c.rooms)?.len ?? Infinity, to = wasteRooms(c).sort((p, q) => len(p) - len(q))[0];
  if (to && len(to) < 45 && rand(c) < 0.5 && sendTo(c, a, to)) return;
  const r = c.home.room(a.room);
  go(c, a, { kind: 'dump' }, edge(c, a, r), (rand(c) * 2 - 1) * 2.4, 0);
}

export function layOn(c, a) {
  const r = c.home.room(a.room);
  go(c, a, { kind: 'dump' }, a.x - r.m * (1.2 + rand(c)), a.z + (rand(c) - 0.5) * 2, 0);
}
export const heaped = (c) => c.waste > 2; 

const inGarden = (r) => r.kind === 'garden';

const at = (c, a, kind) => c.ants.reduce((n, o) => n + (o !== a && o.zone === 'nest' && o.room === a.room && (o.act?.kind === kind || o.plan?.kind === kind || (o.plan?.what === kind && o.plan.kind === 'pick'))), 0);

function toHeap(c, a) {
  const len = (id) => pathBetween(c.home, a.room, id, c.rooms)?.len ?? Infinity, to = heaped(c) && wasteRooms(c).sort((p, q) => len(p) - len(q))[0];
  return !!to && len(to) < 60 && !c.ants.some((o) => o !== a && o.caste === 'minor' && o.zone === 'nest' && (o.goal ?? o.room) === to) && sendTo(c, a, to);
}
const DO = {
  weed: (c, a, r) => { if (!inGarden(r) || at(c, a, 'weed') > 0) return false; const p = top(c, a, r); return go(c, a, { kind: 'weed' }, p.x, p.z, 0); },
  eat: (c, a, r) => inGarden(r) && at(c, a, 'eat') < 3 && pick(c, a, 'eat'),
  sip: (c, a, r) => { const s = c.scraps.find((o) => o.room === r.id && LEAVES[o.kind].like && !c.ants.some((q) => q.plan?.sip === o.id || (q.act?.kind === 'sip' && q.act.at.x === o.x))); return !!s && beside(c, a, { kind: 'sip', sip: s.id }, s, nose(c, a) + 0.25); },
  sort: (c, a, r) => (r.kind !== 'waste' ? toHeap(c, a) : heaped(c) && at(c, a, 'sort') < 2 && go(c, a, { kind: 'sort' }, heapAt(r).x + (rand(c) * 2 - 1) * 1.6, heapAt(r).z + heapAt(r).rz + 0.7, 0)),
  clean: (c, a) => alone(c, a, 'clean'),
  sniff: (c, a) => alone(c, a, 'sniff'),
  wash: (c, a) => washSister(c, a),
};


function alone(c, a, kind) {
  if (beforeHer(c, a, a.x, a.z) || inTheWay(c, a, a.x, a.z)) return false;
  begin(c, a, kind);
  return true;
}

const GLADLY = {
  minim: { weed: 3, eat: 2, clean: 1.5, wash: 2 },
  media: { sip: 3, eat: 2.5, weed: 1, clean: 1.2, wash: 1.5 },
  minor: { sort: 6, eat: 2, weed: 1.5, clean: 1.5, sniff: 1.5, wash: 1 },
  major: { eat: 2, clean: 2, sniff: 2.5, wash: 1 },
};

export function takeUp(c, a) {
  if (a.caste !== 'major' && rand(c) > 0.85) return false; 
  const r = c.home.room(a.room), left = Object.entries(GLADLY[a.caste]).map(([k, w]) => [k, a.who.likes === 'clean' && k === 'sort' ? 8 : w]);
  if (r.kind === 'waste' && a.caste === 'minor' && DO.sort(c, a, r)) return true; 
  while (left.length) {
    let at = rand(c) * left.reduce((n, [, w]) => n + w, 0), i = left.findIndex(([, w]) => (at -= w) <= 0);
    if (i < 0) i = left.length - 1;
    const [[kind]] = left.splice(i, 1);
    if (DO[kind](c, a, r)) return true;
  }
  return false;
}




const EVERY = 4; 
export const serves = (a) => a.chore === 'serve' || a.plan?.kind === 'serve' || a.plan?.what === 'serve' || a.act?.kind === 'serve';

export function atFace(c, s) {
  const q = queenAt(c), d = touching(s, QUEEN, 1);
  return { x: q.x + q.m * Math.cos(0.32) * d, z: q.z + Math.sin(0.32) * d };
}
export const served = (c) => { c.home.feast = EVERY; };
const FEW = { media: 0, minor: 2, minim: 70, major: 9 }; 

const spare = (a) => free(a) || (a.room === FIRST && !(a.startle > 0) && !a.leaf && (ownTime(a) || (!a.act && !!a.plan && ['eat', 'weed', 'sip', 'aside', 'clean', 'sniff'].includes(a.plan.what ?? a.plan.kind))));
const PATIENCE = 8; 

const toCome = (c, a) => (a.path ? (a.path.len - (a.s ?? 0)) / c.species.castes[a.caste].speed : Infinity);

const onWay = (c, a) => a.caste === 'media' && !!a.path && a.goal === FIRST && !a.carry && !a.load && !a.act && !a.plan && !(a.startle > 0);
export function feast(c, dt) {
  if (c.founding && c.ants.length < 4) return; 
  c.home.feast = (c.home.feast ?? 3) - dt;
  if ((c.home.asked = (c.home.asked ?? 0) - dt) > 0) return;
  c.home.asked = 0.5;
  const sent = c.ants.find(serves), slow = !!sent?.chore && sent.room !== FIRST && c.home.feast < 0 && toCome(c, sent) > PATIENCE; 
  if (sent && !slow) return;
  const waited = new Set(c.ants.map((o) => o.plan?.with ?? 0));
  let best = null, least = Infinity;
  for (const a of c.ants) {
    const comes = onWay(c, a);
    if (a.zone !== 'nest' || (a.path && !comes) || a.digs || a.call || a.tell || !(comes || spare(a)) || waited.has(a.id) || (slow && a.room !== FIRST)) continue;
    const walk = (comes ? toCome(c, a) : a.room === FIRST ? 0 : ((pathBetween(c.home, a.room, FIRST, c.rooms)?.len ?? Infinity) / c.species.castes[a.caste].speed) * 1.8) + 9, cost = walk + FEW[a.caste] + (a.knows ? 12 : 0);
    if (cost < least) { least = cost; best = { a, walk }; }
  }
  if (!best || c.home.feast > best.walk) return;
  if (slow) sent.chore = null;
  const { a } = best, f = atFace(c, size(c, a)), has = (a.act?.kind === 'eat' && a.act.t > a.act.span * 0.6) || (a.plan?.kind === 'eat' && a.load === 'tuft');
  Object.assign(a, { act: null, plan: null, shy: 25 }); 
  if (a.path) { a.chore = 'serve'; return; }
  if (has) go(c, a, { kind: 'serve', what: 'serve' }, f.x, f.z, 0); else Object.assign(a, { load: null, chore: 'serve', wait: 0, state: 'work' }); 
}

export function answerFeast(c, a) {
  if (a.room !== FIRST && sendTo(c, a, FIRST)) return true;
  a.chore = null;
  return a.room === FIRST && pick(c, a, 'serve');
}


export function clearView(c) {
  const by = c.ants.find((a) => a.zone === 'nest' && a.room === FIRST && !a.path && (a.act?.kind === 'serve' || a.plan?.kind === 'serve'));
  if (!by) { c.home.view = null; return; }
  const q = queenAt(c), f = atFace(c, size(c, by)), head = q.x + q.m * 2.2, r = c.home.room(FIRST), m = moundOf(r);
  const v = c.home.view = { id: by.id, lo: Math.min(head - 0.9, f.x) - 0.85, hi: Math.max(head + 0.9, f.x) + 0.85, z: f.z + 0.1 };
  for (const a of c.ants) {
    if (!hides(c, a) || a.path || a.digs || a.call || a.startle > 0) continue;
    const off = a.state === 'stroll' && !a.act, x = off ? a.gx : a.x, z = off ? a.gz : a.z;
    if (x <= v.lo || x >= v.hi || z <= v.z) continue; 
    if (a.act ? !ASIDE.includes(a.act.kind) : a.plan && !ASIDE.includes(a.plan.kind)) continue;
    const cost = (e) => Math.abs(e - a.x) * 0.5 + covered(c, a, e, z) * 2 + (Math.abs(e - m.x) < m.hw ? 2 : 0) + (Math.abs(e - q.x) < 2 ? 1.5 : 0); 
    const to = [0.1, 1.2, 2.4, 3.6].flatMap((e) => [v.lo - e, v.hi + e]).filter((e) => onFloor(r, e) === e).map((e) => [cost(e), e]).sort((p, s) => p[0] - s[0])[0]?.[1];
    if (to === undefined) continue;
    if (a.act) { const { kind } = a.act; a.act = null; go(c, a, { kind }, to, z, 0); } 
    else if (a.plan) a.gx = to;
    else go(c, a, { kind: 'aside' }, to, z, 0);
  }
}
const ASIDE = ['eat', 'clean', 'sniff', 'weed', 'dump', 'aside'];
const hides = (c, a) => !!c.home.view && a.id !== c.home.view.id && a.zone === 'nest' && a.room === FIRST && !(a.path && a.onPath) && size(c, a) > 0.6;

export const inView = (c, a) => hides(c, a) && a.x > c.home.view.lo && a.x < c.home.view.hi && a.z > c.home.view.z;

export function heldBack(c, a, x, z) {
  const v = c.home.view;
  if (!hides(c, a) || a.path || Math.max(a.z, z) <= v.z) return false; 
  return (a.x <= v.lo && a.x > v.lo - 0.5 && x > v.lo) || (a.x >= v.hi && a.x < v.hi + 0.5 && x < v.hi);
}

export const nurse = (a) => a.who.likes === 'queen' || a.who.likes === 'brood';
export const roomForNurse = (c) => c.ants.reduce((n, o) => n + (o.zone === 'nest' && (o.goal ?? o.room) === FIRST), 0) < c.home.room(FIRST).ants * 0.8;



const LITTER = { every: 7, most: 3, near: 4.5, far: 10 };

export function litter(c, dt) {
  const h = c.home, list = h.litter ??= [];
  for (const p of list) p.t += dt;
  if ((h.litterIn = (h.litterIn ?? 4) - dt) > 0) return;
  h.litterIn = LITTER.every * (0.7 + 0.6 * rand(c));
  const doors = openMouths(c), most = Math.min(LITTER.most, doors.length);
  if (list.length >= most || !grown(c)) return;
  const m = doors[Math.floor(rand(c) * doors.length)], side = rand(c) < 0.7 ? Math.sign(Math.cos(m.away)) || 1 : -(Math.sign(Math.cos(m.away)) || 1);
  const x = m.x + side * (LITTER.near + rand(c) * (LITTER.far - LITTER.near)), y = (rand(c) * 2 - 1) * 1.4, clear = (q, r) => Math.hypot(q.x - x, q.y - y) > r;
  if (x < h.x0 + 3 || x > h.x1 - 3 || !h.stones.every((s) => clear(s, s.r + 1.6)) || !h.mouths.every((o) => clear(o.hole, 3.4)) || !c.leaves.every((l) => clear(l, 3)) || !c.ants.every((a) => a.zone !== 'arena' || clear(a, 1.4))) return;
  list.push({ id: h.litterNo = (h.litterNo ?? 0) + 1, x, y, t: 0, size: 0.24 + rand(c) * 0.08 });
}

export const loose = (c, x, far = Infinity) => (c.home.litter ?? []).filter((p) => Math.abs(p.x - x) < far && !c.ants.some((o) => o.heaves === p.id)).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0] ?? null;
export const pebbleOf = (c, a) => (a.heaves && c.home.litter?.find((p) => p.id === a.heaves)) || null;
