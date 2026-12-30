










export const DOYLE_DYE = Object.freeze({
  
  '5a1f18': '27424f', '8c3b2f': '426d88', a07e45: '8f9fa2', '9c4436': '4a7a9a', b85a48: '6496b4', c9a35a: 'b4c4c8', e2c98a: 'd6e0e0',
  
  '151a29': '1a1c14', '222c47': '2c2f22', '2f4068': '41452f', '354873': '4b5037', '4a5f8d': '656b4c', '3a4f7d': '545a3e', '5a6f9c': '757b5a', '8a9cc0': '9da383',
});

import { freshKneel, kneelAt, RISE_CLIP, riseAt, stepFloor, stepKneel, TEND_CLIP } from './player/onTheFloor.js';

const hex2 = (v) => v.toString(16).padStart(2, '0');


export function dyeSheet(sheet, dye = DOYLE_DYE) {
  const data = new Uint8Array(sheet.data);
  for (let i = 0; i < data.length; i += 4) {
    const to = dye[hex2(data[i]) + hex2(data[i + 1]) + hex2(data[i + 2])];
    if (!to) continue;
    data[i] = parseInt(to.slice(0, 2), 16);
    data[i + 1] = parseInt(to.slice(2, 4), 16);
    data[i + 2] = parseInt(to.slice(4, 6), 16);
  }
  return { ...sheet, data };
}


export const RUN_SPEED = 3.2;

export const STILL_SPEED = 0.15;

export const HELP_SPEED = 0.6;

const JUMP = 1.5;

export const freshGait = () => ({ x: null, z: null, phase: 0, speed: 0, deathT: 0, clock: 0, off: null, offT: 0, won: false, floor: null, lay: null, kneel: freshKneel() });












export function stepPartnerGait(g, body, dt, { stride, sprintStride, deathTime, struggleTime, win = null }) {
  const first = g.x === null;
  let d = first ? 0 : Math.hypot(body.x - g.x, body.z - g.z);
  if (d > JUMP) d = 0;
  
  const raw = dt > 0 ? d / dt : 0;
  const speed = g.speed + (raw - g.speed) * Math.min(1, dt * 12);
  const next = { x: body.x, z: body.z, phase: g.phase, speed, deathT: 0, clock: 0, off: null, offT: 0, won: !!body.won, floor: stepFloor(g.floor, dt, !!body.down, deathTime), lay: null, kneel: freshKneel() };
  if (next.floor) {
    const lies = next.floor.up === null;
    next.phase = 0; next.deathT = next.floor.t;
    next.lay = lies || !g.lay ? { x: body.x, z: body.z } : g.lay;
    return lies ? { gait: next, clip: 'death', u: next.deathT / deathTime } : { gait: next, clip: 'rise', u: riseAt(next.floor) / RISE_CLIP.seconds };
  }
  if (body.held) {
    next.phase = 0;
    next.clock = (g.clock + dt / struggleTime) % 1;
    return { gait: next, clip: 'struggle', u: next.clock };
  }
  const begins = body.won && !g.won && !!win;
  const off = begins ? win(g.clock) : g.off;
  const offT = begins ? 0 : (g.offT || 0) + dt;
  
  if (off && offT < off.time && !(offT >= off.out && speed > STILL_SPEED)) {
    return { gait: { ...next, phase: 0, clock: g.clock, off, offT }, clip: 'off', u: offT / off.time };
  }
  next.kneel = stepKneel(g.kneel, dt, !!body.help && speed < HELP_SPEED, !!body.helped);
  if (next.kneel.k > 0 && speed < HELP_SPEED) return { gait: { ...next, phase: 0 }, clip: 'tend', u: kneelAt(next.kneel) / TEND_CLIP.seconds };
  if (speed < STILL_SPEED) {
    next.phase = 0;
    if (body.aim) return { gait: next, clip: 'aim', u: 0 };
    return { gait: next, clip: 'idle', u: 0 };
  }
  const run = speed > RUN_SPEED;
  next.phase = (g.phase + d / (run ? sprintStride : stride)) % 1;
  return { gait: next, clip: run ? 'sprint' : (body.aim ? 'walkAim' : 'walk'), u: next.phase };
}
