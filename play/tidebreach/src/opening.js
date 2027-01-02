


import { TICKS, BEACON_FULL } from './sim/data.js';
import { createBattle, enlist, place, step, order, alive, NEVER } from './sim/battle.js';

export const WAKES = 2.5; 
export const SLEEPS = 20.5; 
export const CALLS = 19; 
export const LEAST = 33; 
export const DIVE = 0.9; 
const OPENS = [3, 8.5]; const SHUTS = [21.5, 27];
const MID = { x: 210000, y: 320000 };



export const SHOTS = [
  { from: 0, until: 7, at: [[262, 25, 540], [256, 22, 485]], to: [[158, 24, 100], [149, 21, 100]], lens: 25, clear: 0.45 },
  { from: 7, until: 13, at: [[153, 7, 374], [141, 9.5, 344]], to: [[214, 13, 322], [212, 12, 322]] }, 
  { from: 13, until: 19, at: [[159, 21.5, 258], [165, 19.5, 263]], to: [[213, 8, 316], [214, 6, 314]] }, 
  { from: 19, until: 27, at: [[150, 40, 400], [150, 52, 420]], to: [[198, 8, 302], [195, 8, 300]] },
  { from: 27, until: LEAST, at: [[210, 17, 470], [210, 17, 452]], to: [[210, 33, 200], [210, 33, 182]], drift: -3, clear: 0.45 }, 
];

const soft = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

export const floodAt = (t) => (t < SHUTS[0] ? 1 - soft((t - OPENS[0]) / (OPENS[1] - OPENS[0])) : soft((t - SHUTS[0]) / (SHUTS[1] - SHUTS[0])));


export function frameAt(t, tall = false) {
  const s = SHOTS.findLast((o) => t >= o.from) || SHOTS[0]; const k = Math.min(1, (t - s.from) / (s.until - s.from));
  const at = mix(s.at[0], s.at[1], s.drift ? k : soft(k)); const to = mix(s.to[0], s.to[1], s.drift ? k : soft(k));
  if (s.drift) { const on = Math.max(0, t - s.until) * s.drift; at[2] += on; to[2] += on; }
  const flood = floodAt(t); const glow = flood * soft((t - WAKES) / 1.5) * (t < SLEEPS ? 1 : 1 - soft((t - SLEEPS) / 2.5));
  return { shot: SHOTS.indexOf(s), at, to, flood, glow, lens: tall ? (s.lens ? s.lens * 1.5 : 62) : s.lens || 46, clear: s.clear || 1, ...(t < 13 ? { x: 210, z: 320 } : { x: 195, z: 300 }) }; 
}


const OURS = [['trooper', -18, 24], ['trooper', 2, 31], ['trooper', 20, 22], ['bastion', 34, 30], ['prowler', -34, 30]];
const THEIRS = [['trooper', -30, 100], ['trooper', -12, 94], ['trooper', 8, 98], ['trooper', 26, 95], ['bastion', -2, 112], ['bastion', 30, 114], ['prowler', -44, 110], ['mauler', 44, 104]];
const WING = [[0, 0], [-16, 12], [16, 12], [-33, 24], [33, 24]];
const ATTACKS = 10.5; const DROWNS = 26; const FLIES = 26.5;


export function stageOf() {
  const b = createBattle({ seed: 5, squad: ['trooper'] });
  Object.assign(b, { units: [], nextId: 1, events: [], danger: null, ends: NEVER, closes: NEVER });
  const mid = b.beacons.reduce((a, k) => (Math.hypot(k.x - MID.x, k.y - MID.y) < Math.hypot(a.x - MID.x, a.y - MID.y) ? k : a));
  for (const k of b.beacons) if (k !== mid) k.seen = false;
  const add = (side, chassis, x, y) => { const u = enlist(b, b.commanders.find((c) => c.side === side), chassis, 0); place(b, u, x, y); return u; };
  const ours = OURS.map(([c, x, z]) => add(0, c, MID.x + x * 1000, MID.y + z * 1000));
  const theirs = THEIRS.map(([c, x, z]) => add(1, c, MID.x + x * 1000, MID.y - z * 1000));
  const wing = WING.map(([x, z]) => add(0, 'kestrel', MID.x + x * 1000, 496000 + z * 1000)); 
  const go = (list, x, y) => { for (const u of list) if (alive(u)) order(b, u.cmd, { ids: [u.id], type: 'go', x: u.x + x, y: u.y + y }); };
  const plan = [
    { at: ATTACKS, run: () => go(theirs, 0, 62000) },
    { at: DROWNS, run: () => { for (const u of [...ours, ...theirs]) if (alive(u)) Object.assign(u, { state: 'aboard', returnAt: NEVER }); } }, 
    { at: FLIES, run: () => { for (const u of wing) Object.assign(u, { state: 'field', returnAt: 0 }); go(wing, 0, -400000); } },
  ];
  for (const u of wing) Object.assign(u, { state: 'aboard', returnAt: NEVER }); 
  return {
    b, mid,
    
    step() {
      const t = b.tick / TICKS; while (plan.length && plan[0].at <= t) plan.shift().run();
      const side = t >= WAKES && t < SLEEPS ? 0 : -1; const turns = side !== mid.side;
      const own = () => Object.assign(mid, { side, taker: side, hold: side < 0 ? 0 : BEACON_FULL, contested: false });
      own(); step(b, null); own();
      b.events = b.events.filter((e) => e.kind !== 'beacon' && e.kind !== 'over'); 
      if (turns) b.events.push({ kind: 'beacon', id: mid.id, side, x: mid.x, y: mid.y });
    },
  };
}


export function createOpening({ talk, lines, arrive }) {
  const stage = stageOf(); let t = 0; let on = true; let said = false; let dive = 0; let rest = [];
  return {
    b: stage.b, step: stage.step,
    tick(dt) {
      if (!on) return;
      t += dt;
      if (!said && !dive && t >= CALLS) { said = true; talk.say(lines); }
      if (!dive && t >= LEAST && !talk.busy) dive = 1e-6;
      if (dive) { dive = Math.min(1, dive + dt / DIVE); if (dive >= 1) { on = false; arrive(rest); } }
    },
    
    skip() { if (!on || dive) return; rest = said ? talk.rest : [...lines]; talk.clear(); dive = 1e-6; },
    stop() { on = false; talk.clear(); },
    get on() { return on; },
    get t() { return t; },
    get haze() { return dive ? soft(dive * 1.15) : 0; },
  };
}
