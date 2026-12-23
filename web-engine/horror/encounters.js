
































import { actFor, isBossDeck, openingFor } from './acts.js';
import { ENTRANCE } from './entrance.js';
import { GATES, porkerFloorAt } from './gates.js';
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
  3: ['crawl', 'pincer', 'passed'],
  5: ['ceiling', 'pincer', 'wall', 'swarm'],
  6: ['passed', 'swarm', 'ceiling', 'pincer'],
  7: ['pincer', 'wall', 'ceiling', 'swarm'],
  9: ['swarm', 'ceiling', 'wall', 'pincer', 'swarm'],
  10: ['pincer', 'swarm', 'ceiling', 'swarm', 'wall'],
  11: ['ceiling', 'swarm', 'pincer', 'wall', 'swarm'],
});

export const STAGE = Object.freeze({
  first: 19,          
  between: 12,        
  sightAfter: 6,      
  fromPanel: 3,       
  give: [0, 1, 2, -1, 3, -2], 
  fromCorner: 1.6,
  fromDoor: 2,
  fromEnd: 4,         
  rest: 4,            
  nearest: 4,         
  gapWait: 5,         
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

  const hole = (p, e, side, taken) => {
    if (p < 1 || p > end - STAGE.fromEnd || (e.species === 'porker' && p < floor)) return null;
    if (cs.some((c) => Math.abs(c.progress - p) < STAGE.fromCorner)) return null;
    let g;
    if (e.kind === 'drop') {
      const q = routePointAt(plan, p);
      g = { x: q.x, z: q.z, nx: -q.dir.x, nz: -q.dir.z, run: q.run };   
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
    if ([...fixed, ...taken].some((o) => apart(o, g) < STAGE.fromPanel)) return null;
    return { ...g, kind: e.kind, p };
  };

  const lay = (id, at, taken) => {
    const holes = [];
    for (const side of [level % 2 ? 1 : -1, level % 2 ? -1 : 1]) {
      holes.length = 0;
      for (const e of SCENES[id].enter) {
        
        const species = e.kind === 'drop' && act >= 3 ? 'porker' : e.species;
        let g = null;
        for (const give of STAGE.give.filter((m) => !e.gap || e.at + m >= 1)) {
          if (g) break;
          g = hole(at + e.at + give, { ...e, species }, side * (e.side || 1), [...taken, ...holes]);
        }
        if (!g) break;
        holes.push({ ...g, species, when: e.when, gap: e.gap });
      }
      if (holes.length === SCENES[id].enter.length) break;
    }
    if (holes.length < SCENES[id].enter.length) return null;
    const front = SCENES[id].enter.findIndex((e) => !e.gap);
    if (front >= 0 && routePointAt(plan, at + STAGE.sightAfter).run !== holes[front].run) return null;
    return holes;
  };

  
  
  const from = startP + STAGE.first; const to = end - STAGE.fromEnd;
  const solve = (i, after, taken) => {
    if (i === ids.length) return [];
    const want = Math.max(after, from + ((to - from) * (i + 0.3)) / ids.length);
    for (let s = 0; s <= end; s += 0.5) {
      for (const at of s ? [want - s, want + s] : [want]) {
        if (at < after || at > to) continue;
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
    enter: s.holes.map((g) => ({ gi: n++, species: g.species, when: g.when, ...(g.gap ? { gap: g.gap, p: g.p } : {}) })),
    signs: SCENES[s.id].signs.map((q) => {
      const p = routePointAt(plan, Math.min(end, Math.max(0, s.at + q.at)));
      return { when: q.when, sound: q.sound, x: p.x, z: p.z };
    }),
    light: SCENES[s.id].light,
  }));
  return { gates: all, scenes, missing: [] };
}





export const claims = ({ gates, scenes }) => ({
  stretches: scenes.map((s) => [s.at, s.to]),
  holes: gates.filter((g) => g.scene !== undefined),
});





export function createStage(scenes) {
  return { scenes, next: 0, t: -1, done: [], rest: 0, played: [], missed: [] };
}


export const gateHeld = (s, gate) => gate.scene >= s.next;


function walkedPast(c, t, ctx) {
  const clear = ctx.dists(c.gi) >= c.gap;
  return (clear && ctx.here > c.p) || (clear && t >= c.when + STAGE.gapWait) || t >= c.when + 2 * STAGE.gapWait;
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
  const due = (c) => c.when <= t && (!c.gap || walkedPast(c, t, ctx));
  const cues = all.filter((c, i) => !s.done.includes(i) && due(c));
  const done = all.map((_, i) => i).filter((i) => s.done.includes(i) || due(all[i]));
  if (done.length === all.length) {
    return { s: { ...s, next: s.next + 1, t: -1, done: [], rest: STAGE.rest, played: [...s.played, sc.id] }, cues };
  }
  return { s: { ...s, t, done }, cues };
}
