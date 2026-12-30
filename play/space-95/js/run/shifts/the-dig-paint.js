

import * as THREE from 'three';
import { createBoard } from '../board.js';
import { ball, box, cone, fine, hoop, part, ring, rod, sweep } from '../parts.js';


export const disc = (p, r, color, d = 0.7, g = 0) =>
  part(new THREE.CylinderGeometry(1, 1, 1, fine(28)), color, { p, r: [Math.PI / 2, 0, 0], s: [r, d, r], g });
export const shade = ( c,  k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;


const PICTURES = {
  
  coin: {
    long: 512,
    inks: ['#c8922e', '#f0c25a'],
    make: (rim, face) => [
      disc([0, 0, 0], 1, rim, 0.7, 0.25),
      disc([0, 0, 0.1], 0.82, face, 0.7, 0.5),
      part(box(0.26, 0.95, 0.7), rim, { p: [0, 0, 0.16] }),
    ],
  },
  
  edge: { long: 400, inks: ['#e0a83c'], make: (ink) => [part(rod(1, 26), ink, { s: [1, 0.5, 1] })] },
  button: {
    long: 400,
    inks: ['#d8503c', '#97382a'],
    make: (rim, face) => [
      disc([0, 0, 0], 1, rim),
      disc([0, 0, 0.1], 0.72, face),
      ...ring(4, (a) => disc([Math.cos(a + 0.8) * 0.27, Math.sin(a + 0.8) * 0.27, 0.16], 0.13, '#160c08')),
    ],
  },
  
  marble: {
    long: 512,
    inks: ['#38c8d8', '#ffffff'],
    make: (glass, twist) => [
      
      part(new THREE.SphereGeometry(1, fine(26), fine(16)), glass, { g: 0.55 }),
      
      ...[-0.75, 0.55].map((from, i) =>
        part(
          sweep(
            Array.from({ length: 9 }, (_, k) => {
              const up = (k / 4 - 1) * 1.35;
              const turn = from + up * 0.75;
              const wide = Math.cos(up);
              return [Math.sin(turn) * wide * 0.95, Math.sin(up) * 0.95, 0.03 + 0.15 * wide, 0.1, Math.cos(turn) * wide * 0.95];
            }),
            24,
            8,
          ),
          i ? twist : shade(glass, 0.55),
          { g: 0.35 },
        ),
      ),
      part(ball(10, 8), '#ffffff', { p: [-0.42, 0.52, 0.78], s: [0.17, 0.1, 0.1], g: 1 }),
    ],
  },
  
  thimble: {
    long: 512,
    inks: ['#e8b850', '#8c5c24'],
    make: (metal, rim) => [
      part(rod(0.78, 24), metal, { s: [1.5, 4.2, 1.5] }),
      part(ball(18, 8), metal, { p: [0, 4.2, 0], s: [1.17, 0.5, 1.17] }),
      part(hoop(1, 0.1, 8, 24), rim, { p: [0, 0.15, 0], r: [Math.PI / 2, 0, 0], s: 1.5 }),
    ],
  },
  
  acorn: {
    long: 440,
    inks: ['#d89048', '#6c4420'],
    make: (nut, cap) => [
      part(ball(20, 14), nut, { s: [1.5, 1.9, 1.2] }),
      part(ball(18, 10), cap, { p: [0, 1.2, 0], s: [1.75, 0.95, 1.4] }),
      part(rod(0.6, 8), cap, { p: [0, 1.9, 0], s: [0.18, 0.9, 0.18] }),
    ],
  },
  
  carrot: {
    long: 1000,
    inks: ['#ff8a30', '#d86418'],
    make: (skin, line) => [
      part(cone(20), skin, { p: [0, 7, 0], r: [Math.PI, 0, 0], s: [1, 7, 1] }),
      ...[0.18, 0.31, 0.43, 0.56, 0.7].map((h) =>
        part(hoop(1, 0.05, 6, 24), line, { p: [0, 7 * (1 - h), 0], r: [Math.PI / 2, 0, 0], s: [1.02 * (1 - h), 1.02 * (1 - h), 0.7] }),
      ),
    ],
  },
  crystal: { long: 480, inks: ['#a890ff'], make: (ink) => [part(cone(6), ink, { s: [0.6, 4, 0.6], g: 0.65 })] },
  
  hat: {
    long: 420,
    inks: ['#58c878', '#f8ffd0'],
    make: (skin, spot) => [
      part(new THREE.SphereGeometry(1, fine(24), fine(10), 0, Math.PI * 2, 0, 1.6), skin, { s: [1, 0.8, 1], g: 0.5 }),
      ...[-0.45, 0.1, 0.55].map((d, n) => part(ball(10, 8), spot, { p: [d, 0.62 - 0.12 * n, 0.72], s: 0.22 * (1 - 0.2 * n), g: 1 })),
    ],
  },
  
  shell: {
    long: 480,
    inks: ['#8c80d8', '#6c60b8'],
    make: (a, b) =>
      Array.from({ length: 26 }, (_, k) => {
        const turn = k * 0.42;
        const r = 0.8 * (0.35 + k * 0.155);
        return part(ball(12, 8), k % 2 ? a : b, { p: [Math.cos(turn) * r, Math.sin(turn) * r, 0], s: 0.27 + k * 0.028, g: 0.35 });
      }),
  },
  
  clod: { long: 320, inks: ['#a88c6c'], make: (ink) => [part(ball(16, 10), ink, { s: [1, 0.78, 0.7] })] },
  garlic: {
    long: 320,
    inks: ['#fff0d8'],
    make: (ink) => [
      part(ball(18, 12), ink, { p: [0, 1.3, 0], s: [1.7, 1.5, 1.5] }),
      part(cone(10), ink, { p: [0, 2.3, 0], s: [0.75, 2.3, 0.75], r: [0, 0, 0.12] }),
    ],
  },
  beet: {
    long: 420,
    inks: ['#c83c70'],
    make: (ink) => [
      part(ball(40, 24), ink, { p: [0, 6, 0], s: [2.5, 2.7, 2.5] }),
      part(cone(12), ink, { p: [0, 4.4, 0], r: [Math.PI, 0, 0.08], s: [1.3, 4.6, 1.3] }),
    ],
  },
  teapot: {
    long: 440,
    inks: ['#68b0b8', '#4c8c98', '#f0b850'],
    make: (pot, lid, knob) => [
      part(ball(44, 28), pot, { p: [0, 3.4, 0], s: [3.5, 3.3, 3] }),
      part(ball(20, 8), lid, { p: [0, 6.4, 0], s: [1.7, 0.6, 1.6] }),
      part(ball(12, 8), knob, { p: [0, 7.2, 0], s: 0.5 }),
      part(
        sweep(
          [
            [3, 3, 0.9, 0.8],
            [4.8, 4, 0.6, 0.6],
            [5.6, 6.2, 0.4, 0.45],
          ],
          16,
          10,
        ),
        pot,
      ),
      part(hoop(1.7, 0.36, 8, 24, 3.6), pot, { p: [-3.3, 3.7, 0], r: [0, 0, 1.3] }),
    ],
  },
  wagon: {
    long: 440,
    inks: ['#58688c', '#7c90b4', '#2c2438'],
    make: (tub, lip, wheel) => [
      part(box(4.6, 2.3, 2.4), tub, { p: [0, 2.5, 0] }),
      part(box(5.1, 0.4, 2.8), lip, { p: [0, 3.7, 0] }),
      ...[-1.45, 1.45].map((x) => part(rod(1, 18), wheel, { p: [x, 1.1, 1], r: [Math.PI / 2, 0, 0], s: [0.85, 0.4, 0.85] })),
    ],
  },
  
  key: {
    long: 480,
    inks: ['#e0a040'],
    make: (ink) => [
      part(hoop(1.9, 0.5, 14, 48), ink, { p: [0.4, 10.4, 0] }),
      part(box(0.9, 9, 0.7), ink, { p: [0, 4.2, 0] }),
      ...[0.9, 2.3].map((y, k) => part(box(2 - 0.5 * k, 0.8, 0.6), ink, { p: [0.8 - 0.1 * k, y, 0] })),
    ],
  },
  
  beam: { long: 640, inks: ['#a8683c'], make: (ink) => [part(box(2, 8, 2), ink)] },
  
  root: { long: 1000, inks: ['#b8864e'], length: 8 },
  worm: { long: 640, inks: ['#e8909c'], length: 6 },
  bone: { long: 640, inks: ['#e8dcff'], length: 8 },
};


const PAINTED = ['root', 'bone', 'acorn', 'thimble', 'edge', 'key', 'carrot', 'beet', 'garlic', 'shell', 'hat', 'crystal', 'wagon'];
export const digBoard = createBoard('run-dig', PICTURES, PAINTED);
const { put, bend } = digBoard;



export const coin = ( p,  r, rim = '#c8922e', face = '#f0c25a') =>
  put('coin', { p, s: [r, r, 1] }, [rim, face]);
export const button = ( p,  r,  color) =>
  put('button', { p, s: [r, r, 1] }, [color, shade(color, 0.7)]);
export const marble = ( p,  r,  glass, twist = '#ffffff') =>
  put('marble', { p, s: r }, [glass, twist]);

export const thimble = (
   p,
   r,
   h,
   metal,
  rim = '#8c5c24',
) => put('thimble', { p, s: [r / 1.5, h / 4.2, r / 1.5] }, [metal, rim]);

export const carrot = (
   [x, top, z],
   r,
   long,
  skin = '#ff8a30',
  line = '#d86418',
  tilt = 0,
) => put('carrot', { p: [x, top - long, z], s: [r, long / 7, r * 0.8], r: [0, 0, tilt] }, [skin, line]);
export const crystal = (
   p,
   r,
   thick,
   high,
   ink,
) => put('crystal', { p, r, s: [thick / 0.6, high / 4, thick / 0.6] }, [ink]);
export const clod = ( p,  [w, h, d],  ink, r = [0, 0, 0], g = 0) => {
  const geo = put('clod', { p, r, s: [w, h / 0.78, d / 0.7] }, [ink]);
  if (g) geo.attributes.aGlow.array.fill(g);
  return geo;
};

export const beam = (p, thick, long, ink, a = 0) => put('beam', { p, r: [0, 0, a], s: [thick / 2, long / 8, thick / 2] }, [ink]);

export const mushroom = (
   [x, y, z],
   high,
   r,
   skin,
  lean = 0,
) => [
  bend(
    'bone',
    [
      [x, y, 0.38 * r ** 0.6, 0.38 * r ** 0.6, z],
      [x - lean * high * 0.4, y + high * 0.5, 0.29 * r ** 0.6, 0.29 * r ** 0.6, z],
      [x - lean * high, y + high, 0.25 * r ** 0.6, 0.25 * r ** 0.6, z],
    ],
    6,
    12,
    { ink: '#e4f4c0', g: 0.35 },
  ),
  put('hat', { p: [x - lean * high, y + high - 0.2, z], s: r }, [skin, '#f8ffd0']),
];

export const arch = ([x, y, z], r, thick, ink, from = 0, to = Math.PI) =>
  bend(
    'worm',
    Array.from({ length: 9 }, (_, k) => {
      const a = from + ((to - from) * k) / 8;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, thick, thick, z];
    }),
    to - from > 2 ? 24 : 8,
    12,
    { ink },
  );
