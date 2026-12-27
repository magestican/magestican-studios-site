

import * as THREE from 'three';
import { goesAlone, manyShadows, thinsAlone } from './cost.js';
import { picture } from './pictures.js';
import { leafMap, LEAF_LOOK, PIECE_TOP } from './standins.js';

const SIZE = 512, HEART = [262, 260], MIDDLE = [266, 256], RIM = 230; 
const LINES = [3.2, 38.2, 78.5].map(THREE.MathUtils.degToRad); 
const WIDE = 0.53, THICK = 0.055, TIP = 0.07; 
const ROWS = [TIP, 0.3, 0.55, 0.8, 1], COLS = 8;


export function orangePiece() {
  const at = [], uv = [], index = [];
  const dot = (r, s, z) => { 
    const a = s < 0 ? LINES[1] + s * (LINES[1] - LINES[0]) : LINES[1] + s * (LINES[2] - LINES[1]), y = r * PIECE_TOP * (1 - 0.2 * s * s);
    at.push(r * WIDE * s, y, z - 0.14 * y * y); 
    uv.push((HEART[0] + (MIDDLE[0] + RIM * Math.sin(a) - HEART[0]) * r) / SIZE, 1 - (HEART[1] + (MIDDLE[1] - RIM * Math.cos(a) - HEART[1]) * r) / SIZE);
    return at.length / 3 - 1;
  };
  const sheet = (rows, cols, put) => { 
    const n = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => put(i, j)));
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) index.push(n[i][j], n[i][j + 1], n[i + 1][j + 1], n[i][j], n[i + 1][j + 1], n[i + 1][j]);
  };
  const across = (j) => (2 * j) / COLS - 1, last = ROWS.length - 1;
  sheet(last, COLS, (i, j) => dot(ROWS[i], across(j), THICK));
  sheet(last, COLS, (i, j) => dot(ROWS[i], -across(j), -THICK));
  sheet(last, 1, (i, j) => dot(ROWS[i], 1, j ? -THICK : THICK));
  sheet(last, 1, (i, j) => dot(ROWS[i], -1, j ? THICK : -THICK));
  sheet(1, COLS, (i, j) => dot(1, across(j), i ? -THICK : THICK)); 
  sheet(1, COLS, (i, j) => dot(TIP, across(j), i ? THICK : -THICK));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}


export function orangePieces(scene, max) {
  const geo = orangePiece(), c = document.createElement('canvas'); c.width = c.height = 256; 
  c.getContext('2d').drawImage(picture('leaf-orange'), 0, 0, 256, 256);
  const m = new THREE.InstancedMesh(geo, thinsAlone(new THREE.MeshStandardMaterial({ map: leafMap(c), color: LEAF_LOOK.orange.tint, roughness: 0.5 })), max);
  goesAlone(m, [geo]); manyShadows(m); m.frustumCulled = false; m.count = 0;
  scene.add(m);
  return m;
}
