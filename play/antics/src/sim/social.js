







import { broodAt, moundOf, onFloor, pathBetween, queenAt, WALK_Z } from './home.js';
import { LEAVES } from './species.js';
import { clamp, emit, rand, sendTo, stroll, turn } from './moves.js';
import { FIRST, gardenRooms } from './places.js';
import { steer, touching } from './steer.js';
import { crewSize, grown, roomInCrew } from './ground.js';
export { FIRST } from './places.js';


const SPAN = { greet: 1.3, pass: 1.6, feel: 1, groom: 6, clean: 3, queen: 6, pluck: 1.6, brood: 3.5, give: 1.2, clip: 2.8, plant: 2, dump: 1.4 };
export const ACTS = Object.keys(SPAN);
const SCRAPS = 24, SCRAP_LASTS = 90; 

const deep = (a) => (a.zone === 'arena' ? a.y : a.z);
const free = (a) => !a.act && !a.plan && !a.leaf && !(a.startle > 0) && a.zone !== 'leaf';
const size = (c, a) => c.species.castes[a.caste].scale;
const nose = (c, a) => size(c, a) * 0.95; 


function gapTo(c, a, b) {
  const d = Math.hypot(a.x - b.x, deep(a) - deep(b)) || 0.01;
  return touching(size(c, a), size(c, b), (Math.cos(b.h) * (a.x - b.x) + Math.sin(b.h) * (deep(a) - deep(b))) / d);
}
function begin(c, a, kind, more = {}) {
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
  for (const s of c.scraps) s.t -= dt;
  if (c.scraps.some((s) => s.t <= 0)) c.scraps = c.scraps.filter((s) => s.t > 0);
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
  if (a.path && a.onPath) { 
    const mid = (deep(a) + deep(b)) / 2;
    a.z += clamp(mid + (Math.sign(deep(a) - deep(b)) || 1) * 0.3 - a.z, -3 * dt, 3 * dt);
  } else if (act.kind === 'groom' && act.role === 'has') { a.h = turn(a.h, Math.atan2(b.z - a.z, b.x - a.x), 0.2); 
  } else {
    const to = b ? { x: b.x, z: deep(b) } : act.at;
    const d = to ? Math.hypot(to.x - a.x, to.z - deep(a)) : 0;
    if (d > 0.05) a.h = turn(a.h, Math.atan2(to.z - deep(a), to.x - a.x), 0.2);
    if (b && d > 0.05) { 
      const k = clamp(d - gapTo(c, a, b), -1.6 * dt, 0.5 * dt) / d, x = a.x + (to.x - a.x) * k, z = clamp(deep(a) + (to.z - deep(a)) * k, -WALK_Z, WALK_Z);
      if (a.zone === 'arena') { a.x = clamp(x, c.home.x0 + 0.4, c.home.x1 - 0.4); a.y = z; } else { a.x = onFloor(c.home.room(a.room), x); a.z = z; }
    }
  }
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




function go(c, a, plan, x, z, gap) {
  const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz) || 1;
  a.plan = plan;
  stroll(a, onFloor(c.home.room(a.room), x + (dx / d) * gap), z + (dz / d) * gap, 16);
  return true;
}

export function busyAtHome(c, a, first = false) { 
  if (a.tell > 0) { if (tellSister(c, a)) return true; a.tell = 0; }
  if (first) return false;
  const r = c.home.room(a.room), garden = r.kind === 'garden', small = a.caste === 'minim';
  if (rand(c) < 0.12 && washSister(c, a)) return true; 
  if (garden && !small && a.who.likes === 'clean' && rand(c) < 0.6 && toWaste(c, a)) return true;
  if (garden && small) {
    const taken = (s) => c.ants.reduce((n, q) => n + (q.plan?.scrap === s.id || q.act?.scrap === s.id), 0);
    const s = c.scraps.find((o) => o.room === a.room && LEAVES[o.kind].like && taken(o) < Math.min(3, o.left));
    if (s && rand(c) < 0.7) return go(c, a, { kind: 'clip', scrap: s.id }, s.x, s.z, nose(c, a) + 0.3);
    if (a.room === FIRST) {
      const { egg, larva } = c.species.stages, grubs = c.brood.filter((b) => b.age >= egg && b.age < egg + larva);
      if (grubs.length && rand(c) < (a.who.likes === 'brood' ? 0.6 : 0.25)) { a.plan = { kind: 'brood', brood: grubs[Math.floor(rand(c) * grubs.length)].id }; begin(c, a, 'pluck'); return true; }
      if (rand(c) < (a.who.likes === 'queen' ? 0.7 : 0.35)) { const q = queenAt(c), at = rand(c) * Math.PI;  return go(c, a, { kind: 'queen' }, q.x + Math.cos(at) * 2.1, q.z + Math.sin(at) * 1.1, 0); }
    }
  }
  const j = rand(c);
  if (j < 0.22 && washSister(c, a)) return true;
  if (j > 0.88) { begin(c, a, 'clean'); return true; }
  return false;
}


export const AIR = 1.1; 

export function level(room, x, far = 0) {
  if (Math.abs(x - room.x) + far * 0.6 > room.hw) return false; 
  const m = moundOf(room);
  return room.kind !== 'garden' || Math.abs(x - m.x) - far > m.hw;
}

export function bath(c, a, b, { x: bx, z } = b) {
  const r = c.home.room(b.room), sa = size(c, a), sb = size(c, b), gap = touching(sa, sb, 1), q = queenAt(c);
  for (const s of a.x < bx ? [-1, 1] : [1, -1]) {
    const x = bx + s * gap;
    if (onFloor(r, x) !== x || onFloor(r, bx) !== bx || !level(r, x, sa * 0.6) || !level(r, bx, sb * 0.6)) continue;
    const lo = Math.min(x - sa * 0.6, bx - sb * 0.6) - AIR, hi = Math.max(x + sa * 0.6, bx + sb * 0.6) + AIR;
    if (r.id === FIRST && q.x + 1.6 > lo && q.x - 1.6 < hi) continue;
    if (!c.ants.some((o) => o !== a && o !== b && o.zone === 'nest' && o.room === b.room && !(o.path && o.onPath) && o.x > lo && o.x < hi)) return { x, z };
  }
  return null;
}
function washSister(c, a) {
  const far = (o) => Math.hypot(o.x - a.x, o.z - a.z);
  const all = c.ants.filter((o) => o !== a && o.zone === 'nest' && o.room === a.room && atRest(o)).sort((p, q) => far(p) - far(q));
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
  if (a.room === FIRST && z < q.z && Math.abs(x - q.x) < 2.6) return true;
  return c.ants.some((o) => o !== a && o.act?.kind === 'groom' && o.room === a.room && Math.abs(o.x - x) < size(c, o) * 0.6 + size(c, a) * 0.6 + AIR);
}

function tellSister(c, a) {
  const l = c.leaves.find((o) => o.id === a.knows);
  if (!l || c.ants.reduce((n, o) => n + (o.knows === l.id), 0) >= crewSize(c, l)) return false;
  const far = (o) => Math.hypot(o.x - a.x, o.z - a.z) + (o.who.likes === 'fetch' ? 0 : 4);
  const b = c.ants.filter((o) => o !== a && o.caste === 'media' && o.zone === 'nest' && o.room === a.room && !o.knows && !o.path && !o.digs && !o.call && !o.load && !o.tell && (free(o) || (o.plan && !o.act))).sort((p, q) => far(p) - far(q))[0];
  if (!b) { 
    const news = (r) => grown(c) && c.ants.some((o) => o !== a && o.knows === l.id && o.tell > 0 && o.zone === 'nest' && (o.goal ?? o.room) === r.id); 
    const idle = (r) => r.id !== a.room && !news(r) && c.ants.some((o) => o.caste === 'media' && o.zone === 'nest' && o.room === r.id && !o.knows && !o.path && !o.digs);
    const to = gardenRooms(c).filter(idle).map((r) => ({ id: r.id, len: pathBetween(c.home, a.room, r.id, c.rooms)?.len ?? Infinity })).sort((p, q) => p.len - q.len)[0];
    return !!to && to.len < (grown(c) ? 90 : 45) && sendTo(c, a, to.id);
  }
  a.tell--;
  Object.assign(b, { state: 'rest', plan: null, wait: 7 }); 
  return go(c, a, { kind: 'tell', with: b.id }, b.x, b.z, gapTo(c, a, b));
}
const atRest = (o) => free(o) && !o.path && !o.digs && !o.call && (o.state === 'rest' || o.state === 'work');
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

export function arrived(c, a) {
  const { plan } = a;
  a.plan = null; a.wait = Math.min(a.wait, 0.4);
  if (plan.kind === 'groom') {
    const b = c.ants.find((o) => o.id === plan.with);
    if (b?.state === 'stroll' && b.room === a.room && free(b) && c.t < plan.until) { go(c, a, plan, a.x, a.z, 0); return; } 
    if (b && b.zone === 'nest' && b.room === a.room && atRest(b) && Math.hypot(b.x - a.x, b.z - a.z) < 3 && bath(c, a, b)) together(c, 'groom', a, b);
  } else if (plan.kind === 'tell') {
    const b = c.ants.find((o) => o.id === plan.with);
    if (!b || b.zone !== 'nest' || b.room !== a.room || !atRest(b) || b.knows || Math.hypot(b.x - a.x, b.z - a.z) > 3) return;
    together(c, 'greet', a, b);
    Object.assign(b, { knows: a.knows, been: 0, by: a.by, tired: 0, tell: grown(c) ? 2 : 0, wait: 1 + rand(c) * 3 * b.who.patience }); 
    emit(c, 'told', { id: b.id, by: a.id });
  } else if (plan.kind === 'clip') {
    const s = c.scraps.find((o) => o.id === plan.scrap);
    if (s) begin(c, a, 'clip', { scrap: s.id, at: { x: s.x, z: s.z } });
  } else if (plan.kind === 'brood') {
    const b = c.brood.find((o) => o.id === plan.brood);
    if (b) begin(c, a, 'brood', { at: broodAt(c.home, b) });
  } else if (plan.kind === 'queen') begin(c, a, 'queen', { at: queenAt(c) });
  else begin(c, a, plan.kind);
}
function finish(c, a, act) {
  a.wait = Math.min(a.wait, 0.6);
  if (act.kind === 'pluck') {
    const b = c.brood.find((o) => o.id === a.plan?.brood);
    if (!b) { a.plan = null; return; }
    const at = broodAt(c.home, b);
    a.load = 'tuft';
    go(c, a, a.plan, at.x, at.z, nose(c, a) + 0.25);
  } else if (act.kind === 'clip') {
    const s = c.scraps.find((o) => o.id === act.scrap);
    if (!s) return;
    if (--s.left <= 0) c.scraps.splice(c.scraps.indexOf(s), 1);
    a.load = 'bit'; a.bit = s.kind;
    const m = moundOf(c.home.room(a.room));
    go(c, a, { kind: 'plant' }, m.x + (rand(c) * 2 - 1) * m.hw * 0.5, (rand(c) * 2 - 1) * 2.6, 0); 
  } else if (act.kind === 'plant' || act.kind === 'brood' || act.kind === 'dump') a.load = null;
}

export function layDown(c, a, kind) {
  const r = c.home.room(a.room), ahead = size(c, a) * 1.2, z = clamp(a.z + (rand(c) - 0.5) * 3, -3.2, 3.2);
  const s = { id: c.nextId++, room: a.room, kind, x: onFloor(r, a.x + (a.tx < 0 ? -ahead : ahead)), z, h: rand(c) * 6, of: 5, left: 5, t: SCRAP_LASTS };
  c.scraps.push(s);
  if (c.scraps.length > SCRAPS) c.scraps.shift();
  begin(c, a, 'give', { at: { x: s.x, z: s.z } });
}
export const dump = (c, a) => begin(c, a, 'dump');




export function guard(c, a, dt, speed) {
  const m = c.home.mouths.find((o) => o.id === a.post);
  a.state = 'post';
  if (Math.hypot(m.x + Math.cos(m.away) * 1.2 - a.x, 2.6 - a.y) > 0.3) { steer(c, a, m.x + Math.cos(m.away) * 1.2, 2.6, speed, dt); return; }
  a.h = turn(a.h, Math.atan2(-a.y, m.x - a.x), 0.15);
  if (a.next > c.t) return;
  const b = c.ants.find((o) => o !== a && o.zone === 'arena' && o.state === 'home' && free(o) && !(o.felt > c.t) && Math.hypot(o.x - a.x, o.y - a.y) < 2.4);
  if (b) { together(c, 'feel', a, b); a.next = c.t + 2.2; b.felt = c.t + 20; }
}


export function calmDown(c) {
  c.scraps = [];
  for (const a of c.ants) Object.assign(a, { act: null, plan: null, alarm: null, call: null, startle: 0, tell: 0, shy: rand(c) * 8 });
}
