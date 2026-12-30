





import * as THREE from 'three';
import { bindSkeleton, jointsOf, anklesOf, solveBody, drawBody, gripBody, layPalm, palmOf, carriedBy, turnBody, unturn, BONE } from '../../../../web-engine/horror/xanderSkeleton.js';
import { emptyPose, layLeftArm, layUpper, mirrorPose, mixPose, openClip, sampleShot, sampleClip } from '../../../../web-engine/horror/xanderPose.js';
import { createMover } from '../../../../web-engine/horror/xanderMover.js';
import { MOVES, HELD, STRUCK, REST } from '../../../../web-engine/horror/anim/xanderMoves.js';
import { FILM_CLIPS } from '../../../../web-engine/horror/anim/xanderFilm.js';
import { humanise, XANDER_SPANS } from '../../../../web-engine/horror/xanderRig.js';
import { solve } from '../../../../web-engine/ps1/animeRig.mjs';
import { createClimb } from '../../../../web-engine/horror/ladderClimb.js';
import { createHatchOut } from '../../../../web-engine/horror/hatchOut.js';
import { standPose } from '../../../../web-engine/horror/gait.js';


export const LIVE_CLIPS = Object.freeze(new Set(['idle', 'walk', 'walkaim', 'sprint', 'shuffle', 'stepoff', 'aim', 'fire', 'hurtidle']));

export const BRACES_FROM = Object.freeze(new Set(['idle', 'hurtidle']));
export const FADE = 0.14;

export const FILM_FADE = 0.34;

export const RISE_FADE = 0.3;

export const bindPose = () => ({ ...standPose(0), twist: 0 });


export const GRIP = Object.freeze({ open: 0.25, slack: 0.55, held: 1 });


const TOOL_HAND = 1;








export const BOTTLE = Object.freeze({ up: 0.052, from: 0.27, to: 0.46 });


export function createLiveBody(bake, headMid) {
  const bind = bake(bindPose());
  const J = jointsOf(humanise(solve(bindPose(), { flip: false }), {}), XANDER_SPANS, bind.userData.unit);
  const shut = bake({ ...bindPose(), grip: 'fist' });
  const half = bake({ ...bindPose(), grip: 'half' });
  const S = bindSkeleton({
    half: { positions: half.attributes.position.array, normals: half.attributes.normal.array },
    fist: { positions: shut.attributes.position.array, normals: shut.attributes.normal.array },
    positions: bind.attributes.position.array, normals: bind.attributes.normal.array, parts: bind.userData.parts,
  }, J, REST);
  shut.dispose(); half.dispose();
  const clips = Object.fromEntries(Object.entries(MOVES).map(([k, v]) => [k, openClip(v)]));
  



  const FAR = 1.64;
  const outAt = Array.from({ length: 15 }, (_, k) => {
    solveBody(S, layLeftArm(sampleClip(clips.hurt_idle, 0, emptyPose()), sampleClip(clips.wall, 0, emptyPose()), (k / 14) * FAR));
    return palmOf(S, 0)[1];
  });
  
  const PALM_ON = 0.03;
  
  const toWall = (d, more = 0) => {
    if (d === null || d === undefined || d + PALM_ON > outAt[14]) return 0;
    const at = Math.min(outAt[14], d + PALM_ON + more); const k = outAt.findIndex((v) => v >= at);
    if (k <= 0) return 0;
    return ((k - 1 + (at - outAt[k - 1]) / (outAt[k] - outAt[k - 1])) / 14) * FAR;
  };
  
  
  const PRESS = { after: 0.35, most: 0.06, rate: 12 }; let onWall = 0; let more = 0;
  const press = (dt, d, out) => {
    onWall = out > 0 ? onWall + dt : 0;
    if (onWall < PRESS.after) { more *= Math.exp(-PRESS.rate * dt); return; }
    const miss = d + PALM_ON - palmOf(S, 0)[1];
    more = Math.max(-PRESS.most, Math.min(PRESS.most, more + miss * (1 - Math.exp(-PRESS.rate * dt))));
  };
  const mover = createMover({ clips, scale: S.scale, anklesOf: (P) => anklesOf(S, P) });
  const geo = bind;
  const posA = geo.attributes.position; const norA = geo.attributes.normal;
  posA.setUsage(THREE.DynamicDrawUsage); norA.setUsage(THREE.DynamicDrawUsage);
  geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.6;   
  const from = { pos: posA.array.slice(), nor: norA.array.slice(), at: new THREE.Vector3().copy(headMid), turn: new THREE.Quaternion() };
  const head = { at: new THREE.Vector3().copy(headMid), turn: new THREE.Quaternion() };
  const mid = [headMid.x, headMid.y, headMid.z];
  let source = null; let shown = null; let span = FADE; let fade = FADE; let share = 1; let fought = false;
  const film = Object.fromEntries(Object.entries(FILM_CLIPS).map(([k, v]) => [k, openClip(v)])); const acted = emptyPose(); const onHisLegs = emptyPose(); let left = null;

  const opened = (set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k, openClip(v)]));
  const held = opened(HELD); const struck = opened(STRUCK); const climb = createClimb(S, held.ladder); const climbOut = createHatchOut(S, struck.hatch);
  


  const fight = (phase, name = 'off', turn = 0, lean = 1) => {
    
    
    if (name === 'braceL' || name === 'braceR') {
      let P = sampleClip(held.brace, phase, acted);
      if (lean < 1) P = mixPose(P, layUpper(sampleClip(clips.idle, 0, onHisLegs), P, 1), P, lean);
      solveBody(S, name === 'braceL' ? P : mirrorPose(P)); gripBody(S, GRIP.open); turnBody(S, turn); return;
    }
    
    if (name === 'fall' || name === 'land') { solveBody(S, sampleShot(struck[name], phase, acted)); gripBody(S, GRIP.open); return; }
    if (name === 'ladder') { gripBody(S, climb(phase)); return; }
    if (name === 'hatchL' || name === 'hatchR') { gripBody(S, climbOut(phase, name === 'hatchL' ? 1 : -1)); return; }
    solveBody(S, sampleClip(held[name], phase, acted)); gripBody(S, GRIP.held);
  };
  
  const hit = (seconds, name) => { solveBody(S, sampleShot(struck[name], seconds, acted)); gripBody(S, GRIP.held); };
  
  const holdGun = (k, pitch, waist) => {
    const c = Math.cos(pitch); const s = Math.sin(pitch); const right = unturn(S, palmOf(S, 1)); const left = unturn(S, palmOf(S, 0));
    const along = Math.max(BOTTLE.from, Math.min(BOTTLE.to, (left[0] - right[0]) * c - (left[2] - right[2]) * s));
    const on = [right[0] + along * c + BOTTLE.up * s, right[1], right[2] - along * s + BOTTLE.up * c];
    const to = unturn(S, left.map((v, i) => v + (on[i] - v) * k), true);
    const cw = Math.cos(waist); const sw = Math.sin(waist); const round = ([x, y, z]) => [x * cw - y * sw, x * sw + y * cw, z];
    layPalm(S, 0, to, null, { down: round([s, -0.6, c]), fingers: round([0.4 * c, -0.8, -0.4 * s]), k });
  };
  
  const swing = (P, o) => { if (o && o.share > 0) layUpper(P, sampleShot(struck.blow, o.t, acted), o.share); };
  
  const owned = (dt) => {
    shown = null; left = null;
    drawBody(S, posA.array, norA.array); headOf(head.at, head.turn);
    blend(dt); upload();
    const palms = [palmOf(S, 0), palmOf(S, 1)];
    return {
      hand: palms[TOOL_HAND], palms, aim: 0, events: [], down: [true, true],
      
      feet: [0, 1].map((i) => { const a = S.place[BONE.foot0 + i]; const h = a[2] - J.ankle[i][2]; return [a[0], a[1], h < -0.03 ? -h : Math.max(0, h)]; }),
    };
  };
  
  const frameNow = () => {
    const g = geo.clone();
    drawBody(S, g.attributes.position.array, g.attributes.normal.array);
    const at = new THREE.Vector3(); const turn = new THREE.Quaternion(); headOf(at, turn);
    g.userData = { ...geo.userData, hold: { head: { at, turn }, palms: [palmOf(S, 0), palmOf(S, 1)] } };
    return g;
  };
  
  let away = null; const AWAY = new THREE.Quaternion(); const AXIS = new THREE.Vector3();
  const headOf = (at, turn) => {
    at.fromArray(carriedBy(S, BONE.head, mid)); turn.fromArray(S.turn[BONE.head]);
    if (!away) return;
    turn.premultiply(AWAY.setFromAxisAngle(AXIS.set(0, 1, 0), -away.back)).premultiply(AWAY.setFromAxisAngle(AXIS.set(0, 0, 1), away.yaw));
    at.x -= 0.1 * away.back;
  };
  const change = (to, over = FADE) => {
    if (source === to) return;
    span = over; fade = span; fought = /^(hold|strike) /.test(source || '');
    if (source !== null) {
      from.pos.set(posA.array); from.nor.set(norA.array); from.at.copy(head.at); from.turn.copy(head.turn); fade = 0;
    }
    source = to;
  };
  const blend = (dt) => {
    share = 1;
    if (fade >= span) return;
    fade += dt; const u = Math.min(1, fade / span); const k = u * u * (3 - 2 * u); share = k;
    const p = posA.array; const n = norA.array;
    for (let i = 0; i < p.length; i += 1) { p[i] = from.pos[i] + (p[i] - from.pos[i]) * k; n[i] = from.nor[i] + (n[i] - from.nor[i]) * k; }
  };
  const upload = () => { posA.needsUpdate = true; norA.needsUpdate = true; };

  return {
    geo, head, mover, S, toWall,
    
    unturn(at, back = false) { return at.fromArray(unturn(S, at.toArray(), back)); },
    
    get share() { return share; },
    
    get letting() { return fought && share < 1; },
    get live() { return source === 'live'; },
    
    move(dt, o) {
      if (source !== 'live') mover.reset();
      change('live', left ? FILM_FADE : source === 'hold boot' ? RISE_FADE : FADE); shown = null;
      const out = toWall(o.wallLeft, more);
      const m = mover.update(dt, { ...o, wall: out, from: left || undefined }); left = null;
      const waist = (o.waist || 0) * m.aim;   
      swing(m.pose, o.blow);
      solveBody(S, m.pose, { ankles: m.ankles, footTurn: m.footTurn, look: o.look || 0, waist, blade: (o.blade || 0) * m.aim, kick: o.kick || 0, raise: o.raise || 0 });
      
      const onGun = m.aim * m.aim * (3 - 2 * m.aim) * (1 - ((o.blow && o.blow.share) || 0));
      if (onGun > 0.001) holdGun(onGun, 0.02 + 0.76 * (1 - m.aim) - (o.raise || 0), waist);
      press(dt, o.wallLeft, m.aim > 0 || o.running ? 0 : out);
      const grip = GRIP.slack + (GRIP.held - GRIP.slack) * m.aim;
      gripBody(S, [grip + (GRIP.open - grip) * m.saying * (1 - m.aim), grip]);   
      drawBody(S, posA.array, norA.array);
      head.at.fromArray(carriedBy(S, BONE.head, mid)); head.turn.fromArray(S.turn[BONE.head]);
      blend(dt); upload();
      return {
        hand: palmOf(S, TOOL_HAND), palms: [palmOf(S, 0), palmOf(S, 1)], aim: m.aim, waist, events: m.events, down: m.down,
        feet: m.ankles.map((a, i) => [a[0], a[1], Math.max(0, a[2] - J.ankle[i][2])]),
      };
    },
    



    play(dt, name, seconds, grip) {
      change(`film ${name}`, FILM_FADE); shown = null;
      const P = sampleShot(film[name], seconds, acted);
      left = anklesOf(S, P);
      solveBody(S, P); gripBody(S, grip); drawBody(S, posA.array, norA.array);
      head.at.fromArray(carriedBy(S, BONE.head, mid)); head.turn.fromArray(S.turn[BONE.head]);
      blend(dt); upload();
      return [palmOf(S, 0), palmOf(S, 1)];
    },
    




    
    hold(dt, phase, name = 'off', turn = 0, lean = 1, from = null) {
      change(`hold ${name}`, name.startsWith('hatch') || name === 'land' ? 0 : FADE); fight(phase, name, turn, lean);
      away = from; const o = owned(dt); away = null; return o;
    },
    
    strike(dt, seconds, name = 'kick') { change(`strike ${name}`); hit(seconds, name); return owned(dt); },
    



    rise(dt, seconds, name = 'rise') {
      change(`film ${name}`, FILM_FADE);
      const P = sampleShot(film[name], seconds, acted); const boots = anklesOf(S, P);
      solveBody(S, P); gripBody(S, GRIP.slack);
      const o = owned(dt); left = boots; return o;
    },
    




    carry(c, moved = 0) {
      const s = Math.sin(c.pitch); const k = Math.cos(c.pitch);
      const p = posA.array; const n = norA.array;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i]; const z = p[i + 2]; const a = n[i]; const b = n[i + 2];
        p[i] = x * k + z * s + c.ahead - moved; p[i + 2] = z * k - x * s + c.lift;
        n[i] = a * k + b * s; n[i + 2] = b * k - a * s;
      }
      const { x, z } = head.at;
      head.at.x = x * k + z * s + c.ahead - moved; head.at.z = z * k - x * s + c.lift;
      head.turn.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.pitch));
      source = 'lies'; shown = null; fade = span; upload();
    },
    
    holdSeconds: (name) => held[name].seconds,
    strikeSeconds: (name) => struck[name].seconds,
    
    holdFrame(phase, name) { fight(phase, name); return frameNow(); },
    strikeFrame(seconds, name = 'kick') { hit(seconds, name); return frameNow(); },
    riseFrame(seconds, name = 'rise') { solveBody(S, sampleShot(film[name], seconds, acted)); gripBody(S, GRIP.slack); return frameNow(); },
    
    cut() { source = null; left = null; fade = span; mover.reset(); },
    
    show(dt, baked, cut) {
      left = null;
      if (cut) { source = 'baked'; fade = span; } else change('baked');
      if (shown !== baked || fade < span) {
        posA.array.set(baked.attributes.position.array); norA.array.set(baked.attributes.normal.array); shown = baked;
        blend(dt); upload();
      } else share = 1;
    },
    
    headAfter(neck) {
      if (share < 1) { neck.position.lerpVectors(from.at, neck.position, share); neck.quaternion.slerp(from.turn, 1 - share); }
      head.at.copy(neck.position); head.turn.copy(neck.quaternion);
    },
  };
}
