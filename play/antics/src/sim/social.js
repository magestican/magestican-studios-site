







import { babyRoom, besideGrub, broodAt, heapAt, inView, larderAt, moundOf, onFloor, pathBetween, queenAt, WALK_Z } from './home.js';
import { LEAVES } from './species.js';
import { clamp, emit, rand, sendTo, stroll, turn } from './moves.js';
import { FIRST, gardenRooms } from './places.js';
import { handsOn } from './warm.js';
import { heapIn, LARDER } from './stores.js';
import { freed, mouldOff, tuftOf } from './trouble.js';
import { overlap, steer, touching } from './steer.js';
import { crewSize, grown, roomInCrew } from './ground.js';
import { answerFeast, apart, atFace, clearAway, clearView, dine, feast, layOn, litter, pick, served, serves, takeUp } from './chores.js';
export { FIRST } from './places.js';


const SPAN = { greet: 1.3, pass: 1.6, feel: 1, groom: 6, clean: 3, queen: 6, pluck: 1.6, brood: 3.5, give: 1.2, clip: 2.8, plant: 2, dump: 1.4,
  serve: 5, eat: 4, sip: 3.5, rinse: 2.4, weed: 3, sort: 2.6, heave: 1.6, sniff: 2.2, free: 1.8 }; 
export const ACTS = Object.keys(SPAN);
const SCRAPS = 24, SCRAP_LASTS = 90; 
export const SOWN_LASTS = 50; 
const SOWN = 60;

const deep = (a) => (a.zone === 'arena' ? a.y : a.z);
export const free = (a) => !a.act && !a.lost && !a.nap && !a.plan && !a.leaf && !(a.startle > 0) && a.zone !== 'leaf';
export const size = (c, a) => c.species.castes[a.caste].scale;
export const nose = (c, a) => size(c, a) * 0.95; 


function gapTo(c, a, b) {
  const d = Math.hypot(a.x - b.x, deep(a) - deep(b)) || 0.01;
  return touching(size(c, a), size(c, b), (Math.cos(b.h) * (a.x - b.x) + Math.sin(b.h) * (deep(a) - deep(b))) / d);
}
export function begin(c, a, kind, more = {}) {
  for (const o of c.ants) if (o.act?.with === a.id) o.act = null; 
  a.act = { kind, with: 0, t: SPAN[kind], span: SPAN[kind], ...more };
  emit(c, 'act', { kind, id: a.id, with: a.act.with });
}
function together(c, kind, a, b) { 
  for (const o of c.ants) if (o.act && (o.act.with === a.id || o.act.with === b.id)) o.act = null; 
  begin(c, a, kind, { with: b.id, role: 'does' });
  b.act = { ...a.act, with: a.id, role: 'has' };
  a.shy = 12 + rand(c) * 10; b.shy = 12 + rand(c) * 10;
}




export function runDown(c, dt) {
  feast(c, dt); clearView(c); litter(c, dt);
  for (const s of c.scraps) s.t -= dt;
  if (c.scraps.some((s) => s.t <= 0)) c.scraps = c.scraps.filter((s) => s.t > 0);
  for (const s of c.sown) s.t -= dt;
  if (c.sown[0]?.t <= 0) c.sown.shift(); 
  for (const a of c.ants) {
    if (a.shy > 0) a.shy -= dt;
    if (a.calm > 0) a.calm -= dt;
    if (!a.alarm || (a.alarm.t -= dt) > 0) continue;
    const { n } = a.alarm;
    a.alarm = null;
    if (n > 0) for (const o of c.ants) if (o.zone === a.zone && !(o.calm > 0) && Math.hypot(o.x - a.x, a.zone === 'nest' ? o.y - a.y : 0, deep(o) - deep(a)) < 3.6) frighten(c, o, n - 1);
  }
}
function frighten(c, a, n) { Object.assign(a, { startle: 0.7 + rand(c) * 0.5, alarm: { n, t: 0.25 + rand(c) * 0.2 }, calm: 8 }); }

export function knock(c, zone, x, y, reach) {
  let n = 0;
  for (const a of c.ants) if (a.zone === zone && Math.hypot(a.x - x, zone === 'nest' ? a.y - y : 0) < reach) { frighten(c, a, 3); n++; }
  const nearest = (list, far) => list.reduce((p, q) => (far(q) < far(p) ? q : p)).id;
  const room = zone === 'nest' ? nearest(c.rooms.map((id) => c.home.room(id)), (r) => Math.hypot(r.x - x, r.y + 1 - y)) : nearest(c.home.mouths, (m) => Math.abs(m.x - x));
  const far = (a) => Math.hypot(a.x - x, a.y - y), can = (a) => (a.zone === 'nest' ? !a.path && (a.room === room || pathBetween(c.home, a.room, room, c.rooms)) : a.zone === zone && !a.leaf);
  for (const a of c.ants.filter((o) => o.caste === 'major' && !o.digs && can(o)).sort((p, q) => far(p) - far(q)).slice(0, 3)) Object.assign(a, { call: { x, zone, room, t: 9 }, act: null, plan: null, wait: 0 });
  return n;
}

export function answer(c, a) {
  const { call } = a;
  if (a.room === call.room) { a.call = null; stroll(a, onFloor(c.home.room(a.room), call.x), a.z * 0.5, call.t); return true; }
  if (sendTo(c, a, call.room)) return true;
  a.call = null;
  return false;
}

export function onCall(c, a, dt, speed) {
  if ((a.call.t -= dt) <= 0) { a.call = null; a.state = 'home'; return; }
  if (Math.abs(a.call.x - a.x) > 1) steer(c, a, clamp(a.call.x, c.home.x0 + 2, c.home.x1 - 2), clamp(a.y, -2.5, 2.5), speed, dt, { past: 1 });
}




export function acting(c, a, dt) {
  const { act } = a;
  if (!act) return false;
  const b = act.with ? c.ants.find((o) => o.id === act.with) : null;
  if (act.with && (b?.act?.with !== a.id || b.zone !== a.zone || Math.hypot(a.x - b.x, a.zone === 'nest' ? a.y - b.y : 0, deep(a) - deep(b)) > 3.4)) {  a.act = null; return false; }
  if (act.kind === 'groom' && a.zone === 'nest' && !(a.path && a.onPath) && !level(c.home.room(a.room), a.x, 0.1)) { a.act = null; b.act = null; return false; } 
  if (act.kind === 'brood' && Math.hypot(act.at.x - a.x, act.at.z - a.z) > nose(c, a) + 0.7) { 
    const grub = c.brood.find((o) => o.id === act.brood), to = grub && placeAt(c, a, grub);
    a.act = null;
    if (to) go(c, a, { kind: 'brood', brood: grub.id, again: 1 }, to.x, to.z, 0);
    return false;
  }
  if (a.path && a.onPath && !b) { 
  } else if (a.path && a.onPath) { 
    const mid = (deep(a) + deep(b)) / 2;
    a.z += clamp(mid + (Math.sign(deep(a) - deep(b)) || 1) * 0.3 - a.z, -3 * dt, 3 * dt);
  } else if (act.kind === 'groom' && act.role === 'has') { a.h = turn(a.h, Math.atan2(b.z - a.z, b.x - a.x), 0.2); 
  } else {
    if (act.kind === 'groom' && act.role === 'does' && a.zone === 'nest') { 
      const lies = (o) => ({ x: o.x, z: o.z, h: o.h, s: size(c, o) }); act.in = overlap(lies(a), lies(b))?.deep > 0.2 ? (act.in ?? 0) + dt : 0;
      if (act.in > 0.4) { a.act = b.act = null; return false; }
    }
    if (act.kind === 'serve') { const f = atFace(c, size(c, a)), k = clamp(Math.hypot(f.x - a.x, f.z - a.z), 0, 1.2 * dt); if (k > 0.001) { const d = Math.hypot(f.x - a.x, f.z - a.z); a.x += ((f.x - a.x) / d) * k; a.z += ((f.z - a.z) / d) * k; } } 
    const to = b ? { x: b.x, z: deep(b) } : act.at;
    const d = to ? Math.hypot(to.x - a.x, to.z - deep(a)) : 0;
    if (d > 0.05) a.h = turn(a.h, Math.atan2(to.z - deep(a), to.x - a.x), 0.2);
    if (act.kind === 'groom' && a.zone === 'nest') { 
      const r = c.home.room(a.room), gap = touching(size(c, a), size(c, b), 1), near = Math.sign(a.x - b.x) || 1, side = level(r, b.x + near * gap, 0.15) ? near : -near , gx = b.x + side * gap - a.x, gz = b.z - a.z, k = Math.min(1, (1.6 * dt) / (Math.hypot(gx, gz) || 1));
      a.x = onFloor(r, a.x + gx * k); a.z = clamp(a.z + gz * k, -WALK_Z, WALK_Z);
    } else if (b && d > 0.05) { 
      const k = clamp(d - gapTo(c, a, b), -1.6 * dt, 0.5 * dt) / d, x = a.x + (to.x - a.x) * k, z = clamp(deep(a) + (to.z - deep(a)) * k, -WALK_Z, WALK_Z);
      if (a.zone === 'arena') { a.x = clamp(x, c.home.x0 + 0.4, c.home.x1 - 0.4); a.y = z; } else { a.x = onFloor(c.home.room(a.room), x); a.z = z; }
    }
  }
  if (act.kind === 'groom' && act.role === 'does') { const r = c.home.room(a.room); if (!level(r, a.x) || !level(r, b.x)) { a.act = b.act = null; return false; } } 
  if (act.kind === 'pass' && act.role === 'does' && a.carry && !act.done && act.t < act.span / 2) { act.done = true; handOver(c, a, b); }
  if ((act.t -= dt) > 0) return true;
  a.act = null;
  if (!b) finish(c, a, act);
  return false;
}
function handOver(c, a, b) {
  if (b.carry) return;
  Object.assign(b, { carry: a.carry, rider: a.rider, state: 'home', place: null });
  if (a.knows && b.knows !== a.knows) { b.knows = a.knows; emit(c, 'told', { id: b.id, by: a.id }); } 
  Object.assign(a, { carry: null, rider: 0, state: 'seek', wait: 60, round: null }); 
  const m = b.rider && c.ants.find((o) => o.id === b.rider);
  if (m) m.on = b.id;
}


export function meet(c, a, b) {
  if (!free(a) || !free(b) || a.shy > 0 || b.shy > 0) return;
  if (a.zone === 'arena') {
    const ok = (o) => o.state === 'seek' || o.state === 'home';
    if (!ok(a) || !ok(b)) return;
    for (const [p, q] of [[a, b], [b, a]]) if (p.carry && !q.carry && q.caste === 'media' && !q.digs && rand(c) < 0.7) { together(c, 'pass', p, q); return; }
  }
  together(c, 'greet', a, b);
  for (const [p, q] of [[a, b], [b, a]]) if (p.carry && a.zone === 'nest' && grown(c)) hears(c, q, p);
}

function hears(c, b, a) {
  const l = c.leaves.find((o) => o.id === a.knows);
  if (b.caste !== 'media' || b.knows || b.digs || b.carry || b.call || b.load || !l || c.refused.includes(l.kind) || !l.left || !roomInCrew(c, l)) return;
  Object.assign(b, { knows: l.id, been: 0, by: a.by, tired: 0 });
  emit(c, 'told', { id: b.id, by: a.id });
}




export function go(c, a, plan, x, z, gap) {
  const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz) || 1;
  a.plan = plan;
  stroll(a, onFloor(c.home.room(a.room), x + (dx / d) * gap), z + (dz / d) * gap, 16);
  return true;
}
const placeAt = (c, a, b) => besideGrub(c.home, b, c.brood, nose(c, a) + 0.25, a, c.ants.filter((o) => o !== a && o.zone === 'nest' && o.room === a.room && !(o.path && o.onPath)));

function toQueen(c, a, again = 0) {
  const q = queenAt(c), at = 0.1 + rand(c) * 0.7;
  return go(c, a, { kind: 'queen', again }, q.x - q.m * Math.cos(at) * 2.1, q.z + Math.sin(at) * 1.1, 0);
}


export function beside(c, a, plan, s, gap) {
  const r = c.home.room(a.room), from = Math.atan2(a.z - s.z, a.x - s.x), near = c.ants.filter((o) => o !== a && o.zone === 'nest' && o.room === a.room && !(o.path && o.onPath) && Math.hypot(o.x - s.x, o.z - s.z) < 5);
  let best = null, least = Infinity;
  for (const k of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const x = onFloor(r, s.x + Math.cos(from + k) * gap), z = clamp(s.z + Math.sin(from + k) * gap, -WALK_Z, WALK_Z);
    const cost = Math.abs(k) * 0.3 + Math.max(0, s.z + 0.1 - z) * 4 + Math.abs(Math.hypot(x - s.x, z - s.z) - gap) * 2 + near.reduce((n, o) => { const to = o.state === 'stroll' ? { x: o.gx, z: o.gz } : o; return n + Math.max(0, (size(c, a) + size(c, o)) * 0.75 - Math.hypot(to.x - x, to.z - z)) * 3; }, 0);
    if (cost < least) { least = cost; best = { x, z }; }
  }
  return go(c, a, plan, best.x, best.z, 0);
}
const HUNGRY = 12; 
const grubsOf = (c, room) => { const { egg, larva } = c.species.stages; return c.brood.filter((b) => !b.by && babyRoom(b) === room && b.age >= egg && b.age < egg + larva); };

function aGrub(c, a, grubs) {
  const some = Array.from({ length: 3 }, () => grubs[Math.floor(rand(c) * grubs.length)]), cost = (b) => placeAt(c, a, b).cost;
  return some.reduce((p, q) => (cost(q) < cost(p) ? q : p)).id;
}

const behind = (c, a, p, at) => p.z < at.z - 0.15 && Math.abs(p.x - at.x) < size(c, a) * 0.6 + 0.4;


function toAnother(c, a, plan) {
  const been = [...(plan.been ?? []), plan.brood];
  const to = been.length < 3 && grubsOf(c, a.room).filter((b) => !been.includes(b.id)).map((b) => ({ b, p: placeAt(c, a, b) })).filter(({ b, p }) => !behind(c, a, p, broodAt(c.home, b))).sort((m, n) => m.p.cost - n.p.cost)[0];
  a.jam = 0;
  if (to) go(c, a, { kind: 'brood', brood: to.b.id, been }, to.p.x, to.p.z, 0); else a.load = null;
}

export function busyAtHome(c, a, first = false) { 
  if (a.tell > 0) { if (tellSister(c, a)) return true; a.tell = 0; }
  if (a.chore && answerFeast(c, a)) return true;
  if (first) return false;
  const r = c.home.room(a.room), garden = r.kind === 'garden', small = a.caste === 'minim';
  if (rand(c) < 0.25 && washSister(c, a)) return true; 
  if (garden && !small && a.who.likes === 'clean' && rand(c) < 0.6 && toWaste(c, a)) return true;
  if (garden && small) {
    const taken = (s) => c.ants.reduce((n, q) => n + (q.plan?.scrap === s.id || q.act?.scrap === s.id), 0);
    const s = c.scraps.find((o) => o.room === a.room && LEAVES[o.kind].like && taken(o) < Math.min(3, o.left));
    if ((a.room === FIRST || a.room === c.warm?.room) && c.t - (c.home.fed ??= c.t) > HUNGRY && (!s || taken(s)) ) { const g = grubsOf(c, a.room); if (g.length) { c.home.fed = c.t; return pick(c, a, 'brood', { brood: aGrub(c, a, g) }); } } 
    if (s && rand(c) < (taken(s) ? 0.7 : 1)) return beside(c, a, { kind: 'clip', scrap: s.id }, s, nose(c, a) + 0.3);
    if (!s && a.room === LARDER && c.store > 1 && rand(c) < 0.6) return toLarder(c, a, 'take');
    const grubs = grubsOf(c, a.room);
    if (a.room === FIRST || grubs.length) {
      if (grubs.length && rand(c) < (a.who.likes === 'brood' ? 0.6 : 0.25)) { c.home.fed = c.t; return pick(c, a, 'brood', { brood: aGrub(c, a, grubs) }); }
      if (a.room === FIRST && rand(c) < (a.who.likes === 'queen' ? 0.7 : 0.35)) return toQueen(c, a);
    }
  }
  return takeUp(c, a);
}

function toLarder(c, a, kind) {
  const h = larderAt(c.home.room(a.room)), p = apart(c, a, () => ({ x: h.x + (rand(c) * 2 - 1) * h.rx * 0.8, z: h.z + h.rz + size(c, a) * 0.75 }));
  return go(c, a, { kind }, p.x, p.z, 0);
}


export const AIR = 1.1; 

export function level(room, x, far = 0) {
  if (Math.abs(x - room.x) + far * 0.6 > room.hw) return false; 
  const m = moundOf(room);
  return room.kind !== 'garden' || Math.abs(x - m.x) - far > m.hw;
}

export function bath(c, a, b, { x: bx, z } = b) {
  const r = c.home.room(b.room), sa = size(c, a), sb = size(c, b), gap = touching(sa, sb, 1), q = queenAt(c), h = heapIn(c, r);
  for (const s of a.x < bx ? [-1, 1] : [1, -1]) {
    const x = bx + s * gap;
    if (onFloor(r, x) !== x || onFloor(r, bx) !== bx || !level(r, x, sa * 0.6) || !level(r, bx, sb * 0.6)) continue;
    const lo = Math.min(x - sa * 0.6, bx - sb * 0.6) - AIR, hi = Math.max(x + sa * 0.6, bx + sb * 0.6) + AIR;
    if (h && h.x + h.rx > lo + AIR && h.x - h.rx < hi - AIR && z < h.z + h.rz + 0.6 * Math.max(sa, sb)) continue; 
    if (r.id === FIRST && q.x + 1.6 > lo && q.x - 1.6 < hi) continue;
    if (!c.ants.some((o) => o !== a && o !== b && o.zone === 'nest' && o.room === b.room && !(o.path && o.onPath) && o.x > lo && o.x < hi)) return { x, z };
  }
  return null;
}
export function washSister(c, a) {
  const far = (o) => Math.hypot(o.x - a.x, o.z - a.z);
  const all = c.ants.filter((o) => o !== a && o.zone === 'nest' && o.room === a.room && atRest(o) && !(o.wait > NEWBORN)).sort((p, q) => far(p) - far(q));
  for (const b of all) {
    const at = bath(c, a, b);
    if (!at) continue;
    Object.assign(b, { state: 'rest', wait: Math.max(b.wait, 7) }); 
    return go(c, a, { kind: 'groom', with: b.id }, at.x, at.z, 0);
  }
  const b = all[0], r = c.home.room(a.room); 
  for (let i = 0; b && i < 6; i++) {
    const to = { x: onFloor(r, r.x + (rand(c) * 2 - 1) * r.hw), z: (rand(c) * 2 - 1) * 2.5 }, at = bath(c, a, b, to);
    if (!at) continue;
    stroll(b, to.x, to.z, 16);
    return go(c, a, { kind: 'groom', with: b.id, until: c.t + 14 }, at.x, at.z, 0);
  }
  return false;
}

export function inTheWay(c, a, x, z) {
  const q = queenAt(c);
  if (a.room === FIRST && ((z < q.z && Math.abs(x - q.x) < 2.6) || !inView(c.home, c.brood, x, z, size(c, a)))) return true;
  if (a.room === FIRST) { const f = atFace(c, 1), s = size(c, a); if (Math.abs(x - f.x) < 0.9 + s * 0.6 && Math.abs(z - f.z) < 0.7 + s * 0.6) return true; } 
  return c.ants.some((o) => o !== a && o.act?.kind === 'groom' && o.room === a.room && Math.abs(o.x - x) < size(c, o) * 0.6 + size(c, a) * 0.6 + AIR);
}

function tellSister(c, a) {
  const l = c.leaves.find((o) => o.id === a.knows);
  if (!l || c.ants.reduce((n, o) => n + (o.knows === l.id), 0) >= crewSize(c, l)) return false;
  const far = (o) => Math.hypot(o.x - a.x, o.z - a.z) + (o.who.likes === 'fetch' ? 0 : 4);
  const b = c.ants.filter((o) => o !== a && o.caste === 'media' && o.zone === 'nest' && o.room === a.room && !o.knows && !o.path && !o.digs && !o.call && !o.tell && !serves(o) && ((!o.load && (free(o) || (o.plan && !o.act))) || ownTime(o))).sort((p, q) => far(p) - far(q))[0];
  if (!b && c.ants.some((o) => o.caste === 'media' && o.zone === 'nest' && o.room === a.room && !o.path && !o.knows && serves(o))) { Object.assign(a, { state: 'rest', wait: 0.3 }); return true; } 
  if (!b) { 
    const news = (r) => grown(c) && c.ants.some((o) => o !== a && o.knows === l.id && o.tell > 0 && o.zone === 'nest' && (o.goal ?? o.room) === r.id); 
    const idle = (r) => r.id !== a.room && !news(r) && c.ants.some((o) => o.caste === 'media' && o.zone === 'nest' && o.room === r.id && !o.knows && !o.path && !o.digs);
    const to = gardenRooms(c).filter(idle).map((r) => ({ id: r.id, len: pathBetween(c.home, a.room, r.id, c.rooms)?.len ?? Infinity })).sort((p, q) => p.len - q.len)[0];
    return !!to && to.len < (grown(c) ? 90 : 45) && sendTo(c, a, to.id);
  }
  a.tell--;
  Object.assign(b, { state: 'rest', plan: null, act: null, load: null, wait: 7 }); 
  return go(c, a, { kind: 'tell', with: b.id }, b.x, b.z, gapTo(c, a, b));
}
const NEWBORN = 12; 

export const ownTime = (o) => (!!o.act && !o.act.with && (['eat', 'clean', 'sniff', 'sip', 'weed', 'dump'].includes(o.act.kind) || (o.act.kind === 'pluck' && o.plan?.what === 'eat'))) || (!o.act && o.plan?.kind === 'eat');
const atRest = (o) => free(o) && !o.load && !o.path && !o.digs && !o.call && (o.state === 'rest' || o.state === 'work');
function toWaste(c, a) {
  const bad = c.scraps.find((s) => s.room === a.room && !LEAVES[s.kind].like);
  if (!bad && c.waste <= 1) return false;
  const way = (id) => pathBetween(c.home, a.room, id, c.rooms)?.len ?? Infinity;
  const to = c.rooms.filter((id) => c.home.room(id).kind === 'waste' && way(id) < Infinity).sort((p, q) => way(p) - way(q))[0];
  if (!to || !sendTo(c, a, to)) return false;
  a.load = 'waste';
  if (bad) c.scraps.splice(c.scraps.indexOf(bad), 1);
  return true;
}


const retry = (plan, gap) => ({ ...plan, gap, again: (plan.again ?? 0) + (gap < (plan.gap ?? Infinity) - 0.02 ? 0 : 1) });

export function arrived(c, a) {
  const { plan } = a;
  a.plan = null; a.wait = Math.min(a.wait, 0.4);
  if (['brood', 'clip', 'sip', 'queen', 'lift', 'lay', 'mould'].includes(plan.kind) && Math.hypot(a.gx - a.x, a.gz - a.z) > 0.9) { 
    a.jam = 0;
    const next = retry(plan, plan.kind === 'clip' ? Math.hypot(a.gx - a.x, a.gz - a.z) : Infinity );
    if (next.again < 5) go(c, a, next, a.gx, a.gz, 0); else if (plan.kind === 'brood') toAnother(c, a, plan); else if (plan.kind === 'lay') handsOn(c, a, plan);  else a.load = null;
    return;
  }
  if (plan.kind === 'lift' || plan.kind === 'lay') { handsOn(c, a, plan); return; }
  if (plan.kind === 'mould') { const of = tuftOf(c, plan); if (of) begin(c, a, 'weed', of); return; } 
  if (plan.kind === 'aside') return; 
  if (plan.kind === 'groom') {
    const b = c.ants.find((o) => o.id === plan.with);
    if (b?.state === 'stroll' && b.room === a.room && free(b) && c.t < plan.until) { go(c, a, plan, a.x, a.z, 0); return; } 
    const at = b && b.zone === 'nest' && b.room === a.room && atRest(b) && Math.hypot(b.x - a.x, b.z - a.z) < 3 && bath(c, a, b);
    if (!at) return;
    
    if (Math.abs(b.x - a.x) > Math.abs(b.x - at.x) * 0.6 && level(c.home.room(a.room), a.x, 0.15)) together(c, 'groom', a, b);
    else if ((plan.again ?? 0) < 3) { a.jam = 0; b.wait = Math.max(b.wait, 4); go(c, a, { ...plan, again: (plan.again ?? 0) + 1 }, at.x, at.z, 0); }
  } else if (plan.kind === 'tell') {
    const b = c.ants.find((o) => o.id === plan.with);
    if (!b || b.zone !== 'nest' || b.room !== a.room || !atRest(b) || b.knows || Math.hypot(b.x - a.x, b.z - a.z) > 3) return;
    together(c, 'greet', a, b);
    Object.assign(b, { knows: a.knows, been: 0, by: a.by, tired: 0, tell: grown(c) ? 2 : 0, wait: 1 + rand(c) * 3 * b.who.patience }); 
    emit(c, 'told', { id: b.id, by: a.id });
  } else if (plan.kind === 'clip') {
    const s = c.scraps.find((o) => o.id === plan.scrap);
    if (!s) return;
    const gap = Math.hypot(s.x - a.x, s.z - a.z);
    if (gap > nose(c, a) + 0.65) { 
      const next = retry(plan, gap);
      if (next.again > 6) return;
      beside(c, a, next, s, nose(c, a) + 0.3); return;
    }
    begin(c, a, s.licked ? 'clip' : 'rinse', { scrap: s.id, at: { x: s.x, z: s.z } }); 
  } else if (plan.kind === 'sip') {
    const s = c.scraps.find((o) => o.id === plan.sip);
    if (s) begin(c, a, 'sip', { at: { x: s.x, z: s.z } });
  } else if (plan.kind === 'pick') {
    a.plan = { ...plan, kind: plan.what };
    begin(c, a, 'pluck');
  } else if (plan.kind === 'serve') {
    const f = atFace(c, size(c, a));
    const off = Math.hypot(f.x - a.x, f.z - a.z);
    a.jam = 0;
    const next = retry(plan, off);
    if (off > 0.5 && next.again < 5) { go(c, a, next, f.x, f.z, 0); return; } 
    if (off > 0.9) { a.load = null; return; } 
    begin(c, a, 'serve', { at: queenAt(c) });
  } else if (plan.kind === 'take' || plan.kind === 'stow') {
    begin(c, a, plan.kind === 'take' ? 'clip' : 'dump', { heap: true, at: { x: a.x, z: larderAt(c.home.room(a.room)).z + larderAt(c.home.room(a.room)).rz } }); 
  } else if (plan.kind === 'sort') {
    a.load = 'waste';
    const h = heapAt(c.home.room(a.room)); begin(c, a, 'sort', { at: { x: h.x, z: h.z } });
  } else if (plan.kind === 'brood') {
    const b = c.brood.find((o) => o.id === plan.brood);
    if (!b) return;
    const at = broodAt(c.home, b), again = (plan.again ?? 0) + 1;
    const hid = behind(c, a, a, at); 
    if (hid || Math.hypot(at.x - a.x, at.z - a.z) > nose(c, a) + 0.65) { 
      if (again > 5) { toAnother(c, a, plan); return; }
      const to = placeAt(c, a, b); go(c, a, { ...plan, again }, to.x, to.z, 0); return;
    }
    begin(c, a, 'brood', { at, brood: b.id });
  } else if (plan.kind === 'queen') {
    if (inView(c.home, [], a.x, a.z, size(c, a))) begin(c, a, 'queen', { at: queenAt(c) });
    else if (plan.again < 5) toQueen(c, a, plan.again + 1); 
  }
  else begin(c, a, plan.kind);
}
function finish(c, a, act) {
  if (a.zone === 'nest') a.wait = Math.min(a.wait, 0.6); 
  if (act.kind === 'pluck') {
    if (a.plan?.what === 'serve') { const f = atFace(c, size(c, a)); a.load = 'tuft'; go(c, a, a.plan, f.x, f.z, 0); return; }
    if (a.plan?.what === 'eat') { dine(c, a); return; }
    const b = c.brood.find((o) => o.id === a.plan?.brood);
    if (!b) { a.plan = null; return; }
    const at = placeAt(c, a, b);
    a.load = 'tuft';
    go(c, a, a.plan, at.x, at.z, 0);
  } else if (act.kind === 'clip') {
    const s = act.heap ? null : c.scraps.find((o) => o.id === act.scrap), kind = act.heap ? c.larder.at(-1) : s?.kind;
    if (!kind) return;
    if (s && --s.left <= 0) c.scraps.splice(c.scraps.indexOf(s), 1);
    a.load = 'bit'; a.bit = kind;
    const m = moundOf(c.home.room(a.room));
    const spot = () => ({ x: m.x + (rand(c) * 2 - 1) * m.hw * 0.5, z: rand(c) * 4 - 1 }); 
    const seen = () => { let p = spot(); for (let i = 0; i < 6 && a.room === FIRST && !inView(c.home, c.brood, p.x, p.z, size(c, a)); i++) p = spot(); return p; };
    const p = apart(c, a, seen); 
    go(c, a, { kind: 'plant' }, p.x, p.z, 0); 
  } else if (act.kind === 'plant') { 
    const far = nose(c, a);
    a.load = null;
    c.sown.push({ room: a.room, kind: a.bit, x: onFloor(c.home.room(a.room), a.x + Math.cos(a.h) * far), z: clamp(a.z + Math.sin(a.h) * far, -WALK_Z, WALK_Z), t: SOWN_LASTS });
    if (c.sown.length > SOWN) c.sown.shift();
  } else if (act.kind === 'rinse') {
    const s = c.scraps.find((o) => o.id === act.scrap);
    if (s) { s.licked = true; begin(c, a, 'clip', { scrap: s.id, at: act.at }); }
  } else if (act.kind === 'give') {
    if (!a.tell && !(a.knows && grown(c)) && rand(c) < 0.5 && !c.ants.some((o) => o !== a && o.zone === 'nest' && o.room === a.room && (o.carry || o.act?.kind === 'give' || o.act?.kind === 'sip') && Math.hypot(o.x - a.x, o.z - a.z) < 5)) begin(c, a, 'sip', { at: act.at }); 
  } else if (act.kind === 'weed') { if (act.mould) mouldOff(c, act.mould); clearAway(c, a); }
  else if (act.kind === 'free') { freed(c); if (!a.load && !a.digs) a.load = 'earth'; }
  else if (act.kind === 'sort') layOn(c, a);
  else if (act.kind === 'heave') { c.home.litter = c.home.litter.filter((p) => p.id !== a.heaves); a.load = 'pebble'; a.at = null; }
  else if (['brood', 'dump', 'serve', 'eat'].includes(act.kind)) { a.load = null; if (act.kind === 'serve') served(c); }
}

export function layDown(c, a, kind) {
  if (a.room === LARDER && LEAVES[kind].like && c.scraps.filter((s) => s.room === LARDER).length >= 3) { a.load = 'bit'; a.bit = kind; toLarder(c, a, 'stow'); return; } 
  const r = c.home.room(a.room), ahead = size(c, a) * 1.2, x = onFloor(r, a.x + (a.tx < 0 ? -ahead : ahead)), lane = () => clamp(a.z + (rand(c) - 0.5) * 3, -3.2, 3.2);
  let z = lane();
  for (let i = 0; i < 6 && a.room === FIRST && ![-0.5, 0.5].every((k) => inView(c.home, c.brood, x + k, z, 0.42)); i++) z = lane(); 
  const s = { id: c.nextId++, room: a.room, kind, x, z, h: rand(c) * 6, of: 5, left: 5, t: SCRAP_LASTS };
  c.scraps.push(s);
  if (c.scraps.length > SCRAPS) c.scraps.shift();
  begin(c, a, 'give', { at: { x: s.x, z: s.z } });
}
export const dump = (c, a) => begin(c, a, 'dump');




export function smell(c, a) {
  if ((a.smelt ??= c.t + rand(c) * 4) > c.t || c.home.mouths.some((m) => a.state !== 'post' && Math.hypot(m.x - a.x, a.y) < 3)) return false;
  a.smelt = c.t + 5 + rand(c) * 5;
  begin(c, a, 'sniff');
  return true;
}



export function pause(c, a) {
  if ((a.smelt ??= c.t + rand(c) * 4) > c.t) return false;
  a.smelt = c.t + 1;
  if (a.carry || a.load || a.digs || a.knows || a.chore || a.call || a.tell > 0 || a.y > -3 || a.path.len - a.s < 3 || a.s < 3) return false;
  if (c.ants.some((o) => o !== a && o.zone === 'nest' && o.path && o.onPath && Math.hypot(o.x - a.x, o.y - a.y) < 5)) return false;
  a.smelt = c.t + 5 + rand(c) * 4;
  begin(c, a, 'clean', { t: 1.7, span: 1.7 });
  return true;
}


export function guard(c, a, dt, speed) {
  const m = c.home.mouths.find((o) => o.id === a.post);
  a.state = 'post';
  if (Math.hypot(m.x + Math.cos(m.away) * 1.2 - a.x, 2.6 - a.y) > 0.3) { steer(c, a, m.x + Math.cos(m.away) * 1.2, 2.6, speed, dt); return; }
  a.h = turn(a.h, Math.atan2(-a.y, m.x - a.x), 0.15);
  if (a.next > c.t) return;
  const b = c.ants.find((o) => o !== a && o.zone === 'arena' && o.state === 'home' && free(o) && !(o.felt > c.t) && Math.hypot(o.x - a.x, o.y - a.y) < 2.4);
  if (b) { together(c, 'feel', a, b); a.next = c.t + 2.2; b.felt = c.t + 20; } else smell(c, a);
}


export function calmDown(c) {
  c.scraps = []; c.sown = [];
  for (const a of c.ants) Object.assign(a, { act: null, plan: null, alarm: null, call: null, startle: 0, tell: 0, chore: null, heaves: 0, shy: rand(c) * 8 });
}
