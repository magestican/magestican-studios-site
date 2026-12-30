














import { CHICKEN_BODY } from './latchHold.js';
import { APART } from './apart.js';

export const FREE_STOP = 0.35;


export const KNEE_FWD = 0.43;








export const REACH = Object.freeze({ chicken: CHICKEN_BODY.near, porker: 1.05, cow: 1.10 });
const HALF = REACH;

const AIR = 0.03;

export const BACKOFF_MPS = 1.2;


export function crowdStop(kind, held, him = false) {
  if (!held) return (him && APART[kind]) || FREE_STOP;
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




export function behindTall(eye, p, solids, high = 1.5) {
  const dx = p.x - eye.x; const dz = p.z - eye.z; const l2 = dx * dx + dz * dz || 1;
  return solids.some((o) => {
    if (!(o.up >= high)) return false;
    const t = ((o.x - eye.x) * dx + (o.z - eye.z) * dz) / l2;
    return t > 0 && t < 1 && Math.hypot(eye.x + dx * t - o.x, eye.z + dz * t - o.z) < o.r * 0.8;
  });
}











export const SPREAD = Object.freeze({ mps: 1.3, own: 0.35, within: 7, share: 0.6, tall: 0.47, blockedS: 0.4, edge: 0.3, room: 0.8, behind: 1.5 });   
export function crowdApart(b, him, other, dt, lens = 1, share = SPREAD.share, must = false, hidden = null) {
  if (!other || !(dt > 0)) return null;
  const bx = b.x - him.x; const bz = b.z - him.z; const ox = other.x - him.x; const oz = other.z - him.z;
  const db = Math.hypot(bx, bz); const od = Math.hypot(ox, oz);
  b.queue = 0;
  if (od < 1e-6 || db > SPREAD.within || od > db) return null;
  const rx = -oz / od; const rz = ox / od;   
  const off = bx * rx + bz * rz; const need = (halfBody(b.kind) + halfBody(other.kind)) * share;
  const got = must ? off * lens : Math.abs(off);
  const edge = (by) => { const w = lens * (halfBody(b.kind) * SPREAD.edge + by); return { x: b.x + rx * w, z: b.z + rz * w }; };
  const lost = (by) => !!hidden && must && got > 0 && hidden(edge(by));
  if (bx * ox + bz * oz > 0 && lost(0)) {
    const back = -lens * Math.min(SPREAD.mps * dt, got); b.apartGot = 1; if (got < need * SPREAD.room) b.queue = od + SPREAD.behind;
    return { x: rx * back, z: rz * back };
  }
  if (got >= need || bx * ox + bz * oz <= 0) { if (got >= need * 1.2) b.apartSide = 0; return null; }
  b.apartGot = got / need;
  if (must) b.apartSide = lens;
  else if (!b.apartSide) b.apartSide = Math.abs(off) > SPREAD.own ? Math.sign(off) : lens;
  const step = Math.min(SPREAD.mps * dt, Math.abs(b.apartSide * need - off));
  if (lost(step + 0.02)) { if (got < need * SPREAD.room) b.queue = od + SPREAD.behind; return null; }
  return { x: rx * b.apartSide * step, z: rz * b.apartSide * step };
}

export function apartBlocked(b, moved, wanted, dt) {
  b.apartT = moved < wanted * 0.4 && b.apartGot < 0.5 ? (b.apartT || 0) + dt : 0;
  if (b.apartT > SPREAD.blockedS) { b.apartSide = -b.apartSide; b.apartT = 0; }
}







export const WEDGE = Object.freeze({ s: 0.35, slide: 0.2, past: 0.3, away: 1.5 });
export function wedged(b, moved, wanted, left, dt) {
  if (moved < wanted * WEDGE.slide) {   
    if (!b.wedgeFor) b.wedgeAt = left;
    b.wedgeFor = (b.wedgeFor || 0) + dt;
  } else if (b.wedgeFor && (left < b.wedgeAt - WEDGE.past || left > b.wedgeAt + WEDGE.away)) b.wedgeFor = 0;
  return b.wedgeFor > WEDGE.s;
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





export const OVER = Object.freeze({
  cow: Object.freeze({ cycle: 2.6, up: -0.12, down: 0.85, sniff: 0.09, nod: 0.03, look: 0.35, hang: 0.32 }),
  porker: Object.freeze({ cycle: 2.6, up: 0.2, down: 0.87, sniff: 0.09, nod: 0.0, look: 0.4, hang: 0.85 }),
  chicken: Object.freeze({ cycle: 1.7, up: 0.1, down: 0.95, sniff: 0.3, nod: 0.9, look: 0.5, hang: 0 }),
});




const letGo = (pose, k) => pose.clip && { clip: { ...pose.clip, k: pose.clip.k * (1 - k) } };

const armsTo = (pose, w) => pose.arms && { arms: Object.fromEntries(Object.entries(pose.arms).map(([n, v]) => [n, v * w])) };
const ramp = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };


export function overStep(b, there, dt) {
  b.overK = crowdWaitStep(b.overK, there, dt);
  b.overT = b.overK > 0 ? (b.overT || 0) + dt * (0.88 + 0.24 * (b.anim?.seed ?? 0.5)) : 0;
}

export function overHim(pose, kind, k, t) {
  const O = OVER[kind];
  if (!(k > 0) || pose.crawl || !O) return pose;
  const u = (t % O.cycle) / O.cycle;
  const bent = ramp(u, 0, 0.17) * (1 - ramp(u, 0.52, 0.7));
  const sniff = Math.sin(ramp(u, 0.17, 0.52) * Math.PI * 2) ** 2;
  const look = Math.sin(ramp(u, 0.66, 1) * Math.PI * 2) * O.look;
  const weight = Math.sin((t / O.cycle) * Math.PI); 
  const lean = O.up + (O.down - O.up) * bent + O.sniff * sniff;
  const to = {
    swing: 0, sway: 0, shoveX: 0, shoveY: 0.012 * weight, bodyLift: 0, bodyRoll: 0.035 * weight, torsoPitch: lean,
    headThrust: 0, headBob: 0, headPitch: O.nod * bent, headYaw: look, tailFlick: 0.12 * Math.sin(t * 2.1), mutantLag: 0,
    armR: 0,   
    wingFlap: kind === 'chicken' ? 0.05 : lean - O.hang + 0.05 * Math.sin(t * 1.7), breath: 0.02 + 0.012 * Math.sin(t * 2.6),
  };
  const ease = (v, w) => v + (w - v) * k;
  const leg = (l) => ({ ...l, swing: ease(l.swing, 0), lift: ease(l.lift, 0) });
  return {
    ...pose, ...letGo(pose, k), ...armsTo(pose, 1 - k),
    ...Object.fromEntries(Object.entries(to).map(([n, v]) => [n, ease(pose[n] || 0, v)])),
    ...(pose.front && { front: Object.fromEntries(Object.entries(pose.front).map(([n, v]) => [n, ease(v, 0)])) }),
    legL: leg(pose.legL), legR: leg(pose.legR),
  };
}

export function crowdPose(pose, kind, k) {
  if (!(k > 0) || pose.crawl) return pose;
  const lean = WAIT.lean[kind] ?? 0;
  const ease = (from, to) => from + (to - from) * k;
  
  const front = pose.front && Object.fromEntries(Object.entries(pose.front).map(([n, v]) => [n, ease(v, v * WAIT.keep)]));
  return {
    ...pose, ...letGo(pose, k), ...armsTo(pose, ease(1, WAIT.keep)),
    ...(front && { front }),
    torsoPitch: ease(pose.torsoPitch, lean + (pose.torsoPitch - lean) * WAIT.keep),
    headThrust: ease(pose.headThrust, Math.min(pose.headThrust, 0)),
    headPitch: ease(pose.headPitch, pose.headPitch * WAIT.keep),
    shoveX: ease(pose.shoveX || 0, Math.min(pose.shoveX || 0, 0)),
  };
}
