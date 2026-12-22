














import { LIFT, carLocal, carWorld } from './lift.js';
import { projectPoint } from './dollyCamera.js';

export const LIFT_SHOT = Object.freeze({
  back: 0.16, 
  across: LIFT.width * 0.34, 
  height: 2.55,
  fov: 72,
  
  fovPortrait: 86,
  bandDefault: 0.1, 
  gap: 0.02,
  third: 0.32,
  
  
  panPortrait: 0.49,
  
  
  tiltPortrait: 0.46,
  side: 0.72, 
  shoulder: 0.27,
});


export function liftShotSide(v) { return v > 0.25 ? -1 : 1; }


function least(ok) {
  if (ok(0)) return 0;
  let lo = 0; let hi = 1;
  for (let i = 0; i < 14; i += 1) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  return hi;
}


export function liftShot({ car, player, aspect, band, side = 1 }) {
  const S = LIFT_SHOT;
  const eu = -(LIFT.depth / 2 - S.back); const ev = side * S.across;
  const eye = { ...carWorld(car, eu, ev), y: S.height };
  const fov = aspect < 1 ? S.fovPortrait : S.fov;
  const place = (yaw, pitch) => ({
    eye, fov,
    target: { ...carWorld(car, eu + Math.cos(yaw) * 8, ev + Math.sin(yaw) * 8), y: eye.y - 8 * Math.tan(pitch) },
  });
  const him = carLocal(car, player.x, player.z);
  const door = { u: LIFT.depth / 2, v: 0, y: LIFT.height / 2 };
  const doorFlat = Math.hypot(door.u - eu, door.v - ev);
  const doorYaw = Math.atan2(door.v - ev, door.u - eu);
  const doorPitch = Math.atan2(eye.y - door.y, doorFlat);
  const himYaw = Math.atan2(him.v - ev, him.u - eu);
  const floor = -1 + 2 * ((Number.isFinite(band) ? band : S.bandDefault) + S.gap);
  const see = (yaw, pitch, u, v, y) => projectPoint(place(yaw, pitch), { ...carWorld(car, u, v), y }, aspect);
  
  const tiltMax = aspect < 1 ? S.tiltPortrait : S.third;
  const panMax = aspect < 1 ? S.panPortrait : S.third;
  const away = Math.sign(himYaw - doorYaw) || 1;
  const su = him.u - Math.sin(himYaw) * S.shoulder * away; const sv = him.v + Math.cos(himYaw) * S.shoulder * away;

  let yaw = doorYaw; let pitch = doorPitch;
  
  for (let k = 0; k < 3; k += 1) {
    const y0 = yaw;
    const tilt = (t) => doorPitch + t * 0.7;
    pitch = tilt(Math.min(
      least((t) => { const p = see(y0, tilt(t), him.u, him.v, 0); return p.depth > 0.1 && p.y >= floor; }),
      least((t) => see(y0, tilt(t), door.u, door.v, door.y).y >= tiltMax),
    ));
    const p0 = pitch;
    const pan = (t) => doorYaw + t * (himYaw - doorYaw);
    yaw = pan(Math.min(
      least((t) => { const p = see(pan(t), p0, su, sv, 1.4); return p.depth > 0.1 && Math.abs(p.x) <= S.side; }),
      least((t) => Math.abs(see(pan(t), p0, door.u, door.v, door.y).x) >= panMax),
    ));
  }
  return place(yaw, pitch);
}
