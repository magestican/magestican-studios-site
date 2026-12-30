


import * as THREE from 'three';
import { buildMech, LANCER, BULWARK, WISP } from './machine.js';
import { V, plateAtlas, material, lights, rgb } from './look.js';
import { makeBand, rv } from './fx.js';
import { makeRing, makeGhosts } from './power.js';
import { AIR, mover, sweep } from './moves.js';
import { ATTACK, T } from 'duel/data.js';
import { bearing, wrap } from 'duel/rules.js';

export const KITS = { lancer: LANCER, bulwark: BULWARK, wisp: WISP };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);

const GROUP = { hips: 'hips', waist: 'torso', head: 'head', upper: 'sh', shoulder: 'pl', fore: 'el', hand: 'hd', thigh: 'hip', shin: 'knee', foot: 'ank' }; 
const geoCache = {}, down = V(0, -1, 0), upright = V(0, 1, 0), straight = new THREE.Quaternion();


export function makeBody(scene, fx, kitName, rival, twin = false) {
  const base = KITS[kitName], kit = twin ? { ...base, ...base.alt } : base, col = rgb(kit.glow), tex = plateAtlas(kit.no), own = { uGloss: { value: 1 }, uPow: { value: 1.7 } }, m = material(tex, null, own), sh = material(tex, 'shadow'), wet = material(tex, 'mirror', own), key = kitName + twin, cache = geoCache[key] || (geoCache[key] = []); let gi = 0;
  m.uniforms.uRim.value.set(...col).multiplyScalar(rival ? .4 : .3); 
  const J = buildMech(kit, (grp, geo) => { const k = cache[gi] || (cache[gi] = geo); gi++; grp.add(new THREE.Mesh(k, m)); const s = new THREE.Mesh(k, sh); s.renderOrder = 1; s.frustumCulled = false; grp.add(s); const w = new THREE.Mesh(k, wet); w.renderOrder = 2; w.frustumCulled = false; grp.add(w); });
  const move = mover(J.moves), group = n => { const [, b, s] = /^([a-z]+)(-?1)?$/.exec(n); return J[GROUP[b] + (s ? (s === '1' ? 'L' : 'R') : '')]; }, bones = move.joints.map(group), hipsAt = J.hips.position.clone();
  const ARM = move.joints.map(n => (/^(upper|shoulder|fore|hand)/.test(n) ? (n.endsWith('-1') ? 'gun' : 'blade') : null)), rests = move.joints.map(n => (n.startsWith('shoulder') ? group(n).quaternion.clone() : null)), guard = move.over.guard.joints.map(group);
  const sole = J.moves.sole, corners = [sole.heel, sole.toe].flatMap(z => [-sole.half, sole.half].map(x => V(x, -J.leg.foot, z)));
  scene.add(J.root);
  const solid = []; J.root.traverse(o => { if (o.isMesh && o.material === m) solid.push(o); });
  const ringLight = makeRing(J.pack, col, -2.3), ghosts = makeGhosts(scene, solid, col), rim = m.uniforms.uRim.value.clone();
  const arc = makeBand(scene, col, 61, 1.3).arc(), ribbons = J.jets.map(() => makeBand(scene, col, 26, .85));

  const loose = { gun: J.shR, blade: J.shL, back: J.pack }, home = {};
  for (const [k, o] of Object.entries(loose)) home[k] = { parent: o.parent, pos: o.position.clone() };
  let off = [], f;
  const wp = o => o.getWorldPosition(V(0, 0, 0)), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = V(0, 0, 0);

  const body = {
    kit, J,
    leave() { ghosts.leave(); scene.remove(J.root, arc.mesh, ...ribbons.map(r => r.mesh), ...off.map(p => p.o)); }, 
    reset() {
      for (const [k, o] of Object.entries(loose)) { home[k].parent.add(o); o.position.copy(home[k].pos); o.quaternion.identity(); }
      off = []; move.reset(); f = { fly: 0, aim: 0, recoil: 0, look: [0, 0], eyes: 0, held: 0, hist: [], foot: 0, gone: 0, y: 0, jet: false, sword: 0, paths: [[], []], ring: 0, open: 0, turn: 0, spill: 0, stamp: 0, old: [], show: 0 }; ghosts.clear(); m.uniforms.uHit.value = 0; arc.set([]); ribbons.forEach(r => r.set([]));
    },
    chest: () => V(J.root.position.x, J.root.position.y + 13.2, J.root.position.z),
    muzzle(k, gunGone) { return k === 'racks' ? wp(J.rack) : gunGone || k === 'chest' ? wp(J.torso).add(V(Math.sin(J.root.rotation.y) * 2.4, 2.4, Math.cos(J.root.rotation.y) * 2.4)) : wp(J.muzzle); },
    kick() { f.recoil = 1; move.kick(); },
    
    dent(from, part) { const c = body.chest(), d = V(from.x - c.x, 0, from.z - c.z).normalize(); m.uniforms.uHitP.value.copy(part === 'gun' && !off.gun ? wp(J.elR).add(V(0, 1.5, 0)) : part === 'blade' && !off.blade ? wp(J.elL).add(V(0, 1.5, 0)) : c).addScaledVector(d, 1.6); m.uniforms.uHit.value = 1; return m.uniforms.uHitP.value.clone(); },
    
    breakOff(part, from) {
      const o = loose[part]; if (o.parent === scene) return wp(o); J.root.updateMatrixWorld(true); scene.attach(o);
      const away = V(o.position.x - from.x, 0, o.position.z - from.z).normalize(), side = part === 'back' ? 0 : part === 'gun' ? -1 : 1, yaw = J.root.rotation.y;
      off[part] = true; off.push({ o, v: V(away.x * 7 + Math.cos(yaw) * side * 9, 11, away.z * 7 - Math.sin(yaw) * side * 9), spin: V(rv(3).x, 1.5 * side, 2.4), rest: 0, flat: part === 'back' ? 1.2 : 1.1, part });
      return o.position.clone();
    },
    glow: col, trod: 0, 
    pose(u, foe, dt, reduced, eye, title) {
      const face = bearing(u, foe), sp = Math.hypot(u.vx, u.vz);
      const act = u.act, k = act && act.k, rush = k === 'rush', melee = k === 'cut' || k === 'charge', jet = u.boosting || (rush && act.t >= 0), hot = u.burst > 0, stop = u.stagger > 0 || u.clash < T.clash.from;
      f.recoil = Math.max(0, f.recoil - dt * 9); m.uniforms.uHit.value = Math.max(0, m.uniforms.uHit.value - dt / .08);
      f.fly = mix(f.fly, u.down && !u.air ? 0 : jet || u.air ? 1 : sp > 16 ? .5 : 0, ease(jet ? 9 : 5, dt));
      move.step(u, dt); const { row, state } = move, end = bones.length * 4;
      for (let i = 0; i < bones.length; i++) { if (ARM[i] && off[ARM[i]]) continue; bones[i].quaternion.fromArray(row, i * 4); if (rests[i]) bones[i].quaternion.multiply(rests[i]); }
      
      const H = J.hips.quaternion, W = J.torso.quaternion, rest = wrap(face - u.yaw); q0.setFromAxisAngle(upright, state.hips); q1.copy(H).invert(); q2.copy(q0).invert().multiply(H); W.premultiply(q1.multiply(q2)); H.premultiply(q0);
      W.premultiply(q1.setFromAxisAngle(upright, clamp(rest, -.28, .28) * (melee ? .3 : u.down ? 0 : 1))); 
      if (!u.down) { W.multiply(q1.fromArray(move.over.kick.q, 0)); J.head.quaternion.multiply(q1.fromArray(move.over.kick.q, 4)); }
      J.hips.position.set(row[end], row[end + 1], row[end + 2]).applyQuaternion(q0).add(hipsAt);
      f.y = mix(f.y, u.down ? 0 : f.fly * (u.y > AIR ? .8 + (reduced ? 0 : Math.sin(f.ring * 1.7) * .5) : 1.3), ease(8, dt));
      J.root.position.set(u.x, u.y + f.y, u.z); J.root.rotation.set(0, u.yaw, 0);
      
      if (u.y <= AIR) { J.root.updateMatrixWorld(true); let low = 9; for (const o of [J.ankL, J.ankR]) for (const c of corners) low = Math.min(low, o.localToWorld(q3.copy(c)).y); low -= u.y; J.hips.position.y -= low < 0 ? low : u.down ? 0 : clamp(low - f.y, 0, 2) * (1 - f.fly); }
      
      { const see = u.down || stop || u.vent > 0 ? 0 : 1; f.eyes = mix(f.eyes, see, ease(8, dt)); q0.copy(J.root.quaternion).multiply(H).multiply(W).invert(); const d = V(foe.x - u.x, (foe.y - u.y) * .9, foe.z - u.z).normalize().applyQuaternion(q0);
        f.look[0] = mix(f.look[0], clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.85, .6), ease(10, dt)); f.look[1] = mix(f.look[1], clamp(Math.atan2(d.x, d.z), -1.15, 1.15), ease(10, dt)); J.head.quaternion.slerp(q1.setFromEuler(new THREE.Euler(f.look[0], f.look[1], 0, 'YXZ')), f.eyes); }
      if (u.down && u.air) { if (Math.random() < dt * 40) { fx.fire(body.chest(), 2.2, .6); fx.smoke(body.chest(), 2, 1.6); } }
      if (u.down && !u.air) { f.gone += dt; if (Math.random() < dt * 9) fx.smoke(body.chest(), 1.8, 2); }
      
      const gunAct = act && ATTACK[k] && ATTACK[k].at && k !== 'racks'; if (gunAct) f.aim = 1.3; f.aim = Math.max(0, f.aim - dt * 1.6);
      if (!off.gun && f.aim > 0 && !stop && !u.down && !melee && !rush) {
        const w = Math.min(1, f.aim * 2), d = V(foe.x - u.x, -.6 + f.recoil * 1.6, foe.z - u.z), l = Math.hypot(d.x, d.z); d.set(d.x / l, d.y * .06 + (foe.y - u.y) / l, d.z / l).normalize();
        q0.copy(J.root.quaternion).multiply(J.hips.quaternion).multiply(J.torso.quaternion).invert(); d.applyQuaternion(q0); q1.setFromUnitVectors(down, d); J.shR.quaternion.slerp(q1, w); J.elR.quaternion.slerp(straight, w); J.hdR.quaternion.slerp(straight, w);
      }
      
      const apart = Math.hypot(foe.x - u.x, foe.y - u.y, foe.z - u.z), cutting = (melee || rush) && k !== 'charge', idle = title || (apart < 34 && !u.act && !foe.down); f.sword = off.blade || u.down || stop ? 0 : mix(f.sword, cutting ? 1 : idle ? .92 : 0, ease(cutting ? 30 : 12, dt));
      f.held = mix(f.held, off.blade || cutting || stop || u.down || u.vent > 0 ? 0 : f.sword, ease(cutting || stop ? 30 : 9, dt)); 
      if (f.held > .01) guard.forEach((o, i) => { q1.fromArray(move.over.guard.q, i * 4); if (o === J.plL) q1.multiply(rests[bones.indexOf(o)]); o.quaternion.slerp(q1, f.held); });
      f.ring += dt; m.uniforms.uPow.value = u.down ? mix(m.uniforms.uPow.value, .25, ease(3, dt)) : 1.6 + f.fly * .5 + Math.sin(f.ring * 2.1) * .08 + (hot ? .15 : 0);
      f.show = mix(f.show, hot ? 1 : 0, ease(6, dt)); m.uniforms.uRim.value.copy(rim).multiplyScalar(1 + f.show * 1.3);
      J.root.updateMatrixWorld(true);
      
      const burn = jet && !off.back ? 1 : jet ? .55 : f.fly * .35, B = fx.beams, dir = V(u.vx, 0, u.vz), ms = Math.hypot(u.vx, u.vz);
      if (!off.back) J.jets.forEach((j, i) => {
        const p = wp(j), t = wp(J.tails[i]); if (burn > .04) B.add(p, p.clone().addScaledVector(t.sub(p), burn * (3 + Math.random() * 1.1)), .45 + burn * .5, col, Math.min(1, burn * 1.2), .3, .25);
        pour(p, t.normalize(), i, u, burn, dt, reduced, hot);
        
        const P = f.paths[i]; if (jet && !u.down) P.unshift(p); else if (P.length) P.length = Math.max(0, P.length - 2); P.length = Math.min(P.length, 26); 
        ribbons[i].set(P.map((q, n) => { const a = P[Math.max(0, n - 1)], c = P[Math.min(P.length - 1, n + 1)], w = a.clone().sub(c).cross(eye.clone().sub(q)).normalize().multiplyScalar(.62 * (1 - n / 28)); return [q.clone().add(w), q.clone().sub(w)]; }));
        if (jet && !reduced && Math.random() < dt * 26) fx.puff(2, p, rv(12, -4).addScaledVector(dir, -.4), .14, 0, .4, col, 1, 1, -12);
      }); else { f.paths = [[], []]; ribbons.forEach(r => r.set([])); }
      if (jet && !f.jet && !off.back) { const p = wp(J.pack), v = ms > 3 ? dir : V(Math.sin(u.yaw), 0, Math.cos(u.yaw)); fx.burst(p, v, col, 11); if (u.y < 3) { fx.burst(V(u.x, .6, u.z), V(0, 1, 0), col, 12, .5); fx.dust(u, 5, 2); } if (!reduced) fx.sparks(p, 26, col, 60); } 
      f.jet = jet;
      if (!off.back) lights.add(wp(J.pack).setY(Math.max(5, u.y + 3)), col, .3 + burn * .5 + f.show * .6, 10 + f.show * 6);
      if (jet && u.y < 4 && Math.random() < dt * 18) fx.dust(u, 1, 1.7); if (off.back && Math.random() < dt * (jet ? 26 : 8)) fx.smoke(wp(J.torso).add(V(-Math.sin(u.yaw) * 2, 3, -Math.cos(u.yaw) * 2)), 1.2, 1);
      power(u, foe, jet, hot, dt, reduced, off.back);
      if (u.vent > 0 && Math.random() < dt * 40) fx.steam(wp(J.torso).add(V(-Math.sin(u.yaw) * 3 + rv(3).x, 4, -Math.cos(u.yaw) * 3)));
      const half = Math.floor(state.steps * 2); if (half !== f.foot) { f.foot = half; if ((move.weights.legs.walk_fwd || 0) + (move.weights.legs.walk_back || 0) > .6) { fx.dust(wp(half % 2 ? J.ankR : J.ankL).setY(u.y), 3, 1.3); body.trod++; } }
      if ((act && act.t < 0) || u.charged) { const p = body.muzzle(k || (u.machine === 'bulwark' ? 'racks' : 'shot'), off.gun); const w = u.charged ? 2.1 : .8 + 2 * (1 + act.t / Math.max(.01, u.cue / 60)); B.add(p, p, w, col, 1, .34); if (Math.random() < dt * 40) { const o = rv(9); fx.puff(2, p.clone().add(o), o.multiplyScalar(-4), .12, 0, .22, col); } } 
      if (f.sword > .03 && !off.blade) {
        const a = wp(J.bladeA), tip = wp(J.bladeB), z = a.clone().lerp(tip, Math.min(1, f.sword)), w = J.blade[1] * (cutting ? 1.25 : 1) * (1 + Math.sin(f.ring * 40) * .03); B.add(a, z, w, col, 1, .19, .75); lights.add(a.clone().lerp(z, .75).setY(Math.max(1.5, mix(a.y, z.y, .75))), col, cutting ? 1.1 : .7, cutting ? 15 : 10);
        if (z.y < 1.2 && Math.random() < dt * 40) fx.puff(2, z.setY(.4), rv(22, 9), .13, 0, .35, col, 1, 1, -40);
      }
      if (k === 'cut' && act.t > .08 && act.t < .46 && !off.blade) { const a = wp(J.bladeA), z = wp(J.bladeB); f.hist.unshift([a.clone().lerp(z, .12), z]); f.hist.length = Math.min(f.hist.length, 16); if (Math.random() < dt * 60) fx.puff(2, z, rv(26, 4), .14, 0, .3, col, 1, 1, -20); } else if (f.hist.length) f.hist.length = Math.max(0, f.hist.length - 2);
      arc.set(sweep(f.hist, 4));
      
      for (const p of off) if (p.rest < 1) {
        const o = p.o; if (o.position.y > p.flat || p.v.y > 0) { p.v.y -= 42 * dt; o.position.addScaledVector(p.v, dt); o.rotateX(p.spin.x * dt); o.rotateZ(p.spin.z * dt); }
        if (o.position.y <= p.flat && p.v.y < 0) { if (!p.lay) { fx.dust(o.position, 6, 2.2); const d = V(0, -1, 0).applyQuaternion(o.quaternion).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); p.lay = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0).applyQuaternion(o.quaternion), d.normalize()).multiply(o.quaternion); } p.rest += dt * 2.6; o.position.y = p.flat; o.quaternion.slerp(p.lay, ease(14, dt)); }
      }
    },
  };
  
  function pour(p, out, i, u, burn, dt, reduced, hot) {
    const C = fx.cloud, was = f.old[i] || p.clone(); f.old[i] = p.clone(); if (!C || u.down) return;
    f.spill += dt * (reduced ? 40 : burn > .5 ? (hot ? 430 : 330) : hot ? 60 : u.air ? 120 : 0); const n = Math.floor(f.spill); f.spill -= n;
    for (let k = 0; k < n; k++) { const v = rv(hot ? 15 : 9).addScaledVector(out, 9 + Math.random() * 9); v.x -= u.vx * .12; v.z -= u.vz * .12; C.add(was.clone().lerp(p, Math.random()), v, reduced ? 1 : 1.6 + Math.random() * 2.2, .16 + Math.random() ** 3 * .75, Math.random() < .16 ? [1, 1, 1] : col); }
  }
  
  function power(u, foe, jet, hot, dt, reduced, gone) {
    const want = u.down || gone ? 0 : hot ? 1.25 : jet ? 1 : u.air ? .62 : .3; f.open = mix(f.open, want, ease(want > f.open ? 9 : 4, dt)); f.turn += dt * (reduced ? .2 : .5 + f.open * 2.4);
    ringLight.set(1.5 + f.open * 2.9, f.open < .05 ? 0 : Math.min(.72, .22 + f.open * .5), f.turn, f.show * .5);
    const wing = gone || u.down ? 0 : Math.max(f.show, jet && u.y > 3 ? .42 : 0); f.wing = mix(f.wing || 0, wing, ease(7, dt));
    if (f.wing > .04) for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      const a = .62 + i * .42 + (reduced ? 0 : Math.sin(f.ring * 1.6 + i) * .04), L = (11.5 - i * 1.9) * f.wing, p = J.pack.localToWorld(V(s * (1 + Math.sin(a) * L * .24), .9 - i * .45 + Math.cos(a) * L * .24, -1.5 - L * .12)), q = J.pack.localToWorld(V(s * (1 + Math.sin(a) * L), .9 - i * .45 + Math.cos(a) * L, -1.5 - L * .5));
      fx.beams.add(p, q, (1 - i * .1) * (.5 + f.wing * .5), col, .25 + .3 * f.wing, .08, .1);
    }
    if (!reduced) { if (hot && !u.down && (f.stamp -= dt) <= 0 && Math.hypot(u.vx, u.vy, u.vz) > 12) { f.stamp = .13; ghosts.stamp(J.root); } ghosts.step(dt, foe); }
  }
  body.reset(); return body;
}
