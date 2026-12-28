

import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { TAPE_TAIL as TAIL } from './beatmap.js';
import { airMaterial } from './haze.js';
import { bridgeY, smooth } from './road.js';

const STEP_X = 0.4;

const ACROSS = [
  [-1.7, -0.1, 1],
  [-1.3, 0.02, 0.96],
  [0.45, 0.02, 0.62],
  [0.75, -0.08, 0.55],
  [0.88, -0.3, 0.44],
  [0.9, -1.0, 0],
];
const NOSE = 1.4;


function print(clock, x0, long, plain = false) {
  const px = Math.min(40, 4096 / long);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(long * px);
  cv.height = 96;
  const g =  (cv.getContext('2d'));
  g.fillStyle = '#ffe14a';
  g.fillRect(0, 0, cv.width, 96);
  g.fillStyle = '#4d2157';
  g.fillRect(0, 90, cv.width, 6);
  const beatU = RUN_SPEED * clock.beat;
  const first = RUN_SPEED * clock.at(0, 0);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let q = Math.ceil(((x0 - first) / beatU) * 4); first + (q * beatU) / 4 < x0 + long; q++) {
    const x = (first + (q * beatU) / 4 - x0) * px;
    const beat = q % 4 === 0;
    const bar = q % 16 === 0;
    g.fillStyle = bar ? '#d8363e' : '#4d2157';
    g.fillRect(x - (bar ? 3 : 1.5), 50, bar ? 6 : 3, beat ? 40 : 14);
    if (!beat || plain) continue;
    g.font = `900 ${bar ? 46 : 26}px sans-serif`;
    g.fillText(String(bar ? q / 16 + 1 : ((q / 4) % 4) + 1), x + (bar ? 34 : 16), 70);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}


export function createTape(map, b) {
  const { hill, clock } = map;
  const from = b.x0 - TAIL;
  const long = b.x1 + NOSE - from;
  const cols = Math.ceil(long / STEP_X) + 1;
  const rows = ACROSS.length;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const index = [];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      uv.set([Math.min(1, (c * STEP_X) / long), ACROSS[r][2]], (c * rows + r) * 2);
      if (c === cols - 1 || r === rows - 1) continue;
      const v = c * rows + r;
      index.push(v, v + 1, v + rows, v + 1, v + rows + 1, v + rows);
    }
  const geo = new THREE.BufferGeometry();
  const place = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', place);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols * rows * 3).fill(1), 3));
  geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(cols * rows).fill(0.12), 1));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, airMaterial({ map: print(clock, from, long), side: THREE.DoubleSide }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const holes = map.pits.filter((p) => p.x0 > b.x0 - 1 && p.x1 < b.x1 + 1);
  return {
    mesh,
    plain: () => print(clock, from, long, true),
    
    update(t, boltX) {
      const end = Math.max(b.x0 - TAIL + 0.5, Math.min(b.x1 + NOSE, boltX + 0.3));
      const flying = end < b.x1 + NOSE ? 1 : 0;
      for (let c = 0; c < cols; c++) {
        const x = Math.min(end, from + c * STEP_X);
        let y = x > b.x0 && x < b.x1 ? bridgeY(map, b, x, t) : hill(x) + 0.03;
        
        for (const h of holes) if (x > h.x0 && x < h.x1) y -= 3.4 * Math.sin((Math.PI * (x - h.x0)) / (h.x1 - h.x0)) ** 0.6;
        y += flying * 0.35 * smooth(end - 2, end, x);
        const swing = 1 - smooth(b.x0 - TAIL, b.x0 - 0.6, x); 
        for (let r = 0; r < rows; r++) {
          const [z, dy] = ACROSS[r];
          pos.set([x, y + dy * (1 - 0.55 * swing) + 0.25 * swing, z * (1 - 0.6 * swing) - 2.3 * swing], (c * rows + r) * 3);
        }
      }
      place.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
