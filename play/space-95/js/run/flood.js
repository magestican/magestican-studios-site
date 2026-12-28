
import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { airMaterial } from './haze.js';
import { bend, landY } from './land.js';
import { smooth } from './road.js';
import { shape } from './shapes.js';

const [SHORE, THIS_SIDE] = [-18, 34]; 





function poolShape(map, c, y) {
  const cols = Math.max(6, Math.ceil((c.x1 - c.x0) / 2));
  const geo = new THREE.PlaneGeometry(1, 1, cols, 26).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 4).fill(1);
  for (let i = 0; i < pos.count; i++) {
    const z = SHORE + (THIS_SIDE - SHORE) * (pos.getZ(i) + 0.5);
    const x = c.x0 + (c.x1 - c.x0) * (pos.getX(i) + 0.5) - bend(z);
    pos.setXYZ(i, x, y, z);
    col[i * 4 + 3] = smooth(SHORE, -6, z) * smooth(0, 1.2, landY(map, [], x, z) - y);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(pos.count), 1));
  geo.computeBoundingSphere();
  return geo;
}


export function createFlood(map, from) {
  const { hill, clock, cuts } = map;
  const group = new THREE.Group();
  const water = airMaterial({ water: true });
  
  const afloat = [];
  const pools = cuts
    .filter((c) => c.x0 > RUN_SPEED * clock.at(from, 0))
    .map((c) => {
      const y = Math.min(hill(c.x0), hill(c.x1)) - 3.1;
      const w = c.x1 - c.x0;
      const m = new THREE.Mesh(poolShape(map, c, y), water);
      m.userData.x = (c.x0 + c.x1) / 2;
      m.name = 'water';
      m.receiveShadow = true;
      group.add(m);
      for (let k = 0; k < Math.max(1, Math.floor(w / 9)); k++)
        afloat.push({ x: c.x0 + 2 + k * 9, y, z: k % 2 ? -5 : -2.6, s: k % 2 ? 2.2 : 1.6, x0: c.x0 + 1.4, x1: c.x1 - 1.4 });
      return m;
    });
  const boats = new THREE.InstancedMesh(shape('boat'), airMaterial({ side: THREE.DoubleSide }), Math.max(1, afloat.length));
  boats.frustumCulled = false;
  boats.castShadow = true;
  group.add(boats);
  const o = new THREE.Object3D();
  return {
    group,
    
    update(t, look, at) {
      water.color.copy(look.mid).lerp(look.top, 0.45);
      for (const p of pools) p.visible = Math.abs(p.userData.x - at.x) < 70;
      afloat.forEach((b, i) => {
        o.position.set(Math.min(b.x1, Math.max(b.x0, b.x + Math.sin(t * 0.7 + i) * 0.8)), b.y + 0.08 * Math.sin(t * 2.4 + i * 2), b.z);
        o.rotation.set(0, 0.2 * Math.sin(t * 0.9 + i), 0.09 * Math.sin(t * 2.4 + i));
        o.scale.setScalar(b.s);
        o.updateMatrix();
        boats.setMatrixAt(i, o.matrix);
      });
      boats.instanceMatrix.needsUpdate = true;
    },
  };
}
