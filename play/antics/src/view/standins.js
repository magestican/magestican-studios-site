


import * as THREE from 'three';
import { bowAt, bowSlope, heightAt, leafWidth, STALK, unitOf } from './leafBites.js';
import { goesAlone, manyShadows, send, thinsAlone } from './cost.js';
import { shinesInPool } from './torch.js';
import { legs, OUT, poseLeg } from './legs.js';
import { antPart, crumb, FEELER, KNEE, leafPiece, NECK } from './models.js';
import { picture, texture } from './pictures.js';



export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
export const col = (hex) => new THREE.Color(hex);
export const paint = (geo, hex) => {
  const c = col(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
};

export function merge(list, more = []) { 
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ...more]) {
    const a = new Float32Array(parts.reduce((n, g) => n + g.attributes.position.count, 0) * size);
    let at = 0;
    for (const g of parts) { a.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  return out;
}
export const rod = (a, b, r0, r1, hex) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), 6, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return paint(g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), hex);
};



const KEEP = 0.025; 
const PALE = [0.6, 3.8, 3.2];


export const tintOf = (out, shade, pale) => out.setRGB(shade * (1 + PALE[0] * pale), shade * (1 + PALE[1] * pale), shade * (1 + PALE[2] * pale));
const QUEENS = 6; 
export class AntPool {
  constructor(scene, max) {
    this.max = max;
    const paint = () => shinesInPool(thinsAlone(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 }))), skin = paint();
    const bare = this.bare = paint(); 
    const make = (geo, n, coloured = true) => {
      const m = new THREE.InstancedMesh(geo('near'), coloured ? skin : bare, n);
      m.near = m.geometry; m.far = geo('far'); goesAlone(m, [m.near, m.far]);
      manyShadows(m, coloured); m.frustumCulled = false; m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m);
      return m;
    };
    this.body = make(antPart.body, max); this.head = make(antPart.head, max); this.soldier = make(antPart.soldier, max); this.thighs = make(antPart.thigh, max * 6); this.shins = make(antPart.shin, max * 6); this.feelers = make(antPart.feeler, max * 2);
    this.queen = make(antPart.queen, QUEENS, false);
    this.parts = [this.body, this.head, this.soldier, this.thighs, this.shins, this.feelers, this.queen];
    this.m = new THREE.Matrix4(); this.a = new THREE.Matrix4(); this.b = new THREE.Matrix4(); this.e = new THREE.Euler();
    this.skull = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.foot = new THREE.Vector3(); this.face = new THREE.Vector3(); this.hip = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.turn = new THREE.Quaternion(); this.tint = new THREE.Color(); this.pales = [];
  }
  
  glow(red) { for (const m of [this.body.material, this.bare]) { m.emissive.set('#ffb45a'); m.emissiveIntensity = 1.5 * red;  } }
  
  detail(far) { for (const m of this.parts) m.geometry = far ? m.far : m.near; }
  begin() {
    for (const i of this.pales) this.paintLegs(i, 1, 1, 1);
    this.pales.length = 0; this.n = 0; this.queens = 0; this.heads = 0; this.soldiers = 0;
  }
  


  add(root, phase, o = {}) {
    const i = this.n;
    if (i >= this.max) return false;
    this.n++;
    const shade = tintOf(this.tint, o.shade ?? 1, o.pale ?? 0), gone = o.gone ?? 0;
    if (o.pale > 0) { this.paintLegs(i, shade.r, shade.g, shade.b); this.pales.push(i); }
    this.body.gone.array[i] = gone; for (const m of [this.thighs, this.shins]) m.gone.array.fill(gone, i * 6, i * 6 + 6); this.feelers.gone.array.fill(gone, i * 2, i * 2 + 2);
    if (o.queen) { this.queen.setMatrixAt(this.queens++, root); this.body.setMatrixAt(i, this.m.makeScale(0, 0, 0)); } else this.body.setMatrixAt(i, root);
    this.body.setColorAt(i, shade);
    this.q.setFromEuler(this.e.set(0, o.turn ?? 0, o.nod ?? 0));
    const h = o.head ?? 1;
    const heads = o.soldier ? this.soldier : this.head, at = o.soldier ? this.soldiers++ : this.heads++;
    heads.setMatrixAt(at, this.skull.multiplyMatrices(root, this.a.compose(NECK, this.q, this.v.set(h, h, h)))); heads.setColorAt(at, shade); heads.gone.array[at] = gone;
    for (const s of [0, 1]) {
      const side = s ? -1 : 1;
      this.a.makeRotationFromEuler(this.e.set(0, -side * (0.42 - 0.3 * (o.narrow ?? 0)), -(o.feel?.[s] ?? 0), 'YXZ')).setPosition(FEELER.x, FEELER.y, FEELER.z * side);
      this.feelers.setMatrixAt(i * 2 + s, this.m.multiplyMatrices(this.skull, this.a)); this.feelers.setColorAt(i * 2 + s, shade);
    }
    const T = legs();
    for (let k = 0; k < 6; k++) { 
      const far = T.far[k]; const row = o.legs?.[k]; let knee = row ? row[4] : poseLeg(this.q, k, phase, o); if (row) this.q.set(row[0], row[1], row[2], row[3]).normalize();
      if (o.feet?.some((v) => v)) knee = this.reachFor(k, knee, far, o.feet, o.lift ?? 0, k < 2 ? 1 - (o.reach ?? 0) : 1);
      this.a.makeRotationFromQuaternion(this.q).setPosition(...T.hips[k]).premultiply(root);
      if (o.blade && o.edge > 0.5) this.keepSide(root, k, o.blade, knee, far, o.edge);
      this.thighs.setMatrixAt(i * 6 + k, this.m.copy(this.a).scale(this.v.set(1, 1, far)));
      this.b.makeRotationX(knee).setPosition(KNEE.x, KNEE.y, KNEE.z * far).scale(this.v);
      this.shins.setMatrixAt(i * 6 + k, this.m.multiplyMatrices(this.a, this.b));
    }
    return true;
  }
  
  paintLegs(i, r, g, b) {
    for (const { instanceColor: { array } } of [this.thighs, this.shins]) for (let k = i * 18; k < i * 18 + 18; k += 3) { array[k] = r; array[k + 1] = g; array[k + 2] = b; }
  }
  

  reachFor(k, knee, far, feet, lift, how) {
    const T = legs(), a = this.hip.set(KNEE.x, KNEE.y, KNEE.z * far), sx = T.foot[0] - KNEE.x, sy = T.foot[1] - KNEE.y, sz = (T.foot[2] - KNEE.z) * far;
    const foot = (bend, to) => to.set(a.x + sx, a.y + sy * Math.cos(bend) - sz * Math.sin(bend), a.z + sy * Math.sin(bend) + sz * Math.cos(bend));
    const was = foot(knee, this.foot).applyQuaternion(this.q), x = was.x + T.hips[k][0], n = x > 0 ? 0 : 2, t = (x / OUT) ** 2 * how;
    const want = this.face.set(was.x + feet[n] * t, was.y + feet[n + 1] * t - lift * how, was.z);
    
    const A = a.lengthSq() + sx * sx + sy * sy + sz * sz + 2 * a.x * sx, B = 2 * (a.y * sy + a.z * sz), C = 2 * (a.z * sy - a.y * sz), R = Math.hypot(B, C), at = Math.atan2(C, B);
    const off = Math.atan2(Math.sin(knee - at), Math.cos(knee - at)), bend = at + Math.sign(off || 1) * Math.acos(Math.max(-1, Math.min(0.995, (want.lengthSq() - A) / R)));
    this.q.premultiply(this.turn.setFromUnitVectors(foot(bend, this.v).applyQuaternion(this.q).normalize(), want.normalize()));
    return bend;
  }
  


  keepSide(root, k, blade, knee, far, edge) {
    const T = legs(), c = Math.cos(blade.yaw), s = Math.sin(blade.yaw), e = root.elements, sin = Math.sin(knee), cos = Math.cos(knee);
    const [fx, fy, fz] = T.foot, y = fy - KNEE.y, z = (fz - KNEE.z) * far;
    const foot = this.foot.set(fx, KNEE.y + y * cos - z * sin, KNEE.z * far + y * sin + z * cos).applyMatrix4(this.a);
    const dx = foot.x - blade.x, dz = foot.z - blade.z, C = Math.cos(blade.lean ?? 0), S = Math.sin(blade.lean ?? 0), px = dx * c - dz * s, py = foot.y - blade.y, out = px * C - py * S, up = px * S + py * C; 
    if (up < STALK) return; 
    const sx = bowSlope[0] * out, sy = bowSlope[1] * up, nx = -sx * C - sy * S, n = this.face.set(nx * c + s, sx * S - sy * C, -nx * s + c).normalize();
    const side = (k % 2 ? -1 : 1) * Math.sign(e[8] * n.x + e[9] * n.y + e[10] * n.z), short = KEEP - (dx * s + dz * c - bowAt(out, up)) * side;
    if (!(short > 0) || short > 0.3) return;
    const hip = this.hip.setFromMatrixPosition(this.a), leg = foot.sub(hip), axis = leg.cross(n), arm = axis.length();
    if (arm < 0.05) return;
    this.b.makeRotationAxis(axis.divideScalar(arm), (side * short * Math.min(1, (edge - 0.5) * 2.5)) / arm);
    this.a.setPosition(0, 0, 0).premultiply(this.b).setPosition(hip);
  }
  end() {
    this.body.count = this.n; this.head.count = this.heads; this.soldier.count = this.soldiers; this.thighs.count = this.shins.count = this.n * 6; this.feelers.count = this.n * 2; this.queen.count = this.queens;
    this.parts.forEach(send);
  }
}


export const BIT = { earth: '#b98352', waste: '#6f5b3c', tuft: '#fff6df', dust: '#d9ae78', pebble: '#a49a8c' };
export class Bits {
  constructor(scene, max) {
    this.near = crumb('near'); this.far = crumb('far');
    this.max = max; this.n = 0; this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3();
    this.mesh = new THREE.InstancedMesh(this.near, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), max);
    manyShadows(this.mesh).receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }
  detail(far) { this.mesh.geometry = far ? this.far : this.near; }
  begin() { this.n = 0; }
  add(at, size, hex, turn = 0, shade = 1) {
    if (this.n >= this.max || !(size > 0)) return;
    this.mesh.setMatrixAt(this.n, this.m.compose(at, this.q.setFromEuler(this.e.set(turn, turn * 1.7, 0)), this.v.setScalar(size)));
    this.mesh.setColorAt(this.n++, this.c.set(hex).multiplyScalar(shade));
  }
  
  heap(at, size, hexes, turn, left = 1) {
    const n = Math.ceil(HEAP.length * left), v = this.at ??= new THREE.Vector3(), C = Math.cos(turn * 6), S = Math.sin(turn * 6);
    for (let i = 0; i < n; i++) { const [x, y, z, k] = HEAP[i]; this.add(v.set(at.x + (x * C - z * S) * size, at.y + y * size, at.z + (x * S + z * C) * size), size * k, hexes[i % hexes.length], turn + i * 2.4); }
  }
  end() { this.mesh.count = this.n; send(this.mesh); }
}
const HEAP = [[0, 0, 0, 0.62], [0.62, 0.12, 0.2, 0.44], [-0.55, -0.1, 0.34, 0.47], [0.1, 0.6, -0.16, 0.42], [-0.3, 0.38, 0.5, 0.36], [0.34, -0.42, 0.46, 0.4]]; 

export const HEAPED = { tuft: ['#e6d9b6', '#f1e7cb', '#d6c59b'], waste: ['#5f4a2e', '#7a6440', '#4b3a24'], weed: ['#4c4526', '#64592f', '#3a331f'] };






const saw = (t) => { const f = t - Math.floor(t); return f < 0.72 ? f / 0.72 : (1 - f) / 0.28; };
export const LEAF_LOOK = { 
  bramble: { teeth: (t) => 1.05 * (1 - 0.09 * saw(t * 11)), a: '#5da63a', b: '#2f7429', vein: '#b7dd84' },
  rose: { teeth: (t) => 1.04 * (1 - 0.07 * saw(t * 14)), a: '#4c8c3f', b: '#22592a', vein: '#a9cf8c' },
  oak: { teeth: (t) => 1.03 * (1 - 0.32 * (1 - Math.abs(Math.sin(t * 5 * Math.PI))) ** 2), a: '#9cb53c', b: '#5f8426', vein: '#e4eba0' },
  petal: { teeth: () => 1, a: '#ff9fb8', b: '#e85b86', vein: '#ffd7e1' },
  mint: { teeth: (t) => 1.05 * (1 - 0.1 * Math.abs(Math.sin(t * 26))), a: '#a2d07c', b: '#579a4c', vein: '#e2f2c0' },
  orange: { teeth: () => 1, a: '#ff9a1f', b: '#f07a10', vein: '#fff1d2', tint: '#e2bb8c', piece: '#e2640a' }, 
};
const wide = (kind, t) => leafWidth(kind, t) * LEAF_LOOK[kind].teeth(t);
export const leafColour = (kind) => LEAF_LOOK[kind].piece ?? LEAF_LOOK[kind].a; 
export function leafInside(kind) {
  return (x, y) => { const t = (x + 0.88) / 1.84; return t > 0 && t < 1 && Math.abs(y) < wide(kind, t); };
}

export function paintLeaf(kind, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(picture(`leaf-${kind}`), 0, 0, size, size);
  return c;
}

export const leafMap = (canvas) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return map; };
function heapOfSand() { 
  const geo = new THREE.SphereGeometry(1, 26, 14), p = geo.attributes.position, odd = (i) => { const v = Math.sin((i % 27 === 26 ? i - 26 : i) * 91.7) * 4371.3; return v - Math.floor(v); };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = 1 + 0.11 * (odd(i) - 0.5); p.setXYZ(i, x * 1.6 * k * (1.12 - 0.42 * Math.max(0, y)), Math.max(-0.1, y * 0.9 * k), p.getZ(i) * 0.42 * k); }
  geo.computeVertexNormals(); paint(geo, '#b98d58');
  const c = geo.attributes.color.array;
  for (let i = 0; i < c.length; i++) c[i] *= 0.72 + 0.62 * odd(Math.floor(i / 3) + 7);
  return geo;
}

export const leafStalk = (kind) => (kind === 'orange' ? heapOfSand()
  : rod([0, -0.1, 0], [0, heightAt(kind, -0.7), 0.02], 0.1, 0.07, LEAF_LOOK[kind].b));
export function blade(kind, across = 14, along = 18) {
  const u = unitOf(kind), geo = new THREE.PlaneGeometry(2, 2, across, along), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { 
    const side = p.getX(i), up = p.getY(i), x = side * u, y = heightAt(kind, up);
    uv.setXY(i, (up + 1) / 2, (1 - side) / 2); p.setXYZ(i, x, y, bowAt(x, y));
  }
  geo.computeVertexNormals();
  return geo;
}
export const PIECE_TOP = 1.16; 
export function pieceMesh(scene, max) { 
  const near = leafPiece('near'), m = new THREE.InstancedMesh(near, thinsAlone(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })), max);
  m.near = near; m.far = leafPiece('far'); goesAlone(m, [m.near, m.far]);
  manyShadows(m); m.frustumCulled = false; m.count = 0;
  scene.add(m);
  return m;
}

export function streaks() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
  g.translate(40, 0); g.transform(1, 0, -0.5, 1, 0, 0);
  for (const [x, w, a] of [[60, 34, 0.55], [110, 10, 0.4], [250, 60, 0.4]]) { const f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, '#fff0'); f.addColorStop(0.5, `rgba(255,255,255,${a})`); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(x, -20, w, 320); }
  return new THREE.CanvasTexture(c);
}

export function ringMesh(scene) { 
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc857', transparent: true, depthWrite: false, depthTest: false }));
  m.renderOrder = 8; m.visible = false; scene.add(m);
  return m;
}

function speck() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = (c.width = c.height = 32, g.createRadialGradient(16, 16, 0, 16, 16, 16));
  f.addColorStop(0, '#fff'); f.addColorStop(0.35, '#fffb'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
export function motes(scene, n) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([(hash(i, 1) - 0.5) * 60, 1 + hash(i, 2) * 10, (hash(i, 3) - 0.5) * 9], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff3cf', size: 0.12, map: speck(), transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(m);
  return m;
}

export const room = () => texture('room');



const svg = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;
const TAIL = '<ellipse cx="22" cy="28" rx="18" ry="14"/>', EYE = '<circle cx="79" cy="24" r="4.500" fill="#1d1108"/><circle cx="80.500" cy="22.500" r="1.500" fill="#fff"/>';
const ant = (tail, eye, feeler = 'M76 20 Q84 4 96 10') => `<g fill="#a8481f" stroke="#4b1c0a" stroke-width="3"><path d="M38 34 L26 56 M46 34 L46 57 M54 34 L68 56" fill="none" stroke-width="4"/><path d="${feeler}" fill="none" stroke-width="4"/>${tail}<ellipse cx="50" cy="28" rx="14" ry="9"/><circle cx="74" cy="26" r="14"/></g>${eye}`, ANT = ant(TAIL, EYE); 
const FLOOR = 'M3 91 Q22 79 50 79 Q78 79 97 91 Q78 98 50 98 Q22 98 3 91Z'; 
const put = (body, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
export const UI = {
  mist: svg(100, 100, '<g stroke="#4b2c14" stroke-width="4" stroke-linejoin="round"><path d="M34 42 H66 L74 84 Q74 92 66 92 H34 Q26 92 26 84Z" fill="#8fd6ea"/><path d="M29 66 H71 L74 84 Q74 92 66 92 H34 Q26 92 26 84Z" fill="#4aa9cf"/><path d="M40 42 V26 H26 V12 H66 Q72 12 72 20 V26 H60 V42Z" fill="#f2b93f"/></g><g fill="#5cc0e4"><circle cx="13" cy="10" r="5"/><circle cx="8" cy="24" r="4"/><circle cx="17" cy="33" r="4"/></g>'),
  module: svg(100, 100, '<g stroke="#4b2c14" stroke-width="4.500" stroke-linejoin="round"><path d="M10 24 L24 12 H78 V64 L64 78 H10Z" fill="#cfeef2"/><path d="M10 50 H64 V78 H10Z" fill="#8a5a34"/><path d="M64 50 L78 38 V64 L64 78Z" fill="#6b4224"/><path d="M10 24 H64 V78 M64 24 L78 12" fill="none"/></g><circle cx="73" cy="73" r="23" fill="#58923a" stroke="#fff7e6" stroke-width="4"/><path d="M73 60 V86 M60 73 H86" stroke="#fff7e6" stroke-width="7" stroke-linecap="round"/>'),
  brush: svg(100, 100, '<g stroke="#4b2c14" stroke-width="4" stroke-linejoin="round"><path d="M58 8 Q70 2 74 14 L56 50 L42 43Z" fill="#c9762f"/><path d="M36 40 L62 53 L57 64 L30 51Z" fill="#e9bd55"/><path d="M30 51 L57 64 Q56 84 34 94 Q30 84 20 90 Q22 78 10 80 Q26 70 30 51Z" fill="#f6e6c4"/></g>'),
  whole: svg(100, 100, '<g fill="none" stroke="#7a3a20" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 27 V9 H27 M73 9 H91 V27 M91 73 V91 H73 M27 91 H9 V73"/></g><g stroke="#4b2c14" stroke-width="4.500" stroke-linejoin="round"><rect x="23" y="26" width="54" height="48" rx="3" fill="#cfeef2"/><path d="M23 44 H77 V71 Q77 74 74 74 H26 Q23 74 23 71Z" fill="#8a5a34"/><path d="M50 44 V54 Q50 62 40 62 M50 54 Q52 64 62 64" fill="none" stroke="#e8c48d" stroke-width="6" stroke-linecap="round"/></g>'),
  
  seek: svg(100, 100, '<path d="M60 60 L88 88" stroke="#4b2c14" stroke-width="17" stroke-linecap="round"/><path d="M60 60 L87 87" stroke="#c9762f" stroke-width="9" stroke-linecap="round"/><circle cx="41" cy="41" r="28" fill="#cfeef2" stroke="#4b2c14" stroke-width="7"/><path d="M26 38 Q29 26 41 25" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
  trail: svg(100, 100, '<path d="M10 84 Q24 48 46 60 Q66 70 74 44" fill="none" stroke="#4b2c14" stroke-width="13" stroke-linecap="round" stroke-dasharray="1 19"/><path d="M58 38 L78 8 L94 40Z" fill="#f2b93f" stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"/>'),
  leaf: svg(100, 100, '<path d="M12 90 C10 36 40 10 90 10 C90 62 62 88 12 90Z" fill="#58923a" stroke="#24501d" stroke-width="6" stroke-linejoin="round"/><path d="M12 90 Q42 56 72 30 M34 66 V44 M46 54 H70" fill="none" stroke="#cfe6a8" stroke-width="5" stroke-linecap="round"/>'),
  hole: svg(100, 100, '<path d="M6 72 Q22 38 50 38 Q78 38 94 72 Q78 88 50 88 Q22 88 6 72Z" fill="#8a5a34" stroke="#4b2c14" stroke-width="5"/><ellipse cx="50" cy="64" rx="24" ry="12" fill="#2b170a"/><path d="M50 6 V36 M37 24 L50 38 L63 24" fill="none" stroke="#4b2c14" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'),
  shield: svg(100, 100, '<path d="M50 8 Q68 20 88 20 Q90 70 50 93 Q10 70 12 20 Q32 20 50 8Z" fill="#c9762f" stroke="#4b2c14" stroke-width="6" stroke-linejoin="round"/><path d="M50 22 Q62 30 75 31 Q75 63 50 79Z" fill="#f2b93f"/>'),
  earth: svg(100, 100, '<g fill="#8a5a34" stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"><path d="M8 84 Q6 62 26 60 Q34 42 54 48 Q74 44 78 62 Q96 66 92 84Z"/><path d="M44 30 L56 14 L70 22 L66 36Z"/><path d="M20 40 L28 28 L38 38Z"/></g>'),
  care: svg(100, 100, '<path d="M50 88 C8 58 6 34 22 22 C36 12 48 22 50 32 C52 22 64 12 78 22 C94 34 92 58 50 88Z" fill="#d9564a" stroke="#6d1f17" stroke-width="6" stroke-linejoin="round"/>'),
  garden: svg(100, 100, '<path d="M12 82 Q6 60 26 58 Q24 34 48 38 Q62 22 74 42 Q94 44 86 64 Q96 82 80 84Z" fill="#fff7e6" stroke="#4b2c14" stroke-width="5"/><path d="M34 68 Q40 60 48 68 M56 56 Q64 48 70 58" fill="none" stroke="#bfa678" stroke-width="5" stroke-linecap="round"/>'),
  broom: svg(100, 100, '<path d="M84 10 L52 50" stroke="#4b2c14" stroke-width="13" stroke-linecap="round"/><path d="M84 10 L52 50" stroke="#c9762f" stroke-width="6" stroke-linecap="round"/><path d="M42 42 L64 60 Q58 86 26 92 Q18 84 8 70 Q32 64 42 42Z" fill="#e9bd55" stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"/>'),
  rest: svg(100, 100, '<path d="M66 12 A40 40 0 1 0 90 66 A32 32 0 0 1 66 12Z" fill="#f2b93f" stroke="#4b2c14" stroke-width="6" stroke-linejoin="round"/>'),
  pause: svg(100, 100, '<g fill="#c9762f" stroke="#4b2c14" stroke-width="6" stroke-linejoin="round"><rect x="20" y="16" width="22" height="68" rx="6"/><rect x="58" y="16" width="22" height="68" rx="6"/></g>'),
  go: svg(100, 100, '<path d="M24 14 L86 50 L24 86Z" fill="#58923a" stroke="#24501d" stroke-width="8" stroke-linejoin="round"/>'),
  back: svg(100, 100, '<path d="M46 24 L20 50 L46 76 V60 H80 V40 H46Z" fill="#c9762f" stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"/>'),
  loud: svg(100, 100, '<path d="M10 38 H28 L52 16 V84 L28 62 H10Z" fill="#c9762f" stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"/><g fill="none" stroke-linecap="round"><path d="M64 36 Q74 50 64 64 M77 25 Q95 50 77 75" stroke="#4b2c14" stroke-width="13"/><path d="M64 36 Q74 50 64 64 M77 25 Q95 50 77 75" stroke="#f2b93f" stroke-width="5.500"/></g>'),
  quiet: svg(100, 100, '<path d="M10 38 H28 L52 16 V84 L28 62 H10Z" fill="#c9762f" stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"/><g fill="none" stroke-linecap="round"><path d="M65 38 L89 62 M89 38 L65 62" stroke="#4b2c14" stroke-width="14"/><path d="M65 38 L89 62 M89 38 L65 62" stroke="#e8694a" stroke-width="6.500"/></g>'),
  homes: svg(100, 100, '<g stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"><path d="M50 42 L72 20 L95 42 V74 H50Z" fill="#f2a52c"/><path d="M5 58 L34 26 L63 58 V92 H5Z" fill="#cfeef2"/><path d="M5 68 H63 V92 H5Z" fill="#8a5a34"/><path d="M25 92 V80 Q34 68 43 80 V92Z" fill="#1d1108"/></g>'),
  tank: svg(100, 100, '<g stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"><path d="M10 50 Q50 10 90 50 Q50 90 10 50Z" fill="#fff7e6"/><circle cx="50" cy="50" r="16" fill="#58923a"/><circle cx="50" cy="50" r="6" fill="#1d1108" stroke="none"/><circle cx="56" cy="44" r="4" fill="#fff" stroke="none"/></g>'),
  ant: svg(100, 60, ANT),
  
  dot: svg(100, 100, '<g stroke="#4b2c14" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"><path d="M84 7 Q95 5 93 16 L67 48 L52 33Z" fill="#c9762f"/><path d="M52 33 L67 48 L58 58 L42 42Z" fill="#e9bd55"/><path d="M42 42 C24 42 14 56 10 90 C44 86 58 76 58 58Z" fill="#f6e6c4"/></g><path d="M44 53 Q30 60 21 78 M50 59 Q42 72 27 81" fill="none" stroke="#c9a873" stroke-width="3" stroke-linecap="round"/>'),
  dab: svg(100, 100, '<path d="M46 9 C60 5 72 14 80 20 C93 28 95 42 91 54 C94 70 82 82 69 86 C56 95 42 91 32 88 C16 84 7 72 9 57 C4 42 13 29 22 23 C28 13 37 10 46 9Z" fill="#b3a68e" stroke="#5c5245" stroke-width="4"/><path d="M45 14 C58 11 68 19 75 25 C85 33 86 44 81 52 C80 64 70 70 60 71 C48 77 35 75 28 69 C16 64 13 53 16 45 C15 33 24 27 30 22 C35 16 40 15 45 14Z" fill="#f8eedb"/>'),
  
  find_queen: svg(100, 100, `${put(ant('<ellipse cx="20" cy="30" rx="24" ry="19"/>', EYE, 'M86 21 Q93 12 98 21'), 8, 42, 0.9)}<path transform="translate(-2 9)" d="M60 40 L56 14 L68 26 L77 8 L85 26 L97 16 L92 42Z" fill="#f2b93f" stroke="#4b2c14" stroke-width="4" stroke-linejoin="round"/>`),
  find_leaf: svg(100, 100, `${put(ANT, 3, 40, 0.92)}<path d="M76 54 C38 46 26 22 30 4 C64 0 92 18 76 54Z" fill="#58923a" stroke="#24501d" stroke-width="5" stroke-linejoin="round"/><path d="M74 50 Q58 26 38 12" fill="none" stroke="#cfe6a8" stroke-width="4" stroke-linecap="round"/>`),
  find_digger: svg(100, 100, `<path d="${FLOOR}" fill="#8a5a34"/>${put(ANT, 2, 28, 0.94)}<path d="M80 60 L92 50 L100 62 L95 76 L82 75Z" fill="#8a5a34" stroke="#4b2c14" stroke-width="4" stroke-linejoin="round"/>`),
  find_guard: svg(100, 100, `<path d="M8 94 C4 46 38 34 94 38 C94 76 60 98 8 94Z" fill="#58923a" stroke="#24501d" stroke-width="5" stroke-linejoin="round"/><path d="M12 92 Q44 66 78 50" fill="none" stroke="#cfe6a8" stroke-width="4" stroke-linecap="round"/>${put(ANT, 32, 14, 0.58)}`),
  find_wash: svg(100, 100, `${put(ANT, 2, 44, 0.94)}<g fill="#cfeef2" stroke="#4aa9cf" stroke-width="4"><circle cx="22" cy="46" r="13"/><circle cx="46" cy="38" r="16"/><circle cx="70" cy="46" r="12"/><circle cx="60" cy="16" r="8"/><circle cx="30" cy="16" r="6"/></g>`),
  find_soldier: svg(100, 100, `<g fill="#a8481f" stroke="#4b1c0a" stroke-width="4"><path d="M28 62 L16 90 M38 62 L40 92 M46 62 L60 90" fill="none" stroke-width="5"/><ellipse cx="14" cy="56" rx="13" ry="11"/><ellipse cx="36" cy="54" rx="13" ry="10"/><path d="M50 26 Q66 10 84 24 Q94 40 86 60 Q68 74 52 60 Q42 42 50 26Z"/></g><path d="M80 58 Q100 56 98 78 Q90 70 78 70Z M66 68 Q72 88 90 84 Q80 78 78 68Z" fill="#4b1c0a"/><circle cx="76" cy="38" r="6" fill="#1d1108"/><circle cx="78" cy="36" r="2" fill="#fff"/>`),
  
  find_walker: svg(100, 100, `<path d="${FLOOR}" fill="#e8c98f" stroke="#4b2c14" stroke-width="4"/>${put(ANT, 14, 40, 0.8)}<path transform="translate(6 4) scale(0.95)" d="M20 2 a18 18 0 1 0 16 27 a15 15 0 0 1 -16 -27Z" fill="#ffe08a" stroke="#4b2c14" stroke-width="4.2105263157894735" stroke-linejoin="round"/>`),
  find_nap: svg(100, 100, `<path d="${FLOOR}" fill="#8a5a34"/>${put(ant(TAIL, ''), 0, 42, 0.9)}<path d="M62 62 Q67 68 73 62" fill="none" stroke="#1d1108" stroke-width="4" stroke-linecap="round"/><g fill="none" stroke="#4aa9cf" stroke-linejoin="round" stroke-linecap="round"><path d="M56 34 H68 L56 47 H69" stroke-width="5"/><path d="M76 12 H92 L76 29 H93" stroke-width="6"/></g><path transform="translate(6 4) scale(0.95)" d="M20 2 a18 18 0 1 0 16 27 a15 15 0 0 1 -16 -27Z" fill="#ffe08a" stroke="#4b2c14" stroke-width="4.2105263157894735" stroke-linejoin="round"/>`),
  blind: svg(100, 100, '<g stroke="#4b2c14" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><rect x="16" y="14" width="60" height="74" rx="4" fill="#ffe39a"/><path d="M46 14 V88 M16 66 H76" fill="none"/><path d="M12 10 H80 V54 Q63 60 46 54 T12 54Z" fill="#3b559c"/><path d="M89 14 V62" fill="none"/><circle cx="89" cy="70" r="7" fill="#d9564a"/></g><path d="M50 20 a13 13 0 1 0 10 20 a11 11 0 0 1 -10 -20Z" fill="#fff0b8"/><g fill="#fff0b8"><circle cx="26" cy="24" r="3"/><circle cx="28" cy="44" r="2.4"/><circle cx="70" cy="22" r="2.6"/></g>'),
  warm: svg(100, 100, '<path d="M26 54 L8 94 H92 L74 54Z" fill="#ffd257"/><g stroke="#4b2c14" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M50 5 V18" fill="none" stroke-width="8"/><path d="M38 18 H62 Q82 30 86 56 H14 Q18 30 38 18Z" fill="#f2a52c"/><path d="M32 56 Q34 74 50 74 Q66 74 68 56Z" fill="#fff3b0"/></g>'),
  lamp: svg(100, 100, '<path d="M22 62 L6 94 H94 L78 62Z" fill="#ffa384"/><g stroke="#4b2c14" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M50 6 V22" fill="none" stroke-width="8"/><path d="M36 22 H64 Q82 34 86 60 H14 Q18 34 36 22Z" fill="#c9762f"/><path d="M32 60 Q34 78 50 78 Q66 78 68 60Z" fill="#ff3b22"/></g>'),
  album: svg(100, 100, '<g stroke="#4b2c14" stroke-width="5" stroke-linejoin="round"><path d="M50 22 Q30 10 8 16 V82 Q30 76 50 88 Q70 76 92 82 V16 Q70 10 50 22Z" fill="#fff7e6"/><path d="M50 22 V88" fill="none"/></g><path d="M18 60 C18 42 30 32 42 32 C42 50 34 60 18 60Z" fill="#58923a"/><path d="M72 30 L77 42 L88 43 L79 51 L82 63 L72 56 L62 63 L65 51 L56 43 L67 42Z" fill="#f2b93f" stroke="#4b2c14" stroke-width="3" stroke-linejoin="round"/>'),
};
UI.find_garden = UI.garden;
