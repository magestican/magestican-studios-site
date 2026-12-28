







import * as THREE from 'three';
import { HALL_H } from '../constants.js';
import { ductMouthGeometry } from './ductMouth.js';

export const FALL = Object.freeze({
  grille: 0.55,   
  out: 0.62,      
  hop: 0.3,
  twist: 0.35,
  rest: 0.085,    
  tile: 0.035,    
  gravity: 9,
});


export function breakHole(gm, deckGroup) {
  gm.opened = true;
  if (gm.grille) { gm.grille.position.x = 0; gm.grille.userData.fly = { t: 0 }; }
  
  if (gm.cracks && gm.hole) { gm.cracks.position.x = 0; gm.hole.visible = true; }
  if (gm.tile) {
    
    gm.tile.userData.fall = { vy: -0.5 };
    const mouth = new THREE.Mesh(ductMouthGeometry({ w: 1.3, h: 1.3 }),
      new THREE.MeshBasicMaterial({ color: 0x050807, vertexColors: true }));
    mouth.rotation.x = Math.PI / 2; mouth.position.set(gm.gate.x, HALL_H - 0.01, gm.gate.z);
    deckGroup.add(mouth);
    gm.mouth = mouth;
  }
}


export function stepHoleFall(gm, dt) {
  const fall = gm.tile && gm.tile.userData.fall;
  if (fall) {
    fall.vy -= dt * FALL.gravity;
    const floor = FALL.tile - gm.group.position.y;
    const y = Math.max(floor, gm.tile.position.y + fall.vy * dt);
    gm.tile.position.y = y;
    
    gm.tile.rotation.set(0.04 * (1 - y / floor), 0, Math.PI * (y / floor));
    if (y <= floor) gm.tile.userData.fall = null;   
  }
  const fly = gm.grille && gm.grille.userData.fly;
  if (fly) {
    fly.t = Math.min(FALL.grille, fly.t + dt);
    const k = fly.t / FALL.grille;
    gm.grille.position.set(0, FALL.rest * k + FALL.hop * 4 * k * (1 - k), FALL.out * k);
    gm.grille.rotation.set((Math.PI / 2) * k * k, 0, FALL.twist * k);
    if (k >= 1) gm.grille.userData.fly = null;   
  }
  return !!((gm.tile && gm.tile.userData.fall) || (gm.grille && gm.grille.userData.fly));
}


export function openedBefore(gm, deckGroup) {
  if (gm.opened) return;
  breakHole(gm, deckGroup);
  for (let i = 0; i < 600 && stepHoleFall(gm, 1 / 60); i += 1);
}
