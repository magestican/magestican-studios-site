








import { LIFT, carLocal, insideCar } from '../../../../web-engine/horror/lift.js';

export const CAR_CELL = 0.35;


export const cellsAlong = (size, cell) => Math.max(1, Math.ceil(size / cell - 1e-9));




export const JAMB = Object.freeze({ width: 0.22, depth: 0.3, z: -0.02 });


export const JAMB_SHOWS = 0.1;
export const CALL_PANEL = Object.freeze({ w: 0.088, h: 0.32, d: 0.04, y: 1.3, button: 0.031 });


export function callPanelAt(carWidth) {
  return {
    x: carWidth / 2 + JAMB_SHOWS / 2,
    y: CALL_PANEL.y,
    z: JAMB.z - JAMB.depth / 2 - CALL_PANEL.d / 2,
  };
}



export const BAY_LAMP = Object.freeze({ w: 1.5, h: 0.12, d: 0.1, up: 0.06, z: -0.2 });


export const FREED_AFTER = 2.4;

export const LOCK_AGAIN = 25;

export const LOCK_SAYS = 5.4;
const SIGN = Object.freeze({ locked: 0xe0402a, answers: 0x9df5d9, asleep: 0x2a4a3e, go: 0x7dffc4 });



export function liftSign(locked, metres, freed = false) {
  if (locked) return { lamp: SIGN.locked, button: SIGN.locked, says: metres < LOCK_SAYS };
  return { lamp: freed || metres < LIFT.callRadius ? SIGN.answers : SIGN.asleep, button: SIGN.go, says: false };
}




export const SHELL = Object.freeze({ rate: 5, mouth: 0.45 });

export function lensLeftIn(car, eye, him) {
  const e = carLocal(car, eye.x, eye.z);
  return Math.abs(e.v) < LIFT.width / 2 && Math.abs(e.u) < LIFT.depth / 2 + SHELL.mouth && !insideCar(car, him.x, him.z);
}





export const SILL = Object.freeze({ y: 0.006, lap: 0.02 });





export function sillSpan(bay, carDepth) {
  const f = bay.car.face;
  let mouth;
  if (f.z) mouth = ((f.z > 0 ? bay.z1 : bay.z0) - bay.car.z) * f.z;
  else mouth = ((f.x > 0 ? bay.x1 : bay.x0) - bay.car.x) * f.x;
  return { from: carDepth / 2 - SILL.lap, to: mouth + SILL.lap };
}





export const CAR_LAMP = Object.freeze({ drop: 0.12, ambient: 0.55, floor: 1.5, wall: 0.6, reach: 1.6, max: 2 });


export function carLight(p, n, h) {
  const to = [-p[0], h - CAR_LAMP.drop - p[1], -p[2]];
  const d = Math.max(0.2, Math.hypot(...to));
  const cos = Math.max(0, (to[0] * n[0] + to[1] * n[1] + to[2] * n[2]) / d);
  const fall = (at) => 1 / (1 + (at / CAR_LAMP.reach) ** 2);
  const k = (n[1] > 0.5 ? CAR_LAMP.floor : CAR_LAMP.wall) * cos * (fall(d) / fall(h - CAR_LAMP.drop));
  return Math.min(CAR_LAMP.max, CAR_LAMP.ambient + k);
}
