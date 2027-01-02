





import * as THREE from 'three';
import { CHASSIS, TICKS } from './sim/data.js';
import { HOUSES } from './machines.js';
import { join, shell, turned, coarse } from './armour.js';
import { tower } from './city.js';
import { createMachine, machineKit } from './machineRig.js';
import { lookKey, lookOf } from './machineLook.js';
import { createEffects } from './effects.js';
import { createCrew } from './crew.js';
import { ruin } from './surfaces.js';
import { begin, SPOT } from './trial.js';
import { skyFor } from './picture.js';

const AIR = 0x54524b; 
const STEEL = 0x5a5850; const DARK = 0x24231f; const BONE = 0xb9ae94; const GREEN = 0x2f5a4c; const LAMP = 0xffd9a0;
const ROOM = { wide: 38, back: 32, front: -24, high: 36 };
const LENS = 0.30; 
const FILM = 4.2; 
const OUT = 18; 
const ease = (t) => { const p = Math.max(0, Math.min(1, t)); return p * p * (3 - 2 * p); };
const SIDES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, -1, 0]]];


export function slab(at, size, color, roll = 0, pitch = 0) {
  const c = new THREE.Color(color); const pos = []; const nor = []; const col = []; const rim = []; const turn = new THREE.Euler(pitch, 0, roll); const v = new THREE.Vector3();
  for (const [n, u] of SIDES) {
    const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; const long = Math.abs(u[0] * size[0] + u[1] * size[1] + u[2] * size[2]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      v.set(...[0, 1, 2].map((i) => (n[i] + u[i] * a + w[i] * b) * size[i] * 0.5)).applyEuler(turn); pos.push(v.x + at[0], v.y + at[1], v.z + at[2]);
      v.set(...n).applyEuler(turn); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); rim.push(a < 0 ? 0 : long, long);
    }
  }
  return { pos, nor, col, rim };
}


function gantry(s) {
  const out = []; const [w, d] = [5, 15]; const x0 = s * 0.2; const x1 = s * (w + 0.2); const mid = (x0 + x1) / 2;
  for (const x of [x0 + s * 0.3, x1]) for (const z of [-d / 2, 0, d / 2]) out.push(slab([x, 7.6, z], [0.34, 15.2, 0.34], STEEL));
  for (const y of [5.2, 10.4]) {
    out.push(slab([mid, y, 0], [w, 0.28, d], DARK), slab([x0, y, 0], [0.22, 0.5, d], BONE));
    for (const h of [0.55, 1.1]) out.push(slab([x1, y + h, 0], [0.09, 0.09, d], BONE)); for (const z of [-d / 2, d / 2]) out.push(slab([mid, y + 1.1, z], [w, 0.09, 0.09], BONE));
  }
  for (const [y, k] of [[2.6, 1], [7.8, -1], [12.9, 1]]) out.push(slab([x1, y, 0], [0.16, 0.16, d * 1.05], STEEL, 0, k * 0.33));
  for (let i = 0; i < 21; i += 1) out.push(slab([x1 - s * 1.2, 0.5 + i * 0.5, d / 2 + 0.2], [0.8, 0.07, 0.07], BONE)); for (const k of [-0.42, 0.42]) out.push(slab([x1 - s * 1.2 + k, 5.4, d / 2 + 0.2], [0.09, 10.8, 0.09], BONE));
  out.push(slab([mid, 15.3, 0], [w + 1, 0.3, d + 0.6], STEEL)); return out;
}


function hall() {
  const { wide: W, back: B, front: F, high: H } = ROOM; const steel = []; const front = []; const lamps = [];
  for (let z = F + 4; z <= B; z += 11) for (const s of [-1, 1]) {
    steel.push(slab([s * W, H / 2, z], [2.2, H, 1.6], STEEL), slab([s * (W - 4.5), H - 3, z], [11, 1.1, 1.2], STEEL, s * -0.52), slab([s * (W - 1.3), 9, z], [0.5, 18, 2.4], GREEN));
    steel.push(slab([0, H, z], [W * 2, 1.8, 1.4], STEEL)); lamps.push([s * 15, H - 2.6, z]);
  }
  for (let x = -30; x <= 30; x += 12) steel.push(slab([x, H / 2, B], [1.5, H, 2], STEEL));
  for (const y of [13, 24]) steel.push(slab([0, y, B - 0.9], [W * 2, 1, 1.2], STEEL)); 
  steel.push(slab([0, 13.7, B - 3], [W * 2, 0.35, 4.6], DARK), slab([0, 14.9, B - 5.2], [W * 2, 0.1, 0.1], BONE), slab([0, 14.3, B - 5.2], [W * 2, 0.08, 0.08], BONE));
  for (const [y, r] of [[28, 0.9], [30.4, 0.6], [20.4, 0.5]]) steel.push(turned([[-W, y, B - 2], [W, y, B - 2]], [[0, r], [1, r]], y > 29 ? GREEN : DARK, { along: 1, seams: [0.2, 0.5, 0.8] }));
  for (const [x, n] of [[-25, 3], [23, 2], [27, 1]]) for (let i = 0; i < n; i += 1) steel.push(slab([x + i * 0.5, 1.4 + i * 2.5, B - 6.5], [4.4, 2.4, 3.2], i % 2 ? GREEN : DARK), slab([x + i * 0.5, 1.4 + i * 2.5, B - 8.15], [4.5, 0.3, 0.1], BONE));
  for (const s of [-1, 1]) front.push(slab([s * (W - 4), H / 2, F], [8, H, 3], STEEL), slab([s * (W - 8.4), H / 2, F + 0.4], [0.9, H, 3.4], BONE));
  front.push(slab([0, H - 3, F], [W * 2, 6, 3], STEEL), slab([0, H - 6.3, F + 0.4], [W * 2, 0.9, 3.4], BONE));
  return { steel, front, lamps };
}







export function createBay({ renderer, picture, kitOf, solid, chance, still, hear = () => {}, sky = skyFor(renderer, { sky: 0x6a675f, top: 0x15171a, ground: 0x1d1a16, sun: 0xffdcae }) }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(AIR); scene.fog = new THREE.Fog(AIR, 90, 330);
  scene.environment = sky.texture;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 700);
  const dome = new THREE.HemisphereLight(0x9fb0ac, 0x3a3026, 0.75); scene.add(dome);
  const sun = new THREE.DirectionalLight(0xffe6c4, 3.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.12; sun.shadow.bias = -0.0008;
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 220 }); sun.position.set(-46, 74, -66); scene.add(sun, sun.target);
  const warm = new THREE.PointLight(LAMP, 620, 60, 1.8); warm.position.set(17, 23, -6); const weld = new THREE.PointLight(0xbfe0ff, 0, 34, 1.7); scene.add(warm, weld);

  const stone = ruin([0.020, 0.018, 0.015]); const white = new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true });
  const mesh = (parts, mat, shadow = true) => { const m = new THREE.Mesh(join(parts), mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };
  const { wide: W, back: B, front: F, high: H } = ROOM; const room = hall();
  coarse(true); const far = chance(11); const ruins = Array.from({ length: 11 }, (_, i) => ({ geo: join(tower(far, { w: 14 + far() * 14, d: 14 + far() * 9, floors: 5 + Math.floor(far() * 13), bite: 0.2 + far() * 0.5, hurt: far() * 6.28, twist: far() - 0.5, m: 18 })), x: (i % 2 ? 1 : -1) * (46 + far() * 95), z: -130 - i * 17, lean: (far() - 0.5) * 0.25 })); coarse(false);
  for (const t of ruins) { const m = new THREE.Mesh(t.geo, stone); m.position.set(t.x, -2, t.z); m.rotation.z = t.lean; scene.add(m); }
  const walls = mesh([slab([0, H / 2, B + 1], [W * 2, H, 1], 0x56524a), ...[-1, 1].map((s) => slab([s * (W + 1), H / 2, (B + F) / 2], [1, H, B - F], 0x4c4841)), slab([0, H + 1, (B + F) / 2], [W * 2, 1, B - F], 0x2b2925)], stone, false);
  mesh([slab([0, -0.5, (B + F) / 2], [W * 2, 1, B - F], 0x6b665c), slab([0, -0.62, -330], [900, 1, 612], 0x5b5344)], stone, false);
  mesh(room.steel, solid, false); const front = mesh(room.front, solid, false);
  
  const lines = []; for (const s of [-1, 1]) { lines.push(slab([s * 12.5, 0.03, -3], [0.5, 0.04, 38], BONE)); for (let z = -22; z < 16; z += 3.2) lines.push(slab([s * 13.7, 0.03, z], [0.45, 0.04, 2], 0x9a7a34)); } mesh(lines, stone, false);
  
  const posts = new THREE.Group(); scene.add(posts); { const on = []; for (let i = 1; i <= 4; i += 1) for (const s of [-1, 1]) on.push(slab([s * 15, i === 4 ? 4 : 2.2, -i * 25], [0.5, i === 4 ? 8 : 4.4, 0.5], i === 4 ? HOUSES[0].glow : LAMP)); const m = new THREE.Mesh(join(on), white); posts.add(m); }
  const glass = new THREE.Mesh(join(room.lamps.map(([x, y, z]) => slab([x, y, z], [5, 0.25, 0.8], LAMP))), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xffe2b0 })); scene.add(glass); glass.material.color.multiplyScalar(2.2);
  const towers = [-1, 1].map((s) => { const g = new THREE.Group(); const m = new THREE.Mesh(join(gantry(s)), solid); m.castShadow = true; m.receiveShadow = true; g.add(m); scene.add(g); return g; });
  
  const crane = new THREE.Group(); scene.add(crane); { const m = new THREE.Mesh(join([-1.6, 1.6].map((z) => slab([0, 29, z], [W * 2 - 4, 1.5, 0.8], 0x9a7a34)).concat(slab([0, 30.2, 0], [5, 1.6, 4.6], DARK))), solid); crane.add(m); }
  const cable = new THREE.Mesh(join([-0.7, 0.7].map((x) => slab([x, 0.5, 0], [0.13, 1, 0.13], DARK))), solid); const hook = new THREE.Mesh(join([slab([0, 0.9, 0], [2, 1.1, 0.8], 0x9a7a34), shell([[0, 0.4, 0], [0, -0.5, 0.1], [0.5, -0.9, 0], [0.8, -0.4, 0]], [[0, 0.16, 0.16], [1, 0.1, 0.1]], { color: STEEL, form: 'round' })]), solid); crane.add(cable, hook);

  const fx = createEffects(scene, { still, seen: () => true }); const crew = createCrew(scene, { still });
  const bar = [0x0a0908, 0xff7a1a].map((color, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false, transparent: true, fog: false })); m.renderOrder = 9 + i; m.visible = false; scene.add(m); return m; });

  
  let here = null; 
  let load = null; 
  const onlyParts = new Map(); const V = new THREE.Vector3(); const C = new THREE.Color();
  const own = (m) => kitOf(m.chassis, 0, lookOf(m));
  function put(m) {
    if (here) { scene.remove(here.rig.mesh); here.rig.dispose(); }
    const kit = own(m); kit.geo.boundingBox || kit.geo.computeBoundingBox(); const box = kit.geo.boundingBox; const rig = createMachine(kit, solid); scene.add(rig.mesh);
    here = { m, key: lookKey(m.chassis, lookOf(m)), rig, box, low: Math.max(0, 2.6 - box.min.y) * (CHASSIS[m.chassis].flies ? 1 : 0), drop: 1 };
  }
  
  function loose(now, was) {
    const [a, b] = [lookOf(now), lookOf(was)]; const look = { branch: a.branch !== b.branch ? a.branch : 0, parts: a.parts.filter((p) => !b.parts.includes(p)), paint: a.paint, gun: a.gun }; const gun = a.gun !== b.gun; if (!gun && !look.branch && !look.parts.length) return null;
    const key = `${lookKey(now.chassis, look)} only ${gun}`; if (!onlyParts.has(key)) { const { geo } = machineKit(now.chassis, 0, look, gun ? 'gun' : true); geo.computeBoundingBox(); onlyParts.set(key, geo); } return onlyParts.get(key);
  }
  function hang(geo, seconds, up, then = () => {}) { drop(); const m = new THREE.Mesh(geo, solid); m.castShadow = true; scene.add(m); load = { mesh: m, t: 0, seconds, up, then, box: geo.boundingBox }; }
  function drop() { if (load) { scene.remove(load.mesh); load = null; } }
  
  function show(m, { quick = false } = {}) {
    stop(); const key = lookKey(m.chassis, lookOf(m)); if (here?.key === key && here.m.weapon === m.weapon) { here.m = m; return; }
    const was = here?.m; if (quick || still || !was) { drop(); put(m); return; }
    if (was.chassis !== m.chassis) { drop(); put(m); here.drop = 0; return; }
    const more = loose(m, was); const less = loose(was, m); const paint = lookOf(m).paint !== lookOf(was).paint;
    if (more) { if (less) put({ ...was, weapon: m.weapon === was.weapon ? was.weapon : 'none', way: m.way, branch: 0, parts: was.parts.filter((p) => m.parts.includes(p)), ...(lookOf(m).branch !== lookOf(was).branch ? { way: 0 } : {}) }); here.m = m; here.key = key; hang(more, 0.85, false, () => { put(m); here.rig.heed(); sparks(more.boundingBox, 26); }); return; }
    put(m); here.rig.heed(); if (less) hang(less, 0.6, true); if (paint) for (let i = 0; i < 9; i += 1) fx.smoulder((Math.random() - 0.5) * 9, 2 + Math.random() * 8, (Math.random() - 0.5) * 8, 1.3, 2, 0.7, 0xb9ae94);
  }
  
  function fitted() { if (!here || load || still) return; here.rig.heed(); sparks(here.box, 20); }
  const sparks = (box, n) => { box.getCenter(V); fx.spark(V.x, V.y + here.low, V.z - 1, n, 0xffd58a, 9, 0.16); };

  
  let film = null;
  
  function trial(was, now, came, { tell, over }) {
    stop(); drop(); const ticks = came.values.map((v, i) => (v === Infinity ? 0 : came.ticks[i])); const most = Math.max(...ticks, 20);
    film = { two: [was, now], came, tell, over, i: -1, run: null, wait: 0, gone: 0, rate: Math.max(1, most / TICKS / FILM), most, others: [], out: ['run', 'hit', 'stand', 'reach'].includes(came.plan.kind) }; next();
  }
  function next() {
    clear(); const { two, came } = film; film.i += 1; if (film.i > 1) { const { over } = film; stop(); over(); return; }
    const m = two[film.i]; put(m); const run = begin(m, came.plan, two[1 - film.i]); film.run = run; film.clock = 0; film.wait = still ? 0.2 : film.i ? 0.55 : 0.9; film.after = 0; film.turn = came.plan.behind ? -1 : 1;
    if (film.out) for (const u of run.b.units) if (u !== run.u) { const rig = createMachine(kitOf(u.chassis, u.side, {}), solid); scene.add(rig.mesh); film.others.push({ u, rig, fell: 0 }); }
  }
  function clear() { for (const o of film?.others || []) { scene.remove(o.rig.mesh); o.rig.dispose(); } if (film) film.others = []; for (const b of bar) b.visible = false; }
  function stop() { if (!film) return; const m = film.two[1]; clear(); film = null; fx.clear(); put(m); sun.intensity = 3.6; }
  const at = (u, k) => [(((u.wasX ?? u.x) + (u.x - (u.wasX ?? u.x)) * k) / 1000 - SPOT.x / 1000) * film.turn, (((u.wasY ?? u.y) + (u.y - (u.wasY ?? u.y)) * k) / 1000 - SPOT.y / 1000) * film.turn - film.gone];
  const high = (u) => (CHASSIS[u.chassis].flies ? (u !== film.run.u ? 14 : film.out ? 9 : here.low) : 0);
  function stage(o, u, k, dt) { 
    const [x, z] = at(u, k); const hull = Math.atan2(-u.fx * film.turn, -u.fy * film.turn); const t = film.run.b.units[u.target - 1]; let aim = hull;
    if (t) { const [tx, tz] = at(t, k); aim = Math.atan2(-(tx - x), -(tz - z)); }
    const moved = Math.hypot(x - (o.sx ?? x), z - (o.sz ?? z)); o.sx = x; o.sz = z; o.rig.using = film.run.b.tick > 0 && u.until > film.run.b.tick; o.rig.walk(moved, 0, dt, !still); o.rig.mesh.position.set(x, high(u), z); o.rig.pose(hull, aim, still);
    if (moved > 0.1 && !still && Math.random() < 0.5) fx.smoulder(x, 0.6, z + 3, 1.6, 2, 0.9, 0x6a645a); return [x, z];
  }
  function happened(events) {
    const { run } = film; const who = (id) => (id === run.u.id ? here : film.others.find((o) => o.u.id === id));
    for (const e of events) {
      if (e.kind === 'shot' && film.out) {
        const a = who(e.id); const t = who(e.to); if (!a || !t) continue; if (!still) a.rig.fire();
        
        if (t === here) { if (time - (film.struck ?? -1) < 0.8) continue; film.struck = time; }
        const [x, z] = at(run.b.units[e.to - 1], 1); const y = high(run.b.units[e.to - 1]) + 4.5; if (t !== here && !still) t.rig.hit(0.3);
        if (e.weapon === 'claws') { fx.slash(x, 3, z + 2, 0); fx.spark(x, 4, z + 1, 9, 0xfff0c0, 13, 0.4); continue; }
        const mouth = (v) => a.rig.muzzle(v).add(a.rig.mesh.position); mouth(V); fx.shot(e.weapon, { x: V.x, y: V.y, z: V.z }, { x, y, z }, HOUSES[run.b.units[e.id - 1].side].glow, mouth);
      } else if (e.kind === 'down') { const o = who(e.id); const [x, z] = at(run.b.units[e.id - 1], 1); fx.blast(x, 4 + high(run.b.units[e.id - 1]), z, 13, 0.5); fx.scrap(x, 5, z, 10, 0x6a6458, 13, 1.1); if (o) { o.down = true; o.mirror = e.id % 2 === 1; } } else if (e.kind === 'skill') here.rig.heed();
    }
    hear(events, run);
  }
  function play(dt) {
    const { run, came } = film; const mine = came.values[film.i];
    if (film.wait > 0) { film.wait -= dt; if (film.out) film.gone = film.i || still ? OUT : OUT * ease(1 - film.wait / 0.9); }
    else if (!run.done && !(mine === Infinity && run.b.tick >= film.most * 1.15)) { film.clock += dt * TICKS * film.rate; while (film.clock >= 1 && !run.done) { film.clock -= 1; run.step(); happened(run.b.events); run.b.events.length = 0; } } else { film.after += dt; if (film.after > (film.i ? 1.5 : 0.9)) { next(); return; } }
    const k = Math.min(1, film.clock); if (!here.down) stage(here, run.u, k, dt); else if (here.fell < 1) { here.fell = Math.min(1, (here.fell || 0) + dt); here.rig.fall(here.fell, here.hull || 0, here.hull || 0, here.mirror); }
    for (const o of film.others) { if (o.down) { o.fell = Math.min(1, o.fell + dt); o.rig.fall(o.fell, Math.PI, Math.PI, o.mirror); o.rig.mesh.position.y = high(o.u) * (1 - o.fell); } else stage(o, o.u, k, dt); }
    const foe = came.plan.kind === 'hit' ? run.foe : came.plan.kind === 'stand' ? run.u : null;
    if (came.plan.kind === 'mend' && run.u.hp > (film.hp ?? run.u.hp) && !still) { const { box } = here; fx.spark((Math.random() - 0.5) * box.max.x * 1.2, here.low + box.max.y * (0.3 + Math.random() * 0.5), box.min.z * 0.6, 7, 0xbff5dc, 5, 0.16); } film.hp = run.u.hp; 
    if (foe && foe.hp > 0) { const [x, z] = at(foe, k); const wide = film.out ? 11 : 7; const part = foe.hp / foe.maxHp; bar.forEach((b, i) => { b.visible = true; b.quaternion.copy(camera.quaternion); b.scale.set(i ? wide * part : wide + 0.5, i ? 0.8 : 1.3, 1); b.position.set(x, high(foe) + (foe === run.u ? here.box.max.y + 2.2 : 12.5), z); }); sun.intensity = film.out ? 2.6 : 3.6; bar[1].material.color.set(foe.side ? 0xff7a1a : 0x7fe3b5); bar[1].position.addScaledVector(V.set(-1, 0, 0).applyQuaternion(camera.quaternion), (wide * (1 - part)) / 2); } else for (const b of bar) b.visible = false;
    film?.tell(film.i, run, Math.min(run.b.tick + film.clock, mine === Infinity ? Infinity : came.ticks[film.i]) / TICKS, film.most / TICKS);
  }

  
  const eye = { at: new THREE.Vector3(0, 6, 0), from: new THREE.Vector3(-20, 3, -34), turn: -0.5, drag: -0.5, set: false }; const A = new THREE.Vector3(); const P = new THREE.Vector3();
  let frame = { left: 0, top: 0, right: 1, bottom: 1 };
  
  function lay(rect) { frame = rect; }
  function look(dt, time) {
    const size = renderer.getSize(new THREE.Vector2()); const [w, h] = [Math.max(40, frame.right - frame.left), Math.max(40, frame.bottom - frame.top)];
    camera.aspect = size.x / size.y; camera.fov = (Math.atan((LENS * size.y) / h) * 360) / Math.PI; camera.setViewOffset(size.x, size.y, size.x / 2 - (frame.left + frame.right) / 2, size.y / 2 - (frame.top + frame.bottom) / 2, size.x, size.y);
    eye.turn += (eye.drag - eye.turn) * (still ? 1 : 1 - Math.exp(-dt * 9)); const { box, low } = here; const top = (box.max.y + low) * (here.m.chassis === 'longbow' ? 1.25 : 1); const wide = Math.max(box.max.x - box.min.x, (box.max.z - box.min.z) * 0.9);
    if (film?.out) { const u = film.run.u; const [, z] = film.others.length || film.came.plan.kind === 'run' ? at(u, 1) : [0, 0]; A.set(-1, 6, -40 + z * 0.4); P.set(19, 13.5, 27); if (film.came.plan.kind === 'hit' && here.m.weapon === 'claws') { A.set(0, 4.5, -23); P.set(19, 8, 9); } } else {
      const a = eye.turn + (still ? 0 : Math.sin(time * 0.17) * 0.07); const far1 = Math.max((top * 1.08) / (2 * LENS), (wide * 1.04 * h) / (2 * LENS * w)) + Math.max(wide * 0.28, -box.min.z * 0.8); A.set(0, top * 0.47, 0); P.set(Math.sin(a) * far1, 2.1, -Math.cos(a) * far1);
    }
    const k = still || !eye.set ? 1 : 1 - Math.exp(-dt * 4.2); eye.set = true; eye.at.lerp(A, k); eye.from.lerp(P, k); camera.position.copy(eye.from); camera.lookAt(eye.at); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    front.visible = camera.position.z > F + 4; walls.visible = true; posts.visible = !!film?.out && film.came.plan.kind === 'run';
  }
  
  const turn = (k) => { eye.drag = Math.max(-1.05, Math.min(1.05, eye.drag + k)); };

  let time = 0; let arc = 0; let lit = 0;
  function draw(dt) {
    time += dt; if (!here) return;
    if (film) play(dt);
    else {
      if (here.drop < 1) { here.drop = Math.min(1, here.drop + dt * 1.9); if (here.drop === 1) { here.rig.land(); fx.gust(0, 0, 6, 12); } }
      const up = here.low + (1 - here.drop) ** 2 * 26; here.rig.walk(0, 0, dt, false); here.rig.mesh.position.set(0, up, 0); here.rig.pose(0, still ? 0 : Math.sin(time * 0.35) * 0.16, still);
    }
    
    let low = 24; let x = Math.sin(time * 0.11) * (still ? 0 : 9); let z = 9;
    if (load) {
      load.t = Math.min(1, load.t + dt / load.seconds); const p = load.up ? ease(load.t) ** 2 : 1 - ease(load.t); const lift = p * 15; load.mesh.position.set(0, here.low + lift, 0); load.box.getCenter(V); x = V.x; z = V.z; low = load.box.max.y + here.low + lift + 1.4;
      if (load.t >= 1) { const { then } = load; drop(); then(); }
    }
    crane.position.z += (z - crane.position.z) * (still ? 1 : 1 - Math.exp(-dt * 7)); hook.position.x += (x - hook.position.x) * (still ? 1 : 1 - Math.exp(-dt * 7)); hook.position.y += (low - hook.position.y) * (still ? 1 : 1 - Math.exp(-dt * 9)); cable.position.set(hook.position.x, hook.position.y + 1.2, 0); cable.scale.y = 29 - hook.position.y; crane.visible = !film?.out;
    
    const { box } = here; towers.forEach((g, i) => { const s = i ? 1 : -1; const to = s * (film?.out ? 31 : (i ? box.max.x : -box.min.x) + 1.5); g.position.x += (to - g.position.x) * (still || !g.userData.set ? 1 : 1 - Math.exp(-dt * 4)); g.userData.set = true; g.position.z = Math.max(9, box.max.z * 0.5 + 6); });
    crew.draw(dt, time, { box, low: here.low, left: towers[0].position.x, right: towers[1].position.x, away: !!film?.out, load: !!load, eye: camera.position });
    
    if (!still && !film) { const on = Math.sin(time * 0.9) > -0.2; lit += ((on ? 1 : 0) - lit) * (1 - Math.exp(-dt * 5)); weld.intensity = lit * (18 + 8 * Math.sin(time * 11) * Math.sin(time * 3.1)); const w = crew.welds(V); weld.position.copy(w).add(P.set(-0.6, 0.5, -6)); if (on && (arc -= dt) < 0) { arc = 0.06; fx.spark(w.x, w.y, w.z, 2, 0xffe2a8, 4, 0.1); } } else weld.intensity = 0;
    look(dt, time); fx.draw(dt, camera); picture.draw(scene, camera, still ? 0 : time, 0);
  }
  return { scene, show, fitted, trial, stop, lay, turn, draw, get trying() { return !!film; }, 
    get at() { return here && { key: here.key, points: here.rig.mesh.geometry.attributes.position.count, load: load && { y: load.mesh.position.y, up: load.up }, z: here.rig.mesh.position.z, foes: film ? film.others.length : 0, eye: camera.position.clone(), towers: towers.map((g) => g.position.x), weld: weld.intensity }; } };
}
