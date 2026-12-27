

import * as THREE from 'three';
import { GLASS } from './layout.js';
import { texture } from './pictures.js';

const SIZE = 4.6, HOP = 1.1, BIGGEST = 110; 

function glowPicture(n = 64) {
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2, v = Math.max(0, 1 - d), i = (y * n + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = Math.round(255 * v * v * (3 - 2 * v)); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export const hangs = (room) => ({ x: room.x, y: room.y + room.h, z: GLASS + 0.7 });

export const lampSize = (px) => Math.min(SIZE, BIGGEST / px);

export const glowOf = (px) => 0.42 - 0.26 * Math.min(1, Math.max(0, (px - 14) / 30));

export class WarmLamp {
  constructor(scene) { this.scene = scene; this.at = this.hook = null; this.lit = 0; } 
  make() {
    this.lamp = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshBasicMaterial({ map: texture('sign-warm'), transparent: true, toneMapped: false }));
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowPicture(), color: '#ff9d2e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.lamp.renderOrder = 7; this.glow.renderOrder = 6;
    this.scene.add(this.glow, this.lamp);
  }
  draw(c, dt, still, t = 0, px = 10) {
    const room = c.warm && c.home.room(c.warm.room);
    this.lit += ((room ? 1 : 0) - this.lit) * (still ? 1 : Math.min(1, dt * 2.5));
    if (!this.lamp && !room) return;
    if (!this.lamp) this.make();
    this.lamp.visible = this.glow.visible = this.lit > 0.02;
    if (room && this.room !== room.id) { this.from = this.hook ?? { ...hangs(room), y: hangs(room).y + 6 }; this.room = room.id; this.k = still ? 1 : 0; }
    if (room) {
      const to = hangs(room), k = this.k = Math.min(1, this.k + dt / HOP), e = k * k * (3 - 2 * k), mix = (a, b) => a + (b - a) * e, size = lampSize(px);
      this.hook = { x: mix(this.from.x, to.x), y: mix(this.from.y, to.y), z: to.z }; this.at = { ...this.hook, y: this.hook.y + size * 0.42 };
      this.lamp.position.set(this.at.x, this.at.y, this.at.z); this.lamp.scale.setScalar(size / SIZE); this.lamp.rotation.z = still ? 0 : Math.sin(k * Math.PI * 3) * 0.2 * (1 - k);
      this.glow.position.set(this.hook.x, this.hook.y - room.h * 0.55, GLASS + 0.3); this.glow.scale.set(room.hw * 2.5, room.h * 1.7, 1);
    }
    this.lamp.material.opacity = this.lit; this.glow.material.opacity = this.lit * glowOf(px) * (1 + (still ? 0 : Math.sin(t * 1.3) * 0.1));
  }
}
