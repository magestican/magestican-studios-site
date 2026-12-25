













export const PLATES = Object.freeze({
  title: { eye: [1.05, 2.2, 12.85], look: [0.2, 2.9, 0], fov: 92, feet: [0.2, 0.02, 0.6, 0.12] },
  moonFarm: { eye: [5.1, 0.98, 1.7], look: [1.2, 0.95, 1.35], fov: 92, feet: [0.2, 0.02, 0.55, 0.1] },
  call: { eye: [3.65, 1.5, 3.42], look: [1.4, 1.22, 2.95], fov: 92, feet: [0.15, 0.02, 0.6, 0.12] },
  ship: { eye: [1.8, 0.95, 6.9], look: [-2.95, 4.9, -2.6], fov: 111, feet: [0.2, 0.02, 0.6, 0.12] },
  transit: { eye: [0.9, 0.55, 8.8], look: [-0.6, 0.8, 0], fov: 108 },
  crash: { eye: [-3.0, 1.45, 10.5], look: [5.0, 5.4, -4.5], fov: 114 },
  wreck: { eye: [4.4, 1.57, 5.9], look: [1.5, 0.85, 0.2], fov: 94, feet: [0.2, 0.02, 0.7, 0.15] },
});


export const TRANSIT_REST = Object.freeze([1.4, 0.6, 0]);

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };


export function axes(eye, look) {
  const f = unit(sub(look, eye)); const r = unit(cross(f, [0, 1, 0]));
  return { r, u: cross(r, f), f };
}


export function onPlate(plate, dir) {
  const { r, u, f } = axes(plate.eye, plate.look); const z = dot(dir, f);
  if (z <= 0) return null;
  const t = Math.tan((plate.fov * Math.PI) / 360) * z;
  return [dot(dir, r) / t, dot(dir, u) / t];
}
