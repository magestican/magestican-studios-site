






import { queenNow } from './sim/founding.js';
import { NAPS_FROM } from './sim/colony.js';
import { nightOf } from './sim/hours.js';
import { leafy } from './sim/species.js';

export const ASK = 40; 
export const WANT = 120; 
export const LOST = 15; 
export const REST = 170; 
export const FIRST = 20; 
export const GRACE = 3; 

export const FLIES = { from: 3, first: 270, rest: 290, stay: 35, gone: 1.1 };

const digs = (a) => a.load === 'earth' || a.state === 'bite';
const outside = (c) => c.ants.filter((a) => a.carry && a.zone === 'arena');
const night = (c) => nightOf(c) > 0.5;
const garden = (c) => c.rooms.find((id) => c.home.room(id).kind === 'garden');

export const FINDS = {
  queen: { place: () => ({ queen: true }) },
  leaf: { is: (c, a) => !!a.carry && leafy(a.carry), soon: (c) => c.leaves.some((l) => l.left && leafy(l.kind)) }, 
  garden: { place: (c) => { const id = garden(c); return id ? { room: id } : null; } },
  digger: { is: (c, a) => digs(a), soon: (c) => !!c.dig },
  guard: { is: (c, a) => a.zone === 'leaf', soon: (c) => c.leaves.some((l) => l.left) && c.ants.some((a) => a.caste === 'minim') }, 
  wash: { is: (c, a) => a.act?.kind === 'groom', soon: (c) => c.ants.length >= 12 },
  soldier: { is: (c, a) => a.caste === 'major' },
  
  walker: { nightly: true, is: (c, a) => night(c) && a.zone === 'arena' && a.why === 'walk', soon: (c) => night(c) && c.ants.some((a) => a.caste === 'minim') },
  nap: { nightly: true, is: (c, a) => night(c) && !!a.nap && a.zone === 'nest' && a.state === 'work', soon: (c) => night(c) && c.t > NAPS_FROM && c.ants.length >= 20 },
};
export const IDS = Object.keys(FINDS), NIGHTLY = IDS.filter((id) => FINDS[id].nightly);

export function createPlay({ found = [] } = {}) {
  return { t: 0, found: new Set(found.filter((id) => FINDS[id])), ask: null, rested: FIRST - REST, right: new Map(), last: {}, flies: null, flown: FLIES.first - FLIES.rest, shooed: 0 };
}
export const foundList = (P) => [...P.found];


function here(c, id, shows = () => true) {
  const { place, is } = FINDS[id];
  if (place) { const at = place(c); return !!at && shows(at); }
  return c.ants.some((a) => is(c, a) && shows({ ant: a.id }));
}

export function rights(P, c) {
  if (!P.ask) return [];
  const { place } = FINDS[P.ask.id];
  return place ? [place(c)].filter(Boolean) : [...P.right.keys()].map((ant) => ({ ant }));
}

export const canAsk = (c, id) => here(c, id) || !!FINDS[id].soon?.(c);

function setAsk(P, id, now) {
  P.ask = { id, now, spoken: false, shown: false, until: Infinity };
  P.right.clear(); P.led = 0;
}

export function want(P, c, id) {
  if (!FINDS[id] || !canAsk(c, id)) return false;
  setAsk(P, id, true);
  return true;
}

export function spoken(P) {
  if (!P.ask || P.ask.spoken) return;
  P.ask.spoken = true; P.ask.there = P.t; P.ask.until = P.t + (P.ask.now ? WANT : ASK);
}
function drop(P) { P.ask = null; P.rested = P.t; }


export function think(P, c, dt, s) {
  if (s.mode === 'watch' || s.mode === 'title') { P.ask = null; P.flies = null; P.flown = Math.max(P.flown, P.t - FLIES.rest / 2); return null; }
  P.t += dt;
  const { ask } = P;
  if (ask) {
    if (P.t > ask.until || (!ask.spoken && !ask.now && !here(c, ask.id))) drop(P);
    else if (FINDS[ask.id].is) {
      for (const a of c.ants) if (FINDS[ask.id].is(c, a)) P.right.set(a.id, P.t);
      for (const [id, t] of P.right) if (P.t - t > GRACE) P.right.delete(id);
      if (!ask.spoken || ask.now || !s.shows || [...P.right.keys()].some((ant) => s.shows({ ant }))) ask.there = P.t; else if (P.t - ask.there > LOST) drop(P);
    }
  } else if (s.mode === 'home' && !s.down && c.delivered > 0 && P.t - P.rested >= REST) {
    const next = IDS.filter((id) => here(c, id, s.shows)).sort((a, b) => P.found.has(a) - P.found.has(b) || (P.last[a] ?? 0) - (P.last[b] ?? 0))[0];
    if (next) { P.last[next] = P.t; setAsk(P, next, false); }
  }
  return swarm(P, c, s.sees);
}


export function tapped(P, c, on) {
  const { ask } = P;
  if (!ask?.spoken) return null;
  const spot = FINDS[ask.id].place?.(c);
  const ant = spot ? 0 : (on.ants ?? []).find((id) => P.right.has(id));
  if (spot ? !((spot.queen && on.queen) || (spot.room && on.room && c.home.room(on.room).kind === 'garden')) : !ant) return null;
  const fresh = !P.found.has(ask.id);
  P.found.add(ask.id); drop(P);
  return { id: ask.id, fresh, at: spot ? (spot.queen ? spot : { room: on.room }) : { ant } };
}

export function leads(P, c) {
  if (!P.ask?.shown) return null;
  const f = FINDS[P.ask.id];
  if (f.place) return f.place(c);
  if (!P.right.has(P.led)) P.led = [...P.right.keys()][0] ?? 0;
  return P.led ? { ant: P.led } : null;
}


export function queenSpot(c) {
  const q = queenNow(c);
  if (!q) return null;
  const out = q.zone === 'arena', way = q.onPath ? [q.tx, q.ty, 0] : [Math.cos(q.h), 0, Math.sin(q.h)], [nx, ny] = out ? [0, 1] : [q.nx, q.ny];
  return { x: q.x - BACK * way[0] + UP * nx, y: (out ? 0 : q.y) - BACK * way[1] + UP * ny, z: (out ? q.y : q.z) - BACK * way[2], size: 2.4 };
}
const BACK = 0.45, UP = 0.9; 




function swarm(P, c, sees = () => true) { 
  if (!P.flies) {
    if (P.t - P.flown < FLIES.rest) return null;
    const out = outside(c).filter(sees);
    if (outside(c).length < FLIES.from || out.length < 2) return null;
    out.sort((a, b) => a.x - b.x); 
    const n = 3 + (Math.floor(P.t) % 2);
    P.flies = { since: P.t, all: Array.from({ length: n }, (_, i) => ({ id: i + 1, over: out[Math.floor((i * out.length) / n)].id, x: out[0].x, z: out[0].y, gone: 0, side: i % 2 ? 1 : -1 })) };
    for (const f of P.flies.all) land(f, c);
    return 'flies';
  }
  const { all, since } = P.flies, late = P.t - since > FLIES.stay;
  all.forEach((f, i) => {
    if (f.gone) return;
    if (late) { f.gone = P.t + i * 0.4; return; } 
    if (!land(f, c, 0.06)) { const o = outside(c).find(sees); if (o) f.over = o.id; } 
  });
  P.flies.all = all.filter((f) => !f.gone || P.t - f.gone < FLIES.gone);
  if (!P.flies.all.length) { P.flies = null; P.flown = P.t; }
  return null;
}
function land(f, c, k = 1) {
  const a = c.ants.find((o) => o.id === f.over && o.carry && o.zone === 'arena');
  if (a) { f.x += (a.x - f.x) * k; f.z += (a.y - f.z) * k; }
  return !!a;
}

export function flyAt(P, f, still = false) {
  const t = still ? 0 : P.t + f.id * 2.1, up = f.gone ? Math.max(0, Math.min(1, (P.t - f.gone) / FLIES.gone)) : 0;
  const spin = still ? 0 : up * 9; 
  return {
    x: f.x + (f.id - 2.2) * 2.4 + Math.sin(t * 1.7) * 0.7 + f.side * up * 9 + Math.sin(spin) * 1.2 * (up > 0 ? 1 : 0),
    y: 3.6 + (f.id % 2) * 1.8 + Math.sin(t * 2.9) * 0.4 + up * 13 + (up > 0 ? (1 - Math.cos(spin)) * 1.1 : 0),
    z: f.z + Math.cos(t * 1.3) * 0.5, up, side: f.side, spin,
  };
}

export function shoo(P, id) {
  const f = P.flies?.all.find((o) => o.id === id && !o.gone);
  if (!f) return null;
  f.gone = P.t; P.shooed++;
  return P.flies.all.some((o) => !o.gone) ? 'one' : 'all';
}
export const buzzing = (P) => P.flies?.all.filter((f) => !f.gone) ?? [];
