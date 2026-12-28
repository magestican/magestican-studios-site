



import * as THREE from 'three';
import { gardenAt, gardenPlan, moundOf } from './layout.js';
import { send } from './cost.js';
import { col as ink, hash, noise } from './standins.js';

const NX = 60, NZ = 84; 
export const BITS = 420; 
export const PIT = 0.55; 



export function pitAt(x, z) {
  const px = x * 0.95 + noise(x * 2, z * 2) * 0.5, pz = z * 0.95 + noise(z * 2 + 9, x * 2) * 0.5, i = Math.floor(px), j = Math.floor(pz);
  let a = 9, b = 9;
  for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) {
    const d = Math.hypot(u + 0.15 + hash(u, v) * 0.7 - px, v + 0.15 + hash(v + 31, u) * 0.7 - pz);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  const t = Math.max(0, Math.min(1, (b - a - 0.1) / 0.45));
  return t * t * (3 - 2 * t) * (0.6 + 0.4 * hash(i * 3, j * 7) ** 0.5);
}



const narrow = (q) => Math.max(0, 1 - Math.abs(q) ** 3) ** (1 / 3);
const pitOn = (m, a, q) => pitAt(m.x + a * m.hw * narrow(q), q * m.hz + Math.sign(q) * m.h * 0.8 * Math.max(0, 1 - Math.sqrt(1 - q ** 6)));




export const STEEP = 0.125;
export function slopes(data, S) {
  if (data.length !== S * S * 4) return;
  const h = Float32Array.from({ length: S * S }, (_, i) => data[i * 4] / 255), at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)], byte = (d) => Math.round(127.5 + (127.5 * Math.max(-STEEP, Math.min(STEEP, d))) / STEEP);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { 
    const i = (y * S + x) * 4;
    data[i + 1] = byte((at(x + 1, y) - at(x - 1, y)) / 2); data[i + 2] = byte((at(x, y - 1) - at(x, y + 1)) / 2);
  }
}
const fluffMap = () => {
  const S = 512, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S;
  g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, S, S);
  const all = (draw) => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); draw(); g.restore(); } }; 
  for (let i = 0; i < 170; i++) { const x = hash(i, 1) * S, y = hash(i, 2) * S, r = 5 + hash(i, 3) ** 2 * 20; g.fillStyle = hash(i, 4) > 0.45 ? 'rgba(40,40,40,.34)' : 'rgba(215,215,215,.3)'; all(() => { g.beginPath(); g.ellipse(x, y, r, r * (0.5 + hash(i, 5) * 0.5), hash(i, 6) * 3, 0, 7); g.fill(); }); }
  g.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const x = hash(i, 11) * S, y = hash(i, 12) * S, a = hash(i, 13) * 6.3, l = 18 + hash(i, 14) * 46, b = (hash(i, 15) - 0.5) * 34;
    for (const [w, k] of [[6, 0.1], [3.4, 0.16], [1.5, 0.24]]) all(() => { g.strokeStyle = `rgba(255,255,255,${k * (0.5 + hash(i, 16))})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (Math.cos(a) * l) / 2 - Math.sin(a) * b, y + (Math.sin(a) * l) / 2 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); });
  }
  const all4 = g.getImageData(0, 0, S, S); slopes(all4.data, S); g.putImageData(all4, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
};
let FLUFF = null;
function fluffy(mat) {
  FLUFF ??= { value: fluffMap() };
  mat.customProgramCacheKey = () => 'fluffy';
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFluff = FLUFF;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkinP, vSkinN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 skinP = vec4(transformed, 1.0); vec3 skinN = objectNormal;\n#ifdef USE_INSTANCING\nskinP = instanceMatrix * skinP; skinN = mat3(instanceMatrix) * skinN;\n#endif\nvSkinP = (modelMatrix * skinP).xyz; vSkinN = mat3(modelMatrix) * skinN;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkinP, vSkinN; uniform sampler2D uFluff;')
      .replace('#include <map_fragment>', `vec3 sides = pow(abs(normalize(vSkinN)) + 0.001, vec3(4.0)); sides /= sides.x + sides.y + sides.z;
        vec3 at = vSkinP * 0.42;
        vec3 skinX = texture2D(uFluff, at.zy).rgb, skinY = texture2D(uFluff, at.xz).rgb, skinZ = texture2D(uFluff, at.xy).rgb; // height, and how steep it is along the two sides of each picture
        float fluff = skinX.r * sides.x + skinY.r * sides.y + skinZ.r * sides.z;
        diffuseColor.rgb *= 0.42 + 0.86 * fluff;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 tx = skinX.gb * 2.0 - 1.0, ty = skinY.gb * 2.0 - 1.0, tz = skinZ.gb * 2.0 - 1.0;
        vec3 rise = vec3(0.0, tx.y, tx.x) * sides.x + vec3(ty.x, 0.0, ty.y) * sides.y + vec3(tz.x, tz.y, 0.0) * sides.z; // in the tank
        rise = (viewMatrix * vec4(rise, 0.0)).xyz * ${(0.07 * 0.42 * 512 * STEEP).toFixed(3)}; // threads 0.07 cm high
        normal = normalize(normal - faceDirection * (rise - dot(rise, normal) * normal));`);
  };
  return mat;
}
let MATS = null;
const mats = () => (MATS ??= { mound: fluffy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })), bit: fluffy(new THREE.MeshStandardMaterial({ roughness: 0.95 })) });


const crumb = (g) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.62 + 0.6 * hash(Math.round(x * 50) + Math.round(z * 50) * 3, Math.round(y * 50)); p.setXYZ(i, x * k, y * k, z * k); }
  const n = p.clone(); for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); }
  g.setAttribute('normal', n);
  return g;
};
const CRUMB = { near: crumb(new THREE.IcosahedronGeometry(1, 1)), far: crumb(new THREE.OctahedronGeometry(1.15)) }; 


const faces = (step) => {
  const out = [], at = (i, j) => j * (NX + 1) + i;
  for (let j = 0; j < NZ; j += step) for (let i = 0; i < NX; i += step) out.push(at(i, j), at(i, j + step), at(i + step, j), at(i, j + step), at(i + step, j + step), at(i + step, j));
  return new THREE.Uint16BufferAttribute(out, 1);
};
const FACES = { near: faces(1), far: faces(2) };

export class Garden {
  constructor(scene, room, far) {
    this.r = room; this.key = '';
    const m = this.m = moundOf(room), geo = new THREE.PlaneGeometry(1, 1, NX, NZ).rotateX(-Math.PI / 2), n = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.at = new Float32Array(n * 3); 
    for (let i = 0; i < n; i++) {
      const u = geo.attributes.position.getX(i) * 2, v = geo.attributes.position.getZ(i) * 2, q = Math.sign(v) * (1 - (1 - Math.abs(v)) ** 2); 
      this.at.set([u, q, pitOn(m, u, q)], i * 3);
    }
    this.mesh = new THREE.Mesh(geo, mats().mound); this.mesh.position.set(m.x, room.y, 0); this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.bits = new THREE.InstancedMesh(far ? CRUMB.far : CRUMB.near, mats().bit, BITS); this.bits.receiveShadow = true; 
    scene.add(this.mesh, this.bits); this.detail(far);
  }
  detail(far) { this.far = far; this.mesh.geometry.setIndex(far ? FACES.far : FACES.near); this.bits.geometry = far ? CRUMB.far : CRUMB.near; }
  
  grow(fill, pale) {
    const key = `${fill.toFixed(2)}|${pale.toFixed(1)}`;
    if (key === this.key) return;
    this.key = key;
    const { r, m, at } = this, geo = this.mesh.geometry, p = geo.attributes.position, c = geo.attributes.color, out = new THREE.Color(), plan = gardenPlan(r, fill);
    const cream = ink('#e8cd98').lerp(ink('#bdb29c'), pale), pit = ink('#6e4a24').lerp(ink('#655a4a'), pale), leaf = ink('#6f9c37').lerp(ink('#8f8a5c'), pale);
    for (let i = 0; i < p.count; i++) {
      const q = at[i * 3 + 1], x = at[i * 3] * plan.half(q), z = q * plan.hz, deep = at[i * 3 + 2], h = gardenAt(r, x + m.x, z, fill), low = Math.min(1, h / 0.8), side = Math.abs(q) ** 5; 
      p.setXYZ(i, x, h > 0.03 ? h - deep * PIT * low * (1 - side) : -0.3, z - Math.sign(z) * deep * PIT * side * low);
      out.copy(cream).lerp(pit, Math.min(1, deep * 1.05) * 0.9 * low).multiplyScalar(0.88 + noise(x * 1.7 + m.x, z * 1.7) * 0.16);
      c.setXYZ(i, out.r, out.g, out.b);
    }
    p.needsUpdate = c.needsUpdate = true; geo.setIndex(FACES.near); geo.computeVertexNormals(); this.detail(this.far); geo.computeBoundingSphere();
    this.strew(fill, cream, leaf);
  }
  
  strew(fill, cream, leaf) {
    const { r, m, bits } = this, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), out = new THREE.Color(), plan = gardenPlan(r, fill), much = (plan.half(0) * plan.hz) / (m.hw * m.hz);
    let n = 0;
    for (let i = 0; i < BITS; i++) {
      const a = ((i * 0.7548777) % 1) * 2 - 1, b = ((i * 0.5698403) % 1) * 2 - 1, k = Math.sign(b) * (1 - (1 - Math.abs(b)) ** 2) * 0.99, x = m.x + a * plan.half(k), z = k * plan.hz; 
      const h = gardenAt(r, x, z, fill), fleck = i % 6 === 0;
      if (h < 0.15 || hash(i, 9) > much * narrow(k)) continue; 
      const deep = pitOn(m, a, k), size = fleck ? 0.1 + hash(i, 5) * 0.09 : 0.09 + hash(i, r.x) ** 2 * 0.17, side = Math.abs(k) ** 5, down = deep * PIT + size * (fleck ? 0.05 : 0.45);
      q.setFromEuler(e.set(fleck ? (side > 0.5 ? 1.4 * Math.sign(b) : 0) + (hash(i, 7) - 0.5) : i, i * 2, fleck ? (hash(i, 8) - 0.5) : i * 3));
      bits.setMatrixAt(n, M.compose(v.set(x, r.y + h - down * (1 - side), z - Math.sign(b) * down * side), q, s.set(size, fleck ? 0.018 : size * 0.85, fleck ? size * 0.7 : size)));
      bits.setColorAt(n++, fleck ? out.copy(leaf).multiplyScalar(0.8 + hash(i, 4) * 0.5) : out.copy(cream).multiplyScalar(0.84 + hash(i, 4) * 0.2 - deep * 0.3));
    }
    bits.count = n; send(bits); bits.computeBoundingSphere();
  }
}
