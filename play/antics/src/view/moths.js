




import * as THREE from 'three';
import { MODULE } from '../sim/home.js';
import { GLASS } from './layout.js';
import { merge, paint } from './standins.js';
import { leastPx, pxAt } from './water.js';

const MOST = 3, SITS = 11, FLIES = 2.6; 
export const SEEN = 40, WIDE = 2.3; 
const NEAR = 1.8; 
const REACH = 0.95, BAR = 0.6; 
export const LOW = MODULE.air * 0.5; 
const ball = (r, x, y, hex, sx, sy) => paint(new THREE.SphereGeometry(r, 10, 8).scale(sx, sy, 0.8).translate(x, y, 0.1), hex);
const body = () => merge([ball(0.2, 0, -0.18, '#dcc79c', 0.8, 1.9), ball(0.17, 0, 0.24, '#f3e6c4', 1, 1), ball(0.05, -0.1, 0.36, '#2b2013', 1, 1), ball(0.05, 0.1, 0.36, '#2b2013', 1, 1)]);

const wing = () => merge([
  paint(new THREE.CircleGeometry(0.5, 16).scale(1.25, 0.85, 1).rotateZ(0.45).translate(0.56, 0.16, 0), '#fff3d2'),
  paint(new THREE.CircleGeometry(0.36, 14).scale(1, 0.95, 1).translate(0.36, -0.32, -0.01), '#ecdcb2'),
  paint(new THREE.CircleGeometry(0.12, 10).translate(0.68, 0.22, 0.01), '#b08a55'),
]);
const frac = (v) => v - Math.floor(v), dice = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);


export function seatOf(home, i, n) {
  const side = (i + n) % 2 ? 1 : -1, end = side > 0 ? home.x1 : home.x0;
  return { x: end - side * (1.6 + dice(i, n) * 3.4), y: LOW + 0.6 + dice(i + 9, n) * (MODULE.air - LOW - 2.6), z: GLASS + 0.5 };
}

export function mothAt(home, i, t) {
  const round = SITS + FLIES, u = t + i * (round / MOST) * 1.13, n = Math.floor(u / round), k = Math.max(0, u - n * round - SITS) / FLIES, a = seatOf(home, i, n), b = seatOf(home, i, n + 1);
  const e = k * k * (3 - 2 * k), up = Math.sin(Math.PI * k);
  return { x: a.x + (b.x - a.x) * e, y: Math.min(MODULE.air + 1.5, a.y + (b.y - a.y) * e + up * 1.2 + up * Math.sin(k * 21 + i) * 0.7), z: a.z + up * 2, wild: Math.min(1, up * 3) };
}

export class Moths {
  constructor(scene) {
    const make = (geo, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: '#8f8468', emissiveIntensity: 0.8 }), n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
    this.body = make(body(), MOST); this.wings = make(wing(), MOST * 2);
    this.o = new THREE.Object3D(); this.w = new THREE.Object3D(); this.o.add(this.w); this.t = 0; this.there = 0;
  }
  
  draw(home, night, dt, still, tank) {
    const near = !!tank?.view && WIDE * 1.05 * pxAt(tank, (home.x0 + home.x1) / 2, MODULE.air * 0.7, GLASS) > NEAR * leastPx(SEEN, tank.lens());
    this.t += dt; this.there += ((night > 0.6 && !still && !near ? 1 : 0) - this.there) * (1 - Math.exp(-dt * (near ? 3 : 1.2))); 
    const n = still || this.there < 0.02 ? 0 : MOST;
    this.body.count = n; this.wings.count = n * 2;
    const sat = [], mid = (home.x0 + home.x1) / 2;
    for (let i = 0; i < n; i++) {
      const p = mothAt(home, i, this.t), away = Math.max(0, 1 - this.there * 1.25); 
      const most = MODULE.air - BAR, size = Math.max(1.05, Math.min((most - LOW - 1) / REACH, tank?.view ? leastPx(SEEN, tank.lens()) / WIDE / pxAt(tank, p.x, p.y, p.z) : 0));
      let x = Math.max(home.x0 + REACH * size * 1.2, Math.min(home.x1 - REACH * size * 1.2, p.x)), y = Math.min(p.y, most - REACH * size - i * 0.3); 
      const span = WIDE * size, inward = x < mid ? 1 : -1; 
      for (const q of sat) if (Math.abs(q.x - x) < span) x += inward * Math.max(0, span - inward * (x - q.x)) * (1 - p.wild) * (1 - q.wild);
      sat.push({ x, wild: p.wild });
      this.o.position.set(x, y + away * 7, p.z); this.o.rotation.set(0, 0, Math.sin(i * 2.4) * 0.5 + p.wild * Math.sin(this.t * 3 + i) * 0.4); this.o.scale.setScalar(size * Math.min(1, this.there * 1.6));
      this.w.rotation.set(0, 0, 0); this.w.scale.set(1, 1, 1); this.o.updateMatrixWorld(true); this.body.setMatrixAt(i, this.o.matrixWorld);
      const open = 0.35 + 0.3 * Math.sin(this.t * 0.9 + i * 2) + p.wild * (0.25 + 0.55 * Math.sin(this.t * 24 + i)); 
      for (const s of [0, 1]) { this.w.scale.x = s ? -1 : 1; this.w.rotation.y = (s ? 1 : -1) * open; this.w.updateMatrixWorld(true); this.wings.setMatrixAt(i * 2 + s, this.w.matrixWorld); }
    }
    if (n) { this.body.instanceMatrix.needsUpdate = true; this.wings.instanceMatrix.needsUpdate = true; }
  }
}
