


import * as THREE from 'three';
import { join, turned, shell, ball, coarse } from './armour.js';
import { tower, shard } from './city.js';

export const SKY = 0xbfe3ef;
const at = (geo, x, y, z, yaw = 0, roll = 0) => geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')), new THREE.Vector3(1, 1, 1)));
export function merged(list) {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const all = new Float32Array(list.reduce((s, g) => s + g.attributes[k].array.length, 0)); let i = 0; for (const g of list) { all.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(all, 3)); }
  return out;
}


function seabed(W, H, b) {
  const k = 2; const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'lighter';
  
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#0000ff'; g.filter = 'blur(0.6px)';
  for (let y = -8; y < H; y += 38) for (let x = -14; x < W; x += 45) { if (r() < 0.12) continue; const two = r() < 0.45; for (let i = 0; i <= two; i += 1) { const w = two ? 14 : 32; g.beginPath(); g.roundRect((x + i * 18 + r() * 2) * k, (y + r() * 3) * k, w * k, (22 + r() * 5) * k, (1.5 + r() * 2.5) * k); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.45)'; for (let q = 5; q < 20; q += 5) g.fillRect((x + i * 18 + 2.5) * k, (y + q) * k, (w - 3) * k, 1.6 * k); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#0000ff'; } }
  g.filter = 'blur(5px)'; g.fillStyle = '#ff0000'; for (const p of b.deep) { g.beginPath(); g.arc(p.x * k / 1000, p.y * k / 1000, p.r * k / 1000 + 3, 0, 7); g.fill(); }
  g.filter = 'blur(3px)'; g.fillStyle = '#00ff00'; for (const q of b.rocks) { g.beginPath(); g.arc(q.x * k / 1000, q.y * k / 1000, (q.r / 1000 + 1.8) * k, 0, 7); g.fill(); }
  for (const q of b.beacons) { g.beginPath(); g.arc(q.x * k / 1000, q.y * k / 1000, 9 * k, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; return t;
}

function water(W, H, b, clock) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const own = { uTime: clock, uBed: { value: seabed(W, H, b) }, uSize: { value: new THREE.Vector2(W, H) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt; uniform float uTime; uniform sampler2D uBed; uniform vec2 uSize;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      float swell(vec2 p) { float q = vn(p * 0.05 + uTime * 0.05) * 7.0; return 0.34 * sin(p.x * 0.13 + p.y * 0.3 + q + uTime * 0.8) + 0.22 * sin(-p.x * 0.29 + p.y * 0.5 + q * 1.5 - uTime) + 0.7 * (vn(p * vec2(0.22, 0.4) + uTime * 0.12) - 0.5) + 0.3 * (vn(p * vec2(0.6, 1.0) - uTime * 0.2) - 0.5); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 at = vAt.xz; vec2 uv = at / uSize; float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      vec3 bed = texture2D(uBed, clamp(uv, 0.0, 1.0)).rgb * inside; float high = swell(at); float edge = max(max(-at.x, at.x - uSize.x), max(-at.y, at.y - uSize.y));
      float deep = max(smoothstep(0.35, 0.65, bed.r + (vn(at * 0.12) - 0.5) * 0.25), smoothstep(4.0, 60.0, edge) * 0.75);
      vec3 sea = mix(vec3(0.028, 0.36, 0.30), vec3(0.055, 0.50, 0.41), smoothstep(-0.5, 0.5, high));
      vec2 bent = (at + vec2(vn(at * 0.35 + uTime * 0.25), vn(at * 0.35 + 9.0 - uTime * 0.2)) * 1.2 - 0.6) / uSize; float roof = texture2D(uBed, clamp(bent, 0.0, 1.0)).b * inside;
      float eave = roof * (1.0 - roof) * 4.0; sea = mix(sea * 0.80, sea * vec3(1.35, 1.12, 1.12) + vec3(0.02, 0.015, 0.015), roof * 0.75); sea = mix(sea, vec3(0.20, 0.62, 0.54), eave * 0.35);
      sea = mix(sea, mix(vec3(0.006, 0.085, 0.16), vec3(0.012, 0.15, 0.22), smoothstep(-0.4, 0.5, high)), deep);
      vec2 run = at * vec2(0.055, 0.15) + vec2(vn(at * 0.04) * 3.0, uTime * 0.1); float crest = 1.0 - abs(2.0 * vn(run) - 1.0);
      sea = mix(sea, vec3(0.62, 0.93, 0.87), smoothstep(0.86, 0.99, crest) * smoothstep(0.52, 0.78, vn(at * vec2(0.13, 0.2) + 31.0 + uTime * 0.05)) * smoothstep(0.3, 0.6, vn(at * vec2(0.6, 1.1) - uTime * 0.15)) * 0.6);
      float shore = smoothstep(0.16, 0.34, bed.g + (vn(at * 0.7 + uTime * 0.3) - 0.5) * 0.35) * step(0.05, bed.g);
      float lip = (1.0 - smoothstep(0.0, 0.10, abs(bed.r - 0.42 + (vn(at * 0.5 + uTime * 0.2) - 0.5) * 0.3))) * step(0.02, bed.r);
      diffuseColor.rgb = mix(sea, vec3(0.86, 0.97, 0.95), clamp(shore + lip * 0.6, 0.0, 1.0));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      vec2 tilt = vec2(swell(at + vec2(0.7, 0.0)) - high, swell(at + vec2(0.0, 0.7)) - high) * 0.9; normal = normalize((viewMatrix * vec4(-tilt.x, 1.0, -tilt.y, 0.0)).xyz);`);
  };
  return m;
}


export function buildField(b, W, H, r, clock) {
  const group = new THREE.Group(); const own = (o) => { o.userData.own = true; group.add(o); return o; };
  const white = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const sea = own(new THREE.Mesh(new THREE.PlaneGeometry(2600, 2800).rotateX(-Math.PI / 2), water(W, H, b, clock))); sea.position.set(W / 2, 0, H / 2 - 300); sea.receiveShadow = true;
  coarse(true);
  
  const stumps = []; const lone = []; const tall = []; 
  for (const q of b.rocks) {
    const s = q.r / 1000; const floors = Math.max(3, Math.round(3 + s * 0.35 + r() * 2.5)); tall.push({ x: q.x / 1000, z: q.y / 1000, r: s, h: floors * 2.9 });
    stumps.push(at(join(tower(r, { w: s * 2, d: s * (1.7 + r() * 0.3), floors, H: 2.9, n: 2 + r() * 0.8, bite: 0.3 + r() * 0.35, hurt: r() * 6.28, m: s > 7 ? 32 : 24, lip: 0.4 })), q.x / 1000, -1.6, q.y / 1000, r() * 6.28, (r() - 0.5) * 0.12));
    for (let i = 0; i < 3; i += 1) { const a = r() * 6.28; lone.push(at(join([shard(r, 0.8 + r() * 1.6)]), q.x / 1000 + Math.cos(a) * (s + 1.5), 0.1, q.y / 1000 + Math.sin(a) * (s + 1.5), r() * 6.28, (r() - 0.5) * 0.6)); }
  }
  
  
  const stood = [];
  for (const p of [...b.deep].sort((x, y) => y.r - x.r)) {
    const [x, z, s] = [p.x / 1000, p.y / 1000, p.r / 1000]; if (s < 7 || stood.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + s * 0.72)) continue; stood.push([x, z, s * 0.72]); const floors = Math.round(6 + s * 0.3 + r() * 4); tall.push({ x, z: z + s * 0.2, r: s * 0.66, h: floors * 3.4 });
    stumps.push(at(join(tower(r, { w: s * 1.3, d: s * 1.15, floors, H: 3.4, n: 2 + r() * 0.7, twist: (r() - 0.5) * 0.5, bite: r() < 0.7 ? 0.25 + r() * 0.35 : 0, hurt: r() * 6.28, m: 32 })), x, -1.6, z + s * 0.2, 0, (r() - 0.5) * 0.12));
  }
  
  const round = []; const put = (x, z, big, floors, m) => round.push(at(join(tower(r, { w: big, d: big * (0.8 + r() * 0.3), floors, n: 2 + r() * 0.7, twist: (r() - 0.5) * 0.7, bite: r() < 0.6 ? 0.2 + r() * 0.45 : 0, hurt: r() * 6.28, m })), x, -4, z, 0, (r() - 0.5) * 0.14));
  for (let z = -30; z < H - 40; z += 50) for (const s of [-1, 1]) { const out = 24 + r() * 14; put(s < 0 ? -out : W + out, z + r() * 14, 26 + r() * 10, 5 + Math.floor(r() * 9), 30); if (r() < 0.75) put(s < 0 ? -out - 52 : W + out + 52, z + r() * 30, 30 + r() * 12, 12 + Math.floor(r() * 12), 24); }
  for (let x = 10; x < W; x += 54) { put(x + r() * 12, -34 - r() * 14, 28 + r() * 8, 8 + Math.floor(r() * 10), 30); put(x + r() * 26, -100 - r() * 30, 34 + r() * 10, 16 + Math.floor(r() * 14), 22); }
  
  for (const list of [stumps, lone, round]) {
    const rows = new Map(); for (const g of list) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); const k = `${Math.floor(c.z / 110)},${Math.floor(c.x / 150)}`; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(g); }
    for (const part of rows.values()) { const mesh = own(new THREE.Mesh(merged(part), white)); mesh.castShadow = list !== lone; mesh.receiveShadow = true; }
  }
  coarse(false);
  group.userData.tall = tall;
  return group;
}


export function lampStone(r) {
  const geo = new THREE.OctahedronGeometry(r); const n = geo.attributes.normal; const c = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i += 1) c.fill(0.42 + 0.58 * Math.max(0, n.getY(i) * 0.5 - n.getX(i) * 0.6 + n.getZ(i) * 0.35), i * 3, i * 3 + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}

export function beaconTower() {
  return join([
    turned([[0, -1, 0], [0, 2.2, 0]], [[0, 8.2], [0.7, 7.4], [1, 5.6]], 0x4a463e, { seams: [0.5], around: 28 }),
    [0, 1, 2].map((i) => { const a = i * 2.094 + 0.52; const [c, s] = [Math.cos(a), Math.sin(a)]; return shell([[c * 6.4, 1.6, s * 6.4], [c * 3.1, 11, s * 3.1], [c * 3.9, 23, s * 3.9]], [[0, 0.7, 1.9], [0.45, 0.5, 1.3], [1, 0.16, 0.4]], { color: 0x5c564b, up: [c, 0, s], seams: [0.3, 0.62] }); }),
    turned([[0, 2, 0], [0, 19, 0]], [[0, 1.6], [0.5, 0.8], [1, 1.5]], 0x26241f, { seams: [0.3, 0.7] }), ball([0, 19.4, 0], 1.7, 0x26241f),
  ]);
}
