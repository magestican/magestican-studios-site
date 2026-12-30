




import { dugParts, gardenAt, moundOf, openness, pathBetween, TUNNEL } from './home.js';
import { clamp, emit, sendTo } from './moves.js';
import { FIRST, gardenRooms, openMouths } from './places.js';
import { spare } from './warm.js';
import { begin, go, nose, size } from './social.js';
import { roomFill } from './colony.js';
import { steer } from './steer.js';
import { breathe } from './year.js';

export const TROUBLE = { first: 1200, every: 3000, alone: 100, crew: 4, spots: 7, earth: 14, shove: 3 };


export const KINDS = ['lost', 'mould', 'cave'];
const TURN = 90; 
const DEEP = 1.7, EARTH = 0.5; 
const hash = (n) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };


export const taken = (c) => !!c.rain || !!c.flight || !!c.fog || !!c.trouble?.here;

export const troubled = (c) => !!c.trouble?.here && !c.trouble.helped;
const works = (t) => t.helped || t.age > TROUBLE.alone;
const lostOne = (c, t) => c.ants.find((a) => a.id === t.ant);
export const tuftAt = (c, t, s) => { const r = c.home.room(t.room); return { x: s.x, y: r.y + gardenAt(r, s.x, s.z, roomFill(c, r.id)), z: s.z }; };


export function troubleSpot(c) {
  const t = c.trouble;
  if (!t?.here) return null;
  if (t.kind === 'lost') return { ant: t.ant };
  if (t.kind === 'cave') return { x: t.x, y: t.y, z: 2, size: 2 };
  if (!t.spots.length) return null;
  const all = t.spots.map((s) => tuftAt(c, t, s)), mid = (k) => all.reduce((n, p) => n + p[k], 0) / all.length;
  return { x: mid('x'), y: mid('y'), z: mid('z'), size: 2 };
}

const START = {
  lost(c) { 
    const a = c.ants.find((o) => o.zone === 'arena' && (o.caste === 'media' || o.caste === 'minor') && !o.carry && !o.load && !o.leaf && !o.drop && !o.digs && !o.call && !o.act && !o.post);
    if (!a) return null;
    const h = c.home, far = (x) => Math.min(16, ...openMouths(c).map((m) => Math.abs(m.x - x)));
    const clear = (x) => h.stones.every((s) => Math.hypot(s.x - x, s.y - 1.8) > s.r + 2) && c.leaves.every((l) => Math.abs(l.x - x) > 4) && c.drops.every((d) => Math.abs(d.x - x) > 3);
    const good = (x) => far(x) - Math.abs(x - a.x) * 0.1, xs = Array.from({ length: Math.floor(h.x1 - h.x0 - 8) }, (_, i) => h.x0 + 4 + i).filter(clear);
    if (!xs.length) return null;
    const x = xs.reduce((p, q) => (good(q) > good(p) ? q : p));
    Object.assign(a, { lost: true, state: 'seek', why: 'scout', at: null, place: null, round: null });
    return { ant: a.id, x, y: 1.8, n: 0, here: false };
  },
  mould(c) {
    const full = gardenRooms(c).filter((r) => roomFill(c, r.id) > 0.3), r = full.find((o) => o.id !== FIRST) ?? full[0]; 
    if (!r) return null;
    const m = moundOf(r), side = r.id === FIRST ? r.m : hash(c.troubles) < 0.5 ? -1 : 1; 
    const spots = Array.from({ length: TROUBLE.spots }, (_, i) => { const w = i * 2.4, d = 0.75 * Math.sqrt(i); return { id: i + 1, x: m.x + side * 1.5 + Math.cos(w) * d, z: clamp(1.4 + Math.sin(w) * d, -1, 3.2) }; });
    return { room: r.id, spots };
  },
  cave(c) { 
    const parts = dugParts(c.home, c.rooms, c.dig), open = parts.tunnels.filter(({ e, from, to }) => !e.way && !e.a.startsWith('mouth') && !from && to === e.pts.length).map(({ e }) => e);
    
    const whole = (p) => openness(p.x + p.nx * (2 * TUNNEL + EARTH), p.y + p.ny * (2 * TUNNEL + EARTH), parts, false) > 0 && openness(p.x - p.nx * EARTH, p.y - p.ny * EARTH, parts, false) > 0;
    const alone = (p) => c.ants.every((a) => a.zone !== 'nest' || Math.hypot(a.x - p.x, a.y - p.y) > 3.5);
    for (let i = 0; i < open.length; i++) {
      const e = open[(i + c.troubles) % open.length], n = e.pts.length, reach = Math.ceil(DEEP / (e.len / (n - 1)));
      const k = e.pts.map((_, j) => j).filter((j) => j >= reach && j + reach < n && e.pts.slice(j - reach, j + reach + 1).every(whole) && alone(e.pts[j])).sort((p, q) => Math.abs(p - n / 2) - Math.abs(q - n / 2))[0];
      if (k === undefined) continue;
      const p = e.pts[k], q = e.pts[k + 1], l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      return { edge: e.id, a: e.a, b: e.b, fx: p.x, fy: p.y, x: p.x + p.nx * TUNNEL, y: p.y + p.ny * TUNNEL, ux: (q.x - p.x) / l, uy: (q.y - p.y) / l, earth: TROUBLE.earth };
    }
    return null;
  },
};

export function beginTrouble(c, kind) {
  const t = !c.trouble && !c.rain && !c.flight && !c.fog && START[kind](c);
  if (!t) return null;
  c.troubles = KINDS.indexOf(kind) + 1; c.troubleIn = TROUBLE.every;
  c.trouble = { kind, age: 0, helped: false, here: true, ...t };
  return c.trouble;
}
const over = (c, t) => (t.kind === 'lost' ? lostOne(c, t)?.zone !== 'arena' : t.kind === 'mould' ? !t.spots.length : t.earth <= 0);

export function troubles(c) {
  const t = c.trouble;
  if (!t) {
    if (c.rain || c.flight || c.fog) return; 
    if ((c.troubleIn -= 1) <= 0) for (let i = 0, from = c.troubles; i < (c.troubleIn < -TURN ? KINDS.length : 1) && !c.trouble; i++) beginTrouble(c, KINDS[(from + i) % KINDS.length]); 
    return;
  }
  t.age++;
  if (over(c, t)) {
    c.trouble = null; breathe(c);
    emit(c, 'mended', { kind: t.kind, helped: t.helped });
  } else if (works(t)) SEND[t.kind](c, t, t.helped ? TROUBLE.crew : 1);
}

export function noTrouble(c) {
  for (const a of c.ants) if (a.lost) Object.assign(a, { lost: false, state: 'home' });
  c.trouble = null;
}


export function helpTrouble(c, x, z = 1.4) {
  const t = c.trouble;
  if (!t?.here) return null;
  t.helped = true;
  if (t.kind === 'mould' && t.spots.length) {
    const far = (s) => Math.hypot(s.x - (x ?? s.x), s.z - z);
    mouldOff(c, t.spots.reduce((p, q) => (far(q) < far(p) ? q : p)).id);
  }
  if (t.kind === 'cave' && t.earth > 0) freed(c, TROUBLE.shove);
  SEND[t.kind](c, t, TROUBLE.crew);
  return t.kind;
}


function comeOver(c, room, may = () => true) {
  if (c.ants.some((o) => o.zone === 'nest' && o.path && o.goal === room && may(o))) return;
  const len = (o) => pathBetween(c.home, o.room, room, c.rooms)?.len ?? Infinity;
  const a = c.ants.filter((o) => spare(o) && may(o) && len(o) < Infinity).sort((p, q) => len(p) - len(q))[0];
  if (a) called(c, a, room);
}
const called = (c, a, room) => { a.act = null; a.nap = false; sendTo(c, a, room); };
const SEND = {
  mould(c, t, crew) { 
    const on = (a) => (a.plan?.kind === 'mould' ? a.plan.spot : a.act?.mould), small = (a) => a.caste === 'minim';
    let busy = c.ants.reduce((n, a) => n + !!on(a), 0);
    for (const s of t.spots.filter((o) => !c.ants.some((a) => on(a) === o.id))) {
      if (busy >= crew) return;
      const far = (o) => Math.hypot(o.x - s.x, o.z - s.z), a = c.ants.filter((o) => small(o) && spare(o) && o.room === t.room).sort((p, q) => far(p) - far(q))[0];
      if (!a) { comeOver(c, t.room, small); return; }
      a.act = null; a.nap = false; go(c, a, { kind: 'mould', spot: s.id }, s.x, s.z, nose(c, a)); busy++;
    }
  },
  cave(c, t, crew) {
    const comes = (a) => a.path && !a.carry && plugOn(t, a.path) !== null && (!a.onPath || plugOn(t, a.path) > a.s);
    if (c.ants.filter(comes).length >= crew) return;
    const a = c.ants.find((o) => spare(o) && (o.room === t.a || o.room === t.b));
    if (a) called(c, a, a.room === t.a ? t.b : t.a); else comeOver(c, t.a);
  },
  lost(c, t) { 
    const a = lostOne(c, t);
    if (!a?.lost) return;
    const m = openMouths(c).reduce((p, q) => (Math.abs(q.x - a.x) < Math.abs(p.x - a.x) ? q : p));
    t.trail = { x0: a.x, y0: a.y, x1: m.x, y1: 0.8 };
    Object.assign(a, { lost: false, state: 'home', act: null, at: null, brisk: c.t + 8 });
  },
};


export function tuftOf(c, plan) { const s = c.trouble?.spots?.find((o) => o.id === plan.spot); return s ? { at: { x: s.x, z: s.z }, mould: s.id } : null; }
export function mouldOff(c, id) {
  const t = c.trouble, i = t?.spots ? t.spots.findIndex((s) => s.id === id) : -1;
  if (i < 0) return;
  emit(c, 'plucked', tuftAt(c, t, t.spots[i]));
  t.spots.splice(i, 1);
}



const plugs = new WeakMap(); 
function plugOn(t, path) {
  const kept = plugs.get(path);
  if (kept?.edge === t.edge && kept.fx === t.fx) return kept.s;
  
  const off = (q) => Math.hypot(q.x + q.nx * TUNNEL - t.x, q.y + q.ny * TUNNEL - t.y), p = path.pts.reduce((m, q) => (off(q) < off(m) ? q : m)), s = off(p) < TUNNEL * 0.8 ? p.s : null;
  plugs.set(path, { edge: t.edge, fx: t.fx, s });
  return s;
}
export const plugHalf = (t) => DEEP * (0.45 + 0.55 * Math.min(1, t.earth / TROUBLE.earth));

export function stopped(c, a, d) {
  const t = c.trouble;
  if (t?.kind !== 'cave' || t.earth <= 0) return false;
  const left = (o) => { const s = o.path && o.onPath ? plugOn(t, o.path) : null; return s === null || s < o.s ? null : s - o.s; }, gap = left(a);
  if (gap === null || gap > 14) return false;
  const side = (o) => Math.sign((o.x - t.fx) * t.ux + (o.y - t.fy) * t.uy), mine = side(a);
  const first = (o) => { 
    const g = left(o);
    if (o === a || g === null || g > 8 || side(o) !== mine || !!a.carry !== !!o.carry) return o !== a && g !== null && g <= 8 && side(o) === mine && !!a.carry && !o.carry;
    return g < gap - 0.01 || (g < gap + 0.01 && o.id < a.id);
  };
  const before = c.ants.filter(first).length;
  if (gap > plugHalf(t) + size(c, a) * 0.6 + Math.floor(before / 2) * 1.8 + d) return false;
  if (a.carry || before > 1) return true;
  if (works(t)) begin(c, a, 'free'); else if (!(a.smelt > c.t)) { a.smelt = c.t + 4 + (a.id % 3); begin(c, a, 'sniff'); } 
  return true;
}

export function freed(c, n = 1) {
  const t = c.trouble;
  if (t?.kind !== 'cave' || t.earth <= 0) return;
  t.earth = Math.max(0, t.earth - n);
  emit(c, 'freed', { x: t.x, y: t.y, z: 2, n });
}


export function stray(c, a, dt, speed) {
  const t = c.trouble;
  if (t?.kind !== 'lost' || t.ant !== a.id) { a.lost = false; a.state = 'home'; return; }
  if (!t.here) { if (steer(c, a, t.x, t.y, speed, dt, { past: 1 }) || t.age > 40) { t.here = true; t.age = 0; } return; }
  a.at ??= { x: clamp(t.x + (hash(t.n) - 0.5) * 5, c.home.x0 + 2, c.home.x1 - 2), y: 0.6 + hash(t.n + 0.5) * 2 };
  if (steer(c, a, a.at.x, a.at.y, speed * 0.8, dt, { past: 0.6 })) { a.at = null; t.n++; if (t.n % 2) begin(c, a, 'sniff'); }
}
