




import {
  COW, PORKER, chickenPose, locomotion,
} from '../../../../web-engine/horror/creatureAnim.js';
import { CROWD_WAIT_M, crowdPose, crowdWaitStep } from './crowd.js';

const PROFILE = { porker: PORKER, cow: COW }; 

const JUMP_M = 1;


export function puppetHears(anim, state) {
  return state && state !== anim.state ? { ...anim, state, t: 0 } : anim;
}


export function puppetWaits(b, birds) {
  return !b.latched && birds.some((o) => o !== b && o.alive && o.latched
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


export function puppetStep(b, birds, dt) {
  const loco = puppetGait(b);
  const from = b.drawnAt || b;
  const moved = Math.hypot(b.x - from.x, b.z - from.z);
  b.drawnAt = { x: b.x, z: b.z };
  const turn = moved < JUMP_M ? moved * loco.cyclesPerMetre : 0;
  b.anim = { ...b.anim, t: b.anim.t + dt, gait: (b.anim.gait + turn) % 1 };
  b.waitK = crowdWaitStep(b.waitK, puppetWaits(b, birds), dt);
  return crowdPose(chickenPose(b.anim, { ...PROFILE[b.kind], severed: legless(b), locomotion: loco }), b.kind, b.waitK);
}
