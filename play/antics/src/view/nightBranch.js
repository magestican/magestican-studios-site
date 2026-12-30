

import * as THREE from 'three';
import { BRANCH } from '../sim/branch.js';
import { groundAt } from './layout.js';
import { model } from './models.js';
import { paintLeaf } from './standins.js';

const BARK = '#7a4a26', L = BRANCH.long / 2, FALL = 0.9; 

export class NightBranch {
  constructor(scene) { this.scene = scene; this.id = 0; this.down = 1; }
  draw(c, dt, still, first) {
    const b = c.branch;
    if (!b) { if (this.mesh) this.mesh.visible = false; return; }
    if (!this.mesh) { this.mesh = new THREE.Mesh(model('twig', 'twig'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); this.mesh.castShadow = this.mesh.receiveShadow = true; this.scene.add(this.mesh); }
    if (this.id !== b.id) { this.id = b.id; this.down = still || first ? 1 : 0; }
    this.down = Math.min(1, this.down + dt / FALL);
    const f = 1 - this.down, at = (k) => groundAt(c.home, b.x + k * L, b.y), a = at(-0.8), z = at(0.8);
    this.mesh.visible = true;
    this.mesh.position.set(b.x, (a + z) / 2 + f * f * 9, b.y); this.mesh.rotation.set(0, 0, Math.atan2(z - a, 1.6 * L) + Math.sin(f * 9) * f * 0.2);
  }
}


export function branchPicture(kind, n = 256) {
  const can = document.createElement('canvas'); can.width = can.height = n;
  const x = can.getContext('2d'), leaf = paintLeaf(kind, n), at = (k) => [n * (0.05 + 0.63 * k), n * (0.62 - 0.1 * Math.sin(k * 3))];
  for (const [k, up] of [[0.2, 1], [0.38, -1], [0.55, 1], [0.72, -1], [0.93, 1]]) {
    const [px, py] = at(k), s = n * 0.36; 
    x.save(); x.translate(px, py); x.rotate(k > 0.9 ? -0.25 : up > 0 ? -1.15 : 0.95); x.drawImage(leaf, 0, -s / 2, s, s); x.restore(); 
  }
  x.strokeStyle = BARK; x.lineCap = 'round';
  for (let i = 0; i < 20; i++) { x.lineWidth = n * (0.05 - 0.0017 * i); x.beginPath(); x.moveTo(...at(i / 20)); x.lineTo(...at((i + 1) / 20)); x.stroke(); }
  return can.toDataURL();
}
