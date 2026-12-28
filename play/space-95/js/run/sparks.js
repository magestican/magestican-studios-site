

import * as THREE from 'three';

const FRAG = `
varying vec4 vColor;
void main() {
  // the fall-off is shaped in display space and reaches exactly 0 at the rim: a big glow has no visible edge
  float d = length(gl_PointCoord - .5) * 2.;
  float edge = max(0., 1. - d * d);
  float a = exp(-d * d * 4.) * edge * edge;
  gl_FragColor = vec4(pow(vColor.rgb, vec3(.4545)) * a * vColor.a, 1.);
}`;


const FRAG_SCRAP = `
varying vec4 vColor; varying float vTurn;
void main() {
  vec2 q = (gl_PointCoord - .5) * 2.;
  float a = vTurn * .7;
  q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
  float face = cos(vTurn * 1.3);
  if (abs(q.x) > .62 * max(.12, abs(face)) || abs(q.y) > .62 || vColor.a <= 0.) discard;
  gl_FragColor = vec4(vColor.rgb * (face > 0. ? 1. : .72), 1.);
  #include <colorspace_fragment>
}`;

const material = ( vertexShader,  uniforms, scrap = false) =>
  new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: scrap ? FRAG_SCRAP : FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: scrap ? THREE.NormalBlending : THREE.AdditiveBlending,
  });


export const pointScale = { value: 800 };


export function createSparks(max = 2600) {
  const attrs =  ({});
  const geo = new THREE.BufferGeometry();
  for (const [name, size] of  ([
    ['position', 3],
    ['aVel', 3],
    ['aLife', 4],
    ['aColor', 3],
  ])) {
    attrs[name] = new THREE.BufferAttribute(new Float32Array(max * size), size);
    attrs[name].setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, attrs[name]);
  }
  const uniforms = { uTime: { value: 0 }, uScale: pointScale };
  
  const mat = material(
    `attribute vec3 aVel, aColor; attribute vec4 aLife; uniform float uTime, uScale; varying vec4 vColor; varying float vTurn;
    void main() {
      float t = uTime - aLife.x;
      float k = t / max(aLife.y, .001);
      float on = step(0., t) * step(k, 1.) * step(.001, aLife.y);
      float drag = (1. - exp(-2.2 * t)) / 2.2;
      vec3 p = position + aVel * drag + vec3(0., -.5 * aLife.w * t * t, 0.);
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = on * aLife.z * uScale / max(.1, -mv.z) * (1. - k * k);
      vColor = vec4(aColor, on);
      vTurn = position.x * 7. + position.y * 5. + aVel.y * 3. + uTime * 6.;
    }`,
    uniforms,
    true,
  );
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 20;
  let at = 0;
  const c = new THREE.Color();

  



  function burst(
    p,
    { n = 1, speed = 0, up = 0, color, life = 0.6, size = 0.4, fall = 0, ring = false, spread = 0, vel = [0, 0, 0], delay = 0 },
  ) {
    c.set(color);
    for (let i = 0; i < n; i++) {
      const a = ring ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2;
      const v = speed * (ring ? 1 : 0.35 + 0.65 * Math.random());
      const j = () => (Math.random() - 0.5) * 2 * spread;
      attrs.position.setXYZ(at, p[0] + j(), p[1] + j(), p[2] + j());
      attrs.aVel.setXYZ(at, vel[0] + Math.cos(a) * v, vel[1] + up + Math.sin(a) * v, vel[2] + (ring ? 0 : (Math.random() - 0.5) * v));
      attrs.aLife.setXYZW(at, uniforms.uTime.value + delay, life * (ring ? 1 : 0.6 + 0.6 * Math.random()), size, fall);
      attrs.aColor.setXYZ(at, c.r, c.g, c.b);
      at = (at + 1) % max;
    }
    for (const k of Object.keys(attrs)) attrs[k].needsUpdate = true;
  }
  return {
    points,
    burst,
    time( t) {
      uniforms.uTime.value = t;
    },
    
    clear() {
       (attrs.aLife.array).fill(0);
      attrs.aLife.needsUpdate = true;
    },
  };
}


export function createHalos(list, pulse) {
  const geo = new THREE.BufferGeometry();
  const c = new THREE.Color();
  const pos = new Float32Array(list.flatMap((h) => h.p));
  const col = new Float32Array(
    list.flatMap((h) => {
      c.set(h.color);
      return [c.r, c.g, c.b, h.a ?? 1];
    }),
  );
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(list.map((h) => h.size)), 1));
  const mat = material(
    `attribute vec4 aColor; attribute float aSize; uniform float uScale, uPulse; varying vec4 vColor;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = aSize * (1. + .22 * uPulse) * uScale / max(.1, -mv.z);
      vColor = vec4(aColor.rgb, aColor.a * step(.001, aSize));
    }`,
    { uScale: pointScale, uPulse: pulse },
  );
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 19;
  return points;
}
