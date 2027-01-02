


import * as THREE from 'three';
import { LIVERY } from './cityMachines.js';

export const NOISE3 = `float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.1371)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;



export function iron({ burnt = false, kin = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.35, envMapIntensity: 1.1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLampA = { value: new THREE.Color(LIVERY[0].glow) }; s.uniforms.uLampB = { value: new THREE.Color(LIVERY[1].glow) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rim; varying vec2 vRim; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRim = rim; vOn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vRim; varying vec3 vOn; uniform vec3 uLampA, uLampB;\n${NOISE3}`)
      .replace('#include <color_fragment>', `vec3 coat = vColor; float lamp = ${burnt ? '0.0' : 'step(min(distance(coat, uLampA), distance(coat, uLampB)), 0.03)'};
        float soot = n3(vOn * 0.42) * 0.6 + n3(vOn * 1.05 + 7.0) * 0.4; float run = n3(vec3(vOn.x * 1.5, vOn.y * 0.26, vOn.z * 1.5) + 21.0); float bite = n3(vOn * 2.1 + 3.0);
        coat *= mix(0.34, 1.12, smoothstep(0.26, 0.64, soot)); coat = mix(coat, vec3(0.050, 0.030, 0.017), 0.62 * smoothstep(0.56, 0.78, run));
        float off = min(vRim.x, vRim.y - vRim.x); float wide = max(0.13, fwidth(off) * 1.1); float worn = smoothstep(wide, wide * 0.25, off) * (0.13 / wide) * smoothstep(0.24, 0.52, bite + soot * 0.25);
        float bare = max(worn * 0.9, 0.45 * smoothstep(0.73, 0.82, bite)); coat = mix(coat, vec3(0.33, 0.31, 0.27), bare);
        ${burnt ? 'coat = mix(coat * 0.16, vec3(0.022, 0.018, 0.015), 0.55);' : ''}${kin ? 'coat = mix(coat, dot(coat, vec3(0.3, 0.5, 0.2)) * vec3(0.30, 0.62, 0.47), 0.86);' : ''} diffuseColor.rgb = mix(coat, vec3(0.02), lamp);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.78, 0.50, smoothstep(0.3, 0.7, soot)), 0.34, bare);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(0.28, 0.75, bare);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += ${kin ? 'vec3(0.2, 0.75, 0.5) * lamp * 1.1' : 'vColor * lamp * 3.2'};`);
  };
  m.customProgramCacheKey = () => `iron${burnt}${kin}`;
  return m;
}


export const CUT = { value: 0 };

export function ruin(foot = [0.018, 0.022, 0.013], gone = null) { 
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uCut = gone || CUT; s.uniforms.uFoot = { value: new THREE.Vector3(...foot) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 onto = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n onto = instanceMatrix * onto;\n#endif\n vOn = (modelMatrix * onto).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOn; uniform float uCut; uniform vec3 uFoot;\n${NOISE3}`).replace('#include <color_fragment>', `#include <color_fragment>
      ${gone ? 'if (uCut > 0.0 && vOn.y + 2.5 * n3(vOn * 0.7) > mix(52.0, 3.4, uCut)) discard;' : 'if (uCut > 0.0 && distance(vOn, cameraPosition) + 5.0 * n3(vOn * 0.5) < uCut && vOn.y + 1.8 * n3(vOn * 0.7) > 3.4) discard;'} // a broken edge, not a screen of dots
      float stain = n3(vOn * 0.16) * 0.55 + n3(vOn * 0.6 + 5.0) * 0.45; float run = n3(vec3(vOn.x * 0.9, vOn.y * 0.09, vOn.z * 0.9)); float grit = n3(vOn * 2.7);
      diffuseColor.rgb *= mix(0.30, 1.10, smoothstep(0.24, 0.70, stain)) * mix(1.0, 0.42, smoothstep(0.50, 0.74, run)) * (0.78 + 0.44 * grit);
      diffuseColor.rgb = mix(diffuseColor.rgb, uFoot, 0.75 * smoothstep(5.0, 0.0, vOn.y + 4.0 * (stain - 0.5)));`);
  };
  m.customProgramCacheKey = () => `ruin${!!gone}`;
  return m;
}


export const WEATHER = { sky: 0x84817a, top: 0x1f2324, ground: 0x28231d, sun: 0xf3dcbc };
