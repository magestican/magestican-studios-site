




import { audio } from './unlock.js';
import { makeTakes } from './takes.js';
import { sfxSheet } from './sheets.js';

export const HURT_TAKES = Object.freeze({
  chicken: ['hurtHenA_01.m4a', 'hurtHenB_01.m4a', 'hurtHenC_01.m4a', 'hurtHenD_01.m4a'],
  porker: ['hurtHogA_01.m4a', 'hurtHogB_01.m4a', 'hurtHogC_01.m4a', 'hurtHogD_01.m4a'],
  cow: ['hurtCowA_01.m4a', 'hurtCowB_01.m4a', 'hurtCowC_01.m4a', 'hurtCowD_01.m4a'],
});

export const HURT_CUE = Object.freeze({ chicken: 'chickHurt', porker: 'porkerHurt', cow: 'cowHurt' });

export const CRY = Object.freeze({ every: 0.7, gain: 0.8, setGain: 1, setRate: 0.62 });

export function makeHurtSfx(rig = {}) {
  const out = rig.out || audio; const sheet = rig.sheet || sfxSheet;
  const t = makeTakes(HURT_TAKES, rig);
  return {
    load: t.load,
    

    cry(b, now, dies = false, setsFeet = false) {
      if (dies || !HURT_TAKES[b.kind] || (!setsFeet && now - (b.criedAt ?? -Infinity) < CRY.every)) return false;
      const dest = out.at(b.x, b.z);
      if (!dest) return false;
      b.criedAt = now;
      if (!t.play(b.kind, { dest, gain: setsFeet ? CRY.setGain : CRY.gain, rate: setsFeet ? CRY.setRate : 1 })) sheet.play(HURT_CUE[b.kind], { dest, gain: 0.7, rate: setsFeet ? CRY.setRate : 1 });
      return true;
    },
    get ready() { return t.ready; },
    get failure() { return t.failure; },
    get byEffect() { return t.byEffect; },
  };
}

export const hurtSfx = makeHurtSfx();
