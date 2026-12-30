







import * as THREE from 'three';
import { dyeSheet } from '../coopBody.js';
import { bindSheet, texturedMaterial } from './textures.js';


const cloth = ([dark, deep, base, lit, pale]) => ({
  '5a1f18': deep, '9c4436': base, b85a48: lit, c9a35a: lit, e2c98a: pale,
  '151a29': dark, '222c47': deep, '2f4068': deep, '3a4f7d': base, '5a6f9c': lit, '8a9cc0': pale,
});
export const CLOTHES = Object.freeze({
  handler: cloth(['3a1c0c', '6a3414', 'a8561c', 'c8702a', 'dc9450']),   
  nurse: cloth(['3c4a4a', '6a7c7c', 'a4b4b0', 'c4d0ca', 'dde4dc']),
});

const LEG = /^(thigh|shin|foot|footCuff|knee|hip)\d/;
const HEAD = /^hair$/;
const mats = new Map(); const frames = new Map();

function material(man, dress) {
  if (!mats.has(dress)) mats.set(dress, texturedMaterial(bindSheet(dyeSheet(man.sheet, CLOTHES[dress]), { repeat: false })));
  return mats.get(dress);
}
let faceMat = null;


export const POSES = Object.freeze({
  lie: { clip: 'rise', at: 0 },
  sit: { clip: 'farm', at: 0, sit: true, bow: 0.75, lean: 0.12 },
  kneel: { clip: 'rise', at: 1.0, bow: 0.7, lean: -0.2 },
  stand: { clip: 'farm', at: 0 },
  hang: { clip: 'rise', at: 3.5 },
});

function frame(man, name) {
  if (!frames.has(name)) {
    const { clip, at } = POSES[name]; const g = man.frame(at, clip); const { parts, hold } = g.userData;
    frames.set(name, { pos: Array.from(g.attributes.position.array), nor: Array.from(g.attributes.normal.array), uv: Array.from(g.attributes.uv.array),
      index: g.index ? Array.from(g.index.array) : null, parts, head: hold.head });
    g.dispose();
  }
  return frames.get(name);
}

const V = new THREE.Vector3(); const Q = new THREE.Quaternion(); const AXIS_Y = new THREE.Vector3(0, 1, 0); const AXIS_Z = new THREE.Vector3(0, 0, 1);

const speck = (x, y, z) => { const v = Math.sin(Math.floor(x * 9) * 12.9 + Math.floor(y * 9) * 78.2 + Math.floor(z * 9) * 37.7) * 43758.5; return v - Math.floor(v); };
const BLOOD = [0.42, 0.05, 0.04];






export function deadBody(man, { pose = 'lie', dress = 'handler', without = [], wounds = 0, skin = [1, 1, 1], hair = [1, 1, 1], wide = 1, deep = 1, head = true, basic = null } = {}) {
  const P = POSES[pose]; const f = frame(man, pose); const gone = (n) => without.some((w) => n.startsWith(w)) || (!head && (HEAD.test(n) || n === 'neck'));
  const place = f.pos.slice(); const nor = f.nor.slice();
  const middle = (re) => { let n = 0; const m = [0, 0, 0]; for (const p of f.parts) if (re.test(p.name)) for (let i = p.start; i < p.start + p.count; i += 1) { n += 1; for (let k = 0; k < 3; k += 1) m[k] += f.pos[i * 3 + k]; } return m.map((v) => v / Math.max(1, n)); };
  const turned = (i, q, at) => {
    V.set(place[i * 3] - at[0], place[i * 3 + 1] - at[1], place[i * 3 + 2] - at[2]).applyQuaternion(q); place[i * 3] = V.x + at[0]; place[i * 3 + 1] = V.y + at[1]; place[i * 3 + 2] = V.z + at[2];
    V.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).applyQuaternion(q); nor[i * 3] = V.x; nor[i * 3 + 1] = V.y; nor[i * 3 + 2] = V.z;
  };
  const each = (re, fn) => { for (const p of f.parts) if (re.test(p.name)) for (let i = p.start; i < p.start + p.count; i += 1) fn(i, p); };
  const hip = middle(/^hip\dBall/); const neck = middle(/^neck/);
  if (P.sit) each(LEG, (i, p) => { turned(i, Q.setFromAxisAngle(AXIS_Y, -Math.PI / 2), hip); turned(i, Q.setFromAxisAngle(AXIS_Z, p.name.includes('0') ? 0.2 : -0.12), hip); });
  if (P.lean) each(/^(?!thigh|shin|foot|knee|hip|pelvis)/, (i) => turned(i, Q.setFromAxisAngle(AXIS_Y, -P.lean), hip));
  const lean = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, -(P.lean || 0)); const nape = new THREE.Vector3(neck[0] - hip[0], 0, neck[2] - hip[2]).applyQuaternion(lean).add(V.set(hip[0], neck[1], hip[2])).toArray();
  const bow = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, P.bow || 0);
  each(HEAD, (i) => turned(i, bow, nape));
  
  const colour = new Float32Array(place.length).fill(1); const keep = [];
  const stumps = f.parts.filter((p) => without.some((w) => p.name.startsWith(w)) && /^upperArm|^thigh/.test(p.name)).map((p) => { const m = [0, 0, 0]; for (let i = p.start; i < p.start + p.count; i += 1) for (let k = 0; k < 3; k += 1) m[k] += place[i * 3 + k] / p.count; return m; });
  const owner = new Array(place.length / 3);
  for (const p of f.parts) for (let i = p.start; i < p.start + p.count; i += 1) {
    owner[i] = !gone(p.name); const x = place[i * 3]; const y = place[i * 3 + 1]; const z = place[i * 3 + 2];
    let c = /^(hand|neck)/.test(p.name) ? skin : HEAD.test(p.name) ? hair : null;
    if (wounds && /^(torso|upperArm|shoulder|foreArm|trapezius|neck|thigh)/.test(p.name) && speck(x, y, z) < wounds) c = BLOOD;
    if (stumps.some((m) => Math.hypot(m[0] - x, m[1] - y, m[2] - z) < 0.26)) c = BLOOD;
    if (c) colour.set(c, i * 3);
  }
  const index = f.index || Array.from({ length: place.length / 3 }, (_, i) => i);
  for (let i = 0; i < index.length; i += 3) if (owner[index[i]]) keep.push(index[i], index[i + 1], index[i + 2]);
  const low = P.sit ? 0.16 - hip[2] : 0; const cx = P.sit ? hip[0] : 0;   
  const world = (src, vec) => { const out = new Float32Array(src.length); for (let i = 0; i < src.length; i += 3) { out[i] = src[i + 1] * (vec ? wide : 1 / wide); out[i + 1] = src[i + 2] + (vec ? low : 0); out[i + 2] = (src[i] - (vec ? cx : 0)) * (vec ? deep : 1 / deep); } return out; };
  const mesh = (pos, normal, uv, col, idx, mat, map) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(world(pos, true), 3)); g.setAttribute('normal', new THREE.BufferAttribute(world(normal, false), 3)); g.normalizeNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(uv), 2)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    if (idx) g.setIndex(idx);
    if (basic === null) return new THREE.Mesh(g, mat);
    g.setAttribute('color', g.attributes.aColor); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: basic, vertexColors: true, fog: false })); m.userData.noBake = true; return m;
  };
  const out = new THREE.Group(); const cloths = material(man, dress);
  out.add(mesh(place, nor, f.uv, colour, keep, cloths, cloths.uniforms.uMap.value));
  if (head) {
    faceMat ||= texturedMaterial(man.faceMap, { side: THREE.DoubleSide });
    const G = man.headGeo; const at = f.head.at.clone(); const turn = f.head.turn.clone();
    if (P.lean) { at.sub(V.set(...hip)).applyQuaternion(lean).add(V.set(...hip)); turn.premultiply(lean); }
    at.sub(V.set(...nape)).applyQuaternion(bow).add(V.set(...nape)); turn.premultiply(bow);
    const p = []; const n = [];
    for (let i = 0; i < G.attributes.position.count; i += 1) { p.push(...V.fromBufferAttribute(G.attributes.position, i).applyQuaternion(turn).add(at).toArray()); n.push(...V.fromBufferAttribute(G.attributes.normal, i).applyQuaternion(turn).toArray()); }
    const tint = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) tint.set(skin, i);
    out.add(mesh(p, n, G.attributes.uv.array, tint, G.index ? Array.from(G.index.array) : null, faceMat, man.faceMap));
  }
  return out;
}
