

import * as THREE from 'three';
import { flyAt } from '../play.js';
import { merge, paint, rod } from './standins.js';

const MOST = 4, LONG = 1.6; 
export const SEEN = 28, OWN = 0.5; 
const GAP = 8; 

export function apart(xs, gap, lo = -Infinity, hi = Infinity) {
  const runs = [];
  xs.forEach((x, i) => {
    let run = { sum: x - i * gap, n: 1 };
    while (runs.length && runs.at(-1).sum / runs.at(-1).n > run.sum / run.n) { const b = runs.pop(); run = { sum: run.sum + b.sum, n: run.n + b.n }; }
    runs.push(run);
  });
  const most = Math.max(lo, hi - (xs.length - 1) * gap);
  return runs.flatMap((o) => Array(o.n).fill(o.sum / o.n)).map((v, i) => Math.max(lo, Math.min(most, v)) + i * gap);
}
const ball = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), hex);
const body = () => merge([
  ball(0.34, -0.42, -0.04, 0, '#5b5f7d', 1.35, 0.85, 0.9), ball(0.33, 0.1, 0.12, 0, '#434762'), ball(0.24, 0.46, -0.02, 0, '#5b5f7d'),
  ball(0.15, 0.55, 0.05, 0.16, '#d9402c'), ball(0.15, 0.55, 0.05, -0.16, '#d9402c'), ball(0.05, 0.66, 0.1, 0.2, '#ffffff'), ball(0.05, 0.66, 0.1, -0.13, '#ffffff'),
  ...[-0.12, 0.08, 0.26].flatMap((x) => [1, -1].map((s) => rod([x, -0.1, s * 0.15], [x - 0.12, -0.55, s * 0.32], 0.035, 0.02, '#2b2d40'))),
]);
const wing = () => new THREE.SphereGeometry(0.5, 12, 6).scale(0.42, 0.04, 1).translate(-0.18, 0, 0.5);

export class Flies {
  constructor(scene) {
    const make = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
    this.body = make(body(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), MOST);
    this.wings = make(wing(), new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.62, roughness: 0.2, depthWrite: false }), MOST * 2);
    this.o = new THREE.Object3D(); this.w = new THREE.Object3D(); this.o.add(this.w); this.t = 0;
    this.off = new Map(); this.at = new Map(); 
  }
  
  place(P, tank, dt, still) {
    const all = P.flies?.all ?? [], yaw = tank.orbit?.yaw ?? 0, right = { x: Math.cos(yaw), z: -Math.sin(yaw) }, { w } = tank.lens();
    for (const id of this.at.keys()) if (!all.some((f) => f.id === id)) { this.off.delete(id); this.at.delete(id); }
    for (const f of all) {
      const p = flyAt(P, f, still), s = tank.onScreen(p.x, p.y, p.z), r = tank.onScreen(p.x + right.x, p.y, p.z + right.z), px = Math.hypot(r.x - s.x, r.y - s.y) || 1;
      const size = Math.max(OWN, SEEN / LONG / px), more = size - OWN;
      this.at.set(f.id, { ...p, y: p.y + more * (0.45 + (f.id % 2) * 0.5), px, size, left: s.x }); 
    }
    const here = all.filter((f) => !f.gone).map((f) => ({ id: f.id, ...this.at.get(f.id) })), k = still ? 1 : 1 - Math.exp(-dt * 5);
    if (Math.cos(yaw) < 0) here.reverse(); 
    const long = Math.max(0, ...here.map((p) => p.size * LONG * p.px));
    apart(here.map((p) => p.left), long + GAP, 10 + long / 2, w - 10 - long / 2).forEach((x, i) => {
      const { id, left, px } = here[i], want = (x - left) / px, was = this.off.get(id);
      this.off.set(id, was === undefined ? want : was + (want - was) * k);
    });
    for (const f of all) { const p = this.at.get(f.id), d = this.off.get(f.id) ?? 0; p.x += right.x * d; p.z += right.z * d; }
    return yaw;
  }
  draw(P, tank, dt, still) {
    const all = P.flies?.all ?? [], yaw = this.place(P, tank, dt, still);
    this.t += dt;
    this.body.count = all.length; this.wings.count = all.length * 2;
    if (!all.length) return;
    all.forEach((f, i) => {
      const p = this.at.get(f.id);
      this.o.position.set(p.x, p.y, p.z);
      this.o.rotation.set(0, yaw + (p.up ? (p.side > 0 ? 0 : Math.PI) : (f.side > 0 ? 0.5 : Math.PI - 0.5)), p.spin);
      this.o.scale.setScalar(p.size * (1 - 0.5 * p.up));
      this.w.rotation.set(0, 0, 0); this.o.updateMatrixWorld(true);
      this.body.setMatrixAt(i, this.o.matrixWorld);
      for (const s of [0, 1]) { 
        this.w.position.set(0.02, 0.34, 0); this.w.rotation.set(0.35 + (still ? 0 : Math.sin(this.t * 55 + i) * 0.45), s ? Math.PI : 0, 0, 'YXZ'); this.w.scale.set(s ? -1 : 1, 1, 1);
        this.w.updateMatrixWorld(true); this.wings.setMatrixAt(i * 2 + s, this.w.matrixWorld);
      }
    });
    this.body.instanceMatrix.needsUpdate = true; this.wings.instanceMatrix.needsUpdate = true;
  }
  
  onScreen(P, tank) {
    return (P.flies?.all ?? []).filter((f) => !f.gone && this.at.has(f.id)).map((f) => { const p = this.at.get(f.id); return { id: f.id, ...tank.onScreen(p.x, p.y, p.z) }; });
  }
}
