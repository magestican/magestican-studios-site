




import * as THREE from 'three';
import { goesAlone, send, thinsAlone } from './cost.js';
import { blade, LEAF_LOOK, leafMap, leafStalk, paintLeaf } from './standins.js';

const swap = (code, at, more) => code.replace(`#include <${at}>`, `#include <${at}>\n${more}`);

function bitten(mat, { spots, r }) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey(), at = Array.from({ length: 32 }, (_, i) => new THREE.Vector2(spots[i]?.x ?? 9, spots[i]?.y ?? 9));
  mat.customProgramCacheKey = () => `${key} bitten`;
  mat.onBeforeCompile = (s, card) => {
    before.call(mat, s, card);
    s.uniforms.uBites = { value: at }; s.uniforms.uBite = { value: r };
    s.vertexShader = swap(swap(s.vertexShader, 'common', 'attribute uint cuts; flat varying uint vCuts; varying vec2 vLeaf;'), 'begin_vertex', 'vCuts = cuts; vLeaf = vec2(2.0 * uv.x - 1.0, 1.0 - 2.0 * uv.y);');
    s.fragmentShader = swap(swap(s.fragmentShader, 'common', 'flat varying uint vCuts; varying vec2 vLeaf; uniform vec2 uBites[32]; uniform float uBite;'), 'map_fragment', `
      float left = 1.0; // how far it is from here to the nearest bite
      for (int i = 0; i < 32; i++) if (((vCuts >> uint(i)) & 1u) == 1u) left = min(left, distance(vLeaf, uBites[i]) - uBite);
      diffuseColor.a = min(diffuseColor.a, clamp(0.5 + left / max(fwidth(left), 0.0001), 0.0, 1.0)); // a soft edge one dot wide, as the leaf's own`);
  };
  return mat;
}

function shade() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); 
  mat.customProgramCacheKey = () => 'shadow of a leaf';
  mat.onBeforeCompile = (s) => { s.vertexShader = swap(swap(s.vertexShader, 'common', 'attribute float gone;'), 'begin_vertex', 'transformed *= step(gone, 0.5);'); };
  return mat;
}

const FRESH = [1, 1, 1];
export class LeafLot {
  
  constructor(scene, most, spotsOf) { this.scene = scene; this.most = most; this.spotsOf = spotsOf; this.kinds = new Map(); }
  of(kind) {
    let set = this.kinds.get(kind);
    if (set) return set;
    const bites = this.spotsOf(kind), map = leafMap(paintLeaf(kind, 512)), many = (geo, mat, cut) => {
      const m = new THREE.InstancedMesh(geo, thinsAlone(mat), this.most); goesAlone(m, [geo]);
      m.castShadow = m.receiveShadow = true; m.customDepthMaterial = shade();
      if (cut) { geo.setAttribute('cuts', m.cuts = new THREE.InstancedBufferAttribute(new Uint32Array(this.most), 1).setUsage(THREE.DynamicDrawUsage)); bitten(mat, bites); bitten(m.customDepthMaterial, bites); }
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.most * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage); 
      m.frustumCulled = false; m.count = 0; this.scene.add(m); return m;
    };
    set = [
      many(blade(kind, 6, 8), new THREE.MeshStandardMaterial({ map, color: LEAF_LOOK[kind].tint ?? '#ffffff', alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.55 }), true),
      many(leafStalk(kind), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })),
    ];
    this.kinds.set(kind, set); return set;
  }
  begin() { for (const set of this.kinds.values()) for (const m of set) m.count = 0; }
  
  add(v) {
    if (v.whole.value > 0.97) return; 
    v.mesh.updateMatrix();
    
    for (const [i, m] of this.of(v.kind).entries()) if (m.count < this.most && !(i && v.onTwig)) {
      m.gone.array[m.count] = v.whole.value; if (m.cuts) m.cuts.array[m.count] = v.cuts ?? 0; m.instanceColor.array.set(v.color ?? FRESH, m.count * 3); m.setMatrixAt(m.count++, v.mesh.matrix);
    }
  }
  end() { for (const set of this.kinds.values()) for (const m of set) { m.visible = m.count > 0; send(m); } }
}
