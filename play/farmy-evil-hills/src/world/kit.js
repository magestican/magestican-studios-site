


















import * as THREE from 'three';
import { stationKit, RECIPES } from '../../../../web-engine/horror/tools/stationMaterials.mjs';
import { paintMaterial } from '../../../../web-engine/ps1/materials.mjs';
import { bindSheet, texturedMaterial } from './textures.js';
import { readyGeometry, boxGeo, cylGeo, quadGeo } from './geo.js';
import { ROOM_KIT } from './roomKit.js';
import { PLANT_KIT } from './plantKit.js';
import { PLAIN_KIT } from './plainKit.js';
import { STEEL_KIT, lockerDoor, hallFrame } from './steelKit.js';
import { GEAR_KIT } from './gearKit.js';
import { boulderShape, boulderStrap, stoneSheet } from '../../../../web-engine/horror/arenaBoulder.js';
import { REST } from '../../../../web-engine/horror/restArea.js';
import { lockerPaint, tintSheet, steelShade } from '../../../../web-engine/horror/steelLook.js';

export { readyGeometry, boxGeo, cylGeo, quadGeo, lockerDoor, hallFrame };

const KITS = new Map();


export const bendName = (deckNo, n) => `${deckNo}${String.fromCharCode(65 + (n % 26))}`;






export function kitFor(arch, deckNo = 1) {
  let k = KITS.get(arch.name);
  if (!k) {
    const sheets = stationKit(arch, { size: 128, seed: 11 + arch.act * 7, deckNo });
    sheets.hide = paintMaterial('hidePig', { size: 64, seed: 3 + arch.act });
    
    
    
    sheets.lockerPaint = tintSheet(sheets.steel, lockerPaint(arch, sheets));
    sheets.steel = tintSheet(sheets.steel, steelShade(sheets));
    
    sheets.restWall = RECIPES.wallBand(128, 61 + arch.act, REST.paint);
    sheets.restFloor = RECIPES.floorConcrete(128, 71 + arch.act, REST.paint, { litter: null });
    
    sheets.stone = stoneSheet(sheets.concrete);
    const tex = {}; const mat = {};
    for (const [name, sheet] of Object.entries(sheets)) {
      if (name === 'sign') continue;
      
      tex[name] = bindSheet(sheet, { flipY: true });
      mat[name] = texturedMaterial(tex[name]);
    }
    
    mat.doorLeaf = texturedMaterial(tex.door, { side: THREE.DoubleSide });
    
    mat.restSign = new THREE.MeshBasicMaterial({ map: bindSheet(RECIPES.restArea(128, 5), { repeat: false, flipY: true }), fog: false });
    
    mat.restSign.color.setScalar(1.8);
    k = { arch, sheets, tex, mat, signFor: -1, sign: null, signTex: null };
    KITS.set(arch.name, k);
  }
  if (k.signFor !== deckNo) {
    if (k.signTex) k.signTex.dispose();
    for (const b of k.bends || []) b.tex.dispose();
    const line1 = arch.name === 'processing' ? 'PROC' : arch.name === 'dark' ? 'DECK' : 'STOCK';
    const sheet = RECIPES.sign(128, 10 + deckNo, arch.palette, { line1, line2: String(deckNo).padStart(2, '0') });
    k.signTex = bindSheet(sheet, { repeat: false, flipY: true });
    k.sign = texturedMaterial(k.signTex);
    k.signFor = deckNo;
    
    
    k.bends = [];
    k.bendSign = (n) => {
      if (!k.bends[n]) {
        const t = bindSheet(RECIPES.sign(128, 10 + deckNo + n * 7, arch.palette, { line1, line2: bendName(deckNo, n) }), { repeat: false, flipY: true });
        k.bends[n] = { tex: t, mat: texturedMaterial(t) };
      }
      return k.bends[n].mat;
    };
  }
  return k;
}


export function kitTextureCount(kit) { return Object.keys(kit.tex).length + (kit.signTex ? 1 : 0) + (kit.bends ? kit.bends.filter(Boolean).length : 0); }






function shapeMesh(s, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2));
  geo.setAttribute('aColor', new THREE.BufferAttribute(s.colour, 3));
  return new THREE.Mesh(geo, material);
}







export function buildBoulder(radius, k) {
  const g = new THREE.Group();
  g.add(shapeMesh(boulderShape({ radius }), k.mat.stone));
  const up = [0, 1, 0];
  g.add(shapeMesh(boulderStrap({ radius, a: up, b: [1, 0, 0] }), k.mat.steel));
  g.add(shapeMesh(boulderStrap({ radius, a: up, b: [0, 0, 1], lift: 0.045 }), k.mat.steel));
  g.add(shapeMesh(boulderStrap({ radius, a: [0, 0, 1], b: [1, 0, 0], w: 0.24, lift: 0.06, tile: 0.7 }), k.mat.stripes));
  g.add(mesh(cylGeo(0.08, 0.15, 0.22, 8, 0.4), k.mat.steel, 0, radius - 0.04, 0));
  g.userData.mover = true;
  return g;
}


export function buildRockChips(n, k) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i += 1) {
    const m = shapeMesh(boulderShape({ radius: 0.5, detail: 0 }), k.mat.stone);
    m.visible = false;
    g.add(m);
  }
  g.userData.mover = true;
  return g;
}


export function buildCable(x, z, k) {
  const c = mesh(cylGeo(0.04, 0.04, 1, 6, 0.2), k.mat.steel, x, 0, z);
  c.userData.mover = true;
  return c;
}

export function hangCable(cable, top, foot) {
  cable.position.y = (top + foot) / 2;
  cable.scale.y = Math.max(0.01, top - foot);
}

const mesh = (geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); return m; };



const PROPS = Object.freeze({ ...ROOM_KIT, ...PLANT_KIT, ...PLAIN_KIT, ...STEEL_KIT, ...GEAR_KIT });


export const PROP_NAMES = Object.freeze(Object.keys(PROPS));






export function buildProp(name, spec, kit, flat) {
  return (PROPS[name] || PROPS.barrel)(kit, spec || {}, flat);
}
