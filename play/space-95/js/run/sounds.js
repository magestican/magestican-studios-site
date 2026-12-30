

import { RUN_SPEED, STEP } from '../sim/constants.js';
import { TAPE_TAIL } from './beatmap.js';


const SAYS = {
  sample: 'run_sample',
  bounce: 'run_tray',
  bell: 'run_bell',
  jump: 'run_jump',
  hurt: 'run_tack',
  lost: 'run_lost',
  caught: 'run_tray',
  found: 'run_found',
};

const EARTH_SAYS = {
  dive: 'run_dive',
  dig: 'run_dig',
  burst: 'run_burst',
  fill: 'run_fill',
  kick: 'run_kick',
  bowled: 'run_bowled',
};

const ROW = [1, 2, 3, 4, 3, 2];
const STAMPS = [1, 2, 3, 4].map((n) => `run_stamp_${n}`);
const GOLD = [1, 2, 3, 4].map((n) => `run_gold_${n}`);

export const ON_BEAT = new Set(['run_sample', 'run_kick', 'run_found', ...STAMPS, ...GOLD]);

export const FLOAT_AFTER = 0.05;
export const RAIN = 'run_rain';
export const TUNNEL = 'run_tunnel';

export const CHARGE = 0.9;

export const PICK = STAMPS[1];
export const FLOAT = 'run_float';

export const RUN_SOUNDS = [...STAMPS, ...GOLD, ...Object.values(SAYS), FLOAT, 'run_tape', RAIN, 'run_strike', 'run_five'];
export const DIVE_SOUNDS = [...Object.values(EARTH_SAYS), TUNNEL, 'run_foreman'];

export const soundsOf = (map) => (map.soft.length ? [...RUN_SOUNDS, ...DIVE_SOUNDS] : RUN_SOUNDS);


export const STAND_INS = {};






function songCues({ bridges, clock, lead, shift, things }) {
  const last = shift.song.bars - 1;
  return [
    ...bridges.map((b) => ({ t: (b.x0 - TAPE_TAIL) / RUN_SPEED - lead, name: 'run_tape' })),
    ...things.filter((th) => th.charge).map((th) => ({ t: th.t - CHARGE, name: 'run_foreman', by: th })),
    ...Array.from({ length: shift.strikes }, (_, i) => ({ t: clock.at(last, 2 * (i - shift.strikes)), name: 'run_strike' })),
    { t: clock.at(last, 0), name: 'run_five' },
  ].sort((a, b) => a.t - b.t);
}


function climb(notes, gap) {
  let n = 0;
  let last = -Infinity;
  return {
    next( t) {
      n = t - last <= gap ? n + 1 : 0;
      last = t;
      return notes[ROW[n % ROW.length] - 1];
    },
    again() {
      last = -Infinity;
    },
  };
}


export function createRunSounds(map) {
  const cues = songCues(map);
  let next = 0;
  const stamps = climb(STAMPS, map.clock.beat + STEP * 1.5);
  const gold = climb(GOLD, 2 * map.clock.beat + STEP * 1.5);
  let floated = 0; 
  
  const down = new Set();
  
  const out = [];
  return {
    
    seek(t) {
      next = cues.findIndex((c) => c.t > t);
      if (next < 0) next = cues.length;
      floated = 0;
      down.clear();
      stamps.again();
      gold.again();
    },
    
    step(sim) {
      out.length = 0;
      for (const e of sim.events) {
        if (e.type === 'bowled') down.add(e.thing);
        const row = e.type === 'bug' ? stamps : e.type === 'gold' ? gold : undefined;
        const name = row ? row.next(sim.t) : (SAYS[e.type] ?? EARTH_SAYS[e.type]);
        if (name && !e.out) out.push(name); 
      }
      const before = floated;
      floated = sim.floating ? floated + STEP : 0;
      if (before < FLOAT_AFTER && floated >= FLOAT_AFTER) out.push(FLOAT);
      for (; next < cues.length && cues[next].t <= sim.t; next++) if (!down.has(cues[next].by)) out.push(cues[next].name);
      return out;
    },
  };
}
