



import * as THREE from 'three';

const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const V = new THREE.Vector3(); const S = new THREE.Vector3(); const C = new THREE.Color(); const C2 = new THREE.Color();
const OUT = new THREE.Vector3(0, 0, 1); const UP = new THREE.Vector3(0, 1, 0); const SPIN = new THREE.Quaternion(); const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const any = (a, b) => a + Math.random() * (b - a);


const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')]; };
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const dot = (g, x, y, q, tone) => { g.fillStyle = tone; g.beginPath(); g.arc(x, y, Math.max(0.5, q), 0, 7); g.fill(); };


function clouds(seed, tone, { size = 128, tear = 1, soft = 0 } = {}) {
  const r = seeded(seed); r(); const G = 64; const grid = Float32Array.from({ length: G * G }, r); const N = size * 2; const out = new Uint8Array(N * N * 4);
  const vn = (x, y) => { const xi = Math.floor(x); const yi = Math.floor(y); const u = x - xi; const v = y - yi; const su = u * u * (3 - 2 * u); const sv = v * v * (3 - 2 * v); const at = (i, j) => grid[((yi + j) & 63) * G + ((xi + i) & 63)]; return (at(0, 0) * (1 - su) + at(1, 0) * su) * (1 - sv) + (at(0, 1) * (1 - su) + at(1, 1) * su) * sv; };
  const fbm = (x, y) => vn(x, y) * 0.48 + vn(x * 2.1 + 9, y * 2.1) * 0.27 + vn(x * 4.3, y * 4.3 + 5) * 0.16 * (1 - soft * 0.5) + vn(x * 8.7 + 3, y * 8.7) * 0.09 * (1 - soft) + soft * 0.085; const wide = soft ? 8 : 3; 
  for (let k = 0; k < 4; k += 1) {
    const [ox, oy] = [r() * 60, r() * 60]; const lean = r() * 6.28; const thick = new Float32Array(size * size);
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / size * 2 - 1; const v = (y + 0.5) / size * 2 - 1; const wx = fbm(u * 1.6 + ox, v * 1.6 + oy) - 0.5; const wy = fbm(u * 1.6 + ox + 31, v * 1.6 + oy) - 0.5;
      const q = Math.hypot(u + wx * 0.9 * tear + 0.12 * Math.cos(lean), v + wy * 0.9 * tear + 0.12 * Math.sin(lean)); const rim = Math.max(0, 1 - Math.hypot(u, v)) * 3.2; 
      const billow = 1 - Math.abs(2 * fbm(u * 2.4 + ox + wx * 1.4, v * 2.4 + oy + wy * 1.4) - 1); 
      thick[y * size + x] = Math.max(0, Math.min(1, (1.02 - q * 1.25) * 1.15 + (billow - 0.72) * 1.1 * tear)) * Math.min(1, rim);
    }
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const at = (i, j) => thick[Math.max(0, Math.min(size - 1, y + j)) * size + Math.max(0, Math.min(size - 1, x + i))]; const t = at(0, 0);
      const light = Math.max(0, Math.min(1, 0.42 + (at(wide, 0) - at(-wide, 0)) * (soft ? 0.5 : 1.1) + (at(0, -wide) - at(0, wide)) * (soft ? 0.75 : 1.5))); 
      const c = tone(t, light); const i = ((y + (k >> 1) * size) * N + x + (k & 1) * size) * 4; for (let j = 0; j < 3; j += 1) out[i + j] = Math.max(0, Math.min(255, c[j] * 255)); out[i + 3] = t * 255;
    }
  }
  const map = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}
const ramp = (list) => (t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i += 1; const [a, x] = list[i]; const [b, y] = list[i + 1]; const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return x.map((v, n) => v + (y[n] - v) * k); };
const HOT = ramp([[0, [0.55, 0.14, 0.02]], [0.25, [0.86, 0.33, 0.04]], [0.5, [1, 0.58, 0.12]], [0.78, [1, 0.84, 0.42]], [1, [1, 0.97, 0.86]]]);

function pool() { const [cv, g] = canvas(64, 64); const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.3, 'rgba(255,255,255,.42)'); l.addColorStop(0.65, 'rgba(255,255,255,.1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return cv; }

function jets() {
  const [cv, g] = canvas(192, 320); const r = seeded(5); r();
  for (let i = 0; i < 46; i += 1) {
    const lean = (r() - 0.5) * 2; const high = 310 * (1 - Math.abs(lean) * 0.62) * (0.45 + r() * 0.52); const x = 96 + lean * 16; const tip = 96 + lean * 58; const w = 3 + r() * 5;
    g.fillStyle = i < 16 ? '#b3aa9a' : '#ffffff'; g.beginPath(); g.moveTo(x - w, 320); g.quadraticCurveTo(x - w * 0.4, 320 - high * 0.6, tip, 320 - high); g.quadraticCurveTo(x + w * 0.8, 320 - high * 0.55, x + w, 320); g.fill();
    dot(g, tip, 320 - high, 2 + r() * 3, '#ffffff');
  }
  for (let i = 0; i < 60; i += 1) { const y = r(); dot(g, 96 + (r() - 0.5) * (70 + y * 90), 8 + y * 290, 1.5 + r() * 3.6, '#ffffff'); }
  for (let i = 0; i < 12; i += 1) dot(g, 50 + r() * 92, 316 - r() * 10, 8 + r() * 11, '#ffffff');
  return cv;
}

function ribbon() {
  const [cv, g] = canvas(256, 128); const r = seeded(23); r();
  for (const [tone, wide] of [['#b5ab9b', 1], ['#ffffff', 0.76]]) {
    g.fillStyle = tone; g.beginPath(); const n = 26;
    for (let i = 0; i <= n; i += 1) { const p = i / n; const y = 64 - (18 + r() * 42) * wide * Math.min(1, 0.55 + Math.sin(p * 3.14) * 1.1); g.lineTo(6 + p * 244, y); }
    for (let i = n; i >= 0; i -= 1) { const p = i / n; const y = 64 + (18 + r() * 42) * wide * Math.min(1, 0.55 + Math.sin(p * 3.14) * 1.1); g.lineTo(6 + p * 244, y); }
    g.fill();
  }
  for (let i = 0; i < 26; i += 1) dot(g, 12 + r() * 232, r() < 0.5 ? 4 + r() * 16 : 108 + r() * 16, 1.5 + r() * 3.5, '#ffffff');
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i += 1) { g.beginPath(); g.ellipse(24 + r() * 208, 40 + r() * 48, 5 + r() * 13, 1.5 + r() * 3.5, 0, 0, 7); g.fill(); }
  return cv;
}

function patch() {
  const [cv, g] = canvas(128, 128); const r = seeded(7); r();
  for (const [tone, grow] of [['#b5ab9b', 3], ['#ffffff', 0]]) { const q = seeded(91); for (let i = 0; i < 22; i += 1) { const a = q() * 6.28; const d = Math.sqrt(q()) * 38; dot(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.8, 5 + q() * 10 + grow, tone); } }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i += 1) { const a = r() * 6.28; const d = Math.sqrt(r()) * 30; g.beginPath(); g.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 5 + r() * 6, 2 + r() * 3, r() * 3, 0, 7); g.fill(); }
  return cv;
}


function pieces(cv, geo, n, order, { cloud = false, glow = false, edge = 0.62 } = {}) {
  
  if (!cloud && !glow) { const g = cv.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgba(255,255,255,0.004)'; g.fillRect(0, 0, cv.width, cv.height); }
  const map = cloud ? cv : new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); fade.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aFade', fade);
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, alphaTest: glow ? 0 : 0.03, forceSinglePass: true, ...(glow ? { blending: THREE.AdditiveBlending, fog: false } : {}) });
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFade; varying float vFade;').replace('#include <begin_vertex>', cloud ? '#include <begin_vertex>\nfloat kind = floor(aFade / 2.0); vFade = aFade - kind * 2.0; vMapUv = (vMapUv * 0.97 + 0.015 + vec2(mod(kind, 2.0), floor(kind / 2.0))) * 0.5;' : '#include <begin_vertex>\nvFade = aFade;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', cloud ? '#include <map_fragment>\ndiffuseColor.a = smoothstep(1.0 - vFade, ' + (1 + edge).toFixed(2) + ' - vFade, diffuseColor.a) * min(1.0, vFade * 2.0);' : '#include <map_fragment>\ndiffuseColor.a *= vFade;'); }; 
  mat.customProgramCacheKey = () => (cloud ? `cloud${edge}` : 'piece');
  const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.setColorAt(0, C.set(0xffffff)); mesh.count = 0;
  return { mesh, max: n, list: [], put(i, color, alpha) { mesh.setMatrixAt(i, M); mesh.setColorAt(i, color); fade.array[i] = alpha; }, done(i) { mesh.count = i; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; fade.needsUpdate = true; } };
}

function flame() {
  const geo = new THREE.LatheGeometry([[0.02, 0], [0.13, 0.08], [0.19, 0.24], [0.17, 0.42], [0.1, 0.7], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(Math.PI / 2);
  const p = geo.attributes.position; const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) C.set(0xfffbe2).lerp(C2.set(0xff9a1f), Math.max(0, p.getZ(i) * 1.25 - 0.35)).toArray(c, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}



const JET = new THREE.Color(1.15, 0.5, 0.2);
const LOOK = { carbine: [0.3, 17, 300, 4, 7], repeater: [0.32, 19, 330, 4.2, 7], cannon: [0.75, 18, 240, 8.5, 12], lance: [0.7, 9, 150, 5, 11], mortar: [1.3, 6, 105, 11, 18] };

const DARK = 0x16130f; const PALE = 0x51493f; const LIT = 0x8a4a1c;
let FOAM = 0x3a2e21; let TRACK = 0x120e0a; let DUST = 0x5a4936; 


export function createEffects(scene, { still, seen }) {
  const flat = () => new THREE.PlaneGeometry(2, 2);
  const smoke = pieces(clouds(3, (t, l) => { const v = 0.34 + 0.62 * l; return [v, v * 0.985, v * 0.96]; }, { tear: 0.62, soft: 1 }), flat(), 700, 5, { cloud: true, edge: 1.05 });
  const fire = pieces(clouds(17, (t, l) => HOT(t * 0.95 + (l - 0.42) * 0.55), { tear: 1.35 }), flat(), 300, 6, { cloud: true });
  const light = pieces(pool(), flat(), 160, 1, { glow: true });
  const foam = pieces(patch(), flat(), 260, 1);
  const wake = pieces(ribbon(), new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 1100, 1);
  const jet = pieces(jets(), new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), 220, 4);
  const solid = (geo, n, o) => { const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false, ...o }), n); mesh.count = 0; mesh.frustumCulled = false; mesh.setColorAt(0, C.set(0xffffff)); return { mesh, max: n, list: [], done(i) { mesh.count = i; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } }; };
  const tracers = solid(new THREE.CylinderGeometry(0.12, 0.5, 1, 6).rotateX(Math.PI / 2), 260);
  const sparks = solid(new THREE.IcosahedronGeometry(1, 0), 520);
  const flames = solid(flame(), 120, { vertexColors: true });
  const scraps = solid(new THREE.BoxGeometry(1, 0.28, 0.62), 220); let now = [];
  const all = [light, smoke, fire, foam, wake, jet, tracers, sparks, flames, scraps]; scene.add(...all.map((k) => k.mesh));
  let burning = []; let amount = 1;

  const some = (n) => { const m = n * amount * (still ? 0.35 : 1); return Math.floor(m) + (Math.random() < m % 1 ? 1 : 0); };
  const add = (k, o) => { if (k.list.length < k.max) k.list.push(o); };
  function spark(x, y, z, n, color, power, size) {
    for (let i = some(n); i > 0; i -= 1) { const a = any(0, 6.28); const p = power * any(0.4, 1.4); add(sparks, { x, y, z, vx: Math.cos(a) * p, vy: p * any(0.8, 1.8), vz: Math.sin(a) * p, t: 0, life: any(0.35, 0.8), size: size * any(0.4, 1.3), color }); }
  }
  
  function scrap(x, y, z, n, color, power, size, way = null) {
    for (let i = some(n); i > 0; i -= 1) { const a = way === null ? any(0, 6.28) : way + any(-0.5, 0.5); const p = power * any(0.5, 1.3); add(scraps, { x, y, z, vx: Math.cos(a) * p, vy: p * any(0.7, 1.5), vz: Math.sin(a) * p, t: 0, life: any(1.3, 2.4), size: size * any(0.6, 1.35), color, axis: new THREE.Vector3(any(-1, 1), any(-1, 1), any(-1, 1)).normalize(), turn: any(0, 6.28), spin: any(7, 18) }); }
  }
  
  function gust(x, z, r, n = 9) {
    if (still || !seen(x, z)) return;
    for (let i = 0, m = Math.max(4, some(n)); i < m; i += 1) { const a = (i + Math.random()) / m * 6.28; const s = any(8, 15); add(smoke, { x: x + Math.cos(a) * r, y: 1, z: z + Math.sin(a) * r, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: any(0.5, 2), t: 0, life: any(0.5, 0.95), size: any(1.1, 2) + r * 0.08, turn: any(-0.7, 0.7), flip: Math.random() < 0.5 ? -1 : 1, from: DUST, to: DUST, kind: Math.floor(Math.random() * 4) }); }
  }
  
  const flare = (x, y, z, dir, long, thin) => { if (now.length < 60) now.push([x, y, z, dir, long * any(0.8, 1.2), thin]); };
  
  const beam = (a, to, thin, life, color) => { const dir = new THREE.Vector3(to.x - a.x, to.y - a.y, to.z - a.z); const long = dir.length(); add(flames, { gun: (v) => v.set(a.x, a.y, a.z), dir: dir.normalize(), t: 0, life, long, thin, color }); };
  
  function slash(x, y, z, way) {
    const [sx, sz] = [Math.cos(way), -Math.sin(way)]; const s = Math.random() < 0.5 ? -1 : 1;
    for (const k of [-1, 0, 1]) add(flames, { gun: (v) => v.set(x - sx * s * 4 + Math.sin(way) * k * 1.3, y + 4.5 + k * 0.5, z - sz * s * 4 + Math.cos(way) * k * 1.3), dir: new THREE.Vector3(sx * s * 8, -6, sz * s * 8).normalize(), t: -0.03 * (k + 1), life: 0.17, long: 10, thin: 2.1 });
  }
  
  const smoulder = (x, y, z, size, rise, life = 2.6, from = DARK) => add(smoke, { x: x + any(-0.35, 0.35) * size, y, z: z + any(-0.35, 0.35) * size, vx: any(0.4, 2.2), vy: rise * any(0.8, 1.2), t: 0, life: life * any(0.75, 1.2), size: size * any(0.7, 1.15), turn: any(-0.7, 0.7), flip: Math.random() < 0.5 ? -1 : 1, from, kind: Math.floor(Math.random() * 4) });
  const burn = (x, y, z, wide, size, life, wait = 0) => add(fire, { x: x + any(-1, 1) * wide, y: y + any(-0.5, 0.9) * wide, z: z + any(-0.6, 1) * wide, vy: any(2, 6), t: -wait, life: life * any(0.7, 1.2), size: size * any(0.6, 1.15), turn: any(-3, 3), flip: Math.random() < 0.5 ? -1 : 1, kind: Math.floor(Math.random() * 4) });
  
  const shine = (x, z, size, power, life) => add(light, { x, z, size, power, t: 0, life });
  const settle = (x, z, n, size, life = 1.6) => { for (let i = some(n); i > 0; i -= 1) add(foam, { x: x + any(-0.5, 0.5) * size, z: z + any(-0.5, 0.5) * size, t: 0, life: life * any(0.7, 1.3), size: size * any(0.6, 1.2), spin: any(0, 6.28) }); };
  
  function splash(x, z, high) {
    add(jet, { x, z, t: 0, life: 0.75 + high * 0.045, high: high * any(0.85, 1.2), wide: high * any(0.42, 0.55), flip: Math.random() < 0.5 ? -1 : 1 });
    if (high > 6) add(jet, { x: x + any(-1, 1), z: z + 0.8, t: 0, life: 0.4 + high * 0.04, high: high * 0.55, wide: high * 0.75, flip: -1 });
    spark(x, 1, z, 3 + high * 0.7, FOAM, 5 + high * 0.75, 0.2 + high * 0.02); settle(x, z, 2, high * 0.3);
  }
  
  function blast(x, y, z, size, smokeFor = 0.7) {
    const z1 = z + size * 0.2; 
    for (let i = 0, n = Math.max(3, some(5 + size * 0.4)); i < n; i += 1) burn(x, y + size * 0.15, z1, size * 0.32, size * 0.46, 0.6 + size * 0.025, i > n * 0.6 ? any(0, 0.14) : 0);
    if (y < 14) shine(x, z, size * 2.6, 1.5, 0.45 + size * 0.02);
    spark(x, y, z1, 5 + size * 0.8, 0xffc070, 9 + size, 0.22 + size * 0.018);
    scrap(x, y, z1, size * 0.22, 0x2c2822, 8 + size * 0.7, 0.5 + size * 0.05);
    burning.push({ x, y: y + size * 0.25, z, t: -0.12, life: smokeFor, rate: 10, last: 3.2, size: size * 0.36, rise: 8 + size * 0.35, due: 0, flame: 0 });
  }
  
  const blaze = (o) => { const k = { t: 0, life: Infinity, rate: 4.4, size: 3.8, rise: 9, due: 0, lick: 0, flame: 3, last: 3.6, ...o }; burning.push(k); return k; };

  
  function shot(weapon, a, to, color, gun) {
    const [thick, long, speed, tongue, high] = LOOK[weapon]; const light = weapon === 'carbine' || weapon === 'repeater';
    let wet = false;
    
    if (light && to.y < 12) { wet = Math.random() < 0.4; if (wet) { const s = any(0, 6.28); const d = any(5, 10); to = { x: to.x + Math.cos(s) * d, y: 0, z: to.z + Math.sin(s) * d }; } else to = { x: to.x + any(-1.5, 1.5), y: to.y, z: to.z + any(-1.5, 1.5) }; }
    const far = Math.hypot(to.x - a.x, to.y - a.y, to.z - a.z) || 1; const arc = weapon === 'mortar' ? far * 0.35 : 0;
    add(tracers, { a, to, t: 0, life: far / speed, thick, long: Math.min(long, far * 0.6), arc, weapon, wet, high, color: C.set(color).lerp(C2.set(0xffffff), 0.25).getHex() });
    add(flames, { gun, dir: new THREE.Vector3(to.x - a.x, to.y - a.y + arc * 4, to.z - a.z).normalize(), t: 0, life: 0.12, long: tongue * any(0.8, 1.2) });
    if (!seen(a.x, a.z)) return;
    const side = Math.atan2(to.z - a.z, to.x - a.x) + 1.6; 
    if (weapon !== 'lance' && (!light || Math.random() < 0.6)) { const back = Math.min(far, { carbine: 5, repeater: 5, cannon: 11, mortar: 14 }[weapon]) / far; scrap(a.x - (to.x - a.x) * back, Math.max(2, a.y - (light ? 0 : 1)), a.z - (to.z - a.z) * back, 1, 0xc99a3c, light ? 6 : 8, light ? 0.55 : 1.3, side); }
    if (a.y < 24) shine(a.x + (to.x - a.x) / far * 4, a.z + (to.z - a.z) / far * 4, tongue * 2.2, light ? 0.5 : 1.1, 0.14);
    if (!light) { for (let i = some(3); i > 0; i -= 1) smoulder(a.x, a.y, a.z, tongue * 0.22, 3, 0.9, 0x6b645a); }
  }
  function strike(s) {
    const { x, y, z } = s.to;
    if (s.wet) splash(x, z, s.high);
    else if (s.weapon === 'mortar') { blast(x, 1.5, z, 10, 0.9); splash(x + any(-3, 3), z - 1, s.high); splash(x + any(-7, 7), z + any(-4, 5), s.high * 0.6); }
    else if (s.weapon === 'cannon' || s.weapon === 'lance') { blast(x, y - 1, z, 7.5, 0.6); if (y < 12 && s.weapon === 'cannon') splash(x + any(4, 7) * (Math.random() < 0.5 ? -1 : 1), z + any(0, 4), s.high); }
    else { spark(x, y, z + 1, 3, 0xfff0c0, 8, 0.28); if (Math.random() < 0.4) burn(x, y, z + 2.5, 0.4, 1.1, 0.2); }
  }
  
  const trail = (x0, z0, x1, z1, w, life = 2.1) => { const dx = x1 - x0; const dz = z1 - z0; add(wake, { x: (x0 + x1) / 2 + any(-0.15, 0.15) * w, z: (z0 + z1) / 2 + any(-0.15, 0.15) * w, yaw: Math.atan2(-dz, dx), long: Math.hypot(dx, dz) * 2.2, w: w * any(0.6, 0.95), t: 0, life: life * any(2.2, 3), side: Math.random() < 0.5 ? -1 : 1 }); };
  
  const spray = (x, z, high) => { if (Math.random() < 0.6) return; add(jet, { x, z, t: 0.04, life: 0.34, high: high * any(0.7, 1.2), wide: high * any(0.8, 1.2), flip: Math.random() < 0.5 ? -1 : 1 }); spark(x, 0.6, z, 1.5, FOAM, 5, 0.22); };

  function each(k, dt, draw) { let i = 0; k.list = k.list.filter((s) => { s.t += dt; if (s.t >= s.life) return false; if (s.t >= 0) { draw(s, s.t / s.life, i); i += 1; } return true; }); k.done(i); }
  const facing = (s, camera) => Q.copy(camera.quaternion).multiply(SPIN.setFromAxisAngle(OUT, s.turn));

  const NEAR = new THREE.Vector3(); 
  
  function draw(dt, camera, sea = 0) {
    NEAR.set(0, 0, 1).applyQuaternion(camera.quaternion);
    if (sea > 0) {
      burning = burning.filter((e) => { if (e.y >= sea) return true; if (e.t > 0) for (let i = 0; i < 3; i += 1) smoulder(e.x, sea + 1, e.z, 3, 6, 1.5, 0x8d8a80); return false; });
      for (const k of [fire, smoke, sparks]) k.list = k.list.filter((s) => s.y >= sea);
    }
    burning = burning.filter((e) => {
      e.t += dt; if (e.t > e.life) return false; if (e.t < 0 || !seen(e.x, e.z)) return true;
      const low = e.life === Infinity ? 1 : Math.max(0.35, 1 - e.t / e.life);
      e.due += dt * e.rate * (still ? 0.4 : 1) * Math.max(0.5, amount) * (e.flame ? 0.5 + low * 0.5 : 1);
      while (e.due > 1) { e.due -= 1; smoulder(e.x, e.y + e.size * 0.5, e.z, e.size, e.rise, e.last || 2.7); }
      if (e.flame) { e.lick += dt * 8 * (still ? 0.4 : 1) * Math.max(0.5, amount); while (e.lick > 1) { e.lick -= 1; burn(e.x, e.y, e.z + e.flame * 0.5, e.flame * 0.55, e.flame * 0.95 * low, 0.6); if (Math.random() < 0.5 && e.y < 14) shine(e.x, e.z + 1, e.flame * 5.5 * any(0.9, 1.1), 0.34 * low, 0.5); } }
      return true;
    });
    let hits = null;
    let i = 0;
    tracers.list = tracers.list.filter((s) => {
      s.t += dt; const p = s.t / s.life; if (p >= 1) { (hits ||= []).push(s); return false; }
      const at = (q, v) => v.set(s.a.x + (s.to.x - s.a.x) * q, s.a.y + (s.to.y - s.a.y) * q + s.arc * 4 * q * (1 - q), s.a.z + (s.to.z - s.a.z) * q);
      at(Math.min(1, p + 0.02), S).sub(at(p, V)).normalize(); Q.setFromUnitVectors(OUT, S);
      M.compose(V, Q, S.set(s.thick, s.thick, s.long)); tracers.mesh.setMatrixAt(i, M); tracers.mesh.setColorAt(i, C.set(s.color).multiplyScalar(4)); i += 1;
      if (s.weapon === 'lance' && Math.random() < dt * 45) smoulder(V.x, V.y, V.z, 0.9, 0.6, 0.8, 0x8a857a);
      return true;
    });
    tracers.done(i);
    if (hits) for (const s of hits) if (seen(s.to.x, s.to.z)) strike(s);
    each(flames, dt, (s, p, n) => { const k = p < 0.7 ? 1 : 1 - (p - 0.7) * 2; M.compose(s.gun(V), Q.setFromUnitVectors(OUT, s.dir), S.set((s.thin ?? s.long) * k, (s.thin ?? s.long) * k, s.long * k)); flames.mesh.setMatrixAt(n, M); flames.mesh.setColorAt(n, s.color ? C.set(s.color).multiplyScalar(1.6) : C.setScalar(3)); });
    if (now.length) { let n = flames.mesh.count; for (const [x, y, z, dir, long, thin] of now) if (n < flames.max) { M.compose(V.set(x, y, z), Q.setFromUnitVectors(OUT, dir), S.set(thin, thin, long)); flames.mesh.setMatrixAt(n, M); flames.mesh.setColorAt(n, C.copy(JET)); n += 1; } now = []; flames.done(n); }
    each(scraps, dt, (s, p, n) => {
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 30 * dt; if (s.y < 0.3) { s.y = 0.3; const hard = s.vy < -7; s.vy = hard ? -s.vy * 0.3 : 0; s.vx *= hard ? 0.5 : 0; s.vz *= hard ? 0.5 : 0; s.spin *= hard ? 0.5 : 0; }
      s.turn += s.spin * dt; M.compose(V.set(s.x, s.y, s.z), Q.setFromAxisAngle(s.axis, s.turn), S.setScalar(s.size * Math.min(1, (1 - p) * 5))); scraps.mesh.setMatrixAt(n, M); scraps.mesh.setColorAt(n, C.set(s.color).multiplyScalar(0.72 + 0.4 * Math.sin(s.turn))); 
    });
    each(sparks, dt, (s, p, n) => { s.x += s.vx * dt; s.y = Math.max(0.2, s.y + s.vy * dt); s.z += s.vz * dt; s.vy -= 34 * dt; M.compose(V.set(s.x, s.y, s.z), Q.identity(), S.setScalar(s.size * (1 - p * p))); sparks.mesh.setMatrixAt(n, M); sparks.mesh.setColorAt(n, C.set(s.color).multiplyScalar(s.color === FOAM ? 1 : 3)); });
    each(smoke, dt, (s, p, n) => {
      s.x += s.vx * dt; s.y += s.vy * dt * (1 - p * 0.55); if (s.vz) { s.z += s.vz * dt; const slow = Math.exp(-dt * 3.2); s.vx *= slow; s.vz *= slow; }
      const k = s.size * (0.75 + 1.15 * Math.sqrt(p)) * Math.min(1, 0.5 + p * 8) * 1.7; M.compose(V.set(s.x, s.y, s.z), facing(s, camera), S.set(k * s.flip, k, k));
      C.set(s.from); if (s.from === DARK && p < 0.12) C.lerp(C2.set(LIT), 1 - p / 0.12); smoke.put(n, C.lerp(C2.set(s.to ?? PALE), Math.min(1, p * 1.15)), s.kind * 2 + Math.min(1, 1.12 - p * p * 1.05));
    });
    each(fire, dt, (s, p, n) => {
      s.y += s.vy * dt; const k = s.size * 1.35 * (p < 0.18 ? 0.55 + p * 2.5 : 1.0 + (p - 0.18) * 0.35); M.compose(V.set(s.x, s.y, s.z).addScaledVector(NEAR, 6), facing(s, camera), S.set(k * s.flip, k, k));
      fire.put(n, C.set(0xffffff).lerp(C2.set(p > 0.7 ? 0x6a2a10 : 0xff8440), Math.max(0, (p - 0.3) / 0.7)).multiplyScalar(2.1 - p * 1.1), s.kind * 2 + Math.max(0.02, Math.min(1, 1.15 - p * 0.95)));
    });
    each(light, dt, (s, p, n) => { M.compose(V.set(s.x, 0.5, s.z), FLAT, S.setScalar(s.size)); const k = s.power * (p < 0.15 ? p / 0.15 : (1 - (p - 0.15) / 0.85) ** 1.6); light.put(n, C.set(0xff8a34).multiplyScalar(k * 0.55), 1); });
    each(foam, dt, (s, p, n) => { M.compose(V.set(s.x, 0.22, s.z), Q.copy(FLAT).multiply(SPIN.setFromAxisAngle(OUT, s.spin)), S.setScalar(s.size * (0.7 + p * 1.1))); foam.put(n, C.set(FOAM), p < 0.4 ? 1 : (1 - p) / 0.6); });
    each(wake, dt, (s, p, n) => { M.compose(V.set(s.x, 0.26, s.z), Q.setFromAxisAngle(UP, s.yaw), S.set(s.long, 1, s.w * (0.8 + p * 0.75) * s.side)); wake.put(n, C.set(TRACK), 0.62 * (p < 0.45 ? 1 : (1 - p) / 0.55)); });
    each(jet, dt, (s, p, n) => { const up = p < 0.22 ? Math.sqrt(p / 0.22) : 1 - ((p - 0.22) / 0.78) ** 2 * 0.55; M.compose(V.set(s.x, -0.1, s.z), Q.identity(), S.set(s.wide * (0.75 + p * 0.5) * s.flip, s.high * up, 1)); jet.put(n, C.set(FOAM), p < 0.6 ? 1 : (1 - p) / 0.4); });
  }
  return {
    scrap, gust, flare, beam, slash, shot, blast, splash, blaze, trail, spray, spark, smoulder, settle, burn, shine, draw, flight: (weapon, far) => far / LOOK[weapon][2],
    ground(foam1, track) { FOAM = foam1; TRACK = track; DUST = C.set(foam1).lerp(C2.set(0xb8a88c), 0.3).getHex(); },
    clear() { for (const k of all) { k.list = []; k.mesh.count = 0; } burning = []; },
    set amount(v) { amount = v; },
  };
}
