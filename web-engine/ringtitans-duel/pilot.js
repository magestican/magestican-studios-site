

import { DT, T, RUNGS } from './data.js';
import { bearing, wrap } from './rules.js';

export const dialsOf = r => ({ turn: r.turn, spread: r.spread, cue: r.cue });

export function createPilot(rung, seed = 1) {
  const r = typeof rung === 'number' ? RUNGS[rung - 1] : rung;
  return { r, rng: (seed * 7919 + r.n * 104729) % 2147483646 + 1, t: 0, plan: 0, x: 0, y: 0, boost: false, next: r.calm + 0.6, press: 0, hold: 0, kind: 'gun', sorry: 0, dodge: -1, up: 0, tired: false, vented: false };
}

const R = p => (p.rng = (p.rng * 48271) % 2147483647) / 2147483647;

export function think(p, s, id) {
  const r = p.r, u = s.units[id], foe = s.units[u.lock], d = Math.hypot(u.x - foe.x, u.z - foe.z), gap = Math.hypot(d, u.y - foe.y), knows = k => r.uses.includes(k);
  p.t += DT; p.plan -= DT; p.next -= DT; p.sorry -= DT;
  for (const e of s.events) if (e.k === 'hit' && e.by === id && r.sorry) p.sorry = r.sorry;

  
  if (p.dodge < 0 && foe.act && foe.act.t < 0.1 && (foe.act.k === 'rush' || foe.act.k === 'cut' || foe.act.k === 'shot' || foe.act.k === 'racks') && R(p) < 0.6 * r.boost + 0.2) p.dodge = r.react * (0.7 + R(p) * 0.5);
  if (p.dodge >= 0) { p.dodge -= DT; if (p.dodge < 0 && u.gauge > 0.2) { p.plan = 0.55; p.x = R(p) < 0.5 ? -1 : 1; p.y = -0.2; p.boost = true; } }

  if (p.plan <= 0) {
    p.plan = 0.6 + R(p) * 0.9;
    const open = Math.abs(wrap(bearing(foe, u) - foe.yaw)); 
    const side = !foe.broken.gun ? -1 : !foe.broken.blade ? 1 : (R(p) < 0.5 ? -1 : 1);
    p.x = (r.circles || (r.n >= 3 && R(p) < 0.7 ? side : R(p) < 0.5 ? -1 : 1)) * (0.6 + R(p) * 0.4);
    p.y = d > 62 ? 0.9 : d > 42 ? 0.35 : d < 30 && !knows('cut') ? -0.9 : d < 22 ? -0.4 : (R(p) - 0.45) * 0.6;
    p.boost = u.gauge > 0.35 && R(p) < r.boost;
    if (open > 0.8 && r.n >= 3) p.boost = false; 
    if (r.n >= 3 && u.gauge > 0.5 && !p.up && (foe.y - u.y > 9 || R(p) < 0.12 * r.boost)) p.up = 0.45 + R(p) * 0.35; 
  }
  if (u.gauge < 0.3) p.tired = true; else if (u.gauge > 0.75) p.tired = false; 
  if (p.tired && u.air && p.dodge < 0 && u.burst <= 0) { p.boost = false; p.up = 0; }
  const boost = p.boost && u.gauge > (r.n < 3 ? 0.02 : 0.12) && u.vent <= 0;

  let I = { x: p.x, y: p.y, boost, attack: false, burst: r.n >= 4 && u.surge >= 1 && d < 75 && foe.ap > 1200 && !foe.down };
  if (p.up > 0) { p.up = Math.max(0, p.up - DT); if (u.vent <= 0 && u.gauge > 0.15) { I.x = I.y = 0; I.boost = true; } }
  if (u.vent > 0) { 
    if (!p.vented) { p.vented = true; p.clean = R(p) < (r.cleanVent || 0); }
    const inTo = T.vent.time - u.vent; I.boost = !!p.clean && inTo > 0.68 && inTo < 0.76;
  } else p.vented = false;

  if (p.press > 0) { p.press -= DT; I.attack = true; }
  if (p.hold > 0) { p.hold -= DT; I.attack = true; return I; }
  if (p.rush > 0) { p.rush -= DT; I.x = 0; I.y = 1; I.boost = true; if (p.rush < 0.12) I.attack = true; return I; }
  if (p.next <= 0 && p.sorry <= 0 && !u.act && u.vent <= 0 && u.stagger <= 0 && !foe.down) {
    p.next = r.react * (0.9 + R(p) * 0.9) + 0.25;
    if (gap <= T.near) { if (knows('cut')) p.press = 0.05; else p.next = 0.3; } else if (knows('held') && u.held <= 0 && d > 34 && R(p) < 0.4) p.hold = T.hold + 0.08;
    else if (knows('rush') && d < 62 && u.gauge > 0.4 && (foe.vent > 0 || R(p) < 0.22)) p.rush = 0.22;
    else if (!boost || knows('dash')) p.press = 0.05;
    else p.next = 0.2;
  }
  return I;
}
