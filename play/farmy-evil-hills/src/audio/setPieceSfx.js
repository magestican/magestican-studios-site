









import { audio } from './unlock.js';
import { makeTakes } from './takes.js';

const each = (name, letters) => [...letters].map((l) => `${name}${l}_01.m4a`);
const one = (name) => [`${name}_01.m4a`];

export const PIECE_TAKES = Object.freeze({
  floor: {
    plateCreak: one('plateCreak'), plateSag: one('plateSag'), boltGone: one('boltGone'), floorTear: one('floorTear'),
    drainLand: one('drainLand'), drainDrip: each('drainDrip', 'ABC'), drainAir: one('drainAir'),
    ladderRung: each('ladderRung', 'ABCD'), hatchThrow: one('hatchThrow'),
  },
  lift: {
    carGroan: one('carGroan'), carStall: one('carStall'), roofStep: each('roofStep', 'ABCD'), hatchBlow: each('hatchBlow', 'AB'),
    hatchTear: one('hatchTear'), cableSlip: one('cableSlip'), carSlam: one('carSlam'),
  },
  herd: { barsGo: one('barsGo'), herdRun: each('herdRun', 'ABC'), wallKnock: one('wallKnock'), farHoof: one('farHoof') },
});





export const LEVEL = Object.freeze({
  plateCreak: 0.6, plateSag: 0.75, boltGone: 0.5, floorTear: 1, drainLand: 0.8, drainDrip: 0.45, drainAir: 0.22, ladderRung: 0.4, hatchThrow: 0.8,
  carGroan: 0.8, carStall: 1, roofStep: 0.6, hatchBlow: 1, hatchTear: 1, cableSlip: 0.75, carSlam: 0.8,
  barsGo: 2, herdRun: 1.6, wallKnock: 0.9, farHoof: 1.3,
});

export function makeSetPieceSfx(rig = {}) {
  const out = rig.out || audio;
  const sets = Object.fromEntries(Object.entries(PIECE_TAKES).map(([id, takes]) => [id, makeTakes(takes, rig)]));
  const setOf = (effect) => sets[Object.keys(PIECE_TAKES).find((id) => PIECE_TAKES[id][effect])];

  return {
    load: (id) => (sets[id] ? sets[id].load() : Promise.resolve(false)),
    



    play(effect, { x = null, z = null, gain = 1, ...how } = {}) {
      const set = setOf(effect);
      if (!set || !set.ready) return false;
      const dest = x === null ? null : out.at(x, z);
      if (x !== null && !dest) return 'far';
      return set.play(effect, { ...how, gain: gain * LEVEL[effect], dest });
    },
    
    loop(effect, { gain = 1, ...how } = {}) {
      const set = setOf(effect);
      return set ? set.start(effect, { ...how, gain: gain * LEVEL[effect], loop: true }) : null;
    },
    get byPiece() {
      return Object.fromEntries(Object.entries(sets).map(([id, s]) => [id, { ready: s.ready, failure: s.failure, byEffect: s.byEffect }]));
    },
  };
}

export const setPieceSfx = makeSetPieceSfx();
