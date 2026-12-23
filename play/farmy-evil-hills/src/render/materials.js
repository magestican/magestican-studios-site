


















import * as THREE from 'three';
import { lookVertex, lookFragment, lookModeUniforms, FOG } from '../../../../web-engine/horror/lookShader.mjs';


export const LOOK_MATS = [];


export function lookUniforms() {
  return {
    uFogNear: { value: FOG.near },
    uFogFar: { value: FOG.far },
    uPrelit: { value: 1 },
    uLocal: { value: new THREE.Vector3(1, 1, 1) },
    uRim: { value: new THREE.Vector3(0, 0, 0) },
  };
}


export function lookShaders(kind) {
  return { vertexShader: lookVertex(), fragmentShader: lookFragment(kind) };
}

export function registerLookMaterial(m) {
  LOOK_MATS.push(m);
  return m;
}

let currentMode = null;
let currentFog = { near: FOG.near, far: FOG.far };





export function setLookMode(mode) {
  if (mode === currentMode) return false;
  currentMode = mode;
  const u = lookModeUniforms(mode, currentFog);
  for (const m of LOOK_MATS) {
    const U = m.uniforms;
    if (!U || !U.uFogNear) continue;
    U.uFogNear.value = u.uFogNear;
    U.uFogFar.value = u.uFogFar;
    U.uPrelit.value = u.uPrelit;
    if (U.uDim) U.uDim.value = u.uDim;
  }
  return true;
}


export function setFog(near, far) {
  currentFog = { near, far };
  if (currentMode === 'game') { currentMode = null; setLookMode('game'); }
  return currentFog;
}

export function lookState() {
  return { mode: currentMode, fogNear: currentFog.near, fogFar: currentFog.far, materials: LOOK_MATS.length };
}


export const RIM = Object.freeze([0.42, 0.52, 0.56]);

export const rimAt = (l) => 0.33 + 0.67 * Math.min(1, Math.max(0, (l.x + l.y + l.z) / 3));






export function litMover(mesh, sample, { rim = false } = {}) {
  const white = new THREE.Vector3(1, 1, 1);
  mesh.onBeforeRender = (renderer, scene, camera, geometry, material) => {
    const u = material.uniforms && material.uniforms.uLocal;
    if (!u || currentMode === 'intro') return;   
    sample(u.value, mesh);
    if (rim) material.uniforms.uRim.value.fromArray(RIM).multiplyScalar(rimAt(u.value));
    material.uniformsNeedUpdate = true;
  };
  mesh.onAfterRender = (renderer, scene, camera, geometry, material) => {
    const u = material.uniforms && material.uniforms.uLocal;
    if (!u) return;
    u.value.copy(white);
    if (rim) material.uniforms.uRim.value.set(0, 0, 0);
    material.uniformsNeedUpdate = true;
  };
  return mesh;
}
