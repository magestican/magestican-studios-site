





import { audio } from './unlock.js';
import { makeTakes } from './takes.js';

export const DREAD_TAKES = Object.freeze({
  lampDie: ['lampDieA_01.m4a', 'lampDieB_01.m4a', 'lampDieC_01.m4a'],
  farCow: ['farCowA_01.m4a', 'farCowB_01.m4a'],
  farPig: ['farPigA_01.m4a', 'farPigB_01.m4a'],
  behind: ['behind_01.m4a', 'behind_02.m4a', 'behind_03.m4a', 'behind_04.m4a'],
  airStop: ['airStop_01.m4a'],
  letGo: ['letGoA_01.m4a', 'letGoB_01.m4a'],
});

export function makeDreadSfx(rig = {}) {
  const out = rig.out || audio;
  const t = makeTakes(DREAD_TAKES, rig);
  return {
    load: t.load,
    
    play(effect, { x = null, z = null, gain = 1 } = {}) {
      if (x === null) return t.play(effect, { gain });
      if (!t.ready) return false;
      const dest = out.at(x, z);
      return !!dest && t.play(effect, { gain, dest });
    },
    get ready() { return t.ready; },
    get failure() { return t.failure; },
    get byEffect() { return t.byEffect; },
  };
}

export const dreadSfx = makeDreadSfx();
