











import { insideLevel, corners, progressAt, routeLength, wallPointAt } from './level.js';
import { GATES } from './gates.js';
import { inShot } from './inShot.js';

export const SHOWN = Object.freeze({
  far: 7,          
  enough: 5,       
  fromHole: 3,     
});



export function shownBefore(plan, at, g, far = SHOWN.far) {
  let n = 0;
  for (let k = 1; k <= far; k += 1) if (inShot(plan, Math.round(at - k), g)) n += 1;
  return n;
}

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);






export function showPanels(plan, gates, { floor = 0 } = {}) {
  const out = [...gates];
  const cs = corners(plan); const end = routeLength(plan);
  const rest = plan.rooms.find((m) => m.kind === 'safe');
  const legal = (g) => !insideLevel(plan, g.x - g.nx * 0.2, g.z - g.nz * 0.2, 0.05)
    && insideLevel(plan, g.x + g.nx * 0.8, g.z + g.nz * 0.8, 0.3);
  gates.forEach((was, i) => {
    if (!was.post) return;
    const from = progressAt(plan, was.x, was.z);
    const free = (g) => apart(g, plan.start) >= GATES.minFromStart
      && (!rest || apart(g, rest.door) >= GATES.minFromRestDoor)
      && plan.rooms.every((m) => apart(g, m.door) >= GATES.postFromEdge)
      
      && out.every((o, k) => k === i || (o.scene !== undefined ? apart(g, o) >= SHOWN.fromHole
        : !(o.post || o.scripted) || apart(g, o) >= GATES.minSpacing));
    let best = was; let most = shownBefore(plan, from, was);
    for (let s = 1; s <= GATES.postReach && most < SHOWN.enough; s += 1) {
      for (const at of [from + s, from - s]) {
        if (at > end - GATES.postFromEdge || (was.post.startsWith('porker') && at < floor)) continue;
        if (cs.some((c) => Math.abs(c.progress - at) < GATES.postFromEdge)) continue;
        for (const side of [1, -1]) {
          const p = wallPointAt(plan, at, side);
          const g = { ...was, x: p.x, z: p.z, nx: p.nx, nz: p.nz, run: p.run };
          if (!legal(g) || !free(g)) continue;
          const shown = shownBefore(plan, at, g);
          if (shown > most) { most = shown; best = g; }
        }
      }
    }
    out[i] = best;
  });
  return out;
}
