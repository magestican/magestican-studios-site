

import * as THREE from 'three';
import { FIELD_W, FIELD_H, BEACON_R, BEACON_FULL, CHASSIS, LANDING_R, SKILLS, skillOf } from './sim/data.js';
import { alive, unitById, using, unseen, PLANTED_REACH } from './sim/battle.js';
import { HOUSES } from './machines.js';
import { createShade } from './shade.js';
import { machineKit, createMachine } from './machineRig.js';
import { lookOf, lookKey } from './machineLook.js';
import { createBeast, LAMP_Y } from './beast.js';
import { BEAST } from './sim/beasts.js';
import { buildField, FULL } from './seaField.js';
import { placeOf } from './places.js';
import { createPlaceScene } from './placeScene.js';
import { createEffects } from './effects.js';
import { createWarMap } from './warMap.js';
import { createBay } from './bay.js';
import { createPicture, skyFor } from './picture.js';
import { CUT, iron, WEATHER } from './surfaces.js';
import { PLACED, placedKit, createPlaced } from './placed.js';
import { createMissionScene, lightOf, cornerOf } from './missionScene.js';
import { missionOf } from './sim/missions.js';
import { follow } from './ease.js';
import { LIVERY } from './cityMachines.js';

const W = FIELD_W / 1000;
const H = FIELD_H / 1000;
const NEUTRAL = 0xa39c8a; 

const pitchFor = (far) => 0.38 + 0.36 * Math.max(0, Math.min(1, (far - 125) / 210));
const BONE = 0xe6dcc0; const BRASS = 0xf3d08a; 
const LIFT_S = 2.4; 
const LOW = 0.13; 
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const C = new THREE.Color();


const chance = (seed) => { let s = seed | 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; };

export function createView(canvas, { still = false, step = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; 
  const picture = createPicture(renderer);
  let fine = { pixelRatio: 2, effects: 1, shadows: true, picture: 2 };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.FogExp2(0, 0.0017); scene.environment = skyFor(renderer, WEATHER).texture;
  const camera = new THREE.PerspectiveCamera(46, 1, 4, 2400);
  const eye = { x: W / 2, z: H * 0.8, far: 170, tx: W / 2, tz: H * 0.8, tfar: 170, shake: 0, pitch: 0.4, low: 0, hold: 0 };

  const dome = new THREE.HemisphereLight(0x98a09f, 0x37302a, 1.15); scene.add(dome);
  const sun = new THREE.DirectionalLight(0xf6e6d0, 4.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun, sun.target);

  const solid = iron();
  const burnt = iron({ burnt: true }); const kin = iron({ kin: true }); 
  
  
  const through = HOUSES.map((h) => {
    const m = new THREE.MeshLambertMaterial({ color: h.glow, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, toneMapped: false, fog: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); float scan = step(0.55, fract(gl_FragCoord.y / 5.0));
      gl_FragColor = vec4(diffuse, max(smoothstep(0.6, 0.95, rim) * 0.5, 0.02 + 0.07 * scan));`); };
    return m;
  });
  const hidden = (x, y, z) => world.tall.some((t) => t.z > z - t.r && Math.abs(t.x - x - ((eye.x - x) * (t.z - z)) / (Math.cos(eye.pitch) * eye.far + eye.z - z)) < t.r + 5 && y + Math.max(0, t.z - z - t.r) * Math.tan(eye.pitch) * 0.8 < t.h);
  const kits = {};
  for (const c of Object.keys(CHASSIS)) kits[c] = [machineKit(c, 0), machineKit(c, 1)];
  const changed = new Map(); 
  function kitOf(chassis, side, look) {
    const key = lookKey(chassis, look); if (key === lookKey(chassis)) return kits[chassis][side];
    if (!changed.has(key + side)) changed.set(key + side, machineKit(chassis, side, look));
    return changed.get(key + side);
  }

  
  function rigFor(u, b) {
    const side = u.house ?? u.side;
    if (!PLACED.includes(u.chassis)) return createMachine(kitOf(u.chassis, side, lookOf(u)), solid, through[u.side]);
    const key = `${u.chassis} placed ${side}`; if (!changed.has(key)) changed.set(key, placedKit(u.chassis, side));
    return createPlaced(changed.get(key), solid, through[u.side], u.chassis === 'leg' ? cornerOf(b, u) : undefined);
  }

  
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
  
  const shell = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false });
  shell.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      gl_FragColor = vec4(diffuseColor.rgb, 0.015 + 0.42 * pow(rim, 5.0));`); };
  const domes = many(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), shell, 12); domes.renderOrder = 8;
  const edges = many(new THREE.RingGeometry(0.975, 1, 72).rotateX(-Math.PI / 2), flatMat({ opacity: 0.8 }), 12);
  const arrows = many(new THREE.ConeGeometry(1.5, 3.4, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ toneMapped: false, color: BRASS, depthTest: false, transparent: true }), 40); arrows.renderOrder = 9; 
  
  const ghost = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, toneMapped: false, color: HOUSES[0].glow });
  ghost.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      gl_FragColor = vec4(diffuseColor.rgb, 0.05 + 0.42 * smoothstep(0.45, 0.95, rim));`); };
  const ringGeo = new THREE.RingGeometry(0.91, 1, 40).rotateX(-Math.PI / 2);
  const rings = many(ringGeo, flatMat({ opacity: 0.7 }), 240);
  const barGeo = new THREE.PlaneGeometry(1, 1);
  const bars = many(barGeo, new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false }), 240);
  bars.renderOrder = 9;
  
  const pins = many(new THREE.ShapeGeometry(new THREE.Shape([[-0.5, 0.42], [0, -0.42], [0.5, 0.42], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)))), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false, fog: false }), 48); pins.renderOrder = 10;
  for (const m of [rings, bars, domes, edges, pins]) m.setColorAt(0, C.set(0xffffff));

  const own = new THREE.Group(); own.visible = false; scene.add(own);
  { const square = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const paint = () => new THREE.MeshBasicMaterial({ color: HOUSES[0].glow, transparent: true, depthWrite: false, toneMapped: false, fog: false }); const line = paint(); own.add(new THREE.Mesh(square, paint()), ...[0, 1, 2, 3].map(() => new THREE.Mesh(square, line))); }

  const shade = createShade(renderer, sun, [-260, 142, -60], function* machines() { for (const m of units.values()) yield m.o; for (const w of wrecks) if (w.rig?.mesh) yield w.rig.mesh; });
  let glass = 800; 
  
  const sharpAt = (p) => (renderer.getPixelRatio() * glass) / (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, camera.position.distanceTo(p));
  let waves = []; 
  let night = 1; 
  let world = null; 
  let units = new Map();
  let wrecks = []; 

  function setBattle(b) {
    if (world) { world.story?.dispose(); world.place?.dispose(); scene.remove(world.group); world.group.traverse((o) => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } }); }
    for (const m of [...units.values(), ...wrecks]) m.rig.dispose(); for (const m of world?.marks || []) m.beast.dispose();
    units = new Map(); wrecks = [];
    waves = []; fx.clear();
    const r = chance(5);
    const group = buildField(b, W, H, r, clock);

    const marks = b.beacons.map((k) => {
      const o = new THREE.Group();
      o.position.set(k.x / 1000, 0, k.y / 1000);
      const beast = createBeast({ up: k.side >= 0 ? 1 : 0, hull: Math.atan2(-k.fx, -k.fy), seed: k.id, still });
      beast.mesh.renderOrder = 0; 
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.5, 30, 12, 1, true), flatMat({ opacity: 0.12, side: THREE.DoubleSide }));
      const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), flatMat({ opacity: 0.02 }));
      fill.position.y = 0.35;
      const rim = new THREE.Mesh(new THREE.RingGeometry(BEACON_R / 1000 - 0.7, BEACON_R / 1000, 64).rotateX(-Math.PI / 2), flatMat({ opacity: 0.5 }));
      rim.position.y = 0.45;
      o.add(beast.mesh, beam, fill, rim);
      group.add(o);
      return { o, beast, beam, fill, rim, px: k.x, py: k.y, x: k.x / 1000, z: k.y / 1000 };
    });
    const pads = b.landing.map((z, side) => {
      const pad = new THREE.Mesh(new THREE.RingGeometry(LANDING_R / 1000 - 1.5, LANDING_R / 1000, 6).rotateX(-Math.PI / 2), flatMat({ color: HOUSES[side].glow, opacity: 0.22 }));
      pad.position.set(z.x / 1000, 0.4, z.y / 1000); pad.scale.x = 3.2;
      group.add(pad); return pad;
    });
    scene.add(group);
    const light = lightOf(b.mission && missionOf(b.mission.id)); const place = placeOf(b); 
    sun.color.set(place.sun[0]); sun.intensity = place.sun[1] * light.sun; dome.color.set(place.dome[0]); dome.groundColor.set(place.dome[1]); dome.intensity = place.dome[2] * light.sky;
    scene.background.set(place.sky); scene.fog.color.set(place.haze); scene.fog.density = b.mission ? light.haze : place.density; night = b.mission ? light.air : place.air; fx.ground(place.foam, place.track);
    world = { b, group, marks, pads, tall: group.userData.tall, giants: group.userData.giants || [] };
    if (b.danger) world.place = createPlaceScene({ b, group, solid, fx, still, clock, guns: group.userData.guns, light: { sun, dome, fog: scene.fog, veil: group.userData.veil }, shake: (x, z, k) => { if (!still && near(x * 1000, z * 1000, 120)) eye.shake = Math.min(1, eye.shake + k); } });
    oldWrecks(b, group, r);
    
    const lit = world.tall.filter((t) => t.h > 9 && t.r < 14).sort((p, q) => p.z - q.z);
    for (let i = 0; i < 4 && lit.length; i += 1) { const t = lit[Math.min(lit.length - 1, Math.floor((i + 0.2 + r() * 0.6) * lit.length / 4))]; fx.blaze({ x: t.x + (r() - 0.5) * t.r, y: t.h * 0.5, z: t.z + t.r * 0.8, flame: 4, size: 4.6, rise: 11 }); }
    for (const u of b.units) {
      const rig = rigFor(u, b); const o = rig.mesh;
      o.renderOrder = 2; rig.through.renderOrder = 1; rig.through.visible = false;
      group.add(o);
      units.set(u.id, { o, rig, px: u.x, py: u.y, x: u.x, y: u.y, hull: 0, aim: 0, drop: 1, hp: u.hp, look: r() * 9, dx: u.x / 1000, dz: u.y / 1000, corner: u.chassis === 'leg' ? cornerOf(b, u) : null });
    }
    if (b.mission) world.story = createMissionScene({ b, group, solid, units, fx, still, tall: world.tall });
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
    world.b.beacons.forEach((k, i) => { world.marks[i].px = k.x; world.marks[i].py = k.y; });
  }

  const burn = (w) => fx.blaze({ x: w.x, y: 2.5, z: w.z + 1, life: 15, flame: w.big ? 3.8 : 2.9, size: w.big ? 4.2 : 3.4, rise: 8 });
  
  function falling(dt) {
    for (const w of wrecks) { const o = w.rig.mesh; o.visible = shade.sees(w.x, w.z, 34); if (o.visible) w.rig.seenAt?.(sharpAt(o.position)); }
    for (const w of wrecks) if (w.t < 1) {
      const was = w.t; w.t = Math.min(1, w.t + dt / w.rig.fallTime); const u = Math.min(1, w.t / 0.55);
      w.rig.mesh.position.y = w.from * (1 - u * u); w.rig.fall(w.t, w.hull, w.aim, w.mirror);
      if (was < 0.55 && w.t >= 0.55) { fx.splash(w.x + 3, w.z - 1, w.big || w.flies ? 13 : 9); if (w.flies) { fx.blast(w.x, 3, w.z, 11, 0.5); burn(w); } else { fx.gust(w.x, w.z, 5, 12); if (near(w.x * 1000, w.z * 1000, 110)) eye.shake = Math.min(1, eye.shake + 0.2); } }
      if (w.cooks && was < 0.9 && w.t >= 0.9) fx.blast(w.x + 1, 4, w.z, w.big ? 10 : 7, 0); 
    }
  }

  
  let salvo = 4;
  function thunder(dt) {
    const guns = world.group.userData.guns; salvo -= dt; if (still || !guns.length || salvo > 0) return; salvo = 5 + Math.random() * 6;
    const side = Math.random() < 0.5 ? 0 : 1; const to = { x: W * (0.08 + Math.random() * 0.84), y: 0, z: side ? H * 0.9 : H * 0.1 };
    guns.filter((g) => g.side === side).forEach((g) => fx.shot('mortar', g, { ...to, x: to.x + (Math.random() - 0.5) * 24 }, HOUSES[side].glow, (v) => v.set(g.x, g.y, g.z)));
  }

  
  const DOWN = new THREE.Vector3(0, -1, 0); const back = new THREE.Vector3();
  
  const spot = (m, [x, y, z]) => { const [c, s] = [Math.cos(m.hull), Math.sin(m.hull)]; const o = m.o.position; return [o.x + x * c + z * s, o.y + y, o.z - x * s + z * c]; };
  const two = (x, y, z) => [[x, y, z], [-x, y, z]];
  
  const JETS = { kestrel: two(2.3, 0.1, 7.6), prowler: [...two(3.3, 1.3, 6), ...two(3.3, 1.3, -0.5)], trooper: two(0.75, 4.2, 2.2) };
  const STACKS = { bastion: two(1.8, 4.3, 7.8), longbow: [[0, 5.5, 4.4]], mauler: two(1, 6.6, 3) };
  const LANDS = { trooper: 4, mauler: 5.5, longbow: 8, prowler: 5, bastion: 7 }; 
  
  function landed(m, u, x, z) {
    m.rig.land?.(); const r = LANDS[u.chassis] || 4; if (!near(u.x, u.y, 170)) return;
    fx.gust(x, z, r, 14); fx.splash(x - r * 0.6, z, 7); fx.splash(x + r * 0.6, z + 1, 7); if (near(u.x, u.y, 110)) eye.shake = Math.min(1, eye.shake + (r > 6 ? 0.4 : 0.2));
  }
  function gives(m, u, x, z, speed, dt) {
    if (still || !near(u.x, u.y, 150)) return;
    const jets = JETS[u.chassis];
    if (m.drop < 1 && !m.rig.hip) { 
      for (const p of two((LANDS[u.chassis] || 4) * 0.5, 2, 0)) fx.flare(...spot(m, p), DOWN, 11, 2.4);
      if (m.lift < 30 && Math.random() < dt * 9) fx.gust(x, z, 3, 6);
    } else if (jets && u.chassis !== 'trooper') {
      const push = u.chassis === 'kestrel' ? 3 + Math.min(1, speed / 16) * 6 : Math.min(1, speed / 14) * 3.6;
      if (push > 0.8) { back.set(Math.sin(m.hull), 0, Math.cos(m.hull)); for (const p of jets) fx.flare(...spot(m, p), back, push, u.chassis === 'kestrel' ? 1.9 : 1.4); }
    }
    const stacks = STACKS[u.chassis];
    if (stacks && Math.random() < dt * (m.rig.push > 0.25 ? 14 : speed > 2 ? 1.6 : 0.25)) { const p = stacks[Math.floor(Math.random() * stacks.length)]; fx.smoulder(...spot(m, p), m.rig.push > 0.25 ? 0.8 : 0.5, 5, 0.8, 0x4a443c); }
    const part = u.hp / u.maxHp;
    if (part < 0.35 && Math.random() < dt * 1.6) fx.spark(x + (Math.random() - 0.5) * 4, m.lift + 5, z + 1.5, 7, 0xbfe6ff, 7, 0.24); 
    if (part < 0.2 && Math.random() < dt * 7) fx.burn(x, m.lift + 6, z + 1, 0.9, 1.7, 0.45);
  }
  
  const struck = (m, u, much) => { if (much > 0.05 && near(u.x, u.y, 150)) { const coat = LIVERY[u.house ?? u.side]; fx.scrap(m.o.position.x, m.lift + 5, m.o.position.z + 1, 2 + much * 14, coat.main, 9, 0.9); fx.spark(m.o.position.x, m.lift + 5, m.o.position.z + 2, 6, 0xffc070, 11, 0.3); } };

  
  function begin(e) {
    const m = units.get(e.id); const u = unitById(world.b, e.id); const [x, z] = [e.x / 1000, e.y / 1000]; const glow = HOUSES[e.side].glow; const r = CHASSIS[u.chassis].r / 1000;
    if (!CHASSIS[u.chassis].flies) fx.gust(x, z, LANDS[u.chassis] || 4, u.chassis === 'mauler' ? 6 : 12);
    if (u.chassis === 'trooper') { fx.spark(x, 1, z, 8, BONE, 7, 0.35); waves.push({ x, z, t: 0, life: 0.35, r: 7, color: BONE }); } else if (u.chassis === 'prowler') {
      const t = unitById(world.b, e.to); m.aims = time + 1.6; fx.beam({ x, y: (m.lift || 0) + 7, z }, { x: t.x / 1000, y: 5, z: t.y / 1000 }, 3, 0.8, glow); waves.push({ x, z, t: 0, life: 0.5, r: 16, color: glow }, { x: t.x / 1000, z: t.y / 1000, t: 0, life: 0.7, r: 26, color: BRASS });
    } else if (u.chassis === 'bastion') { m.dome = 0; waves.push({ x, z, t: 0, life: 0.6, r: 26, color: glow }); } else if (u.chassis === 'longbow') {
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { fx.splash(x + a * r * 0.9, z + c * r * 0.9, 7); }
      if (near(e.x, e.y, 120)) eye.shake = Math.min(1, eye.shake + 0.25);
    } else if (u.chassis === 'kestrel') { const t = units.get(e.to); const o = unitById(world.b, e.to); t.up = still ? null : 0; m.aims = time + LIFT_S * 0.7; fx.gust(o.x / 1000, o.y / 1000, 7, 14); m.over = still ? null : { t: 0, x: (o.x - u.x) / 1000, z: (o.y - u.y) / 1000 }; } else fx.splash(x, z, 8);
  }
  const span = (a, b, t) => { const p = Math.max(0, Math.min(1, (t - a) / (b - a))); return p * p * (3 - 2 * p); };
  
  function winch(m, u, dt, bar) {
    m.up += dt / LIFT_S; if (m.up >= 1) { m.up = null; return false; }
    const y = 16 * span(0.25, 0.6, m.up) + 130 * span(0.65, 1.15, m.up); const [x, z] = [u.x / 1000, u.y / 1000];
    m.o.position.set(x, y, z); m.rig.pose(m.hull, m.aim, true); m.rig.through.visible = false;
    if (m.up > 0.2) bar(x, y + 6 + (28 - 16) / 2, z, 0.5, Math.max(1, m.up < 0.65 ? 28 - y - 4 : 14), BONE);
    return true;
  }

  const FLIGHT_S = 1.2;
  
  function hurled(e) {
    const m = units.get(e.to); world.marks[e.id].beast.hurl(); m.px = e.tx; m.py = e.ty; m.wx = undefined; fx.splash(e.x / 1000, e.y / 1000, 14);
    if (still) { fx.splash(e.tx / 1000, e.ty / 1000, 14); return; }
    m.fly = { t: 0, x: (e.x - e.tx) / 1000, z: (e.y - e.ty) / 1000, turn: e.to % 2 ? 1 : -1 }; if (near(e.x, e.y, 120)) eye.shake = Math.min(1, eye.shake + 0.4);
  }

  function show(events) {
    for (const e of events) {
      if (e.kind === 'skill') begin(e); else if (e.kind === 'strike') world.place?.show(e);
      else if (e.kind === 'shot') {
        const m = units.get(e.id);
        const t = units.get(e.to);
        if (!still) m.rig.fire();
        const side = unitById(world.b, e.id).side;
        if (e.weapon === 'claws') { if (e.pounce) { fx.splash(e.tx / 1000, e.ty / 1000 + 2, 12); fx.spark(e.tx / 1000, 5, e.ty / 1000 + 2, 34, 0xfff0c0, 24, 0.6); waves.push({ x: e.tx / 1000, z: e.ty / 1000, t: 0, life: 0.4, r: 16, color: BONE }); } if (!still) fx.slash(e.tx / 1000, (t.lift || 0) + 3, e.ty / 1000 + 2, m.hull); fx.spark(e.tx / 1000, 4, e.ty / 1000 + 1, 9, 0xfff0c0, 13, 0.4); continue; }
        const mouth = (v) => m.rig.muzzle(v).add(m.o.position); const from = mouth(V); 
        fx.shot(e.weapon, { x: from.x, y: from.y, z: from.z }, { x: e.tx / 1000, y: (t.lift || 0) + 4, z: e.ty / 1000 }, HOUSES[side].glow, mouth);
        if ((e.weapon === 'mortar' || e.weapon === 'cannon') && !m.rig.hip) fx.gust(m.o.position.x, m.o.position.z, LANDS[unitById(world.b, e.id).chassis] || 5, e.weapon === 'mortar' ? 9 : 4); 
      } else if (e.kind === 'down') {
        const m = units.get(e.id);
        const big = ['bastion', 'longbow', 'leg', 'wall'].includes(e.chassis);
        fx.blast(e.x / 1000, 4 + (m.lift || 0), e.y / 1000, big ? 16 : 12, 0.5);
        if (near(e.x, e.y, 120)) eye.shake = Math.min(1, eye.shake + 0.35);
        if (near(e.x, e.y, 170)) fx.scrap(e.x / 1000, 5 + (m.lift || 0), e.y / 1000, big ? 12 : 8, LIVERY[unitById(world.b, e.id).house ?? e.side].main, big ? 15 : 12, big ? 1.5 : 1.1);
        const flies = !!CHASSIS[e.chassis].flies; const rig = m.rig.hip ? createPlaced(m.rig.kit, burnt, null, m.corner || undefined) : createMachine(m.rig.kit, burnt); if (m.corner) rig.hip.copy(m.rig.hip);
        const w = { rig, t: still ? 1 : 0, x: e.x / 1000, z: e.y / 1000, from: (m.lift || 0) - (flies ? 27 : 0), hull: m.hull, aim: m.aim, mirror: e.id % 2 === 1, big, flies, cooks: !flies && (big || e.id % 3 === 0) };
        rig.mesh.position.set(w.x, w.from * (still ? 0 : 1), w.z); rig.fall(w.t, w.hull, w.aim, w.mirror); if (still || !flies) burn(w);
        world.group.add(rig.mesh); wrecks.push(w);
        if (wrecks.length > 46) { const old = wrecks.shift(); world.group.remove(old.rig.mesh); old.rig.dispose(); }
      } else if (e.kind === 'land') {
        const m = units.get(e.id);
        if (!m.rig.hip) m.drop = 0; m.px = e.x; m.py = e.y;
      } else if (e.kind === 'beacon') {
        waves.push({ x: e.x / 1000, z: e.y / 1000, t: 0, life: 1.1, r: 62, color: e.side < 0 ? NEUTRAL : HOUSES[e.side].glow });
        if (e.side >= 0) for (let i = 0; i < 9; i += 1) { const a = i * 0.698; fx.splash(e.x / 1000 + Math.sin(a) * 16, e.y / 1000 + Math.cos(a) * 18, 9 + (i % 3) * 4); } 
        if (e.side >= 0 && near(e.x, e.y, 150)) eye.shake = Math.min(1, eye.shake + 0.5);
      } else if (e.kind === 'throw') hurled(e); else if (e.kind === 'crew') waves.push({ x: e.x / 1000, z: e.y / 1000, t: 0, life: 0.6, r: 14, color: BRASS }); else if (e.kind === 'aboard') for (let i = 0; i < 5; i += 1) fx.smoulder(e.x / 1000, 2, e.y / 1000, 2.6, 14, 0.8, 0x6a645a);
    }
  }

  let time = 0;
  
  const WAKE = { trooper: [1.5, 1.9], prowler: [2.6, 2.4], bastion: [4.9, 3.2], longbow: [5.6, 1.8], mauler: [2.8, 2.6] }; 
  function wakes(m, u, x, z) {
    const dx = x - (m.wx ?? x); const dz = z - (m.wz ?? z); const far = Math.hypot(dx, dz);
    if (m.wx === undefined || far > 14) { m.wx = x; m.wz = z; return; }
    if (far < 2.4) return;
    const [ox, oz] = [m.wx, m.wz]; m.wx = x; m.wz = z; if (m.drop < 1 || !near(u.x, u.y, 170)) return;
    const [out, wide] = WAKE[u.chassis]; const [sx, sz] = [(-dz / far) * out, (dx / far) * out]; const frame = CHASSIS[u.chassis].cls !== 'hull'; m.foot = -(m.foot || 1);
    for (const s of [-1, 1]) fx.trail(ox + sx * s, oz + sz * s, x + sx * s, z + sz * s, wide * (frame && s === m.foot ? 1.3 : 1));
    if (!still) { const s = m.foot; const ahead = frame ? 0.8 : CHASSIS[u.chassis].r / 1000 * 0.8; fx.spray(x + sx * s * 1.15 + (dx / far) * ahead, z + sz * s * 1.15 + (dz / far) * ahead, wide * 0.9); }
  }

  
  function beasts(dt, f, led, ring) {
    const { b, marks } = world;
    b.beacons.forEach((k, i) => {
      const m = marks[i]; const { o, beast, beam, fill, rim } = m; o.visible = k.seen !== false; if (!o.visible) return; 
      const x = (m.px + (k.x - m.px) * f) / 1000; const z = (m.py + (k.y - m.py) * f) / 1000; const far = Math.hypot(x - m.x, z - m.z); m.x = x; m.z = z; o.position.set(x, 0, z); beast.mesh.visible = shade.sees(x, z, 62, 10);
      if (k.side >= 0) { world.group.userData.trample(x, z, still ? 1 : dt); world.place?.tread(x, z, still ? 1 : dt); }
      
      const sink = CUT.value && Math.hypot(camera.position.x - x, camera.position.y - 8, camera.position.z - z) < CUT.value + 14; beast.gone.value = Math.max(0, Math.min(1, beast.gone.value + (still ? 1 : dt / 0.4) * (sink ? 1 : -1)));
      const held = k.grip ? units.get(k.grip.id) : null; const aim = held ? Math.atan2(-(held.sx - x), -(held.sz - z)) : null;
      const glow = k.side < 0 ? NEUTRAL : HOUSES[k.side].glow; const color = world.story?.white(i) ? 0xfff6e0 : glow;
      if (near(k.x, k.y, Math.max(260, eye.far * 1.6))) {
        const peek = k.side < 0 && b.units.some((u) => alive(u) && !CHASSIS[u.chassis].flies && Math.hypot(u.x - k.x, u.y - k.y) < BEACON_R + 9000); 
        for (const [fx0, fz0] of beast.pose(dt, time, { want: k.side >= 0 && !world.story?.sleep() ? 1 : 0, face: Math.atan2(-k.fx, -k.fy), far: far > 14 ? 0 : far, aim, peek, color: C.set(color) })) {
          fx.splash(x + fx0, z + fz0, 9); step({ id: k.id, x: x + fx0, z: z + fz0 }); if (near(k.x, k.y, 70)) eye.shake = Math.max(eye.shake, 0.22);
        }
        if (k.side < 0 && !still && Math.random() < dt * 0.9) { const [dx, dz] = [-Math.sin(beast.state.hull) * 31, -Math.cos(beast.state.hull) * 31]; fx.smoulder(x + dx, 1.5, z + dz, 1.6, 5, 2.4, 0x8d8a80); } 
      }
      beast.lamp.material.color.set(color).multiplyScalar(k.side < 0 ? 1.1 : 2.1); beast.lamp.visible = beast.gone.value < 0.5; 
      if (!still) beast.lamp.rotation.y = time * 0.7;
      beam.visible = beast.gone.value === 0 && k.side >= 0; beam.position.y = LAMP_Y + 18; beam.material.color.set(color); rim.material.color.set(k.contested ? 0xffffff : glow);
      fill.material.color.set(k.taker < 0 ? NEUTRAL : HOUSES[k.taker].glow);
      const s = Math.max(0.01, (BEACON_R / 1000) * Math.sqrt(k.hold / BEACON_FULL)); fill.scale.set(s, 1, s);
      if (held && led) { 
        const left = Math.max(0, (k.grip.at - b.tick - f) / BEAST.warn); const r = CHASSIS[unitById(b, k.grip.id).chassis].r / 1000 + 2;
        for (const n of [0, 1, 2]) ring(held.sx, held.sz, r + n * 1.4 + 15 * left, n === 1 ? 0xffffff : glow, 0.9);
      }
    });
  }

  
  function draw(dt, f, { chosen = new Set(), mine = -1, marker = null, quiet = false, hint = null, zone = null, film = null } = {}) {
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
    const lens = film?.lens || (camera.aspect < 1 ? 52 : 46); if (camera.fov !== lens) { camera.fov = lens; camera.updateProjectionMatrix(); }
    if (film) { 
      scene.fog.density = placeOf(b).density * film.clear; const [x, y, z] = film.at; eye.x = eye.tx = film.to[0]; eye.z = eye.tz = film.to[2]; eye.far = eye.tfar = Math.hypot(x - eye.x, z - eye.z);
      camera.position.set(x + Math.sin(time * 71) * jolt * 0.4, y, z + Math.cos(time * 83) * jolt * 0.4); camera.lookAt(...film.to); world.group.userData.flood?.(film.flood, film.glow, film.x, film.z);
    }
    CUT.value = mine >= 0 ? back * 0.7 : 0; 
    for (const g of world.giants) { const sink = CUT.value && Math.hypot(camera.position.x - g.x, camera.position.y - 14, camera.position.z - g.z) < CUT.value + 24 ? 1 : 0; g.gone.value = Math.max(0, Math.min(1, g.gone.value + (still ? 1 : dt / 0.5) * (sink ? 1 : -1))); }
    shade.fit(camera, eye.far); world.group.userData.show?.(shade.sees); 
    if (!still) clock.value = time;

    let nr = 0; let nb = 0; let nd = 0; let na = 0; let np = 0;
    const pin = (x, y, z, size, color) => { const s = camera.position.distanceTo(V.set(x, y, z)) * size; for (const [k, c] of [[1.55, 0x070605], [1, color]]) if (np < 48) { M.compose(V, camera.quaternion, S.set(s * k, s * k, 1)); pins.setMatrixAt(np, M); pins.setColorAt(np, C.set(c)); np += 1; } };
    const dots = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.min(14, Math.floor(l / 6)); for (let i = 1; i < n; i += 1) ring(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.9, BRASS, 0.9); };
    const ring = (x, z, r, color, y = 0.6) => { if (nr < 240) { M.compose(V.set(x, y, z), Q.identity(), S.set(r, 1, r)); rings.setMatrixAt(nr, M); rings.setColorAt(nr, C.set(color)); nr += 1; } };
    const bar = (x, y, z, w, h, color) => { if (nb < 240) { M.compose(V.set(x, y, z), camera.quaternion, S.set(w, h, 1)); bars.setMatrixAt(nb, M); bars.setColorAt(nb, C.set(color)); nb += 1; } };

    if (world.story) {
      for (const u of b.units) { const m = units.get(u.id); m.dx = (m.px + (u.x - m.px) * f) / 1000; m.dz = (m.py + (u.y - m.py) * f) / 1000; }
      world.story.draw(dt, time, camera, ring); if (world.story.shakes) eye.shake = 1;
    }
    world.place?.draw(dt, time, f, camera, eye);
    beasts(dt, f, mine >= 0, ring);
    for (const u of b.units) {
      const m = units.get(u.id);
      if (alive(u)) m.up = null;
      m.o.visible = alive(u) || (m.up != null && winch(m, u, dt, bar));
      if (!alive(u)) continue;
      const c = CHASSIS[u.chassis];
      let x = (m.px + (u.x - m.px) * f) / 1000; let z = (m.py + (u.y - m.py) * f) / 1000;
      if (m.over) { m.over.t += dt / LIFT_S; const k = span(0, 0.28, m.over.t) * (1 - span(0.66, 1, m.over.t)); x += m.over.x * k; z += m.over.z * k; if (m.over.t >= 1) m.over = null; } 
      let high = 0;
      if (m.fly) {
        m.fly.t += dt / FLIGHT_S; const p = Math.min(1, m.fly.t); x += m.fly.x * (1 - p); z += m.fly.z * (1 - p); high = 30 * 4 * p * (1 - p);
        m.o.rotation.set(m.fly.turn * p * Math.PI * 2, 0, m.fly.turn * Math.sin(p * Math.PI) * 0.7);
        if (p >= 1) { m.fly = null; m.o.rotation.set(0, 0, 0); landed(m, u, x, z); fx.splash(x, z, 15); if (near(u.x, u.y, 100)) eye.shake = Math.min(1, eye.shake + 0.4); }
      }
      if (m.fly || still) m.at = { x, z }; else ({ x, z } = follow(m.at ||= { x, z }, x, z, dt));
      
      let stand = 0; if (!c.flies && !m.fly) marks.forEach((q, i) => { const k = b.beacons[i]; if (k.seen !== false && (k.side < 0 || k.side === u.side)) stand = Math.max(stand, q.beast.height(x - q.x, z - q.z)); });
      m.stand = (m.stand || 0) + (stand - (m.stand || 0)) * (still ? 1 : 1 - Math.exp(-dt * 7));
      const doing = using(b, u);
      const fell = m.drop < 1; m.drop = Math.min(1, m.drop + dt * 1.5); if (fell && m.drop === 1 && !c.flies) landed(m, u, x, z);
      m.rig.using = (doing && u.chassis !== 'mauler') || (u.chassis === 'mauler' && doing && u.mark <= b.tick) || (m.aims || 0) > time;
      if (chosen.has(u.id) !== !!m.on) { m.on = !m.on; if (m.on && !still) m.rig.heed?.(); } 
      m.lift = (c.flies ? 27 + Math.sin(time * 2 + u.id) * 1.2 : 0) + (1 - m.drop) ** 2 * 95 + m.stand + high;
      const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - Math.exp(-dt * k));
      const was = m.hull; m.hull = turnTo(m.hull, Math.atan2(-u.fx, -u.fy), 9);
      const t = u.target ? unitById(b, u.target) : null; const free = !(t && alive(t));
      
      m.aim = turnTo(m.aim, free ? m.hull + (still ? 0 : Math.sin(time * 0.5 + m.look) * 0.35) : Math.atan2(-(t.x - u.x), -(t.y - u.y)), free ? 3 : 12);
      const dx = x - (m.sx ?? x); const dz = z - (m.sz ?? z); m.sx = x; m.sz = z; const far = Math.hypot(dx, dz);
      if (u.hp < m.hp - u.maxHp * 0.01) { m.rig.hit((m.hp - u.hp) / u.maxHp * 5); struck(m, u, (m.hp - u.hp) / u.maxHp); } m.hp = u.hp;
      m.rig.low += ((u.sup > 450 || (doing && u.chassis === 'trooper') ? 0.9 : 0) - m.rig.low) * (1 - Math.exp(-dt * 8));
      m.rig.walk(far > 14 ? 0 : -(dx * Math.sin(m.hull) + dz * Math.cos(m.hull)) < 0 ? -far : far, Math.atan2(Math.sin(m.hull - was), Math.cos(m.hull - was)), dt, !still);
      m.o.position.set(x, m.lift, z); m.o.castShadow = shade.sees(x, z, m.lift > 8 ? 75 : 34, m.lift); 
      if (m.o.castShadow) { m.rig.pose(m.hull, m.aim, still); m.rig.seenAt?.(sharpAt(m.o.position)); }
      if (m.o.castShadow && !m.fly && !(mine >= 0 && u.side === 1 && (u.hid || unseen(b, u)))) gives(m, u, x, z, far > 14 ? 0 : far / Math.max(dt, 1e-3), dt);
      
      if (u.chassis === 'longbow' && V.set(x, 0, z).project(camera).y < -1.12) { m.o.visible = false; continue; }
      m.rig.through.visible = mine >= 0 && near(u.x, u.y, 150) && hidden(x, m.lift, z);
      if (WAKE[u.chassis] && m.stand < 0.6 && !m.fly) wakes(m, u, x, z);
      if (m.rig.stomp && m.stand < 0.6 && near(u.x, u.y, 170)) { fx.splash(x, z, 12); if (near(u.x, u.y, 90)) eye.shake = Math.max(eye.shake, 0.3); }
      const other = mine >= 0 && u.side === 0 && u.cmd !== mine && u.chassis !== 'cart'; const coat = other ? kin : solid; if (!m.rig.hip) m.o.material = coat;
      if (u.chassis === 'mauler') { 
        const hides = doing && u.mark <= b.tick; m.o.material = hides ? ghost : coat; m.o.castShadow = m.o.castShadow && !hides; if (hides) m.rig.through.visible = false;
        if (mine >= 0 && u.side === 1 && unseen(b, u)) { m.o.visible = false; continue; }
      }
      if (u.hid && mine >= 0) { 
        if (u.side === 1) { m.o.visible = false; m.rig.through.visible = false; continue; } if (u.cmd === mine) ring(x, z, c.r / 1000 + 3.2, 0xb6e04a);
      }
      if (u.hp * 3 < u.maxHp && near(u.x, u.y, 170) && Math.random() < dt * 5) fx.smoulder(x, m.lift + 6, z, 1.9, 8, 2, 0x1c1a17);
      const r = c.r / 1000 + 1.6;
      const foot = 0.6 + m.stand; if (u.side === 0 && u.house === 1 && u.chassis !== 'cart') ring(x, z, r + 0.6, 0x4f8a72, foot); 
      if (u.cmd === mine) { 
        const on = chosen.has(u.id); const at = c.flies ? m.lift - 2.5 : foot; ring(x, z, r + 0.6, on ? 0xffffff : 0xa39f8c, at); if (on) ring(x, z, r + 1.7, 0xffffff, at);
        pin(x, m.lift + ({ longbow: 21 }[u.chassis] ?? 15.5), z, on ? 0.021 : 0.016, on ? 0xffffff : 0xd6ceb8);
      }
      const does = hint?.who.find((o) => o.id === u.id);
      if (does) { 
        const beat = still ? 0.5 : (time * 0.9) % 1; const t = does.to ? units.get(does.to) : null; const to = t && { x: t.sx ?? t.x / 1000, z: t.sz ?? t.y / 1000 };
        if (to) { dots({ x, z }, to); ring(to.x, to.z, 8 + 6 * (1 - beat), BRASS, 0.9); ring(to.x, to.z, 8, BRASS, 0.9); }
        else if (u.chassis === 'longbow') { const reach = PLANTED_REACH(u) / 1000; const way = Math.atan2(u.fx, u.fy); for (let i = -9; i <= 9; i += 1) ring(x + Math.sin(way + i * 0.07) * reach, z + Math.cos(way + i * 0.07) * reach, 1.2, BRASS, 0.9); }
        else { const reach = { bastion: skillOf(u).reach / 1000, mauler: skillOf(u).seenAt / 1000 }[u.chassis] || r + 4; ring(x, z, reach, BRASS, 0.9); ring(x, z, reach * (0.55 + 0.45 * beat), BRASS, 0.9); }
      }
      if (u.mark > b.tick && mine >= 0) { 
        for (const k of [0, 0.5]) { const p = still ? k : (time * 0.8 + k) % 1; ring(x, z, r + 1.5 + 9 * (1 - p), BRASS, 0.8); }
        if (na < 40) { M.compose(V.set(x, m.lift + (u.chassis === 'longbow' ? 21 : 15.5) + (still ? 0 : Math.sin(time * 6) * 0.5), z), Q.setFromAxisAngle(UP, still ? 0 : time * 2), S.set(1, 1, 1)); arrows.setMatrixAt(na, M); na += 1; }
      }
      if (doing && (u.chassis === 'trooper' || u.chassis === 'longbow')) { ring(x, z, r + 1.8, BONE, foot); ring(x, z, r + 2.6, BONE, foot); }
      if (doing && u.chassis === 'bastion' && nd < 12) {
        m.dome = Math.min(1, (m.dome ?? 1) + dt * 4); const left = Math.min(1, (u.until - b.tick) / 8); const s = SKILLS.bastion.reach / 1000 * (still ? 1 : span(0, 1, m.dome) * left);
        if (s > 0.1) { M.compose(V.set(x, 0, z), Q.identity(), S.set(s, s * 0.5, s)); domes.setMatrixAt(nd, M); domes.setColorAt(nd, C.set(HOUSES[u.side].glow)); M.compose(V.set(x, 0.7, z), Q, S.set(s, 1, s)); edges.setMatrixAt(nd, M); edges.setColorAt(nd, C); nd += 1; }
      }
      if (mine >= 0 && (u.hp < u.maxHp || (u.cmd === mine && !quiet))) { 
        const y = m.lift + ({ longbow: 17, leg: 20 }[u.chassis] ?? 11.5); const wide = u.cmd === mine ? 7 : 5.5; const part = Math.max(0, u.hp / u.maxHp);
        bar(x, y, z, wide + 0.5, 1.05, 0x070605);
        bar(x - (wide * (1 - part)) / 2, y, z + 0.05, wide * part, 0.55, u.side ? 0xff7a1a : u.cmd !== mine ? 0x4f8a72 : part > 0.35 ? 0x7fe3b5 : 0xe8c04a);
      }
    }

    own.visible = !!zone; 
    for (const p of world.pads) p.visible = !zone;
    if (zone) marks.forEach((m, i) => { const k = b.beacons[i]; m.rim.visible = k.y < zone.y0 || k.y > zone.y1; }); else for (const m of marks) m.rim.visible = !film;
    if (film) for (const p of world.pads) p.visible = false;
    if (zone) {
      const [x0, x1, z0, z1] = [zone.x0, zone.x1, zone.y0, zone.y1].map((v) => v / 1000); const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2.2);
      const [fill, ...sides] = own.children; fill.position.set((x0 + x1) / 2, 0.45, (z0 + z1) / 2); fill.scale.set(x1 - x0, 1, z1 - z0); fill.material.opacity = 0.016 + 0.006 * pulse; sides[0].material.opacity = 0.45 + 0.25 * pulse;
      [[(x0 + x1) / 2, z0, x1 - x0, 1], [(x0 + x1) / 2, z1, x1 - x0, 1], [x0, (z0 + z1) / 2, 1, z1 - z0], [x1, (z0 + z1) / 2, 1, z1 - z0]].forEach(([x, z, w, d], i) => { sides[i].position.set(x, 0.5, z); sides[i].scale.set(w, 1, d); });
    }
    if (marker && marker.t < 0.5) { marker.t += dt; ring(marker.x, marker.z, 3 + (0.5 - marker.t) * 14, marker.foe ? 0xff7a1a : 0xffffff, 0.8); }

    falling(dt); if (!film) thunder(dt); fx.draw(dt, camera, film ? FULL * film.flood : 0);
    waves = waves.filter((s) => { s.t += dt; const p = s.t / s.life; if (p < 1) ring(s.x, s.z, 1 + s.r * p, s.color, 0.9); return p < 1; });
    rings.count = nr; bars.count = nb; pins.count = np; domes.count = nd; edges.count = nd; arrows.count = na; arrows.instanceMatrix.needsUpdate = true;
    for (const m of [rings, bars, domes, edges, pins]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    picture.draw(scene, camera, still ? 0 : time, 1, night); CUT.value = 0; 
  }

  
  function quality(q) {
    fine = q; fx.amount = q.effects;
    sun.castShadow = q.shadows;
    resize(innerWidth, innerHeight, devicePixelRatio);
  }
  function resize(w, h, dpr) {
    renderer.setPixelRatio(Math.min(dpr, fine.pixelRatio));
    glass = h; renderer.setSize(w, h, false); picture.size(fine.picture);
    camera.aspect = w / h; camera.fov = h > w ? 52 : 46;
    camera.updateProjectionMatrix();
  }
  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(UP, 0);
  const cast = (nx, ny) => { ray.setFromCamera({ x: nx, y: ny }, camera); return ray; };
  
  const ground = (nx, ny) => cast(nx, ny).ray.intersectPlane(floor, new THREE.Vector3());
  
  
  const onScreen = (u) => V.set(u.x / 1000, (units.get(u.id)?.lift || 0) + 4, u.y / 1000).project(camera).clone();
  const look = {
    move(dx, dz) { eye.tx = Math.max(0, Math.min(W, eye.tx + dx)); eye.tz = Math.max(20, Math.min(H + 10, eye.tz + dz)); eye.hold = 0; },
    to(x, z, now) { eye.tx = x; eye.tz = z; if (now) { eye.x = x; eye.z = z; } },
    zoom(k) { eye.tfar = Math.max(65, Math.min(350, eye.tfar * k)); eye.hold = 0; },
    
    low(seconds) { eye.low = still ? 0 : 1; eye.hold = seconds; },
    far(v, now) { eye.tfar = v; if (now) eye.far = v; },
    get: () => ({ ...eye }),
  };
  
  let studio = null; const faces = new Map();
  function openStudio() {
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200); const room = new THREE.Scene();
    const lamp = new THREE.DirectionalLight(0xfff0dc, 4.2); lamp.position.set(-30, 60, -40); room.add(lamp, new THREE.HemisphereLight(0xdcdad0, 0x4a443a, 2.4));
    const cv = document.createElement('canvas'); const shot = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); shot.setSize(384, 384, false); shot.toneMapping = THREE.ACESFilmicToneMapping; room.environment = skyFor(shot, WEATHER).texture;
    return { cam, room, cv, shot };
  }
  function photo(geo) {
    studio ??= openStudio(); const { cam, room, cv, shot } = studio; const thing = new THREE.Mesh(geo, solid); room.add(thing);
    cam.position.set(-62, 38, -78); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const box = new THREE.Box3(); const a = geo.attributes.position; for (let i = 0; i < a.count; i += 3) box.expandByPoint(V.fromBufferAttribute(a, i).applyMatrix4(cam.matrixWorldInverse));
    const mid = box.getCenter(new THREE.Vector3()); const half = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * 0.52;
    Object.assign(cam, { left: mid.x - half, right: mid.x + half, top: mid.y + half, bottom: mid.y - half }); cam.updateProjectionMatrix();
    shot.render(room, cam); room.remove(thing);
    clearTimeout(studio.shuts); studio.shuts = setTimeout(() => { shot.dispose(); shot.forceContextLoss(); studio = null; }, 20000); 
    return cv.toDataURL('image/webp', 0.9);
  }
  const once = (key, take) => { if (!faces.has(key)) faces.set(key, take()); return faces.get(key); };
  
  const face = (m) => once(`${lookKey(m.chassis, lookOf(m))}${m.foe ? ' foe' : ''}`, () => photo(kitOf(m.chassis, m.foe ? 1 : 0, lookOf(m)).geo));
  
  const partFace = (chassis, part) => once(`${chassis} only ${part}`, () => { const { geo } = machineKit(chassis, 0, { parts: [part] }, true); const url = photo(geo); geo.dispose(); return url; });
  let war = null;
  
  const warMap = (o) => (war ??= createWarMap({ renderer, picture, sky: scene.environment, kits, solid, chance, still, ...o }));
  let yard = null;
  
  const bay = (o) => (yard ??= createBay({ renderer, picture, kitOf, solid, chance, still, ...o }));
  return { scene, warMap, bay, rigs: () => [...units.values()].map((m) => m.rig), face, partFace, setBattle, remember, show, draw, resize, quality, ground, onScreen, look, info: renderer.info };
}
