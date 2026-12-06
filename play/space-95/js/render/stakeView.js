



import * as THREE from 'three';
import { STAKE } from '../sim/stake.js';

const ORANGE = 0xff7a1a;
const STEEL = 0xd8dde6;
const POOL = 6;


export function createStakeView(scene, level) {
  if (level.mode) return null;
  const plateMat = new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true });
  const rodMat = new THREE.MeshBasicMaterial({ color: STEEL });
  const tagMat = new THREE.MeshBasicMaterial({ color: ORANGE, side: THREE.DoubleSide });
  const make = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    scene.add(m);
    return m;
  };
  const plates = Array.from({ length: POOL }, () => make(new THREE.BoxGeometry(1, 0.14, 0.7), plateMat));
  const rods = Array.from({ length: POOL }, () => make(new THREE.BoxGeometry(1, 0.07, 0.07), rodMat));
  const tags = Array.from({ length: POOL }, () => make(new THREE.PlaneGeometry(0.32, 0.22), tagMat));
  return {
    
    update(s, time, still) {
      for (const m of [...plates, ...rods, ...tags]) m.visible = false;
      const st = s.stake;
      let pi = 0;
      let ri = 0;
      let ti = 0;
      const T = s.world.tile;
      if (st) {
        const blinkOff = !still && Math.floor(time * 5) % 2 === 1; 
        for (const k of st.steps) {
          const warn = k.t <= STAKE.WARN;
          const plate = plates[pi++];
          const rod = rods[ri++];
          if (!plate || !rod) break;
          const xs = k.cells.map(([c]) => (c + 0.5) * T);
          const x0 = Math.min(...xs) - T / 2;
          const x1 = Math.max(...xs) + T / 2;
          plate.visible = !(warn && blinkOff);
           (plate.material).opacity = warn && still ? 0.5 : 1;
          plate.scale.x = x1 - x0;
          plate.position.set((x0 + x1) / 2, k.y - 0.07, 0.05);
          rod.visible = plate.visible;
          if (k.post) {
            
            rod.scale.set(1, (k.y - k.base) / 0.07, 1);
            rod.rotation.z = 0;
            rod.scale.x = 0.07;
            rod.position.set((x0 + x1) / 2, (k.base + k.y) / 2, 0.02);
          } else {
            
            rod.scale.set(x1 - x0 + 0.3, 1, 1);
            rod.rotation.z = 0;
            rod.position.set((x0 + x1) / 2 + k.dir * 0.15, k.y - 0.2, 0.02);
          }
        }
        for (const sh of st.shots) {
          const rod = rods[ri++];
          if (!rod) break;
          rod.visible = true;
          rod.scale.set(0.6, 1, 1);
          rod.rotation.z = 0;
          rod.position.set(sh.x - sh.dir * 0.3, sh.y, 0.1);
        }
      }
      for (const e of s.entities ?? []) {
        if (!(e.pinned > 0)) continue;
        const tag = tags[ti++];
        const rod = rods[ri++];
        if (!tag || !rod) break;
        
        tag.visible = true;
        tag.position.set(e.x + 0.16, e.y + e.h + 0.42, 0.12);
        rod.visible = true;
        rod.scale.set(0.5, 1, 1);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(e.x, e.y + e.h + 0.2, 0.11);
      }
    },
  };
}
