







import { RUN_SPEED, STEP } from '../sim/constants.js';
import { createRunSim } from './sim.js';


























































function clockOf({ bpm, phase }) {
  const beat = 60 / bpm;
  const bar = beat * 4;
  return {
    phase,
    beat,
    bar,
    at: ( b,  eighth) => phase + b * bar + (eighth * beat) / 2,
    barAt: ( t) => (t - phase) / bar,
  };
}

const ROAD = '########';
const SOFT = '========';

const PHRASES = {
  
  rest: ['........', 'o.o.o.o.', ROAD],
  march: ['........', 'b.o.b.o.', ROAD],
  drum: ['........', 'b.b.b.b.', ROAD],
  hop: ['J.......', '.xb.o.b.', ROAD],
  hops: ['J...J...', '.xb..xb.', ROAD],
  gap: ['J--.....', 'oooob.o.', '#__#####'],
  gaps: ['J--.J--.', 'ooobooob', '#__##__#'],
  glide: ['J------.', 'oooooooo', '#_____##'],
  chain: ['J--.....', '.oc.c.c.', '#_______'],
  chainOn: ['........', 'c.c.c.c.', '________'],
  launch: ['........', 'pob.b.bo', ROAD],
  bridge: ['........', 'o.b.o.b.', '~~~~~~~~'],
  bridgeHop: ['J...J...', '.xb..xb.', '~~~~~~~~'],
  bridgeGap: ['J--.....', 'oooob.b.', '~__~~~~~'],
  
  dip: ['J-D-....', '..o.b.o.', SOFT],
  under: ['J-D-....', '..o.B.o.', SOFT],
  tunnel: ['J-D-----', '..o.oBoo', SOFT],
  tunnelOut: ['----....', 'oBo.b.o.', SOFT],
  dolphin: ['J-D-..D-', '..o.b.o.', SOFT],
  dolphinOn: ['..D-..D-', 'b.o.b.o.', SOFT],
  dolphinOut: ['..D-....', 'b.o.b.o.', SOFT],
  leapOut: ['J-D-....', '..o.b.o.', '=====__#'],
  filled: ['........', 'b.o.b.o.', '##:::###'],
  kick: ['........', 'k.o.x.o.', ROAD],
  roll: ['........', 'x.o.x.b.', ROAD],
  bowl: ['........', 'x.o.o.B.', ROAD],
  finish: ['........', 'b.......', ROAD],
};






const KIND = { o: 'minute', b: 'bug', c: 'bounce', x: 'tack', p: 'bell', k: 'kick', B: 'block' };

const LIFT = 0.1;


function stretches(clock, lane, letter) {
  const out = [];
  const at = ( i) => RUN_SPEED * clock.at(0, i);
  for (let i = 0; i < lane.length; i++) {
    if (lane[i] !== letter || lane[i - 1] === letter) continue;
    let j = i;
    while (lane[j] === letter) j++;
    out.push({ x0: at(i), x1: at(j) });
  }
  return out;
}


export function compileRun(shift) {
  const clock = clockOf(shift.song);
  const bars = shift.places.flatMap((s) => s.phrases.map((p) => PHRASES[p]));
  const press = bars.map((b) => b[0]).join('');
  const lane = bars.map((b) => b[1]).join('');
  const ground = bars.map((b) => b[2]).join('');
  
  const things = [];
  for (let i = 0; i < lane.length; i++) {
    const kind = KIND[ (lane[i])];
    const t = clock.at(0, i);
    if (!kind) continue;
    const th =  ({ kind, x: RUN_SPEED * t, t, bar: i >> 3, eighth: i & 7, y: null });
    const charge = kind === 'block' && shift.places.findLast((p) => p.bar <= i >> 3)?.charge;
    if (charge) th.charge = charge;
    things.push(th);
  }
  
  const presses = [];
  for (let i = 0; i < press.length; i++) {
    if (press[i] !== 'J' && press[i] !== 'D') continue;
    let j = i + 1;
    while (press[j] === '-') j++;
    const t0 = clock.at(0, i);
    presses.push({ t0, t1: j === i + 1 ? t0 + 0.05 : clock.at(0, j) - (press[j] === 'D' ? LIFT : 0) });
  }
  
  const pits = stretches(clock, ground, '_');
  const bridges = stretches(
    clock,
    ground.replace(/~_+~/g, (m) => '~'.repeat(m.length)),
    '~',
  );
  const dives = [...press].flatMap((c, i) => (c === 'D' ? [clock.at(0, i)] : []));
  const fills = stretches(clock, ground, ':').map((f) => ({ ...f, by: Math.max(0, ...dives.filter((t) => RUN_SPEED * t < f.x0)) }));
  const map = {
    shift,
    clock,
    
    hill: (x) => shift.road.hills(x - RUN_SPEED * clock.phase),
    
    across: shift.road.across,
    things,
    presses,
    pits,
    bridges,
    
    soft: stretches(clock, ground, '='),
    
    fills,
    
    cuts: [...pits, ...bridges, ...fills].map((c) => (shift.road.back ? { ...c, back: shift.road.back } : c)),
    safeBars: [0],
    length: clock.at(shift.song.bars, 0),
    
    end: clock.at(shift.song.bars, 0) - 0.15,
    
    lead: 2 * clock.beat,
    path:  ([]),
  };
  const sim = createRunSim(map);
  let bar = 0;
  while (sim.t < map.length - 0.1) {
    sim.step(heldAt(presses, sim.t));
    map.path.push(sim.y);
    if (sim.lost) throw new Error(`${shift.id}: the written run falls in bar ${bar}`);
    if (sim.t >= clock.at(bar + 1, 0)) {
      bar++;
      if (sim.grounded) map.safeBars.push(bar);
    }
  }
  return map;
}


export const TAPE_TAIL = 4.2;


export const pathAt = (map, t) => map.path[Math.min(map.path.length - 1, Math.max(0, Math.round(t / STEP) - 1))];


export const heldAt = (presses, t, late = 0) => presses.some((p) => t >= p.t0 + late && t < p.t1 + late);
