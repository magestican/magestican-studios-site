







import { makeTakes } from './takes.js';

export const STEP_GRID = 0.6;
const STEPS = 8;

const LENGTH = 0.4;
const FADE = 0.06;

const DETUNE = 0.03;

export const STEP_FLOORS = Object.freeze({
  deck: { walk: 'stepDeckWalk_01.m4a', run: 'stepDeckRun_01.m4a' },
  straw: { walk: 'stepStrawWalk_01.m4a', run: 'stepStrawRun_01.m4a' },
  wet: { walk: 'stepWetWalk_01.m4a', run: 'stepWetRun_01.m4a' },
  grate: { walk: 'stepGrateWalk_01.m4a', run: 'stepGrateRun_01.m4a' },
});

export function makeStepSfx(rig = {}) {
  const random = rig.random || Math.random;
  const floors = Object.fromEntries(Object.entries(STEP_FLOORS)
    .map(([id, f]) => [id, makeTakes({ walk: [f.walk], run: [f.run] }, rig)]));
  const last = {};   

  return {
    
    async load(first = 'deck') {
      const order = [...new Set([floors[first] ? first : 'deck', 'deck', ...Object.keys(floors)])];
      const got = [];
      for (const id of order) got.push(await floors[id].load());
      return got.every(Boolean);
    },

    
    step(floor, running, foot, { gain, dest }) {
      const id = floors[floor]?.ready ? floor : Object.keys(floors).find((f) => floors[f].ready);
      if (!id) return false;
      const gait = running ? 'run' : 'walk';
      const key = `${id} ${gait} ${foot}`;
      const again = key in last;
      let n = Math.floor(random() * (STEPS / 2 - (again ? 1 : 0)));
      if (again && n >= last[key]) n += 1;
      last[key] = n;
      return !!floors[id].start(gait, {
        gain, dest, offset: (n * 2 + (foot ? 1 : 0)) * STEP_GRID, duration: LENGTH, fadeOut: FADE,
        rate: 1 - DETUNE + random() * 2 * DETUNE,
      });
    },

    get ready() { return Object.values(floors).every((f) => f.ready); },
    get failure() { return Object.values(floors).map((f) => f.failure).find(Boolean) || null; },
    get byEffect() { return Object.fromEntries(Object.entries(floors).map(([id, f]) => [id, f.byEffect])); },
  };
}

export const stepSfx = makeStepSfx();
