














import * as THREE from 'three';
import { moveInLevel, progressAt, routePointAt, wallPointAt } from '../../../../web-engine/horror/level.js';
import {
  HERD, RUNNERS, afterKnock, createHerd, frontAt, runnerAt, stepHerd,
} from '../../../../web-engine/horror/herd.js';
import { COW, PORKER, STRIDES_PER_M, chickenPose, deathTwitch, locomotion } from '../../../../web-engine/horror/creatureAnim.js';
import { applyChickenPose, CREATURE_FACE } from '../creatures/rigs.js';
import { dreadSfx } from '../audio/dreadSfx.js';
import { setPieceSfx } from '../audio/setPieceSfx.js';
import { stagedFor } from '../../../../web-engine/horror/encounters.js';
import { boxGeo } from './geo.js';
import { cue, playerHasControl } from './hazardsRuntime.js';
import { grit, notNow, sceneRunning } from './encountersRuntime.js';
import { stageWaits } from './suspenseRuntime.js';
import { buildProp } from './kit.js';
import { CLEAR, FADE } from '../../../../web-engine/horror/propFade.js';

const PEN = Object.freeze({ wide: 1.5, high: 1.35, first: 1.6, apart: 1.9, clear: 1.5, each: 3 });
const PROFILE = Object.freeze({ porker: PORKER, cow: COW });
const CADENCE = 0.7;        

const FOURS = Object.freeze({ pitch: 1.72, down: -0.17, on: 0.13, chin: -1.35, leg: 0.75, arm: 0.6, bound: 0.05, before: -0.9, tuck: 0.3, short: Object.freeze({ armL: 0.62, armR: 0.76 }) });

const HAULED = Object.freeze({ pitch: 1.5, down: -0.1, on: 0.16, chin: -1.15, leg: 0.6, arm: 0.45, bound: 0.05, before: 0.05, tuck: 0.3 });
const LAMP_OUT = 0.04;
const SAFE = 1.15;          
const THROWN = 0.25;        

const BRACE = Object.freeze({ after: 0.3, turn: 0.28, to: 0.35, by: 1.2, seconds: 2, open: 0.8, wall: 1.1 });   
const HEARD = 12;           
const FALL = Object.freeze({ before: 3.4, turn: 0.55, still: 1.5, from: 3.5 });   
const BOLT = Object.freeze({ far: 14, off: 0.12 });
const GRUNTS = 2;           
const LANES = 0.7;          
const LENS = 0.75;          






export function penPlaces(plan, sites, gates = stagedFor(plan, 3).gates) {
  const own = [...gates, ...plan.rooms.map((r) => r.door), ...(plan.halls || []).map((h) => h.open)].filter(Boolean);
  const out = [];
  sites.forEach((s, site) => {
    const run = routePointAt(plan, s.corner + 0.5).run; let n = 0; let was = -9;
    for (let m = s.corner + PEN.first + PEN.wide / 2; n < PEN.each && routePointAt(plan, m + PEN.wide / 2).run === run; m += 0.25) {
      if (m - was < PEN.apart) continue;
      for (const side of n % 2 ? [-1, 1] : [1, -1]) {
        const w = wallPointAt(plan, m, side);
        if (own.some((g) => Math.hypot(g.x - w.x, g.z - w.z) < PEN.clear)) continue;
        out.push({ ...w, m, site }); n += 1; was = m; break;
      }
    }
  });
  return out;
}


export function clearOfPens(plan, dressing, pens, sites) {
  const inTheWay = (p) => {
    if (p.place === 'ceiling' || p.name === 'locker') return false;
    const m = progressAt(plan, p.x, p.z); const q = routePointAt(plan, m);
    return sites.some((s) => m > s.end && m < s.start) && Math.hypot(p.x - q.x, p.z - q.z) - (p.r || 0) < LANES;
  };
  return { ...dressing, props: dressing.props.filter((p) => !inTheWay(p) && !pens.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < PEN.wide)) };
}

function buildPen(ctx, q, i) {
  const m = ctx.kit.mat; const g = new THREE.Group();
  g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(q.nx, q.nz); ctx.deckGroup.add(g);   
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(PEN.wide, PEN.high), new THREE.MeshBasicMaterial({ color: 0x010202, fog: false }));
  dark.position.set(0, PEN.high / 2, 0.02); dark.userData.noBake = true; g.add(dark);
  const add = (w, h, x, y) => { const o = new THREE.Mesh(boxGeo(w, h, 0.1, 0.5), m.rust); o.position.set(x, y, 0.05); g.add(o); };
  add(PEN.wide + 0.2, 0.1, 0, PEN.high + 0.05);
  for (const s of [-1, 1]) add(0.1, PEN.high, s * (PEN.wide / 2 + 0.05), PEN.high / 2);
  const bars = new THREE.Group(); bars.position.z = 0.13; g.add(bars);
  bars.add(buildProp('penGate', { len: PEN.wide - 0.04, h: PEN.high - 0.08 }, ctx.kit, ctx.mat));
  
  const at = (k) => ({ x: q.x + g.matrix.elements[0] * k, z: q.z + g.matrix.elements[2] * k, r: 0.25 }); g.updateMatrix();
  (ctx.deckGroup.userData.hung ||= []).push({ mesh: g, circles: [-0.6, 0, 0.6].map(at), h: PEN.high + 0.1, beside: FADE.beside, fade: CLEAR });
  return { ...q, bars, i, t: -1 };
}


function openPen(pen, k) {
  const { bars, i } = pen;
  bars.rotation.set(k * Math.PI / 2, 0, k * [0.12, -0.2, 0.07][i % 3], 'YXZ');
  bars.position.set(k * [0.1, -0.14, 0.05][i % 3], k * 0.03, 0.13 + k * 0.25);
}





export function createHerdPiece(ctx, piece, done) {
  const H = { ctx, piece, herd: createHerd(piece, done), pens: piece.pens.map((q, i) => buildPen(ctx, q, i)), beasts: [], t: 0, here: 0, grunt: 1, step: 0, dark: null, broken: 0, fall: null, throwTo: null, first: done };
  if (done) { for (const p of H.pens) openPen(p, 1); return H; }
  const q = routePointAt(ctx.deck, piece.sites[0].start);
  H.beasts = RUNNERS.map((r) => {
    const b = ctx.addChicken(q.z, q.x, r.kind);
    ctx.birds.splice(ctx.birds.indexOf(b), 1);
    hide(b); onAllFours(b.rig);
    return { b, r, gait: b.anim.seed || 0, m: null, cry: 0 };
  });
  return H;
}





export function onAllFours(rig) {
  for (const n of ['armL', 'armR', 'tentacleL', 'tentacleR']) if (rig.named[n]) rig.named[n].rotation.order = 'YXZ';
  
  for (const [n, k] of Object.entries(FOURS.short)) if (rig.named[n]) rig.named[n].scale.set(k, 1, k);
}

function hide(b) { b.mesh.visible = false; if (b.shade) b.shade.visible = false; }

function dropBeasts(H, all) {
  for (const q of H.beasts) {
    if (!all && q.r.hurt && H.fall) continue;
    hide(q.b);
    for (const o of [q.b.mesh, q.b.shade]) if (o && o.parent) o.parent.remove(o);
  }
  H.beasts = H.beasts.filter((q) => !all && q.r.hurt && H.fall);
}






function wayAt(plan, m) {
  const a = routePointAt(plan, m - 0.8); const b = routePointAt(plan, m + 0.8);
  const dx = b.x - a.x; const dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1;
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dir: { x: dx / l, z: dz / l } };
}

const swing = (gait, phase) => Math.sin((gait + phase) * Math.PI * 2);


export function runPose(kind, anim, gait, t, hurt) {
  const pose = chickenPose({ ...anim, state: 'stalk', gait, t }, { ...(PROFILE[kind] || {}), locomotion: locomotion(kind, hurt ? 1 : 0) });
  if (kind === 'chicken') return pose;
  
  const F = kind === 'cow' ? HAULED : FOURS; const back = swing(gait, 0);
  const leg = (p) => ({ ...pose.legL, swing: F.leg * swing(gait, p), lift: 0.05 * Math.max(0, swing(gait, p + 0.25)) });
  const pitch = F.pitch + 0.13 * back;
  const arm = (p, side, lame) => ({ reach: pitch + F.before + (lame ? 0.25 : F.arm) * swing(gait, p), press: 0, spread: side * F.tuck });
  return {
    ...pose, front: null, arms: false, swing: 0, sway: 0, crawl: true, bodySquash: 1, neckReach: 0.5, wingFlap: 0, mutantLag: 0, torsoPitch: pitch, bodyRoll: hurt ? 0.22 * back : 0.05 * swing(gait, 0.1),
    bodyLift: F.down + F.bound * Math.max(0, swing(gait, 0.3)), shoveX: F.on, shoveY: 0, headPitch: F.chin - 0.13 * back, headBob: 0, headThrust: 0,
    legL: leg(0), legR: leg(hurt ? 0.5 : 0.12), wingL: arm(0.45, 1), wingR: arm(0.57, -1, hurt),
  };
}

function placeBeast(ctx, H, q, m, dt) {
  const { b, r } = q; const w = wayAt(ctx.deck, m);
  const speed = r.speed || HERD.speed;
  const x = w.x - w.dir.z * r.lane; const z = w.z + w.dir.x * r.lane;
  q.gait += speed * dt * (STRIDES_PER_M[r.kind] || 1) * CADENCE; q.m = m;
  b.x = x; b.z = z; b.mesh.position.set(x, 0, z);
  b.mesh.rotation.y = 0; b.mesh.rotation.z = Math.atan2(-w.dir.x, -w.dir.z) + Math.PI + CREATURE_FACE;
  applyChickenPose(b.rig, runPose(r.kind, b.anim, q.gait, H.t, r.hurt));
  const eye = ctx.camera && ctx.camera.position;
  b.mesh.visible = !eye || Math.hypot(eye.x - x, eye.z - z) > LENS;
  if (b.shade) { b.shade.visible = true; b.shade.position.set(x, 0.01, z); }
}


function layDown(H, q) {
  const { b } = q; const u = Math.min(1, (H.t - H.fall.at) / FALL.turn); const k = u * u;
  b.mesh.visible = true; b.mesh.rotation.y = H.fall.side * k * 1.25;
  b.mesh.position.y = -0.12 * k;
  const leg = b.rig.named && b.rig.named.legL; const kick = deathTwitch(Math.max(0, H.t - H.fall.at - 0.3), b.anim.seed);
  if (leg && u >= 1) leg.rotation.y = 0.5 + kick.legKick;
}





const jolt = (ctx, k) => { ctx.shake = Math.max(ctx.shake, k); };

const heardAt = (H, m) => { const q = routePointAt(H.ctx.deck, Math.max(H.here - HEARD, Math.min(m, H.here + HEARD))); return { x: q.x, z: q.z }; };

const CUES = {
  hush(ctx) { ctx.player.away = true; if (ctx.look) ctx.look.stillAir = true; dreadSfx.play('airStop', { gain: 1 }); },
  back(ctx) { ctx.player.away = false; if (ctx.look) ctx.look.stillAir = false; },
  bars(ctx, H) {
    if (ctx.look) ctx.look.stillAir = false;
    const at = heardAt(H, H.herd.site.corner);
    if (!setPieceSfx.play('barsGo', at)) {
      cue('doorLeaf', { ...at, gain: 1, rate: 0.8 }); cue('breach', { ...at, gain: 0.7, rate: 1.1, when: 0.06 });
      cue('chainRattle', { ...at, gain: 1, when: 0.14 }); cue('doorLeaf', { ...at, gain: 1, rate: 1.05, when: 0.22 }); cue('metalGroan', { ...at, gain: 0.8, when: 0.3 });
    }
    for (const p of H.pens) p.t = 0.07 * (p.i % PEN.each);
    H.dark = lampsOf(ctx, H.herd.site); jolt(ctx, 0.12);
  },
  knock(ctx, H) {
    const p = ctx.player; const v = p.vitals;
    if (v) v.health = afterKnock(v.health);
    p.staggerT = 0.3; ctx.flinchT = 0; jolt(ctx, 0.4);
    if (!setPieceSfx.play('wallKnock', { x: p.x, z: p.z })) cue('bodyFallSmall', { x: p.x, z: p.z, gain: 1, rate: 0.8 });
    cue('porkerIdle', { x: p.x, z: p.z, gain: 0.8, rate: 1.2 });
    H.throwTo = { left: THROWN, side: H.across < 0 ? -1 : 1 };
  },
  by() {},
  what(ctx, H) {
    const at = heardAt(H, H.herd.site.corner + 6);
    cue('horseScream', { ...at, gain: 0.7, rate: 0.7 });
    for (let i = 0; i < 5; i += 1) {
      const when = 1.5 + i * 0.42;
      if (!setPieceSfx.play('farHoof', { ...at, gain: 1 - 0.16 * i, rate: 1 - 0.03 * (i % 2), when })) cue('hoofClop', { ...at, gain: 0.5 - 0.08 * i, rate: 0.6, when });
    }
  },
  over(ctx, H) { ctx.player.away = false; dropBeasts(H, false); },
};


function lampsOf(ctx, site) {
  if (!ctx.look) return [];
  const all = [];
  ctx.look.fixtures.forEach((f, i) => {
    const m = progressAt(ctx.deck, f.x, f.z);
    if (f.run >= 0 && !f.dead && f.kind !== 'fire' && f.kind !== 'prop' && m > site.end && m < site.start) all.push({ i, m, x: f.x, z: f.z });
  });
  return all.sort((a, b) => b.m - a.m).filter((_, k) => k % 3 !== 1);
}

function breakLamps(ctx, H, front) {
  while (H.dark && H.dark.length && H.dark[0].m >= front) {
    const l = H.dark.shift(); ctx.look.breakLamp(l.i); H.broken += 1;
    cue('spark', { x: l.x, z: l.z, gain: 0.8, rate: 0.9 + 0.1 * (H.broken % 3) }); grit(ctx, l.x, l.z, 1);
  }
}


function thunder(ctx, H, dt) {
  const on = H.beasts.filter((q) => q.m !== null && !(q.r.hurt && H.fall));
  const t = H.herd.t; const near = on.length ? Math.min(...on.map((q) => Math.abs(q.m - H.here))) : Math.max(8, 20 - 6 * t);
  H.step -= dt;
  const only = on.length && on.every((q) => q.r.hurt);
  if (!only) jolt(ctx, 0.07 * Math.max(0, 1 - near / 16));
  if (H.step > 0) return;
  const nearest = on.reduce((a, q) => (!a || Math.abs(q.m - H.here) < Math.abs(a.m - H.here) ? q : a), null);
  const at = heardAt(H, nearest ? nearest.m : H.herd.site.start); const loud = only ? 0.5 : Math.min(1, 0.25 + 6 / (near + 5));
  H.beat = (H.beat || 0) + 1;
  
  const many = !only && setPieceSfx.play('herdRun', { ...at, gain: loud, rate: 0.95 + 0.05 * (H.beat % 3) });
  if (!many) cue(H.beat % 2 ? 'hoofClop' : 'trotterClatter', { ...at, gain: loud, rate: 0.75 + 0.09 * (H.beat % 4) });
  H.step = only ? 0.34 : many ? 0.45 : 0.11;
  if (many || (H.beat % 6 === 0 && !only)) grit(ctx, ctx.player.x, ctx.player.z, 1);
}






function acrossOf(ctx, here) {
  const q = routePointAt(ctx.deck, here); const p = ctx.player;
  return (p.x - q.x) * -q.dir.z + (p.z - q.z) * q.dir.x;
}

function carry(ctx, H, dt) {
  if (!H.throwTo) return;
  const p = ctx.player; const q = routePointAt(ctx.deck, H.here); const to = H.throwTo.side * SAFE;
  const step = Math.min(1, dt / Math.max(dt, H.throwTo.left)) * (Math.abs(H.across) >= SAFE ? 0 : to - H.across);
  const at = moveInLevel(ctx.deck, p, -q.dir.z * step, q.dir.x * step, 0.4, ctx.solidProps);
  p.x = at.x; p.z = at.z;
  H.throwTo.left -= dt;
  if (H.throwTo.left <= 0) H.throwTo = null;
}


const stirred = (p, was) => !was || Math.hypot(p.x - was.x, p.z - was.z) > 0.002 || Math.abs(p.yaw - was.yaw) > 0.002;






function bracing(ctx, H, dt, his) {
  const p = ctx.player; H.stood = { x: p.x, z: p.z, yaw: p.yaw };
  H.still = H.throwTo ? BRACE.after : his ? 0 : (H.still || 0) + dt;
  const comes = H.beasts.some((q) => q.m !== null && q.m > H.here - BRACE.by && !(q.r.hurt && H.fall));
  if (H.herd.phase !== 'moment' || !H.seen || !comes || H.still < BRACE.after || Math.abs(H.across) > SHOT.wide) { H.brace = null; return; }
  H.brace = H.brace || { t: 0, side: 1 }; H.brace.t += dt;
  if (H.throwTo) H.brace.side = H.throwTo.side; else if (Math.abs(H.across) > 0.3 || H.brace.t === dt) H.brace.side = H.across < 0 ? -1 : 1;
}


export function herdBody(ctx, H, busy = false) {
  const p = ctx.player; const b = H.brace;
  if (!b || p.dead || !H.stood) return null;
  if (!H.throwTo && busy) return null;
  if (!H.throwTo && stirred(p, H.stood)) { H.brace = null; H.still = 0; return null; }
  const { dir } = routePointAt(ctx.deck, H.here);   
  const x = b.side * dir.z + BRACE.to * dir.x; const z = -b.side * dir.x + BRACE.to * dir.z;
  const off = p.yaw - Math.atan2(-x, z); const k = Math.min(1, b.t / BRACE.turn);
  return { y: 0, hold: b.side < 0 ? 'braceL' : 'braceR', phase: b.t / BRACE.seconds, turn: Math.atan2(Math.sin(off), Math.cos(off)) * k * k * (3 - 2 * k),
    lean: Math.max(0, Math.min(1, (Math.abs(H.across) - BRACE.open) / (BRACE.wall - BRACE.open))) };
}


export function stepHerdPiece(ctx, H, dt, told) {
  const p = ctx.player;
  if (H.first) {   
    H.first = false;
    if (ctx.look) for (const l of lampsOf(ctx, H.piece.sites[0])) ctx.look.breakLamp(l.i);
  }
  if (H.herd.phase === 'done') return;
  if (p.dead) { leaveHerdPiece(ctx, H); return; }
  const idle = H.herd.phase === 'idle';
  if (idle && !playerHasControl(ctx)) return;
  H.t += dt; H.here = progressAt(ctx.deck, p.x, p.z); H.across = acrossOf(ctx, H.here);
  const alone = !(ctx.coopNet && ctx.coopNet.active);
  const r = stepHerd(H.herd, dt, {
    here: H.here, across: H.across, fallen: H.fall ? H.t - H.fall.at : null,
    ready: alone && !p.struggle && !p.latchedBy && !sceneRunning() && !notNow(ctx, 1) && !(idle && stageWaits()),
  });
  H.herd = r.s;
  for (const c of r.cues) CUES[c](ctx, H);
  if (r.cues.includes('bars')) told();
  if (H.herd.phase === 'idle') gruntOn(H, dt);
  if (H.herd.phase === 'moment' || H.herd.phase === 'out') runOn(ctx, H, dt);
  const his = stirred(p, H.stood); if (H.throwTo) H.still = BRACE.after;
  carry(ctx, H, dt);
  bracing(ctx, H, dt, his);
}


function gruntOn(H, dt) {
  const s = H.piece.sites.find((q) => H.here < q.corner && q.corner - H.here < 16);
  H.grunt -= dt;
  if (!s || H.grunt > 0) return;
  H.grunt = GRUNTS * (0.8 + 0.4 * Math.abs(Math.sin(H.t * 3)));
  cue('porkerIdle', { ...heardAt(H, s.corner + 1), gain: 0.55, rate: 0.85 + 0.2 * Math.abs(Math.sin(H.t * 5)) });
}

function runOn(ctx, H, dt) {
  const { site, phase } = H.herd; const t = phase === 'moment' ? H.herd.t : Infinity;
  for (const pen of H.pens) if (pen.t >= 0 && pen.t < 1) { pen.t = Math.min(1, pen.t + dt * 3.2); openPen(pen, pen.t * pen.t); }
  for (const q of H.beasts) {
    if (q.r.hurt && H.fall) { layDown(H, q); continue; }
    const m = phase === 'moment' ? runnerAt(q.r, t, site) : null;
    if (m === null) { if (q.m !== null) { hide(q.b); q.m = null; } continue; }
    placeBeast(ctx, H, q, m, dt);
    if (m <= site.corner) H.seen = true;
    if (q.cry < 1 && m - H.here < 5) { q.cry = 1; if (q.r.kind !== 'chicken' || q.r.lane > 0) cue({ porker: 'porkerAlert', cow: 'cowIdle', chicken: 'chickAlert' }[q.r.kind], { x: q.b.x, z: q.b.z, gain: 0.7, rate: 1.1 }); }
    if (q.r.hurt && ((m > H.here && m - H.here < FALL.before) || m < site.end + FALL.from)) {
      
      
      H.fall = { at: H.t, side: H.across > q.r.lane ? 1 : -1 };
      cue('porkerHurt', { x: q.b.x, z: q.b.z, gain: 1, rate: 0.8 }); cue('bodyFallLarge', { x: q.b.x, z: q.b.z, gain: 0.9, when: 0.35 });
    }
  }
  if (phase !== 'moment') return;
  breakLamps(ctx, H, frontAt(t, site));
  thunder(ctx, H, dt);
}






export function shootHerdPiece(ctx, H, from, yaw) {
  if (H.herd.phase !== 'moment') return null;
  let best = null;
  for (const q of H.beasts) {
    if (q.m === null || !q.b.mesh.visible || q.m > H.herd.site.corner || (q.r.hurt && H.fall)) continue;
    const dx = q.b.x - from.x; const dz = q.b.z - from.z; const d = Math.hypot(dx, dz);
    const off = Math.atan2(-dx, dz) - yaw;
    if (d < BOLT.far && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < Math.max(BOLT.off, Math.atan2(q.r.half, d)) && (!best || d < best.d)) best = { q, d };
  }
  if (!best) return null;
  const { b, r } = best.q;
  cue({ porker: 'porkerHurt', cow: 'cowHurt', chicken: 'chickHurt' }[r.kind], { x: b.x, z: b.z, gain: 1 });
  return [b.x, r.kind === 'chicken' ? 0.45 : 0.75, b.z];
}


export const herdInView = (H) => H.herd.phase === 'moment' && !!H.seen;


export function leaveHerdPiece(ctx, H) {
  if (H.herd.phase === 'idle' || H.herd.phase === 'done') return;
  ctx.player.away = false; if (ctx.look) ctx.look.stillAir = false;
  H.throwTo = null; H.brace = null; dropBeasts(H, false);
  H.herd = { ...H.herd, phase: 'done' };
}

const SHOT = Object.freeze({ back: 3, tallBack: 3.8, lee: 0.7, eye: 1.75, on: 6, over: 0.35, y: 0.95, tallY: -0.1, near: 1.4, wide: 1.6 });


export function herdPieceShot(ctx, H, aspect) {
  if (H.herd.phase !== 'moment' || ctx.player.dead) return null;
  const { site } = H.herd; const from = site.end + HERD.past; const tall = aspect < 1;
  
  if (Math.abs(H.across) > SHOT.wide || H.here - from < SHOT.near || H.here > site.corner - 1.5) return null;
  if (!H.lee || Math.abs(H.across) > 0.3) H.lee = H.across < 0 ? -1 : 1;
  const at = (m, a, y) => { const q = routePointAt(ctx.deck, m); return { x: q.x - q.dir.z * a, y, z: q.z + q.dir.x * a }; };
  const eye = at(Math.max(from + 0.3, H.here - (tall ? SHOT.tallBack : SHOT.back)), H.lee * SHOT.lee, SHOT.eye);
  return { eye, target: at(Math.min(site.corner, H.here + SHOT.on), H.lee * SHOT.over, tall ? SHOT.tallY : SHOT.y), fov: tall ? 64 : 56, rates: { eye: 3.2, target: 3.2, fov: 3 } };
}


export const herdPieceDebug = (H) => ({
  phase: H.herd.phase, t: +H.herd.t.toFixed(2), said: H.herd.said.slice(), here: +H.here.toFixed(1), across: +(H.across || 0).toFixed(2), hits: H.herd.hits,
  site: H.herd.site, sites: H.piece.sites.map((s) => [s.from, s.to]), pens: H.pens.length, open: H.pens.filter((p) => p.bars.rotation.x > 1).length,
  broken: H.broken, fallen: !!H.fall, brace: H.brace ? H.brace.side : 0, seen: H.beasts.filter((q) => q.b.mesh.visible).map((q) => [q.r.kind, q.m === null ? null : +q.m.toFixed(1)]),
});
