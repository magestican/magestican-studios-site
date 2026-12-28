


import * as THREE from 'three';
import { ball, box, fine, hoop, merge, part, rod, sweep, tube } from './parts.js';

const PLUM = '#4b2f6b';
const EYE = '#2a1a40';
const CREAM = '#fff0dc';


function dome(deep) {
  const g = ball(18, 12);
  const y = Math.cos(deep * Math.PI);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < y) p.setY(i, y);
  return g;
}






function face([x, y, z], r, way, up = 0.26, tall = 0.44) {
  const on = ( a,  h, far = 1) => {
    const flat = Math.sqrt(1 - h * h) * r * far;
    return [x + way * Math.sin(a) * flat, y + h * r * far, z + Math.cos(a) * flat];
  };
  const smile = [on(0.32, up - 0.62, 1.01), on(0.6, up - 0.76, 1.03), on(0.88, up - 0.62, 1.01)];
  return [
    
    ...[
      [0.12, 0.28],
      [0.74, 0.8],
    ].flatMap(([eye, look]) => [
      part(ball(12, 9), '#ffffff', { p: on(eye, up, 0.86), s: [0.33 * r, tall * r, 0.36 * r], g: 0.3 }),
      part(ball(9, 7), EYE, { p: on(look, up - 0.02, 1.1), s: [0.16 * r, 0.56 * tall * r, 0.17 * r] }),
      part(ball(6, 5), '#ffffff', { p: on(look - 0.07, up + 0.1, 1.24), s: 0.065 * r, g: 0.6 }),
    ]),
    part(tube(smile, 0.05 * r, 8, 5), '#ffb0a0'),
    ...[smile[0], smile[2]].map((p) => part(ball(6, 5), '#ffb0a0', { p, s: 0.052 * r })), 
    part(ball(8, 6), '#ff8f86', { p: on(-0.2, up - 0.6, 0.97), s: [0.15 * r, 0.11 * r, 0.1 * r] }),
  ];
}


function mirrored(g) {
  for (const name of ['position', 'normal']) {
    const a = g.attributes[name];
    for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
  }
  
  for (const a of Object.values(g.attributes))
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < a.itemSize; k++) {
        const [u, v] = [(i + 1) * a.itemSize + k, (i + 2) * a.itemSize + k];
        [a.array[u], a.array[v]] = [a.array[v], a.array[u]];
      }
  return g;
}

export const CREW_SHAPES = {
  bugright: () => mirrored(CREW_SHAPES.bug()),
  
  bug: () =>
    merge([
      part(ball(16, 11), PLUM, { p: [0.06, 0.32, 0], s: [0.4, 0.22, 0.34] }),
      part(ball(16, 11), PLUM, { p: [-0.42, 0.38, 0.02], s: 0.24 }),
      ...face([-0.42, 0.38, 0.02], 0.24, -1),
      ...[-1, 1].flatMap((d) => [
        part(
          tube(
            [
              [-0.4, 0.58, d * 0.08],
              [-0.46, 0.76, d * 0.12],
              [-0.6, 0.82, d * 0.14],
            ],
            0.02,
            8,
            5,
          ),
          PLUM,
        ),
        part(ball(8, 6), '#ffd23d', { p: [-0.61, 0.82, d * 0.14], s: 0.045 }),
        ...[-0.2, 0.1, 0.38].flatMap((x) => [
          part(rod(1, 6), PLUM, { p: [x, 0.04, d * 0.25], r: [-d * 0.15, 0, 0], s: [0.04, 0.2, 0.04] }),
          part(ball(8, 6), '#2f1c48', { p: [x - 0.03, 0.045, d * 0.27], s: [0.095, 0.05, 0.075] }),
        ]),
      ]),
      
      part(box(0.13, 0.17, 0.03), '#fffaf0', { p: [-0.17, 0.2, 0.36], r: [-0.2, 0, 0.1], g: 0.3 }),
      part(box(0.07, 0.03, 0.035), '#e0484e', { p: [-0.175, 0.25, 0.362], r: [-0.2, 0, 0.1] }),
    ]),
  
  bugcase: () => {
    const [cx, cy, a, b, c] = [0.1, 0.38, 0.45, 0.42, 0.42];
    const spot = ( x,  y,  s,  d) => {
      const [nx, ny] = [(x - cx) / a, (y - cy) / b];
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const flat = new THREE.Vector3(nx / a, ny / b, (d * nz) / c).normalize();
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), flat));
      return part(ball(12, 7), '#6d5a86', { p: [x, y, d * nz * c], r: [turn.x, turn.y, turn.z], s: [s, s, 0.018] });
    };
    return merge([
      part(dome(0.56), '#ffffff', { p: [cx, cy, 0], s: [a, b, c] }),
      part(hoop(1, 0.06, 6, 28), '#d6cfe2', { p: [cx, cy - 0.06, 0], r: [Math.PI / 2, 0, 0], s: [a, c, 0.5] }),
      part(ball(14, 10), '#e4dcee', { p: [-0.22, 0.45, 0], s: [0.14, 0.27, 0.3] }),
      ...[-1, 1].flatMap((d) => [
        spot(0.0, 0.62, 0.075, d),
        spot(0.28, 0.6, 0.085, d),
        spot(0.12, 0.43, 0.075, d),
        spot(0.4, 0.43, 0.055, d),
      ]),
    ]);
  },
  
  wings: () =>
    merge(
      [-1, 1].map((d) =>
        part(ball(9, 5), '#eaf8ff', { p: [0.16, 0.86, d * 0.12], r: [d * 0.5, 0, 0.6 + d * 0.15], s: [0.13, 0.34, 0.03], g: 0.35 }),
      ),
    ),
  
  ant: () =>
    merge([
      part(ball(16, 11), '#a8543a', { p: [-0.45, 0.42, 0], r: [0, 0, 0.2], s: [0.29, 0.22, 0.21] }),
      part(ball(14, 10), '#8a4230', { p: [-0.56, 0.4, 0], r: [0, 0, 0.2], s: [0.19, 0.19, 0.18] }), 
      part(ball(12, 9), '#ff8a2a', { p: [-0.06, 0.42, 0], s: [0.17, 0.15, 0.15] }),
      part(hoop(1, 0.12, 5, 16), '#fff3b0', { p: [-0.06, 0.42, 0], r: [0, Math.PI / 2, 0], s: [0.145, 0.145, 0.3], g: 0.3 }),
      part(ball(16, 11), '#c0684a', { p: [0.27, 0.58, 0], s: 0.22 }),
      ...face([0.27, 0.58, 0], 0.22, 1, 0.12, 0.36),
      part(dome(0.5), '#ffd23d', { p: [0.24, 0.7, 0], r: [0, 0, 0.12], s: [0.235, 0.2, 0.235] }),
      part(ball(16, 6), '#f5b81f', { p: [0.29, 0.705, 0.02], r: [0.06, 0, 0.12], s: [0.3, 0.025, 0.29] }),
      part(hoop(0.2, 0.03, 5, 14, Math.PI), '#fff0a0', { p: [0.24, 0.71, 0], r: [0, 0, 0.12] }),
      ...[-1, 1].flatMap((d) => [
        part(
          tube(
            [
              [0.4, 0.7, d * 0.08],
              [0.52, 0.86, d * 0.12],
              [0.64, 0.84, d * 0.14],
            ],
            0.018,
            8,
            5,
          ),
          '#7d3626',
        ),
        
        part(
          sweep(
            [
              [0.0, 0.38, 0.035, 0.035, d * 0.12],
              [0.16, 0.3, 0.03, 0.03, d * 0.2],
              [0.36, 0.33, 0.03, 0.03, d * 0.2],
            ],
            8,
            6,
          ),
          '#7d3626',
        ),
        part(ball(8, 6), '#fff3e0', { p: [0.39, 0.34, d * 0.2], s: 0.055 }),
        ...[-0.2, 0.02].flatMap((x) => [
          part(
            sweep(
              [
                [x, 0.34, 0.035, 0.035, d * 0.1],
                [x - 0.02, 0.2, 0.032, 0.032, d * 0.2],
                [x - 0.1, 0.04, 0.03, 0.03, d * 0.2],
              ],
              8,
              6,
            ),
            '#7d3626',
          ),
          part(ball(8, 6), '#4a2030', { p: [x - 0.07, 0.035, d * 0.2], s: [0.075, 0.04, 0.05] }),
        ]),
      ]),
    ]),
  
  moth: () =>
    merge([
      ...[
        [-0.46, -0.08, 0.09],
        [-0.33, -0.05, 0.115],
        [-0.19, -0.01, 0.13],
      ].map(([x, y, s], i) => part(ball(12, 8), i % 2 ? '#e0b48e' : '#c89a78', { p: [x, y, 0], s: [0.12, s, s] })),
      part(ball(14, 10), CREAM, { p: [0.06, 0.02, 0], s: [0.24, 0.18, 0.18] }),
      part(ball(12, 8), '#ffffff', { p: [0.22, 0.05, 0], r: [0, 0, 0.25], s: [0.12, 0.175, 0.175] }), 
      part(ball(14, 10), CREAM, { p: [0.4, 0.07, 0], s: 0.17 }),
      ...face([0.4, 0.07, 0], 0.17, 1),
      ...[-1, 1].flatMap((d) => [
        part(
          tube(
            [
              [0.42, 0.21, d * 0.05],
              [0.43, 0.3, d * 0.11],
              [0.49, 0.385, d * 0.17],
            ],
            0.018,
            8,
            5,
          ),
          '#c89a78',
        ),
        part(ball(10, 6), '#e0b48e', { p: [0.58, 0.44, d * 0.17], r: [0, 0, 0.55], s: [0.14, 0.05, 0.02] }), 
        part(rod(1, 5), '#c89a78', { p: [0.1, -0.22, d * 0.08], r: [0, 0, -0.3], s: [0.018, 0.12, 0.018] }),
        part(rod(1, 5), '#c89a78', { p: [-0.02, -0.21, d * 0.08], r: [0, 0, -0.3], s: [0.018, 0.12, 0.018] }),
      ]),
    ]),
  
  wing: () => {
    const sail = ( p) => {
      const o = new THREE.Shape().moveTo(0, 0);
      for (const q of p) o.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]);
      return new THREE.ShapeGeometry(o, fine(12));
    };
    const fore = sail([
      [0.22, 0.2, 0.62, 0.55, 0.62, 0.95],
      [0.62, 1.28, 0.12, 1.22, -0.2, 0.86],
      [-0.34, 0.66, -0.16, 0.14, 0, 0],
    ]);
    const hind = sail([
      [-0.04, 0.3, -0.2, 0.62, -0.48, 0.66],
      [-0.84, 0.68, -0.9, 0.26, -0.62, 0.08],
      [-0.42, -0.04, -0.15, -0.04, 0, 0],
    ]);
    const spot = ( x,  y,  r) =>
      [1, 0.66, 0.34].map((k, i) =>
        part(new THREE.CircleGeometry(r * k, fine(18)), ['#8a5a8c', '#fff0a0', '#4a2a6a'][i], { p: [x, y, 0.02 + i * 0.006] }),
      );
    const g = merge([
      part(hind, CREAM, { p: [-0.04, 0, 0], s: 1.08 }),
      part(hind, '#f0dcea', { p: [-0.045, 0.02, 0.004], s: 0.96 }),
      part(hind, '#ffffff', { p: [-0.05, 0.03, 0.008], s: 0.62 }),
      part(fore, CREAM, { p: [0.1, 0, 0.004], s: 1.06 }),
      part(fore, '#ffffff', { p: [0.1, 0.02, 0.012], s: 0.95 }),
      part(fore, '#eed6e6', { p: [0.1, 0.02, 0.016], s: 0.56 }),
      ...spot(0.27, 0.82, 0.15),
      ...spot(-0.5, 0.38, 0.1),
    ]);
    
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.9, 0.43);
    return g;
  },
};
