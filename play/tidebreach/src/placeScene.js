

import * as THREE from 'three';
import { FIELD_W, FIELD_H, TICKS } from './sim/data.js';
import { waveAt, sightOf } from './sim/fields.js';
import { join, shell, turned } from './armour.js';
import { placeOf } from './places.js';
import { bends, trample } from './trample.js';

const W = FIELD_W / 1000; const H = FIELD_H / 1000;
const ALARM = 0xffdf3a; 
const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const V = new THREE.Vector3(); const S = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);


function plant() {
  const pos = []; const col = []; const nor = []; const index = []; const n = 7; const low = new THREE.Color(0x2b3312); const tone = new THREE.Color();
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.4; const long = [1, 0.62, 0.84, 0.5, 0.93, 0.7, 0.42, 0.78, 0.56][i]; const out = 0.04 + 0.05 * (i % 4); const wide = 0.017 + 0.006 * (i % 3); const tip = new THREE.Color([0x96792c, 0x6c7630, 0x836628][i % 3]); const [cx, cz] = [Math.cos(a), Math.sin(a)]; const from = pos.length / 3;
    for (let j = 0; j <= n; j += 1) {
      const t = j / n; const lean = out * (0.35 + t) + 0.022 * Math.sin(t * 9 + i * 2); const turn = a + 1.2 * Math.sin(t * 3.5 + i); const w = wide * (0.35 + 1.5 * Math.sin(Math.min(1, t * 1.06) * Math.PI) ** 0.6) * (t === 1 ? 0.1 : 1); const y = long * t - (t > 0.8 ? (t - 0.8) * 0.35 * long : 0);
      tone.copy(low).lerp(tip, t ** 0.8); for (const e of [-1, 1]) { pos.push(cx * lean - Math.sin(turn) * w * e, y, cz * lean + Math.cos(turn) * w * e); nor.push(cx * 0.55, 0.75, cz * 0.55 + 0.25); col.push(tone.r * (1 + 0.12 * e), tone.g * (1 + 0.12 * e), tone.b); }
      if (j < n) { const k = from + j * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(index); return geo;
}
const WAVE_ROWS = [[-58, 0.1], [-44, 0.7], [-32, 2], [-22, 5], [-14, 9.6], [-7, 14], [-2, 16.4], [2, 17.2], [5.4, 15.8], [7.2, 13.2], [5.8, 10.6], [3.6, 7.4], [4, 4], [7.5, 1.7], [13, 0.9], [22, 0.15]]; 

function breaker(clock, tint) {
  const pos = []; const row = []; const index = []; const n = 220; const m = WAVE_ROWS.length;
  for (let i = 0; i <= n; i += 1) for (let j = 0; j < m; j += 1) { pos.push(WAVE_ROWS[j][0], WAVE_ROWS[j][1], -14 + (i / n) * (H + 28)); row.push(j / (m - 1)); }
  for (let i = 0; i < n; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = i * m + j; index.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('row', new THREE.Float32BufferAttribute(row, 1)); geo.setIndex(index);
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, toneMapped: false, fog: true }); 
  mat.customProgramCacheKey = () => 'breaker';
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock; s.uniforms.uTint = { value: new THREE.Vector3(...tint) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float row; varying float vRow; varying vec3 vOn; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRow = row; vOn = position; float z_ = position.z; float swell = 0.84 + 0.15 * sin(z_ * 0.06 + uTime * 0.8) + 0.11 * sin(z_ * 0.19 - uTime * 1.5) + 0.06 * sin(z_ * 0.53 + uTime * 2.3); transformed.y *= swell;
        float crest_ = smoothstep(2.0, 16.0, position.y); transformed.x += 4.5 * sin(z_ * 0.037 + uTime * 0.5) + 2.0 * sin(z_ * 0.13 + uTime) + crest_ * 1.8 * sin(z_ * 0.42 - uTime * 1.9) + (1.0 - crest_) * 2.2 * sin(z_ * 0.31 + row * 9.0);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vRow; varying vec3 vOn; uniform float uTime; uniform vec3 uTint;
      float h_(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float v_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h_(i), h_(i + vec2(1, 0)), f.x), mix(h_(i + vec2(0, 1)), h_(i + vec2(1, 1)), f.x), f.y); }
      float f_(vec2 p) { return v_(p) * 0.5 + v_(p * 2.1 + 7.1) * 0.27 + v_(p * 4.3 + 3.3) * 0.15 + v_(p * 8.9 + 1.7) * 0.08; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 on = vec2(vOn.z, vRow * 60.0); float face = smoothstep(0.50, 0.60, vRow); float back = smoothstep(0.42, 0.0, vRow);
      float streak = f_(vec2(on.x * 0.34, on.y * 0.10 + uTime * (face > 0.5 ? 1.9 : -0.8))); float fine = f_(on * vec2(0.9, 0.7) + vec2(0.0, uTime * 1.3)); float fold = 1.0 - abs(2.0 * v_(on * vec2(0.16, 0.22) + vec2(0.0, uTime * 0.5)) - 1.0);
      float lip = smoothstep(0.36, 0.45, vRow) * smoothstep(0.66, 0.52, vRow); float foot = smoothstep(0.74, 0.90, vRow);
      vec3 c = mix(vec3(0.010, 0.019, 0.017), vec3(0.060, 0.098, 0.082), smoothstep(0.12, 0.46, vRow)); c = mix(c, vec3(0.022, 0.044, 0.038), face * (1.0 - foot)); c += vec3(0.035, 0.050, 0.042) * smoothstep(0.80, 0.98, fold);
      float white = clamp(smoothstep(0.50, 0.74, streak * 0.75 + fine * 0.35 + 0.30 * lip + 0.34 * foot - 0.05) * (0.45 + 0.55 * max(lip, foot)) + 0.5 * smoothstep(0.60, 0.80, streak) * face, 0.0, 1.0);
      c = mix(c, vec3(0.29, 0.29, 0.255) * (0.62 + 0.62 * fine), white); diffuseColor.rgb = c * uTint;
      float torn = f_(vec2(on.x * 0.22, on.y * 0.3 - uTime * 0.7)); diffuseColor.a = smoothstep(0.0, 0.22, vRow - 0.16 * torn) * smoothstep(1.0, 0.86, vRow + 0.20 * (torn - 0.3));`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4; return mesh;
}

function arrows() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 20; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(34, 14); g.lineTo(88, 64); g.lineTo(34, 114); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.set(3, H / 20); return t;
}

function bolt() {
  const pos = []; const line = (x, y, z, to, w, forks) => { while (y > to) { const ny = Math.max(to, y - 3 - Math.random() * 7); const nx = ny === 0 ? 0 : x * 0.86 + (Math.random() - 0.5) * 13; const nz = z + (Math.random() - 0.5) * 4; for (const [a, b] of [[w, 0], [0, w]]) pos.push(x - a, y, z - b, x + a, y, z + b, nx + a, ny, nz + b, x - a, y, z - b, nx + a, ny, nz + b, nx - a, ny, nz - b); if (forks && Math.random() < 0.3) line(nx, ny, nz, ny - 25, w * 0.4, false); x = nx; y = ny; z = nz; } };
  line((Math.random() - 0.5) * 50, 170, -10, 0, 0.24, true); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}








export function createPlaceScene({ b, group, solid, fx, still, clock, light, guns, shake }) {
  const f = b.place; const { places } = b.danger; const look = placeOf(b); const bin = [];
  const own = (geo, mat) => { const m = new THREE.Mesh(geo, mat); bin.push(geo, mat); group.add(m); return m; };
  const flat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o });

  
  const disc = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2); const rim = new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2);
  const marks = Array.from({ length: f.r ? 6 : 0 }, () => { const o = { fill: own(disc, flat({ color: ALARM, opacity: 0.2 })), rim: own(rim, flat({ color: ALARM, opacity: 0.95 })) }; o.fill.renderOrder = 5; o.rim.renderOrder = 5; return o; });
  function aims(now) {
    marks.forEach((m, i) => {
      const s = b.danger.strikes[i]; m.fill.visible = m.rim.visible = !!s; if (!s) return;
      const p = Math.max(0, Math.min(1, 1 - (s.at - now) / f.warn)); const r = s.r / 1000;
      m.rim.position.set(s.x / 1000, 0.75, s.y / 1000); m.fill.position.set(s.x / 1000, 0.7, s.y / 1000); m.rim.scale.set(r, 1, r); const k = r * Math.sqrt(Math.max(0.01, p)) * 0.94; m.fill.scale.set(k, 1, k);
      m.fill.material.opacity = 0.16 + 0.22 * p;
    });
  }

  
  const flying = new Set();
  function shells(now) {
    for (const s of b.danger.strikes) {
      const key = s.at; if (flying.has(key)) continue; const to = { x: s.x / 1000, y: 1, z: s.y / 1000 }; const gun = guns.filter((g) => g.side === (b.danger.turn % 2)); if (!gun.length) return;
      const left = (s.at - now) / TICKS; if (left > fx.flight('mortar', Math.hypot(gun[0].x - to.x, gun[0].z - to.z))) continue;
      flying.add(key); gun.forEach((g, i) => fx.shot('mortar', g, { ...to, x: to.x + (i % 3 - 1) * 9, z: to.z + (i % 2 ? 7 : -6) }, 0xffe0a0, (v) => v.set(g.x, g.y, g.z)));
    }
  }

  
  const kelp = []; 
  const tread = (x, z, dt) => { for (const s of trample(kelp, x, z, dt)) { s.m.getMatrixAt(s.i, M); M.elements[5] = s.high + s.y; s.m.setMatrixAt(s.i, M); s.m.instanceMatrix.needsUpdate = true; } };
  if (f.beds) {
    const geo = plant(); const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); bin.push(geo, mat); mat.customProgramCacheKey = () => 'kelp';
    mat.onBeforeCompile = (s) => { s.uniforms.uTime = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 root = instanceMatrix[3].xyz; float bend = transformed.y * transformed.y; transformed.x += bend * (0.22 * sin(uTime * 0.7 + root.x * 0.05 + root.z * 0.03) + 0.07 * sin(uTime * 1.5 + root.x + transformed.y * 4.0)); transformed.z += bend * 0.10 * sin(uTime * 0.6 + root.z * 0.11); }'); };
    const grow = (list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, high, wide], i) => m.setMatrixAt(i, M.compose(V.set(x, -0.3, z), Q.setFromAxisAngle(UP, i * 1.9), S.set(wide, high, wide)))); m.computeBoundingSphere(); m.boundingSphere.radius += 8; m.receiveShadow = true; group.add(m); bin.push(m); return m; };
    for (const p of places) {
      const r = p.r / 1000; const n = Math.round(r * r * 0.34); const list = [];
      for (let i = 0; i < n; i += 1) { const a = i * 2.39996; const out = Math.sqrt((i + 0.5) / n); const d = out * (r - 1) + Math.sin(i * 7.7) * 1.1; const k = (i * 0.618) % 1; list.push([p.x / 1000 + Math.cos(a) * d, p.y / 1000 + Math.sin(a) * d, (5 + 15 * k * k) * (1.2 - 0.55 * out * out), 9 + 4 * ((i * 0.37) % 1)]); } 
      const m = grow(list); list.forEach(([x, z, high], i) => kelp.push({ ...bends(x, z, high), m, i, high })); const bed = own(disc, flat({ color: 0x10180a, opacity: 0.6, toneMapped: true, fog: true })); bed.position.set(p.x / 1000, 0.25, p.y / 1000); bed.scale.set(r + 1, 1, r + 1); bed.renderOrder = 0.6;
    }
    for (const side of [-1, 1]) for (let part = 0; part < 4; part += 1) { const list = []; for (let i = 0; i < 26; i += 1) { const k = (i * 0.618 + part * 0.29) % 1; list.push([side < 0 ? -2 - 11 * k : W + 2 + 11 * k, (part + i / 26) * (H / 4) + 4 * Math.sin(i * 5), 20 + 26 * ((i * 0.37 + part * 0.13) % 1), 24 + 12 * k]); } grow(list); }
    grow(Array.from({ length: 44 }, (_, i) => { const k = (i * 0.618) % 1; return [(i + 0.5) * (W / 44), -4 - 26 * k, 26 + 30 * ((i * 0.37) % 1), 28 + 14 * k]; }));
  }

  
  const throats = [];
  if (f.mouths) for (const p of places) {
    const list = []; const r = 6.4; for (let i = 0; i < 13; i += 1) { const a = (i / 13) * 6.283; const k = r * (0.96 + 0.12 * Math.sin(i * 5.1)); const h = 2 + 1.2 * Math.abs(Math.sin(i * 3.3)); list.push(shell([[Math.cos(a) * k * 1.5, -0.5, Math.sin(a) * k * 1.5], [Math.cos(a) * k * 1.12, h, Math.sin(a) * k * 1.12], [Math.cos(a) * k * 0.82, h * 0.5, Math.sin(a) * k * 0.82]], [[0, 2.2, 0.8], [0.5, 1.6, 1], [1, 1.2, 0.5]], { color: i % 3 ? 0x2a2220 : 0x453027 })); }
    const wall = new THREE.Mesh(join(list), solid); wall.position.set(p.x / 1000, 0, p.y / 1000); wall.castShadow = true; group.add(wall); bin.push(wall.geometry);
    const core = own(disc, flat({ color: 0xff5a14, opacity: 1 })); core.position.set(p.x / 1000, 0.6, p.y / 1000); core.scale.set(r, 1, r); core.renderOrder = 1; throats.push({ core, p, hot: 0 });
    fx.blaze({ x: p.x / 1000, y: 2, z: p.y / 1000, flame: 0, size: 3.2, rise: 12, rate: 2.4 });
  }
  function glow(dt, time, now) {
    for (const t of throats) {
      const s = b.danger.strikes.find((o) => o.x === t.p.x && o.y === t.p.y); const want = s ? 1 - 0.7 * ((s.at - now) / f.warn) : 0.12; t.hot += (want - t.hot) * (1 - Math.exp(-dt * 3));
      t.core.material.color.setHex(0xff5a14).multiplyScalar(0.45 + 2.4 * t.hot + (still ? 0 : 0.08 * Math.sin(time * 2.1 + t.p.x)));
      if (s && !still && Math.random() < dt * 16 * t.hot) fx.spark(t.p.x / 1000, 2, t.p.y / 1000, 2, 0xff9a40, 9 + 9 * t.hot, 0.3);
    }
  }

  
  let dust = 0; const clear = light.fog.density; const gust = [];
  if (f.reach) { const geo = new THREE.PlaneGeometry(1, 1); for (let i = 0; i < 90; i += 1) gust.push([Math.random(), Math.random(), Math.random()]); const mat = flat({ color: 0xfff6e6, opacity: 0.0, fog: false }); const m = new THREE.InstancedMesh(geo, mat, gust.length); m.frustumCulled = false; m.renderOrder = 8; group.add(m); bin.push(geo, mat); gust.mesh = m; }
  function storm(dt, time, now, camera, eye) {
    const coming = b.danger.from > now ? Math.max(0, 1 - (b.danger.from - now) / f.warn) * 0.35 : 0; const want = sightOf(b) < 100 ? 1 : coming; dust += (want - dust) * (1 - Math.exp(-dt * 1.4));
    light.fog.density = clear + (W > eye.far * 3.2 ? 0.0050 : 0.0036) * dust; 
 light.veil.value = Math.min(0.96, dust * 1.15); light.sun.intensity = look.sun[1] * (1 - 0.45 * dust);
    gust.mesh.visible = dust > 0.02 && !still; gust.mesh.material.opacity = 0.34 * dust; if (!gust.mesh.visible) return;
    const wide = eye.far * 2.2; gust.forEach(([a, c, k], i) => { const x = ((a + time * (0.32 + 0.2 * k)) % 1 - 0.5) * wide; M.compose(V.set(eye.x + x, 1 + c * 24, eye.z + (k - 0.62) * eye.far * 1.5), camera.quaternion, S.set(9 + 15 * k, 0.16 + 0.16 * c, 1)); gust.mesh.setMatrixAt(i, M); }); gust.mesh.instanceMatrix.needsUpdate = true;
  }

  
  let sea = null;
  if (f.pace) { const wave = breaker(clock, look.wall); group.add(wave); const way = arrows(); bin.push(wave.geometry, wave.material, way); const sign = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), flat({ color: ALARM, map: way, opacity: 0 })); sign.renderOrder = 5; sea = { wave, sign, way, hit: new Set() }; }
  function roll(time, now, part, eye) {
    const w = b.danger.wave; const x = waveAt(b); const { wave, sign, way, hit } = sea; wave.visible = x !== null;
    const on = !!w && x === null; sign.visible = on; if (on) { const wide = 54; sign.position.set(w.dir > 0 ? wide / 2 - 4 : W - wide / 2 + 4, 0.8, H / 2); sign.scale.set(wide * w.dir, 1, H); way.offset.x = still ? 0 : (-time * 0.9) % 1; sign.material.opacity = 0.35 + 0.5 * (1 - (w.at - now) / f.warn); }
    if (x === null) { hit.clear(); return; }
    const at = (x + w.dir * f.pace * (part - 1)) / 1000; const rise = Math.min(1, 0.25 + Math.abs(at - (w.dir > 0 ? 0 : W)) / 26); wave.position.x = at; wave.scale.set(w.dir, rise, 1); wave.rotation.y = 0;
    for (const k of b.rocks) if (!hit.has(k) && (at - k.x / 1000) * w.dir > -k.r / 1000) { hit.add(k); fx.splash(k.x / 1000, k.y / 1000, 20); }
    if (!still) for (let i = 0; i < 5; i += 1) fx.spray(at + w.dir * (4 + 8 * Math.random()), eye.z + (Math.random() - 0.7) * 160, 8 + 5 * Math.random());
  }

  
  const sky = { t: 1, mesh: null };
  function flash(dt) {
    if (!sky.mesh) return; sky.t += dt / 0.42; const on = sky.t < 1; sky.mesh.visible = on && !(sky.t > 0.34 && sky.t < 0.46); sky.mesh.material.opacity = Math.min(1, 1.6 * (1 - sky.t));
    light.dome.intensity = look.dome[2] * (1 + (still || !on ? 0 : 1.1 * (1 - sky.t)));
    if (!on) { sky.mesh.geometry.dispose(); group.remove(sky.mesh); sky.mesh = null; }
  }

  const HIT = {
    shells(x, z, r) { for (const [a, c, s] of [[0, 0, 1], [-0.5, 0.3, 0.7], [0.5, 0.25, 0.75], [0.1, -0.5, 0.7]]) { fx.blast(x + a * r, 2, z + c * r, 19 * s, 1); fx.splash(x + a * r + 3, z + c * r, 24 * s); } shake(x, z, 0.8); },
    vents(x, z, r) { for (let i = 0; i < 7; i += 1) fx.burn(x, 3 + i * 5, z, 5 + i * 0.7, 10 - i * 0.6, 1.1, i * 0.05); fx.shine(x, z, r * 2.6, 1.7, 1.2); fx.spark(x, 4, z, 40, 0xffa040, 30, 0.8); fx.blaze({ x, y: 2, z, life: 3, flame: 7, size: 6, rise: 16 }); shake(x, z, 0.5); },
    lightning(x, z, r) { if (sky.mesh) { sky.mesh.geometry.dispose(); group.remove(sky.mesh); } sky.t = 0; sky.mesh = new THREE.Mesh(bolt(), sky.mat ??= flat({ color: new THREE.Color(2.6, 3.1, 4.6), side: THREE.DoubleSide })); sky.mesh.frustumCulled = false; sky.mesh.renderOrder = 7; sky.mesh.position.set(x, 0, z); group.add(sky.mesh); fx.spark(x, 2, z, 30, 0xcfe0ff, 20, 0.5); fx.shine(x, z, r * 2, 0.8, 0.5); fx.blast(x, 1.5, z, 6, 0.8); shake(x, z, 0.35); },
    surge(x) { for (let z = 10; z < H; z += 34) fx.splash(x / 1, z, 26); },
  };
  return {
    tread,
    show(e) { if (e.kind === 'strike') HIT[e.what]?.(e.x / 1000, e.y / 1000, e.r / 1000); },
    
    draw(dt, time, part, camera, eye) {
      const now = b.tick + part;
      if (marks.length) aims(now); if (f.danger === 'shells') shells(now); if (throats.length) glow(dt, time, now); if (gust.mesh) storm(dt, time, now, camera, eye); if (sea) roll(time, now, part, eye); flash(dt);
    },
    dispose() { for (const o of bin) o.dispose(); sky.mat?.dispose(); if (sky.mesh) sky.mesh.geometry.dispose(); },
  };
}
