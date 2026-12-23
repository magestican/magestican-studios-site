












import { ENTRANCE, emergeAt } from './entrance.js';
import { STAGE, stagedFor } from './encounters.js';
import { IN_SHOT, PAST, eyesAt, onTheLine } from './inShot.js';
import { routeLength, routePointAt } from './level.js';
import { inTheWay } from './propFade.js';

export const VIEW = Object.freeze({
  before: 0.6,      
  step: 0.15,       
  beside: 0.15,     
  exit: 0.35,       
});

const known = new WeakMap();


export function viewLines(plan, level) {
  if (!known.has(plan)) known.set(plan, new Map());
  const mine = known.get(plan);
  if (mine.has(level)) return mine.get(level);
  const { gates, scenes } = stagedFor(plan, level);
  const out = { hers: [], his: [], exits: gates.filter((g) => g.scene !== undefined) };
  const end = routeLength(plan);
  for (const s of scenes) for (const e of s.enter) {
    if (e.gap) continue;                       
    const g = gates[e.gi]; const E = ENTRANCE[e.kind];
    const last = E.burst + E.emerge + STAGE.looked;
    for (const v of STAGE.walk) for (let t = -VIEW.before; t <= last + VIEW.step; t += VIEW.step) {
      const p = Math.min(end, s.at + v * (e.when + E.telegraph + t));
      const him = routePointAt(plan, p);
      const k = Math.max(0, Math.min(1, (t - E.burst) / E.emerge));
      const to = t < E.burst
        ? { x: g.x + g.nx * 0.1, z: g.z + g.nz * 0.1, y: IN_SHOT.mouth[e.kind] }
        : { ...emergeAt(g, Math.max(0.5, k)), y: PAST[e.species].y };
      for (const eye of eyesAt(plan, p)) { out.hers.push({ eye, to }); out.his.push({ eye, him }); }
    }
  }
  mine.set(level, out);
  return out;
}



export function inTheView(view, solids, h, allowance = 0) {
  const prop = { circles: solids, h };
  return solids.some((c) => {
    const r = c.r - allowance;
    return view.exits.some((g) => {
      const t = Math.max(0, Math.min(1, (c.x - g.x) * g.nx + (c.z - g.z) * g.nz));
      return Math.hypot(g.x + g.nx * t - c.x, g.z + g.nz * t - c.z) < r + VIEW.exit;
    }) || view.hers.some((l) => onTheLine(l.eye, l.to, c, r + VIEW.beside, h));
  }) || view.his.some((l) => inTheWay(l.eye, l.him, prop));
}
