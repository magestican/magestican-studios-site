





import { along, babyRoom, besideCradle, besideHole, broodAt, buildHome, freePlace, linkTo, lowPlants, onFloor, openPlaces, queenAt, WALK_Z } from './home.js';
import { BUSH, DIG, LEAFCUTTER, LEAVES, MOST_LEAVES, WASTE_ROOM_AT } from './species.js';
import { clamp, emit, overFloor, rand, sendTo, stroll, TAU } from './moves.js';
import { atFace, bite, digAway, digNext, followFace, hire, planDig } from './digging.js';
import { inTheWay, acting, answer, arrived, busyAtHome, calmDown, dump, knock, layDown, meet, pause, runDown } from './social.js';
import { apart, beforeHer, heldBack, inView, nurse, roomForNurse, serves } from './chores.js';
import { fit, haste, heapIn, MOST, stack, stow } from './stores.js';
import { aGarden, doorRooms, FIRST, gardenRooms, gardensBy, spotIn, wasteRooms } from './places.js';
import { dismount, errand, FOOT, grown, herLeaf, inArena, leafHeight, nightCall, outOfDoors, paceOf, roomInCrew, scentMap, waterCall } from './ground.js';
import { lookRound, overlap, SPACE } from './steer.js';
import { character, pack, unpack } from './who.js';
import { FIRST_LOVE, tasteAway, tasted } from './taste.js';
import { allWarm, broughtIn, coolDown, fetchBabies, growth, WARM } from './warm.js';
import { fly, noRain, onGround, RAIN, SISTER, wayEnd, weather } from './year.js';
import { noTrouble, stopped, TROUBLE, troubles } from './trouble.js';
import { clean, cleanAway, FOG } from './clean.js';
import { bringHome, drinkAway, DRY, flow, MOST_DROPS, SIPS } from './water.js';
import { emptied, found, putQueen } from './founding.js';
import { bareNews } from './branch.js';
export { putQueen, queenAt, rand };
export { leafHeight, ON_LEAF, scentAt } from './ground.js';
export { SPACE } from './steer.js';

export const STEP = 1 / 20;
export const MAX_AWAY = 14 * 86400;
const WET_LASTS = 36 * 3600; 

export function createColony(seed = 1, species = LEAFCUTTER) {
  const c = {
    v: 2, species, rng: seed >>> 0 || 1, t: 0,
    garden: species.start.garden, store: 0, larder: [] , water: DRY + 210 / WET_LASTS, waste: 0, 
    warm: null, warmIn: WARM.first, 
    rain: null, rainIn: RAIN.first, flight: null, 
    trouble: null, troubleIn: TROUBLE.first, troubles: 0, 
    fog: null, fogIn: FOG.first, fogs: 0, 
    drops: [], spring: null, 
    modules: [[0, 0]], rooms: species.start.rooms.map((k) => `0.0${k}`), dig: null, ways: [], dugWays: 0, wayIn: 15, heaps: {},
    brood: [], layIn: species.lay.first, refused: [], loves: FIRST_LOVE, lovedFor: 0, 
    leaves: [], scraps: [], sown: [], nextId: 1, bushIn: BUSH.first,
    branch: null, 
    ants: [], events: [], delivered: 0, founding: null, 
  };
  settleIn(c);
  for (const caste of ['minim', 'media']) for (let i = 0; i < species.start[caste]; i++) addAnt(c, caste);
  c.brood = species.start.brood.map(([age, left]) => ({ id: c.nextId++, age, span: left / (1 - age) }));
  settle(c); 
  c.spring = springOf(c);
  return c;
}

export const emptyColony = (seed, species) => emptied(createColony(seed, species));

function settleIn(c) {
  const old = c.home, scent = c.scent;
  c.home = buildHome(c.modules, c.ways);
  for (const m of c.home.mouths) m.heap = c.heaps[m.id] ?? DIG.heap;
  c.scent = scentMap(c.home);
  if (!old || !scent) return;
  const w = c.home.x1 - c.home.x0, was = old.x1 - old.x0, GH = scent.length / was;
  for (let j = 0; j < GH; j++) for (let i = 0; i < was; i++) c.scent[j * w + i + old.x0 - c.home.x0] = scent[j * was + i];
}

export const takeEvents = (c) => c.events.splice(0);

export const hasWaste = (c) => wasteRooms(c).length > 0;
function caps(c) { 
  const h = c.home;
  if (h.caps?.n !== c.rooms.length || h.caps.family !== c.species.family) {
    const rooms = gardenRooms(c), { family } = c.species, sum = (f) => rooms.reduce((s, r, i) => s + f(r, i), 0);
    h.caps = { n: c.rooms.length, family, garden: sum((r) => r.cap), floors: sum((r) => r.ants), ants: sum((r, i) => (i < family.full ? r.ants : Math.min(r.ants, family.more))) };
  }
  return h.caps;
}
export const gardenCap = (c) => caps(c).garden;
export const antCap = (c) => caps(c).ants;
export const count = (c, caste) => c.ants.reduce((n, a) => n + (a.caste === caste), 0);

export function roomFill(c, id) {
  let left = c.garden;
  for (const r of gardenRooms(c)) {
    if (r.id === id) return clamp(left / r.cap, 0, 1);
    left = Math.max(0, left - r.cap);
  }
  return 0;
}

export const comfort = (c) => (c.water < 0.3 ? 0.4 + 2 * c.water : 1) * (c.waste > 20 ? 0.6 : 1);


export const wantsModule = (c) => c.home.rooms.every((r) => r.kind !== 'garden' || c.rooms.includes(r.id) || c.dig?.id === r.id);

export function addModule(c, col, row) {
  if (!openPlaces(c.modules).some(([a, b]) => a === col && b === row)) return false;
  c.modules.push([col, row]);
  settleIn(c); 
  emit(c, 'module', { col, row });
  return true;
}


function settle(c) {
  calmDown(c); allWarm(c); noRain(c); noTrouble(c); c.fog = null;
  const door = doorRooms(c), free = gardenRooms(c).map((r) => ({ r, n: r.ants, near: door.includes(r) ? 0.35 : 0 }));
  const room = (f, a) => f.n / f.r.ants + (a.caste === 'media' ? f.near : 0);
  for (const a of c.ants) {
    if (a.zone === 'nest') Object.assign(a, { digs: false, load: null, nap: false });
    if (a.zone !== 'nest' || a.carry) continue;
    const f = free.reduce((p, q) => (room(q, a) > room(p, a) ? q : p));
    f.n--;
    a.room = f.r.id;
    Object.assign(a, { ...clearSpot(c, a, f.r), y: f.r.y, nx: 0, ny: 1, h: rand(c) * TAU, state: 'rest', wait: rand(c) * 8, path: null, goal: null });
  }
  for (let i = 0; i < 40; i++) crowd(c, 0);
}

function addAnt(c, caste, id = c.nextId++, who = null) {
  const r = c.home.rooms[0];
  const a = {
    id, caste, zone: 'nest', room: r.id, state: 'rest', wait: rand(c) * 8,
    ...spotIn(c, r), y: r.y, nx: 0, ny: 1, h: rand(c) * TAU,
    path: null, goal: null, s: 0, jam: 0, leaf: 0, carry: null, rider: 0, why: null, knows: 0, been: 0,
    who: who ? unpack(who, id, caste) : character(id, caste),
  };
  c.ants.push(a);
  return a;
}



export function giveLeaf(c, kind, x, y) {
  if (!LEAVES[kind]) throw new Error(`unknown leaf ${kind}`);
  if (c.leaves.length >= MOST_LEAVES) c.leaves.splice(Math.max(0, c.leaves.findIndex((l) => !c.ants.some((a) => a.knows === l.id || a.leaf === l.id))), 1);
  const p = freeSpot(c, x, y, 3.6, undefined, true);
  const leaf = { id: c.nextId++, kind, x: p.x, y: p.y, h: rand(c) * TAU, left: LEAVES[kind].pieces };
  c.leaves.push(leaf);
  emit(c, 'leaf', { id: leaf.id });
  return leaf;
}

export function giveWater(c, x = c.spring.x, y = c.spring.y) {
  const p = c.drops.length < MOST_DROPS && freeSpot(c, x, y, 1.6);
  if (!p) return null;
  const drop = { id: c.nextId++, x: p.x, y: p.y, left: SIPS, found: false };
  c.drops.push(drop); c.spring = { x: p.x, y: p.y };
  emit(c, 'water', { id: drop.id });
  return drop;
}

function springOf(c) {
  const { hole } = c.home.mouths[0], front = lowPlants(0).filter((p) => p.y > 0);
  return freeSpot(c, hole.x - 5, 1.4, 1.6, (q) => Math.abs(q - hole.x) > 8 && front.every((p) => Math.abs(q - p.x) > p.h * 0.65 + 1.8));
}

export function mist(c) { c.water = 1; emit(c, 'mist'); }
export function tidy(c) { c.waste = 0; emit(c, 'tidy'); }
export const LAID = 2.5; 

export function rub(c, much) {
  if (!(c.waste > 0)) return 0;
  const lay = Math.round(c.waste * LAID);
  c.waste = Math.max(0, c.waste - much);
  if (c.waste <= 0.5) tidy(c);
  return lay - Math.round(c.waste * LAID);
}

export const tap = (c, zone, x, y) => knock(c, zone, x, y, 3);

const BACK = -1.6, FRONT = 2.2;

function freeSpot(c, x, y, leaves = 3.6, also = () => true, always = false) { 
  const { home } = c, lo = home.x0 + 2.5, hi = home.x1 - 2.5;
  x = clamp(x, lo, hi); y = clamp(y, BACK, FRONT);
  const blocked = [...home.stones, ...home.mouths.map((m) => ({ ...m.hole, r: 3.4 }))];
  const free = (q) => q >= lo && q <= hi && blocked.every((s) => Math.hypot(q - s.x, y - s.y) > s.r + 0.8) && c.leaves.every((l) => (close === 1 ? Math.abs(l.x - q) : Math.hypot(l.x - q, l.y - y)) > leaves * close) && c.drops.every((o) => Math.abs(o.x - q) > 2.4) && also(q);
  let close = 1; 
  for (; close > 0.05; close *= 0.6) {
    if (close < 1) y = BACK + rand(c) * (FRONT - BACK);
    for (let d = 0; d < home.x1 - home.x0; d += 0.5) for (const q of [x + d, x - d]) if (free(q)) return { x: q, y };
  }
  return always ? { x, y } : null;
}




export function layWait(c) {
  const { first, from, double, slow } = c.species.lay, n = c.ants.length + c.brood.length;
  return Math.min(slow * (n / 60) ** 3, first * 2 ** Math.max(0, (n - from) / double));
}

function household(c, dt, away) {
  const sp = c.species, ok = comfort(c);
  c.water = Math.max(0, c.water - dt / WET_LASTS);
  c.waste = Math.max(0, c.waste - dt * 0.0004);
  coolDown(c, dt);

  const planted = Math.min(c.store, count(c, 'minim') * sp.gardenPerGardener * (c.garden < sp.young.garden ? sp.young.times : 1) * haste(c) * ok * dt, Math.max(0, gardenCap(c) - c.garden));
  if (planted > 0) {
    c.store -= planted; c.garden += planted; stack(c);
    c.waste = Math.min(MOST.waste, c.waste + planted * sp.wastePerPiece);
  }
  c.garden = Math.max(Math.min(c.garden, 6), c.garden - c.ants.length * sp.upkeep * dt); 

  c.layIn -= dt * ok;
  if (c.layIn <= 0) {
    const wait = c.layIn = layWait(c);
    
    if (c.ants.length + c.brood.length < antCap(c) && c.brood.length < MOST.brood && c.garden >= 6 + sp.larvaCost) {
      c.garden -= sp.larvaCost;
      const id = c.nextId++;
      c.brood.push({ id, place: freePlace(c.brood, id), age: 0, span: clamp(wait * sp.broodSpan.waits, sp.broodSpan.min, sp.broodSpan.max) });
      emit(c, 'egg');
    }
  }
  for (const b of c.brood) b.age += (dt * ok * growth(c, b)) / b.span; 
  for (let i = c.brood.length - 1; i >= 0; i--) {
    if (c.brood[i].age >= 1) hatch(c, i, nextCaste(c), 'hatch');
  }

  planDig(c, c.dig?.job === 'room' ? null : nextRoom(c), dt * ok);
  if (away) digAway(c, dt * ok);

  
  if ((c.bushIn -= dt) <= 0) {
    c.bushIn = BUSH.every;
    if (c.leaves.length < 2) giveLeaf(c, 'bramble', BUSH.x + 3 + rand(c) * 3, rand(c) * 2);
  }
}


function nextRoom(c) {
  const n = c.ants.length + c.brood.length, { ants, floors } = caps(c);
  const crowded = n >= (c.ants.length > ants ? floors : ants) * DIG.crowded && c.garden >= gardenCap(c) * DIG.garden;
  if (!crowded && c.ants.length < WASTE_ROOM_AT * (1 + 5 * wasteRooms(c).length)) return null;
  const near = c.home.rooms.filter((r) => !c.rooms.includes(r.id) && linkTo(c.home, r.id, c.rooms));
  const waste = near.find((r) => r.kind === 'waste');
  if (waste && c.ants.length >= WASTE_ROOM_AT * (1 + 5 * wasteRooms(c).length)) return waste;
  return crowded ? near.find((r) => r.kind === 'garden') : null;
}


function hatch(c, i, caste, news) {
  const baby = c.brood.splice(i, 1)[0], r0 = c.home.room(babyRoom(baby)) ?? c.home.rooms[0], cradle = { ...broodAt(c.home, baby), room: r0.id };
  const at = besideCradle(c.home, cradle, c.brood.filter((b) => babyRoom(b) === r0.id), c.ants.filter((o) => o.zone === 'nest' && o.room === r0.id && !(o.path && o.onPath)), roomFill(c, r0.id), news === 'born' && !c.ants.length);
  const first = !count(c, caste);
  const a = addAnt(c, caste);
  Object.assign(a, { room: r0.id, y: r0.y, x: onFloor(r0, at.x), z: clamp(at.z, -WALK_Z, WALK_Z), wait: news !== 'born' ? 24 : c.ants.length === 1 ? 6 : 2 , newborn: true, h: at.x < r0.x ? 0.15 : Math.PI - 0.15 }); 
  emit(c, news, { id: a.id, caste, first, x: at.x, y: r0.y, z: at.z });
}

function nextCaste(c) { 
  const share = c.species.hatch.filter((h) => c.ants.length >= h.from).pop();
  let best = 'minim', gap = -Infinity;
  for (const k of Object.keys(c.species.castes)) {
    const g = share[k] * (c.ants.length + 1) - count(c, k);
    if (share[k] > 0 && g > gap) { gap = g; best = k; }
  }
  return best;
}

function bank(c, kind) {
  const like = LEAVES[kind].like;
  c.delivered++; tasted(c, kind);
  stow(c, kind, like);
  if (like) { const wait = layWait(c); if (c.layIn > wait / 2) c.layIn -= wait * c.species.hurry; }
  else if (!c.refused.includes(kind)) { c.refused.push(kind); emit(c, 'refused', { kind }); }
}


const founds = (c, dt) => found(c, dt, (i, caste) => hatch(c, i, caste, 'born'));

export function step(c, dt = STEP) {
  c.t += dt;
  if (c.founding) { founds(c, dt); if (!c.ants.length) { c.t = 0; return; } } 
  else household(c, dt);
  if ((c.hireIn = (c.hireIn ?? 0) - dt) <= 0) { c.hireIn = 1; hire(c); waterCall(c); nightCall(c); fetchBabies(c); if (!c.founding) weather(c); troubles(c); clean(c); }
  const fade = Math.exp(-dt / 45);
  for (let i = 0; i < c.scent.length; i++) c.scent[i] *= fade;
  runDown(c, dt); fly(c, dt);
  for (const [a, b] of crowd(c, dt)) meet(c, a, b);
  for (const a of c.ants) WHERE[a.zone](c, a, dt);
  flow(c);
  c.leaves = c.leaves.filter((l) => l.left > 0 || c.ants.some((a) => a.leaf === l.id));
}


export function catchUp(c, seconds, { more = false } = {}) { 
  const away = clamp(Number(seconds) || 0, 0, MAX_AWAY), before = { ants: c.ants.length, rooms: c.rooms.length };
  while (c.founding?.put && away > 60) founds(c, 1); 
  if (c.founding) return { ants: 0, rooms: 0, room: null, bare: false };
  const dt = 10;
  let owed = 0;
  for (let t = 0; t < away; t += dt) {
    c.t += dt;
    household(c, dt, true);
    drinkAway(c, dt);
    owed += (count(c, 'media') * dt) / c.species.tripSeconds;
    while (owed >= 1) {
      owed -= 1;
      const l = c.leaves.find((x) => x.left > 0 && !c.refused.includes(x.kind));
      if (!l || c.store >= MOST.leaf) { owed = 0; break; }
      l.left--;
      bank(c, l.kind);
      if (l.left <= 0 && !c.ants.some((a) => a.leaf === l.id)) c.leaves.splice(c.leaves.indexOf(l), 1);
    }
  }
  c.scent.fill(0); cleanAway(c, away);
  if (!more) { settle(c); tasteAway(c, away); }
  c.events.length = 0;
  const rooms = c.rooms.length - before.rooms;
  return { ants: c.ants.length - before.ants, rooms, room: rooms > 0 ? c.rooms.at(-1) : null, bare: !more && bareNews(c, away) }; 
}



const LANES = [1.15, 2.9]; 
const laneOf = (a, way) => way * LANES[a.id % 2];


function held(a, dt) {
  if (!a.block) { a.jam = Math.max(0, a.jam - dt); return false; }
  a.jam += dt;
  if (a.jam > 4) a.jam = 0;
  return a.jam < 2.2;
}


const beforeQueen = (c, a) => 0.5 + c.species.castes[a.caste].scale; 
const besideQueen = (c, a) => 1.45 + 0.9 * c.species.castes[a.caste].scale; 

function laneBy(c, a, x, y, lane) {
  const q = queenAt(c);
  return Math.abs(y - q.y) < 3 && Math.abs(x - q.x) < besideQueen(c, a) + 4.5 ? Math.max(lane, q.z + beforeQueen(c, a)) : lane;
}

function floorWay(c, a, x, z, d) {
  if (a.room === FIRST) {
    const q = queenAt(c), end = besideQueen(c, a), front = beforeQueen(c, a), u = a.x - q.x, v = a.z - q.z, U = x - q.x, inside = (e) => Math.abs(e) < end - 0.05;
    const V = inside(U) && z < q.z ? front : z - q.z; 
    const corner = (e, w) => { overFloor(a, q.x + e, q.z + w, d); return false; };
    if (inside(u) && v < 0) return corner(u < 0 ? -end : end, 0.05); 
    const at = (e) => v + ((V - v) * clamp((e - u) / (U - u || 1), 0, 1)); 
    if ((inside(u) || inside(U) || u * U < 0) && Math.min(at(0.05 - end), at(end - 0.05)) < 0) return corner(Math.sign(v < front - 0.1 ? u : U) * end, front);
    z = q.z + V;
  }
  return overFloor(a, x, z, d);
}
function inNest(c, a, dt) {
  if (a.startle > 0) { a.startle -= dt; a.act = null; return; }
  if (acting(c, a, dt)) return;
  const speed = paceOf(c, a) * (a.carry ? c.species.ladenDown : 1);
  if (a.state === 'bite') {
    bite(c, a, dt, comfort(c));
    moveAlong(c, a, Math.min(a.path.len, a.s + (a.state === 'bite' ? speed * 0.5 * dt : 0)), dt);
    return;
  }
  if (a.state === 'walk') {
    if (a.goal === 'face' && a.onPath) followFace(c, a);
    if (a.onPath && stopped(c, a, speed * dt)) return; 
    if (held(a, dt)) return;
    const p = a.path.pts;
    if (!a.onPath) { 
      if (heldBack(c, a, p[0].x, laneOf(a, p[0].way))) return;
      if (floorWay(c, a, p[0].x, laneBy(c, a, p[0].x, p[0].y, laneOf(a, p[0].way)), speed * dt)) a.onPath = true;
      return;
    }
    if (pause(c, a)) return;
    const end = wayEnd(c, a);
    moveAlong(c, a, Math.min(end, a.s + speed * dt), dt);
    if (a.s >= end) arrive(c, a, dt);
    return;
  }
  if (a.state === 'stroll' && heldBack(c, a, a.gx, a.gz)) return; 
  if ((a.wait -= dt) > 0) {
    if (a.state === 'stroll' && !held(a, dt) && (floorWay(c, a, a.gx, a.gz, speed * (a.plan?.kind === 'tell' || inView(c, a) || serves(a) || beforeHer(c, a, a.x, a.z) ? 1 : a.plan ? 0.7 : 0.35) * dt) || (a.bump && ((a.jam += 3 * dt) > 4 || Math.hypot(a.gx - a.x, a.gz - a.z) < 1.5)))) { 
      a.state = 'work'; if (a.plan) arrived(c, a); else if (inTheWay(c, a, a.x, a.z)) a.wait = Math.min(a.wait, 0.5); } 
    return;
  }
  decide(c, a);
}

function moveAlong(c, a, s, dt) {
  const q = along(a.path, s, a.hint), lane = laneBy(c, a, q.x, q.y, laneOf(a, q.way) * (1 - 0.45 * clamp((q.y + 6) / 2.5, 0, 1))); 
  Object.assign(a, { s, hint: q.i, x: q.x, y: q.y, nx: q.nx, ny: q.ny, tx: q.tx, ty: q.ty, h: q.tx >= 0 ? 0 : Math.PI });
  a.z += clamp(lane - a.z, -1.2 * dt, 1.2 * dt);
}

function elsewhere(c, a) {
  const trail = trailDoor(c);
  const { likes } = a.who, dens = c.ways.filter((w) => w.open && !w.to).map((w) => w.id);
  const to = likes === 'dig' && dens.length ? dens : likes === 'clean' && wasteRooms(c).length ? wasteRooms(c) : a.caste === 'media' ? [aGarden(c, trail ? gardensBy(c, trail) : doorRooms(c)).id] : [aGarden(c).id, ...dens];
  return to[Math.floor(rand(c) * to.length)];
}

const trailDoor = (c) => c.home.mouths.find((m) => m.id === c.trail) ?? null;

const farFromLeaf = (c, a) => { const m = a.caste === 'media' && grown(c) && c.leaves.length ? trailDoor(c) : null; return !!m && !gardensBy(c, m).some((r) => r.id === a.room); };


function clearSpot(c, a, room) {
  const on = (v, step, half, mid = 0) => mid + ((((v - mid) / half + 1) / 2 + step) % 1) * 2 * half - half; 
  let p = spotIn(c, room);
  for (let i = 0; i < 12 && inTheWay(c, a, p.x, p.z); i++) p = { x: on(p.x, 0.618, room.hw * 0.9, room.x), z: on(p.z, 0.755, WALK_Z - 0.2) };
  return p;
}
function decide(c, a) {
  if (a.digs) { digNext(c, a); return; }
  a.plan = null; a.load = null; a.nap = a.newborn = false;
  if (a.call && answer(c, a)) return;
  if (busyAtHome(c, a, true) || errand(c, a)) return;
  const hers = nurse(a) && roomForNurse(c); 
  if (hers && a.room !== FIRST && rand(c) < 0.6) return sendTo(c, a, FIRST);
  if (busyAtHome(c, a) || nap(c, a)) return;
  const room = c.home.room(a.room), here = c.ants.reduce((n, o) => n + (o.zone === 'nest' && o.room === a.room && !o.path), 0);
  if (here > (room.ants || 4) * 0.8 && !(nurse(a) && a.room === FIRST) && rand(c) < 0.5) { 
    const r = aGarden(c);
    if (r.id !== a.room) return sendTo(c, a, r.id);
  }
  if (!(nurse(a) && a.room === FIRST) && rand(c) < (farFromLeaf(c, a) ? 0.6 : a.who.likes === 'clean' && room.kind !== 'waste' ? 0.25 : 0.12)) { 
    const id = elsewhere(c, a);
    if (id && id !== a.room) return sendTo(c, a, id);
  }
  const p = apart(c, a, () => clearSpot(c, a, room), 5);
  stroll(a, p.x, p.z, (1.5 + rand(c) * 3.5) * a.who.patience);
}

export const NAPS_FROM = 300; 


function nap(c, a) {
  if (c.t < NAPS_FROM || a.carry || rand(c) > 0.05 || c.ants.reduce((n, o) => n + !!o.nap, 0) >= Math.min(4, c.ants.length / 10)) return false;
  const r = c.home.room(a.room), side = a.x < r.x ? -1 : 1, x = onFloor(r, r.x + side * r.hw * 0.92), z = (rand(c) * 2 - 1) * 2.4;
  if (inTheWay(c, a, x, z)) return false;
  a.nap = true; stroll(a, x, z, 60 + rand(c) * 60);
  return true;
}
function arrive(c, a, dt) {
  const goal = a.goal, m = c.home.mouths.find((q) => q.id === goal);
  if (m) { outOfDoors(c, a, m, dt); return; }
  if (goal === 'face') { atFace(c, a); return; }
  a.path = null; a.goal = null;
  Object.assign(a, { room: goal, state: 'rest', wait: a.digs ? 0.1 : rand(c) * 1.5, y: c.home.room(goal).y, nx: 0, ny: 1 });
  bringHome(c, a);
  if (a.carry) {
    const kind = a.carry, l = herLeaf(c, a);
    bank(c, kind); emit(c, 'delivered', { id: a.id });
    a.carry = null; dismount(c, a); layDown(c, a, kind);
    a.tell = l && LEAVES[kind].like && roomInCrew(c, l) ? (a.tales = a.tales === l.id ? 0 : l.id) ? 5 : grown(c) ? 3 : 1 : 0; 
  }
  if ((a.load === 'waste' || a.load === 'earth') && !a.digs) dump(c, a); 
  if (a.load === 'baby') broughtIn(c, a);
}



const CELL = 2.6;

export const QUEEN = 1.75; 
function crowd(c, dt) { 
  const met = [];
  const high = (a) => (a.zone === 'nest' ? a.y : 0), at = (a) => (a.zone === 'arena' ? besideHole(c.home, a.x, a.y) : [a.x, a.z]); 
  const castes = c.species.castes, low = new Map(); 
  const aloft = (a) => a.zone === 'leaf' || (a.leaf > 0 && !low.has(a));
  for (const a of c.ants) if (a.leaf) {
    const l = c.leaves.find((o) => o.id === a.leaf);
    if (l && a.k * leafHeight(l) < 1.6) { low.set(a, true); a.x = l.x + a.side * FOOT.x; a.y = l.y + a.side * (a.face ?? 1) * FOOT.y; }
  }
  lookRound(c, low);
  for (const s of onGround(c)) c.home.out.push({ a: s, x: s.x, y: s.y, vx: 0, vy: 0, r: SISTER * SPACE });
  const key = (i, j, zone) => (i * 65536 + j) * 2 + (zone === 'nest' ? 1 : 0), cells = new Map();
  for (const a of c.ants) {
    a.block = a.bump = false;
    if (aloft(a)) continue;
    const k = key(Math.floor(at(a)[0] / CELL), Math.floor(high(a) / CELL), a.zone), list = cells.get(k);
    if (list) list.push(a); else cells.set(k, [a]);
  }
  const shift = (a, dx, dz) => {
    if (a.leaf) return;
    if (a.zone === 'arena') { a.x = clamp(a.x + dx, c.home.x0 + 0.4, c.home.x1 - 0.4); a.y = clamp(a.y + dz, -WALK_Z, WALK_Z); return; }
    a.z = clamp(a.z + dz, -WALK_Z, WALK_Z);
    if (!(a.path && a.onPath)) a.x = onFloor(c.home.room(a.room), a.x + dx); 
  };
  const walking = (a) => a.path || a.zone === 'arena' || a.state === 'stroll';
  const toward = (a, dx, dy, dz) => (a.path && a.onPath ? (a.tx ?? 0) * dx + (a.ty ?? 0) * dy : Math.cos(a.h) * dx + Math.sin(a.h) * dz);
  for (const a of c.ants) {
    if (aloft(a)) continue;
    const i0 = Math.floor(at(a)[0] / CELL), j0 = Math.floor(high(a) / CELL), ra = castes[a.caste].scale * SPACE;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const b of cells.get(key(i, j, a.zone)) ?? []) {
      if (b.id <= a.id) continue;
      const [ax, az] = at(a), [bx, bz] = at(b), dx = bx - ax, dy = high(b) - high(a), dz = bz - az, d = Math.hypot(dx, dy, dz) || 0.01, need = ra + castes[b.caste].scale * SPACE, open = a.zone === 'arena';
      if (d >= Math.max(need * (open ? 2.2 : 1.5), a.onPath && b.onPath ? 2.6 : 0)) continue;
      if (a.leaf && b.leaf) continue;
      if (dt && !a.leaf && !b.leaf && walking(a) && walking(b)) { 
        const fa = toward(a, dx, dy, dz) / d, fb = toward(b, -dx, -dy, -dz) / d;
        const lanes = a.path && a.onPath && b.path && b.onPath && a.tx * b.tx + a.ty * b.ty < -0.8 && fa > 0.3 && fb > 0.3 && d < 2.6; 
        if (lanes || Math.min(fa, fb) > (open ? 0.55 : 0.75)) met.push([a, b]);
        if (open) {  } else if (fa > 0.75 && fb < 0) a.block = true; else if (fb > 0.75 && fa < 0) b.block = true;
      }
      if (Math.abs(dy) > 1.2 || a.act?.with === b.id) continue; 
      const flat = Math.hypot(dx, dz), ux = flat > 0.01 ? dx / flat : 0, uz = flat > 0.01 ? dz / flat : 1, tunnel = !open && a.path && a.onPath && b.path && b.onPath;
      if (open || tunnel || !dt) {
        if (d >= need) continue;
        const push = (need - d) * (!dt ? 0.5 : open ? 0.35 : 0.12);
        shift(a, -ux * push, -uz * push); shift(b, ux * push, uz * push);
        continue;
      }
      
      
      const lies = (o) => ({ x: o.x, z: o.z, h: o.path && o.onPath ? (o.tx < 0 ? Math.PI : 0) : o.h, s: castes[o.caste].scale }), A = lies(a), B = lies(b), hit = overlap(A, B);
      if (!hit) continue;
      const left = (o) => (o.path ? (o.onPath ? -2 : Math.abs(o.path.pts[0].x - o.x)) : o.act ? (o.act.kind === 'serve' ? -1 : 500) : o.plan?.kind === 'serve' ? 1 : 1000 + (walking(o) ? 1 + Math.abs(o.gx - o.x) : 0)), la = left(a), lb = left(b), fixed = Math.min(la, lb) < 0 , wa = la === lb ? 0.5 : la > lb ? (fixed ? 1 : 0.85) : fixed ? 0 : 0.15, push = hit.deep * 0.8;
      if (hit.deep > 0.15) for (const [o, p] of [[a, b], [b, a]]) if (o.path && p.act?.kind === 'groom') { const s = c.ants.find((q) => q.id === p.act.with); if (s?.act?.with === p.id) s.act = null; p.act = null; } 
      for (const [o, O, s, w] of [[a, A, 1, wa], [b, B, -1, 1 - wa]]) {
        const C = Math.cos(O.h), S = Math.sin(O.h), x = s * hit.x, z = s * hit.z, f = C * x + S * z;
        let k = 0; 
        if (f > 0.2 && !o.act && walking(o)) { o.bump = true; k = f * (Math.abs(o.z) > 2.3 ? Math.sign(o.z * C) || 1 : C * z - S * x > 0 ? 1 : -1); }
        shift(o, (S * k - x) * push * w, (-C * k - z) * push * w);
      }
    }
  }
  for (const a of c.ants) { 
    if (a.zone !== 'nest' || (a.path && a.onPath)) continue;
    const h = heapIn(c, c.home.room(a.room));
    if (!h) continue;
    const s = castes[a.caste].scale * 0.6, rx = h.rx + s, rz = h.rz + s, k = Math.abs(a.x - h.x) / rx;
    if (k >= 1) continue;
    const front = h.z + rz * Math.sqrt(1 - k * k);
    if (a.state === 'stroll' && Math.abs(a.gx - h.x) < rx) a.gz = Math.max(a.gz, h.z + rz * Math.sqrt(1 - ((a.gx - h.x) / rx) ** 2));
    if (a.z < front) { if (walking(a)) a.bump = true; shift(a, 0, Math.min(front - a.z, 0.12)); }
  }
  const q = queenAt(c); 
  for (const a of c.ants) {
    if (a.zone !== 'nest' || a.room !== FIRST || (a.path && a.onPath)) continue;
    const s = castes[a.caste].scale, hit = overlap({ x: q.x, z: q.z, h: 0, s: QUEEN }, { x: a.x, z: a.z, h: a.h, s });
    if (a.state === 'stroll' && !a.plan && Math.abs(a.gx - q.x) < 1.1 + s && a.gz < q.z + 0.5 + s) a.gz = q.z + Math.max(2, 0.5 + s); 
    if (!hit) continue;
    const by = !a.act && walking(a) ? hit.deep * 0.5 : 0, side = (v) => (v < 0 ? -by : by); 
    if (by) a.bump = true; 
    shift(a, hit.x * hit.deep * 0.5 + side(a.x - q.x) * Math.abs(hit.z), hit.z * hit.deep * 0.5 + side(a.z - q.z) * Math.abs(hit.x));
  }
  return met;
}

const WHERE = { arena: inArena, nest: inNest, leaf: () => {} };



export function save(c) {
  const { species, scent, home, events, ants, hireIn, scraps, sown, hour, rain, flight, trouble, fog, ...rest } = c;
  return JSON.stringify({ ...rest, speciesId: species.id, ants: ants.map((a) => ({ id: a.id, caste: a.caste, who: pack(a.who) })) });
}


export function load(text, species = LEAFCUTTER) {
  let d;
  try { d = JSON.parse(text); } catch { return null; }
  if (!d || d.v !== 2 || d.speciesId !== species.id || !Array.isArray(d.ants) || (!d.ants.length && !d.founding) || !d.modules?.length) return null;
  const { ants, speciesId, ...rest } = d;
  const c = { ...createColony(1, species), ...rest, species, ants: [], events: [], scraps: [], sown: [], scent: null, home: null };
  for (const d of c.drops) d.going = 0; 
  fit(c);
  settleIn(c);
  if (!c.rooms.every((id) => c.home.room(id))) return null;
  for (const s of ants) if (species.castes[s.caste]) addAnt(c, s.caste, s.id, s.who ?? null);
  c.nextId = Math.max(d.nextId || 1, ...c.ants.map((a) => a.id + 1));
  for (const b of c.brood) b.place ??= freePlace(c.brood, b.id); 
  settle(c);
  if (!d.spring) c.spring = springOf(c);
  return c;
}
