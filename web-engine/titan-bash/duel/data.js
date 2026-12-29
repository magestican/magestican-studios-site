


export const DT = 1 / 60;

export const T = {
  radius: 6, height: 18, 
  walk: 11, boost: 44, rush: 72,
  toWalk: 0.35, toBoost: 0.22, 
  lighter: 0.12, 

  
  fly: { rise: 26, climb: 13, cruise: 14, ceiling: 34, settle: 0.3, hang: 0.7, sink: 5, fall: 22, drift: 22, hard: 10, land: 0.28, turn: 40, chase: 34 },
  surge: { time: 6, dealt: 13000, taken: 8500, speed: 1.3, turn: 1.5, dmg: 1.25 },

  gauge: { boost: 0.36, rush: 0.25, refill: 0.42, wait: 0.35, backBroken: 1.5 },
  vent: { time: 1.2, from: 0.6, to: 0.85, gives: 0.5 },

  turn: { stand: 110, walk: 80, boost: 45, attack: 20 },

  ap: 10000,
  part: { gun: 1500, blade: 1500, back: 1300 },
  side: { chest: 40, back: 140 },

  near: 26, 
  hold: 0.5, heldReload: 6, buffer: 0.25,
  stagger: 0.55, steady: 1.2, breakSteady: 0.35,
  freeze: 0.07,
  clash: { window: 0.25, hold: 0.14, apart: 20, from: 0.35, until: 0.85 },
  hitRadius: 5.5,

  bout: { apart: 90, limit: 90, closing: 15 },
  field: { duel: 80, room: 170, push: 6 },
  tower: { stages: 3, hp: 900, rush: 300, height: 40, stump: 0.55, half: 7 },
};


export const ATTACK = {
  gun: { time: 0.5, at: [0.08, 0.18, 0.28], dmg: 110, speed: 230, spread: 1.6, life: 0.8, rest: 0.2 },
  chest: { time: 0.5, at: [0.08, 0.18, 0.28], dmg: 70, speed: 200, spread: 3.5, life: 0.6, rest: 0.3 },
  dash: { time: 0.35, at: [0.06, 0.08, 0.1, 0.12, 0.14], dmg: 75, speed: 260, fan: 5, spread: 0.8, life: 0.6, rest: 0.3, lead: 0.7 },
  shot: { time: 0.6, at: [0.12], dmg: 900, speed: 210, spread: 0.4, life: 1, rest: 0.3, stagger: true, lead: 0.4 },
  racks: { time: 0.7, at: [0.05, 0.13, 0.21, 0.29, 0.37, 0.45], dmg: 210, speed: 70, spread: 26, life: 3.4, rest: 0.3, homing: 130 },
  cut: { time: 0.62, hit: 0.24, dmg: 780, reach: 17, lunge: 58, rest: 0.45, stagger: true },
  charge: { time: 0.62, hit: 0.24, dmg: 600, reach: 15, lunge: 58, rest: 0.45, stagger: true },
  rush: { time: 1.1, dmg: 1100, steer: 70, from: 16 },
};

export const MACHINES = {
  lancer: { id: 'lancer', held: 'shot', heldArm: 'gun' },
  bulwark: { id: 'bulwark', held: 'racks', heldArm: 'blade' },
  wisp: { id: 'wisp', held: 'shot', heldArm: 'gun' }, 
};


export const PLACES = {
  crossroads: {
    id: 'crossroads', radius: T.field.duel,
    towers: [[-30, 20, 7, 40], [31, 22, 7, 45], [-29, -23, 7, 47], [30, -20, 7, 38], [-60, 4, 7, 48], [61, -3, 7, 43], [-34, 58, 7, 37], [35, -59, 7, 46], [-37, -56, 7, 41]],
  },
};


const rung = (n, pilot, machine, react, spread, turn, cue, uses, more = {}) => ({ n, pilot, machine, react, spread, turn, cue, uses, calm: 0, boost: 0.55, ...more });
export const RUNGS = [
  rung(1, 'Tobi Mirren', 'bulwark', 0.9, 9, 0.5, 48, ['gun'], { calm: 8, boost: 0.15, sorry: 0.9 }),
  rung(2, 'Odette Kett', 'bulwark', 0.75, 7, 0.7, 42, ['gun', 'held'], { boost: 0.3 }),
  rung(3, 'Kai Sora', 'lancer', 0.6, 6, 0.8, 36, ['gun', 'held', 'dash'], { boost: 0.7, circles: -1 }),
  rung(4, 'Rudo Dunn', 'bulwark', 0.55, 6, 0.8, 36, ['gun', 'held', 'dash', 'rush', 'cut']),
  rung(5, 'Ines Oru', 'lancer', 0.48, 5, 0.9, 30, ['gun', 'held', 'dash', 'rush', 'cut']),
  rung(6, 'Celeste Lisle', 'lancer', 0.42, 4, 1, 30, ['dash', 'rush', 'cut'], { boost: 0.75 }),
  rung(7, 'Juno Vale', 'lancer', 0.34, 3, 1, 26, ['gun', 'held', 'dash', 'rush', 'cut'], { boost: 0.7, cleanVent: 0.6 }),
  rung(8, 'Regent Corvin Lisle', 'lancer', 0.34, 3, 1, 30, ['gun', 'held', 'dash', 'rush', 'cut'], { boost: 0.7, cleanVent: 0.6 }),
];
