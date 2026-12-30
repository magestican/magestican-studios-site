



import * as THREE from 'three';


export const POOL = { value: new THREE.Vector4(0, 0, 1, 0) };
export const NIGHT = [0.72, 0.74, 0.84], RED = [1.3, 0.6, 0.5], NEAR = [1.3, 0.86, 0.74]; 
const SOFT = 0.5; 
const COMES = 14; 

export const radius = (w, h) => Math.max(52, Math.min(140, 0.17 * Math.min(w, h)));

export const firstLight = (p, w, h) => (p.z > 0 && p.x > 0.1 * w && p.x < 0.9 * w && p.y > 0.12 * h && p.y < 0.7 * h ? [p.x, p.y] : [w / 2, 0.4 * h]);
const INSIDE = `(1.0 - smoothstep(uPool.z * ${SOFT}, uPool.z, distance(gl_FragCoord.xy, uPool.xy)))`;


export function shinesInPool(mat) {
  const first = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `${key}, in the pool`;
  mat.onBeforeCompile = (s) => {
    first(s); s.uniforms.uPool = POOL;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uPool;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= ${INSIDE};`);
  };
  return mat;
}

export class Torch {
  constructor(scene) {
    this.x = this.y = 0; this.to = null; 
    this.r = 60;
    const v = (a) => ({ value: new THREE.Vector3(...a) });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { uPool: POOL, uMoon: { value: new THREE.Vector4(0, 0, 1, 1) }, night: v(NIGHT), red: v(RED) },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      
      fragmentShader: `uniform vec4 uPool, uMoon; uniform vec3 night, red; void main() { float sky = smoothstep(0.9, 1.06, length((gl_FragCoord.xy - uMoon.xy) / uMoon.zw)); vec3 k = mix(vec3(1.0), mix(night, red, sky * ${INSIDE}), uPool.w); float more = max(0.0, max(k.r, max(k.g, k.b)) - 1.0); gl_FragColor = vec4(k - more, more); }`,
      depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    }));
    this.mesh.renderOrder = 9; this.mesh.frustumCulled = false; this.mesh.visible = false; 
    scene.add(this.mesh);
  }
  
  put(x, y, now = false) { this.to = { x, y }; if (now) Object.assign(this, this.to); }
  
  draw(k, w, h, dots, dt, still = false, moon = [0, 0, 0, 0], close = 0) { 
    this.r = radius(w, h) * (1 + 0.6 * close); this.mesh.visible = k > 0;
    if (this.to) {
      const e = still ? 1 : 1 - Math.exp(-dt * COMES); this.to.x = Math.max(0, Math.min(w, this.to.x)); this.to.y = Math.max(0, Math.min(h, this.to.y));
      this.x += (this.to.x - this.x) * e; this.y += (this.to.y - this.y) * e;
    }
    this.mesh.material.uniforms.red.value.set(...RED.map((v, i) => v + (NEAR[i] - v) * close));
    this.mesh.material.uniforms.uMoon.value.set(moon[0] * w * dots, moon[1] * h * dots, Math.max(1, moon[2] * w * dots), Math.max(1, moon[3] * h * dots));
    POOL.value.set(this.x * dots, (h - this.y) * dots, this.r * dots, k);
  }
  
  on(p) { return p.z > 0 && Math.hypot(p.x - this.x, p.y - this.y) < this.r * 0.65; }
}
