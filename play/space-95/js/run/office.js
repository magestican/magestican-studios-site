

import * as THREE from 'three';
import { ball, block, box, cone, merge, part, ring, rod, rounded, slab, tube, turned } from './parts.js';

const INK = '#4d2157';
const PAGE = '#fffaf0';
const MINT = '#22b48c';


const page = () => [
  part(box(0.66, 0.84, 0.03), INK, { p: [0, 0.4, -0.02] }),
  part(box(0.62, 0.8, 0.03), PAGE, { p: [0, 0.4, 0], g: 0.25 }),
];

const tick = ( y,  s) => [
  part(box(0.13, 0.32, 0.04), MINT, { p: [-0.17 * s, y - 0.06 * s, 0.04], r: [0, 0, 0.75], s, g: 0.3 }),
  part(box(0.13, 0.66, 0.04), MINT, { p: [0.1 * s, y + 0.06 * s, 0.045], r: [0, 0, -0.6], s, g: 0.3 }),
];






function stapler(enamel) {
  const STEEL = '#eef3fa';
  const pin = [0.78, 0.27];
  const open = -0.25; 
  const at = ( x,  y, z = 0) => ({
    p: [pin[0] + x * Math.cos(open) - y * Math.sin(open), pin[1] + x * Math.sin(open) + y * Math.cos(open), z],
    r: [0, 0, open],
  });
  
  const back = new THREE.CatmullRomCurve3(
    [
      [0.16, 0.12],
      [0.14, 0.26],
      [-0.1, 0.37],
      [-0.6, 0.41],
      [-1.15, 0.37],
      [-1.5, 0.29],
      [-1.66, 0.18],
      [-1.64, 0.09],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  )
    .getPoints(36)
    .map((p) => [p.x, p.y]);
  const foot = [
    [-0.98, 0.02],
    [0.98, 0.02],
    [0.99, 0.3],
    [0.9, 0.4],
    [0.68, 0.4],
    [0.52, 0.22],
    [0.3, 0.17],
    [-0.92, 0.15],
    [-0.99, 0.1],
  ];
  return merge([
    part(box(1.96, 0.34, 0.48), '#2b3348', { p: [0, -0.13, 0] }), 
    part(slab(foot, 0.52), enamel),
    part(box(0.36, 0.05, 0.36), STEEL, { p: [-0.74, 0.18, 0], g: 0.25 }),
    part(box(1.76, 0.13, 0.3), STEEL, { ...at(-0.94, 0.03), g: 0.25 }),
    part(box(1.5, 0.025, 0.315), '#8d9ab2', at(-0.95, 0.03)),
    part(box(0.05, 0.19, 0.33), '#8d9ab2', at(-1.82, 0.02)),
    part(slab(back, 0.42), enamel, at(0, 0)),
    part(rod(1, 18), STEEL, { p: [pin[0], pin[1] + 0.03, -0.29], r: [Math.PI / 2, 0, 0], s: [0.08, 0.58, 0.08], g: 0.2 }),
  ]);
}

export const OFFICE = {
  
  note: () => {
    const g = new THREE.PlaneGeometry(0.8, 0.8, 1, 4).translate(0, 0.42, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 - 0.35 * p.getY(i) ** 2);
    g.computeVertexNormals();
    return merge([part(g, '#ffffff')]);
  },
  
  shred: () =>
    merge(
      [-0.7, 0, 0.7].map((a, i) => {
        const g = new THREE.PlaneGeometry(0.09, 1, 1, 5).translate(0, 0.5, 0);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const y = p.getY(k);
          p.setXYZ(k, p.getX(k) + a * 0.45 * y * y, y - 0.32 * Math.abs(a) * y * y, 0.12 * Math.sin(y * 6 + i));
        }
        g.computeVertexNormals();
        return part(g, i === 1 ? '#ffffff' : '#eaf4e4', { p: [a * 0.1, 0, i * 0.05], s: [1, 0.7 + 0.25 * i, 1] });
      }),
    ),
  
  staple: () =>
    merge([
      part(box(0.07, 0.6, 0.05), '#e4ecf4', { p: [-0.36, 0.28, 0] }),
      part(box(0.07, 0.6, 0.05), '#e4ecf4', { p: [0.36, 0.28, 0] }),
      part(box(0.79, 0.07, 0.05), '#ffffff', { p: [0, 0.58, 0] }),
    ]),
  
  stamp: () =>
    merge([
      part(block(0.86, 0.09, 0.56, 0.01), '#e0484e', { p: [0, 0.045, 0] }),
      part(block(0.9, 0.2, 0.6, 0.012), '#f0dcb4', { p: [0, 0.19, 0] }),
      part(
        turned(
          [
            [0.25, 0.28, 1],
            [0.21, 0.35],
            [0.12, 0.43],
            [0.09, 0.53],
            [0.14, 0.62],
            [0.225, 0.72],
            [0.25, 0.83],
            [0.2, 0.95],
            [0.1, 1.01],
            [0, 1.02],
          ],
          28,
          3,
        ),
        '#ffffff',
      ),
      part(rod(1, 32), '#f0dcb4', { p: [0, 0.4, 0], s: [0.13, 0.05, 0.13] }),
    ]),
  
  binder: () => {
    
    const end = [
      [-0.27, 0.03],
      [0.27, 0.03],
      [0.05, 0.5],
      [-0.05, 0.5],
    ];
    const inside = [
      [-0.2, 0.08],
      [0.2, 0.08],
      [0.02, 0.47],
      [-0.02, 0.47],
    ];
    const body = slab(rounded(end, 0.07), 1.1, 0.02, rounded(inside, 0.03, 2)).rotateY(Math.PI / 2);
    const p = body.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.3 * p.getY(i))); 
    const wire = ( d) =>
      [
        [-0.3, 0.5, 0.07],
        [-0.26, 0.56, 0.08],
        [-0.15, 0.68, 0.12],
        [-0.13, 0.78, 0.15],
        [-0.17, 0.88, 0.19],
        [-0.13, 0.97, 0.22],
        [0, 1, 0.23],
        [0.13, 0.97, 0.22],
        [0.17, 0.88, 0.19],
        [0.13, 0.78, 0.15],
        [0.15, 0.68, 0.12],
        [0.26, 0.56, 0.08],
        [0.3, 0.5, 0.07],
      ].map(([x, y, z]) => [x, y, z * d]);
    return merge([
      part(body, '#ffffff'),
      
      ...[-1, 1].flatMap((d) =>
        [-0.36, 0, 0.36].map((x) =>
          part(rod(1, 12), '#ffffff', {
            p: [x - (x ? 0.1 : 0.2), 0.5, d * 0.06],
            r: [0, 0, -Math.PI / 2],
            s: [0.042, x ? 0.2 : 0.4, 0.042],
          }),
        ),
      ),
      ...[-1, 1].map((d) => part(tube(wire(d), 0.026, 40, 7), '#e8eef6')),
    ]);
  },
  
  stapler_red: () => stapler('#e8564e'),
  stapler_green: () => stapler('#2fae92'),
  stapler_blue: () => stapler('#4a78c0'),
  
  minute: () =>
    merge([
      part(rod(1, 40), INK, { p: [0, 0, -0.04], r: [Math.PI / 2, 0, 0], s: [0.35, 0.05, 0.35] }),
      part(rod(1, 40), '#e0484e', { p: [0, 0, -0.02], r: [Math.PI / 2, 0, 0], s: [0.315, 0.05, 0.315] }),
      part(rod(1, 32), PAGE, { p: [0, 0, 0], r: [Math.PI / 2, 0, 0], s: [0.24, 0.05, 0.24], g: 0.35 }),
      part(box(0.05, 0.18, 0.02), INK, { p: [0, 0.075, 0.06] }),
      part(box(0.14, 0.05, 0.02), INK, { p: [0.055, 0, 0.06] }),
    ]),
  
  bell: () =>
    merge([
      part(
        turned(
          [
            [0.96, -0.12, 1],
            [1, -0.08],
            [1, 0.02],
            [0.95, 0.08],
            [0.8, 0.09],
          ],
          48,
          3,
        ),
        INK,
        { s: [1, 1, 0.8] },
      ),
      part(
        turned(
          [
            [0.88, 0.09, 1],
            [0.85, 0.12],
            [0.79, 0.21],
            [0.62, 0.33],
            [0.35, 0.4],
            [0, 0.42],
          ],
          44,
          3,
        ),
        '#ffd98a',
        { s: [1, 1, 0.8], g: 0.15 },
      ),
      part(rod(1, 20), '#f6f8fc', { p: [0, 0.38, 0], s: [0.09, 0.12, 0.09] }),
      part(ball(24, 12), '#e0484e', { p: [0, 0.5, 0], s: [0.2, 0.08, 0.2] }),
    ]),
  
  tack: () =>
    merge(
      [-0.48, 0, 0.48].flatMap((x, i) => [
        part(ball(24, 10), '#e0484e', { p: [x, 0.02, (i % 2) * 0.2], s: [0.27, 0.1, 0.25] }),
        part(cone(14), '#f4f8ff', { p: [x, 0.08, (i % 2) * 0.2], s: [0.07, 0.62 + 0.14 * (i % 2), 0.07], g: 0.2 }),
      ]),
    ),
  
  sheet: () =>
    merge([
      ...page(),
      ...[0.62, 0.48, 0.34].map((y) => part(box(0.42, 0.045, 0.02), '#a9b4c8', { p: [0, y, 0.02] })),
      part(rod(1, 12), '#e0484e', { p: [0.16, 0.14, 0.0], r: [Math.PI / 2, 0, 0], s: [0.07, 0.03, 0.07] }),
    ]),
  
  done: () => merge([...page(), ...tick(0.4, 0.8)]),
  
  tray: () =>
    merge([
      part(box(1, 0.06, 0.7), '#3f5f8f', { p: [0, 0.03, 0] }),
      ...[0.1, 0.16, 0.22].map((y, i) => part(box(0.86, 0.055, 0.58), i % 2 ? '#dfe8f0' : PAGE, { p: [0.03 * (i - 1), y, 0], g: 0.15 })),
    ]),
  
  tapecase: () => {
    
    const side = ( r) => {
      const [x, y, a] = [0.05 + r, 0.52 - r, Math.asin(-0.2 / r)];
      const over = Array.from({ length: 49 }, (_, i) => a + (i / 48) * (1.5 * Math.PI - a));
      return [...over.map((t) => [Math.cos(t) * r, 0.52 + Math.sin(t) * r]), [x - 0.03, y], [x, y + 0.03], [x, 0.29], [x - 0.03, 0.32]];
    };
    return merge([
      part(slab(side(0.515), 0.48), INK, { p: [0, 0, -0.03] }),
      part(slab(side(0.475), 0.48), '#e0484e', { p: [0, 0, 0.04] }),
      part(rod(1, 48), PAGE, { p: [0, 0.54, 0.26], r: [Math.PI / 2, 0, 0], s: [0.3, 0.05, 0.3], g: 0.2 }),
      part(box(0.06, 0.2, 0.03), INK, { p: [0, 0.62, 0.33] }),
      part(box(0.16, 0.06, 0.03), INK, { p: [0.06, 0.54, 0.33] }),
    ]);
  },
  
  plane: () => {
    const g = new THREE.BufferGeometry();
    const [nose, tail, l, r, keel] = [
      [0.7, 0, 0],
      [-0.45, 0.02, 0],
      [-0.5, 0.16, -0.5],
      [-0.5, 0.16, 0.5],
      [-0.4, -0.26, 0],
    ];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([nose, l, tail, nose, tail, r, nose, tail, keel].flat()), 3));
    g.computeVertexNormals();
    return merge([part(g, '#ffffff', { g: 0.35 })]);
  },
  
  boat: () => {
    const g = new THREE.BufferGeometry();
    const [a, b, f, k, m, top] = [
      [-0.75, 0.42, 0],
      [0.75, 0.42, 0],
      [0, 0.24, 0.3],
      [-0.36, -0.1, 0],
      [0.36, -0.1, 0],
      [0, 0.92, -0.02],
    ];
    const [p, q] = [
      [-0.42, 0.3, 0],
      [0.42, 0.3, 0],
    ];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a, k, f, k, m, f, m, b, f, p, q, top].flat()), 3));
    g.computeVertexNormals();
    return merge([part(g, '#ffffff', { g: 0.2 })]);
  },
  
  ringing: () =>
    merge(ring(20, (a) => part(box(0.12, 0.035, 0.03), '#fff3c8', { p: [Math.cos(a), Math.sin(a), 0], r: [0, 0, a], g: 0.6 }))),
};
