

















import { cameraFor, createCameraState, projectPoint } from './dollyCamera.js';
import { insideLevel, routeLength, routePointAt } from './level.js';


export const LENSES = Object.freeze([
  Object.freeze({ aspect: 390 / 620, mobile: true, touchBand: 0.36 }),
  Object.freeze({ aspect: 390 / 844, mobile: true, touchBand: 0.31 }),
  Object.freeze({ aspect: 1440 / 860, mobile: false }),
]);

export const IN_SHOT = Object.freeze({
  edge: 0.88,       
  near: 1.5,        
  step: 0.2,        
  mouth: Object.freeze({ duct: 0.6, breach: 1.1, drop: 2.75 }),   
});

const lensAt = new WeakMap();
function lenses(plan, s) {
  let mine = lensAt.get(plan);
  if (!mine) { mine = new Map(); lensAt.set(plan, mine); }
  const end = routeLength(plan);
  const k = Math.round(Math.max(0, Math.min(end, s)) / IN_SHOT.step);
  if (!mine.has(k)) {
    const q = routePointAt(plan, Math.min(end, k * IN_SHOT.step));
    const him = { x: q.x, z: q.z, yaw: Math.atan2(-q.dir.x, q.dir.z), vx: 0, vz: 0 };
    mine.set(k, LENSES.map((o) => {
      const opts = { ...o, shutBay: true };
      const state = createCameraState(plan, him, 'auto', opts);
      return { aspect: o.aspect, cam: cameraFor(plan, him, 'auto', state, 0, opts) };
    }));
  }
  return mine.get(k);
}


export function mouthOn(plan, cam, aspect, g) {
  const at = projectPoint(cam, { x: g.x + g.nx * 0.1, y: IN_SHOT.mouth[g.kind], z: g.z + g.nz * 0.1 }, aspect);
  const x = g.x + g.nx * 0.3 - cam.eye.x; const z = g.z + g.nz * 0.3 - cam.eye.z;
  const n = Math.max(1, Math.ceil(Math.hypot(x, z) / 0.15));
  let clear = true;
  for (let i = 0; clear && i <= n; i += 1) {
    clear = insideLevel(plan, cam.eye.x + (x * i) / n, cam.eye.z + (z * i) / n, 0.02);
  }
  return { ...at, clear };
}

export const onScreen = (m, edge = IN_SHOT.edge) => m.clear && m.depth > IN_SHOT.near
  && Math.abs(m.x) < edge && Math.abs(m.y) < edge;


export const inShot = (plan, s, g) => lenses(plan, s).every((l) => onScreen(mouthOn(plan, l.cam, l.aspect, g)));
