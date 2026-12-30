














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
  
  
  panFar: 1.2,
  sideFar: 1.02,
  
  
  tiltPortrait: 0.46,
  side: 0.72, 
  shoulder: 0.27,
  
  
  lying: 0.85,
  tiltLying: 1.2,
  
  
  
  wide: 2,
  acrossWide: 110,
  panWide: 0.5,
  tiltWide: 0.9,
  tiltLyingWide: 1.7,
  toHimWide: 0.55, 
  bandWide: 0.16,
  mateIn: 0.93, 
  mateFov: 66, 
});


export function liftFov(aspect) {
  const S = LIFT_SHOT;
  if (aspect < 1) return S.fovPortrait;
  return aspect <= S.wide ? S.fov : (Math.atan(Math.tan((S.acrossWide * Math.PI) / 360) / aspect) * 360) / Math.PI;
}







export const LET_GO = 3;
export const lensFree = (was, ride, dist) => ride.phase === 'clear' && ride.rise > 0 && (!!was || dist > LET_GO);

const RIDES = new Set(['riding', 'settling', 'arriving', 'clear']);






export function rideFilms(ride, { inside = false, free = false } = {}) {
  if (ride.phase === 'closing' || ride.phase === 'held') return inside;
  if (!RIDES.has(ride.phase)) return false;
  return ride.phase !== 'clear' || (ride.rise > 0 && !free);
}





export function liftShotSide(v, lyingV = null) { return (lyingV ?? v) > (lyingV === null ? 0.25 : 0) ? -1 : 1; }


function least(ok) {
  if (ok(0)) return 0;
  let lo = 0; let hi = 1;
  for (let i = 0; i < 14; i += 1) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
  return hi;
}





export function liftShot({ car, player, aspect, band, side = 1, lies = false, mate = null }) {
  const S = LIFT_SHOT;
  const eu = -(LIFT.depth / 2 - S.back); const ev = side * S.across;
  const eye = { ...carWorld(car, eu, ev), y: S.height };
  const wide = aspect > S.wide; let fov = liftFov(aspect);
  const place = (yaw, pitch) => ({
    eye, fov, hold: !lies,   
    target: { ...carWorld(car, eu + Math.cos(yaw) * 8, ev + Math.sin(yaw) * 8), y: eye.y - 8 * Math.tan(pitch) },
  });
  const him = carLocal(car, player.x, player.z);
  const door = { u: LIFT.depth / 2, v: 0, y: LIFT.height / 2 };
  const doorFlat = Math.hypot(door.u - eu, door.v - ev);
  const doorYaw = Math.atan2(door.v - ev, door.u - eu);
  const doorPitch = Math.atan2(eye.y - door.y, doorFlat);
  const himYaw = Math.atan2(him.v - ev, him.u - eu);
  const floor = -1 + 2 * ((Number.isFinite(band) ? band : wide ? S.bandWide : S.bandDefault) + S.gap);
  const see = (yaw, pitch, u, v, y) => projectPoint(place(yaw, pitch), { ...carWorld(car, u, v), y }, aspect);
  
  const tiltMax = lies ? (wide ? S.tiltLyingWide : S.tiltLying) : aspect < 1 ? S.tiltPortrait : wide ? S.tiltWide : S.third;
  const panMax = aspect < 1 ? S.panPortrait : wide ? S.panWide : S.third;
  const away = Math.sign(himYaw - doorYaw) || 1;
  const su = him.u - Math.sin(himYaw) * S.shoulder * away; const sv = him.v + Math.cos(himYaw) * S.shoulder * away;

  
  const lu = him.u - (lies ? Math.cos(himYaw) * S.lying : 0); const lv = him.v - (lies ? Math.sin(himYaw) * S.lying : 0);

  
  const beside = [];
  if (aspect >= 1 && mate) {
    const b = carLocal(car, mate.x, mate.z); const h = mate.head ? carLocal(car, mate.head.x, mate.head.z) : b;
    beside.push([b.u, b.v, mate.head ? 0.15 : 0], [h.u, h.v, mate.head ? 0.15 : 1.85]);
  }
  
  const tops = lies ? beside.filter(([, , y]) => y > 1) : [[him.u, him.v, 1.85]];
  const hatOut = (y0, p) => tops.some(([u, v, y]) => see(y0, p, u, v, y).y >= S.mateIn);

  let yaw = doorYaw; let pitch = doorPitch;
  const aim = () => {
    yaw = doorYaw; pitch = doorPitch;
    
    for (let k = 0; k < 3; k += 1) {
      const y0 = yaw;
      const tilt = (t) => doorPitch + t * 0.7;
      pitch = tilt(Math.min(
        least((t) => { const p = see(y0, tilt(t), lu, lv, 0); return p.depth > 0.1 && p.y >= floor; }),
        least((t) => see(y0, tilt(t), door.u, door.v, door.y).y >= tiltMax),
      ));
      if (beside.length) pitch = Math.max(pitch, tilt(Math.min(
        least((t) => [...beside, [lu, lv, 0]].every(([u, v, y]) => { const p = see(y0, tilt(t), u, v, y); return p.depth > 0.1 && p.y >= (lies ? floor : -S.mateIn); })),
        least((t) => hatOut(y0, tilt(t))),
      )));
      const p0 = pitch;
      const pan = (t) => doorYaw + t * (himYaw - doorYaw);
      const himIn = (side) => least((t) => { const p = see(pan(t), p0, su, sv, 1.4); return p.depth > 0.1 && Math.abs(p.x) <= side; });
      const doorAt = (x) => least((t) => Math.abs(see(pan(t), p0, door.u, door.v, door.y).x) >= x);
      yaw = pan(Math.max(
        Math.min(Math.max(wide ? S.toHimWide : 0, himIn(S.side)), doorAt(panMax)),
        aspect < 1 ? Math.min(himIn(S.sideFar), doorAt(S.panFar)) : 0,
      ));
    }
  };
  aim();
  if (wide && beside.length) {
    
    const whole = [...beside, ...tops, [lu, lv, 0]];
    const room = lies ? (S.mateIn - floor) / 2 : S.mateIn;   
    const narrow = fov;
    for (let k = 0; k < 2; k += 1) {
      const down = whole.map(([u, v, y]) => Math.atan2(eye.y - y, Math.max(0.1, (u - eu) * Math.cos(yaw) + (v - ev) * Math.sin(yaw))));
      const half = (Math.max(...down) - Math.min(...down)) / 2;
      fov = Math.max(narrow, Math.min(S.mateFov, (Math.atan(Math.tan(half) / (room - 0.01)) * 360) / Math.PI));
      if (fov === narrow) break;
      aim();
    }
  }
  return place(yaw, pitch);
}











export const HATCH_SHOT = Object.freeze({
  u: -1.39, v: 1.2, 
  y: 1.9, yDoors: 0.42, past: Object.freeze([0.2, 0.75]), 
  fov: 78,
  fovPortrait: 90,
  wider: Object.freeze([0, 6, 12, 18]), 
  near: 0.85, 
  edge: 0.94, 
  boots: -0.52, 
  bootsWide: -0.9,
  shoulder: 0.27,
  head: Object.freeze([[0.5, 0, 2.4], [0.45, 0, 1.75], [0.5, -0.4, 2], [0.5, 0.4, 2]]), 
});


export function hatchCorner(car, player, corner) {
  const S = HATCH_SHOT; const him = carLocal(car, player.x, player.z);
  const far = (side) => Math.hypot(him.u - S.u, him.v - S.v * side);
  return far(corner) < S.near && far(-corner) > far(corner) ? -corner : corner;
}


export function hatchShot(q) {
  let shot = null;
  for (const more of q.aspect < 1 ? HATCH_SHOT.wider : [0]) { shot = hatchAim(q, more); if (shot.holds) break; }
  return { eye: shot.eye, target: shot.target, fov: shot.fov };
}

function hatchAim({ car, player, aspect, side = 1 }, more) {
  const S = HATCH_SHOT; const tall = aspect < 1; const eu = S.u; const ev = S.v * side;
  const him = carLocal(car, player.x, player.z);
  const past = Math.max(0, Math.min(1, (him.u - S.past[0]) / (S.past[1] - S.past[0])));
  const eye = { ...carWorld(car, eu, ev), y: S.y + (S.yDoors - S.y) * past }; const fov = (tall ? S.fovPortrait : S.fov) + more;
  const place = (yaw, pitch) => ({ eye, fov, target: { ...carWorld(car, eu + Math.cos(yaw) * 2, ev + Math.sin(yaw) * 2), y: eye.y + 2 * Math.tan(pitch) } });
  const across = Math.atan2(him.v - ev, him.u - eu);
  const du = -Math.sin(across) * S.shoulder; const dv = Math.cos(across) * S.shoulder;
  const man = [[him.u, him.v, 0], ...[0.9, 1.85].flatMap((y) => [[him.u + du, him.v + dv, y], [him.u - du, him.v - dv, y]])];
  const low = tall ? S.boots : S.bootsWide;
  
  const yaw = across / 2 + Math.atan2(-ev, S.head[0][0] - eu) / 2; let pitch = 0;
  
  const into = (all, his, a, b) => {
    const [lo, hi] = [Math.min(...all), Math.max(...all)];
    if (hi - lo <= b - a) return (a + b) / 2 - (lo + hi) / 2;
    const [l, h] = [Math.min(...his), Math.max(...his)];
    return Math.abs(l - lo) < Math.abs(h - hi) ? a - l : b - h;
  };
  const half = Math.tan((fov * Math.PI) / 360);
  let holds = false;
  for (let k = 0; k < 8; k += 1) {
    const see = ([u, v, y]) => projectPoint(place(yaw, pitch), { ...carWorld(car, u, v), y }, aspect);
    const his = man.map(see); const all = [...his, ...S.head.map(see)];
    const xs = all.map((p) => p.x); holds = Math.max(...xs) - Math.min(...xs) <= 2 * S.edge;
    const dy = into(all.map((p) => p.y), his.map((p) => p.y), low, S.edge);
    pitch -= Math.atan(dy * half) * 0.7;
  }
  return { ...place(yaw, pitch), holds };
}
