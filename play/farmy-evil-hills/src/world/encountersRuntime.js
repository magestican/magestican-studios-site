











import { createStage, gateHeld, holdsBack, stepStage } from '../../../../web-engine/horror/encounters.js';
import { inShot, walkedOn } from '../../../../web-engine/horror/inShot.js';
import { DIRECTOR } from '../../../../web-engine/horror/director.js';
import { OPENING_FIRE } from '../../../../web-engine/horror/gates.js';
import { progressAt } from '../../../../web-engine/horror/level.js';
import { MAX_HEALTH } from '../../../../web-engine/horror/health.js';
import { HALL_H } from '../constants.js';
import { startLight, openingIsMet } from './beatsRuntime.js';
import { cue, playerHasControl } from './hazardsRuntime.js';

const S = { rt: null };
const rtOf = (ctx) => (S.rt && S.rt.ctx === ctx ? S.rt : null);


const BUSY = Object.freeze({ within: 10, bodies: 2 });
const LIFT_CLEAR = 7;      
const PACE = Object.freeze({ max: 6, settle: 4 });   
const TREMBLE = Object.freeze({ within: 5, seconds: 0.6 });


const SIGNS = {
  inThePipe: { play: (x, z) => cue('chickCrawl', { x, z, gain: 0.9 }), tremble: 0.6 },
  ductRattle: { play: (x, z) => cue('ductRattle', { x, z, gain: 1 }), tremble: 1 },
  wallThud: { play: (x, z) => cue('wallThud', { x, z, gain: 1 }), shake: 0.16, grit: 1 },
  overhead: { play: (x, z) => cue('stepDeck', { x, z, gain: 1, rate: 0.7 }), shake: 0.08, grit: 2 },
};

export function buildEncounters(ctx, scenes) {
  S.rt = { ctx, stage: createStage(scenes), coming: [], ahead: new Map(), tremble: [], was: null, pace: 0 };
}


export const holeIsStaged = (gate) => !!S.rt && gateHeld(S.rt.stage, gate);


export function waitsForTheScreen(ctx, en, dt) {
  const rt = rtOf(ctx);
  const a = rt && rt.ahead.get(en.b);
  if (!a || en.e.phase !== 'telegraph') return false;
  const p = ctx.player; const g = en.gm.gate;
  const here = progressAt(ctx.deck, p.x, p.z);
  if (en.e.k >= 1) a.waited += dt;
  return holdsBack({ here, p: a.p, dist: Math.hypot(g.x - p.x, g.z - p.z), seen: inShot(ctx.deck, here, g, ctx.camera?.aspect), waited: a.waited });
}


const willShow = (ctx, rt, here, gate, seconds) => inShot(ctx.deck, walkedOn(ctx.deck, here, rt.pace * seconds), gate, ctx.camera?.aspect);


export function openingView(ctx) {
  const here = progressAt(ctx.deck, ctx.player.x, ctx.player.z);
  const rt = rtOf(ctx);
  return rt ? { here, pace: rt.pace, sees: (i, seconds) => willShow(ctx, rt, here, ctx.openingPending[i].gate, seconds) } : { here };
}


export function holdForTheScreen(ctx, at) {
  const rt = rtOf(ctx); const en = ctx.entrances[ctx.entrances.length - 1];
  if (rt && en && en.b) rt.ahead.set(en.b, { p: at, waited: 0 });
}


export const sceneRunning = () => !!S.rt && S.rt.stage.t >= 0;



export const sceneBroke = (ctx) => !S.rt || (!sceneRunning() && !S.rt.coming.length)
  || S.rt.coming.some((b) => !b.entering || ctx.entrances.some((q) => q.b === b && q.e.phase !== 'telegraph'));


export const scenesStarted = () => (S.rt ? S.rt.stage.next + (S.rt.stage.t >= 0 ? 1 : 0) : 0);

const GRIT = 0.25;   


export function grit(ctx, x, z, n) {
  let left = n;
  for (const d of ctx.debrisPool) {
    if (!left) return;
    if (d.live || !d.mesh) continue;
    left -= 1;
    d.live = true; d.settled = false; d.mesh.visible = true;
    d.mesh.scale.setScalar(GRIT);
    d.mesh.position.set(x + (Math.random() - 0.5) * 0.8, HALL_H - 0.12, z + (Math.random() - 0.5) * 0.8);
    d.vx = 0; d.vz = 0; d.vy = 0;
    if (d.dust) { d.mesh.material.opacity = 0.35; d.vy = -0.4; }
  }
}

function sign(ctx, rt, c) {
  const how = SIGNS[c.sound];
  how.play(c.x, c.z);
  if (how.shake) ctx.shake = Math.max(ctx.shake, how.shake);
  if (how.grit) grit(ctx, c.x, c.z, how.grit);
  if (!how.tremble) return;
  
  let best = null; let d = TREMBLE.within;
  for (const gm of ctx.gateMeshes) {
    if (!gm.grille || gm.opened) continue;
    const q = Math.hypot(gm.gate.x - c.x, gm.gate.z - c.z);
    if (q < d) { d = q; best = gm; }
  }
  if (best) rt.tremble.push({ gm: best, left: TREMBLE.seconds, amp: 0.02 * how.tremble });
}


export function notNow(ctx, bodies = BUSY.bodies, within = BUSY.within) {
  const p = ctx.player;
  if (p.dead || p.struggle || ctx.inSafe || !openingIsMet() || ctx.entrances.length) return true;
  if (p.vitals.health / MAX_HEALTH < DIRECTOR.valveHealthFrac) return true;
  if (ctx.liftCar && Math.hypot(p.x - ctx.liftCar.x, p.z - ctx.liftCar.z) < LIFT_CLEAR) return true;
  let on = 0;
  for (const b of ctx.birds) {
    if (b.alive && !b.apparition && b.anim.state !== 'dormant' && Math.hypot(b.x - p.x, b.z - p.z) < within) on += 1;
  }
  return on >= bodies;
}


export function stepEncounters(ctx, dt, wait = false) {
  const rt = rtOf(ctx);
  if (!rt || ctx.isBoss || !playerHasControl(ctx)) return;
  const p = ctx.player;
  const idle = rt.stage.t < 0;
  const here = progressAt(ctx.deck, p.x, p.z);
  
  if (rt.was !== null && dt > 0 && here - rt.was <= PACE.max * dt) {
    const now = Math.max(0, (here - rt.was) / dt);
    rt.pace += (now - rt.pace) * Math.min(1, dt * PACE.settle);
  }
  rt.was = here;
  const r = stepStage(rt.stage, dt, {
    here,
    hold: idle && (wait || notNow(ctx)),
    dists: (gi) => { const g = ctx.gateMeshes[gi].gate; return Math.hypot(g.x - p.x, g.z - p.z); },
    sees: (gi, seconds) => willShow(ctx, rt, here, ctx.gateMeshes[gi].gate, seconds),
  });
  rt.stage = r.s;
  
  if (sceneRunning()) ctx.openingCooldown = Math.max(ctx.openingCooldown, OPENING_FIRE.spacing);
  for (const c of r.cues) {
    if (c.do === 'sign') sign(ctx, rt, c);
    else if (c.do === 'light') startLight(ctx, c.kind, c.seconds);
    else if (ctx.beginEntrance(c.gi, c.species)) {
      const { b } = ctx.entrances[ctx.entrances.length - 1];
      rt.coming.push(b);
      if (!c.gap) rt.ahead.set(b, { p: c.p, waited: 0 });
    }
  }
  
  rt.coming = rt.coming.filter((b) => {
    if (!b.alive) return false;
    if (b.entering) return true;
    rt.ahead.delete(b);
    b.anim = { ...b.anim, state: 'alert', t: 0 };
    b.lastSeen = { x: p.x, z: p.z };
    return false;
  });
  rt.tremble = rt.tremble.filter((q) => {
    q.left -= dt;
    if (q.gm.opened) return false;
    q.gm.grille.position.x = q.left > 0 ? Math.sin(q.left * 70) * q.amp : 0;
    return q.left > 0;
  });
}


export function encountersDebug(ctx) {
  const rt = rtOf(ctx);
  if (!rt) return null;
  const s = rt.stage;
  return {
    scenes: s.scenes.map((q) => ({ id: q.id, at: +q.at.toFixed(1), holes: q.enter.map((e) => e.gi) })),
    next: s.next, t: +s.t.toFixed(2), rest: +s.rest.toFixed(1), played: s.played.slice(), missed: s.missed.slice(),
    coming: rt.coming.length,
  };
}


export function encountersJump(ctx, i) {
  const rt = rtOf(ctx);
  if (!rt || !rt.stage.scenes[i]) return null;
  rt.stage = { ...rt.stage, next: i, t: -1, done: [], rest: 0 };
  return rt.stage.scenes[i].at;
}
