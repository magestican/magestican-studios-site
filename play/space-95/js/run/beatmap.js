







import { RUN_SPEED, STEP } from '../sim/constants.js';
import { createRunSim, touches } from './sim.js';


































































export function clockOf({ bpm, bars, phase, ones = Array.from({ length: bars + 1 }, (_, b) => phase + (b * 240) / bpm) }) {
  const beat = 60 / bpm;
  
  const from = (b) => Math.min(ones.length - 2, Math.max(0, Math.floor(b)));
  const barAt = ( t) => {
    let i = from((t - ones[0]) / (4 * beat));
    while (i > 0 && t < ones[i]) i--;
    while (i < ones.length - 2 && t >= ones[i + 1]) i++;
    return i + (t - ones[i]) / (ones[i + 1] - ones[i]);
  };
  return {
    phase: ones[0],
    beat,
    bar: beat * 4,
    at: ( b,  eighth) => {
      const k = b + eighth / 8;
      const i = from(k);
      return ones[i] + (k - i) * (ones[i + 1] - ones[i]);
    },
    barAt,
    
    beatAt: ( t) => 4 * barAt(t),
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






const KIND = { o: 'sample', b: 'bug', c: 'bounce', x: 'tack', p: 'bell', k: 'kick', B: 'block' };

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


function pressesOf(clock, press) {
  
  const presses = [];
  for (let i = 0; i < press.length; i++) {
    if (press[i] !== 'J' && press[i] !== 'D') continue;
    let j = i + 1;
    while (press[j] === '-') j++;
    const t0 = clock.at(0, i);
    presses.push({ t0, t1: j === i + 1 ? t0 + 0.05 : clock.at(0, j) - (press[j] === 'D' ? LIFT : 0) });
  }
  return presses;
}


function thingsOf(clock, lane, bar = 0) {
  
  const things = [];
  for (let i = 0; i < lane.length; i++) {
    const kind =  (KIND[ (lane[i])]);
    if (!kind) continue;
    const t = clock.at(bar, i);
    things.push({ kind, x: RUN_SPEED * t, t, bar: bar + (i >> 3), eighth: i & 7, y: null });
  }
  return things;
}






function findsOf(shift, clock, usual) {
  return shift.intel.flatMap(({ id, find }) => {
    if (!find) return [];
    const { bar, bars = 0, things = '' } = find;
    const own = thingsOf(clock, things, bar);
    const at = usual.flatMap((th, i) => (th.bar >= bar && th.bar < bar + bars ? [i] : []));
    const last = own.at(-1) ?? usual[at.at(-1) ?? -1];
    if (!last) throw new Error(`${shift.id}: there is nothing to find for ${id} in bar ${bar}`);
    return [{ id, t0: clock.at(bar, 0), t1: last.t, things: own, at }];
  });
}



export function compileRun(shift) {
  const clock = clockOf(shift.song);
  const bars = shift.places.flatMap((s) => s.phrases.map((p) => PHRASES[p]));
  const press = bars.map((b) => b[0]).join('');
  const lane = bars.map((b) => b[1]).join('');
  const ground = bars.map((b) => b[2]).join('');
  const things = thingsOf(clock, lane);
  for (const th of things) {
    const charge = th.kind === 'block' && shift.places.findLast((p) => p.bar <= th.bar)?.charge;
    if (charge) th.charge = charge;
  }
  
  const presses = pressesOf(clock, press);
  
  let golden = press;
  for (const { find } of shift.intel)
    if (find?.press) golden = golden.slice(0, find.bar * 8) + find.press + golden.slice(find.bar * 8 + find.press.length);
  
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
    gold: pressesOf(clock, golden),
    finds:  ([]),
    pits,
    bridges,
    
    soft: stretches(clock, ground, '='),
    
    fills,
    
    cuts: [...pits, ...bridges, ...fills].map((c) => {
      const back = shift.road.back?.(c.x0);
      return back ? { ...c, back } : c;
    }),
    safeBars: [0],
    length: clock.at(shift.song.bars, 0),
    
    end: clock.at(shift.song.bars, 0) - 0.15,
    
    lead: 2 * clock.beat,
    path:  ([]),
  };
  perfect(map);
  
  map.finds = findsOf(shift, clock, things);
  if (map.finds.length) hangGold(map);
  return map;
}


function perfect(map) {
  const { shift, clock, presses } = map;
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
}


function hangGold(map) {
  const { shift, clock, gold, finds } = map;
  const sim = createRunSim(map);
  while (sim.t < map.length - 0.1) {
    sim.step(heldAt(gold, sim.t));
    if (sim.lost) throw new Error(`${shift.id}: the gold run falls in bar ${Math.floor(clock.barAt(sim.t))}`);
  }
  for (const f of finds)
    for (const th of f.things)
      if (touches(th, pathAt(map, th.t)))
        throw new Error(`${shift.id}: ${f.id} lies on the usual line in bar ${th.bar}, eighth ${th.eighth}`);
}


export const TAPE_TAIL = 4.2;


export const pathAt = (map, t) => map.path[Math.min(map.path.length - 1, Math.max(0, Math.round(t / STEP) - 1))];


export const looksAt = (map, t) => map.finds.find((f) => t >= f.t0 - map.lead && t < f.t0) ?? null;


export const heldAt = (presses, t, late = 0) => presses.some((p) => t >= p.t0 + late && t < p.t1 + late);
