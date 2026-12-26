
















import * as THREE from 'three';
import { placeHazards } from '../../../../web-engine/horror/hazards.js';
import { beatsFor } from '../../../../web-engine/horror/beats.js';
import { claims, stagedFor } from '../../../../web-engine/horror/encounters.js';
import { approachesFor } from '../../../../web-engine/horror/suspense.js';
import { insideLevel, progressAt, routePointAt } from '../../../../web-engine/horror/level.js';
import {
  FALL, SET_PIECES, createSet, drainPlan, holdsHim, holeSolid, isBelow, knownPieces, placePiece, stepSet,
} from '../../../../web-engine/horror/setPieces.js';
import { AHEAD, BEHIND, FIRST, THERE, WIDE, climbAt, grabsBefore, rungsOf } from '../../../../web-engine/horror/ladderClimb.js';
import { CLEAR, HATCH, HINGE_Z, LID, hatchY, lidAt } from '../../../../web-engine/horror/hatchOut.js';
import { HALL_W } from '../constants.js';
import { buildDeck } from './deck.js';
import { buildLook } from './look.js';
import { boxGeo, quadGeo } from './geo.js';
import { cue, playerHasControl } from './hazardsRuntime.js';
import { setPieceSfx } from '../audio/setPieceSfx.js';
import { grit, notNow, sceneRunning } from './encountersRuntime.js';
import {
  buildLiftHatch, createLiftPiece, liftAim, liftInView, liftIsQuiet, liftPieceDebug, liftPieceShot, liftRidesOn, shootLiftPiece, stepLiftPiece,
} from './liftPiece.js';
import { clearOfPens, createHerdPiece, herdBody, herdInView, herdPieceDebug, herdPieceShot, leaveHerdPiece, penPlaces, shootHerdPiece, stepHerdPiece } from './herdPiece.js';

const S = { rt: null, played: [] };
const rtOf = (ctx) => (S.rt && S.rt.ctx === ctx ? S.rt : null);

const floorOf = () => (S.rt && S.rt.piece.id === 'floor' ? S.rt : null);

const liftOf = () => (S.rt && S.rt.lift ? S.rt.lift : null);

const herdOf = () => (S.rt && S.rt.herd ? S.rt.herd : null);

const DEEP = 3;           
const PLATE = 0.05;       


const GIVES = 0.1;        
const DOWN = Object.freeze({ speed: 6, rate: 1.9, flat: 0.42 });


const RISE = Object.freeze({ lie: 0.6, stir: 0.3, rate: 1.9, end: 3.6 });
const BEND = 13;          

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
const yawTo = (d) => Math.atan2(-d.x, d.z);
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;






export function layPiece(plan, seed) {
  const id = SET_PIECES[seed]?.id;
  if (id !== 'floor' && id !== 'herd') return placePiece(plan, seed);   
  const { scenes, gates } = stagedFor(plan, seed);
  const hs = placeHazards(plan, seed, seed, claims({ gates, scenes }));
  const beats = beatsFor(seed, plan, { hazards: hs }).map((b) => b.progress); const hazards = hs.map((h) => h.progress);
  if (id === 'herd') { const laid = placePiece(plan, seed, { scenes, hazards }); return laid && { ...laid, pens: penPlaces(plan, laid.sites, gates) }; }
  const tells = approachesFor(plan, seed, scenes, { beats, hazards }).approaches.map((a) => a.at);
  return placePiece(plan, seed, { scenes, hazards, beats, tells });
}


const past = (out, m) => ({ x: out.x + out.dir.x * m, z: out.z + out.dir.z * m });


export function clearOfPiece(dressing, { hole, out, pens, sites }, plan) {
  if (pens) return clearOfPens(plan, dressing, pens, sites);
  if (!hole) return dressing;
  const by = (p) => {
    const u = (p.x - hole.x) * hole.dir.x + (p.z - hole.z) * hole.dir.z;
    return Math.abs(u) < hole.long / 2 + 1 && Math.hypot(p.x - hole.x, p.z - hole.z) < HALL_W + 1;
  };
  const stands = past(out, CLEAR);
  return { ...dressing, props: dressing.props.filter((p) => !by(p) && Math.hypot(p.x - out.x, p.z - out.z) > 1.1 && Math.hypot(p.x - stands.x, p.z - stands.z) > 0.9) };
}





const BLACK = () => new THREE.MeshBasicMaterial({ color: 0x010202, fog: false });


function place(ctx, q) {
  const g = new THREE.Group();
  g.position.set(q.x, 0, q.z);
  g.rotation.y = Math.atan2(q.dir.x, q.dir.z);
  ctx.deckGroup.add(g);
  return g;
}

function buildHole(ctx, rt) {
  const { hole } = rt.piece; const m = ctx.kit.mat; const g = place(ctx, hole);
  const W = hole.wide; const L = hole.long;
  const add = (geo, mat, x, y, z, ry = 0, rx = 0) => {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); g.add(o); return o;
  };
  
  add(quadGeo(W, DEEP, 1.6), m.wallA, 0, -DEEP / 2, -L / 2);
  add(quadGeo(W, DEEP, 1.6), m.wallA, 0, -DEEP / 2, L / 2, Math.PI);
  add(quadGeo(L, DEEP, 1.6), m.wallA, -W / 2, -DEEP / 2, 0, Math.PI / 2);
  add(quadGeo(L, DEEP, 1.6), m.wallA, W / 2, -DEEP / 2, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(W, L), BLACK(), 0, -1.5, 0, 0, -Math.PI / 2).userData.noBake = true;
  
  for (const z of [-L / 2 + 0.04, L / 2 - 0.04]) add(boxGeo(W, 0.14, 0.07, 0.6), m.rust, 0, -0.12, z);
  
  rt.plates = [];
  for (const near of [true, false]) {
    for (const side of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(side * W / 4, -PLATE / 2, near ? -L / 2 : L / 2); g.add(hinge);
      const slab = new THREE.Mesh(boxGeo(W / 2 - 0.02, PLATE, L / 2 - 0.02, 2.2), m.floor);
      slab.position.z = near ? L / 4 : -L / 4; hinge.add(slab);
      rt.plates.push({ hinge, near, side, way: near ? 1 : -1, stays: near && side < 0 });
    }
  }
  rt.solid = holeSolid(hole);
}

function buildHatch(ctx, rt) {
  const { out } = rt.piece; const m = ctx.kit.mat; const g = place(ctx, out); const w = HATCH; const { side } = out;
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(w, w), BLACK());
  mouth.rotation.x = -Math.PI / 2; mouth.position.y = 0.012; mouth.userData.noBake = true; mouth.visible = false; g.add(mouth);
  for (const [x, z, a, b] of [[0, -w / 2, w + 0.1, 0.07], [0, w / 2, w + 0.1, 0.07], [-w / 2, 0, 0.07, w], [w / 2, 0, 0.07, w]]) {
    const f = new THREE.Mesh(boxGeo(a, 0.035, b, 0.5), m.rust); f.position.set(x, 0.017, z); g.add(f);
  }
  
  const lid = new THREE.Group(); lid.position.set(-side * w / 2, HINGE_Z, 0); g.add(lid);
  const slab = new THREE.Mesh(boxGeo(w - 0.04, 0.04, w - 0.04, 0.8), m.steel); slab.position.x = side * w / 2; lid.add(slab);
  rt.lid = lid; rt.mouth = mouth;
}

const throwLid = (rt, open) => { rt.lid.rotation.z = rt.piece.out.side * open; };


function lieOpen(rt) {
  for (const p of rt.plates) { p.hinge.visible = p.stays; if (p.stays) p.hinge.rotation.x = p.way * 1.42; }
  throwLid(rt, LID); rt.mouth.visible = true;
}


export function buildPiece(ctx, seed, piece) {
  if (seed === 1) S.played = [];   
  S.rt = null;
  const lid = buildLiftHatch(ctx, S.played.includes('lift'));   
  if (!piece) return;
  const done = S.played.includes(piece.id);
  if (!done) setPieceSfx.load(piece.id);
  if (piece.id === 'lift') { S.rt = { ctx, piece, seed, lift: createLiftPiece(ctx, lid, done) }; return; }
  if (piece.id === 'herd') { S.rt = { ctx, piece, seed, herd: createHerdPiece(ctx, piece, done) }; return; }
  const rt = {
    ctx, piece, seed, set: createSet(piece, done), here: 0, black: 0, from: null, up: null, below: null, hen: null, woke: false, breath: 0, drip: 0, air: null, t: 0, rising: null,
  };
  S.rt = rt;
  buildHole(ctx, rt); buildHatch(ctx, rt);
  if (done) { lieOpen(rt); ctx.solidProps.push(rt.solid); }
}






const drainKit = (kit) => {
  const { stone, concrete } = kit.mat;
  return { ...kit, mat: { ...kit.mat, wallA: stone, wallB: stone, wallC: stone, floor: concrete, floorAlt: concrete, ceiling: concrete } };
};


export function streamOf({ land, up, runs }) {
  const way = [[land.x, land.z - 0.75], ...runs.slice(1).map((r) => [r.x0, r.z0]), [up.x, up.z - 0.5]];
  const pts = [];
  for (let i = 0; i + 1 < way.length; i += 1) {
    const [a, b] = [way[i], way[i + 1]]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2);
    for (let k = 0; k < n; k += 1) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  pts.push(way[way.length - 1]);
  const last = pts.length - 1;
  
  const at = pts.map((_, i) => {
    const r = Math.min(4, i, last - i); const near = pts.slice(i - r, i + r + 1);
    return [0, 1].map((k) => near.reduce((s, q) => s + q[k], 0) / near.length);
  });
  return at.map(([x, z], i) => {
    const a = at[Math.max(0, i - 1)]; const b = at[Math.min(last, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const s = i * 0.2; const end = Math.sqrt(clamp01(Math.min(i, last - i) / 4)); const pool = 0.5 * Math.exp(-((s - 0.95) ** 2) / 0.7);
    const half = (p) => end * (0.3 + pool + 0.07 * Math.sin(s * 1.7 + p) + 0.05 * Math.sin(s * 4.3 + p * 2.1));
    return { x, z, nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l, left: half(0), right: half(2) };
  });
}


function strip(stream, edge, y, color, opacity) {
  const v = []; const idx = [];
  stream.forEach((q, i) => {
    for (const d of edge(q)) v.push(q.x + q.nx * d, y, q.z + q.nz * d);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
  o.userData.noBake = true;
  return o;
}


const ladderZ = (up) => up.z + 0.55 - BEHIND;

function buildDrain(ctx, rt) {
  const plan = drainPlan(HALL_W); const group = new THREE.Group(); const m = ctx.kit.mat; const { lights } = ctx.kit.arch;
  ctx.scene.add(group);
  const dressing = { lights: { kind: lights.kind, colour: lights.colour, spacing: 9, fixtures: [] }, rooms: [] };
  
  for (const sign of buildDeck(group, plan, { kit: drainKit(ctx.kit), dressing }).signs) sign.visible = false;
  const at = (geo, mat, x, y, z, rx = 0, ry = 0) => {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); group.add(o); return o;
  };
  const { land, up, hen } = plan; const H = plan.height;
  
  const stream = streamOf(plan);
  group.add(strip(stream, (q) => [-q.left, q.right], 0.012, 0x16222b, 0.6),
    strip(stream, (q) => [-q.left, 0.04 - q.left], 0.014, 0x4a5c62, 0.4), strip(stream, (q) => [q.right - 0.04, q.right], 0.014, 0x4a5c62, 0.4));
  
  at(new THREE.PlaneGeometry(1.9, 2), BLACK(), land.x, H - 0.01, land.z, Math.PI / 2).userData.noBake = true;
  for (const [x, z, ry, rz] of [[0.95, 0.7, 0.5, 0.1], [-0.9, 1.5, -0.35, -0.07], [-1, -0.7, 1.1, 0.2]]) {
    at(boxGeo(0.93, PLATE, 0.98, 2.2), m.floor, land.x + x, 0.09, land.z + z, 0, ry).rotation.z = rz;
  }
  
  const rungs = ladderZ(up);
  for (const x of [-WIDE / 2, WIDE / 2]) at(boxGeo(0.05, H, 0.05, 0.5), m.brass, up.x + x, H / 2, rungs);
  for (const y of rungsOf(H)) at(boxGeo(WIDE, 0.035, 0.035, 0.4), m.brass, up.x, y, rungs);
  at(quadGeo(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false }), up.x, H - 0.012, up.z, Math.PI / 2).userData.noBake = true;
  for (let k = -4; k <= 4; k += 1) at(boxGeo(0.05, 0.05, 1, 0.5), m.steel, up.x + k * 0.115, H - 0.04, up.z);
  
  
  const beam = (x, z, colour, intensity, radius, cutoff, more) => ({ x, y: H - 0.5, z, colour, intensity, radius, cutoff, kind: 'prop', ...more });
  const look = buildLook(ctx, {
    deck: plan, dressing, level: rt.seed, kit: ctx.kit, group, placed: [], isBoss: false,
    extraFixtures: [
      beam(land.x, land.z, [1, 0.74, 0.4], 1.5, 2.3, 6.5),
      beam(hen.x - 3.6, hen.z - 1, [1, 0.6, 0.28], 0.9, 2, 5, { flicker: true }),
      beam(up.x, up.z - 0.2, [1, 0.84, 0.55], 3, 2.6, 8),
    ],
  });
  return { plan, group, look };
}

function goBelow(ctx, rt) {
  rt.up = {
    deck: ctx.deck, look: ctx.look, solidProps: ctx.solidProps, props: ctx.props, swingers: ctx.swingers, birds: ctx.birds.splice(0),
  };
  rt.up.solidProps.push(rt.solid);   
  rt.below = buildDrain(ctx, rt);
  const { plan, look } = rt.below;
  Object.assign(ctx, { deck: plan, look, solidProps: [], props: [], swingers: [], camState: null });
  Object.assign(ctx.player, { x: plan.land.x, z: plan.land.z, yaw: plan.land.yaw, away: true });
  rt.hen = ctx.addChicken(plan.hen.z, plan.hen.x, 'chicken');
  rt.hen.notBefore = BEND;   
  rt.woke = false;
  rt.air = setPieceSfx.loop('drainAir', { gain: 1, fadeIn: 0.8 });
}


function comeUp(ctx, rt) {
  if (!rt.up) return;
  if (rt.air) rt.air.stop(0.25);
  rt.air = null;
  for (const b of ctx.birds.splice(0)) for (const o of [b.mesh, b.shade]) if (o && o.parent) o.parent.remove(o);
  const { birds, ...was } = rt.up;
  Object.assign(ctx, was, { camState: null });
  ctx.birds.push(...birds);
  rt.below.look.dispose();
  rt.below.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  ctx.scene.remove(rt.below.group);
  rt.up = null; rt.below = null; rt.hen = null;
  ctx.player.away = false;
}


export function leavePiece(ctx) {
  const rt = rtOf(ctx);
  if (rt) {
    if (rt.herd) leaveHerdPiece(ctx, rt.herd);
    comeUp(ctx, rt);
    ctx.player.away = false; ctx.player.scripted = false;
    showBlack(0); showMap(true);
  }
  S.rt = null;
}






function showMap(on) {
  const el = typeof document === 'undefined' ? null : document.getElementById('mapScreen'); const to = on ? '' : 'hidden';
  if (el && el.style.visibility !== to) el.style.visibility = to;
}

let blackEl = null;
function showBlack(v) {
  if (typeof document === 'undefined') return;
  if (!blackEl) {
    const by = v ? document.getElementById('dread') : null;
    if (!by) return;
    blackEl = document.createElement('div'); blackEl.id = 'pieceBlack';
    blackEl.style.cssText = 'position:absolute;inset:0;background:#000;pointer-events:none;z-index:3;opacity:0';
    by.after(blackEl);
  }
  const o = v.toFixed(2);
  if (blackEl.style.opacity !== o) blackEl.style.opacity = o;
}

const jolt = (ctx, k) => { ctx.shake = Math.max(ctx.shake, k); };
const atHole = (rt, effect, more) => cue(effect, { x: rt.piece.hole.x, z: rt.piece.hole.z, ...more });
const ownAtHole = (rt, effect) => setPieceSfx.play(effect, { x: rt.piece.hole.x, z: rt.piece.hole.z });
const standing = (p) => ({ x: p.x, z: p.z, yaw: p.yaw });

const RUNGS = Object.freeze(grabsBefore(FALL.top));   

const CUES = {
  creak: (ctx, rt) => { if (!ownAtHole(rt, 'plateCreak')) atHole(rt, 'metalGroan', { gain: 0.8, rate: 1.15 }); },
  deeper: (ctx, rt) => { if (!ownAtHole(rt, 'plateSag')) atHole(rt, 'metalGroan', { gain: 1, rate: 0.8 }); jolt(ctx, 0.1); },
  bolt: (ctx, rt) => { if (!ownAtHole(rt, 'boltGone')) atHole(rt, 'ricochet', { gain: 0.5, rate: 0.6 }); },
  tear: (ctx, rt) => {
    if (!ownAtHole(rt, 'floorTear')) { atHole(rt, 'breach', { gain: 1, rate: 0.75 }); atHole(rt, 'metalGroan', { gain: 1, rate: 0.65 }); }
    jolt(ctx, 0.32);
    grit(ctx, rt.piece.hole.x, rt.piece.hole.z, 3);
    rt.from = standing(ctx.player);
    S.played = knownPieces([...S.played, rt.piece.id]);
  },
  land: (ctx) => {
    if (!setPieceSfx.play('drainLand')) { cue('bodyFallLarge', { gain: 1, rate: 0.85 }); cue('debrisFall', { gain: 0.7, when: 0.12 }); }
    jolt(ctx, 0.5);
  },
  stand: (ctx, rt) => { rt.rising = { t: 0, ...standing(ctx.player) }; },
  climb: (ctx, rt) => {
    const rungs = RUNGS.map((when) => setPieceSfx.play('ladderRung', { when }));
    if (!rungs[0]) cue('chainRattle', { gain: 0.5 });
    rt.from = standing(ctx.player); rt.rising = null; ctx.camState = null;
  },
  hatch: (ctx, rt) => {
    comeUp(ctx, rt);
    const { out } = rt.piece;
    Object.assign(ctx.player, { ...past(out, CLEAR), yaw: yawTo(out.dir) });
    rt.mouth.visible = true; jolt(ctx, 0.18);
    
    if (!setPieceSfx.play('hatchThrow')) cue('doorLeaf', { x: out.x, z: out.z, gain: 1, rate: 0.8 });
  },
  over: (ctx, rt) => { lieOpen(rt); },
};


function movePlates(rt, dt) {
  const { set, piece } = rt;
  if (set.phase === 'moment') {
    rt.plates.forEach((q, k) => {
      const t = Math.max(0, set.t - (q.near ? 0 : 0.16) - k * 0.03);
      q.hinge.rotation.x = q.way * Math.min(q.stays ? 1.42 : 1.2, 7 * t * t);
      if (q.stays || t < 0.42) return;
      const drop = 1.5 * (t - 0.42) + 4.9 * (t - 0.42) ** 2;
      q.hinge.position.y = -PLATE / 2 - drop; q.hinge.visible = drop < DEEP;
    });
  } else if (set.phase === 'idle' || set.phase === 'warn') {
    const left = piece.at - rt.here;
    const on = set.phase === 'warn' ? clamp01(1 - left / 6) : 0;
    for (const q of rt.plates) {
      const want = on * (0.012 + 0.05 * clamp01(1 - Math.abs(left) / 2.5)) * (1 + 0.35 * Math.sin(rt.t * 9 + q.side * 2 + (q.near ? 0 : 1.4)));
      q.hinge.rotation.x += (q.way * want - q.hinge.rotation.x) * Math.min(1, dt * 9);
    }
  }
}


export function stepPiece(ctx, dt) {
  const rt = rtOf(ctx);
  if (rt && rt.lift) { stepLiftPiece(ctx, rt.lift, dt, () => { S.played = knownPieces([...S.played, 'lift']); }); showMap(liftRidesOn(rt.lift)); return; }
  if (rt && rt.herd) { stepHerdPiece(ctx, rt.herd, dt, () => { S.played = knownPieces([...S.played, 'herd']); }); return; }
  if (!rt || rt.set.phase === 'done') return;
  const p = ctx.player; rt.t += dt;
  if (p.dead) { p.scripted = false; showBlack(0); showMap(true); return; }
  const below = !!rt.up;
  if (!below && !holdsHim(rt.set) && !playerHasControl(ctx)) return;
  rt.here = below ? 0 : progressAt(ctx.deck, p.x, p.z);
  const free = !p.struggle && !p.latchedBy;
  const coop = !!(ctx.coopNet && ctx.coopNet.active);
  const foot = below ? rt.below.plan.up : null;
  const r = stepSet(rt.set, dt, {
    here: rt.here, coop, ready: free && (below || (!sceneRunning() && !notNow(ctx))),
    
    ladder: !!foot && (coop || Math.hypot(p.x - foot.x, p.z - foot.z) < foot.reach),
  });
  rt.set = r.s;
  for (const c of r.cues) CUES[c](ctx, rt);
  if (isBelow(rt.set) && !rt.up) goBelow(ctx, rt);
  const { set } = rt;
  p.scripted = holdsHim(set);
  rt.black = 0;
  if (set.phase === 'moment') carryDown(rt, p, set.t);
  else if (set.phase === 'out') carryUp(rt, p, set.t);
  else if (set.phase === 'inside') stepInside(ctx, rt, dt);
  movePlates(rt, dt);
  showBlack(rt.black);
  showMap(!rt.up && set.phase !== 'moment');
}

function carryDown(rt, p, t) {
  if (t >= FALL.gone) { rt.black = 1 - clamp01((t - FALL.land + 0.16) / 0.1); return; }
  const k = smooth(t / FALL.gone); const { hole } = rt.piece;
  p.x = rt.from.x + (hole.x + hole.dir.x * 0.15 - rt.from.x) * k;
  p.z = rt.from.z + (hole.z + hole.dir.z * 0.15 - rt.from.z) * k;
  p.yaw = turnTo(rt.from.yaw, yawTo(hole.dir), smooth(t / FALL.tip));
  rt.black = clamp01((t - FALL.gone + 0.14) / 0.12);
}

function carryUp(rt, p, t) {
  if (rt.below) {
    const { up } = rt.below.plan; const k = smooth(t / THERE);
    p.x = rt.from.x + (up.x - rt.from.x) * k; p.z = rt.from.z + (ladderZ(up) - AHEAD - rt.from.z) * k;
    p.yaw = turnTo(rt.from.yaw, 0, k);
    rt.black = clamp01((t - FALL.top + 0.1) / 0.08);
  } else {
    const s = t - FALL.top;
    rt.black = 1 - clamp01((s - 0.05) / 0.2);
    throwLid(rt, lidAt(s));
    
    Object.assign(p, past(rt.piece.out, CLEAR), { yaw: yawTo(rt.piece.out.dir) });
  }
}


function stepInside(ctx, rt, dt) {
  const p = ctx.player; const { plan } = rt.below; const { hen, rising } = rt;
  if (rising) {
    rising.t += dt;
    const busy = Math.hypot(p.x - rising.x, p.z - rising.z) > 0.01 || p.struggle || (ctx.aimLatch && ctx.aimLatch.up);
    if (busy || risen(FALL.up + rising.t) >= RISE.end) rt.rising = null;
  }
  rt.drip -= dt;
  if (rt.drip <= 0) {
    rt.drip = 1.3 + Math.random() * 2.4;
    const q = routePointAt(plan, Math.random() * plan.length);
    if (!setPieceSfx.play('drainDrip', { x: q.x, z: q.z, rate: 0.9 + Math.random() * 0.25 })) cue('toeWet', { x: q.x, z: q.z, gain: 0.5, rate: 1.5 + Math.random() * 0.5 });
  }
  if (rt.woke || !hen || !hen.alive) return;
  rt.breath -= dt;
  if (rt.breath <= 0) { rt.breath = 1.9; cue('chickIdle', { x: hen.x, z: hen.z, gain: 0.9, rate: 0.7 }); }
  if (progressAt(plan, p.x, p.z) > BEND) {
    rt.woke = true; hen.anim = { ...hen.anim, state: 'alert', t: 0 }; hen.lastSeen = { x: p.x, z: p.z };
    cue('chickAlert', { x: hen.x, z: hen.z, gain: 1 });
  }
}






export const pieceBelow = () => !!S.rt && !!S.rt.up;


export function risen(t) {
  const up = t - FALL.land - RISE.lie;
  return Math.min(RISE.end, up < 0 ? RISE.stir * clamp01(1 + up / (RISE.lie - DOWN.flat)) : RISE.stir + RISE.rate * up);
}


export function pieceBody(busy = false) {
  if (herdOf()) return herdBody(S.rt.ctx, herdOf(), busy);
  const rt = floorOf();
  if (!rt) return null;
  if (rt.rising) return { y: 0, seconds: risen(FALL.up + rt.rising.t), grip: [0.3, 0.3] };
  if (!holdsHim(rt.set)) return null;
  const { phase, t } = rt.set;
  if (phase === 'moment') {
    if (t < FALL.gone) {
      
      const f = Math.max(0, t - GIVES);
      return { y: -4.9 * f * f, hold: 'fall', phase: t };
    }
    const down = t - FALL.land;
    if (down < DOWN.flat) return { y: Math.max(0, -down * DOWN.speed), hold: 'land', phase: Math.max(0, down * DOWN.rate) };
    return { y: 0, seconds: risen(t), grip: [0.3, 0.3] };
  }
  if (rt.below) { const c = climbAt(t); return c && { ...c, hold: 'ladder' }; }
  const s = t - FALL.top;
  
  return { y: hatchY(s), hold: rt.piece.out.side < 0 ? 'hatchL' : 'hatchR', phase: s };
}

const CUT = Object.freeze({ eye: 60, target: 60, fov: 60 });


export function pieceShot(aspect, corner = 0) {
  if (liftOf()) return liftPieceShot(S.rt.ctx, liftOf(), aspect, corner);
  if (herdOf()) return herdPieceShot(S.rt.ctx, herdOf(), aspect);
  const rt = floorOf();
  if (!rt || !holdsHim(rt.set)) return null;
  const { phase, t } = rt.set; const tall = aspect < 1; const fov = tall ? 66 : 52;
  
  const off = (q, on, aside, y) => ({ x: q.x + q.dir.x * on + q.dir.z * q.side * aside, y, z: q.z + q.dir.z * on - q.dir.x * q.side * aside });
  if (phase === 'moment' && !rt.below) {
    
    const { hole } = rt.piece;
    return { eye: off(hole, tall ? -3.4 : -3, 0.6, 2.45), target: { x: hole.x, y: 0.1 - 0.5 * smooth(t / FALL.gone), z: hole.z }, fov, rates: { eye: 7, target: 9, fov: 7 } };
  }
  if (phase === 'moment') {
    
    const { land } = rt.below.plan;
    return { eye: { x: land.x - 1.15, y: 1.15, z: land.z - (tall ? 2.6 : 2.2) }, target: { x: land.x, y: 0.7, z: land.z + 0.2 }, fov, rates: CUT };
  }
  if (rt.below) {
    
    const { up } = rt.below.plan; const y = Math.max(0, (t - FIRST) / (FALL.top - FIRST)) * 0.8;
    return { eye: { x: up.x - 1.38, y: 1.2 + y * 0.25, z: up.z - (tall ? 1.75 : 2) }, target: { x: up.x, y: 1.05 + y * 0.6, z: up.z + 0.15 }, fov, rates: CUT };
  }
  const { out } = rt.piece;
  return { eye: off(out, tall ? -3.6 : -3.1, 0.7, 1.5), target: { ...past(out, 0.4), y: 0.75 }, fov, rates: CUT };
}


export const rideGoesOn = () => !liftOf() || liftRidesOn(liftOf());

export const rideIsQuiet = () => !!liftOf() && liftIsQuiet(S.rt.ctx, liftOf());

export const pieceAim = () => (liftOf() ? liftAim(S.rt.ctx, liftOf()) : null);

export const pieceInView = () => (liftOf() ? liftInView(liftOf()) : !!herdOf() && herdInView(herdOf()));

export const shootPiece = (from, yaw) => {
  if (herdOf()) return shootHerdPiece(S.rt.ctx, herdOf(), from, yaw);
  return liftOf() ? shootLiftPiece(S.rt.ctx, liftOf(), from, yaw) : null;
};


export function pieceSave(run) {
  const rt = floorOf(); const all = { ...run, pieces: S.played.slice() };
  if (!rt || (!rt.up && !holdsHim(rt.set))) return all;
  const { out } = rt.piece;
  return { ...all, ...past(out, CLEAR), yaw: yawTo(out.dir) };
}


export const setPlayed = (list) => { S.played = knownPieces(list); };


export function pieceDebug() {
  const rt = S.rt;
  if (!rt) return { played: S.played.slice() };
  if (rt.lift) return { id: 'lift', played: S.played.slice(), below: false, ...liftPieceDebug(rt.lift) };
  if (rt.herd) return { id: 'herd', played: S.played.slice(), below: false, ...herdPieceDebug(rt.herd) };
  const { piece, set } = rt;
  return {
    id: piece.id, phase: set.phase, t: +set.t.toFixed(2), said: set.said.slice(), played: S.played.slice(), below: !!rt.up, black: +rt.black.toFixed(2),
    here: +rt.here.toFixed(1), warnFrom: piece.warnFrom, at: piece.at, to: piece.to, hatch: piece.hatch, hole: { x: piece.hole.x, z: piece.hole.z }, out: { x: piece.out.x, z: piece.out.z },
  };
}


export function pieceJump(ctx, back = 1.5) {
  const rt = rtOf(ctx);
  if (!rt || rt.lift || rt.up) return null;
  const q = routePointAt(ctx.deck, (rt.herd ? rt.piece.sites[0].from : rt.piece.warnFrom) - back);
  if (!insideLevel(ctx.deck, q.x, q.z, 0.4)) return null;
  Object.assign(ctx.player, { x: q.x, z: q.z, yaw: yawTo(q.dir) }); ctx.camState = null;
  return { x: q.x, z: q.z };
}
