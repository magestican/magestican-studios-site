






import * as THREE from 'three';
import { LIFT, carWorld } from '../../../../web-engine/horror/lift.js';
import { RECIPES } from '../../../../web-engine/horror/tools/stationMaterials.mjs';
import { FADE } from '../../../../web-engine/horror/propFade.js';
import { boxGeo } from './geo.js';
import { bindSheet } from './textures.js';

const two = (n) => String(n).padStart(2, '0');


export function lampSays(ride, level) {
  const moving = ride.phase === 'riding';
  return { deck: moving && ride.rise < 0.5 ? level - 1 : level, down: moving || ride.phase === 'closing' || ride.phase === 'held' };
}


export const CAR_NUMBER = Object.freeze({ size: 0.52, y: 2.56, in: 0.16 });
const LAMPS = new Map();
const lampTex = (deck, down) => {
  const key = `${deck}|${down}`;
  if (!LAMPS.has(key)) LAMPS.set(key, bindSheet(RECIPES.deckLamp(128, 3, null, { line: two(deck), down }), { repeat: false, flipY: true }));
  return LAMPS.get(key);
};


export function buildCarNumber(steel) {
  const g = new THREE.Group(); const C = CAR_NUMBER;
  g.add(new THREE.Mesh(boxGeo(C.size + 0.06, C.size + 0.06, 0.06, 0.4), steel));
  const rod = new THREE.Mesh(boxGeo(0.05, LIFT.height - C.y - C.size / 2, 0.05, 0.4), steel);
  rod.position.y = (LIFT.height - C.y + C.size / 2) / 2; g.add(rod);
  const mat = new THREE.MeshBasicMaterial({ map: lampTex(1, false), fog: false });
  for (const f of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(C.size, C.size), mat);
    face.position.z = f * 0.035; face.rotation.y = f > 0 ? 0 : Math.PI; g.add(face);
  }
  g.userData.says = null;
  g.userData.show = (s) => {
    const was = g.userData.says; if (was && was.deck === s.deck && was.down === s.down) return;
    g.userData.says = s; mat.map = lampTex(s.deck, s.down);
  };
  return g;
}


export const LEAF_FIGURE = Object.freeze({ w: 0.6, h: 1, y: 1.22, off: 0.03 });

export function leafFigure(deck, side) {
  const t = bindSheet(RECIPES.deckFigure(128, 5 + deck * 2 + side, null, { figure: two(deck).slice(-2)[side > 0 ? 0 : 1] }), { repeat: false, flipY: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LEAF_FIGURE.h, LEAF_FIGURE.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, color: 0xffffff }));
  m.rotation.y = Math.PI; m.userData.noBake = true; m.userData.figure = true;
  return m;
}



export const BOARD = Object.freeze({ size: 0.8, y: 2.44, out: 7, left: 0.72 });
export function boardAt(car) {
  
  const f = car.face; const at = carWorld(car, LIFT.depth / 2 + BOARD.out, 0);
  return { x: at.x + f.z * BOARD.left, y: BOARD.y, z: at.z - f.x * BOARD.left, yaw: Math.atan2(-f.x, -f.z) };
}

export function hangBoard(car, deck, roof, kit) {
  const at = boardAt(car); const S = BOARD.size; const g = new THREE.Group();
  g.position.set(at.x, at.y, at.z); g.rotation.y = at.yaw; g.userData.noBake = true;
  g.add(new THREE.Mesh(boxGeo(S + 0.06, S + 0.06, 0.05, 0.4), kit.mat.steel));
  const mat = new THREE.MeshBasicMaterial({ map: bindSheet(RECIPES.sign(128, 40 + deck, kit.arch.palette, { line1: 'DECK', line2: two(deck) }), { repeat: false, flipY: true }), color: 0xd8d4c8, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  for (const f of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(S, S), mat); face.position.z = f * 0.06;   
    face.rotation.y = f > 0 ? 0 : Math.PI; g.add(face);
    const h = Math.max(0.05, roof - at.y - S / 2);
    const rod = new THREE.Mesh(boxGeo(0.03, h, 0.03, 0.4), kit.mat.steel); rod.position.set(f * S * 0.36, (S + h) / 2, 0); g.add(rod);
  }
  return { mesh: g, circles: [{ x: at.x, z: at.z, r: S / 2 }], base: at.y - S / 2, h: roof, near: 2.8, focus: [], fade: { ...FADE, alpha: 0.05 } };
}



export const ROCK_LAMP = Object.freeze({ r: 0.17, h: 0.17, over: 0.2, blink: 1.1, wait: 0xe0402a, dim: 0x5a1a12, go: 0x7dffc4, dark: 0x1c2622 });
export function rockSays(state, t, calm = false) {
  if (state === 'hung') return ROCK_LAMP.go;
  if (state !== 'rewinding') return ROCK_LAMP.dark;
  return calm || (t * ROCK_LAMP.blink) % 1 < 0.6 ? ROCK_LAMP.wait : ROCK_LAMP.dim;
}
export function buildRockLamp() {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(ROCK_LAMP.r, ROCK_LAMP.r, ROCK_LAMP.h, 10), new THREE.MeshBasicMaterial({ color: ROCK_LAMP.go, fog: false }));
  m.userData.noBake = true;
  return m;
}
