










import * as THREE from 'three';
import { hash2 } from '../constants.js';
import { HAZARD } from '../../../../web-engine/horror/hazards.js';

export const FIRE = Object.freeze({
  along: 6, across: 4,                  
  wide: Object.freeze([0.5, 0.78]),     
  high: Object.freeze([0.5, 1.45]),     
  sparks: 26,
  spark: 0.035,                         
  sparkRise: 1.9,                       
  cell: 1 / 32,                         
  pad: 0.3,                             
  ragged: 0.24,                         
  lens: Object.freeze([1.0, 2.6]),      
});





export function tonguesOf({ length, depth }) {
  const out = [];
  for (let j = 0; j < FIRE.across; j += 1) {
    for (let i = 0; i < FIRE.along; i += 1) {
      const r = (n) => hash2(i * 5.13 + n * 1.7, j * 9.31 + n);
      const w = FIRE.wide[0] + (FIRE.wide[1] - FIRE.wide[0]) * r(1);
      const shift = (j % 2 ? 0.25 : -0.25) + (r(2) - 0.5) * 0.5;
      const u0 = ((i + 0.5 + shift) / FIRE.along - 0.5) * length;
      const lim = length / 2 - w / 2;
      const u = Math.max(-lim, Math.min(lim, u0));
      const v = Math.max(0.1, Math.min(depth - 0.12, ((j + 0.5 + (r(3) - 0.5) * 0.6) / FIRE.across) * depth));
      const byWall = 1 - v / depth;
      const end = 1 - 0.45 * Math.max(0, Math.abs(u) / (length / 2) - 0.45) / 0.55;
      const h = (FIRE.high[0] + (FIRE.high[1] - FIRE.high[0]) * byWall) * end * (0.78 + 0.22 * r(4));
      out.push({ u, v, w, h, seed: r(5) * 17 });
    }
  }
  return out;
}


function noise(x, y) {
  const i = Math.floor(x); const j = Math.floor(y);
  const s = (k) => k * k * (3 - 2 * k); const a = s(x - i); const b = s(y - j);
  const q = (m, n) => hash2(i + m + 31.7, j + n + 11.3);
  return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b;
}





export function charAt(u, v, { length, depth }) {
  const edge = Math.min(length / 2 - Math.abs(u), depth - v);        
  const lump = (noise(u * 2.3 + 7, v * 2.3 + 3) - 0.5) * 1.5 + (noise(u * 7.1, v * 7.1 + 40) - 0.5) * 0.5;
  const inside = edge + lump * FIRE.ragged;
  
  const char = Math.max(0, Math.min(1, inside / 0.3 + 0.2));
  
  const seam = 1 - Math.min(1, Math.abs(noise(u * 4.4 + 90, v * 4.4) - 0.5) * 9);
  const heat = seam * Math.max(0, Math.min(1, inside / 0.45)) * (0.45 + 0.55 * noise(u * 1.4, v * 1.4 + 60));
  return { char, heat };
}

let CHAR = null;
function charTex(size) {
  if (CHAR) return CHAR;
  const nu = Math.round((size.length + 2 * FIRE.pad) / FIRE.cell); const nv = Math.round((size.depth + FIRE.pad) / FIRE.cell);
  const px = new Uint8Array(nu * nv * 4);
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const c = charAt(((i + 0.5) / nu - 0.5) * (size.length + 2 * FIRE.pad), ((j + 0.5) / nv) * (size.depth + FIRE.pad), size);
      px.set([Math.round(c.char * 255), Math.round(c.heat * 255), 0, 255], (j * nu + i) * 4);
    }
  }
  CHAR = new THREE.DataTexture(px, nu, nv);
  CHAR.needsUpdate = true;                                          
  return CHAR;
}

let NOISE = null;

function noiseTex() {
  if (NOISE) return NOISE;
  const n = 64; const px = new Uint8Array(n * n * 4);
  const wrap = (x, y, k) => {
    const g = (i, j) => hash2(((i % k) + k) % k + k * 3.1, ((j % k) + k) % k + 5.5);
    const fx = (x / n) * k; const fy = (y / n) * k; const i = Math.floor(fx); const j = Math.floor(fy);
    const s = (q) => q * q * (3 - 2 * q); const a = s(fx - i); const b = s(fy - j);
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) px.fill(Math.round((wrap(x, y, 8) * 0.65 + wrap(x, y, 16) * 0.35) * 255), (y * n + x) * 4, (y * n + x) * 4 + 4);
  NOISE = new THREE.DataTexture(px, n, n);
  NOISE.wrapS = THREE.RepeatWrapping; NOISE.wrapT = THREE.RepeatWrapping;
  NOISE.minFilter = THREE.LinearFilter; NOISE.magFilter = THREE.LinearFilter;
  NOISE.needsUpdate = true;
  return NOISE;
}

const PREMULTIPLIED = { transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide };

const FLOOR_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FLOOR_FS = `uniform sampler2D uChar; uniform float uLevel; uniform float uTime; varying vec2 vUv;
void main() {
  vec4 c = texture2D(uChar, vUv);
  float breath = 0.8 + 0.2 * sin(uTime * 2.1 + vUv.x * 19.0 + vUv.y * 11.0);
  float a = c.r * 0.86;
  gl_FragColor = vec4(vec3(0.016, 0.011, 0.008) * a + vec3(1.0, 0.27, 0.05) * c.g * uLevel * breath, a);
  #include <colorspace_fragment>
}`;


const FLAME_VS = `attribute vec2 corner; attribute vec4 size; uniform float uTime; uniform float uLevel; uniform vec2 uLens;
varying vec2 vAt; varying vec3 vSize; varying float vSpark; varying float vNear;
void main() {
  vec4 foot = modelMatrix * vec4(position, 1.0);
  vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  // From a steep lens a card that stands straight is a sliver: it leans a third of the way to the picture's own up.
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.35));
  vSpark = size.w; vAt = corner; vSize = size.xyz;
  if (size.w > 0.5) {
    float k = fract(size.z + uTime * (0.32 + 0.2 * fract(size.z * 7.3)));
    foot.y += 0.1 + k * size.y * uLevel;
    foot.xz += vec2(sin(k * 7.0 + size.z * 40.0), cos(k * 6.0 + size.z * 23.0)) * 0.12 * k;
    foot.xyz += (right * corner.x * 0.5 + up * corner.y) * size.x * step(k, uLevel * 0.98);
    vAt = vec2(k, 0.0);
  } else {
    float tall = size.y * (0.35 + 0.65 * uLevel) * step(0.02, uLevel);
    foot.xyz += right * corner.x * size.x * 0.5 + up * corner.y * tall;
  }
  vNear = smoothstep(uLens.x, uLens.y, distance(foot.xyz, cameraPosition));
  gl_Position = projectionMatrix * viewMatrix * foot;
}`;

const FLAME_FS = `uniform sampler2D uNoise; uniform float uTime; uniform float uLevel;
varying vec2 vAt; varying vec3 vSize; varying float vSpark; varying float vNear;
void main() {
  vec3 c; float a; float cover = 0.8;
  if (vSpark > 0.5) { a = (1.0 - vAt.x) * vNear; c = mix(vec3(1.0, 0.62, 0.2), vec3(0.8, 0.12, 0.02), vAt.x); }
  else {
    vec2 m = floor(vec2(vAt.x * 0.5 * vSize.x, vAt.y * vSize.y) * 40.0 + 0.5) / 40.0;
    float y = m.y / vSize.y;
    float t = uTime * 0.62;
    float n = texture2D(uNoise, vec2(m.x * 0.42 + vSize.z, m.y * 0.26 - t * 0.62 + vSize.z * 1.7)).r;
    float n2 = texture2D(uNoise, vec2(m.x * 0.95 - vSize.z, m.y * 0.6 - t * 1.25)).r;
    // Each leans its own way and is torn by the draught: a straight cone beside a straight cone is a row of candles.
    float lean = (fract(vSize.z * 3.7) - 0.5) * 1.1;
    float x = m.x / (vSize.x * 0.5) + lean * y * y + (n - 0.5) * 2.6 * y;
    float body = mix(0.95, 0.12, pow(y, 0.8)) * smoothstep(-0.02, 0.2, y);
    float f = 1.0 - abs(x) / max(body, 0.02) - y * 0.3 + (n2 - 0.5) * 2.3 * (0.2 + y) - (1.0 - uLevel) * 0.5;
    if (f < 0.04) discard;
    float hot = f - y * 0.4;
    c = hot > 0.6 ? vec3(1.0, 0.8, 0.36) : hot > 0.32 ? vec3(1.0, 0.45, 0.09) : hot > 0.08 ? vec3(0.82, 0.17, 0.03) : vec3(0.36, 0.05, 0.01);
    a = (hot > 0.32 ? 0.88 : hot > 0.08 ? 0.62 : 0.4) * vNear;
    // The cool rim hides nearly nothing: the flame behind it shines through, so they are one fire and not many.
    cover = hot > 0.32 ? 0.85 : hot > 0.08 ? 0.4 : 0.15;
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(c * a, a * cover);
  #include <colorspace_fragment>
}`;


export function makeFire(h) {
  const size = { length: h.length, depth: h.half * 2 * HAZARD.fire.widthFrac };
  
  const place = (u, v, y) => {
    const s = h.side * (h.half - v);
    return [h.x + h.dir.x * u + h.lat.x * s, y, h.z + h.dir.z * u + h.lat.z * s];
  };
  const time = { value: hash2(h.progress, 2.2) * 40 }; const level = { value: 1 };

  const U = size.length / 2 + FIRE.pad; const V = size.depth + FIRE.pad;
  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute('position', new THREE.Float32BufferAttribute([place(-U, 0, 0.016), place(U, 0, 0.016), place(U, V, 0.016), place(-U, V, 0.016)].flat(), 3));
  floorGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  floorGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const floor = new THREE.Mesh(floorGeo, new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms: { uChar: { value: charTex(size) }, uLevel: level, uTime: time }, vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS,
  }));

  const pos = []; const corner = []; const sizes = []; const index = [];
  const card = (at, w, hgt, seed, spark) => {
    const n = pos.length / 3;
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(...at); corner.push(a, b); sizes.push(w, hgt, seed, spark); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (const t of tonguesOf(size)) card(place(t.u, t.v, 0), t.w, t.h, t.seed, 0);
  for (let i = 0; i < FIRE.sparks; i += 1) {
    card(place((hash2(i, 3.3) - 0.5) * size.length * 0.9, size.depth * (0.05 + 0.85 * hash2(i, 8.1)), 0), FIRE.spark * (0.7 + 0.6 * hash2(i, 1.9)), FIRE.sparkRise * (0.5 + 0.5 * hash2(i, 6.4)), hash2(i, 5.7), 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2));
  geo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 4));
  geo.setIndex(index);
  const flames = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms: { uNoise: { value: noiseTex() }, uTime: time, uLevel: level, uLens: { value: new THREE.Vector2(...FIRE.lens) } },
    vertexShader: FLAME_VS, fragmentShader: FLAME_FS,
  }));
  for (const [m, name, order] of [[floor, 'fire floor', 1], [flames, 'fire flames', 2]]) {
    m.name = name; m.renderOrder = order; m.frustumCulled = false; m.userData.noBake = true;
  }
  return {
    floor, flames,
    step(dt, k, calm = false) {
      time.value += dt * (calm ? 0.12 : 1);
      level.value = Math.max(0, Math.min(1, k));
      flames.visible = k > 0.02;
    },
  };
}
