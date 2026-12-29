

import { DT, MACHINES, RUNGS } from './data.js';
import { createBout, step, IDLE } from './rules.js';
import { createPilot, dialsOf, think } from './pilot.js';

export const LOOK = 3.2, TO_WIN = 2;

export function createDuel({ rung = 1, seed = 1, mine = 'lancer', place } = {}) {
  const m = { rung, seed, mine, place, wins: [0, 0], bout: 0, phase: 'title', wait: 0, last: null, state: null, pilot: null };
  fresh(m); return m;
}

function fresh(m) {
  const r = RUNGS[m.rung - 1], seed = m.seed * 31 + m.bout;
  const o = { seed, machines: [m.mine, r.machine], dials: [{}, dialsOf(r)] }; if (m.place !== undefined) o.place = m.place;
  m.state = createBout(o); m.pilot = createPilot(r, seed);
  if (m.bout > 0) m.pilot.next = Math.min(m.pilot.next, 2.5); 
}

export function choose(m, mine) { 
  if (m.phase !== 'title' || !MACHINES[mine]) return m;
  m.mine = mine; fresh(m); return m;
}

export function press(m) { 
  if (m.phase === 'title') m.phase = 'bout';
  else if (m.phase === 'done') { m.wins = [0, 0]; m.bout = 0; m.seed++; fresh(m); m.phase = 'bout'; }
}

export function stepDuel(m, input = IDLE) {
  const s = m.state; if (m.phase === 'title' || m.phase === 'done') { s.events = []; if (m.phase === 'done') step(s, [], DT); return m; }
  step(s, [input, think(m.pilot, s, 1)], DT);
  if (m.phase === 'bout' && s.over) { m.phase = 'fallen'; m.wait = LOOK; m.last = s.over; if (s.over.winner >= 0) m.wins[s.over.winner]++; }
  else if (m.phase === 'fallen' && s.units.every(u => !u.down || u.crashed) && (m.wait -= DT) <= 0) { 
    if (Math.max(...m.wins) >= TO_WIN) m.phase = 'done'; else { m.bout++; fresh(m); m.phase = 'bout'; }
  }
  return m;
}
