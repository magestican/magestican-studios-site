


import * as THREE from 'three';
import { dropR, MOST_DROPS, SIPS } from '../sim/water.js';
import { groundAt } from './layout.js';

const LIGHT = new THREE.Color('#7fd0f7'), WHITE = new THREE.Color('#ffffff');
const FULL = dropR({ left: SIPS }), FALL = 0.4, HIGH = 6; 
export const DRIES = 20; 
const MOST = MOST_DROPS * 3; 
export const SEEN = 34; 

export const leastPx = (px, lens) => px * Math.sqrt(Math.max(1, Math.min(lens.w, lens.h) / 390));
const SKIN = { top: 0.5, wide: 1.75 }; 


export function pxAt(tank, x, y, z) {
  const yaw = tank.orbit?.yaw ?? 0, a = tank.onScreen(x, y, z), b = tank.onScreen(x + Math.cos(yaw), y, z - Math.sin(yaw));
  return Math.hypot(b.x - a.x, b.y - a.y) || 1;
}

const grown = (tank, x, y, z) => (tank?.view ? Math.max(1, leastPx(SEEN, tank.lens()) / (2 * FULL * pxAt(tank, x, y, z))) : 1);


function lie(home, x, z, r) {
  const [w, e, n, s] = [[-r, 0], [r, 0], [0, -r], [0, r]].map(([a, b]) => groundAt(home, x + a, z + b));
  return { y: Math.max(groundAt(home, x, z), (w + e) / 2, (n + s) / 2), rz: Math.atan2(e - w, 2 * r), rx: -Math.atan2(s - n, 2 * r) };
}

function bead() {
  const g = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), n = g.attributes.normal, c = new Float32Array(n.count * 3), a = new THREE.Color(), glint = new THREE.Vector3(-0.45, 0.62, 0.64).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i);
    a.set('#1484c9').lerp(LIGHT, Math.max(0, v.y) ** 1.5).lerp(WHITE, THREE.MathUtils.smoothstep(v.dot(glint), 0.93, 0.97));
    a.toArray(c, i * 3);
  }
  return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
export class Water {
  constructor(scene) {
    const make = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
    
    this.beads = make(bead(), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#1f7fb8', emissiveIntensity: 0.4, roughness: 0.05, transparent: true, opacity: 0.9 }), MOST_DROPS);
    this.patches = make(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5d4326', roughness: 0.35, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), MOST);
    this.patches.renderOrder = 1; this.beads.renderOrder = 2;
    this.known = new Map(); this.o = new THREE.Object3D();
  }
  draw(colony, dt, still, tank) {
    const { known, o } = this, here = new Set();
    for (const d of colony.drops) {
      here.add(d.id);
      const k = known.get(d.id) ?? { x: d.x, z: d.y, r: dropR(d), t: still ? FALL : 0, dry: 0 };
      known.set(d.id, k); k.t += dt; k.r += (dropR(d) - k.r) * (still ? 1 : 1 - Math.exp(-dt * 3)); 
    }
    let beads = 0, patches = 0;
    for (const [id, k] of known) {
      if (!here.has(id) && (k.dry += dt) > DRIES) { known.delete(id); continue; }
      const down = Math.min(1, k.t / FALL), g = lie(colony.home, k.x, k.z, k.r), y = g.y, big = grown(tank, k.x, y, k.z), top = Math.min(0.95, SKIN.top * big); 
      if (here.has(id) && beads < MOST_DROPS) {
        const wobble = still || down < 1 ? 0 : Math.exp(-(k.t - FALL) * 5) * Math.sin((k.t - FALL) * 26) * 0.28;
        o.position.set(k.x, y + 0.04 + HIGH * (1 - down * down), k.z); o.rotation.set(g.rx, 0, g.rz);
        const r = k.r * big; o.scale.set(r * (1 + wobble), r * (down < 1 ? 1 : top * (1 - wobble)), r * (1 + wobble));
        o.updateMatrix(); this.beads.setMatrixAt(beads++, o.matrix);
      }
      if (down === 1 && patches < MOST) {
        k.wide = here.has(id) ? Math.max(k.wide ?? 0, k.r * SKIN.wide) : k.wide ?? k.r * SKIN.wide; 
        const w = k.wide * big * Math.sqrt(1 - k.dry / DRIES);
        o.position.set(k.x, y + 0.05, k.z); o.rotation.set(g.rx, 0, g.rz); o.scale.set(w, 1, w * 0.92); o.updateMatrix(); this.patches.setMatrixAt(patches++, o.matrix);
      }
    }
    this.beads.count = beads; this.patches.count = patches;
    if (beads) this.beads.instanceMatrix.needsUpdate = true;
    if (patches) this.patches.instanceMatrix.needsUpdate = true;
  }
}
