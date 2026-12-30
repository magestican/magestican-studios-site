


import * as THREE from 'three';
import { setLegs } from './legs.js';
import { setWings } from './year.js';

const PARTS = { 
  'worker-near': ['body', 'head', 'thigh', 'shin', 'feeler'], 'worker-far': ['body', 'head', 'thigh', 'shin', 'feeler'],
  'soldier-near': ['head'], 'soldier-far': ['head'], 'queen-near': ['body'], 'queen-far': ['body'],
  'leaf-near': ['leaf'], 'leaf-far': ['leaf'], tank: ['wood', 'brass', 'clip', 'screw', 'base'], table: ['top'],
  'plant-bush': ['stem', 'blade'], 'plant-low': ['stem', 'blade'], 'crumb-near': ['crumb'], 'crumb-far': ['crumb'], 'stone-near': ['stone'], twig: ['twig'],
};
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ARRAY = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };


export function readGlb(bytes) {
  const view = new DataView(bytes), long = view.getUint32(12, true);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('not a .glb');
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, long))), from = 28 + long;
  const list = (i) => {
    const a = j.accessors[i], b = j.bufferViews[a.bufferView], at = from + (b.byteOffset ?? 0) + (a.byteOffset ?? 0), T = ARRAY[a.componentType];
    return new T(bytes.slice(at, at + a.count * SIZE[a.type] * T.BYTES_PER_ELEMENT));
  };
  const c = new THREE.Color(), out = {};
  for (const m of j.meshes) {
    const { attributes: a, indices, material } = m.primitives[0], g = new THREE.BufferGeometry(), four = list(a.COLOR_0), three = new Float32Array((four.length / 4) * 3);
    for (let i = 0; i < three.length / 3; i++) c.setRGB(four[i * 4], four[i * 4 + 1], four[i * 4 + 2], THREE.SRGBColorSpace).toArray(three, i * 3); 
    g.setAttribute('position', new THREE.BufferAttribute(list(a.POSITION), 3)); g.setAttribute('normal', new THREE.BufferAttribute(list(a.NORMAL), 3)); g.setAttribute('color', new THREE.BufferAttribute(three, 3));
    if (a.TEXCOORD_0 !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(list(a.TEXCOORD_0), 2));
    g.setIndex(new THREE.BufferAttribute(list(indices), 1));
    out[j.materials[material].name] = g;
  }
  return out;
}

const store = {};

export function model(file, part) {
  if (!store[file]) throw new Error(`${file} is not read yet: await loadModels() first`);
  return store[file][part].clone();
}

async function fetched(file) {
  const url = new URL(`../../assets/${file}`, import.meta.url);
  for (let n = 0; ; n++) {
    try { const r = await fetch(url); if (r.ok) return await r.arrayBuffer(); throw new Error(`${r.status} ${url}`); } catch (e) { if (n === 2) throw e; }
    await new Promise((ok) => setTimeout(ok, 400 * (n + 1)));
  }
}

export async function loadModels(read = fetched) {
  const motion = async (file, set) => set(JSON.parse(new TextDecoder().decode(await read(`motion/${file}.json`))));
  await Promise.all([motion('ant-legs', setLegs), motion('queen-wings', setWings), ...Object.entries(PARTS).map(async ([name, parts]) => {
    const got = readGlb(await read(`models/${name}.glb`));
    for (const p of parts) if (!got[p]) throw new Error(`${name}.glb has no ${p}`);
    store[name] = got;
  })]);
}



export const NECK = new THREE.Vector3(0.33, 0.42, 0), ROOT = new THREE.Vector3(0.09, 0.33, 0.1), FEELER = new THREE.Vector3(0.14, 0.03, 0.07);
export const KNEE = new THREE.Vector3(0, 0.33, 0.3); 
export const JAWS = new THREE.Vector3(0.5, -0.19, 0); 
const off = (g, ...ps) => { for (const p of ps) g.translate(-p.x, -p.y, -p.z); return g; };
export const antPart = {
  body: (d) => model(`worker-${d}`, 'body'), queen: (d) => model(`queen-${d}`, 'body'),
  head: (d) => off(model(`worker-${d}`, 'head'), NECK), soldier: (d) => off(model(`soldier-${d}`, 'head'), NECK),
  thigh: (d) => off(model(`worker-${d}`, 'thigh'), ROOT), shin: (d) => off(model(`worker-${d}`, 'shin'), ROOT, KNEE),
  feeler: (d) => off(model(`worker-${d}`, 'feeler'), NECK, FEELER),
};


export const leafPiece = (d) => plain(model(`leaf-${d}`, 'leaf'));

function plain(g) {
  const c = g.attributes.color.array;
  for (const k of [0, 1, 2]) {
    const all = Array.from({ length: c.length / 3 }, (_, i) => c[i * 3 + k]).sort((a, b) => a - b), blade = all[all.length >> 1];
    for (let i = k; i < c.length; i += 3) c[i] = Math.min(2.2, c[i] / blade);
  }
  return g;
}



const EDGE = 0.1; 


export function fit(kind, w, h, d) {
  const g = model('tank', kind), p = g.attributes.position, n = g.attributes.normal;
  g.computeBoundingBox(); const mid = g.boundingBox.getCenter(new THREE.Vector3());
  const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2, size = [[w, h, d], [h, d, w], [d, w, h]][long]; 
  const edge = size.map((s) => Math.min(0.1, s * 0.35));
  const put = (v, s, e) => { const u = Math.abs(v); return Math.sign(v) * (u > 0.5 - EDGE ? s / 2 - (0.5 - u) * (e / EDGE) : (u / (0.5 - EDGE)) * (s / 2 - e)); };
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i) - mid.x, p.getY(i) - mid.y, p.getZ(i) - mid.z].map((v, k) => put(v, size[k], edge[k])), m = [n.getX(i), n.getY(i), n.getZ(i)];
    for (const [a, v] of [[p, q], [n, m]]) a.setXYZ(i, ...[v, [v[2], v[0], v[1]], [v[1], v[2], v[0]]][long]);
  }
  return g;
}

export function screw(x, y, z, wide, way) {
  const g = model('tank', 'screw'); g.computeBoundingBox(); const mid = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-mid.x, -mid.y, -mid.z).scale(wide, wide, wide * 0.4);
  return (way < 0 ? g.rotateY(Math.PI) : g).translate(x, y, z);
}
export const tableTop = () => model('table', 'top');



export const crumb = (d) => plain(model(`crumb-${d}`, 'crumb'));
export const stone = () => plain(model('stone-near', 'stone'));

export function plantOf(file, high) {
  const stem = model(file, 'stem'), blade = plain(model(file, 'blade')), c = blade.attributes.color.array; blade.computeBoundingBox();
  for (let i = 0; i < c.length; i++) c[i] = Math.min(1, c[i] * 0.62); 
  const k = high / blade.boundingBox.max.y;
  return { stem: stem.scale(k, k, k), blade: blade.scale(k, k, k) };
}
