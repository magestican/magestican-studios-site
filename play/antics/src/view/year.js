


import * as THREE from 'three';
import { FLY, SISTER } from '../sim/year.js';
import { GLASS, groundAt } from './layout.js';
import { send } from './cost.js';
import { texture } from './pictures.js';

let T = null;
export const setWings = (table) => { T = table; };
export const wingTable = () => T;

const DRAWN = { root: 3, long: 194, fore: 35, hind: 33, w: 200, h: 100 }; 
const MIX = 0.2; 

function plane({ name, long }, side) {
  const k = long / DRAWN.long, g = new THREE.PlaneGeometry(DRAWN.w * k, DRAWN.h * k, 1, 1).rotateX(-Math.PI / 2).translate((DRAWN.w / 2 - DRAWN.root) * k, 0, (DRAWN.h / 2 - DRAWN[name]) * k);
  if (side > 0) return g;
  const { array } = g.attributes.position; for (let i = 2; i < array.length; i += 3) array[i] = -array[i]; 
  g.index.array.reverse();
  return g;
}
const mix = (out, a, b, f) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; for (let i = 0; i < a.length; i++) out[i] = a[i] + ((i < 4 && a.length > 3 ? s : 1) * b[i] - a[i]) * f; return out; };

function read(clip, t) {
  const n = clip.wings.length, u = clip.loop ? ((((t / clip.seconds) % 1) + 1) % 1) * n : Math.min(1, Math.max(0, t / clip.seconds)) * (n - 1), i = Math.floor(u) % n, j = clip.loop ? (i + 1) % n : Math.min(n - 1, i + 1), f = u - Math.floor(u);
  const of = (rows) => rows && rows[i].map((r, k) => mix([], r, rows[j][k], f));
  return { wings: of(clip.wings), legs: of(clip.legs) ?? null, body: clip.body ? mix([], clip.body[i], clip.body[j], f) : [0, 0] };
}

export function holds(s, still = false) {
  if (s.phase === 'fan') return read(T.unfold, still ? T.unfold.seconds : s.t);
  if (s.phase === 'ready') return read(T.fan, still ? 0 : s.t + s.id * 0.37); 
  if (s.phase !== 'fly') return read(T.unfold, 0);
  const p = s.t < T.takeoff.seconds ? read(T.takeoff, s.t) : read(T.fly, still ? 0 : s.t - T.takeoff.seconds);
  if (still) p.wings = read(T.fan, 0).wings;
  else if (s.t < MIX) { const from = read(T.fan, (s.stood ?? 0) + s.id * 0.37).wings; p.wings = p.wings.map((q, k) => mix([], from[k], q, s.t / MIX)); }
  return p;
}

export class Wings {
  constructor(scene) {
    this.sets = T.wings.flatMap((w, k) => {
      const map = texture(`wing-${w.name}`), m = new THREE.MeshStandardMaterial({ map, color: '#e2d8cc', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.05, transparent: true, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false });
      return [1, -1].map((side) => { const mesh = new THREE.InstancedMesh(plane(w, side), m, FLY.sisters); mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh); return { mesh, k, side, at: [w.hinge[0], w.hinge[1], w.hinge[2] * side] }; });
    });
    this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.r = new THREE.Matrix4(); this.n = 0;
  }
  begin() { this.n = 0; }
  
  add(root, wings) {
    for (const { mesh, k, side, at } of this.sets) {
      const [x, y, z, w] = wings[k];
      this.r.makeRotationFromQuaternion(this.q.set(x * side, y * side, z, w).normalize()).setPosition(...at);
      mesh.setMatrixAt(this.n, this.m.multiplyMatrices(root, this.r));
    }
    this.n++;
  }
  end() { for (const { mesh } of this.sets) { mesh.count = this.n; if (this.n) send(mesh); } }
}
const A = new THREE.Matrix4(), B = new THREE.Matrix4();

export function lift(root, [rise, pitch]) {
  const [x, y, z] = T.about;
  return rise || pitch ? root.multiply(A.makeTranslation(x, y + rise, z)).multiply(B.makeRotationZ(pitch)).multiply(A.makeTranslation(-x, -y, -z)) : root;
}

export function stand(c, s) {
  const up = s.h < 0 ? 0.95 : 0, flat = Math.sqrt(1 - up * up), f = [Math.cos(s.a) * flat, up, Math.sin(s.a) * flat];
  return { p: [s.x, groundAt(c.home, s.x, Math.min(s.y, GLASS - 1)) + s.h, s.y], f, u: [-Math.cos(s.a) * up, flat, -Math.sin(s.a) * up] };
}

export const rowOf = (c) => (c.flight ? { x: c.flight.mid, wide: (FLY.sisters - 1) * FLY.gap + 2 * SISTER } : null);

export const onSister = (c, s) => ({ x: s.x, y: groundAt(c.home, s.x, s.y) + s.h + 0.7, z: s.y });

export const sistersOnScreen = (c, tank) => (c.flight?.all ?? []).filter((s) => s.phase !== 'in' && s.phase !== 'fly').map((s) => { const p = onSister(c, s); return { id: s.id, ...tank.onScreen(p.x, p.y, p.z) }; });
export { SISTER };
