

import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { airMaterial } from './haze.js';
import { smooth } from './road.js';

const CANYON = 13; 
const LIP = 0.6; 

const BANDS = [
  { z0: 13, z1: -15, dz: 0.7, dx: 0.4, sink: 0, piece: 32, lips: true },
  { z0: 36.2, z1: 13, dz: 1.45, dx: 1.6, sink: 0, piece: 64, lips: true },
  { z0: -14, z1: -62, dz: 2.4, dx: 2, sink: 0.25, piece: 160 },
  { z0: -58, z1: -250, dz: 7, dx: 6, sink: 0.8, piece: 480 },
];


const rolling = (x, z) =>
  (Math.sin(x * 0.051 + z * 0.037) + Math.sin(x * 0.029 - z * 0.061 + 2.1) + 0.6 * Math.sin(x * 0.093 + z * 0.083 + 4.2)) / 2.3;
const grain = ( x,  z) =>
  0.5 + 0.25 * Math.sin(x * 0.83 + z * 1.31) + 0.25 * Math.sin(x * 1.7 - z * 0.9 + 1.7);


export const bend = (z) => Math.sin(z * 0.32) * 0.9 * smooth(1.5, 6, Math.abs(z));


const spreadAt = (z) => 1 - smooth(9, 24, -z);


export function cutAt(cuts, x, z) {
  const wx = x + bend(z);
  const far = spreadAt(z);
  if (far <= 0) return 0;
  for (const c of cuts) {
    if (wx < c.x0 - 1 || wx > c.x1 + 1) continue;
    const spread = c.back ? 1 - smooth(c.back - 0.6, c.back, -z) : far;
    return smooth(c.x0 - 0.1, c.x0 + 0.7, wx) * (1 - smooth(c.x1 - 0.7, c.x1 + 0.1, wx)) * spread;
  }
  return 0;
}





export const wander = (down, z) => smooth(0.8, 4.5, down) * (0.55 * Math.sin(down * 0.85 + z * 0.5) + 0.3 * Math.sin(down * 1.9 - z * 0.9));





export function landY({ hill, across }, cuts, x, z) {
  const road = hill(x);
  let y;
  if (across) y = across(x, z, road);
  else if (z >= 0) y = road - 0.016 * z * z + smooth(3, 9, z) * 0.5 * rolling(x * 3, z * 3);
  else {
    const k = smooth(2.5, 17, -z);
    y = road * (1 - k) + k * (rolling(x, z) * (1.6 - z * 0.075) - 1.2) - 0.8 * smooth(2, 6, -z) * (1 - k);
  }
  return y - CANYON * cutAt(cuts, x, z);
}


const [a, b, w] = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
const n = new THREE.Vector3();






function sheetOf(line, cuts, band, xs, groundColor) {
  const rows = Math.ceil((band.z0 - band.z1) / band.dz) + 1;
  const cols = xs.length;
  const pos = new Float32Array(rows * cols * 3);
  const nor = new Float32Array(rows * cols * 3);
  const col = new Float32Array(rows * cols * 4); 
  let i = 0;
  for (let r = 0; r < rows; r++) {
    const z = band.z0 - r * band.dz;
    for (let c = 0; c < cols; c++, i += 3) {
      const x = xs[c] - (band.lips ? bend(z) : 0);
      const y = landY(line, cuts, x, z);
      const e = Math.min(0.12, band.dx);
      n.set(
        landY(line, cuts, x - e, z) - landY(line, cuts, x + e, z),
        2 * e,
        landY(line, cuts, x, z - e) - landY(line, cuts, x, z + e),
      ).normalize();
      pos.set([x + (band.lips ? wander(CANYON * cutAt(cuts, x, z), z) : 0), y - band.sink, z], i);
      nor.set([n.x, n.y, n.z], i);
      groundColor('a', x, a).lerp(groundColor('b', x, b), grain(x, z) * 0.7 + 0.3 * smooth(-0.6, 0.6, rolling(x * 2, z * 2)));
      if (z > -3 && z < 3) a.lerp(groundColor('path', x, w), 0.75 * (1 - smooth(0.7, 2.2, Math.abs(z + 0.25 * Math.sin(x * 0.7)))));
      
      a.lerp(groundColor('wall', x, w), smooth(0.25, 0.6, 1 - n.y) * smooth(0.55, 0.95, spreadAt(z)));
      const cut = Math.max(...[-band.dx, 0, band.dx].map((d) => cutAt(cuts, x + d, z))); 
      col.set([a.r, a.g, a.b, smooth(0, 0.35, cut)], (i / 3) * 4);
    }
  }
  const index = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let q = 0;
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const v = r * cols + c;
      index.set([v, v + 1, v + cols, v + 1, v + cols + 1, v + cols], q);
      q += 6;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(rows * cols), 1));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}





export function fillOf(line, { x0, x1 }, groundColor) {
  const [near] = BANDS;
  const z0 = near.z0 - 14 * near.dz; 
  const from = x0 - LIP;
  const wide = x1 - x0 + 2 * LIP;
  const steps = Math.ceil(wide / near.dx);
  const xs = Array.from({ length: steps + 1 }, (_, k) => from + (k / steps) * wide);
  return sheetOf(line, [], { ...near, z0, z1: z0 - 12 * near.dz }, xs, groundColor);
}


export function createLand({ hill, across, cuts, length: seconds, shift }, { groundColor }) {
  const line = { hill, across };
  const length = seconds * RUN_SPEED;
  const group = new THREE.Group();
  const mat = airMaterial({ ground: shift.tiles });
  for (const band of BANDS) {
    const margin = 60 - Math.min(0, band.z1) * 1.1;
    for (let start = -margin; start < length + margin; start += band.piece) {
      const near = cuts.filter((c) => c.x1 > start - 4 && c.x0 < start + band.piece + 4);
      const xs = Array.from({ length: Math.round(band.piece / band.dx) + 1 }, (_, k) => start + k * band.dx);
      
      if (band.lips)
        for (const cut of near)
          for (const k of [-0.12, 0.06, 0.14, 0.2, 0.27, 0.34, 0.42, 0.5, 0.72])
            for (const x of [cut.x0 + k, cut.x1 - k]) if (x > start && x < start + band.piece) xs.push(x);
      xs.sort((p, q) => p - q);
      const mesh = new THREE.Mesh(sheetOf(line, near, band, xs, groundColor), mat);
      mesh.name = 'land';
      mesh.receiveShadow = band === BANDS[0];
      group.add(mesh);
    }
  }
  return group;
}
