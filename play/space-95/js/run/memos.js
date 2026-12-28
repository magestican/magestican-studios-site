
import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { airMaterial } from './haze.js';
import { landY } from './land.js';
import { seeded } from './scenery.js';
import { shape } from './shapes.js';

const MEMOS = 150;
const ROUND = 6; 


export function createMemos(map, from, { calm }) {
  const { clock, length } = map;
  const start = clock.at(from, 0);
  const memos = new THREE.InstancedMesh(shape('plane'), airMaterial({ side: THREE.DoubleSide }), MEMOS);
  memos.frustumCulled = false;
  memos.castShadow = true;
  const tints = ['#ffffff', '#fff3a0', '#c4ecff', '#c8f6dc'].map((c) => new THREE.Color(c));
  for (let i = 0; i < MEMOS; i++) memos.setColorAt(i, tints[i % 4]);
  const rnd = seeded(17);
  const lot = Array.from({ length: MEMOS }, () => [rnd(), rnd(), rnd(), rnd()]);

  const o = new THREE.Object3D();
  return {
    group: memos,
    
    update(t) {
      
      let n = 0;
      const many = calm ? MEMOS / 3 : MEMOS;
      for (let i = 0; i < many; i++) {
        const since = t - start - Math.sqrt(i / many) * 17;
        if (since < 0) break;
        const round = Math.floor(since / ROUND);
        const a = since - round * ROUND;
        const [p, q, r, s] = lot[(i + round * 37) % MEMOS];
        const born = RUN_SPEED * Math.min(t - a, length) - 6 + p * 40;
        const z = -2.6 - q * 24;
        const y0 = landY(map, [], born, z);
        const f = Math.max(0, a - 0.8);
        const size = (0.8 + 0.7 * s) * Math.min(1, a * 3);
        o.position.set(born + f * (9 + 5 * r), y0 + Math.min(a, 0.8) * 1.6 + f * (1.9 + 1.4 * s) + Math.sin(a * 2 + i) * 0.3, z - f * 1.2);
        
        const loose = Math.max(0, 1 - a / 1.1);
        o.rotation.set(0.45 + 0.25 * Math.sin(a * 2.2 + i) + loose * 5, 0.35 * loose, 0.2 + 0.1 * Math.sin(a * 1.7 + i));
        o.scale.setScalar(size);
        o.updateMatrix();
        memos.setMatrixAt(n++, o.matrix);
      }
      memos.count = n;
      memos.instanceMatrix.needsUpdate = true;
    },
  };
}
