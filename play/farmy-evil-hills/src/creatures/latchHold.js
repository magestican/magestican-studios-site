
















import { COW_HOLD } from '../../../../web-engine/horror/anim/cowHoldTrack.js';
import { STRUGGLE_TRACK } from '../../../../web-engine/horror/anim/struggleTrack.js';
import { XANDER_RIG } from '../../../../web-engine/horror/xanderRig.js';
import { XANDER_H, CHICKEN_H } from '../constants.js';

const F = STRUGGLE_TRACK.frames;
const mean = (get) => F.reduce((s, f) => s + get(f), 0) / F.length;
const LEAN = mean((f) => f.lean);
const HAND_FWD = mean((f) => (f.hands[0][0] + f.hands[1][0]) / 2);
const HAND_UP = mean((f) => (f.hands[0][1] + f.hands[1][1]) / 2);


export const FIST = Object.freeze({
  up: (HAND_UP * Math.cos(LEAN) - HAND_FWD * Math.sin(LEAN)) * XANDER_H,
  fwd: (HAND_FWD * Math.cos(LEAN) + HAND_UP * Math.sin(LEAN)) * XANDER_H,
});


export const KNEE_UP = (XANDER_RIG.shin + 0.025) * XANDER_H;


export const BELLY_FWD = 0.069 * XANDER_H + FIST.up * Math.sin(LEAN);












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











export const HOLD_TURN = Math.PI;






export const THRASH = 0.20;
export const thrashTwist = (now) => Math.sin(now * 9.5) * THRASH;

export const holdTwist = (kind, now) => (kind === 'cow' ? 0 : thrashTwist(now));


export const CHICKEN_BOB = 0.05;


export const STAND_GRIP = Object.freeze({ porker: 0.60, cow: COW_HOLD.grip });








export function latchHold(kind, heightScale = 1, now = 0, shape = null) {
  const wob = Math.abs(Math.sin(now * 11));
  if (kind === 'chicken' && heightScale >= 1) {
    
    const near = shape && shape.near !== null && shape.near !== undefined ? shape.near : CHICKEN_BODY.near;
    let grip = FIST.fwd - 0.08 + near;
    if (shape && shape.nearHigh !== null && shape.nearHigh !== undefined) {
      grip = Math.max(grip, BELLY_FWD + 0.03 + shape.nearHigh);
    }
    const y = FIST.up - CHICKEN_BODY.mid - CHICKEN_BOB / 2 + CHICKEN_BOB * wob;
    return { grip, y };
  }
  
  
  
  
  if (kind === 'cow') return { grip: STAND_GRIP.cow, y: 0 };
  if (kind !== 'chicken') return { grip: heightScale < 1 ? 0.72 : (STAND_GRIP[kind] ?? 0.72), y: 0 };
  return { grip: 0.42, y: 0.28 * heightScale * (0.6 + 0.4 * wob) };
}









export function holdSideShift(handsSide, roll = 0) {
  const side = handsSide ? ((handsSide[0] || 0) + (handsSide[1] || 0)) / 2 : 0;
  return side * XANDER_H - FIST.up * Math.sin(roll || 0);
}
