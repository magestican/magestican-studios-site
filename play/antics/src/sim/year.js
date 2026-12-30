



import { holeAt, lowPlants, MODULE, pathBetween } from './home.js';
import { emit, sendTo } from './moves.js';
import { nearestMouth, openMouths } from './places.js';
import { idle } from './warm.js';

export const RAIN = { first: 1800, every: 5400, lasts: 100, look: 8, wait: 45, full: 8, crew: 6, dry: 60 };


export const BREATH = 60; 
const CRUMB = 0.24, RIM = 1; 

export const crumbsIn = (c, id) => c.rain?.plugs[id] ?? 0;
export const closed = (c, id) => crumbsIn(c, id) >= RAIN.full;

export const raining = (c) => !!c.rain && c.rain.phase !== 'open';

export const crumbDepth = (n) => RIM + n * CRUMB;

export const wayEnd = (c, a) => { const n = crumbsIn(c, a.goal); return n ? Math.max(a.s, a.path.len - crumbDepth(n)) : a.path.len; };


export const breathe = (c) => { c.rainIn = Math.max(c.rainIn, BREATH); c.troubleIn = Math.max(c.troubleIn, BREATH); c.fogIn = Math.max(c.fogIn, BREATH); };

export function beginRain(c) {
  if (c.rain || c.trouble || c.flight || c.fog) return null; 
  c.rainIn = RAIN.every;
  c.rain = { age: 0, phase: 'home', plugs: {} };
  emit(c, 'rain');
  return c.rain;
}

export function noRain(c) {
  for (const a of c.ants) if (a.why === 'plug') a.why = null;
  c.rain = null; c.flight = null;
}


export function weather(c) {
  const r = c.rain;
  if (!r) { if ((c.rainIn -= 1) <= 0) beginRain(c); return; }
  r.age++;
  if (r.age >= RAIN.lasts && r.phase !== 'open') { r.phase = 'open'; r.dry = 0; emit(c, 'rainover'); }
  if (r.phase !== 'open') callHome(c);
  const free = r.phase === 'open' ? [] : openMouths(c).filter((m) => !awaited(c, m.id)); 
  if (r.phase === 'home' && r.age >= RAIN.look && free.length) { r.phase = 'shut'; emit(c, 'shutting'); }
  if (r.phase === 'shut') {
    for (const m of free) crew(c, m, RAIN.full - crumbsIn(c, m.id), 'earth');
    if (!r.told && openMouths(c).every((m) => closed(c, m.id))) { r.told = true; emit(c, 'shut'); }
  }
  if (r.phase === 'open') {
    if (++r.dry > RAIN.dry) r.plugs = {};
    const left = Object.keys(r.plugs).filter((id) => r.plugs[id] > 0);
    for (const id of left) crew(c, { id }, Math.ceil(r.plugs[id] / 2), null);
    if (!left.length) { noRain(c); breathe(c); emit(c, 'reopened'); if (mayFly(c)) beginFlight(c); }
  }
}

const awaited = (c, id) => c.rain.age < RAIN.wait && c.ants.some((a) => a.zone === 'arena' && nearestMouth(c, a.x).id === id);

function callHome(c) {
  for (const a of c.ants) {
    if (a.zone !== 'arena') continue;
    a.brisk = c.t + 2;
    if (a.leaf) { a.state = 'down'; continue; }
    if (a.state === 'home' || a.state === 'drop' || (a.state === 'heap' && a.load)) continue;
    Object.assign(a, { state: 'home', act: null, call: null, at: null, round: null, place: null, seat: null, drop: 0 });
  }
}


function crew(c, m, crumbs, load) {
  const most = Math.min(RAIN.crew, crumbs + 1), speed = (a) => c.species.castes[a.caste].speed, len = (a) => (pathBetween(c.home, a.room, m.id, c.rooms)?.len ?? Infinity) / speed(a);
  if (crumbs <= 0) return;
  const due = c.ants.filter((a) => a.why === 'plug' && a.goal === m.id && a.path).map((a) => (a.path.len - a.s) / speed(a)); 
  for (const { a, l } of c.ants.filter(idle).map((a) => ({ a, l: len(a) })).sort((p, q) => p.l - q.l || p.a.id - q.a.id)) {
    if (l === Infinity || due.filter((t) => t <= l + 4).length >= most) return; 
    if (sendTo(c, a, m.id)) { Object.assign(a, { act: null, nap: false, why: 'plug', load, brisk: c.t + 15 }); due.push(l); }
  }
}


export function turnedBack(c, a, m) {
  const r = c.rain, n = crumbsIn(c, m.id);
  if (!r || (r.phase === 'open' && !n && a.why !== 'plug')) return false;
  if (r.phase !== 'open' && a.load === 'earth') { lay(c, m.id, 1); a.load = null; } else if (r.phase === 'open' && n && !a.load) { lay(c, m.id, -2); a.load = 'earth'; }
  Object.assign(a, { path: pathBetween(c.home, m.id, a.room, c.rooms), s: n ? crumbDepth(n) : 0, hint: 0, onPath: true, goal: a.room, state: 'walk', why: null, call: null, post: '', drop: 0, door: 0, heaves: 0 });
  return true;
}
function lay(c, id, n) {
  const was = crumbsIn(c, id), now = Math.max(0, Math.min(RAIN.full, was + n));
  if (now === was) return 0;
  c.rain.plugs[id] = now;
  emit(c, 'plug', { id, n: now });
  return now - was;
}

export function helpPlug(c, id) {
  if (!c.rain) return 0;
  if (c.rain.phase === 'open') return lay(c, id, -2);
  return lay(c, id, awaited(c, id) ? Math.max(0, 2 - crumbsIn(c, id)) : 2);
}





export const FLY = { ants: 55, old: 5 * 86400, every: 86400, sisters: 5, waits: 60, first: 2.5, apart: 2, fan: 2, speed: 3.6, gap: 3.6, row: 3, lead: 2.6, off: 1.25, up: 5.25 };



export const SISTER = 1.5; 
const FRONT = 0.55, BELOW = 2.4; 

export const mayFly = (c) => !c.flight && c.ants.length >= FLY.ants && c.t >= FLY.old && c.t - (c.flew ?? -Infinity) >= FLY.every;
export function beginFlight(c) {
  const m = openMouths(c).reduce((p, q) => (p && Math.abs(p.hole.x) <= Math.abs(q.hole.x) ? p : q), null), x = holeAt(m), half = ((FLY.sisters - 1) / 2) * FLY.gap;
  const plants = c.home.modules.filter(([, row]) => row === 0).flatMap(([col]) => lowPlants(col)).filter((p) => p.y > 0).map((p) => p.x), lo = c.home.x0 + half + 3, hi = c.home.x1 - half - 3;
  const hid = (at) => Array.from({ length: FLY.sisters }, (_, k) => at - half + k * FLY.gap).reduce((n, s) => n + plants.reduce((o, p) => o + Math.max(0, 1.6 - Math.abs(p - s)), 0), 0); 
  const mid = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.4, -2.4].map((d) => Math.max(lo, Math.min(hi, x + d))).reduce((p, q) => (hid(q) < hid(p) - 0.1 ? q : p)); 
  const order = [2, 1, 3, 0, 4]; 
  c.flight = { age: 0, mid, hole: x, chosen: null, all: order.map((k, i) => ({ id: -1 - i, x, y: 0, h: -BELOW, a: 1, to: { x: mid - half + k * FLY.gap, y: FLY.row }, wait: FLY.first + i * FLY.apart, phase: 'in', t: 0, wings: 0 })) };
  return c.flight;
}

export function chooseSister(c, id) {
  const f = c.flight, her = f && f.chosen === null && f.all.find((s) => s.id === id && s.phase !== 'in' && s.phase !== 'fly');
  if (!her) return false;
  f.chosen = id; f.from = null; emit(c, 'chosen', { id });
  return true;
}

export function fly(c, dt) {
  const f = c.flight;
  if (!f) return;
  f.age += dt;
  for (const s of f.all) {
    s.t += dt;
    if (s.phase === 'in' && f.age >= s.wait) { if (!f.told) { f.told = true; emit(c, 'sisters'); } s.phase = 'out'; s.t = 0; }
    if (s.phase === 'out') {
      const dx = s.to.x - s.x, dy = s.to.y - s.y, left = Math.hypot(dx, dy), step = FLY.speed * dt;
      if (s.h < 0) s.h = Math.min(0, s.h + step * 0.8); 
      else if (left > step) { s.a = Math.atan2(dy, dx); s.x += (dx / left) * step; s.y += (dy / left) * step; } else { s.x = s.to.x; s.y = s.to.y; s.phase = 'fan'; s.t = 0; emit(c, 'opens', { id: s.id }); }
    }
    if (s.phase === 'fan' || s.phase === 'ready') s.a += (FRONT - s.a) * Math.min(1, dt * 3); 
    if (s.phase === 'fan') { s.wings = Math.min(1, s.t / FLY.fan); if (s.wings === 1) { s.phase = 'ready'; s.t = 0; } }
    if (s.phase === 'fly' && s.t > FLY.off) {
      const air = s.t - FLY.off; s.h = 0.4 * air + 1.1 * air * air; s.x += Math.cos(s.a) * dt * 1.4 * air;
      if (s.h > MODULE.air) s.y += dt * 8; 
    }
  }
  const up = (s) => { s.stood = s.t; s.phase = 'fly'; s.t = 0; emit(c, 'lifts', { id: s.id }); if (!f.off) { f.off = true; emit(c, 'away'); } }, ready = f.all.filter((s) => s.phase === 'ready'), her = f.all.find((s) => s.id === f.chosen);
  if (!f.ready && ready.length === f.all.length) { f.ready = f.age; emit(c, 'wings'); }
  if (her?.phase === 'ready') { up(her); f.from = f.age + FLY.lead; }
  if (f.chosen === null && f.ready && f.age - f.ready > FLY.waits) f.from ??= f.age;
  if (f.from != null) f.all.forEach((s, i) => { if (s !== her && s.phase === 'ready' && f.age >= f.from + i * 0.5) up(s); });
  if (f.all.every((s) => s.phase === 'fly' && s.t > FLY.up)) { c.flew = c.t; c.flight = null; breathe(c); emit(c, 'flown', { chosen: f.chosen !== null }); }
}

export const onGround = (c) => (c.flight?.all ?? []).filter((s) => s.h > -1 && s.phase !== 'in' && (s.phase !== 'fly' || s.t < FLY.off));
