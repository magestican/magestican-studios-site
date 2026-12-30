













import * as THREE from 'three';
import { LIFT, carLocal, carWorld } from '../../../../web-engine/horror/lift.js';
import { hatchCorner, hatchShot } from '../../../../web-engine/horror/liftShot.js';
import { LIFT_STOP, canBeShot, createStop, hatchBent, reachOf, ridesOn, stepStop } from '../../../../web-engine/horror/liftStop.js';
import { PORKER, chickenPose } from '../../../../web-engine/horror/creatureAnim.js';
import { setPieceSfx } from '../audio/setPieceSfx.js';
import { liftHum } from '../audio/synth.js';
import { applyChickenPose } from '../creatures/rigs.js';
import { startLight } from './beatsRuntime.js';
import { boxGeo } from './geo.js';
import { grit } from './encountersRuntime.js';
import { cue } from './hazardsRuntime.js';


export const HATCH_AT = Object.freeze({ u: 0.98, v: 0, size: 0.9 });   

export const TORN_AT = Object.freeze({ number: 0.74, spare: -0.95 }); export const SPARE_V = 0.95;
const TORN = 1.6;           
const SKEW = 0.2;          

const LEAN = Object.freeze({ size: 1.3, u: 0.55, y: 2.5, down: 1, neck: 1.38, out: 1.3, chin: -1.05, turn: 0.35, arm: -2.4, swing: 0.4, wide: 0.45 });
const STRAIGHT = Object.freeze({ swing: 0, lift: 0 });   
const FACE = 1.35;          
const THICK = 1.7;          
const STEPS_U = Object.freeze([-1.2, -0.6, 0, 0.6]);
const LAMP = Object.freeze({ dip: 0.35, dead: 0.05 });   
const SPARE = Object.freeze({ off: 0x1c1508, on: 0xff9a2e });   

const WALLS = Object.freeze({ lit: [1, 1, 1], dip: [0.5, 0.5, 0.5], dead: [0.82, 0.44, 0.2] });
const LENS_FROM = 1;        
const NEAR = 0.7;           
const CRIES = Object.freeze([0.75, 2.2, 3.7]);

const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
const hatchOf = (ctx) => carWorld(ctx.liftCar, HATCH_AT.u, HATCH_AT.v);






const hangLid = (lid, x) => { lid.rotation.x = x; lid.rotation.y = SKEW * Math.max(0, x / TORN); };


export function buildLiftHatch(ctx, torn) {
  if (!ctx.liftGroup) return null;
  const m = ctx.kit.mat; const w = HATCH_AT.size; const top = LIFT.height;
  const g = new THREE.Group(); g.position.set(HATCH_AT.v, 0, LIFT.depth / 2 + 0.1 - HATCH_AT.u); ctx.liftGroup.add(g);
  
  const add = (geo, mat, light, parent = g) => {
    if (geo.attributes.aColor) geo.attributes.aColor.array.fill(light);
    const o = new THREE.Mesh(geo, mat); parent.add(o); return o;
  };
  
  const dark = add(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ color: 0x010202, fog: false }), 1);
  dark.rotation.x = Math.PI / 2; dark.position.y = top - 0.012;
  for (const [x, z, a, b] of [[0, -w / 2, w + 0.14, 0.09], [0, w / 2, w + 0.14, 0.09], [-w / 2, 0, 0.09, w], [w / 2, 0, 0.09, w]]) {
    add(boxGeo(a, 0.05, b, 0.5), m.rust, 0.8).position.set(x, top - 0.025, z);
  }
  const spare = add(new THREE.BoxGeometry(0.34, 0.09, 0.05), new THREE.MeshBasicMaterial({ color: SPARE.off, fog: false }), 1);
  const sv = torn ? TORN_AT.spare : SPARE_V; spare.position.set(sv, top - 0.2, HATCH_AT.u - 1.46);
  
  add(boxGeo(0.42, 0.28, 0.03, 0.5), m.steel, 0.8).position.set(sv, top - 0.14, HATCH_AT.u - 1.46 - 0.045);
  const number = ctx.deckGroup.userData.carNumber; if (number && torn) number.position.x += TORN_AT.number;
  
  const lid = new THREE.Group(); lid.position.set(0, top - 0.04, -w / 2 + 0.03); g.add(lid);
  add(boxGeo(w - 0.08, 0.03, w - 0.08, 0.8), m.steel, 0.95, lid).position.z = (w - 0.08) / 2;
  
  const d = w - 0.08;
  for (const [x, z, a, b] of [[0, 0.03, d, 0.06], [0, d - 0.03, d, 0.06], [0.03 - d / 2, d / 2, 0.06, d], [d / 2 - 0.03, d / 2, 0.06, d]]) add(boxGeo(a, 0.055, b, 0.5), m.rust, 0.8, lid).position.set(x, 0, z);
  const brace = add(boxGeo(0.07, 0.05, d * 1.28, 0.5), m.rust, 0.65, lid); brace.position.z = d / 2; brace.rotation.y = Math.PI / 4;
  const grip = add(boxGeo(0.26, 0.03, 0.05, 0.5), m.rust, 0.7, lid); grip.position.set(0, -0.045, w - 0.24);
  hangLid(lid, torn ? TORN : 0); lid.userData.spare = spare.material;
  ctx.liftGroup.userData.light = new THREE.Vector3(1, 1, 1);
  ctx.liftGroup.traverse((o) => { if (o.isMesh) ownLight(o, ctx.liftGroup.userData.light); });
  return lid;
}


function ownLight(mesh, light) {
  const put = (v) => (r, s, c, g, mat) => { const u = mat.uniforms && mat.uniforms.uLocal; if (u) { u.value.copy(v); mat.uniformsNeedUpdate = true; } };
  mesh.onBeforeRender = put(light); mesh.onAfterRender = put(new THREE.Vector3(1, 1, 1));
}


export function createLiftPiece(ctx, lid, done) {
  const L = { stop: createStop(done), lid, hog: null, hit: false, corner: 0, cries: 0, t: 0, lamp: 1 };
  if (done || !ctx.liftCar) return L;
  const at = hatchOf(ctx);
  const b = ctx.addChicken(at.z, at.x, 'porker');
  ctx.birds.splice(ctx.birds.indexOf(b), 1);
  b.mesh.visible = false;
  if (b.shade && b.shade.parent) b.shade.parent.remove(b.shade);
  if (b.rig.head) b.rig.head.traverse((o) => { const c = o.geometry && o.geometry.attributes.aColor; if (c) c.array.forEach((x, i) => { c.array[i] = x * FACE; }); });
  L.hog = b;
  return L;
}

function dropHog(L) {
  if (L.hog && L.hog.mesh.parent) L.hog.mesh.parent.remove(L.hog.mesh);
  L.hog = null;
}





const jolt = (ctx, k) => { ctx.shake = Math.max(ctx.shake, k); };
const roofStep = (i) => (ctx) => {
  const at = carWorld(ctx.liftCar, STEPS_U[i], HATCH_AT.v);
  if (!setPieceSfx.play('roofStep', at)) { cue('hoofClop', { ...at, gain: 1, rate: 0.55 }); cue('wallThud', { ...at, gain: 0.45, rate: 0.6 }); }
  jolt(ctx, 0.07); grit(ctx, at.x, at.z, 1);
};
const blow = (k) => (ctx, L, at) => {
  if (!setPieceSfx.play('hatchBlow', at)) { cue('wallThud', { ...at, gain: 1, rate: 0.75 }); cue('metalGroan', { ...at, gain: 0.7, rate: 1.1 }); }
  jolt(ctx, k); grit(ctx, at.x, at.z, 2);
};

const CUES = {
  dip: (ctx, L, at) => { startLight(ctx, 'emergency', 0.4); if (!setPieceSfx.play('carGroan', at)) cue('metalGroan', { ...at, gain: 0.8, rate: 0.7 }); jolt(ctx, 0.08); },
  
  stop: (ctx, L, at) => { startLight(ctx, 'emergency', 60); liftHum(false); if (!setPieceSfx.play('carStall', at)) cue('metalGroan', { ...at, gain: 1, rate: 0.55 }); jolt(ctx, 0.3); },
  step1: roofStep(0), step2: roofStep(1), step3: roofStep(2), step4: roofStep(3),
  blow1: blow(0.18), blow2: blow(0.24),
  tear: (ctx, L, at) => { if (!setPieceSfx.play('hatchTear', at)) cue('breach', { ...at, gain: 1, rate: 0.8 }); cue('porkerAlert', { ...at, gain: 1, rate: 0.85, when: 0.1 }); jolt(ctx, 0.4); grit(ctx, at.x, at.z, 4); },
  hurt: (ctx, L, at) => { cue('porkerHurt', { ...at, gain: 1 }); },
  slip: (ctx, L, at) => { if (!setPieceSfx.play('cableSlip', at)) cue('chainRattle', { ...at, gain: 1, rate: 0.9 }); jolt(ctx, 0.2); },
  slam: (ctx, L, at) => { if (!setPieceSfx.play('carSlam')) cue('bodyFallLarge', { gain: 1, rate: 0.7 }); cue('porkerAlert', { ...at, gain: 0.4, rate: 0.75, when: 0.15 }); jolt(ctx, 0.5); },
  lamp: (ctx) => { startLight(ctx, 'emergency', 0.01); liftHum(true); },
  over() {},   
};


function poseHog(ctx, L) {
  const { hog, stop } = L; const k = reachOf(stop);
  hog.mesh.visible = k > 0;
  if (!hog.mesh.visible) return;
  const t = L.t; const root = hog.rig.root;
  const wild = stop.phase === 'inside' ? smooth((stop.t - LIFT_STOP.through) / 0.4) : 0;
  const { v } = HATCH_AT;
  const head = carWorld(ctx.liftCar, LEAN.u, v); const back = carWorld(ctx.liftCar, LEAN.u - 1, v);
  
  const him = carLocal(ctx.liftCar, ctx.player.x, ctx.player.z);
  const turn = Math.max(-LEAN.turn, Math.min(LEAN.turn, Math.atan2(him.v - v, Math.max(0.4, LEAN.u - him.u))));
  const yaw = Math.atan2(-(back.z - head.z), back.x - head.x) + turn + 0.1 * wild * Math.sin(t * 2.7);
  
  const slant = Math.PI / 2 + LEAN.down; const far = LEAN.neck * LEAN.size + (1 - k) * LEAN.out - 0.05 * wild * Math.sin(t * 5.1); const flat = Math.sin(slant) * far;
  root.scale.setScalar(LEAN.size); root.rotation.order = 'XZY'; root.rotation.set(-Math.PI / 2, slant, yaw);
  root.position.set(head.x - Math.cos(yaw) * flat, LEAN.y - Math.cos(slant) * far, head.z + Math.sin(yaw) * flat);
  const pose = chickenPose({ ...hog.anim, state: 'strike', t: PORKER.timing.strike * 0.45 }, PORKER);
  applyChickenPose(hog.rig, { ...pose, arms: false, legL: STRAIGHT, legR: STRAIGHT, torsoPitch: 0, bodyLift: 0, headThrust: 0, headPitch: LEAN.chin + 0.1 * wild * Math.sin(t * 7.3), headYaw: 0.12 * wild * Math.sin(t * 3.9) });
  const { armL, armR } = hog.rig.named;
  const grab = (phase) => LEAN.arm + LEAN.swing * wild * (0.5 + 0.5 * Math.sin(t * 6.3 + phase));
  for (const [arm, phase, s] of [[armL, 0, -1], [armR, Math.PI * 0.8, 1]]) if (arm) { arm.rotation.x = s * LEAN.wide; arm.rotation.y = grab(phase); arm.scale.set(1, THICK, 1.25); }
}


function lightCar(ctx, L) {
  const { phase, t } = L.stop;
  const dead = !ridesOn(L.stop) && !(phase === 'out' && t >= LIFT_STOP.lamp);
  const to = dead ? LAMP.dead : (phase === 'warn' && t < 0.4 ? LAMP.dip : 1);
  if (to === L.lamp) return;
  L.lamp = to;
  if (ctx.look) ctx.look.shadeLamp(ctx.liftCar.x, ctx.liftCar.z, to);
  if (L.lid) L.lid.userData.spare.color.setHex(dead ? SPARE.on : SPARE.off);
  const light = ctx.liftGroup && ctx.liftGroup.userData.light;
  if (light) light.fromArray(dead ? WALLS.dead : (to < 1 ? WALLS.dip : WALLS.lit));
}


export function stepLiftPiece(ctx, L, dt, torn) {
  if (L.stop.phase === 'done' || !ctx.liftCar) return;
  L.t += dt;
  const riding = ctx.ride && ctx.ride.phase === 'riding';
  const r = stepStop(L.stop, dt, { ride: riding ? ctx.ride.t : null, coop: !!(ctx.coopNet && ctx.coopNet.active), hit: L.hit });
  L.stop = r.s; L.hit = false;
  lightCar(ctx, L);
  const at = hatchOf(ctx);
  for (const c of r.cues) CUES[c](ctx, L, at);
  if (r.cues.includes('tear')) torn();
  const { phase, t } = L.stop;
  if (phase === 'done') { dropHog(L); return; }   
  if (L.lid && phase !== 'idle' && phase !== 'warn') {
    const want = hatchBent(L.stop) * TORN;
    
    const swing = phase === 'inside' ? 0.3 * Math.exp(-t * 2.5) * Math.sin(t * 9) : 0;
    hangLid(L.lid, L.lid.rotation.x + (want + swing - L.lid.rotation.x) * Math.min(1, dt * 16));
  }
  if (phase === 'inside' && L.cries < CRIES.length && t >= CRIES[L.cries]) { L.cries += 1; cue('porkerAttack', { ...at, gain: 0.9, rate: 0.85 + 0.07 * L.cries }); }
  if (L.hog) poseHog(ctx, L);
}





const HOLD = LIFT_STOP.slam + 0.35;   

export const liftRidesOn = (L) => ridesOn(L.stop);

export const liftIsQuiet = (ctx, L) => L.stop.phase !== 'done' && !(ctx.coopNet && ctx.coopNet.active);


export const liftAim = (ctx, L) => (ctx.liftCar && (canBeShot(L.stop) || (L.stop.phase === 'out' && L.stop.t < HOLD)) ? { ...hatchOf(ctx), y: 2.35 } : null);

export const liftInView = (L) => !!L.hog && L.hog.mesh.visible;


export function shootLiftPiece(ctx, L, from, yaw) {
  const at = liftAim(ctx, L);
  if (!at || !canBeShot(L.stop)) return null;
  const dx = at.x - from.x; const dz = at.z - from.z; const off = Math.atan2(-dx, dz) - yaw;
  
  if (Math.hypot(dx, dz) > 0.5 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > NEAR) return null;
  L.hit = true;
  return [at.x, at.y, at.z];
}



export function liftPieceShot(ctx, L, aspect, corner) {
  const { phase, t } = L.stop;
  if (!ctx.liftCar || !(phase === 'inside' || phase === 'out' || (phase === 'moment' && t >= LENS_FROM))) return null;
  if (!L.corner) L.corner = corner || (carLocal(ctx.liftCar, ctx.player.x, ctx.player.z).v > 0.25 ? -1 : 1);
  const side = hatchCorner(ctx.liftCar, ctx.player, L.corner); const rate = side === L.corner ? 2.6 : 1000; L.corner = side;
  return { ...hatchShot({ car: ctx.liftCar, player: ctx.player, aspect, side }), rates: { eye: rate, target: rate, fov: rate } };
}


export const liftPieceDebug = (L) => ({ phase: L.stop.phase, t: +L.stop.t.toFixed(2), said: L.stop.said.slice(), hog: !!L.hog && L.hog.mesh.visible });
