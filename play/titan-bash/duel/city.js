

import * as THREE from 'three';
import { Builder } from './machine.js';
import { LOOK, V, rgb, facadeTex, groundTex, plateAtlas, material, fadeTo, makeSky } from './look.js';

let sd = 11; const R = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 48271) % 2147483647) / 2147483647);
const PAINT = [0xff5a6e, 0x35c8f0, 0xffc845, 0xf2f2ff, 0x7a62ff];
const NEON = LOOK.neon, POW = { uPow: { value: 1.35 }, uGloss: { value: .5 } }, GLASS = { uWin: { value: 1 }, uGloss: { value: .75 } };

function neon(k, x, z, w, d, h, turn, c, how) {
  const t = (a, b) => [x + Math.cos(turn) * a + Math.sin(turn) * b, z - Math.sin(turn) * a + Math.cos(turn) * b], bar = (a, b, y, s) => { const [X, Z] = t(a, b); k.box({ p: [X, y, Z], s, r: [0, turn, 0], c, glow: 1, ch: 0 }); };
  if (how) { bar(w / 2, d / 2, h / 2, [.7, h, .7]); bar(-w / 2, -d / 2, h / 2, [.7, h, .7]); }
  else for (const s of [1, -1]) { bar(0, s * d / 2, h - .6, [w + .5, .6, .5]); bar(s * w / 2, 0, h - .6, [.5, .6, d + .5]); }
}


function block(b, x, z, w, d, h, turn, col, jag = 1) {
  b.at({ p: [x, 0, z], r: [0, turn, 0] });
  const hs = [0, 0, 0, 0].map(() => jag < 1 ? h * R(jag, 1) : h), P = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], rows = Math.max(1, Math.ceil(h / 14));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, L = i % 2 ? d : w, cols = Math.max(1, Math.round(L / 14)), pt = (s, t) => V(P[i][0] + (P[j][0] - P[i][0]) * s, (hs[i] + (hs[j] - hs[i]) * s) * t, P[i][1] + (P[j][1] - P[i][1]) * s);
    for (let a = 0; a < cols; a++) for (let r = 0; r < rows; r++) {
      const q = [[a / cols, r / rows], [(a + 1) / cols, r / rows], [(a + 1) / cols, (r + 1) / rows], [a / cols, (r + 1) / rows]], v = q.map(e => pt(...e));
      b.quad(...v, 0, col, 0, null, q.map((e, k) => [e[0] * Math.max(1, Math.round(L / 3.5)) / 8, v[k].y / 28]));
    }
  }
  const T = P.map((p, i) => V(p[0], hs[i], p[1])), u = [.01, .01], dk = col.map(c => c * .8);
  b.tri(T[0], T[1], T[2], u, u, u, dk, 0); b.tri(T[0], T[2], T[3], u, u, u, dk, 0);
  return Math.min(...hs);
}
const RUBBLE = [0x3b4270, 0x463f72, 0x36476e, 0x4c4468]; 
const clampTo = v => Math.min(1, Math.max(0, v));
const heap = (kit, x, z, w, n, size = 1) => { for (let k = 0; k < n; k++) kit.box({ p: [x + R(-w, w), R(.3, 1.6) * size, z + R(-w, w)], s: [R(2, 7) * size, R(1.5, 5) * size, R(2, 6) * size], r: [R(-.5, .5), R(0, 3), R(-.5, .5)], c: RUBBLE[Math.floor(R(0, 4))], cell: 0 }); };

export function buildCity(scene, bout) {
  sd = 11;
  const facade = facadeTex(), plates = plateAtlas('07'), F = bout.radius;
  const put = (geo, map, own, cast = true, parent = scene) => {
    const mat = material(map, null, { ...own }), o = new THREE.Mesh(geo, mat); parent.add(o);
    if (cast) { const s = new THREE.Mesh(geo, material(map, 'shadow')); s.renderOrder = 1; s.frustumCulled = false; parent.add(s); o.shadow = s; }
    return o;
  };
  
  const g = new Builder(false), gc = rgb(LOOK.ground), sz = 40; g.at({});
  for (let i = -11; i < 11; i++) for (let j = -11; j < 11; j++) {
    const x = i * sz, z = j * sz, c = gc.map(v => v * (1 - R(0, .14)));
    g.quad(V(x, 0, z + sz), V(x + sz, 0, z + sz), V(x + sz, 0, z), V(x, 0, z), 0, c, 0, null, [[x / 40, -(z + sz) / 40], [(x + sz) / 40, -(z + sz) / 40], [(x + sz) / 40, -z / 40], [x / 40, -z / 40]]);
  }
  const street = new THREE.Mesh(g.geometry(), material(groundTex(), 'street', { uGround: { value: 1 } })); street.renderOrder = .5; scene.add(street);

  
  const fades = [], far = new Builder(false), kit = new Builder(true);
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = i * 46 + R(-7, 7), z = j * 46 + R(-7, 7), r = Math.hypot(x, z); if (r < F + 26 || r > 300) continue;
    const w = R(18, 30), d = R(18, 30), h = r < 140 ? R(20, 48) : R(36, 130), turn = R(-.12, .12), col = rgb(LOOK.walls[Math.floor(R(0, 4))]), near = r < F + 72;
    const b = near ? new Builder(false) : far, top = block(b, x, z, w, d, h, turn, col);
    if (near) { const m = put(b.geometry(), facade, GLASS); fades.push({ m, x, z, h: Math.max(w, d) / 2 + 2, top: h }); }
    if (!near && R() < .42) neon(kit, x, z, w, d, h, turn, NEON[Math.floor(R(0, 4))], R() < .5);
    if (!near) { kit.box({ p: [x + R(-4, 4), top + 1.6, z + R(-4, 4)], s: [7, 3.2, 6], c: LOOK.stone, cell: 3 }); if (R() < .5) { kit.box({ p: [x - 6, top + 6, z + 5], s: [.5, 12, .5], c: LOOK.stone, cell: 0 }); kit.box({ p: [x - 6, top + 12.4, z + 5], s: [.9, .9, .9], c: 0xff5a7a, glow: 1, cell: 0 }); } }
  }
  put(far.geometry(), facade, GLASS);
  
  for (let k = 0; k < 7; k++) {
    const x = -120 + k * 40, z = F + 52;
    kit.box({ p: [x - 20, 6.5, z], s: [4, 13, 6], t: [1.2, 1.5], c: LOOK.stone, cell: 0 });
    kit.box({ p: [x, 14.2, z], s: [40, 1.8, 14], c: LOOK.stone, cell: 0 }); for (const s of [1, -1]) kit.box({ p: [x, 14.4, z + s * 7.1], s: [40, .4, .3], c: NEON[0], glow: 1, ch: 0 });
  }
  put(kit.geometry(), plates, POW);

  
  const towers = bout.towers.map(t => {
    R(34, 48); const h = t.top, col = rgb(LOOK.walls[t.id % 4]), W = t.h * 2, group = new THREE.Group(); group.position.set(t.x, 0, t.z); scene.add(group);
    const state = [0, 1, 2].map(stage => {
      const p = new THREE.Group(); group.add(p); p.visible = stage === t.stage; p.mats = [];
      const add = (b, map) => { const m = put(b.geometry(), map, map === facade ? GLASS : POW, true, p); p.mats.push(m.material, m.shadow.material); };
      const b = new Builder(false), k = new Builder(true);
      if (stage === 2) { block(b, 0, 0, W, W, h, 0, col); k.box({ p: [0, h + 1.2, 0], s: [W * .5, 2.4, W * .4], c: LOOK.stone, cell: 3 }); k.box({ p: [0, .6, 0], s: [W + 1.4, 1.2, W + 1.4], c: LOOK.stone, cell: 0 }); neon(k, 0, 0, W, W, h, 0, NEON[t.id % 4], t.id % 2); }
      if (stage === 1) { block(b, 0, 0, W, W, h * .55, 0, col, .55); heap(k, 0, 0, W * .62, 6, .7); }
      if (stage === 0) heap(k, 0, 0, W * .5, 12, .62);
      if (b.p.length) add(b, facade); add(k, plates); return p;
    });
    return { id: t.id, x: t.x, z: t.z, h: t.h + 1.5, top: h, state, stage: t.stage, drop: 0 };
  });

  
  const small = [], carGeo = PAINT.map(c => { const b = new Builder(true); b.box({ p: [0, .75, 0], s: [1.9, 1, 4.5], c, cell: 0 }); b.box({ p: [0, 1.55, 0], s: [1.7, .8, 2.4], t: [.85, .75], c: 0x2d343c, cell: 0 }); b.box({ p: [0, .8, -2.27], s: [1.6, .2, .06], c: 0xff3050, glow: 1, ch: 0 }); b.box({ p: [0, .8, 2.27], s: [1.6, .2, .06], c: 0xfff4dc, glow: 1, ch: 0 }); return b.geometry(); });
  const lampB = new Builder(true); lampB.box({ p: [0, 4.5, 0], s: [.35, 9, .35], c: 0x8a90c0, cell: 0 }); lampB.box({ p: [1.2, 9, 0], s: [2.8, .3, .5], c: 0x8a90c0, cell: 0 }); lampB.box({ p: [2, 8.8, 0], s: [1, .14, .4], c: 0xffedd0, cell: 0, glow: 1, ch: 0 });
  const lampGeo = lampB.geometry();
  const thing = (geo, x, z, turn, kind) => {
    if (bout.towers.some(t => Math.abs(x - t.x) < t.h + 3 && Math.abs(z - t.z) < t.h + 3)) return;
    const o = new THREE.Group(), mats = [material(plates, null, { ...POW }), material(plates, 'shadow')]; o.add(new THREE.Mesh(geo, mats[0])); const s = new THREE.Mesh(geo, mats[1]); s.renderOrder = 1; o.add(s); o.position.set(x, 0, z); o.rotation.y = turn; scene.add(o); small.push({ o, mats, x, z, turn, kind, down: 0, fade: 1 });
  };
  for (let k = 0; k < 30; k++) { const a = R(0, 6.28), r = R(14, F - 4); thing(carGeo[k % 5], Math.cos(a) * r, Math.sin(a) * r, R(0, 6.28), 'car'); }
  for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1; thing(lampGeo, s * 15, -66 + Math.floor(k / 2) * 22, s > 0 ? Math.PI : 0, 'lamp'); }

  
  const py = new Builder(true);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.28319, x = Math.cos(a) * (F + 3), z = Math.sin(a) * (F + 3); py.box({ p: [x, 1.5, z], s: [5, 3, 5], t: [.7, .7], c: LOOK.stone, cell: 0 }); py.box({ p: [x, 17, z], s: [2, 30, 2], t: [.5, .5], c: LOOK.stone, cell: 0 }); py.box({ p: [x, 32.6, z], s: [1.5, 1.6, 1.5], c: NEON[0], cell: 0, glow: 1 }); }
  put(py.geometry(), plates, POW);
  const curtain = new THREE.Mesh(new THREE.CylinderGeometry(F + 1, F + 1, 56, 72, 1, true).translate(0, 28, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { p: { value: V(0, 0, 0) }, t: { value: 0 } },
    vertexShader: 'varying vec3 w;varying vec2 q;void main(){w=position;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 p;uniform float t;varying vec3 w;varying vec2 q;float h(float n){return fract(sin(n)*43758.5);}void main(){float d=distance(w.xz,p.xz),a=smoothstep(26.,7.,d);if(a<.01)discard;float l=floor(q.x*420.),s=step(.55,h(l+floor(t*9.)))*(.4+.6*h(l*3.+floor(w.y*.8-t*14.)));gl_FragColor=vec4(vec3(.22,.95,.9)*a*(s*.35+.12+smoothstep(.06,.0,q.y)*.9)*(1.-q.y)*.6,1.);}',
  }));
  curtain.renderOrder = 4; scene.add(curtain);

  
  const ring = new Builder(true), rad = 230;
  for (let i = 0; i < 34; i++) {
    const a = .06 + i / 34 * 3.02; if (i === 21 || i === 22 || i === 27) continue;
    ring.box({ p: [Math.cos(a) * rad, Math.sin(a) * rad - 26, 0], s: [26, 22.5, 30], r: [0, 0, a], c: 0x9a92d8, cells: { f: i % 3 ? 1 : 3, b: 2 }, ch: 2 });
    if (i % 3 === 0) ring.box({ p: [Math.cos(a) * (rad - 17), Math.sin(a) * (rad - 17) - 26, 0], s: [3, 14, 14], r: [0, 0, a], c: NEON[0], glow: 1, ch: 1 });
  }
  const rg = ring.geometry(); rg.rotateY(.35); rg.translate(70, 0, -430); put(rg, plates, { uFogMax: { value: .55 }, uPow: { value: 1.3 } }, false);

  
  const lanes = Array.from({ length: 26 }, (_, i) => ({ y: 46 + (i % 5) * 9, off: R(-190, 190), v: (i % 2 ? 1 : -1) * R(16, 34), s: R(0, 640), x: i % 3 === 0, c: rgb(NEON[i % 4]) }));

  const sky = makeSky(); scene.add(sky);
  return {
    sky, towers, small,
    
    reset() { for (const t of towers) { t.stage = 2; t.drop = 0; t.state.forEach((p, i) => { p.visible = i === 2; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); }); } for (const q of small) { q.down = 0; q.o.position.set(q.x, 0, q.z); q.o.rotation.set(0, q.turn, 0); q.o.scale.set(1, 1, 1); } },
    fall(id, stage) { const t = towers[id]; if (t.stage > stage) { t.from = t.stage; t.stage = stage; t.drop = 1e-3; t.state[stage].visible = true; } },
    step(dt, time, bodies, beams, onSmall) {
      for (const l of lanes) { const a = ((l.s + time * l.v) % 640 + 640) % 640 - 320, o = l.off + Math.sign(l.off) * 90, p = l.x ? V(a, l.y, o) : V(o, l.y, a), q = p.clone(); q[l.x ? 'x' : 'z'] -= Math.sign(l.v) * 7; beams.add(p, q, 1.1, l.c, .8, .3); }
      for (const t of towers) if (t.drop > 0) { t.drop += dt; const p = t.state[t.from], k = Math.min(1, t.drop / .9); p.position.y = -k * k * (t.from === 2 ? t.top * .62 : t.top * .5); p.rotation.set(k * k * .1, 0, k * k * .13); if (k >= 1) { p.visible = false; for (let i = 0; i < 3; i++) if (i !== t.stage) t.state[i].visible = false; t.drop = 0; } }
      for (const q of small) {
        if (!q.down) { for (const b of bodies) if (b.y < 3 && Math.hypot(b.x - q.x, b.z - q.z) < (q.kind === 'car' ? 6.5 : 4.6)) { q.down = 1e-3; q.vx = (q.x - b.x) * 2.2 + b.vx * .5; q.vz = (q.z - b.z) * 2.2 + b.vz * .5; onSmall(q); } continue; }
        if (q.kind === 'car') for (const b of bodies) { if (b.y > 3) continue; 
          const p = q.o.position, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < 6.5) { p.x = b.x + dx / d * 6.5; p.z = b.z + dz / d * 6.5; }
        }
        if (q.down > 1.2) continue; q.down += dt; const k = Math.min(1, q.down / .8);
        if (q.kind === 'lamp') q.o.rotation.set(0, Math.atan2(-q.vz, q.vx), -k * k * 1.52, 'YXZ');
        else { const e = Math.max(0, 1.2 - q.down); q.o.position.x += q.vx * dt * e; q.o.position.z += q.vz * dt * e; q.o.position.y = Math.max(0, Math.sin(k * Math.PI) * Math.min(3.4, Math.hypot(q.vx, q.vz) * .12)); q.o.rotation.y += dt * 3 * e; q.o.scale.y = 1 - k * .45; }
      }
      sky.material.uniforms.t.value = time; curtain.material.uniforms.t.value = time; curtain.material.uniforms.p.value.set(bodies[0].x, 0, bodies[0].z);
    },
    
    clear(cam, targets, dt) {
      const k = 1 - Math.exp(-dt / .05);
      const blocked = (x, z, h, top) => targets.some(q => {
        let t0 = 0, t1 = 1; for (const [o, d, c] of [[cam.x, q.x - cam.x, x], [cam.z, q.z - cam.z, z]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o - c) > h) return false; continue; } let a = (c - h - o) / d, b = (c + h - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
        return t0 < t1 && t0 < .97 && Math.min(cam.y + (q.y - cam.y) * t0, cam.y + (q.y - cam.y) * t1) < top;
      });
      for (const f of fades) { const want = blocked(f.x, f.z, f.h, f.top) ? 0 : 1, u = f.m.material.uniforms.uFade; fadeTo(f.m.material, u.value + (want - u.value) * k); f.m.visible = u.value > .02; }
      for (const q of small) { 
        const p = q.o.position, l = Math.hypot(p.x - cam.x, p.z - cam.z), lamp = q.kind === 'lamp' && !q.down, near = clampTo((l - 24) / 10), want = lamp && blocked(p.x, p.z, 3.2, 10) ? 0 : near;
        q.fade += (want - q.fade) * k; for (const m of q.mats) fadeTo(m, q.fade); q.o.visible = q.fade > .02;
      }
      for (const t of towers) { const top = t.stage === 2 ? t.top + 3 : t.stage === 1 ? t.top * .55 : 0, want = blocked(t.x, t.z, t.h, top) ? .2 : 1; t.fade = (t.fade ?? 1) + (want - (t.fade ?? 1)) * k; for (const p of t.state) if (p.visible) p.mats.forEach((m, i) => { if (i % 2 === 0) fadeTo(m, m.uniforms.uWin.value ? t.fade : clampTo((t.fade - .25) / .75)); }); 
      }
    },
  };
}
