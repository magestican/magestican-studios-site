





import {
  DEATH_CLIP_TIME, deathFall, deathPose, deathTurn, groundLift,
} from '../../../../web-engine/horror/gait.js';
import { XANDER_RIG } from '../../../../web-engine/horror/xanderRig.js';
import { BACKOFF_MPS, halfBody } from '../creatures/crowd.js';


export const DEATH_HOLD = 0.4;
export const DEATH_CARD_AT = DEATH_CLIP_TIME + DEATH_HOLD;

const clamp01 = (v) => Math.max(0, Math.min(1, v));


export function deathFrame(t, frames) { return Math.round(clamp01(t / DEATH_CLIP_TIME) * (frames - 1)); }





export function deathCarry(u, positions, height) {
  const pose = deathPose(u);
  const pitch = deathFall(u);
  return {
    pose, u, pitch, ahead: pose.ahead * height, lift: groundLift(positions, pitch), headTurn: pose.headTurn, headSink: pose.headSink * height,
  };
}


export function carried(c, fore, up, height) {
  const s = Math.sin(c.pitch);
  const k = Math.cos(c.pitch);
  return { fore: (fore * k + up * s) * height + c.ahead, up: (up * k - fore * s) * height + c.lift };
}


export const DEATH_REACH = (() => {
  const p = deathPose(1);
  return (XANDER_RIG.headZ + XANDER_RIG.headR) * Math.sin(deathFall(1)) + p.ahead;
})();

const WALK = 0.1;

export function clearRun(p, yaw, far, move) {
  const dx = -Math.sin(yaw) * WALK;
  const dz = Math.cos(yaw) * WALK;
  let at = { x: p.x, z: p.z };
  let d = 0;
  while (d < far - 1e-9) {
    const n = move(at, dx, dz);
    
    if (Math.hypot(n.x - at.x - dx, n.z - at.z - dz) > 1e-6) return d;
    at = n;
    d += WALK;
  }
  return far;
}







export function startDeath(p, height, move, view = null) {
  const need = DEATH_REACH * height;
  const vl = view ? Math.hypot(view.x, view.z) : 0;
  const along = (turn) => (vl > 1e-6
    ? Math.abs((-Math.sin(p.yaw + turn) * view.x + Math.cos(p.yaw + turn) * view.z) / vl) : 0);
  const cost = (turn) => Math.abs(turn) * 0.25 + Math.max(0, along(turn) - 0.7) * 3;
  return { yaw0: p.yaw, turn: deathTurn((turn) => clearRun(p, p.yaw + turn, need, move), need, cost) };
}


export function deathYaw(d, u) {
  const k = clamp01(u / 0.45);
  return d.yaw0 + d.turn * k * k * (3 - 2 * k);
}


export function bodyLine(p, yaw, height) {
  const far = DEATH_REACH * height;
  const near = deathPose(1).ahead * height;
  const at = (d) => ({ x: p.x - Math.sin(yaw) * d, z: p.z + Math.cos(yaw) * d });
  return [at(near), at(far)];
}


const TRUNK_HALF = 0.28;


const ARMS_HALF = 0.62;
const ARMS_FROM = 0.12;

export const DEATH_CLEAR_MPS = BACKOFF_MPS * 1.6;

const HORSE_REACH = 1.9;

export const horseHead = (q, yaw) => ({ x: q.x + Math.sin(yaw) * 1.5, z: q.z + Math.cos(yaw) * 1.5 });

export const reachOf = (kind) => (kind === 'horse' ? HORSE_REACH : halfBody(kind));


export function gapTo(q, line) {
  const [a, c] = line;
  const lx = c.x - a.x;
  const lz = c.z - a.z;
  const t = clamp01(((q.x - a.x) * lx + (q.z - a.z) * lz) / (lx * lx + lz * lz || 1));
  return Math.hypot(q.x - a.x - lx * t, q.z - a.z - lz * t) - (t > ARMS_FROM ? ARMS_HALF : TRUNK_HALF);
}

const SPOT_FAR = 3.6;
const SPOT_STEP = 0.2;










export function clearSpot(b, kind, line, move, taken = [], face = null) {
  const need = reachOf(kind);
  const start = gapTo(b, line);
  const mid = { x: (line[0].x + line[1].x) / 2, z: (line[0].z + line[1].z) / 2 };
  const cost = (q, far, over) => {
    let c = far * 0.4 + Math.max(0, need - gapTo(q, line)) * 6 + over * 2;
    if (face) c += Math.max(0, (q.x - mid.x) * face.x + (q.z - mid.z) * face.z) * 0.8;
    
    for (const o of taken) c += Math.max(0, (need + o.r) * 0.6 - Math.hypot(q.x - o.x, q.z - o.z)) * 3;
    return c;
  };
  let best = { x: b.x, z: b.z };
  let low = cost(best, 0, 0);
  for (let deg = 0; deg < 360; deg += 15) {
    const dx = Math.sin((deg * Math.PI) / 180) * SPOT_STEP;
    const dz = Math.cos((deg * Math.PI) / 180) * SPOT_STEP;
    let at = { x: b.x, z: b.z };
    let over = 0;
    for (let d = SPOT_STEP; d <= SPOT_FAR + 1e-9; d += SPOT_STEP) {
      const n = move(at, dx, dz);
      if (Math.hypot(n.x - at.x - dx, n.z - at.z - dz) > 1e-6) break;
      at = { x: n.x, z: n.z };
      over = Math.max(over, Math.min(0.4, start) - gapTo(at, line));
      const c = cost(at, d, over);
      if (c < low - 1e-9) { low = c; best = at; }
    }
  }
  return best;
}


export function stepToSpot(b, spot, dt) {
  const dx = spot.x - b.x;
  const dz = spot.z - b.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-3) return null;
  const k = Math.min(1, (DEATH_CLEAR_MPS * dt) / d);
  return { x: dx * k, z: dz * k };
}
