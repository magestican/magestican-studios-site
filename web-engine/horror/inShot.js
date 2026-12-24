





















import { cameraFor, createCameraState, projectPoint } from './dollyCamera.js';
import { emergeAt } from './entrance.js';
import { corners, insideLevel, routeLength, routePointAt } from './level.js';


export const LENSES = Object.freeze([
  Object.freeze({ aspect: 390 / 620, mobile: true, touchBand: 0.28 }),
  Object.freeze({ aspect: 390 / 844, mobile: true, touchBand: 0.235 }),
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


export function noWall(plan, eye, to) {
  const x = to.x - eye.x; const z = to.z - eye.z;
  const n = Math.max(1, Math.ceil(Math.hypot(x, z) / 0.15));
  for (let i = 0; i <= n; i += 1) if (!insideLevel(plan, eye.x + (x * i) / n, eye.z + (z * i) / n, 0.02)) return false;
  return true;
}


export function mouthOn(plan, cam, aspect, g) {
  const at = projectPoint(cam, { x: g.x + g.nx * 0.1, y: IN_SHOT.mouth[g.kind], z: g.z + g.nz * 0.1 }, aspect);
  return { ...at, clear: noWall(plan, cam.eye, { x: g.x + g.nx * 0.3, z: g.z + g.nz * 0.3 }) };
}

export const onScreen = (m, edge = IN_SHOT.edge) => m.clear && m.depth > IN_SHOT.near
  && Math.abs(m.x) < edge && Math.abs(m.y) < edge;







export function inShot(plan, s, g, aspect = null) {
  const far = (l) => Math.abs(Math.log(l.aspect / aspect));
  const all = lenses(plan, s);
  const ask = aspect ? [all.reduce((a, b) => (far(b) < far(a) ? b : a))] : all;
  return ask.every((l) => onScreen(mouthOn(plan, l.cam, l.aspect, g)));
}



export const PAST = Object.freeze({
  tall: 1.8, chicken: Object.freeze({ y: 0.35, beside: 0.36 }), porker: Object.freeze({ y: 0.9, beside: 0 }),
});


export const eyesAt = (plan, s) => lenses(plan, s).map((l) => l.cam.eye);



export function onTheLine(eye, to, at, r, h) {
  const dx = to.x - eye.x; const dz = to.z - eye.z;
  const t = ((at.x - eye.x) * dx + (at.z - eye.z) * dz) / (dx * dx + dz * dz);
  const off = Math.hypot(eye.x + dx * t - at.x, eye.z + dz * t - at.z);
  if (!(t > 0 && t < 1 && off < r)) return false;
  const leaves = Math.min(1, t + Math.sqrt(r * r - off * off) / Math.hypot(dx, dz));
  return eye.y + (to.y - eye.y) * leaves < h;
}


export const OFF_LINE = Object.freeze([0, -0.4, 0.4]);




export function pastHim(plan, s, g, species) {
  const him = routePointAt(plan, Math.min(routeLength(plan), s));
  const to = { ...emergeAt(g, 1), y: PAST[species].y };
  const { dir } = him;
  return eyesAt(plan, s).every((eye) => noWall(plan, eye, to) && OFF_LINE.every((m) => (
    !onTheLine(eye, to, { x: him.x - dir.z * m, z: him.z + dir.x * m }, PAST[species].beside, PAST.tall))));
}


export const CUT = Object.freeze({ before: 1, after: 1.1 });

const cornersOf = new WeakMap();






export function walkedOn(plan, s, m) {
  if (!cornersOf.has(plan)) cornersOf.set(plan, corners(plan).map((c) => c.progress));
  let to = s + m;
  for (const c of cornersOf.get(plan)) {
    if (s < c - CUT.before && to >= c - CUT.before) to += CUT.before + CUT.after;
  }
  return to;
}
