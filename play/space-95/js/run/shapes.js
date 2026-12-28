


import * as THREE from 'three';
import { CREW_SHAPES } from './crew.js';
import { OFFICE } from './office.js';
import { ball, block, cone, drawnAt, hoop, lathe, merge, part, ring, rod, some, sweep, tube, turned } from './parts.js';


const SHAPES = {
  ...OFFICE,
  ...CREW_SHAPES,
  
  fern: () => {
    const at = ( k) => [k * k * 0.75, Math.sin(k * 1.75) * 1.0, 0];
    return merge([
      part(tube([at(0), at(0.3), at(0.6), at(0.85), at(1)], 0.022), '#d8e8c0'),
      part(cone(4), '#ffffff', { p: [0.74, 0.985, 0], r: [0, 0, -1.7], s: [0.03, 0.12, 0.015] }), 
      ...Array.from({ length: 26 }, (_, i) => {
        const k = 0.2 + (i >> 1) * 0.064;
        const [x, y] = at(k);
        const [x1, y1] = at(k + 0.01);
        const side = i % 2 ? 1 : -1;
        const len = 0.36 * Math.min(1, 0.45 + k * 1.3) * (1.06 - k);
        const along = Math.atan2(x - x1, y1 - y); 
        return part(cone(4), '#ffffff', { p: [x, y, 0], r: [side * 0.25, 0, along + side * 1.05], s: [0.045, len, 0.015] });
      }),
    ]);
  },
  
  curl: () => {
    const pts = [
      [0, 0, 0],
      [0.02, 0.4, 0],
    ];
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI - (i / 18) * Math.PI * 3.2;
      const r = 0.24 * (1 - i / 24);
      pts.push([0.24 + Math.cos(a) * r, 0.72 + Math.sin(a) * r, 0]);
    }
    return merge([part(tube(pts, 0.045, 60, 7), '#ffffff')]);
  },
  apple: () =>
    merge([
      part(
        turned(
          [
            [0, 0.06],
            [0.1, 0.04],
            [0.2, 0],
            [0.35, 0.08],
            [0.47, 0.32],
            [0.52, 0.58],
            [0.46, 0.81],
            [0.31, 0.93],
            [0.16, 0.91],
            [0.06, 0.83],
            [0, 0.79],
          ],
          44, 
          4,
        ),
        '#ffffff',
      ),
      part(
        tube(
          [
            [0, 0.79, 0],
            [0.03, 1, 0],
            [0.12, 1.14, 0],
          ],
          0.03,
          12,
          8,
        ),
        '#6a4630',
      ),
      part(ball(14, 8), '#86c84a', { p: [0.24, 1.07, 0], r: [0.3, 0, 0.35], s: [0.2, 0.03, 0.1] }),
    ]),
  
  core: () => {
    const bitten = ( pts) => {
      const g = turned(pts, 30, 3);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        const bite = Math.abs(Math.cos(2.5 * Math.atan2(x, z) + 0.5));
        const edge = Math.exp(-(((y - 1.1) / 0.12) ** 2)) - Math.exp(-(((y - 0.26) / 0.12) ** 2));
        const waist = 1 - 0.12 * bite * Math.exp(-(((y - 0.68) / 0.3) ** 2));
        p.setXYZ(i, x * waist, y + 0.08 * (bite - 0.6) * edge, z * waist);
      }
      g.computeVertexNormals();
      return g;
    };
    const RED = '#ff5040';
    return merge([
      part(
        bitten([
          [0, 0.06],
          [0.2, 0],
          [0.44, 0.03],
          [0.62, 0.14],
          [0.65, 0.26],
        ]),
        RED,
      ),
      part(
        bitten([
          [0.65, 0.26],
          [0.48, 0.34],
          [0.35, 0.52],
          [0.31, 0.72],
          [0.37, 0.9],
          [0.52, 1.04],
          [0.66, 1.1],
        ]),
        '#fff0c0',
      ),
      part(
        bitten([
          [0.66, 1.1],
          [0.64, 1.21],
          [0.5, 1.31],
          [0.28, 1.32],
          [0.1, 1.25],
          [0, 1.21],
        ]),
        RED,
      ),
      part(
        tube(
          [
            [0, 1.21, 0],
            [0.04, 1.42, 0],
            [0.2, 1.57, 0],
          ],
          0.04,
          12,
          8,
        ),
        '#6a4630',
      ),
    ]);
  },
  
  pencil: () =>
    merge([
      part(rod(1, 6), '#ffc23d', { p: [0, 0.1, 0], s: [0.055, 0.74, 0.055] }),
      part(rod(1, 20), '#c9d2dc', { p: [0, 0.84, 0], s: [0.058, 0.07, 0.058] }),
      part(rod(0.9, 20), '#ff8aa0', { p: [0, 0.91, 0], s: [0.055, 0.09, 0.055] }),
      part(cone(6), '#f0d2a0', { p: [0, 0.1, 0], r: [Math.PI, 0, 0], s: [0.055, 0.14, 0.055] }),
    ]),
  clip: () =>
    merge([
      part(
        tube(
          [
            [-0.1, 0, 0],
            [-0.13, 0.5, 0],
            [-0.13, 0.85, 0],
            [0, 1, 0],
            [0.13, 0.85, 0],
            [0.13, 0.3, 0],
            [0.03, 0.17, 0.03],
            [-0.07, 0.3, 0.03],
            [-0.07, 0.72, 0.03],
            [0, 0.82, 0.03],
            [0.06, 0.72, 0.03],
            [0.06, 0.4, 0.03],
          ],
          0.024,
          80,
          8,
        ),
        '#dfe8f4',
      ),
    ]),
  mug: () =>
    merge([
      part(
        lathe(
          [
            [0, 0.02],
            [0.4, 0],
            [0.45, 0.06],
            [0.45, 1],
            [0.42, 1.02],
            [0.39, 1],
            [0.39, 0.86],
            [0, 0.86],
          ],
          48,
        ),
        '#ffffff',
      ),
      part(hoop(0.24, 0.06, 12, 28, Math.PI), '#ffffff', { p: [0.44, 0.52, 0], r: [0, 0, -Math.PI / 2] }),
      part(rod(1, 48), '#6a3f28', { p: [0, 0.86, 0], s: [0.39, 0.02, 0.39] }),
      part(rod(1, 48), '#ff8a3d', { p: [0, 0.3, 0], s: [0.455, 0.16, 0.455] }),
    ]),
  
  puff: () => {
    const n = some(70);
    const fat = (70 / n) ** 0.35; 
    return merge([
      part(rod(0.7, 6), '#a8c890', { s: [0.014, 0.72, 0.014] }),
      part(ball(8, 6), '#c8a878', { p: [0, 0.74, 0], s: 0.045 }),
      ...Array.from({ length: n }, (_, i) => {
        const y = 1 - (i / (n - 1)) * 1.9;
        const a = i * 2.4;
        const f = Math.sqrt(Math.max(0, 1 - y * y));
        const d = new THREE.Vector3(Math.cos(a) * f, y, Math.sin(a) * f);
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
        return merge([
          part(cone(3), '#fff8f0', { p: [0, 0.74, 0], r: [e.x, e.y, e.z], s: [0.006, 0.25, 0.006], g: 0.2 }),
          part(ball(5, 4), '#ffffff', { p: [d.x * 0.25, 0.74 + d.y * 0.25, d.z * 0.25], s: 0.026 * fat, g: 0.45 }),
        ]);
      }),
    ]);
  },
  lamp: () =>
    merge([
      part(
        turned(
          [
            [0.26, 0, 1],
            [0.27, 0.02],
            [0.25, 0.05],
            [0.12, 0.07],
            [0, 0.075],
          ],
          36,
          3,
        ),
        '#ff8a3d',
      ),
      part(rod(1, 12), '#3a4a7a', { p: [0, 0.04, 0], r: [0, 0, 0.42], s: [0.025, 0.52, 0.025] }),
      part(rod(1, 12), '#3a4a7a', { p: [-0.21, 0.5, 0], r: [0, 0, -0.85], s: [0.025, 0.5, 0.025] }),
      part(ball(16, 12), '#ffd34d', { p: [-0.21, 0.5, 0], s: 0.045 }),
      part(
        turned(
          [
            [0.05, 0.1],
            [0.13, 0.04],
            [0.2, -0.1, 1],
            [0.215, -0.1, 1],
            [0.185, -0.01],
            [0.13, 0.08],
            [0.07, 0.13, 1],
            [0.06, 0.18],
            [0.035, 0.2],
            [0, 0.205],
          ],
          36,
          3,
        ),
        '#ff8a3d',
        { p: [0.2, 0.82, 0], r: [0, 0, 0.35] },
      ),
      part(ball(20, 14), '#fff0b0', { p: [0.23, 0.75, 0], s: 0.085, g: 1 }),
    ]),
  
  clock: () =>
    merge([
      part(rod(1, 64), '#ff5a5a', { p: [0, 0.5, -0.12], r: [Math.PI / 2, 0, 0], s: [0.42, 0.24, 0.42] }),
      part(rod(1, 64), '#fff6e2', { p: [0, 0.5, 0.1], r: [Math.PI / 2, 0, 0], s: [0.36, 0.04, 0.36], g: 0.8 }),
      ...ring(12, (a) => part(ball(5, 4), '#3a2a5a', { p: [Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3, 0.15], s: 0.018 })),
      ...[-1, 1].map((d) => part(ball(24, 16), '#ffe08a', { p: [d * 0.24, 0.95, 0], r: [0, 0, -d * 0.5], s: [0.16, 0.12, 0.13], g: 0.35 })),
      ...[-1, 1].map((d) => part(rod(1, 12), '#ffd34d', { p: [d * 0.24, 0.02, 0], r: [0, 0, d * 0.35], s: [0.035, 0.2, 0.035] })),
    ]),
  
  clock_hour: () => merge([part(rod(1, 4), '#3a2a5a', { p: [0, 0.5, 0.16], s: [0.018, 0.19, 0.01] })]),
  clock_minute: () => merge([part(rod(1, 4), '#3a2a5a', { p: [0, 0.5, 0.16], s: [0.013, 0.28, 0.01] })]),
  sign: () =>
    merge([
      part(rod(1, 6), '#8a5a3c', { s: [0.045, 1, 0.045] }),
      part(new THREE.BoxGeometry(0.75, 0.26, 0.05), '#fff6e2', { p: [0.16, 0.82, 0.05] }),
      part(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 3), '#fff6e2', { p: [0.6, 0.82, 0.05], r: [Math.PI / 2, Math.PI / 2, 0] }),
      part(new THREE.BoxGeometry(0.5, 0.08, 0.03), '#ff8a3d', { p: [0.18, 0.82, 0.09] }),
    ]),
  rock: () => merge([part(new THREE.IcosahedronGeometry(0.5, 1), '#ffffff', { p: [0, 0.25, 0], s: [1.2, 0.8, 1] })]),
  
  snail: () =>
    merge([
      part(
        sweep([
          [-0.95, 0.02, 0.012, 0.02],
          [-0.72, 0.05, 0.05, 0.1],
          [-0.35, 0.1, 0.1, 0.18],
          [0.1, 0.13, 0.13, 0.2],
          [0.45, 0.16, 0.15, 0.18],
          [0.66, 0.32, 0.13, 0.14],
          [0.74, 0.5, 0.12, 0.13],
          [0.8, 0.62, 0.06, 0.07],
        ]),
        '#ffcf98',
      ),
      part(ball(20, 14), '#ffcf98', { p: [0.8, 0.56, 0], r: [0, 0, -0.15], s: [0.19, 0.145, 0.155] }),
      part(ball(10, 8), '#ff9a86', { p: [0.8, 0.51, 0.125], s: [0.045, 0.03, 0.03] }), 
      part(
        tube(
          [
            [0.86, 0.5, 0.13],
            [0.91, 0.475, 0.105],
            [0.96, 0.5, 0.06],
          ],
          0.011,
          8,
          5,
        ),
        '#6a2f3a',
      ), 
      ...[-1, 1].flatMap((d) => {
        const [x, y, z] = [0.86 + d * 0.07, 0.86 + d * 0.025, d * 0.07];
        return [
          part(
            tube(
              [
                [0.8 + d * 0.03, 0.64, z * 0.7],
                [0.82 + d * 0.05, 0.76, z],
                [x, y, z],
              ],
              0.026,
              8,
              7,
            ),
            '#ffcf98',
          ),
          part(ball(14, 10), '#ffffff', { p: [x, y, z], s: 0.068 }),
          part(ball(10, 8), '#2a1a40', { p: [x + 0.03, y, z + 0.035], s: 0.038 }),
        ];
      }),
      
      part(block(0.46, 0.27, 0.3, 0.02), '#d8a263', { p: [-0.16, 0.95, 0], r: [0, 0, 0.09] }),
      part(block(0.035, 0.285, 0.315, 0.008), '#e0484e', { p: [-0.24, 0.942, 0], r: [0, 0, 0.09] }),
      part(block(0.475, 0.035, 0.315, 0.008), '#e0484e', { p: [-0.16, 0.95, 0], r: [0, 0, 0.09] }),
      part(block(0.09, 0.075, 0.02, 0.006), '#fff6e2', { p: [0.0, 1.03, 0.15], r: [0, 0, 0.09] }),
    ]),
  
  shell: () => {
    const [TURNS, WIDE] = [2.75, 0.35]; 
    
    const at = (k) => {
      const far = WIDE * 2 ** ((k - 1) * TURNS);
      const a = -0.75 + (1 - k) * TURNS * Math.PI * 2;
      return [-0.13 + Math.cos(a) * far, 0.47 + Math.sin(a) * far, 0.37 * far, 0.6 * far, 0.18 * (1 - far / WIDE)];
    };
    const line = ( a,  b,  n, fat = 1) =>
      Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n).map((v, j) => (j === 2 || j === 3 ? v * fat : v)));
    return merge([
      part(sweep(line(0, 1, 40), 84, 14), '#ffffff'),
      part(ball(10, 8), '#ffffff', { p: [-0.13, 0.47, 0.13], s: [0.075, 0.075, 0.07] }), 
      ...Array.from({ length: 11 }, (_, i) => {
        const k = 0.42 + i * 0.052;
        return part(sweep(line(k, k + 0.014, 3, 1.03), 8, 14), '#c9bcd8');
      }),
      part(sweep(line(0.985, 1, 3, 1.14), 8, 14), '#fff0d8'), 
    ]);
  },
  
  silk: () => merge([part(rod(1, 7), '#ffffff', { p: [-0.5, 0, 0], r: [0, 0, -Math.PI / 2], g: 0.35 })]),
  
  pushpin: () =>
    merge([
      part(rod(1, 10), '#dfe8f4', { s: [0.03, 0.4, 0.03] }),
      part(
        turned(
          [
            [0, 0.34, 1],
            [0.26, 0.345],
            [0.31, 0.385],
            [0.27, 0.43],
            [0.2, 0.45, 1],
            [0.145, 0.54],
            [0.125, 0.68],
            [0.155, 0.8],
            [0.2, 0.85, 1],
            [0.25, 0.875],
            [0.265, 0.92],
            [0.24, 0.97],
            [0.14, 0.99],
            [0, 1],
          ],
          28,
          2,
        ),
        '#ffffff',
      ),
    ]),
};


const own = new Map();




export function bring(shapes = {}) {
  for (const [name, make] of Object.entries(shapes)) {
    if (name in SHAPES || (own.get(name) ?? make) !== make) throw new Error(`the shape ${name} is somebody else's`);
    own.set(name, make);
  }
}


const made = new Map();

export function shape(name, level = 0) {
  const key = `${name}|${level}`;
  if (!made.has(key)) {
    const make = own.get(name) ??  (SHAPES)[name];
    if (!make) throw new Error(`no shape called ${name}`);
    made.set(key, drawnAt(level, make));
  }
  return  (made.get(key));
}
