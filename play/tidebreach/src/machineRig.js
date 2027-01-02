










import * as THREE from 'three';
import { machineParts, gunsOf, TREAD } from './cityMachines.js';
import { liveryOf, addOns } from './machineLook.js';
import { join, rough } from './armour.js';
import { MOTION } from './machineMotion.js';

const A = new THREE.Matrix4(); const B = new THREE.Matrix4(); const L = new THREE.Matrix4(); const T = new THREE.Matrix4();
const P = new THREE.Vector3(); const H = new THREE.Vector3(); const D = new THREE.Vector3(); const Q = new THREE.Quaternion(); const ONE = new THREE.Vector3(1, 1, 1);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const WADES = new Set(['trooper', 'bastion', 'longbow', 'mauler']); const MUD = new THREE.Color(0x2b2118);

function mud(geo) {
  const p = geo.attributes.position; const c = geo.attributes.color;
  for (let i = 0; i < p.count; i += 1) { const k = Math.max(0, Math.min(1, 1 - p.getY(i) / 3.4)) * 0.8; c.setXYZ(i, c.getX(i) + (MUD.r - c.getX(i)) * k, c.getY(i) + (MUD.g - c.getY(i)) * k, c.getZ(i) + (MUD.b - c.getZ(i)) * k); }
}

export const SLACK = 0.13;

export const SHADE = 0.3;

export const FAR_PX = 8;




export function machineKit(chassis, side, look = {}, only = false) {
  const kit = kitOnce(chassis, side, look, only); if (only) return kit;
  for (const [name, metres] of [['light', SLACK], ['shade', SHADE]]) { rough(metres); try { kit[name] = kitOnce(chassis, side, look, only).geo; } finally { rough(0); } }
  for (const k of ['normal', 'color', 'rim']) kit.shade.deleteAttribute(k); return kit;
}
function kitOnce(chassis, side, look, only) {
  const h = liveryOf(side, look.paint); const m = machineParts(chassis, side, true, h, look.gun || null); const more = addOns(chassis, h, look, m); m.muzzle = more.muzzle;
  const made = m.parts.map((p, i) => join(only === 'gun' ? gunsOf(p) : [only ? [] : p, more.on[i] || []])); const n = made.map((g) => g.attributes.position.count);
  const geo = new THREE.BufferGeometry(); const total = n.reduce((a, b) => a + b, 0);
  for (const k of ['position', 'normal', 'color']) { const all = new Float32Array(total * 3); let i = 0; for (const g of made) { all.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } geo.setAttribute(k, new THREE.BufferAttribute(all, 3)); }
  const rim = new Float32Array(total * 2).fill(9); for (let k = 1; k < rim.length; k += 2) rim[k] = 18;
  let at = 0; for (const g of made) { if (g.attributes.rim) rim.set(g.attributes.rim.array, at); at += g.attributes.position.count * 2; } geo.setAttribute('rim', new THREE.BufferAttribute(rim, 2));
  if (WADES.has(chassis)) mud(geo);
  const part = new Uint8Array(total * 4); const weight = new Uint8Array(total * 4); let i = 0;
  n.forEach((c, id) => { for (const end = i + c; i < end; i += 1) { part[i * 4] = id; weight[i * 4] = 255; } });
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(part, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  geo.computeBoundingSphere();
  return { geo, chassis, muzzle: m.muzzle, legs: m.legs, treads: m.treads, count: m.parts.length, motion: MOTION[chassis], reach: geo.boundingSphere.radius + 12 };
}


function read(clip, t, loop, into) {
  const { rows } = clip; const n = loop ? rows.length : rows.length - 1; const f = loop ? (t - Math.floor(t)) * n : Math.min(1, Math.max(0, t)) * n;
  const i = Math.min(Math.floor(f), n - 1); const a = rows[i]; const b = rows[(i + 1) % rows.length]; const k = f - i;
  for (let j = 0; j < a.length; j += 1) into[j] = a[j] + (b[j] - a[j]) * k;
  return into;
}
const qa = new THREE.Quaternion(); const qb = new THREE.Quaternion();

function add(a, b, at, much) {
  qa.set(a[at], a[at + 1], a[at + 2], a[at + 3]).normalize(); qb.set(b[at] * much, b[at + 1] * much, b[at + 2] * much, 1 + (b[at + 3] - 1) * much).normalize(); qa.multiply(qb);
  a[at] = qa.x; a[at + 1] = qa.y; a[at + 2] = qa.z; a[at + 3] = qa.w;
}

export function createMachine(kit, solid, ghost = null) {
  const { motion: how, legs } = kit; const bones = Array.from({ length: kit.count }, () => new THREE.Bone());
  const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()));
  skeleton.update = () => {}; 
  const make = (mat) => { const m = new THREE.SkinnedMesh(kit.geo, mat); m.bindMode = THREE.DetachedBindMode; m.bind(skeleton, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), kit.reach); return m; };
  const mesh = make(solid); mesh.castShadow = true;
  const through = ghost && make(ghost); if (through && kit.light) through.geometry = kit.light;
  if (through) mesh.add(through); 
  const turretAt = how.turret ? 7 : 0; const legAt = 7 + turretAt; const size = legAt + how.legs * 12;
  const stand = new Float32Array(size); for (let i = 3; i < 7; i += 4) stand[i + 3] = 1; if (turretAt) stand[13] = 1; for (let i = legAt; i < size; i += 4) stand[i + 3] = 1;
  const row = new Float32Array(size); const extra = new Float32Array(size); const below = new Float32Array(size); const parts = bones.map(() => new THREE.Matrix4());
  const pivot = new THREE.Vector3(...how.pivot); const back = new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z);
  const joint = legs.map((g) => ({ hip: new THREE.Vector3(...g.hip), knee: new THREE.Vector3(...g.knee), ankle: new THREE.Vector3(...g.ankle) }));
  const belt = [0, 0]; 
  const me = { mesh, through, kit, phase: Math.random(), going: 0, rest: Math.random(), speed: 0, push: 0, using: false, held: 0, act: null, bank: 0, nose: 0, low: 0, shot: null, hurt: null, parts };

  
  me.walk = (ahead, turned, dt, idle = true) => {
    const step = ahead + (legs.length ? Math.abs(turned) * 4 * (ahead < 0 ? -1 : 1) : 0);
    me.phase += step / how.stride + (!legs.length && idle ? dt * 0.16 : 0);
    const want = legs.length ? Math.min(1, Math.abs(step) / Math.max(dt, 1e-3) / 3) : 1;
    me.going += (want - me.going) * (1 - Math.exp(-dt * 9));
    const lean = kit.chassis === 'kestrel' ? 0.3 : kit.chassis === 'prowler' ? 0.1 : 0;
    if (kit.chassis === 'kestrel') me.nose += (Math.min(1, Math.abs(ahead) / Math.max(dt, 1e-3) / 20) * -0.16 - me.nose) * (1 - Math.exp(-dt * 5));
    me.bank += (Math.max(-1.6, Math.min(1.6, turned / Math.max(dt, 1e-3))) * lean - me.bank) * (1 - Math.exp(-dt * 5));
    [-1, 1].forEach((s, i) => { belt[i] += ahead - turned * s * 4.9; });
    const fast = ahead / Math.max(dt, 1e-3); me.speed += (fast - me.speed) * (1 - Math.exp(-dt * 4)); 
    me.push += (Math.max(-1, Math.min(1, (fast - me.speed) / 7)) - me.push) * (1 - Math.exp(-dt * 10));
    if (how.clips.idle) me.rest = (me.rest + dt / how.clips.idle.s) % 1;
    if (how.clips.brace) me.held = Math.max(0, Math.min(1, me.held + (me.using ? dt : -dt * 1.5) / how.clips.brace.s));
    for (const k of ['shot', 'hurt', 'act']) { const c = me[k]; if (c) { c.t += dt / how.clips[c.clip].s; if (c.t >= 1) me[k] = null; } }
  };
  
  me.fire = () => { me.arm = !me.arm; me.shot = how.clips.recoil ? { clip: 'recoil', t: 0.02 } : { clip: me.arm ? 'strike' : 'strike_r', t: 0.2 }; };
  
  me.hit = (hard) => { if (!me.hurt) me.hurt = { clip: 'hit', t: 0, much: Math.min(1, 0.3 + hard) }; };

  
  me.land = () => { if (how.clips.land) me.act = { clip: 'land', t: 0 }; };
  me.heed = () => { if (how.clips.heed && !me.act) me.act = { clip: 'heed', t: 0 }; };
  
  function layers() {
    const on = []; const { clips } = how; const rest = (1 - me.going) * (1 - me.held);
    if (clips.idle && rest > 0.01) on.push({ clip: 'idle', t: me.rest, much: rest, loop: true });
    if (clips.lean && Math.abs(me.push) > 0.01) on.push({ clip: 'lean', t: 0.5 + me.push / 2, much: 1 });
    if (me.act) on.push({ clip: me.act.clip, t: me.act.t, much: 1 });
    if (me.held > 0) on.push({ clip: 'brace', t: me.held, much: clips.stalk ? 1 - me.going : 1, after: true });
    for (const c of [me.shot, me.hurt]) if (c) on.push({ clip: c.clip, t: c.t, much: c.much ?? 1, after: true });
    return on;
  }

  const part = (at, m) => { 
    P.set(row[at] + pivot.x, row[at + 1] + pivot.y, row[at + 2] + pivot.z); Q.set(row[at + 3], row[at + 4], row[at + 5], row[at + 6]).normalize();
    return m.compose(P, Q, ONE).multiply(back);
  };
  const seat = (i, m) => { parts[i].copy(m); m.toArray(skeleton.boneMatrices, i * 16); };
  
  function limb(i, at, base, from, on, to) {
    Q.set(row[at], row[at + 1], row[at + 2], row[at + 3]).normalize(); L.makeRotationFromQuaternion(Q); D.copy(from).applyQuaternion(Q); L.setPosition(on.x - D.x, on.y - D.y, on.z - D.z);
    if (to) on.add(D.copy(to).sub(from).applyQuaternion(Q));
    seat(i, T.multiplyMatrices(base, L));
  }
  function lay(hull, aim, own, on = []) {
    A.makeRotationY(hull); part(0, B);
    if (me.bank || me.nose) B.premultiply(L.makeRotationZ(me.bank)).premultiply(L.makeRotationX(me.nose));
    if (turretAt) {
      if (own) seat(1, T.makeRotationY(aim).multiply(part(7, L)));
      else {
        T.multiplyMatrices(A, B).multiply(part(7, L)).multiply(L.makeRotationY(wrap(aim - hull)));
        if (me.low) T.multiply(L.makeTranslation(0, -me.low, 0));
        for (const { clip, t, much, after } of on) if (after) { read(how.clips[clip], t, false, extra); P.set(extra[7] * much + pivot.x, extra[8] * much + pivot.y, extra[9] * much + pivot.z); qb.set(extra[10] * much, extra[11] * much, extra[12] * much, 1 + (extra[13] - 1) * much).normalize(); T.multiply(L.compose(P, qb, ONE)).multiply(back); }
        seat(1, T);
      }
    }
    legs.forEach((g, k) => { const j = joint[k]; const at = legAt + k * 12; H.copy(j.hip).applyMatrix4(B); const i = 2 + k * 3; limb(i, at, A, j.hip, H, j.knee); limb(i + 1, at + 4, A, j.knee, H, j.ankle); limb(i + 2, at + 8, A, j.ankle, H, null); });
    T.multiplyMatrices(A, B); seat(0, T); if (!turretAt) seat(1, T);
    for (let i = 0; i < kit.treads; i += 1) { const far = belt[i % 2]; seat(2 + legs.length * 3 + i, L.makeTranslation(0, 0, far - Math.floor(far / TREAD) * TREAD).premultiply(T)); }
    if (skeleton.boneTexture) skeleton.boneTexture.needsUpdate = true;
  }
  
  me.pose = (hull, aim, still = false) => {
    row.set(stand); let on;
    if (!still) {
      if (me.going > 0.01) { const low = how.clips.stalk && me.held > 0; read(how.clips.move, me.phase, true, extra); if (low) read(how.clips.stalk, me.phase, true, below); for (let i = 0; i < size; i += 1) { if (low) extra[i] += (below[i] - extra[i]) * me.held; row[i] += (extra[i] - row[i]) * me.going; } }
      on = layers();
      for (const { clip, t, much, loop, after } of on) { 
        read(how.clips[clip], t, !!loop, extra);
        for (let i = 0; i < 3; i += 1) row[i] += extra[i] * much; add(row, extra, 3, much); for (let i = legAt; i < size; i += 4) add(row, extra, i, much);
        if (turretAt && !after) { for (let i = 7; i < 10; i += 1) row[i] += extra[i] * much; add(row, extra, 10, much); }
      }
    }
    lay(hull, aim, false, on);
  };
  
  me.fall = (t, hull, aim, mirror) => { me.bank = 0; me.nose = 0; read(how.clips[mirror ? 'fall_r' : 'fall'], t, false, row); lay(hull, aim, true); };
  me.fallTime = how.clips.fall.s;
  me.muzzle = (v) => v.set(...kit.muzzle).applyMatrix4(parts[turretAt ? 1 : 0]);
  
  me.seenAt = (px) => { if (!kit.light) return; mesh.geometry = px < FAR_PX * (mesh.geometry === kit.light ? 1.12 : 1) ? kit.light : kit.geo; };
  mesh.userData.shade = kit.shade; 
  me.dispose = () => skeleton.dispose();
  me.pose(0, 0, true);
  return me;
}
