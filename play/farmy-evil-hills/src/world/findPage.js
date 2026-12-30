





import * as THREE from 'three';
import { readyGeometry } from './geo.js';
import { texturedMaterial } from './textures.js';

export const PAGE = Object.freeze({ width: 1024, height: 1024 });


export const SHEETS = Object.freeze({
  safety: [778, 462, 224, 112, 1.4, 0.7],
  drumP9: [2, 626, 125, 106, 0.52, 0.44],
  muster: [226, 2, 320, 230, 1.6, 1.15],
  stallC: [739, 626, 160, 68, 0.8, 0.34],
  chalkSmall: [443, 248, 240, 160, 1.5, 1],
  growth: [520, 462, 160, 120, 1, 0.75],
  order: [166, 248, 149, 206, 0.62, 0.86],
  coldStore: [2, 736, 192, 51, 1.2, 0.32],
  inside: [319, 248, 120, 192, 0.46, 0.74],
  arrow: [375, 626, 176, 96, 1.1, 0.6],
  okaforChalk: [198, 736, 128, 42, 0.8, 0.26],
  outgoing: [131, 626, 240, 99, 1.5, 0.62],
  farmKent: [330, 736, 67, 38, 0.42, 0.24],
  farmOrkney: [401, 736, 67, 38, 0.42, 0.24],
  farmHellas: [472, 736, 67, 38, 0.42, 0.24],
  farmTycho: [543, 736, 67, 38, 0.42, 0.24],
  farmLuna: [614, 736, 67, 38, 0.42, 0.24],
  plates: [550, 2, 340, 220, 1.7, 1.1],
  job: [684, 462, 90, 120, 0.3, 0.4],
  contractors: [2, 2, 220, 242, 1, 1.1],
  marks: [687, 248, 240, 160, 1.5, 1],
  delivery: [2, 248, 160, 210, 0.8, 1.05],
  letter: [2, 462, 115, 160, 0.36, 0.5],
  stallNine: [555, 626, 180, 72, 0.9, 0.36],
  goodsBolts: [121, 462, 129, 129, 0.62, 0.62],
  goodsAid: [254, 462, 129, 129, 0.62, 0.62],
  goodsBoth: [387, 462, 129, 129, 0.62, 0.62],
});


let picture = null;

export function pageMap() {
  if (picture) return picture;
  const map = new THREE.Texture(); map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false;
  if (typeof Image !== 'undefined') {
    const pic = new Image(); pic.onload = () => { map.image = pic; map.needsUpdate = true; };
    pic.src = new URL('../../assets/finds/finds.webp', import.meta.url).href;
  }
  picture = map;
  return map;
}

let material = null;

export function pageMaterial() {
  if (material) return material;
  material = texturedMaterial(pageMap());
  const line = '  vec3 c = texture2D(uMap, vUv)';
  if (!material.fragmentShader.includes(line)) throw new Error('findPage: the sampling line of the textured shader is not where it was');
  material.fragmentShader = material.fragmentShader.replace(line, `  if (texture2D(uMap, vUv).a < 0.5) discard;\n${line}`);
  
  material.polygonOffset = true; material.polygonOffsetFactor = -2; material.polygonOffsetUnits = -4;
  return material;
}


export function sheetGeo(id, k = 1, flip = false) {
  const [x, y, w, h, wide, tall] = SHEETS[id]; const W = wide * k; const H = tall * k;
  const g = new THREE.PlaneGeometry(W, H, Math.max(1, Math.ceil(W / 0.4)), Math.max(1, Math.ceil(H / 0.4))).toNonIndexed(); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (x + (flip ? 1 - uv.getX(i) : uv.getX(i)) * w) / PAGE.width, 1 - (y + (1 - uv.getY(i)) * h) / PAGE.height);
  return readyGeometry(g);
}
