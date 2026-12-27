




import {
  COW, PORKER, chickenPose, locomotion, walkedIn,
} from '../../../../web-engine/horror/creatureAnim.js';
import { CROWD_WAIT_M, crowdPose, crowdWaitStep, overHim, overStep } from './crowd.js';

const PROFILE = { porker: PORKER, cow: COW }; 

const JUMP_M = 1;


export function puppetHears(anim, state) {
  return state && state !== anim.state ? { ...anim, state, t: 0, walked: walkedIn(anim) } : anim;
}



export function puppetWaits(b, birds) {
  return !b.latched && birds.some((o) => o !== b && o.alive && o.latched
    && (!b.quarry || !o.latchTo || o.latchTo === b.quarry)
    && Math.hypot(o.x - b.x, o.z - b.z) < CROWD_WAIT_M);
}

const legless = (b) => {
  const sev = b.severedWire || [];
  return { legL: sev.includes('leg-l'), legR: sev.includes('leg-r') };
};


export function puppetGait(b) {
  const { legL, legR } = legless(b);
  return locomotion(b.kind, Number(legL) + Number(legR));
}


const STILL_S = 0.15;


export function puppetStep(b, birds, dt, over = false) {
  const loco = puppetGait(b);
  const from = b.drawnAt || b;
  const moved = Math.hypot(b.x - from.x, b.z - from.z);
  b.drawnAt = { x: b.x, z: b.z };
  const turn = moved < JUMP_M ? moved * loco.cyclesPerMetre : 0;
  b.anim = { ...b.anim, t: b.anim.t + dt, gait: (b.anim.gait + turn) % 1 };
  b.waitK = crowdWaitStep(b.waitK, puppetWaits(b, birds), dt);
  b.stillFor = moved > 0.002 ? 0 : (b.stillFor || 0) + dt;
  overStep(b, over && !b.latched && b.stillFor > STILL_S, dt);
  const pose = crowdPose(chickenPose(b.anim, { ...PROFILE[b.kind], severed: legless(b), locomotion: loco }), b.kind, b.waitK);
  return overHim(pose, b.kind, b.overK, b.overT);
}
