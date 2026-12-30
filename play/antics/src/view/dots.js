


import * as THREE from 'three';
import { DOTS, mineOf } from '../sim/mine.js';
import { antPart } from './models.js';
import { leastPx, pxAt } from './water.js';

export const SEEN = 12; 
export const FLIES = 0.4; 
const TRUE = 0.14, SETS = 0.45, RIM = 1.24, NEARER = 0.22, BEFORE = 10.5; 

export function backOf(geometry) {
  const p = geometry.attributes.position, xs = Array.from({ length: p.count }, (_, i) => p.getX(i)), tail = Math.min(...xs), hind = tail + (Math.max(...xs) - tail) * 0.35;
  let top = -1;
  for (let i = 0; i < p.count; i++) if (xs[i] < hind && Math.abs(p.getZ(i)) < 0.08 && (top < 0 || p.getY(i) > p.getY(top))) top = i;
  return new THREE.Vector3(xs[top], p.getY(top), 0);
}

function drop() {
  const g = new THREE.SphereGeometry(1, 16, 12), n = g.attributes.normal, c = new Float32Array(n.count * 3), v = new THREE.Vector3(), glint = new THREE.Vector3(-0.4, 0.7, 0.6).normalize();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); c.fill(0.74 + 0.26 * THREE.MathUtils.smoothstep(v.y, -0.6, 0.5) + 0.6 * THREE.MathUtils.smoothstep(v.dot(glint), 0.9, 0.97), i * 3, i * 3 + 3); }
  
  const N = n.count, p = g.attributes.position.array, i = [...g.index.array], all = new THREE.BufferGeometry();
  all.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...p, ...p.map((v) => v * RIM)]), 3));
  all.setAttribute('color', new THREE.BufferAttribute(new Float32Array([...c, ...Array.from(c, () => 0.07)]), 3));
  for (let k = 0, m = i.length; k < m; k += 3) i.push(i[k] + N, i[k + 2] + N, i[k + 1] + N);
  return all.setIndex(i);
}
export class Dots {
  constructor(scene) {
    const m = this.mesh = new THREE.InstancedMesh(drop(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }), DOTS.length); 
    m.renderOrder = 10; 
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DOTS.length * 3).fill(1), 3); 
    m.count = 0; m.frustumCulled = false; scene.add(m);
    this.o = new THREE.Object3D(); this.s = new THREE.Vector3(); this.up = new THREE.Vector3(); this.tint = new THREE.Color(); this.age = new Map(); this.first = true;
  }
  
  draw(c, tank, dt, still = false, night = 0) {
    const { o, mesh, age } = this; this.back ??= backOf(antPart.body('near'));
    let n = 0;
    for (const { id, dot } of mineOf(c)) {
      const t = (age.get(id) ?? (this.first || still ? SETS : -FLIES)) + dt; age.set(id, t); 
      const r = tank.rec.get(id);
      if (t < 0 || !r?.ready || r.away || r.gone > 0.5) continue;
      r.root.decompose(o.position, o.quaternion, this.s);
      o.position.copy(this.back).applyMatrix4(r.root);
      const own = TRUE * this.s.x, { x, y, z } = o.position, k = Math.min(1, t / SETS);
      const big = tank.view ? Math.max(own, leastPx(SEEN, tank.lens()) / (2 * pxAt(tank, x, y, z))) : own;
      o.position.addScaledVector(this.up.set(0, 1, 0).applyQuaternion(o.quaternion), (big - own) * 0.5);
      let shrinks = 1; 
      if (tank.camera) {
        const eye = this.up.copy(tank.camera.position).sub(o.position), far = eye.length(), near = NEARER * this.s.x;
        const comes = near + THREE.MathUtils.smoothstep(big / own, 1.2, 2) * Math.max(0, Math.min(BEFORE, far / 2) - near);
        shrinks = big > own ? 1 - comes / far : 1; o.position.add(eye.setLength(comes));
      }
      const w = shrinks * big * (1 - r.gone) * (1 + 1.6 * (1 - k) ** 2); o.scale.set(w, w * 0.8, w); o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n++, this.tint.set(dot).multiplyScalar(1 - 0.25 * night));
    }
    this.first = false; mesh.count = n;
    if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  }
}
