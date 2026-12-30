





































import { ENTRANCE } from './entrance.js';
import {
  seededRng, insideLevel, progressAt, routePointAt, wallPointAt, corners,
} from './level.js';

export const ACT_LEN = 4;   

export const ACTS = Object.freeze([
  {
    name: 'ACT I - THE STOCK DECKS',
    
    
    
    behind: [18, 30],
    porkerFromCorner: 3,
    cows: 1,
    ahead: 0,
    
    
    
    
    
    opening: {
      side: -1,   
      
      
      
      
      
      
      
      
      
      
      telegraph: { at: 8, kind: 'ductRattle', ahead: 20 },
      first: { species: 'chicken', via: 'duct', ahead: 20, by: 12, meets: true },
      teaches: 'struggle:chicken',
      
      
      
      
      
      lightEvent: { at: 'firstCornerAfterFirstEncounter', kind: 'flicker', seconds: 1.5 },
      
      
      
      porkerNotBeforeRun: 3,
    },
    
    
    
    turns: [
      { telegraph: { kind: 'ceilingGrit' }, first: { via: 'drop' } },   
      { telegraph: { at: 4.5, ahead: 8 }, first: { ahead: 8, meets: false } },                       
    ],
  },
  {
    name: 'ACT II - PROCESSING',
    
    
    
    behind: [14, 24, 34],
    porkerFromCorner: 2,
    cows: 2,
    ahead: 0,
    opening: {
      
      
      
      
      
      telegraph: { at: 6, kind: 'wallThud', ahead: 12 },
      first: { species: 'porker', via: 'breach', ahead: 12, by: 11 },
      teaches: 'move:keepMoving',
      lightEvent: { at: 'control', kind: 'drop', seconds: 3 },
      porkerNotBeforeRun: 1,
    },
    turns: [
      { telegraph: { ahead: 20 }, first: { ahead: 20, meets: true } },                                   
      { telegraph: { at: 4.5, ahead: 9 }, first: { ahead: 9 } },                                     
    ],
  },
  {
    name: 'ACT III - THE DARK DECKS',
    
    
    
    behind: [12, 20, 30],
    porkerFromCorner: 1,
    cows: 2,
    ahead: 1,
    opening: {
      
      
      
      
      
      telegraph: { at: 4, kind: 'brownout', ahead: 10 },
      first: { species: 'chicken', via: 'duct', ahead: 10, by: 9 },
      teaches: 'route:ahead',
      lightEvent: { at: 'control', kind: 'emergency', seconds: 6 },
      porkerNotBeforeRun: 1,
    },
    turns: [
      { telegraph: { ahead: 20 }, first: { via: 'drop', ahead: 20, meets: true } },                      
      { telegraph: { ahead: 7 }, first: { ahead: 7 } },
    ],
  },
]);















export const FINAL_DECK = ACTS.length * ACT_LEN;


export function isFinalDeck(level) {
  return level === FINAL_DECK;
}



export function actFor(level) {
  return Math.min(ACTS.length, Math.max(1, Math.ceil(level / ACT_LEN)));
}


export function isBossDeck(level) {
  return level > 0 && level % ACT_LEN === 0;
}



export function rosterFor(level) {
  if (isBossDeck(level)) return null;
  return ACTS[actFor(level) - 1];
}





export const OPENING = Object.freeze({
  
  
  
  
  maxSeconds: 30,
  within: 12,
  
  
  packWait: 10,
  
  
  
  nudge: [0, 1, -1, 2, -2, 3, -3],
  minFromDoor: 2.0,
  minFromCorner: 2.0,
  minFromBay: 2.0,
  
  
  
  
  meets: Object.freeze({ burst: 4.9, clear: 3, slow: 0.6, late: 8 }),
  
  
  bare: 2.2, tall: 1.2, view: 9,
  dropSide: 0.8,      
});


const OPENINGS = ACTS.map(({ opening: o, turns }) => [{}, ...turns].map((t) => (
  { ...o, ...t, telegraph: { ...o.telegraph, ...t.telegraph }, first: { ...o.first, ...t.first } })));


export function openingFor(level) {
  if (isBossDeck(level)) return null;
  return OPENINGS[actFor(level) - 1][(level - 1) % ACT_LEN];
}







export function firstPorkerRunIndex(act) {
  const p = Math.max(1, act.porkerFromCorner);
  return p % 2 === 1 ? p : p + 1;
}




export function openingTimeline(level) {
  const o = openingFor(level);
  if (!o) return null;
  const e = ENTRANCE[o.first.via];
  return {
    telegraphAt: o.telegraph.at,
    firstAwakeAt: o.telegraph.at + e.telegraph + e.burst + e.emerge,
    by: o.first.by,
    species: o.first.species,
    via: o.first.via,
    lightEvent: o.lightEvent,
  };
}





export function openingBegins(o, { t, p, here, pace }) {
  const M = OPENING.meets; const clock = Math.max(0, o.telegraph.at - t);
  if (!o.first.meets || pace < M.slow) return clock;
  const e = ENTRANCE[o.first.via]; const soon = Math.max(0, M.burst - e.telegraph - t);
  
  return Math.min(Math.max(0, o.telegraph.at + M.late - t), Math.max(soon, (p - here - M.clear) / pace - e.telegraph - e.burst - e.emerge));
}






export function openingMet(op) {
  if (!op || !op.timeline) return true;
  if (op.bird && op.bird.latched) return false;
  if (op.awakeAt !== null && (!op.bird || !op.bird.alive)) return true;
  return op.t >= op.timeline.firstAwakeAt + OPENING.packWait;
}

const distToRect = (rc, x, z) => {
  const dx = Math.max(rc.x0 - x, 0, x - rc.x1);
  const dz = Math.max(rc.z0 - z, 0, z - rc.z1);
  return Math.hypot(dx, dz);
};

















export function openingGate(plan, level, seed = plan.seed) {
  const o = openingFor(level);
  if (!o) return null;
  const startP = progressAt(plan, plan.start.x, plan.start.z);
  const r = seededRng(seed * 48271 + level * 977 + 3);
  const firstSide = o.side || (r() < 0.5 ? -1 : 1);
  const cs = corners(plan);
  const bays = plan.bays || [];
  for (const side of [firstSide, -firstSide]) {
    for (const nudge of OPENING.nudge) {
      const p = startP + o.first.ahead + nudge;
      if (o.first.via === 'drop') {   
        const q = routePointAt(plan, p); const w = { x: q.x - q.dir.z * OPENING.dropSide, z: q.z + q.dir.x * OPENING.dropSide, nx: -q.dir.x, nz: -q.dir.z };
        if (!insideLevel(plan, w.x + w.nx, w.z + w.nz, 0.4) || cs.some((c) => Math.abs(c.progress - p) < OPENING.minFromCorner)) continue;
        return { ...w, run: q.run, side, kind: 'drop', species: o.first.species, scripted: true, progress: p, ahead: p - startP };
      }
      const w = wallPointAt(plan, p, side);
      if (insideLevel(plan, w.x - w.nx * 0.2, w.z - w.nz * 0.2, 0.05)) continue;    
      if (!insideLevel(plan, w.x + w.nx * 0.8, w.z + w.nz * 0.8, 0.3)) continue;    
      if (plan.rooms.some((m) => Math.hypot(m.door.x - w.x, m.door.z - w.z) < OPENING.minFromDoor)) continue;
      if (cs.some((c) => Math.abs(c.progress - p) < OPENING.minFromCorner)) continue;
      if (bays.some((b) => distToRect(b, w.x, w.z) < OPENING.minFromBay)) continue;
      return {
        x: w.x, z: w.z, nx: w.nx, nz: w.nz, run: w.run, side,
        kind: o.first.via, species: o.first.species, scripted: true,
        progress: p, ahead: p - startP,
      };
    }
  }
  return null;
}


export function clearOfOpening(plan, level, dressing) {
  const g = openingFor(level)?.first.meets ? openingGate(plan, level, level) : null;
  if (!g || g.kind === 'drop') return dressing;
  const hides = (p) => {
    const dx = p.x - g.x; const dz = p.z - g.z; const out = dx * g.nx + dz * g.nz; const along = dx * g.nz - dz * g.nx;
    if (Math.hypot(dx, dz) < OPENING.bare) return true;
    const near = g.progress - progressAt(plan, p.x, p.z);
    return p.h > OPENING.tall && out < plan.width / 2 && near > 0 && Math.abs(along) < OPENING.view;
  };
  return { ...dressing, props: dressing.props.filter((p) => p.place === 'ceiling' || p.name === 'locker' || !hides(p)) };
}









export function openingRosterAt(plan, level) {
  const act = rosterFor(level);
  if (!act) return null;
  const first = firstPorkerRunIndex(act);
  const at = (x, z) => progressAt(plan, x, z);
  const porkers = [];
  plan.runs.forEach((run, i) => {
    if (run.axis !== 'x' || i < first) return;
    const x = (run.x0 + run.x1) / 2; const z = run.z1;
    porkers.push({ x, z, run: i, progress: at(x, z) });
  });
  const zRuns = plan.runs.map((q, i) => ({ q, i })).filter(({ q }) => q.axis === 'z');
  const last = zRuns[zRuns.length - 1];
  const cows = [{ x: last.q.x0, z: last.q.z0 + (last.q.z1 - last.q.z0) * 0.45, run: last.i }];
  if (act.cows >= 2 && zRuns.length > 2) {
    const mid = zRuns[Math.floor(zRuns.length / 2) - 1];
    cows.push({ x: mid.q.x0, z: mid.q.z0 + (mid.q.z1 - mid.q.z0) * 0.5, run: mid.i });
  }
  for (const c of cows) c.progress = at(c.x, c.z);
  return { porkers, cows };
}







export function teachingOrderFor(plan, level) {
  const o = openingFor(level);
  const roster = openingRosterAt(plan, level);
  if (!o || !roster) return null;
  const gate = openingGate(plan, level);
  const startP = progressAt(plan, plan.start.x, plan.start.z);
  const firstP = gate ? gate.progress : startP + o.first.ahead;
  const porkerP = roster.porkers.length ? Math.min(...roster.porkers.map((p) => p.progress)) : Infinity;
  const cowP = Math.min(...roster.cows.map((c) => c.progress));
  return {
    first: o.first.species,
    chicken: o.first.species === 'chicken' ? firstP : Infinity,
    porker: Math.min(porkerP, o.first.species === 'porker' ? firstP : Infinity),
    cow: cowP,
  };
}
