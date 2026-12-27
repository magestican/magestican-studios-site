












import { CHICKEN_H } from '../constants.js';
import { PORKER_HOLD } from '../../../../web-engine/horror/anim/hogHoldTrack.js';





export const FIST = Object.freeze({ up: 1.18, fwd: 0.43 });


export const heldLow = (kind, heightScale = 1) => kind !== 'cow' && heightScale < 1;












export const CHICKEN_BODY = Object.freeze({ mid: CHICKEN_H * (0.30 / 0.72), near: CHICKEN_H * (0.20 / 0.72) });


export const FIST_BAND = 0.08;








export function holdShape(points, mid = CHICKEN_BODY.mid) {
  let near = null;
  let nearHigh = null;
  for (const [toward, up] of points) {
    if (Math.abs(up - mid) <= FIST_BAND) near = near === null ? toward : Math.max(near, toward);
    else if (up > mid + FIST_BAND) nearHigh = nearHigh === null ? toward : Math.max(nearHigh, toward);
  }
  return { near, nearHigh };
}







export function faceHim(hyaw) {
  return Math.atan2(Math.sin(hyaw), -Math.cos(hyaw)) + Math.PI;
}






export const HOLD_TURN = 0;






export const THRASH = 0.20;
export const thrashTwist = (now) => Math.sin(now * 9.5) * THRASH;

export const holdTwist = (kind, now) => (kind === 'chicken' ? thrashTwist(now) : 0);








export const STAND_GRIP = Object.freeze({ porker: 0.877, cow: 0.95 });







export const BOOT = Object.freeze({ grip: 1.44, side: 0.13, drop: 0.12 });


export const BLOWS = Object.freeze([13 / 40, 32 / 40]);









export const HEN = Object.freeze({
  shin: Object.freeze([0.52, 0.11]), turn: -1.2, thrash: 0.35,
  flat: Object.freeze({ bite: 0.37, tip: 0 }),
  up: Object.freeze([Object.freeze({ bite: 0.455, tip: 0.95 }), Object.freeze({ bite: 0.44, tip: 1.15 })]),
});

export const beakAt = (tip) => [0.115 + 0.31 * Math.cos(tip - 0.45), 0.16 - 0.31 * Math.sin(tip - 0.45)];


export function henClimb(phase) {
  const p = ((phase % 1) + 1) % 1;
  const next = p <= BLOWS[0] || p > BLOWS[1] ? 0 : 1;
  const since = (p - BLOWS[1 - next] + 1) % 1;
  const all = (BLOWS[next] - BLOWS[1 - next] + 1) % 1;
  const ease = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  
  if (since < 2 / 40) return { next: 1 - next, k: 1 - since / (2 / 40) };
  return { next, k: ease((since - 6 / 40) / (all - 7 / 40)) };
}

function henOnBoot(now, phase) {
  const { next, k } = phase === null ? { next: 0, k: 0 } : henClimb(phase);
  const at = (n) => HEN.flat[n] + (HEN.up[next][n] - HEN.flat[n]) * k;
  const tip = at('tip');
  const [out, up] = beakAt(tip);
  const turn = HEN.turn + thrashTwist(now) * HEN.thrash;
  return { grip: HEN.shin[0] + out * Math.cos(turn), side: HEN.shin[1] + out * Math.sin(turn), y: at('bite') - up, turn, tip };
}


export const FIST_IN = 0.08;











export function latchHold(kind, heightScale = 1, now = 0, shape = null, palms = null, phase = null) {
  if (kind === 'chicken' && !heldLow(kind, heightScale)) {
    const at = palms ? [0, 1, 2].map((k) => (palms[0][k] + palms[1][k]) / 2) : [FIST.fwd, 0, FIST.up];
    return { grip: at[0] - FIST_IN + (shape?.near ?? CHICKEN_BODY.near), y: at[2] - CHICKEN_BODY.mid, side: at[1] };
  }
  
  
  
  
  if (kind === 'cow') return { grip: STAND_GRIP.cow, y: 0, side: 0 };
  if (kind === 'porker' && heightScale < 1) return { grip: BOOT.grip, y: -BOOT.drop, side: BOOT.side };
  if (kind !== 'chicken') return { grip: STAND_GRIP[kind] ?? 0.72, y: 0, side: 0 };
  return henOnBoot(now, phase);
}







export const FLINCH = Object.freeze({ yaw: 0.6, back: 0.3, from: -0.25, to: 0.03, side: 0.1, over: 5 });
const FLINCHES = (() => {
  const { fields, rows } = PORKER_HOLD; const n = rows.length;
  const [bow, turn] = ['body.y', 'body.z'].map((f) => fields.indexOf(f)); const clamp = (v, lo) => Math.max(lo, Math.min(1, v));
  const raw = rows.map((r) => { const near = clamp((r[bow] - FLINCH.from) / (FLINCH.to - FLINCH.from), 0); return [near * clamp(r[turn] / FLINCH.side, -1), near]; });
  return raw.map((_, i) => {
    let yaw = 0; let back = 0;
    for (let j = -FLINCH.over; j <= FLINCH.over; j += 1) { const r = raw[(i + j + n) % n]; yaw += r[0]; back += r[1]; }
    const k = 2 * FLINCH.over + 1; return [(FLINCH.yaw * yaw) / k, (FLINCH.back * back) / k];
  });
})();

export function flinchFrom(kind, heightScale, t) {
  if (kind !== 'porker' || heldLow(kind, heightScale)) return null;
  const n = FLINCHES.length; const at = ((t * PORKER_HOLD.fps) % n + n) % n; const i = Math.floor(at); const u = at - i;
  const a = FLINCHES[i]; const b = FLINCHES[(i + 1) % n];
  return { yaw: a[0] + (b[0] - a[0]) * u, back: a[1] + (b[1] - a[1]) * u };
}


export function fistsWorld(him, { grip, side }) {
  const s = Math.sin(him.yaw); const c = Math.cos(him.yaw);
  return { x: him.x - s * grip + c * side, z: him.z + c * grip + s * side };
}





export const flungAway = (yaw) => ({ x: -Math.sin(yaw), z: Math.cos(yaw) });
