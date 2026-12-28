





import { besideGrub, broodAt, pathBetween, babyRoom } from './home.js';
import { emit, sendTo, stroll } from './moves.js';
import { FIRST, gardenRooms } from './places.js';

export const WARM = { first: 420, lasts: 16 * 3600, quicker: 1.25, crew: 6, fresh: 45 };



export { babyRoom };

export const nursery = (c) => (c.warm && c.home.room(c.warm.room) ? c.warm.room : c.brood.find((b) => b.room)?.room ?? FIRST);

export const chilly = (c) => !c.warm && c.warmIn <= 0 && gardenRooms(c).length > 1 && c.brood.length > 0;


export function giveWarmth(c, id = null) {
  const now = nursery(c), len = (r) => pathBetween(c.home, now, r.id, c.rooms)?.len ?? Infinity;
  const others = gardenRooms(c).filter((r) => r.id !== now && len(r) < Infinity).sort((p, q) => len(p) - len(q));
  const room = others.find((r) => r.id === id) ?? others[0];
  if (!room) return null;
  c.warm = { room: room.id, left: WARM.lasts };
  emit(c, 'warm', { room: room.id });
  fetchBabies(c);
  return room;
}

export function coolDown(c, dt) {
  if (c.warm) { if ((c.warm.left -= dt) <= 0) { c.warm = null; c.warmIn = 0; } } else if (c.warmIn > 0) c.warmIn -= dt;
}

export const growth = (c, b) => (c.warm && !b.by && babyRoom(b) === c.warm.room ? WARM.quicker : 1);


export const idle = (a) => (a.caste === 'minim' || a.caste === 'media') && a.zone === 'nest' && !a.path && !a.plan && !a.load && !a.carry && !a.digs && !a.call && !a.tell && !a.chore
  && !(a.startle > 0) && (!a.act || (!a.act.with && a.act.kind === 'clean')) && !(a.wait > 12 && !a.nap);
export const spare = (a) => idle(a) && !a.knows; 
const small = (a) => (a.caste === 'minim' ? 0 : 4);

const inCold = (c, b) => babyRoom(b) !== c.warm.room && b.age * b.span > WARM.fresh && b.age < 0.96;

export const gathered = (c) => !!c.warm && !c.brood.some((b) => b.by) && c.brood.filter((b) => babyRoom(b) === c.warm.room).length > c.brood.filter((b) => inCold(c, b)).length;

export function fetchBabies(c) {
  for (const b of c.brood) if (b.by && !c.ants.some((a) => a.id === b.by && a.baby === b.id && a.load === 'baby')) laid(c, b); 
  if (!c.warm) return;
  const goes = (a) => a.plan?.kind === 'lift' || a.load === 'baby';
  let busy = c.ants.reduce((n, a) => n + goes(a), 0);
  const cold = c.brood.filter((b) => !b.by && inCold(c, b) && !c.ants.some((a) => a.plan?.brood === b.id || a.act?.brood === b.id));
  for (const b of cold) {
    if (busy >= WARM.crew) return;
    const at = broodAt(c.home, b), room = babyRoom(b), far = (a) => Math.hypot(a.x - at.x, a.z - at.z) + small(a);
    const a = c.ants.filter((o) => spare(o) && o.room === room).sort((p, q) => far(p) - far(q))[0];
    if (!a) { 
      if (c.ants.filter((o) => o.zone === 'nest' && o.path && o.goal === room).length >= cold.filter((o) => babyRoom(o) === room && !c.ants.some((q) => q.plan?.brood === o.id)).length) return;
      const len = (o) => pathBetween(c.home, o.room, room, c.rooms)?.len ?? Infinity;
      const o = c.ants.filter(spare).sort((p, q) => len(p) - len(q))[0];
      if (!o) return;
      o.act = null; o.nap = false; sendTo(c, o, room); busy++;
      continue;
    }
    const to = besideGrub(c.home, b, c.brood, reach(c, a), a);
    a.act = null; a.nap = false; a.plan = { kind: 'lift', brood: b.id };
    stroll(a, to.x, to.z, 16);
    busy++;
  }
}
const reach = (c, a) => c.species.castes[a.caste].scale * 0.95 + 0.25;


export function handsOn(c, a, plan) {
  const b = c.brood.find((o) => o.id === plan.brood);
  if (plan.kind === 'lay') { if (b) laid(c, b, a.room); a.load = null; a.baby = 0; return; }
  if (!b || b.by || !c.warm || babyRoom(b) === c.warm.room || babyRoom(b) !== a.room) return;
  b.by = a.id; a.baby = b.id; a.load = 'baby';
  if (!sendTo(c, a, c.warm.room)) { laid(c, b); a.load = null; a.baby = 0; return; }
  emit(c, 'carried', { id: a.id, brood: b.id });
}

export function broughtIn(c, a) {
  const b = c.brood.find((o) => o.id === a.baby);
  if (!b) { a.load = null; a.baby = 0; return; }
  const lie = { ...b, room: a.room }, to = besideGrub(c.home, lie, c.brood.filter((o) => !o.by), reach(c, a), a);
  a.plan = { kind: 'lay', brood: b.id };
  stroll(a, to.x, to.z, 16);
}
function laid(c, b, room = c.warm?.room ?? babyRoom(b)) { b.by = 0; b.room = room; }

export function allWarm(c) {
  for (const b of c.brood) laid(c, b);
  for (const a of c.ants) if (a.load === 'baby') { a.load = null; a.baby = 0; }
}
