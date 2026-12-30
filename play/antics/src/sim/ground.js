








import { pathBetween, WALK_Z } from './home.js';
import { BUSH, LEAVES } from './species.js';
import { clamp, emit, rand, sendTo } from './moves.js';
import { atHeap, digGoal } from './digging.js';
import { acting, begin, guard, nose, onCall, ownTime, smell } from './social.js';
import { loose, nurse, pebbleOf } from './chores.js';
import { MOST } from './stores.js';
import { aGarden, gardensBy, nearestMouth, openMouths, trailMouth } from './places.js';
import { GLASS, lean, steer } from './steer.js';
import { nightOf, walkersOf } from './hours.js';
import { KEEN, keen, loved } from './taste.js';
import { turnedBack } from './year.js';
import { stray } from './trouble.js';
import { onDryGround, roomAtDrop, smellsWater, toWater, wantsWater } from './water.js';

export const REASONS = ['scout', 'trail', 'fetch', 'guard', 'ride', 'dig', 'look', 'clear', 'drink', 'thirst', 'walk'];
const SMELL = 5; 
const STEP_ON = 5; 


export const paceOf = (c, a) => c.species.castes[a.caste].speed * a.who.pace * (a.brisk > c.t ? 1.5 : keen(a) ? KEEN : 1);



const GH = WALK_Z * 2 + 2; 
const cellAt = (c, x, y) => {
  const w = c.home.x1 - c.home.x0, i = Math.floor(x - c.home.x0), j = Math.floor(y + GH / 2);
  return i < 0 || j < 0 || i >= w || j >= GH ? -1 : j * w + i;
};
export const scentMap = (home) => new Float32Array((home.x1 - home.x0) * GH);
export const scentAt = (c, x, y) => { const k = cellAt(c, x, y); return k < 0 ? 0 : c.scent[k]; };



const wanted = (c, l) => l.left > 0 && !c.refused.includes(l.kind);
export const herLeaf = (c, a) => (a.knows && c.leaves.find((l) => l.id === a.knows && wanted(c, l))) || null;

const found = (c) => { const ids = new Set(); for (const a of c.ants) if (a.knows) ids.add(a.knows); return ids; };
const known = (c) => { const ids = found(c); return ids.size ? c.leaves.filter((o) => ids.has(o.id) && wanted(c, o)) : []; };
const crew = (c, l) => c.ants.reduce((n, a) => n + (a.knows === l.id), 0);


const unmet = (c) => { if (c.leaves.length < 2) return null; const ids = found(c); return c.leaves.findLast((o) => !ids.has(o.id) && wanted(c, o)) ?? null; };

export function crewSize(c, l) {
  const ids = found(c), cutters = c.ants.reduce((n, a) => n + (a.caste === 'media'), 0), known = c.leaves.filter((o) => (o === l || ids.has(o.id)) && wanted(c, o)).length;
  return Math.min(grown(c) ? 12 + Math.round(3 * nightOf(c)) : 10, l.left + 2, Math.max(3, Math.ceil((cutters * (grown(c) ? 0.8 : 0.6) * (loved(c, l.kind) ? 4 / 3 : 1)) / known)));
}


export function leafDoor(c, x) {
  const at = c.trail && openMouths(c).find((m) => m.id === c.trail);
  if (at && known(c).length) return at;
  const m = trailMouth(c, x);
  c.trail = m.id;
  return m;
}


export const grown = (c) => c.ants.length >= 45;
export const roomInCrew = (c, l) => crew(c, l) < crewSize(c, l);

function nextLeaf(c, a) {
  const l = grown(c) && a.been ? known(c).filter((o) => roomInCrew(c, o)).sort((p, q) => loved(c, q.kind) - loved(c, p.kind) || Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0] : null;
  Object.assign(a, { knows: l?.id ?? 0, been: 0 });
  return l;
}

const wayOut = (c, a, l) => openMouths(c).map((m) => ({ m, len: (pathBetween(c.home, a.room, m.id, c.rooms)?.len ?? Infinity) + Math.abs(m.x - l.x) })).reduce((p, q) => (q.len < p.len ? q : p)).m;
const away = (c, why) => c.ants.reduce((n, a) => n + (a.why === why && (a.zone !== 'nest' || !!a.goal?.startsWith('mouth'))), 0);


export function errand(c, a) {
  if (c.rain || a.tired > c.t) return false;
  const go = (why, mouth) => { if (!mouth || !sendTo(c, a, mouth.id)) return false; Object.assign(a, { why, at: null, round: null, place: null }); return true; };
  const water = wantsWater(c, a);
  if (water) { if (go(water, nearestMouth(c, c.drops.find((d) => d.id === a.drop)?.x ?? c.spring.x))) return true; a.drop = 0; }
  const l = herLeaf(c, a) ?? nextLeaf(c, a);
  if (a.caste === 'media' && c.store < MOST.leaf) {
    if (l && a.been !== l.id && !grown(c)) { 
      const out = c.home.told = (c.home.told ?? []).filter((t) => c.t - t < 20), cutters = c.ants.filter((o) => o.caste === 'media');
      if (out.length + cutters.filter((o) => o.why === 'trail' && o.zone === 'nest' && o.path && o.goal?.startsWith('mouth')).length >= Math.ceil(cutters.length / 3)) return false; 
    }
    a.keen = !!l && loved(c, l.kind);
    if (l) return go(a.been === l.id ? 'fetch' : 'trail', a.been === l.id ? wayOut(c, a, l) : c.home.mouths.find((m) => m.id === a.by) ?? leafDoor(c, l.x)); 
    const doors = openMouths(c), at = (m) => c.ants.reduce((n, o) => n + (o.why === 'scout' && (o.zone === 'nest' ? o.goal : o.by) === m.id), 0);
    const more = unmet(c) ? 1 : 0, quiet = !known(c).length, far = pathBetween(c.home, a.room, nearestMouth(c, a.x).id, c.rooms)?.len > 32;
    if (away(c, 'scout') < (doors.length + (quiet ? 1 : 0) + more) * (1 + Math.round(nightOf(c))) && rand(c) < (quiet ? 1 : 0.4 + 0.4 * a.who.bold + (a.who.likes === 'scout' ? 0.3 : 0)) * (far ? 0.2 : 1)) { 
      return go('scout', doors.map((m) => ({ m, n: at(m) * 40 + Math.abs(m.x - a.x) })).reduce((p, q) => (q.n < p.n ? q : p)).m);
    }
    return false;
  }
  const busy = known(c).filter((o) => crew(c, o) > 2);
  if (a.caste === 'minor') {
    const m = openMouths(c).find((o) => !c.ants.some((b) => b.why === 'guard' && b.post === o.id));
    if (m && rand(c) < 0.5) { a.post = m.id; return go('guard', m); }
    if (busy.length && away(c, 'guard') < openMouths(c).length + 1 + Math.floor(c.ants.length / 50) + Math.round(2 * nightOf(c)) && rand(c) < 0.3) { const o = busy[Math.floor(rand(c) * busy.length)]; a.post = ''; a.walks = o.id; return go('guard', leafDoor(c, o.x)); }
  }
  if (a.caste === 'major' || a.caste === 'minor') { 
    const m = nearestMouth(c, a.x), p = m && loose(c, m.x, 14);
    if (p && away(c, 'clear') < (busy.length ? openMouths(c).length : 1) && rand(c) < (a.caste === 'major' ? 0.7 : 0.35) && go('clear', m)) { a.heaves = p.id; return true; }
  }
  if (mayGo(c, a) && away(c, 'walk') < walkersOf(c)) { a.walks = busy[0]?.id ?? 0; a.brisk = c.t + 20; return go('walk', busy[0] ? leafDoor(c, busy[0].x) : nearestMouth(c, a.x)); }
  if (small(a) && (nightOf(c) < 0.5 || mayGo(c, a)) && busy.length && away(c, 'ride') < Math.min(3, 1 + busy.length) && rand(c) < (a.who.likes === 'ride' ? 0.6 : 0.1)) return go('ride', leafDoor(c, busy[0].x));
  return false;
}

const STAY = 4; 
const small = (a) => a.caste === 'minim';


const nursesToSpare = (c) => c.ants.reduce((n, o) => n + (small(o) && nurse(o) && o.zone === 'nest' && !o.goal?.startsWith('mouth')), 0) - STAY;
const mayGo = (c, a) => small(a) && (!nurse(a) || nursesToSpare(c) > 0);
const CALLS = 3; 

const callable = (c, a) => a.zone === 'nest' && !a.newborn && !a.path && (ownTime(a) || (!a.act && !a.plan && !a.load)) && !a.carry && !a.digs && !a.call && !a.sip && !(a.startle > 0);


function idleSmall(c, also = () => true) {
  let spare = nursesToSpare(c);
  return c.ants.filter((a) => small(a) && callable(c, a) && also(a)).filter((a) => !nurse(a) || spare-- > 0);
}
const callOut = (c, a, m, more) => sendTo(c, a, m.id) && Object.assign(a, { act: null, plan: null, load: null, at: null, round: null, place: null, nap: false, brisk: c.t + 20, ...more });
const lenTo = (c, a, m) => pathBetween(c.home, a.room, m.id, c.rooms)?.len ?? Infinity;
const BIG = 3; 


export function waterCall(c) {
  if (c.rain) return; 
  for (const d of c.drops) {
    const m = nearestMouth(c, d.x);
    let short = m ? roomAtDrop(c, d) : 0;
    if (short <= 0) continue;
    const near = (list) => list.map((a) => ({ a, n: lenTo(c, a, m) })).filter((o) => o.n < Infinity).sort((p, q) => p.n - q.n), go = ({ a }) => { if (callOut(c, a, m, { why: 'drink', drop: d.id })) short--; };
    const big = BIG - c.ants.reduce((n, a) => n + (a.caste === 'media' && a.drop === d.id), 0);
    if (!d.found && big > 0) near(c.ants.filter((a) => a.caste === 'media' && callable(c, a))).slice(0, big).forEach(go);
    near(idleSmall(c)).slice(0, Math.min(CALLS, Math.max(0, short))).forEach(go);
  }
}



export function nightCall(c) {
  const short = walkersOf(c) - away(c, 'walk');
  if (c.rain || short <= 0) return;
  const l = known(c).find((o) => crew(c, o) > 2), idle = idleSmall(c, (a) => !(a.tired > c.t));
  if (!idle.length) return;
  const by = openMouths(c).map((m) => { const list = idle.map((a) => ({ a, n: lenTo(c, a, m) })).sort((p, q) => p.n - q.n).slice(0, short); return { m, list, sum: list.reduce((n, o) => n + o.n, 0) }; });
  if (!by.length) return;
  const { m, list } = by.reduce((p, q) => (q.sum < p.sum ? q : p));
  for (const { a } of list.slice(0, CALLS)) callOut(c, a, m, { why: 'walk', walks: l?.id ?? 0 });
}


export function outOfDoors(c, a, m, dt) {
  if (turnedBack(c, a, m)) return false;
  a.door = (a.door ?? 0) + dt;
  if (a.door < 4 && (c.home.out ?? []).some((o) => Math.hypot(o.x - m.x, o.y - a.z) < o.r + 0.75)) return false;
  if (a.why === 'trail' && !a.digs) (c.home.told ??= []).push(c.t);
  Object.assign(a, { door: 0, zone: 'arena', x: m.x, y: a.z, h: m.away, vx: 0, vy: 0, go: 0.5, state: a.digs ? 'heap' : 'seek', why: a.digs ? 'dig' : a.call ? 'look' : a.why, by: m.id, wait: 90 + 60 * a.who.patience, at: null, path: null, goal: null });
  return true;
}
function goIn(c, a, mouth) {
  a.by = mouth.id;
  const l = a.carry ? herLeaf(c, a) : null, near = a.carry ? gardensBy(c, mouth) : undefined;
  const ear = (r) => c.ants.some((o) => o.caste === 'media' && o.zone === 'nest' && o.room === r.id && !o.knows && !o.path && !o.digs);
  const goal = (a.digs && digGoal(c)) || ((l && crew(c, l) === 1 && near.find(ear)) || aGarden(c, near)).id; 
  Object.assign(a, { load: a.load === 'pebble' ? null : a.load, heaves: 0, zone: 'nest', room: goal, goal, z: clamp(a.y, 0.3, 1.4), y: 0, nx: 0, ny: 1, path: pathBetween(c.home, mouth.id, goal, c.rooms), s: 0, hint: 0, onPath: true, state: 'walk', why: null, post: '', place: null, drop: 0, seat: null });
  a.tired = c.t + (a.carry || a.digs ? 0 : 14) * a.who.patience;
}



export function inArena(c, a, dt) {
  const x = a.x, y = a.y;
  outThere(c, a, dt);
  if (a.zone === 'arena' && !a.leaf) { a.vx = (a.x - x) / dt; a.vy = (a.y - y) / dt; }
}
function outThere(c, a, dt) {
  if (a.startle > 0) { a.startle -= dt; a.act = null; return; }
  if (acting(c, a, dt)) return;
  const speed = paceOf(c, a);
  a.wait -= dt;
  if (a.leaf) { onLeaf(c, a, dt, speed); return; }
  if (a.state === 'heap' || a.state === 'drop') { atHeap(c, a, dt, speed); return; }
  if (a.lost) { stray(c, a, dt, speed); return; }
  if (a.call) { a.why = 'look'; onCall(c, a, dt, speed); return; }
  smellsWater(c, a);
  if (a.state === 'drink') { toWater(c, a, dt, speed); return; }
  if (a.state !== 'home' && a.wait <= 0) a.state = 'home';
  if (a.state === 'home') homeward(c, a, dt, speed);
  else if (a.why === 'guard') onGuard(c, a, dt, speed);
  else if (a.why === 'ride') waitForRide(c, a, dt, speed);
  else if (a.why === 'drink') toWater(c, a, dt, speed);
  else if (a.why === 'thirst') onDryGround(c, a, dt, speed);
  else if (a.why === 'walk') nightWalk(c, a, dt, speed);
  else if (a.why === 'clear') clearTrail(c, a, dt, speed);
  else if (a.caste === 'media') toLeaf(c, a, dt, speed);
  else a.state = 'home';
}

function homeward(c, a, dt, speed) {
  const l = a.carry && LEAVES[a.carry].like ? herLeaf(c, a) : null, m = !c.rain && l && crew(c, l) > 1 ? leafDoor(c, a.x) : nearestMouth(c, a.x); 
  a.place = null;
  if (a.carry && LEAVES[a.carry].like) { const k = cellAt(c, a.x, a.y); if (k >= 0) c.scent[k] = Math.min(6, c.scent[k] + dt * 1.2); }
  if (a.carry && !a.rider) mount(c, a);
  if (steer(c, a, m.x, 0.8, speed * (a.carry ? c.species.laden : 1), dt, { past: 0.7 })) goIn(c, a, m); 
}


function roundOf(c, a) {
  const m = c.home.mouths.find((o) => o.id === a.by) ?? nearestMouth(c, a.x);
  const call = a.why === 'scout' && unmet(c);
  if (call) return { side: Math.sign(call.x - m.x) || 1, pts: [[(m.x + call.x) / 2, call.y / 2], [call.x, call.y]], i: 0 }; 
  const side = m.walked?.until > c.t ? -m.walked.side : a.who.side; 
  if (a.why === 'scout') m.walked = { side, until: c.t + 45 };
  const next = openMouths(c).filter((o) => (o.x - m.x) * side > 1).map((o) => (o.x + m.x) / 2 + side * 4), glass = side < 0 ? c.home.x0 + 3 : c.home.x1 - 3;
  const end = side < 0 ? Math.max(glass, ...next) : Math.min(glass, ...next), n = Math.max(1, Math.floor(Math.abs(end - m.x) / STEP_ON)), half = rand(c) < 0.5 ? 1 : -1, pts = [];
  const at = (i, half) => { 
    const x = m.x + ((end - m.x) * i) / n, y = half * (0.9 + 1.5 * rand(c));
    pts.push([x, c.home.stones.some((s) => Math.hypot(x - s.x, y - s.y) < s.r + 1.3) ? -y : y]);
  };
  for (let i = 1; i <= n; i++) at(i, half);
  for (let i = n - 1; i >= 1; i--) at(i, -half);
  return { side, pts: a.why === 'trail' ? pts.slice(0, 2) : pts, i: 0 }; 
}

function walkRound(c, a, dt, speed) {
  a.round ??= roundOf(c, a);
  const p = a.round.pts[a.round.i];
  if (!p) { a.state = 'home'; if (a.why === 'trail') a.knows = 0; return; }
  if (steer(c, a, p[0], p[1], speed, dt, { past: 1.2 })) { a.round.i++; if (a.why === 'scout') smell(c, a); }
}


function smellAhead(c, a, fan, reach) {
  const home = leafDoor(c, a.x), from = Math.abs(a.x - home.x), Y = WALK_Z - GLASS;
  let best = null, top = 0.05;
  for (const r of reach) for (const off of fan) {
    const x = a.x + Math.cos(a.h + off) * r, y = clamp(a.y + Math.sin(a.h + off) * r, -Y, Y);
    const s = scentAt(c, x, y) * (Math.abs(x - home.x) > from ? 1 : 0.15);
    if (s > top) { top = s; best = a.h + off * (Math.abs(off) > 1.2 ? 1 : 0.6); }
  }
  return best;
}
function toLeaf(c, a, dt, speed) {
  let l = herLeaf(c, a);
  const far = l ? Math.hypot(l.x - a.x, l.y - a.y) : Infinity;
  if (a.why === 'scout' && !l) l = c.leaves.find((o) => Math.hypot(o.x - a.x, o.y - a.y) < LEAVES[o.kind].size + 2 && wanted(c, o) && !crew(c, o)) ?? null; 
  else if (a.why !== 'fetch' && far > SMELL) l = c.leaves.find((o) => o !== l && Math.hypot(o.x - a.x, o.y - a.y) < SMELL && wanted(c, o) && crew(c, o) && roomInCrew(c, o)) ?? null; 
  if (l) { a.knows = l.id; queue(c, a, l, dt, speed); return; }
  if (a.why === 'fetch') { if (nextLeaf(c, a)) a.why = 'trail'; else a.state = 'home'; return; } 
  a.place = null;
  if (a.why === 'trail') {
    const h = smellAhead(c, a, [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2], [1.8]) ?? smellAhead(c, a, [0, 0.8, -0.8, 1.6, -1.6, 2.3, -2.3, 3.1], [1.8, 3.2]);
    if (h !== null) { lean(c, a, h, speed, dt); return; }
  }
  walkRound(c, a, dt, speed);
}




function clearTrail(c, a, dt, speed) {
  if (a.load === 'pebble') {
    a.at ??= { x: a.x + (rand(c) - 0.5) * 2, y: (a.y < 0 ? -1 : 1) * (2.9 + rand(c) * 0.3) };
    if (steer(c, a, a.at.x, a.at.y, speed * 0.8, dt, { past: 0.3 })) { a.heaves = 0; a.at = null; begin(c, a, 'dump'); }
    return;
  }
  const p = pebbleOf(c, a);
  if (!p) { a.at = null; const next = loose(c, a.x, 14); a.heaves = next?.id ?? 0; if (!next) { if (!smell(c, a)) a.state = 'home'; } return; }
  a.at ??= { x: p.x + (Math.sign(a.x - p.x) || 1) * (nose(c, a) + p.size), y: clamp(p.y - 0.3, -2.5, 2.5) }; 
  if (steer(c, a, a.at.x, a.at.y, speed, dt, { past: 0.35 })) begin(c, a, 'heave', { at: { x: p.x, z: p.y } });
}




function waitForRide(c, a, dt, speed) {
  const p = c.ants.find((o) => o.carry && !o.rider && o.zone === 'arena' && !o.leaf && o.state === 'home' && Math.hypot(o.x - a.x, o.y - a.y) < 4.5);
  if (p) { steer(c, a, p.x, p.y, speed * 1.2, dt, { not: p.id }); return; }
  const m = nearestMouth(c, a.x);
  a.at ??= { x: m.x + Math.cos(m.away) * (2.2 + rand(c) * 2.5) , y: 2.2 + rand(c) * 0.6 };
  if (steer(c, a, a.at.x, a.at.y, speed, dt) && (a.smelt ??= 0) <= c.t) { a.smelt = c.t + 5 + rand(c) * 5; begin(c, a, rand(c) < 0.5 ? 'sniff' : 'clean'); } 
}
function mount(c, a) {
  const m = c.ants.find((o) => o.why === 'ride' && o.zone === 'arena' && o.state === 'seek' && Math.hypot(o.x - a.x, o.y - a.y) < 1);
  if (!m) return;
  a.rider = m.id;
  Object.assign(m, { zone: 'leaf', on: a.id }); 
  emit(c, 'guard', { id: a.id });
}
export function dismount(c, a) {
  const m = a.rider && c.ants.find((o) => o.id === a.rider);
  a.rider = 0;
  if (m) Object.assign(m, { zone: 'nest', room: a.room, state: 'rest', wait: 2, x: a.x, y: a.y, z: a.z, nx: 0, ny: 1, h: a.h, path: null, goal: null, on: 0, why: null, tired: c.t + 20 });
}

function onGuard(c, a, dt, speed) {
  if (a.post) { guard(c, a, dt, speed); return; }
  const l = c.leaves.find((o) => o.id === a.walks && o.left > 0);
  if (!l) { a.state = 'home'; return; }
  const m = leafDoor(c, l.x), dir = Math.sign(l.x - m.x) || 1, y = 2.6 * a.who.side;
  a.at ??= { x: l.x - dir * 2.5, y, out: true };
  if (smell(c, a)) return;
  if (!steer(c, a, a.at.x, a.at.y, speed * 0.8, dt, { past: 1 })) return;
  if (a.at.out) a.at = { x: m.x + dir * 3, y: -y }; else a.state = 'home';
}


function nightWalk(c, a, dt, speed) {
  const l = c.leaves.find((o) => o.id === a.walks && o.left > 0);
  if (!l) { walkRound(c, a, dt, speed); return; }
  const m = leafDoor(c, l.x), dir = Math.sign(l.x - m.x) || 1;
  const end = (out) => ({ out, x: out ? l.x - dir * (2.5 + rand(c) * 3) : m.x + dir * (3 + rand(c) * 3), y: a.who.side * (out ? 1 : -1) * (1.6 + rand(c) * 1.6) });
  a.at ??= end(true);
  if (steer(c, a, a.at.x, a.at.y, speed, dt, { past: 1 })) a.at = end(!a.at.out); 
}



export const ON_LEAF = 8;
const CLIMB = 0.6; 
const BODY = 1.9; 
const PAST = 1.4; 
const LOW = 0.7; 
const NARROW = 1.25; 
export const FOOT = { x: 0.7, y: 0.53 }; 

export const leafHeight = (l) => 0.6 + 1.7 * LEAVES[l.kind].size * (l.left / LEAVES[l.kind].pieces);


const SCRAP = 1.6;
export const isScrap = (l) => leafHeight(l) < SCRAP;


const levelWith = (c, a, l, n, turn) => leafHeight(l) - n * BODY < NARROW
  && c.ants.filter((o) => o.leaf === l.id && o.side !== a.side && o.state !== 'down').sort((p, q) => p.turn - q.turn)[n]?.turn < turn;


function before(c, a, l, side) {
  const up = leafHeight(l), one = isScrap(l);
  let n = 0;
  for (const o of c.ants) {
    if (o === a) continue;
    if (o.leaf === l.id) n += (one || o.side === side) && o.state !== 'down' && o.k * up < BODY;
    else if (o.place?.leaf === l.id && o.place.side === side && !(a.place?.leaf === l.id && a.place.nr < o.place.nr)) n++;
  }
  return n;
}

function placeAt(l, side, n) {
  const x = l.x + side * FOOT.x, y = l.y + side * FOOT.y;
  if (!n) return { x, y };
  const d = 0.5 + 1.6 * n, py = clamp(y + side * d * 0.8, -2.9, 2.9);
  return { x: x + side * Math.sqrt(Math.max(0, d * d - (py - y) ** 2)), y: py };
}
function queue(c, a, l, dt, speed) {
  if (a.place?.leaf !== l.id) {
    if (Math.hypot(a.x - l.x, a.y - l.y) > SMELL + 1) { steer(c, a, l.x, l.y, speed, dt, { past: 1 }); return; }
    const near = a.x < l.x ? -1 : 1, hers = before(c, a, l, near), other = before(c, a, l, -near);
    a.place = { leaf: l.id, side: other + 0.5 < hers ? -near : near, nr: c.nextId++ };
  }
  const { side } = a.place, n = before(c, a, l, side), p = placeAt(l, side, n);
  if (!steer(c, a, clamp(p.x, c.home.x0 + 1.4, c.home.x1 - 1.4), p.y, speed, dt)) return;
  const up = leafHeight(l), on = n ? 0 : c.ants.reduce((m, o) => m + (o.leaf === l.id && (isScrap(l) || o.side === side) && o.state !== 'down'), 0);
  if (!n && !c.ants.some((o) => o.leaf === l.id && o.side === side && o.state === 'down' && o.k * up < NARROW) && (!on || (up - on * BODY >= LOW && !levelWith(c, { side }, l, on, Infinity)))) Object.assign(a, { state: 'climb', leaf: l.id, side, k: 0, face: 1, low: isScrap(l), turn: c.nextId++, place: null, been: l.id });
}
function onLeaf(c, a, dt, speed) { 
  const l = c.leaves.find((x) => x.id === a.leaf);
  if (!l) { Object.assign(a, { leaf: 0, state: 'home' }); return; }
  const up = leafHeight(l), d = (speed * CLIMB * dt) / up;
  if (a.state === 'down') {
    a.face = Math.max(-1, a.face - 4 * dt); 
    const by = c.ants.some((o) => o !== a && o.leaf === l.id && o.side === a.side && o.state !== 'down' && Math.abs(o.k - a.k) * up < BODY * 0.6);
    if ((a.k -= by ? d * PAST : d) <= 0) Object.assign(a, { state: 'home', leaf: 0, x: l.x + a.side * FOOT.x, y: l.y - a.side * FOOT.y, h: a.side > 0 ? 0 : Math.PI, go: 0.5 });
    return;
  }
  if (!l.left) { a.state = 'down'; return; }
  const first = c.ants.reduce((n, o) => n + (o.leaf === l.id && (o.side === a.side || up < SCRAP) && o.state !== 'down' && o.turn < a.turn), 0);
  if (a.state === 'climb') {
    const off = first && (up - first * BODY < LOW || levelWith(c, a, l, first, a.turn)); 
    const upTo = off ? 0 : 1 - (first * BODY) / up; 
    a.k = upTo >= a.k ? Math.min(upTo, a.k + d) : Math.max(upTo, a.k - d * (2 + 0.4 * first)); 
    if (off && a.k <= 0) { Object.assign(a, { state: 'seek', leaf: 0, k: 0, x: l.x + a.side * FOOT.x, y: l.y + a.side * FOOT.y, go: 0.5 }); return; }
    if (!first && a.k >= 1) {
      Object.assign(a, { state: 'cut', wait: 4 + rand(c) * 3, keen: loved(c, l.kind) });
      if (a.keen && !l.loved) { l.loved = true; emit(c, 'love', { id: l.id, kind: l.kind }); }
    }
    return;
  }
  if (a.wait > 0) return;
  l.left--; a.carry = l.kind; a.state = 'down'; a.wait = 0;
  emit(c, 'cut', { id: a.id });
}
