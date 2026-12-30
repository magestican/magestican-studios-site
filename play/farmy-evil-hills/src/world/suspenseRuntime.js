

















import { beatsFor } from '../../../../web-engine/horror/beats.js';
import { PROFILES } from '../../../../web-engine/horror/creatureAnim.js';
import { say } from '../../../../web-engine/horror/barks.js';
import { corners, progressAt, routePointAt } from '../../../../web-engine/horror/level.js';
import {
  LAMPS, approachesFor, createDread, holdingBreath, lampOrder, sceneWaits, stepDread,
} from '../../../../web-engine/horror/suspense.js';
import { dreadSfx } from '../audio/dreadSfx.js';
import { voxSheet } from '../audio/sheets.js';
import { openingIn } from './beatsRuntime.js';
import { encountersJump, grit, notNow, sceneBroke, sceneRunning, scenesStarted } from './encountersRuntime.js';
import { cue, hazardList, playerHasControl } from './hazardsRuntime.js';

const S = { rt: null };
const rtOf = (ctx) => (S.rt && S.rt.ctx === ctx ? S.rt : null);

const LAMP = Object.freeze({ snap: 0.07, calm: 1.5, calmDark: 0.35, sag: 0.15, sagFor: 1.2, near: 6, bend: 1 });   
const FAR = Object.freeze({ corner: [6, 20], else: [15, 19, 11, 7], fromHole: 3, rate: 0.75 });            
const STEPS = Object.freeze({ behind: 3.5, stride: 0.8, after: 0.4, still: 0.05, jump: 1 });               
const VOICE = Object.freeze({ seconds: 1.3, words: 3 });


const ON_HIM = Object.freeze({ far: 10, close: 6 });


const COMING = 2.5;
const LOOK = Object.freeze({ after: 0.25, seconds: 1.6 });


const LOUD = Object.freeze({ lamp: 1.6, far: 2.6, feet: 1.3, fans: 1, breath: 1 });


function tellSound(effect, { gain, ...place }, borrowed) {
  if (!dreadSfx.play(effect, { gain, ...place }) && borrowed) cue(borrowed.effect, { ...place, gain: borrowed.gain, rate: borrowed.rate });
}


export function buildSuspense(ctx, seed, scenes, hazards = hazardList(ctx)) {
  if (!ctx.isBoss) dreadSfx.load();
  const { approaches, missing } = ctx.isBoss ? { approaches: [], missing: [] } : approachesFor(ctx.deck, seed, scenes, {
    
    beats: beatsFor(seed, ctx.deck, { hazards }).map((b) => b.progress),
    hazards: hazards.map((h) => h.progress),
  });
  S.rt = {
    ctx, scenes, missing, d: createDread(approaches), t: 0, due: [], lamps: new Map(), heard: null, steps: null, was: null,
  };
}


export const dreadNow = () => (S.rt
  ? { music: S.rt.d.music, air: S.rt.d.air, shut: S.rt.d.shut, quiet: holdingBreath(S.rt.d) }
  : { music: 1, air: 1, shut: 0, quiet: false });


export const wallsWait = () => !!S.rt && S.rt.d.clear;


export const stageWaits = () => !!S.rt && sceneWaits(S.rt.d);


export function showDread(shut) {
  const el = typeof document !== 'undefined' ? document.getElementById('dread') : null;
  const v = shut.toFixed(2);
  if (el && el.style.opacity !== v) el.style.opacity = v;
}


export const heardPlace = () => {
  const h = S.rt && S.rt.heard;
  return h && S.rt.t >= h.from && S.rt.t < h.until ? h : null;
};

const coming = (ctx) => ctx.birds.some((b) => b.alive && !b.apparition && b.anim.state !== 'dormant'
  && Math.hypot(b.x - ctx.player.x, b.z - ctx.player.z) < (PROFILES[b.kind]?.speed.stalk ?? 0) * COMING);

const hears = (rt, x, z) => { rt.heard = { x, z, from: rt.t + LOOK.after, until: rt.t + LOOK.after + LOOK.seconds }; };
const later = (rt, seconds, run) => rt.due.push({ at: rt.t + seconds, run });






function corridorLamps(ctx) {
  const out = [];
  if (ctx.look) {
    ctx.look.fixtures.forEach((f, i) => {
      if (f.run >= 0 && !f.dead && f.kind !== 'fire' && f.kind !== 'prop') out.push({ i, p: progressAt(ctx.deck, f.x, f.z), f });
    });
  }
  return out;
}


function lampTo(rt, i, to, calm, stay = Infinity) {
  const l = rt.lamps.get(i) || { k: 1 };
  rt.lamps.set(i, { ...l, to, stay, pace: 1 / (calm ? LAMP.calm : LAMP.snap) });
}

const sag = (rt, lamp, calm) => { if (lamp) lampTo(rt, lamp.i, LAMP.sag, calm, LAMP.sagFor); };
const nearestLamp = (lamps, p) => lamps.filter((l) => Math.abs(l.p - p) <= LAMP.near)
  .sort((a, b) => Math.abs(a.p - p) - Math.abs(b.p - p))[0];

function stepLamps(rt, dt) {
  const { look } = rt.ctx;
  for (const [i, l] of rt.lamps) {
    l.k = l.k < l.to ? Math.min(l.to, l.k + dt * l.pace) : Math.max(l.to, l.k - dt * l.pace);
    if (l.k === l.to && l.to < 1) { l.stay -= dt; if (l.stay <= 0) l.to = 1; }
    if (l.k === 1 && l.to === 1) { rt.lamps.delete(i); if (look) look.override(i, null); } else if (look) look.override(i, l.k);
  }
}






function farPlace(ctx, rt, here) {
  const next = rt.scenes[scenesStarted()];
  const holes = [...(next ? next.enter.map((e) => ctx.gateMeshes[e.gi].gate) : []),
    ...ctx.gateMeshes.filter((q) => q.gate.scripted && !q.opened).map((q) => q.gate)];   
  const [lo, hi] = FAR.corner;
  const tries = [...corners(ctx.deck).map((c) => c.progress - here).filter((m) => m >= lo && m <= hi), ...FAR.else];
  const spots = tries.map((m) => ({ ...routePointAt(ctx.deck, here + m), p: here + m }));
  return spots.find((q) => holes.every((h) => Math.hypot(h.x - q.x, h.z - q.z) >= FAR.fromHole)) || spots[0];
}

const TELL = {
  lamps(ctx, rt, here, calm) {
    const lamps = corridorLamps(ctx);
    for (const { i, when } of lampOrder(lamps, here)) {
      const { f } = lamps.find((l) => l.i === i);
      later(rt, when, () => {
        lampTo(rt, i, calm ? LAMP.calmDark : LAMPS.dark, calm);
        tellSound('lampDie', { x: f.x, z: f.z, gain: LOUD.lamp }, { effect: 'spark', gain: 0.5, rate: 0.6 });
      });
    }
  },
  far(ctx, rt, here, calm) {
    const at = farPlace(ctx, rt, here);
    const next = rt.scenes[scenesStarted()];
    const cow = !!next && next.enter.some((e) => e.species === 'cow');
    tellSound(cow ? 'farCow' : 'farPig', { x: at.x, z: at.z, gain: LOUD.far },
      { effect: cow ? 'cowIdle' : 'porkerIdle', gain: 1, rate: FAR.rate });
    
    const bend = corners(ctx.deck).map((c) => c.progress).find((c) => c > here + FAR.corner[0] - 2);
    sag(rt, nearestLamp(corridorLamps(ctx).filter((l) => l.p > here + 1), Math.min(at.p, (bend ?? Infinity) - LAMP.bend)), calm);
    hears(rt, at.x, at.z);
  },
  steps(ctx, rt, here) {
    rt.steps = { walked: STEPS.stride, still: 0, owed: false };   
    const at = routePointAt(ctx.deck, Math.max(0, here - STEPS.behind));
    const over = routePointAt(ctx.deck, here + 1);
    grit(ctx, over.x, over.z, 2);   
    hears(rt, at.x, at.z);
  },
  voice(ctx) {
    const b = ctx.barks;
    const line = say(b, null, { who: 'pa', force: true, whole: false });
    if (!line) return;
    voxSheet.speak(line.id, 0.85, VOICE.seconds);
    b.current.text = `${line.text.split(/\s+/).slice(0, VOICE.words).join(' ').replace(/[.,;:!?]+$/, '')}-`;
    b.current.until = b.t + VOICE.seconds + 0.5;      
    b.quietUntil = Math.max(b.quietUntil, b.current.until);
  },
  air(ctx, rt, here, calm) {
    tellSound('airStop', { gain: LOUD.fans });   
    if (ctx.look) ctx.look.stillAir = true;
    sag(rt, nearestLamp(corridorLamps(ctx).filter((l) => l.p > here + 1), here + 3), calm);
  },
};


function back(ctx, rt, calm) {
  rt.due = []; rt.steps = null; rt.heard = null;
  for (const i of rt.lamps.keys()) lampTo(rt, i, 1, calm);
  if (ctx.look) ctx.look.stillAir = false;
}


function stepFeet(ctx, rt, here, moved, dt) {
  const f = rt.steps;
  if (!f) return;
  const land = () => {
    const at = routePointAt(ctx.deck, Math.max(0, here - STEPS.behind));
    tellSound('behind', { x: at.x, z: at.z, gain: LOUD.feet }, { effect: 'stepDeck', gain: 0.8, rate: 0.8 });
  };
  if (moved > STEPS.still * dt) {
    f.still = 0; f.owed = true; f.walked += moved;
    if (f.walked >= STEPS.stride) { f.walked = 0; land(); }
  } else {
    f.still += dt;
    if (f.owed && f.still >= STEPS.after) { f.owed = false; land(); }
  }
}


export function stepSuspense(ctx, dt) {
  const rt = rtOf(ctx);
  if (!rt || ctx.isBoss) return;
  rt.t += dt;
  const p = ctx.player;
  const here = progressAt(ctx.deck, p.x, p.z);
  const calm = !!(ctx.access && ctx.access.reducedMotion);   
  const { d, cues } = stepDread(rt.d, dt, {
    here,
    hold: !playerHasControl(ctx) || sceneRunning()
      || (holdingBreath(rt.d) ? notNow(ctx, 1, ON_HIM.close) : notNow(ctx, 1, ON_HIM.far) || coming(ctx)),
    scene: scenesStarted(),
    burst: sceneBroke(ctx),
    opening: p.dead ? 0 : openingIn(ctx),
  });
  rt.d = d;
  for (const c of cues) {
    if (c.do === 'tell') TELL[c.tell](ctx, rt, here, calm);
    else if (c.do === 'back') back(ctx, rt, calm);
    else if (!p.dead) tellSound('letGo', { gain: LOUD.breath }, { effect: 'breath', gain: 0.6, rate: 0.8 });
  }
  const now = rt.due.filter((q) => q.at <= rt.t);
  rt.due = rt.due.filter((q) => q.at > rt.t);
  for (const q of now) q.run();
  const moved = rt.was ? Math.hypot(p.x - rt.was.x, p.z - rt.was.z) : 0;
  rt.was = { x: p.x, z: p.z };
  stepFeet(ctx, rt, here, moved < STEPS.jump ? moved : 0, dt);
  stepLamps(rt, dt);
}






export function suspenseDebug(ctx) {
  const rt = rtOf(ctx);
  if (!rt) return null;
  const { d } = rt;
  return {
    approaches: d.approaches.map((a) => ({
      tell: a.tell, scene: a.scene, from: +a.from.toFixed(1), at: +a.at.toFixed(1), to: +a.to.toFixed(1),
    })),
    clear: d.clear, next: d.next, phase: d.phase, t: +d.t.toFixed(2), music: +d.music.toFixed(2), air: +d.air.toFixed(2), shut: +d.shut.toFixed(2),
    lamps: [...rt.lamps].map(([i, l]) => ({ i, k: +l.k.toFixed(2) })), heard: heardPlace(),
    played: d.played.slice(), dropped: d.dropped.slice(), missing: rt.missing.slice(),
  };
}


export function suspenseJump(ctx, i) {
  const rt = rtOf(ctx);
  const a = rt && rt.d.approaches[i];
  if (!a) return null;
  back(ctx, rt, false);
  const scene = a.scene === null ? rt.scenes.findIndex((s) => s.at > a.at) : a.scene;
  if (scene >= 0) encountersJump(ctx, scene);
  rt.d = { ...createDread(rt.d.approaches), next: i };
  return a.from;
}
