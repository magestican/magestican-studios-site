






import { addWay, dropWay, facePath, isOpen, pathBetween, reversed } from './home.js';
import { DIG } from './species.js';
import { clamp, emit, rand, sendTo } from './moves.js';
import { steer } from './steer.js';
import { MOST } from './stores.js';
import { growWay } from './ways.js';
import { ownTime } from './social.js';

const HEAP = { room: 3, way: 1, widen: 0.5, fill: -1 }; 
const wayOf = (c) => c.ways.find((w) => w.id === c.dig.id);

export const diggersWanted = (c) => (c.dig ? Math.min(DIG.most, 2 + Math.floor(c.ants.length / 40)) : 0);

export const digSeconds = (c) => (c.dig.job === 'room' ? Math.min(DIG.max, DIG.first * 2 ** (c.rooms.length - 1)) : Math.min(DIG.way.max, DIG.way.first * 2 ** (c.dugWays / 2)) * (c.dig.job === 'way' ? 1 : 0.5));
const crumbs = (c) => (digSeconds(c) * diggersWanted(c)) / DIG.trip;


export function planDig(c, room, dt) {
  if (room && c.dig?.job !== 'room') { c.dig = { id: room.id, job: 'room', done: 0 }; return; }
  if (c.dig || (c.wayIn -= dt) > 0) return;
  const begun = c.ways.find((w) => !w.open && !w.filling), filling = c.ways.find((w) => w.filling);
  if (filling) { c.dig = { id: filling.id, job: 'fill' }; return; }
  if (begun) { c.dig = { id: begun.id, job: 'way' }; return; }
  const small = c.ways.find((w) => w.open && !w.to && w.wide < 1);
  if (small && c.dugWays % 2) { c.dig = { id: small.id, job: 'widen' }; return; }
  const way = growWay(c.home, c.rooms, `way${c.nextId}`, () => rand(c));
  if (way) {
    c.nextId++;
    c.ways.push(way); addWay(c.home, way);
    c.dig = { id: way.id, job: 'way' };
    emit(c, 'dig', { id: way.id });
    return;
  }
  const old = c.ways.find((w) => w.open && !w.to && !c.ways.some((o) => o.from === w.id) && !c.ants.some((a) => a.room === w.id || a.goal === w.id));
  if (old && c.ways.length > 1) { old.open = false; old.filling = true; c.home.paths.clear(); c.dig = { id: old.id, job: 'fill' }; } else c.wayIn = 900;
}


export function workOn(c, share) {
  const { dig } = c, w = wayOf(c);
  if (dig.job === 'room') dig.done += share;
  else if (dig.job === 'way') w.done = Math.min(1, w.done + share);
  else if (dig.job === 'widen') w.wide = Math.min(1, w.wide + share);
  else w.done = Math.max(0, w.done - share);
  if (dig.job === 'room' ? dig.done < 1 : dig.job === 'way' ? w.done < 1 : dig.job === 'widen' ? w.wide < 1 : w.done > 0) return;
  c.dig = null;
  if (dig.job === 'room') { c.rooms.push(dig.id); emit(c, 'room', { id: dig.id }); return; }
  c.wayIn = DIG.way.rest;
  if (dig.job === 'way') { w.open = true; c.dugWays++; c.home.paths.clear(); emit(c, 'way', { id: w.id }); }
  if (dig.job === 'widen') { c.dugWays++; emit(c, 'den', { id: w.id }); }
  if (dig.job === 'fill') { c.ways.splice(c.ways.indexOf(w), 1); dropWay(c.home, w); }
}
function heap(c, mouth, amount) {
  c.heaps[mouth.id] = Math.max(0.5, Math.min(MOST.earth, (c.heaps[mouth.id] ?? DIG.heap) + amount));
  mouth.heap = c.heaps[mouth.id];
}

export function digAway(c, dt) {
  if (!c.dig) return;
  const share = dt / digSeconds(c), out = mouthFrom(c, facePath(c.home, c.rooms, digNow(c)).from);
  if (out) heap(c, out, share * HEAP[c.dig.job]);
  workOn(c, share);
}
const digNow = (c) => ({ done: 0, ...c.dig });

function mouthFrom(c, room) {
  let best = null, top = Infinity;
  for (const m of c.home.mouths) { const p = pathBetween(c.home, room, m.id, c.rooms); if (p && p.len < top) { top = p.len; best = m; } }
  return best;
}




export function hire(c) {
  let short = diggersWanted(c) - c.ants.reduce((n, a) => n + !!a.digs, 0);
  if (short <= 0) return;
  const { from } = facePath(c.home, c.rooms, digNow(c));
  const idle = c.ants.filter((a) => a.zone === 'nest' && !a.digs && !a.path && !a.carry && ((!a.load && !a.act && !a.plan) || ownTime(a)) && (a.caste === 'media' || a.caste === 'minor') && pathBetween(c.home, a.room, from, c.rooms));
  idle.sort((a, b) => (b.who.likes === 'dig') - (a.who.likes === 'dig') || !!a.knows - !!b.knows || (b.caste === 'minor') - (a.caste === 'minor') || (b.room === from) - (a.room === from) || a.id - b.id);
  const fans = c.ants.some((a) => a.who.likes === 'dig' && !a.digs && a.zone === 'nest' && !a.carry && !a.knows && a.caste !== 'major');
  if (fans && idle[0]?.who.likes !== 'dig' && (c.dig.asked = (c.dig.asked ?? 0) + 1) < 15) return; 
  for (const a of idle.slice(0, short)) { Object.assign(a, { digs: true, act: null, plan: null, load: null, nap: false }); a.wait = Math.min(a.wait, 0.5); } 
}


export function digNext(c, a) {
  const fills = c.dig?.job === 'fill';
  if (c.dig && fills === !!a.load) { 
    const { from, path } = facePath(c.home, c.rooms, digNow(c));
    if (a.room !== from) { if (sendTo(c, a, from)) return; } else { Object.assign(a, { path, s: 0, hint: 0, onPath: false, goal: 'face', job: c.dig.id, state: 'walk' }); return; }
  }
  const out = mouthFrom(c, a.room);
  if ((a.load || c.dig) && out && sendTo(c, a, out.id)) return;
  a.digs = false; a.load = null; a.wait = 1;
}

export function followFace(c, a) {
  if (c.dig?.id !== a.job) return false;
  a.path = facePath(c.home, c.rooms, digNow(c)).path;
  a.s = Math.min(a.s, a.path.len);
  return true;
}
export function atFace(c, a) { Object.assign(a, { state: 'bite', wait: DIG.bite * (0.8 + 0.4 * rand(c)) }); }

export function bite(c, a, dt, ok) {
  const here = followFace(c, a), fills = here && c.dig.job === 'fill';
  if (here) workOn(c, (dt * ok) / (DIG.bite * crumbs(c)));
  if (here && c.dig && (a.wait -= dt) > 0) return false;
  if (here) { a.load = fills ? null : 'earth'; emit(c, 'bite', { id: a.id }); }
  a.path = reversed(a.path);
  Object.assign(a, { s: Math.max(0, a.path.len - a.s), hint: 0, onPath: true, goal: a.room, state: 'walk' });
  return true;
}


export function workOnFace(c, a, seconds) {
  const s = Math.min(seconds, a.wait - 0.05);
  if (s <= 0 || !followFace(c, a)) return;
  workOn(c, s / (DIG.bite * crumbs(c)));
  a.wait -= s;
}


export function atHeap(c, a, dt, speed) {
  const m = c.home.mouths.reduce((p, q) => (Math.abs(q.x - a.x) < Math.abs(p.x - a.x) ? q : p));
  if (a.state === 'heap') {
    a.at ??= { x: m.x + Math.cos(m.away) * (0.5 + rand(c) * 1.6), y: (rand(c) * 2 - 1) * 2.4 };
    if (steer(c, a, a.at.x, a.at.y, speed * (a.load ? c.species.laden + 0.2 : 1), dt)) Object.assign(a, { state: 'drop', wait: 1.1, at: null });
    return;
  }
  if (a.wait > 0) return;
  const amount = Math.abs(HEAP[c.dig?.job ?? 'way']) / (c.dig ? crumbs(c) : 30);
  if (a.load) { if (m.heap >= MOST.earth) emit(c, 'rolls', { x: a.x, y: a.y }); heap(c, m, amount); a.load = null; emit(c, 'crumb', { id: a.id }); } else if (c.dig?.job === 'fill') { heap(c, m, -amount); a.load = 'earth'; }
  if (!c.dig) a.digs = false;
  Object.assign(a, { state: 'home', wait: 30 });
}

export function digGoal(c) {
  if (!c.dig) return null;
  const { from } = facePath(c.home, c.rooms, digNow(c));
  return isOpen(c.home, from, c.rooms) ? from : null;
}
export const digProgress = (c) => (!c.dig ? 0 : c.dig.job === 'room' ? clamp(c.dig.done, 0, 1) : c.dig.job === 'widen' ? wayOf(c).wide : wayOf(c).done);
