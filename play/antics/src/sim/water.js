



import { clamp, emit, rand, turn } from './moves.js';
import { steer } from './steer.js';

export const DRY = 0.6; 
export const SIP = 0.03, SIPS = 12; 
export const MOST_DROPS = 3;
const ROUND = 6, COMING = 10; 
const SMALL = new Set(['minim', 'minor']);


export const lies = (d) => Math.max(0, d.left - (d.going ?? 0));

export function flow(c) {
  for (const d of c.drops) d.going = c.ants.reduce((n, a) => n + (a.state === 'drink' && a.drop === d.id && a.zone === 'arena' ? 1 - Math.max(0, a.sup) / a.span : 0), 0);
}
export const dropR = (d) => 0.35 + 0.5 * Math.sqrt(lies(d) / SIPS); 

export const promised = (c) => c.water + SIP * (c.drops.reduce((n, d) => n + d.left, 0) + c.ants.reduce((n, a) => n + !!a.sip, 0));
const at = (c, d) => c.ants.reduce((n, a) => n + (a.drop === d.id), 0);
const place = (c, d) => d.left > at(c, d) && at(c, d) < (d.found ? ROUND : 1);

export const roomAtDrop = (c, d) => (c.water >= 1 || c.drops[0] !== d ? 0 : Math.min(d.left, COMING) - at(c, d));
const thirsty = (c) => c.water < DRY && !c.drops.length;


export function wantsWater(c, a) {
  if (c.water >= 1) return null;
  const d = c.drops.find((o) => place(c, o) && (o.found ? SMALL.has(a.caste) : a.caste === 'media'));
  if (d) { a.drop = d.id; return 'drink'; }
  if (!SMALL.has(a.caste) || !thirsty(c)) return null;
  return c.ants.reduce((n, o) => n + (o.why === 'thirst'), 0) < Math.min(5, 1 + Math.floor(c.ants.length / 8)) && rand(c) < 0.5 ? 'thirst' : null;
}

export function smellsWater(c, a) {
  if (a.carry || a.drop || !['scout', 'thirst'].includes(a.why)) return;
  const d = c.drops.find((o) => o.left > at(c, o) && (SMALL.has(a.caste) ? at(c, o) < COMING : !o.found && !at(c, o))); 
  if (d) Object.assign(a, { why: 'drink', drop: d.id, wait: Math.max(a.wait, 40), state: 'seek', round: null, brisk: c.t + 6 });
}


export function toWater(c, a, dt, speed) {
  const d = c.drops.find((o) => o.id === a.drop);
  if (!d) { Object.assign(a, { drop: 0, state: 'home' }); return; }
  if (a.state === 'drink') {
    a.h = turn(a.h, Math.atan2(d.y - a.y, d.x - a.x), 0.2);
    if ((a.sup -= dt) > 0) return;
    d.left--;
    Object.assign(a, { sip: true, drop: 0, seat: null, state: 'home' });
    emit(c, 'sip', { id: a.id, drop: d.id });
    if (d.left <= 0) c.drops.splice(c.drops.indexOf(d), 1);
    return;
  }
  const nose = 0.95 * c.species.castes[a.caste].scale, far = dropR(d) + nose;
  if (a.seat?.drop !== d.id) { 
    const near = Math.hypot(d.x - a.x, d.y - a.y) < far + 1.6;
    if (!near) { steer(c, a, d.x, d.y, speed, dt, { past: 0.25 }); return; }
    if (c.ants.reduce((n, o) => n + (o !== a && o.drop === d.id && o.seat?.drop === d.id), 0) >= ROUND) { a.h = turn(a.h, Math.atan2(d.y - a.y, d.x - a.x), 0.1); return; } 
  }
  if (a.seat?.drop !== d.id) { 
    const taken = new Set(c.ants.filter((o) => o !== a && o.drop === d.id && o.seat?.drop === d.id).map((o) => o.seat.n)), from = Math.atan2(a.y - d.y, a.x - d.x);
    const off = (n) => Math.abs(Math.atan2(Math.sin(n * (Math.PI / 3) - from), Math.cos(n * (Math.PI / 3) - from)));
    const n = [0, 1, 2, 3, 4, 5].filter((k) => !taken.has(k)).sort((p, q) => off(p) - off(q))[0] ?? 0;
    a.seat = { drop: d.id, n };
  }
  const h = a.seat.n * (Math.PI / 3);
  if (steer(c, a, d.x + Math.cos(h) * far, clamp(d.y + Math.sin(h) * far, -3.4, 3.4), speed, dt, { past: 0.25 })) { d.found = true; Object.assign(a, { state: 'drink', sup: a.span = 8.5 + rand(c) * 3 }); }
}

export function onDryGround(c, a, dt, speed) {
  if (!thirsty(c)) { a.state = 'home'; return; }
  a.at ??= { x: c.spring.x + (rand(c) * 2 - 1) * 1.6, y: clamp(c.spring.y + (rand(c) * 2 - 1) * 1.3, -3, 3) };
  if (!steer(c, a, a.at.x, a.at.y, speed * 0.7, dt, { past: 0.3 })) return;
  if ((a.sup = (a.sup ?? 0) - dt) <= 0) Object.assign(a, { sup: 3 + rand(c) * 4, at: null }); 
}

export function bringHome(c, a) {
  if (!a.sip) return;
  a.sip = false; c.water = Math.min(1, c.water + SIP);
}

export function drinkAway(c, dt) {
  if (!c.drops.length || c.water >= 1) return;
  c.owedSips = (c.owedSips ?? 0) + (dt * Math.min(ROUND, c.ants.length / 3)) / 50;
  while (c.owedSips >= 1 && c.drops.length) {
    c.owedSips--; c.water = Math.min(1, c.water + SIP);
    if (--c.drops[0].left <= 0) c.drops.shift();
  }
}
