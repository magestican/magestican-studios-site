














import { CHICKEN_BODY } from './latchHold.js';

export const FREE_STOP = 0.35;

export const KNEE_FWD = 0.43;








export const REACH = Object.freeze({ chicken: CHICKEN_BODY.near, porker: 1.05, cow: 1.10 });
const HALF = REACH;

const AIR = 0.03;

export const BACKOFF_MPS = 1.2;

export function crowdStop(kind, held) {
  if (!held) return FREE_STOP;
  return KNEE_FWD + (HALF[kind] ?? HALF.chicken) + AIR;
}



export function halfBody(kind) { return HALF[kind] ?? HALF.chicken; }




export function crowdSidestep(b, p, held, kindB, kindH, dt) {
  const need = halfBody(kindB) + halfBody(kindH);
  const gx = b.x - held.x;
  const gz = b.z - held.z;
  if (Math.hypot(gx, gz) >= need - 1e-9) return null;
  let rx = b.x - p.x;
  let rz = b.z - p.z;
  let r = Math.hypot(rx, rz);
  if (r < 1e-6) { rx = 0; rz = -1; r = 1; }
  
  let tx = -rz / r;
  let tz = rx / r;
  const hx = held.x - p.x;
  const hz = held.z - p.z;
  if (tx * hx + tz * hz > 0) { tx = -tx; tz = -tz; }
  const step = BACKOFF_MPS * dt;
  return { x: tx * step, z: tz * step };
}








export function crowdRingSlide(b, p, held, gained, wanted, dt) {
  if (!(wanted > 1e-9) || gained >= wanted * 0.5) return null;
  let rx = b.x - p.x;
  let rz = b.z - p.z;
  let r = Math.hypot(rx, rz);
  if (r < 1e-6) { rx = 0; rz = -1; r = 1; }
  let tx = -rz / r;
  let tz = rx / r;
  if (held) {
    if (tx * (held.x - p.x) + tz * (held.z - p.z) > 0) { tx = -tx; tz = -tz; }
  } else {
    if (b.ringSide !== -1 && b.ringSide !== 1) b.ringSide = 1;
    tx *= b.ringSide; tz *= b.ringSide;
  }
  const step = BACKOFF_MPS * dt;
  return { x: tx * step, z: tz * step };
}

export function crowdBackoff(b, p, stop, dt) {
  let dx = b.x - p.x;
  let dz = b.z - p.z;
  let d = Math.hypot(dx, dz);
  if (d >= stop - 1e-9) return null;
  if (d < 1e-6) { dx = 0; dz = -1; d = 1; }
  const step = Math.min(BACKOFF_MPS * dt, stop - Math.hypot(b.x - p.x, b.z - p.z));
  return { x: (dx / d) * step, z: (dz / d) * step };
}







export const WAIT = Object.freeze({
  lean: Object.freeze({ porker: 0.08, chicken: 0, cow: -0.3 }),
  keep: 0.2,
  rate: 5, 
});

export const CROWD_WAIT_M = 2.4;

export function crowdWaitStep(k, waiting, dt) {
  const next = (k || 0) + ((waiting ? 1 : 0) - (k || 0)) * (1 - Math.exp(-WAIT.rate * dt));
  return next < 0.001 ? 0 : next;
}

export function crowdPose(pose, kind, k) {
  if (!(k > 0) || pose.crawl) return pose;
  const lean = WAIT.lean[kind] ?? 0;
  const ease = (from, to) => from + (to - from) * k;
  
  const front = pose.front && Object.fromEntries(Object.entries(pose.front).map(([n, v]) => [n, ease(v, v * WAIT.keep)]));
  return {
    ...pose,
    ...(front && { front }),
    torsoPitch: ease(pose.torsoPitch, lean + (pose.torsoPitch - lean) * WAIT.keep),
    headThrust: ease(pose.headThrust, Math.min(pose.headThrust, 0)),
    headPitch: ease(pose.headPitch, pose.headPitch * WAIT.keep),
    shoveX: ease(pose.shoveX || 0, Math.min(pose.shoveX || 0, 0)),
  };
}
