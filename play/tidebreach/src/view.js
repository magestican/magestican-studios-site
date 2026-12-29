

import * as THREE from 'three';
import { FIELD_W, FIELD_H, BEACON_R, BEACON_FULL, CHASSIS, LANDING_R } from './sim/data.js';
import { alive, unitById } from './sim/battle.js';
import { HOUSES } from './machines.js';
import { machineKit, createMachine } from './machineRig.js';
import { beaconTower, lampStone } from './cityField.js';
import { buildField, SKY, HAZE } from './seaField.js';
import { createEffects } from './effects.js';
import { createWarMap } from './warMap.js';
import { createPicture, skyFor } from './picture.js';
import { iron, WEATHER } from './surfaces.js';

const W = FIELD_W / 1000;
const H = FIELD_H / 1000;
const NEUTRAL = 0xa39c8a; 

const pitchFor = (far) => 0.38 + 0.36 * Math.max(0, Math.min(1, (far - 125) / 210));
const LOW = 0.13; 
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const C = new THREE.Color();


const chance = (seed) => { let s = seed | 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; };

export function createView(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; 
  const picture = createPicture(renderer);
  let fine = { pixelRatio: 2, effects: 1, shadows: true, picture: 2 };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.FogExp2(HAZE, 0.0017); scene.environment = skyFor(renderer, WEATHER).texture;
  const camera = new THREE.PerspectiveCamera(46, 1, 4, 2400);
  const eye = { x: W / 2, z: H * 0.8, far: 170, tx: W / 2, tz: H * 0.8, tfar: 170, shake: 0, pitch: 0.4, low: 0, hold: 0 };

  scene.add(new THREE.HemisphereLight(0x98a09f, 0x37302a, 1.15));
  const sun = new THREE.DirectionalLight(0xf6e6d0, 4.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 10, far: 760 });
  sun.shadow.normalBias = 1.2;
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  const solid = iron();
  const burnt = iron({ burnt: true });
  
  
  const through = HOUSES.map((h) => {
    const m = new THREE.MeshLambertMaterial({ color: h.glow, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, toneMapped: false, fog: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); float scan = step(0.55, fract(gl_FragCoord.y / 5.0));
      gl_FragColor = vec4(diffuse, max(smoothstep(0.6, 0.95, rim) * 0.5, 0.02 + 0.07 * scan));`); };
    return m;
  });
  const hidden = (x, y, z) => world.tall.some((t) => t.z > z - t.r && Math.abs(t.x - x - ((eye.x - x) * (t.z - z)) / (Math.cos(eye.pitch) * eye.far + eye.z - z)) < t.r + 5 && y + Math.max(0, t.z - z - t.r) * Math.tan(eye.pitch) * 0.8 < t.h);
  const kits = {};
  for (const c of Object.keys(CHASSIS)) kits[c] = [machineKit(c, 0), machineKit(c, 1)];

  
  const many = (geo, mat, n, shadow) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.count = 0; m.frustumCulled = false; m.castShadow = !!shadow;
    scene.add(m);
    return m;
  };
  const clock = { value: 0 };
  const near = (x, y, r) => Math.hypot(x / 1000 - eye.x, y / 1000 - eye.z) < r;
  const fx = createEffects(scene, { still, seen: (x, z) => near(x * 1000, z * 1000, Math.max(240, eye.far * 1.4)) });
  const flatMat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o });
  const ringGeo = new THREE.RingGeometry(0.91, 1, 40).rotateX(-Math.PI / 2);
  const rings = many(ringGeo, flatMat({ opacity: 0.7 }), 100);
  const beaconGeo = beaconTower();
  const barGeo = new THREE.PlaneGeometry(1, 1);
  const bars = many(barGeo, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false }), 240);
  bars.renderOrder = 9;
  for (const m of [rings, bars]) m.setColorAt(0, C.set(0xffffff));

  let waves = []; 
  let world = null; 
  let units = new Map();
  let wrecks = []; 

  function setBattle(b) {
    if (world) { scene.remove(world.group); world.group.traverse((o) => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } }); }
    for (const m of [...units.values(), ...wrecks]) m.rig.dispose();
    units = new Map(); wrecks = [];
    waves = []; fx.clear();
    const r = chance(5);
    const group = buildField(b, W, H, r, clock);

    const marks = b.beacons.map((k) => {
      const o = new THREE.Group();
      o.position.set(k.x / 1000, 0, k.y / 1000);
      const tower = new THREE.Mesh(beaconGeo, solid);
      tower.castShadow = true;
      const lamp = new THREE.Mesh(lampStone(4.2), new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true }));
      lamp.position.y = 27.5; lamp.scale.y = 1.35;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.5, 34, 12, 1, true), flatMat({ opacity: 0.12, side: THREE.DoubleSide }));
      beam.position.y = 47; 
      const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), flatMat({ opacity: 0.02 }));
      fill.position.y = 0.35;
      const rim = new THREE.Mesh(new THREE.RingGeometry(BEACON_R / 1000 - 0.7, BEACON_R / 1000, 64).rotateX(-Math.PI / 2), flatMat({ opacity: 0.5 }));
      rim.position.y = 0.45;
      o.add(tower, lamp, beam, fill, rim);
      group.add(o);
      return { tower, lamp, beam, fill, rim };
    });
    b.landing.forEach((z, side) => {
      const pad = new THREE.Mesh(new THREE.RingGeometry(LANDING_R / 1000 - 1.5, LANDING_R / 1000, 6).rotateX(-Math.PI / 2), flatMat({ color: HOUSES[side].glow, opacity: 0.22 }));
      pad.position.set(z.x / 1000, 0.4, z.y / 1000); pad.scale.x = 3.2;
      group.add(pad);
    });
    scene.add(group);
    world = { b, group, marks, tall: group.userData.tall };
    oldWrecks(b, group, r);
    
    const lit = world.tall.filter((t) => t.h > 9 && t.r < 14).sort((p, q) => p.z - q.z);
    for (let i = 0; i < 4 && lit.length; i += 1) { const t = lit[Math.min(lit.length - 1, Math.floor((i + 0.2 + r() * 0.6) * lit.length / 4))]; fx.blaze({ x: t.x + (r() - 0.5) * t.r, y: t.h * 0.5, z: t.z + t.r * 0.8, flame: 4, size: 4.6, rise: 11 }); }
    for (const u of b.units) {
      const rig = createMachine(kits[u.chassis][u.side], solid, through[u.side]); const o = rig.mesh;
      o.renderOrder = 2; rig.through.renderOrder = 1; rig.through.visible = false;
      group.add(o);
      units.set(u.id, { o, rig, px: u.x, py: u.y, x: u.x, y: u.y, hull: 0, aim: 0, drop: 1, hp: u.hp, look: r() * 9 });
    }
  }

  
  function oldWrecks(b, group, r) {
    const free = (x, z) => b.rocks.every((q) => Math.hypot(q.x / 1000 - x, q.y / 1000 - z) > q.r / 1000 + 9) && b.deep.every((q) => Math.hypot(q.x / 1000 - x, q.y / 1000 - z) > q.r / 1000 + 6)
      && b.beacons.every((q) => Math.hypot(q.x / 1000 - x, q.y / 1000 - z) > BEACON_R / 1000 + 7) && b.landing.every((q) => Math.hypot(q.x / 1000 - x, q.y / 1000 - z) > 60) && wrecks.every((w) => Math.hypot(w.x - x, w.z - z) > 60);
    const kinds = ['bastion', 'trooper', 'longbow', 'mauler', 'bastion', 'prowler'];
    for (let i = 0; i < 400 && wrecks.length < kinds.length; i += 1) {
      const [x, z] = [W * (0.08 + 0.84 * r()), H * (0.12 + 0.76 * r())]; if (!free(x, z)) continue;
      const rig = createMachine(kits[kinds[wrecks.length]][wrecks.length % 2], burnt); const w = { rig, t: 1, x, z, from: 0, hull: r() * 6.28, aim: r() * 6.28, mirror: r() < 0.5, big: true };
      rig.mesh.position.set(x, -0.6, z); rig.fall(1, w.hull, w.aim, w.mirror); rig.mesh.castShadow = true; rig.mesh.receiveShadow = true; group.add(rig.mesh); wrecks.push(w);
      if (i % 2) fx.blaze({ x, y: 2, z, flame: 0, size: 2.2, rise: 7, rate: 2 });
    }
  }

  
  function remember() {
    for (const u of world.b.units) { const m = units.get(u.id); m.px = u.x; m.py = u.y; }
  }

  const burn = (w) => fx.blaze({ x: w.x, y: 2.5, z: w.z + 1, life: 15, flame: w.big ? 3.8 : 2.9, size: w.big ? 4.2 : 3.4, rise: 8 });
  
  function falling(dt) {
    for (const w of wrecks) if (w.t < 1) {
      const was = w.t; w.t = Math.min(1, w.t + dt / w.rig.fallTime); const u = Math.min(1, w.t / 0.55);
      w.rig.mesh.position.y = w.from * (1 - u * u); w.rig.fall(w.t, w.hull, w.aim, w.mirror);
      if (was < 0.55 && w.t >= 0.55) { fx.splash(w.x + 3, w.z - 1, w.big || w.flies ? 13 : 9); if (w.flies) { fx.blast(w.x, 3, w.z, 11, 0.5); burn(w); } }
    }
  }

  
  let salvo = 4;
  function thunder(dt) {
    const guns = world.group.userData.guns; salvo -= dt; if (still || !guns.length || salvo > 0) return; salvo = 5 + Math.random() * 6;
    const side = Math.random() < 0.5 ? 0 : 1; const to = { x: W * (0.08 + Math.random() * 0.84), y: 0, z: side ? H * 0.9 : H * 0.1 };
    guns.filter((g) => g.side === side).forEach((g) => fx.shot('mortar', g, { ...to, x: to.x + (Math.random() - 0.5) * 24 }, HOUSES[side].glow, (v) => v.set(g.x, g.y, g.z)));
  }

  function show(events) {
    for (const e of events) {
      if (e.kind === 'shot') {
        const m = units.get(e.id);
        const t = units.get(e.to);
        if (!still) m.rig.fire();
        const side = unitById(world.b, e.id).side;
        if (e.weapon === 'claws') { fx.spark(e.tx / 1000, 4, e.ty / 1000 + 1, 9, 0xfff0c0, 13, 0.4); continue; }
        const mouth = (v) => m.rig.muzzle(v).add(m.o.position); const from = mouth(V); 
        fx.shot(e.weapon, { x: from.x, y: from.y, z: from.z }, { x: e.tx / 1000, y: (t.lift || 0) + 4, z: e.ty / 1000 }, HOUSES[side].glow, mouth);
      } else if (e.kind === 'down') {
        const m = units.get(e.id);
        const big = e.chassis === 'bastion' || e.chassis === 'longbow';
        fx.blast(e.x / 1000, 4 + (m.lift || 0), e.y / 1000, big ? 16 : 12, 0.5);
        if (near(e.x, e.y, 120)) eye.shake = Math.min(1, eye.shake + 0.35);
        const flies = !!CHASSIS[e.chassis].flies; const rig = createMachine(m.rig.kit, burnt);
        const w = { rig, t: still ? 1 : 0, x: e.x / 1000, z: e.y / 1000, from: (m.lift || 0) - (flies ? 27 : 0), hull: m.hull, aim: m.aim, mirror: e.id % 2 === 1, big, flies };
        rig.mesh.position.set(w.x, w.from * (still ? 0 : 1), w.z); rig.fall(w.t, w.hull, w.aim, w.mirror); if (still || !flies) burn(w);
        world.group.add(rig.mesh); wrecks.push(w);
        if (wrecks.length > 46) { const old = wrecks.shift(); world.group.remove(old.rig.mesh); old.rig.dispose(); }
      } else if (e.kind === 'land') {
        const m = units.get(e.id);
        m.drop = 0; m.px = e.x; m.py = e.y;
      } else if (e.kind === 'beacon') {
        waves.push({ x: e.x / 1000, z: e.y / 1000, t: 0, life: 1.1, r: 62, color: e.side < 0 ? NEUTRAL : HOUSES[e.side].glow });
      } else if (e.kind === 'aboard') for (let i = 0; i < 5; i += 1) fx.smoulder(e.x / 1000, 2, e.y / 1000, 2.6, 14, 0.8, 0x6a645a);
    }
  }

  let time = 0;
  
  const WAKE = { trooper: [1.5, 1.9], prowler: [2.6, 2.4], bastion: [4.9, 3.2], longbow: [5.6, 1.8], mauler: [2.8, 2.6] }; 
  function wakes(m, u, x, z) {
    const dx = x - (m.wx ?? x); const dz = z - (m.wz ?? z); const far = Math.hypot(dx, dz);
    if (m.wx === undefined || far > 14) { m.wx = x; m.wz = z; return; }
    if (far < 2.4) return;
    const [ox, oz] = [m.wx, m.wz]; m.wx = x; m.wz = z; if (m.drop < 1 || !near(u.x, u.y, 170)) return;
    const [out, wide] = WAKE[u.chassis]; const [sx, sz] = [(-dz / far) * out, (dx / far) * out]; const frame = CHASSIS[u.chassis].cls === 'frame'; m.foot = -(m.foot || 1);
    for (const s of [-1, 1]) fx.trail(ox + sx * s, oz + sz * s, x + sx * s, z + sz * s, wide * (frame && s === m.foot ? 1.3 : 1));
    if (!still) { const s = m.foot; const ahead = frame ? 0.8 : CHASSIS[u.chassis].r / 1000 * 0.8; fx.spray(x + sx * s * 1.15 + (dx / far) * ahead, z + sz * s * 1.15 + (dz / far) * ahead, wide * 0.9); }
  }

  
  function draw(dt, f, { chosen = new Set(), mine = -1, marker = null } = {}) {
    const { b, marks } = world;
    time += dt;
    const ease = 1 - Math.exp(-dt * 9);
    eye.x += (eye.tx - eye.x) * ease; eye.z += (eye.tz - eye.z) * ease; eye.far += (eye.tfar - eye.far) * ease;
    eye.shake = Math.max(0, eye.shake - dt * 2.2);
    const jolt = still ? 0 : eye.shake * eye.shake * 2.4;
    eye.hold -= dt; if (eye.hold < 0) eye.low = Math.max(0, eye.low - dt / 1.6); const low = eye.low * eye.low * (3 - 2 * eye.low);
    eye.pitch = pitchFor(eye.far) - LOW * low; const back = eye.far;
    camera.position.set(eye.x + Math.sin(time * 71) * jolt, Math.sin(eye.pitch) * back, eye.z + Math.cos(eye.pitch) * back + Math.cos(time * 83) * jolt);
    camera.rotation.set(-eye.pitch, 0, 0);
    sun.target.position.set(eye.x, 0, eye.z - 70);
    sun.position.set(eye.x - 260, 142, eye.z - 70 - 60);
    if (!still) clock.value = time;

    let nr = 0; let nb = 0;
    const ring = (x, z, r, color, y = 0.6) => { if (nr < 100) { M.compose(V.set(x, y, z), Q.identity(), S.set(r, 1, r)); rings.setMatrixAt(nr, M); rings.setColorAt(nr, C.set(color)); nr += 1; } };
    const bar = (x, y, z, w, h, color) => { if (nb < 240) { M.compose(V.set(x, y, z), camera.quaternion, S.set(w, h, 1)); bars.setMatrixAt(nb, M); bars.setColorAt(nb, C.set(color)); nb += 1; } };

    for (const u of b.units) {
      const m = units.get(u.id);
      m.o.visible = alive(u);
      if (!m.o.visible) continue;
      const c = CHASSIS[u.chassis];
      const x = (m.px + (u.x - m.px) * f) / 1000; const z = (m.py + (u.y - m.py) * f) / 1000;
      m.drop = Math.min(1, m.drop + dt * 1.5);
      m.lift = (c.flies ? 27 + Math.sin(time * 2 + u.id) * 1.2 : 0) + (1 - m.drop) ** 2 * 95;
      const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - Math.exp(-dt * k));
      const was = m.hull; m.hull = turnTo(m.hull, Math.atan2(-u.fx, -u.fy), 9);
      const t = u.target ? unitById(b, u.target) : null; const free = !(t && alive(t));
      
      m.aim = turnTo(m.aim, free ? m.hull + (still ? 0 : Math.sin(time * 0.5 + m.look) * 0.35) : Math.atan2(-(t.x - u.x), -(t.y - u.y)), free ? 3 : 12);
      const dx = x - (m.sx ?? x); const dz = z - (m.sz ?? z); m.sx = x; m.sz = z; const far = Math.hypot(dx, dz);
      if (u.hp < m.hp - u.maxHp * 0.01) m.rig.hit((m.hp - u.hp) / u.maxHp * 5); m.hp = u.hp;
      m.rig.low += ((u.sup > 450 ? 0.9 : 0) - m.rig.low) * (1 - Math.exp(-dt * 8));
      m.rig.walk(far > 14 ? 0 : -(dx * Math.sin(m.hull) + dz * Math.cos(m.hull)) < 0 ? -far : far, Math.atan2(Math.sin(m.hull - was), Math.cos(m.hull - was)), dt, !still);
      m.o.position.set(x, m.lift, z); m.o.castShadow = near(u.x, u.y, eye.far * 0.9 + 50); 
      if (near(u.x, u.y, Math.max(260, eye.far * 1.5))) m.rig.pose(m.hull, m.aim, still);
      
      if (u.chassis === 'longbow' && V.set(x, 0, z).project(camera).y < -1.12) { m.o.visible = false; continue; }
      m.rig.through.visible = mine >= 0 && near(u.x, u.y, 150) && hidden(x, m.lift, z);
      if (!c.flies) wakes(m, u, x, z);
      if (u.hp * 3 < u.maxHp && near(u.x, u.y, 170) && Math.random() < dt * 5) fx.smoulder(x, m.lift + 6, z, 1.9, 8, 2, 0x1c1a17);
      const r = c.r / 1000 + 1.6;
      if (u.cmd === mine) ring(x, z, r + 0.6, chosen.has(u.id) ? 0xe9f2df : 0x4f8a72);
      if (mine >= 0 && (u.hp < u.maxHp || u.cmd === mine)) {
        const y = m.lift + (u.chassis === 'longbow' ? 17 : 11.5); const wide = u.cmd === mine ? 7 : 5.5; const part = Math.max(0, u.hp / u.maxHp);
        bar(x, y, z, wide + 0.5, 1.05, 0x070605);
        bar(x - (wide * (1 - part)) / 2, y, z + 0.05, wide * part, 0.55, u.side ? 0xff7a1a : part > 0.35 ? 0x7fe3b5 : 0xe8c04a);
      }
    }

    b.beacons.forEach((k, i) => {
      const { tower, lamp, beam, fill, rim } = marks[i];
      
      const by = Math.max(0.001, Math.min(1, (camera.position.z - k.y / 1000 - 62) / 40)); lamp.scale.set(by, by * 1.35, by); beam.visible = by > 0.9; tower.visible = by > 0.01;
      const color = k.side < 0 ? NEUTRAL : HOUSES[k.side].glow;
      lamp.material.color.set(color).multiplyScalar(k.side < 0 ? 1.1 : 2.1); 
      beam.material.color.set(color); rim.material.color.set(k.contested ? 0xffffff : k.side < 0 ? NEUTRAL : HOUSES[k.side].glow);
      fill.material.color.set(k.taker < 0 ? NEUTRAL : HOUSES[k.taker].glow);
      const s = Math.max(0.01, (BEACON_R / 1000) * Math.sqrt(k.hold / BEACON_FULL));
      fill.scale.set(s, 1, s);
      if (!still) lamp.rotation.y = time * 0.7;
      lamp.position.y = 27.5 + (still ? 0 : Math.sin(time * 1.4 + i) * 0.7);
    });
    if (marker && marker.t < 0.5) { marker.t += dt; ring(marker.x, marker.z, 3 + (0.5 - marker.t) * 14, marker.foe ? 0xff7a1a : 0xffffff, 0.8); }

    falling(dt); thunder(dt); fx.draw(dt, camera);
    waves = waves.filter((s) => { s.t += dt; const p = s.t / s.life; if (p < 1) ring(s.x, s.z, 1 + s.r * p, s.color, 0.9); return p < 1; });
    rings.count = nr; bars.count = nb;
    for (const m of [rings, bars]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    picture.draw(scene, camera, still ? 0 : time);
  }

  
  function quality(q) {
    fine = q; fx.amount = q.effects;
    sun.castShadow = q.shadows;
    resize(innerWidth, innerHeight, devicePixelRatio);
  }
  function resize(w, h, dpr) {
    renderer.setPixelRatio(Math.min(dpr, fine.pixelRatio));
    renderer.setSize(w, h, false); picture.size(fine.picture);
    camera.aspect = w / h; camera.fov = h > w ? 52 : 46;
    camera.updateProjectionMatrix();
  }
  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(UP, 0);
  const cast = (nx, ny) => { ray.setFromCamera({ x: nx, y: ny }, camera); return ray; };
  
  const ground = (nx, ny) => cast(nx, ny).ray.intersectPlane(floor, new THREE.Vector3());
  
  const onScreen = (u) => { const m = units.get(u.id); return V.set(u.x / 1000, (m.lift || 0) + 4, u.y / 1000).project(camera).clone(); };
  const look = {
    move(dx, dz) { eye.tx = Math.max(0, Math.min(W, eye.tx + dx)); eye.tz = Math.max(20, Math.min(H + 10, eye.tz + dz)); eye.hold = 0; },
    to(x, z, now) { eye.tx = x; eye.tz = z; if (now) { eye.x = x; eye.z = z; } },
    zoom(k) { eye.tfar = Math.max(65, Math.min(350, eye.tfar * k)); eye.hold = 0; },
    
    low(seconds) { eye.low = still ? 0 : 1; eye.hold = seconds; },
    far(v, now) { eye.tfar = v; if (now) eye.far = v; },
    get: () => ({ ...eye }),
  };
  
  function portraits(size = 384) {
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200); const room = new THREE.Scene(); const out = {};
    const lamp = new THREE.DirectionalLight(0xfff0dc, 4.2); lamp.position.set(-30, 60, -40); room.add(lamp, new THREE.HemisphereLight(0xdcdad0, 0x4a443a, 2.4));
    const cv = document.createElement('canvas'); const shot = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); shot.toneMapping = THREE.ACESFilmicToneMapping; room.environment = skyFor(shot, WEATHER).texture; shot.setPixelRatio(1); shot.setSize(size, size, false);
    for (const c of Object.keys(CHASSIS)) {
      const parts = [new THREE.Mesh(kits[c][0].geo, solid)]; room.add(...parts);
      cam.position.set(-62, 38, -78); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      const box = new THREE.Box3(); for (const p of parts) { const a = p.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) box.expandByPoint(V.fromBufferAttribute(a, i).applyMatrix4(cam.matrixWorldInverse)); }
      const mid = box.getCenter(new THREE.Vector3()); const half = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * 0.52;
      Object.assign(cam, { left: mid.x - half, right: mid.x + half, top: mid.y + half, bottom: mid.y - half }); cam.updateProjectionMatrix();
      shot.render(room, cam); out[c] = cv.toDataURL('image/webp', 0.9); room.remove(...parts);
    }
    shot.dispose(); shot.forceContextLoss();
    return out;
  }
  let war = null;
  
  const warMap = (o) => (war ??= createWarMap({ renderer, picture, sky: scene.environment, kits, solid, chance, still, ...o }));
  return { scene, warMap, rigs: () => [...units.values()].map((m) => m.rig), portraits, setBattle, remember, show, draw, resize, quality, ground, onScreen, look, info: renderer.info };
}
