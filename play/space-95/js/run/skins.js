



import * as THREE from 'three';
import { airMaterial } from './haze.js';
import { LEVELS, merge } from './parts.js';
import { shape } from './shapes.js';






export const PARTS = {
  clip: { order: 1, px: 800 },
  stapler: { order: 1, px: 780, tint: ['#e8564e', '#2fae92', '#4a78c0'], from: 'stapler_red' },
  lamp: { order: 1, px: 800 },
  clock: { order: 1, px: 600 },
  note: { order: 1, px: 90, tint: ['#ffffff'] },
  shred: { order: 1, px: 60, tint: ['#ffffff', '#eaf4e4'], card: true },
  fern: { order: 1, px: 420, tint: ['#ffffff', '#d8e8c0'], card: true },
  curl: { order: 1, px: 260, tint: ['#ffffff'], card: true },
  pencil: { order: 2, px: 850 },
  sign: { order: 2, px: 110 },
  stamp: { order: 2, px: 620, tint: ['#ffffff'] },
  mug: { order: 2, px: 560, tint: ['#ffffff'], turn: -0.5 },
  binder: { order: 2, px: 520, tint: ['#ffffff'] },
  apple: { order: 2, px: 640, tint: ['#ffffff'] },
  core: { order: 2, px: 420 },
  pushpin: { order: 2, px: 700, tint: ['#ffffff'] },
  puff: { order: 2, px: 650, card: true },
  staple: { order: 2, px: 90 },
  tapecase: { order: 2, px: 170 },
  bell: { order: 2, px: 125 },
  minute: { order: 2, px: 48 },
  tack: { order: 2, px: 85 },
  tray: { order: 2, px: 280 },
  sheet: { order: 2, px: 110 },
};

const WEARS = {
  stapler_red: { part: 'stapler' },
  stapler_green: { part: 'stapler' },
  stapler_blue: { part: 'stapler' },
  done: { part: 'sheet', keep: ['#22b48c'] },
};


export const PAINTED = new Set(['apple', 'binder', 'clip', 'clock', 'core', 'curl', 'fern', 'lamp', 'pencil', 'pushpin', 'stamp']);

const PITCH = 0.13; 
const EDGE = 0.03; 


export function seen([x, y, z], turn = 0) {
  const right = x * Math.cos(turn) + z * Math.sin(turn);
  const near = z * Math.cos(turn) - x * Math.sin(turn);
  return [right, y * Math.cos(PITCH) - near * Math.sin(PITCH), y * Math.sin(PITCH) + near * Math.cos(PITCH)];
}


export const boxOf = (part) => frontOf(shape(PARTS[part].from ?? part), PARTS[part].turn);

export function frontOf(geo, turn) {
  const p = geo.attributes.position;
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < p.count; i++)
    seen([p.getX(i), p.getY(i), p.getZ(i)], turn).forEach((v, k) => {
      lo[k] = Math.min(lo[k], v);
      hi[k] = Math.max(hi[k], v);
    });
  const air = EDGE * Math.max(hi[0] - lo[0], hi[1] - lo[1]);
  return { x: lo[0] - air, y: lo[1] - air, w: hi[0] - lo[0] + 2 * air, h: hi[1] - lo[1] + 2 * air, near: hi[2], far: lo[2] };
}

const same = (
   c,
   i,
   list,
) =>
  list.some((hex) => {
    const k = INKS.get(hex) ?? new THREE.Color(hex);
    INKS.set(hex, k);
    return Math.abs(c.getX(i) - k.r) + Math.abs(c.getY(i) - k.g) + Math.abs(c.getZ(i) - k.b) < 0.004;
  });

const INKS = new Map();






export function skinned(name, level = 0) {
  const { part, keep = [] } =  (WEARS)[name] ?? { part: name };
  const { tint = [], turn = 0, card } = PARTS[part];
  const box = boxOf(part);
  const out = card ? cardOf(box, tint.length > 0) : shape(name, level).clone();
  const { position, normal, color } = out.attributes;
  const uv = new Float32Array(position.count * 2);
  const skin = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [x, y] = seen([position.getX(i), position.getY(i), position.getZ(i)], turn);
    uv.set([(x - box.x) / box.w, (y - box.y) / box.h], i * 2);
    const face = Math.abs(seen([normal.getX(i), normal.getY(i), normal.getZ(i)], turn)[2]);
    skin.set([card ? Number(tint.length > 0) : Number(same(color, i, tint)), card ? 1 : face, Number(!same(color, i, keep))], i * 3);
  }
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('aSkin', new THREE.BufferAttribute(skin, 3));
  return out;
}


function cardOf(box, tinted) {
  const g = new THREE.PlaneGeometry(box.w, box.h, 2, 4).toNonIndexed().translate(box.x + box.w / 2, box.y + box.h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [(p.getX(i) - box.x) / box.w - 0.5, (p.getY(i) - box.y) / box.h];
    const z = -0.12 * box.h * y * y - 0.25 * box.w * x * x;
    p.setXYZ(i, p.getX(i), (p.getY(i) + z * Math.sin(PITCH)) / Math.cos(PITCH), z);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(p.count).fill(tinted ? 0 : 0.2), 1));
  return g;
}


const worn = new Map();

const plain = new Map();

const pictures = new Map();

const loads = [];


function pictureOf(part) {
  let it = pictures.get(part);
  if (it) return it;
  const on = { value: 0 };
  let done = () => {};
  loads.push(
    new Promise((r) => {
      done = r;
    }),
  );
  const texture = new THREE.TextureLoader().load(
    `assets/art/run/${part}.webp`,
    () => {
      on.value = 1;
      done();
    },
    undefined,
    () => done(),
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  it = { texture, on };
  pictures.set(part, it);
  return it;
}

export const skinsLoaded = () => Promise.all([...loads, board?.loaded()]);





function together(make, one = false) {
  const all = Array.from({ length: one ? 1 : LEVELS }, (_, i) => make(i));
  const geometry = merge(all);
  let from = 0;
  const ranges = all.map((g) => {
    const n = g.attributes.position.count;
    from += n;
    return [from - n, n];
  });
  geometry.userData.ranges = Array.from({ length: LEVELS }, (_, i) => ranges[Math.min(i, ranges.length - 1)]);
  geometry.setDrawRange(ranges[0][0], ranges[0][1]);
  return geometry;
}

const bare = new Map();

let board;
export const hang = ( b) => {
  board = b;
};






export function crowd(name, n, { level = 0, shade = level ? 2 : 1, ...o } = {}) {
  const { geometry, material } = dressed(name, o);
  const mesh = new THREE.InstancedMesh(geometry, material, n);
  mesh.name = name;
  const [seen, thrown] = [geometry.userData.ranges[level], geometry.userData.ranges[shade]];
  mesh.onBeforeRender = () => geometry.setDrawRange(seen[0], seen[1]);
  mesh.onBeforeShadow = () => geometry.setDrawRange(thrown[0], thrown[1]);
  return mesh;
}





export function dressed(name, o = {}) {
  const key = `${o.sway ?? false}|${o.note ?? false}`;
  const part =  (WEARS)[name]?.part ?? name;
  if (!PAINTED.has(part)) {
    const geometry = bare.get(name) ?? together((level) => shape(name, level));
    bare.set(name, geometry);
    if (board && geometry.attributes.aSkin) return { geometry, material: board.material(o) };
    let material = plain.get(key);
    if (!material) {
      material = airMaterial({ ...o, side: THREE.DoubleSide });
      plain.set(key, material);
    }
    return { geometry, material };
  }
  let it = worn.get(`${name}|${key}`);
  if (!it) {
    const skin = { ...pictureOf(part), card: PARTS[part].card ?? false };
    it = { geometry: together((level) => skinned(name, level), skin.card), material: airMaterial({ ...o, side: THREE.DoubleSide, skin }) };
    worn.set(`${name}|${key}`, it);
  }
  return it;
}
