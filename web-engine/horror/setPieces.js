









import { placeHerd } from './herd.js';
import { progressAt, routeLength, routePointAt } from './level.js';


export const SET_PIECES = Object.freeze({
  2: Object.freeze({ id: 'floor', coop: false }),
  3: Object.freeze({ id: 'herd', coop: false }),   
  10: Object.freeze({ id: 'lift', coop: false }),   
});

export const FLOOR = Object.freeze({
  long: 2,            
  ledge: 1.3,         
  warn: 11,           
  warnSeconds: 2,     
  deeper: 6, bolt: 2.5, 
  corner: 2.4,        
  hatch: [7, 16],     
  clear: 3,           
  hatchDoor: 1.5,     
  lift: 10,           
  scene: 3,           
  afterScene: 5,      
  first: 19,          
  back: 2,            
});


export const FALL = Object.freeze({ tip: 0.35, gone: 0.85, land: 1.15, up: 2.5, top: 1.15, climb: 2.5 });


const stretches = (plan) => {
  let done = 0;
  return plan.runs.map((q, i) => { const from = done; done += Math.hypot(q.x1 - q.x0, q.z1 - q.z0); return { i, from, to: done }; });
};








export function placePiece(plan, level, { scenes = [], hazards = [], beats = [], tells = [] } = {}) {
  const piece = SET_PIECES[level];
  if (!piece) return null;
  if (piece.id === 'herd') { const laid = placeHerd(plan, { scenes, hazards }); return laid && { ...piece, ...laid }; }
  if (piece.id !== 'floor') return piece;   
  const start = progressAt(plan, plan.start.x, plan.start.z); const end = routeLength(plan);
  
  const on = (x, z) => progressAt(plan, x, z);
  const mouths = [...plan.rooms.map((m) => [on(m.door.x, m.door.z), on(m.door.x, m.door.z)]),
    ...(plan.halls || []).map((h) => [on(h.open.x, h.z0), on(h.open.x, h.z1)].sort((a, b) => a - b))];
  const things = [...hazards, ...beats].map((p) => [p, p]);
  const free = (a, b, list) => Math.min(99, ...list.map(([p, q]) => Math.max(a - q, p - b, 0)));
  const runs = stretches(plan);
  const inRun = (a, b) => runs.find((r) => a >= r.from + FLOOR.corner && b <= r.to - FLOOR.corner);
  let best = null; let score = -Infinity;
  for (let at = start + FLOOR.lift; at + FLOOR.long <= end - FLOOR.lift; at += 0.25) {
    const to = at + FLOOR.long; const warnFrom = at - FLOOR.warn;
    if (!inRun(at, to)) continue;
    const own = free(at, to, [...things, ...mouths]);
    if (own < FLOOR.clear || warnFrom < FLOOR.first) continue;
    for (let hatch = to + FLOOR.hatch[0]; hatch <= Math.min(to + FLOOR.hatch[1], end - FLOOR.lift); hatch += 0.25) {
      if (!inRun(hatch, hatch)) continue;
      const room = Math.min(own, free(hatch, hatch, things));
      if (room < FLOOR.clear || free(hatch, hatch, mouths) < FLOOR.hatchDoor) continue;
      if (scenes.some((s) => s.at > warnFrom - FLOOR.afterScene && s.at < hatch + FLOOR.scene)) continue;
      
      const mine = Math.min(room, 6) - 4 * tells.filter((t) => t > warnFrom && t < hatch).length;
      if (mine > score) { score = mine; best = { at, to, warnFrom, hatch }; }
    }
  }
  if (!best) return null;
  const side = level % 2 ? 1 : -1;
  const wide = plan.width - FLOOR.ledge;
  const mid = routePointAt(plan, (best.at + best.to) / 2); const up = routePointAt(plan, best.hatch);
  const beside = (q, m) => ({ x: q.x - q.dir.z * side * m, z: q.z + q.dir.x * side * m });
  return {
    ...piece, ...best,
    hole: { ...beside(mid, FLOOR.ledge / 2), dir: mid.dir, side, ledge: FLOOR.ledge, wide, long: FLOOR.long },
    out: { ...beside(up, plan.width / 2 - 0.9), dir: up.dir, side },
  };
}


export function holeSolid({ x, z, dir, wide, long }, r = 0.4) {
  return { x, z, ax: dir.x, az: dir.z, fx: -dir.z, fz: dir.x, halfLen: long / 2, halfThick: wide / 2, r };
}


export const BELOW = Object.freeze({ x: 400, z: 400, height: 2.6, runs: Object.freeze([11, 8, 9]) });





export function drainPlan(width) {
  const [a, b, c] = BELOW.runs; const { x, z } = BELOW;
  const runs = [
    { axis: 'z', x0: x, z0: z, x1: x, z1: z + a, w: width },
    { axis: 'x', x0: x, z0: z + a, x1: x + b, z1: z + a, w: width },
    { axis: 'z', x0: x + b, z0: z + a, x1: x + b, z1: z + a + c, w: width },
  ];
  const last = runs[2];
  return {
    seed: 0, runs, rooms: [], halls: [], bays: [], width, height: BELOW.height, length: a + b + c,
    start: { x, z: z + 3 }, exit: { x: last.x1, z: last.z1 },
    land: { x, z: z + 3, yaw: 0 },            
    hen: { x: x + b, z: z + a + 1 },          
    up: { x: last.x1, z: last.z1 + width / 2 - 0.55, reach: 0.9 },
  };
}

export const createSet = (plan, done = false) => ({ plan, phase: done || !plan ? 'done' : 'idle', t: 0, said: [], fell: !!plan && done });


export const isBelow = (s) => (s.phase === 'moment' && s.t >= FALL.gone) || s.phase === 'inside' || (s.phase === 'out' && s.t < FALL.top);

export const holdsHim = (s) => s.phase === 'moment' || s.phase === 'out';





export function stepSet(s, dt, ctx) {
  if (s.phase === 'done') return { s, cues: [] };
  const n = { ...s, t: s.t + dt }; const cues = []; const p = n.plan;
  const go = (phase) => { n.phase = phase; n.t = 0; };
  const once = (cue, when) => { if (when && !n.said.includes(cue)) { n.said = [...n.said, cue]; cues.push(cue); } };
  if (n.phase === 'idle') {
    if (ctx.ready && ctx.here >= p.warnFrom && ctx.here < p.at) { go('warn'); once('creak', true); }
  } else if (n.phase === 'warn') {
    const left = p.at - ctx.here;
    if (!ctx.ready || ctx.here < p.warnFrom - FLOOR.back || ctx.here > p.to) { go('idle'); n.said = []; return { s: n, cues }; }
    once('deeper', left <= FLOOR.deeper); once('bolt', left <= FLOOR.bolt);
    
    if (left <= 0 && ctx.coop) go('done');
    else if (left <= 0 && n.t >= FLOOR.warnSeconds) { go('moment'); n.fell = true; cues.push('tear'); }
  } else if (n.phase === 'moment') {
    once('land', n.t >= FALL.land);
    if (n.t >= FALL.up) { go('inside'); cues.push('stand'); }
  } else if (n.phase === 'inside') {
    if (ctx.ladder && ctx.ready) { go('out'); cues.push('climb'); }
  } else if (n.phase === 'out') {
    once('hatch', n.t >= FALL.top);
    if (n.t >= FALL.climb) { go('done'); cues.push('over'); }
  }
  return { s: n, cues };
}


export const knownPieces = (list) => {
  const all = Object.values(SET_PIECES).map((q) => q.id);
  return Array.isArray(list) ? all.filter((id) => list.includes(id)) : [];
};
