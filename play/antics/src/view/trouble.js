

import * as THREE from 'three';
import { GLASS } from './layout.js';
import { MEAN, texture } from './pictures.js';
import { plugHalf, TROUBLE, tuftAt } from '../sim/trouble.js';
import { TUNNEL } from '../sim/home.js';

const hash = (n) => { const s = Math.sin(n * 127.1 + 4.7) * 43758.5453; return s - Math.floor(s); };
const FLUFF = 5, HAIRS = 80, CLODS = 70, LUMPS = 900, DOTS = 60, EVERY = 0.7; 
const EARTH = ['#c07c4e', '#a2663e', '#cf8d5c', '#ad6e45'], TILE = 12, LIGHT = 0.65; 
const DEEP = new THREE.Color('#2f6b46'), TIP = new THREE.Color('#c2e0b4'); 


export function dotsOf(trail, x) {
  const all = Math.min(DOTS, Math.max(2, Math.round(Math.hypot(trail.x1 - trail.x0, trail.y1 - trail.y0) / EVERY)));
  const left = Math.abs(trail.x1 - trail.x0) < 0.1 ? 0 : (x - trail.x1) / (trail.x0 - trail.x1); 
  return Array.from({ length: all }, (_, i) => i / (all - 1)).filter((k) => 1 - k < left)
    .map((k) => ({ x: trail.x0 + (trail.x1 - trail.x0) * k, z: trail.y0 + (trail.y1 - trail.y0) * k, k }));
}

export function lumpAt(t, i) {
  const size = i < CLODS ? 0.36 + hash(i + 0.9) * 0.3 : 0.05 + hash(i + 0.9) ** 2 * 0.15, a = hash(i) * Math.PI * 2;
  const r = Math.min(Math.sqrt(hash(i + 0.3)) * TUNNEL * 0.9, TUNNEL + 0.1 - size), s = (hash(i + 0.6) * 2 - 1) * (plugHalf(t) - size / 2), up = Math.sin(a) * r; 
  return { i, x: t.x + t.ux * s - t.uy * up, y: t.y + t.uy * s + t.ux * up, z: GLASS - 0.4 - hash(i + 0.8) * 3.4, size };
}

export function heapOf(t) {
  return Array.from({ length: LUMPS }, (_, i) => lumpAt(t, i)).sort((a, b) => a.y - b.y).slice(0, Math.ceil(LUMPS * Math.min(1, t.earth / TROUBLE.earth)));
}


function clod(fine, rough) {
  const g = new THREE.IcosahedronGeometry(1, fine), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { 
    v.fromBufferAttribute(p, i);
    const k = 1 + rough * (Math.sin(v.x * 3.1 + v.y * 1.7) * Math.cos(v.z * 2.7 + 1) + 0.6 * Math.sin(v.y * 6.3 + v.z * 4.1) + 0.45 * Math.sin(v.x * 9.7 - v.z * 7.9));
    p.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k);
  }
  g.computeVertexNormals(); 
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)), a = x > y && x > z ? p.getZ(i) : p.getX(i), b = y > x && y > z ? p.getZ(i) : p.getY(i);
    uv.setXY(i, a / TILE + 0.3, b / TILE + 0.6);
  }
  return g;
}


function pompom() {
  const up = new THREE.Vector3(0, 1, 0), to = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Color(), pos = [], nor = [], col = [];
  const add = (geo, shade) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      c.lerpColors(DEEP, TIP, shade(p.getY(i))); col.push(c.r, c.g, c.b);
      to.fromBufferAttribute(p, i).applyQuaternion(q); pos.push(to.x, to.y, to.z);
      to.fromBufferAttribute(n, i).applyQuaternion(q); nor.push(to.x, to.y, to.z);
    }
  };
  add(new THREE.IcosahedronGeometry(0.42, 1), () => 0.1);
  for (let i = 0; i < HAIRS; i++) {
    const y = 1 - ((i + 0.5) / HAIRS) * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, long = 0.75 + hash(i + 0.1) * 0.3; 
    q.setFromUnitVectors(up, to.set(Math.cos(a) * r, y, Math.sin(a) * r));
    add(new THREE.CylinderGeometry(0.018, 0.05, long, 4, 1, true).translate(0, long / 2, 0), (v) => (v / long) * 0.7);
    add(new THREE.IcosahedronGeometry(0.075, 0).translate(0, long, 0), () => 0.6 + hash(i) * 0.4);
  }
  const out = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  return out;
}

function glow(n = 32) {
  const data = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = Math.min(1, Math.max(0, 1 - Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2) * 1.8);
    data[(y * n + x) * 4 + 3] = Math.round(255 * v * v * (3 - 2 * v));
  }
  const t = new THREE.DataTexture(data, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}


export class Earth {
  constructor(scene, clods, grains) {
    const map = texture('earth', { tiled: true }), normalMap = texture('earth-normal', { tiled: true, bent: true }), mat = new THREE.MeshStandardMaterial({ map, normalMap, color: new THREE.Color(...MEAN.earth.map((v) => LIGHT / v)), roughness: 1 });
    this.o = new THREE.Object3D(); this.c = new THREE.Color();
    this.all = [[clod(3, 0.16), clods], [clod(1, 0.2), grains]].map(([geo, n]) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; scene.add(m); return m; });
  }
  begin() { for (const m of this.all) m.count = 0; }
  add({ x, y, z }, size, i, grain) {
    const m = this.all[+grain], { o } = this, turn = hash(i) * 6;
    if (m.count >= m.instanceMatrix.count) return;
    o.position.set(x, y, z); o.scale.setScalar(size); o.rotation.set(turn, turn * 1.7, 0); o.updateMatrix();
    m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, this.c.set(EARTH[i % 4]));
  }
  end() { for (const m of this.all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
}

export class Trouble {
  constructor(scene) { this.scene = scene; this.o = new THREE.Object3D(); }
  make() {
    const add = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; this.scene.add(m); return m; };
    this.fluff = add(pompom(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#2f5a42', emissiveIntensity: 0.4 }), FLUFF * TROUBLE.spots);
    this.earth = new Earth(this.scene, CLODS, LUMPS - CLODS);
    this.dots = add(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: glow(), color: '#ffc21f', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), DOTS);
    this.dots.renderOrder = 3;
  }
  put(mesh, p, size) {
    const { o } = this;
    o.position.set(p.x, p.y, p.z); o.scale.setScalar(size);
    if (p.look) o.quaternion.copy(p.look); else o.rotation.set(0, 0, 0);
    o.updateMatrix(); mesh.setMatrixAt(mesh.count, o.matrix);
    mesh.count++;
  }
  
  draw(c, dt, still, t = 0, look = null) {
    const now = c.trouble;
    if (!now && !this.fluff) return;
    if (!this.fluff) this.make();
    const all = [this.fluff, this.dots];
    for (const m of all) m.count = 0;
    this.earth.begin();
    if (now !== this.was) { this.was = now; this.born = still ? 1 : 0; }
    this.born = Math.min(1, this.born + dt / 1.6);
    if (now?.kind === 'mould') for (const s of now.spots) this.tuft(tuftAt(c, now, s), s.id, this.born * (1 + (still ? 0 : Math.sin(t * 1.7 + s.id * 2) * 0.05))); 
    if (now?.kind === 'cave') for (const l of heapOf(now)) {
      const fall = (1 - this.born) ** 2 * TUNNEL * (1 + hash(l.i)); 
      this.earth.add({ ...l, y: l.y + fall }, l.size * Math.min(1, this.born * 2), l.i, l.i >= CLODS);
    }
    if (now?.trail) {
      const her = c.ants.find((a) => a.id === now.ant), run = still ? 0 : t * 1.4;
      for (const d of her ? dotsOf(now.trail, her.x) : []) this.put(this.dots, { x: d.x, y: 0.3, z: d.z, look }, 0.26 + 0.16 * Math.max(0, Math.sin((d.k * 5 - run) * Math.PI))); 
    }
    for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    this.earth.end();
  }
  tuft(p, id, grown) {
    for (let i = 0; i < FLUFF; i++) { 
      const a = i * 1.57 + id, r = i ? 0.5 * grown : 0;
      this.put(this.fluff, { x: p.x + Math.cos(a) * r, y: p.y + 0.1, z: p.z + Math.sin(a) * r }, (i ? 0.3 + hash(id * 31 + i) * 0.16 : 0.62) * grown);
    }
  }
}
