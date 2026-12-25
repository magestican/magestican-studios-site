

import * as THREE from 'three';
import { flyAt } from '../play.js';
import { merge, paint, rod } from './standins.js';

const MOST = 4, SEEN = 26; 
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
  }
  draw(P, tank, dt, still) {
    const all = P.flies?.all ?? [];
    this.t += dt;
    this.body.count = all.length; this.wings.count = all.length * 2;
    if (!all.length) return;
    all.forEach((f, i) => {
      const p = flyAt(P, f, still), a = tank.onScreen(p.x, p.y, p.z), b = tank.onScreen(p.x, p.y + 1, p.z), px = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      this.o.position.set(p.x, p.y, p.z);
      this.o.rotation.set(0, p.up ? (p.side > 0 ? 0 : Math.PI) : (f.side > 0 ? 0.5 : Math.PI - 0.5), p.spin);
      this.o.scale.setScalar(Math.max(0.8, SEEN / 1.6 / px) * (1 - 0.5 * p.up));
      this.w.rotation.set(0, 0, 0); this.o.updateMatrixWorld(true);
      this.body.setMatrixAt(i, this.o.matrixWorld);
      for (const s of [0, 1]) { 
        this.w.position.set(0.02, 0.34, 0); this.w.rotation.set(0.35 + (still ? 0 : Math.sin(this.t * 55 + i) * 0.45), s ? Math.PI : 0, 0, 'YXZ'); this.w.scale.set(s ? -1 : 1, 1, 1);
        this.w.updateMatrixWorld(true); this.wings.setMatrixAt(i * 2 + s, this.w.matrixWorld);
      }
    });
    this.body.instanceMatrix.needsUpdate = true; this.wings.instanceMatrix.needsUpdate = true;
  }
  
  onScreen(P, tank, still) {
    return (P.flies?.all ?? []).filter((f) => !f.gone).map((f) => { const p = flyAt(P, f, still); return { id: f.id, ...tank.onScreen(p.x, p.y, p.z) }; });
  }
}
