

import * as THREE from 'three';
import { createFlood } from './flood.js';
import { createMemos } from './memos.js';
import { seeded } from './scenery.js';



const EFFECTS = { flood: createFlood, memos: createMemos };
const DROPS = 1100;
const BOX = [54, 26, 30]; 

function createRain() {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  const rnd = seeded(3);
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: DROPS * 4 }, rnd)), 4));
  geo.instanceCount = DROPS;
  const uniforms = { uAt: { value: new THREE.Vector3() }, uTime: { value: 0 }, uRain: { value: 0 }, uTint: { value: new THREE.Color() } };
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
attribute vec4 aSeed; uniform vec3 uAt; uniform float uTime, uRain; varying float vA;
void main() {
  vec3 box = vec3(${BOX.map((n) => n.toFixed(1)).join(',')});
  float speed = 21. + 8. * aSeed.w;
  vec3 p = aSeed.xyz * box;
  p.y -= uTime * speed; p.x -= uTime * 3.5;
  p = mod(p - uAt, box) - box * vec3(.5, .4, .75) + uAt;
  float on = step(aSeed.w, uRain);
  p.x += position.x * .022 * on + position.y * .16;
  p.y += position.y * 1.25 * on;
  vA = position.y * on;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`,
      fragmentShader: `
varying float vA; uniform vec3 uTint;
void main() { gl_FragColor = vec4(uTint, .5 * vA + .05);
#include <colorspace_fragment>
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 21;
  mesh.name = 'rain';
  return { mesh, uniforms };
}


export function createWeather(map, { calm }) {
  const group = new THREE.Group();
  const rain = createRain();
  const effects = map.shift.days.map(({ what, from }) => (typeof what === 'string' ? EFFECTS[what] : what)(map, from, { calm }));
  group.add(rain.mesh, ...effects.map((e) => e.group));
  return {
    group,
    
    update(t, look, at) {
      rain.uniforms.uAt.value.copy(at);
      rain.uniforms.uTime.value = calm ? t * 0.35 : t;
      rain.uniforms.uRain.value = look.rain * (calm ? 0.4 : 1);
      rain.uniforms.uTint.value.copy(look.glow);
      rain.mesh.visible = look.rain > 0.01;
      for (const e of effects) e.update(t, look, at);
    },
  };
}
