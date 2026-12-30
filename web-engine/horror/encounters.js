
































import { OPENING, actFor, isBossDeck, openingFor, openingGate } from './acts.js';
import { ENTRANCE } from './entrance.js';
import { GATES, gatesFor, porkerFloorAt } from './gates.js';
import { showPanels } from './shownPanels.js';
import { inShot, pastHim } from './inShot.js';
import {
  corners, insideLevel, progressAt, routeLength, routePointAt, wallPointAt,
} from './level.js';

export const SCENES = Object.freeze({
  
  crawl: {
    enter: [{ at: 11, kind: 'duct', species: 'chicken', when: 1.5 }],
    signs: [{ when: 0, sound: 'inThePipe', at: 14 }, { when: 0.8, sound: 'inThePipe', at: 12 }],
    light: { when: 1.0, kind: 'flicker', seconds: 1.6 },
  },
  
  passed: {
    enter: [{ at: 3, kind: 'duct', species: 'chicken', when: 1.4, gap: 2 }],
    signs: [{ when: 0, sound: 'ductRattle', at: 12 }, { when: 0.5, sound: 'ductRattle', at: 12 }],
    light: null,
  },
  
  pincer: {
    enter: [
      { at: 11, kind: 'duct', species: 'chicken', when: 1.0 },
      { at: 2, kind: 'duct', species: 'chicken', when: 2.9, gap: 3 },
    ],
    signs: [{ when: 0, sound: 'inThePipe', at: 13 }],
    light: { when: 0.4, kind: 'emergency', seconds: 6 },
  },
  
  swarm: {
    enter: [
      { at: 14, kind: 'duct', species: 'chicken', when: 0.9, side: 1 },
      { at: 11, kind: 'duct', species: 'chicken', when: 1.1, side: -1 },
      { at: 2, kind: 'duct', species: 'chicken', when: 2.9, side: 1, gap: 3 },
    ],
    signs: [
      { when: 0, sound: 'ductRattle', at: 17 }, { when: 0.5, sound: 'ductRattle', at: 14 },
      { when: 1.0, sound: 'inThePipe', at: 11 },
    ],
    light: { when: 1.5, kind: 'out', seconds: 2.4 },
  },
  
  wall: {
    enter: [{ at: 15, kind: 'breach', species: 'porker', when: 1.1 }],
    signs: [
      { when: 0, sound: 'wallThud', at: -3 }, { when: 0.5, sound: 'wallThud', at: 3 },
      { when: 1.0, sound: 'wallThud', at: 9 },
    ],
    light: { when: 3.0, kind: 'flicker', seconds: 1.6 },
  },
  
  ceiling: {
    enter: [{ at: 13, kind: 'drop', species: 'chicken', when: 1.4 }],
    signs: [
      { when: 0, sound: 'overhead', at: -4 }, { when: 0.35, sound: 'overhead', at: 0 },
      { when: 0.7, sound: 'overhead', at: 4 }, { when: 1.05, sound: 'overhead', at: 8 },
      { when: 1.4, sound: 'overhead', at: 12 },
    ],
    light: { when: 1.5, kind: 'out', seconds: 2.4 },
  },
});



export const SCRIPT = Object.freeze({
  1: ['crawl', 'passed'],
  2: ['passed', 'crawl', 'pincer'],
  3: ['crawl', 'passed', 'pincer'],
  5: ['pincer', 'ceiling', 'swarm', 'wall'],
  6: ['passed', 'ceiling', 'swarm', 'pincer'],
  7: ['swarm', 'pincer', 'wall', 'ceiling'],            
  9: ['wall', 'swarm', 'ceiling', 'swarm', 'pincer'],
  10: ['pincer', 'swarm', 'wall', 'swarm', 'ceiling'],   
  11: ['swarm', 'ceiling', 'swarm', 'wall', 'pincer'],
});

export const STAGE = Object.freeze({
  first: 19,          
  between: 12,        
  walk: Object.freeze([2.4, 2.7]), 
  short: 1.2,         
  fromPanel: 3,       
  give: [0, 1, 2, -1, 3, -2], 
  fromCorner: 1.6,
  fromDoor: 2,
  fromEnd: 4,         
  rest: 4,            
  nearest: 4,         
  gapWait: 5,         
  slipped: 2,         
  dropSide: OPENING.dropSide,      
                      
  looked: 0.5,        
  lateMax: 30,        
});

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);


export const firstBurst = (id) => Math.min(...SCENES[id].enter.map((e) => e.when + ENTRANCE[e.kind].telegraph));







export function stageEncounters(plan, level, gates) {
  if (isBossDeck(level) || !SCRIPT[level]) return { gates, scenes: [], missing: [] };
  const ids = SCRIPT[level];
  const act = actFor(level);
  const startP = progressAt(plan, plan.start.x, plan.start.z);
  const end = routeLength(plan);
  const rest = plan.rooms.find((m) => m.kind === 'safe');
  const floor = porkerFloorAt(plan, openingFor(level).porkerNotBeforeRun);
  const cs = corners(plan);
  const fixed = gates.filter((g) => g.post || g.scripted);

  const hole = (p, e, side) => {
    if (p < 1 || p > end - STAGE.fromEnd || (e.species === 'porker' && p < floor)) return null;
    if (cs.some((c) => Math.abs(c.progress - p) < STAGE.fromCorner)) return null;
    let g;
    if (e.kind === 'drop') {
      const q = routePointAt(plan, p);
      
      g = { x: q.x - q.dir.z * STAGE.dropSide, z: q.z + q.dir.x * STAGE.dropSide, nx: -q.dir.x, nz: -q.dir.z, run: q.run };
      if (!insideLevel(plan, g.x + g.nx, g.z + g.nz, 0.4)) return null;
    } else {
      const w = wallPointAt(plan, p, side);
      g = { x: w.x, z: w.z, nx: w.nx, nz: w.nz, run: w.run };
      if (insideLevel(plan, g.x - g.nx * 0.2, g.z - g.nz * 0.2, 0.05)) return null;    
      if (!insideLevel(plan, g.x + g.nx * 0.8, g.z + g.nz * 0.8, 0.3)) return null;    
    }
    if (apart(g, plan.start) < GATES.minFromStart) return null;
    if (rest && apart(g, rest.door) < GATES.minFromRestDoor) return null;
    if (plan.rooms.some((m) => apart(g, m.door) < STAGE.fromDoor)) return null;
    if (fixed.some((o) => apart(o, g) < STAGE.fromPanel)) return null;
    return { ...g, kind: e.kind, p };
  };

  
  
  
  const seenAt = (at, e, g) => STAGE.walk.every((v) => {
    const burst = at + v * (e.when + ENTRANCE[e.kind].telegraph);
    const out = burst + v * (ENTRANCE[e.kind].burst + ENTRANCE[e.kind].emerge);
    return burst + v * ENTRANCE[e.kind].burst <= g.p - STAGE.short && inShot(plan, burst, g)
      && pastHim(plan, out, g, e.species) && pastHim(plan, out + v * STAGE.looked, g, e.species);
  });

  
  
  const first = level % 2 ? 1 : -1;
  const known = new Map();
  const choices = (id, at) => {
    const key = `${id} ${at}`;
    if (!known.has(key)) {
      known.set(key, [first, -first].map((side) => SCENES[id].enter.map((e) => {
        
        const species = e.kind === 'drop' && act >= 3 ? 'porker' : e.species;
        const wall = side * (e.side || 1);
        
        return (e.gap || e.kind === 'drop' ? [wall] : [wall, -wall]).flatMap((w) => STAGE.give.filter((m) => !e.gap || e.at + m >= 1)
          .map((give) => hole(at + e.at + give, { ...e, species }, w)))
          .filter((g) => g && (e.gap || seenAt(at, { ...e, species }, g)))
          .map((g) => ({ ...g, species, when: e.when, gap: e.gap }));
      })).filter((parts) => parts.every((c) => c.length)));
    }
    return known.get(key);
  };

  const lay = (id, at, taken) => {
    for (const parts of choices(id, at)) {
      const holes = [];
      for (const c of parts) {
        const g = c.find((q) => [...taken, ...holes].every((o) => apart(o, q) >= STAGE.fromPanel));
        if (!g) break;
        holes.push(g);
      }
      if (holes.length === parts.length) return holes;
    }
    return null;
  };

  
  
  const half = (m) => Math.ceil(m * 2) / 2;
  const from = half(startP + STAGE.first); const to = end - STAGE.fromEnd;
  
  const latest = ids.map(() => 0);
  for (let i = ids.length - 1; i >= 0; i -= 1) {
    let at = half(i === ids.length - 1 ? to : latest[i + 1] - STAGE.between);
    while (at >= from && (at > to || !choices(ids[i], at).length)) at -= 0.5;
    latest[i] = at;
  }
  const solve = (i, after, taken) => {
    if (i === ids.length) return [];
    const want = half(Math.max(after, from + ((to - from) * (i + 0.3)) / ids.length));
    for (let s = 0; s <= end; s += 0.5) {
      for (const at of s ? [want - s, want + s] : [want]) {
        if (at < after || at > latest[i]) continue;
        const holes = lay(ids[i], at, taken);
        if (!holes) continue;
        const tail = solve(i + 1, at + STAGE.between, [...taken, ...holes]);
        if (tail) return [{ id: ids[i], at, holes }, ...tail];
      }
    }
    return null;
  };
  const laid = solve(0, from, []);
  if (!laid) return { gates, scenes: [], missing: [...ids] };

  const mine = laid.flatMap((s, k) => s.holes.map((g) => ({
    x: g.x, z: g.z, nx: g.nx, nz: g.nz, run: g.run, kind: g.kind, scene: k,
  })));
  
  
  const kept = gates.filter((g) => g.post || g.scripted
    || (g.kind !== 'drop' && mine.every((m) => apart(m, g) >= GATES.minSpacing)));
  const scripted = kept.filter((g) => g.scripted);
  const all = [...kept.filter((g) => !g.scripted), ...mine, ...scripted];   
  let n = all.length - scripted.length - mine.length;
  const scenes = laid.map((s) => ({
    id: s.id,
    at: s.at,
    to: Math.max(...s.holes.map((g) => g.p)),
    enter: s.holes.map((g) => ({ gi: n++, species: g.species, when: g.when, kind: g.kind, p: g.p, ...(g.gap ? { gap: g.gap } : {}) })),
    signs: SCENES[s.id].signs.map((q) => {
      const p = routePointAt(plan, Math.min(end, Math.max(0, s.at + q.at)));
      return { when: q.when, sound: q.sound, x: p.x, z: p.z };
    }),
    light: SCENES[s.id].light,
  }));
  
  return { gates: showPanels(plan, all, { floor }), scenes, missing: [] };
}

const laidOn = new WeakMap();

export function stagedFor(plan, level) {
  if (!laidOn.has(plan)) laidOn.set(plan, new Map());
  const mine = laidOn.get(plan);
  if (!mine.has(level)) {
    const og = openingGate(plan, level, level);
    mine.set(level, stageEncounters(plan, level, gatesFor(plan, level, { act: actFor(level) }).concat(og ? [og] : [])));
  }
  return mine.get(level);
}





export const claims = ({ gates, scenes }) => ({
  stretches: scenes.map((s) => [s.at, s.to]),
  holes: gates.filter((g) => g.scene !== undefined || g.post),   
});





export function createStage(scenes) {
  return { scenes, next: 0, t: -1, done: [], rest: 0, played: [], missed: [] };
}


export const gateHeld = (s, gate) => gate.scene >= s.next;


function walkedPast(c, t, ctx, gap = c.gap) {
  const clear = ctx.dists(c.gi) >= gap;
  return (clear && ctx.here > c.p) || (clear && t >= c.when + STAGE.gapWait) || t >= c.when + 2 * STAGE.gapWait;
}






function aheadOfHim(c, t, ctx) {
  if (!ctx.sees) return t >= c.when;
  if (ctx.here > c.p) return walkedPast(c, t, ctx, STAGE.slipped);
  const lead = ENTRANCE[c.kind].telegraph;
  if (t < c.when) return ctx.sees(c.gi, lead) && !ctx.sees(c.gi, lead + c.when - t);
  return ctx.sees(c.gi, lead) || t >= c.when + 2 * STAGE.gapWait;
}

const PACE = Object.freeze({ max: 6, settle: 4 });   

export function paceOf(pace, was, here, dt) {
  if (was === null || !(dt > 0) || here - was > PACE.max * dt) return pace;
  return pace + (Math.max(0, (here - was) / dt) - pace) * Math.min(1, dt * PACE.settle);
}






export function holdsBack({ here, p, dist, seen, waited }) {
  if (seen || waited >= 2 * STAGE.gapWait) return false;
  return here <= p || dist < STAGE.slipped;
}












export function stepStage(s, dt, ctx) {
  if (s.t < 0) {
    const n = { ...s, rest: Math.max(0, s.rest - dt) };
    const sc = n.scenes[n.next];
    if (!sc || ctx.here < sc.at) return { s: n, cues: [] };
    if (ctx.here > sc.at + STAGE.lateMax) return { s: { ...n, next: n.next + 1, missed: [...n.missed, sc.id] }, cues: [] };
    if (ctx.hold || n.rest > 0 || sc.enter.some((e) => !e.gap && ctx.dists(e.gi) < STAGE.nearest)) return { s: n, cues: [] };
    return stepStage({ ...n, t: 0, done: [] }, 0, ctx);
  }
  const sc = s.scenes[s.next];
  const all = [
    ...sc.signs.map((q) => ({ do: 'sign', ...q })),
    ...(sc.light ? [{ do: 'light', ...sc.light }] : []),
    ...sc.enter.map((e) => ({ do: 'enter', ...e })),
  ];
  const t = s.t + dt;
  const due = (c) => {
    if (c.do !== 'enter') return c.when <= t;
    return c.gap ? c.when <= t && walkedPast(c, t, ctx) : aheadOfHim(c, t, ctx);
  };
  const cues = all.filter((c, i) => !s.done.includes(i) && due(c));
  const done = all.map((_, i) => i).filter((i) => s.done.includes(i) || due(all[i]));
  if (done.length === all.length) {
    return { s: { ...s, next: s.next + 1, t: -1, done: [], rest: STAGE.rest, played: [...s.played, sc.id] }, cues };
  }
  return { s: { ...s, t, done }, cues };
}
