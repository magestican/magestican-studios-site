


























import { insideLevel, corners, routeLength, wallPointAt } from './level.js';
import { ENTRANCE } from './entrance.js';
import { ACT_LEN, openingFor, openingRosterAt } from './acts.js';

export const GATES = Object.freeze({
  ductsPerLongRun: [2, 3],   
  
  
  
  
  
  
  
  
  
  
  
  
  breachesPerDeck: [5, 7],
  
  
  
  
  
  
  
  minFromStart: 14,
  
  
  
  
  minFromRestDoor: 9,
  minSpacing: 6,             
  postReach: 12,             
  postFromEdge: 2,           
  wallInset: 0.06,           
});













export const OPENING_FIRE = Object.freeze({ min: 8, max: 11, late: 3, behindMax: 30, spacing: 5, short: 1.5, atOnce: 3 });






export function openingReach(pace = 0) {
  const { telegraph, burst, emerge } = ENTRANCE.breach;
  return Math.max(OPENING_FIRE.max, pace * (telegraph + burst + emerge * 0.6) + OPENING_FIRE.short);
}



export function openingBandClearsSpawn() {
  return GATES.minFromStart > OPENING_FIRE.max;
}















export function openingDue(pending, { here, cooldown = 0, pace = 0, sees = null }) {
  const F = OPENING_FIRE; const far = openingReach(pace); const lead = ENTRANCE.breach.telegraph;
  let front = -1; let back = -1; let held = false;
  pending.forEach((p, i) => {
    const ahead = p.at - here;
    if (ahead >= 0) {
      if (ahead > far) return;
      held = true;
      if (ahead < F.late || here < (p.notBefore || 0)) return;
      
      if (ahead >= F.min && (sees ? !sees(i, lead) || (cooldown > 0 && sees(i, lead + cooldown)) : cooldown > 0)) return;
      if (front < 0 || p.at < pending[front].at) front = i;
    } else if (ahead <= -F.min && ahead >= -F.behindMax && cooldown <= 0 && (back < 0 || p.at > pending[back].at)) back = i;
  });
  return front >= 0 ? front : held ? -1 : back;
}


function h(seed, a, b) {
  const s = Math.sin(seed * 374761.393 + a * 668265.263 + b * 951274.213) * 43758.5453;
  return s - Math.floor(s);
}


export const postKey = (species, run) => `${species}:${run}`;



export function porkerFloorAt(deck, notBeforeRun) {
  const c = notBeforeRun > 0 ? corners(deck)[notBeforeRun - 1] : null;
  return c ? c.progress : 0;
}








export function gatesFor(deck, seed, { act = 1 } = {}) {
  const out = [];
  const longRuns = deck.runs.filter((r) => (r.axis === 'z'
    ? r.z1 - r.z0 : Math.abs(r.x1 - r.x0)) > 10);

  const tooClose = (x, z) => out.some((g) => Math.hypot(g.x - x, g.z - z) < GATES.minSpacing)
    || Math.hypot(x - deck.start.x, z - deck.start.z) < GATES.minFromStart
    || deck.rooms.some((m) => m.kind === 'safe' && Math.hypot(x - m.door.x, z - m.door.z) < GATES.minFromRestDoor);

  
  const wallPoint = (run, t, side) => {
    if (run.axis === 'z') {
      const z = run.z0 + (run.z1 - run.z0) * t;
      const x = run.x0 + side * 1.6;
      return { x, z, nx: -side, nz: 0 };
    }
    const x = run.x0 + (run.x1 - run.x0) * t;
    const z = run.z0 + side * 1.6;
    return { x, z, nx: 0, nz: -side };
  };

  
  const legal = (p) => !insideLevel(deck, p.x - p.nx * 0.2, p.z - p.nz * 0.2, 0.05)
    && insideLevel(deck, p.x + p.nx * 0.8, p.z + p.nz * 0.8, 0.3);

  
  
  
  
  
  

  
  if (act >= 3 && deck.runs.length > 2) {
    const ri = 1 + Math.floor(h(seed, 5, 5) * (deck.runs.length - 2));
    const run = deck.runs[ri];
    const p = run.axis === 'z'
      ? { x: run.x0, z: run.z0 + 1.5, nx: 0, nz: 1 }
      : { x: run.x0 + 1.5, z: run.z0, nx: 1, nz: 0 };
    if (!tooClose(p.x, p.z) && insideLevel(deck, p.x, p.z, 0.3)) {
      out.push({ ...p, kind: 'drop', run: ri });
    }
  }

  
  
  
  
  
  {
    const [lo, hi] = GATES.breachesPerDeck;
    const want = lo + Math.floor(h(seed, 99, 2) * (hi - lo + 1));
    let placed = 0;
    
    
    
    
    
    const level = (act - 1) * ACT_LEN + 1;
    const roster = openingRosterAt(deck, level);
    const floor = porkerFloorAt(deck, openingFor(level).porkerNotBeforeRun);
    const cs = corners(deck);
    const end = routeLength(deck);
    const wallFor = (q, species) => {
      const first = h(seed, 140 + q.run, 9) < 0.5 ? -1 : 1;
      for (let s = 0; s <= GATES.postReach; s += 1) {
        for (const at of s ? [q.progress + s, q.progress - s] : [q.progress]) {
          if ((species === 'porker' && at < floor) || at > end - GATES.postFromEdge) continue;
          if (cs.some((c) => Math.abs(c.progress - at) < GATES.postFromEdge)) continue;
          for (const side of [first, -first]) {
            const p = wallPointAt(deck, at, side);
            if (tooClose(p.x, p.z) || !legal(p)) continue;
            if (deck.rooms.some((m) => Math.hypot(p.x - m.door.x, p.z - m.door.z) < GATES.postFromEdge)) continue;
            return { x: p.x, z: p.z, nx: p.nx, nz: p.nz, kind: 'breach', run: p.run, post: postKey(species, q.run) };
          }
        }
      }
      return null;
    };
    for (const [species, list] of [['cow', roster.cows], ['porker', roster.porkers]]) {
      for (const q of list) {
        const g = wallFor(q, species);
        if (g) { out.push(g); placed += 1; }
      }
    }
    
    
    
    
    for (let attempt = 0; attempt < 60 && placed < want; attempt += 1) {
      const ri = Math.floor(h(seed, 7, attempt) * longRuns.length);
      const run = longRuns[ri];
      if (!run) continue;
      const t = 0.2 + h(seed, 60 + attempt, 3) * 0.6;
      const side = h(seed, 80 + attempt, 5) < 0.5 ? -1 : 1;
      const p = wallPoint(run, t, side);
      if (tooClose(p.x, p.z) || !legal(p)) continue;
      out.push({ ...p, kind: 'breach', run: deck.runs.indexOf(run) });
      placed += 1;
    }

  longRuns.forEach((run, ri) => {
    const [lo, hi] = GATES.ductsPerLongRun;
    
    const want = act >= 3 ? hi : lo + Math.floor(h(seed, ri, 1) * (hi - lo + 1));
    let placed = 0;
    for (let attempt = 0; attempt < 40 && placed < want; attempt += 1) {
      const t = 0.12 + h(seed, ri, 10 + attempt) * 0.76;
      const side = h(seed, ri, 40 + attempt) < 0.5 ? -1 : 1;
      const p = wallPoint(run, t, side);
      if (tooClose(p.x, p.z) || !legal(p)) continue;
      out.push({ ...p, kind: 'duct', run: ri });
      placed += 1;
    }
  });

  }

  return out;
}
