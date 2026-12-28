

import * as THREE from 'three';
import { buildMech, LANCER, BULWARK, WISP, LEG } from './machine.js';
import { V, plateAtlas, material, lights, rgb } from './look.js';
import { makeBand, rv } from './fx.js';
import { ATTACK, T } from 'duel/data.js';
import { bearing, wrap } from 'duel/rules.js';

export const KITS = { lancer: LANCER, bulwark: BULWARK, wisp: WISP };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);

const POSE = {
  stand: { torso: [.05, 0, 0], shR: [-.62, 0, -.1], elR: [-.95, 0, 0], shL: [-.2, 0, .16], elL: [-.55, 0, 0], hipL: [-.3, .12, .13], kneeL: [.42, 0, 0], ankL: [-.12, 0, -.13], hipR: [-.02, -.16, -.15], kneeR: [.26, 0, 0], ankR: [-.24, 0, .15] },
  boost: { torso: [.26, 0, 0], shR: [-.62, 0, -.1], elR: [-.95, 0, 0], shL: [.1, 0, .3], elL: [-.7, 0, 0], hipL: [-.72, .1, .14], kneeL: [1.05, 0, 0], ankL: [-.1, 0, -.12], hipR: [.12, -.1, -.2], kneeR: [.62, 0, 0], ankR: [.3, 0, .16] },
  wind: { torso: [.1, .85, 0], shR: [.55, 0, -.95], elR: [-.35, 0, 0], shL: [-1.35, .9, .5], elL: [-.35, 0, 0], hipL: [.1, .1, .2], kneeL: [.5, 0, 0], ankL: [-.2, 0, -.2], hipR: [-.8, -.1, -.14], kneeR: [1, 0, 0], ankR: [-.2, 0, .14] },
  slash: { torso: [.32, -.75, 0], shR: [.45, 0, -.95], elR: [-.6, 0, 0], shL: [-1.4, -.55, 0], elL: [-.05, 0, 0], hipL: [-.95, .1, .14], kneeL: [.95, 0, 0], ankL: [0, 0, -.14], hipR: [.5, -.1, -.2], kneeR: [.35, 0, 0], ankR: [-.4, 0, .2] },
  ram: { torso: [.5, -.7, 0], shR: [.35, 0, -.5], elR: [-1.1, 0, 0], shL: [-.5, 0, .2], elL: [-1.2, 0, 0], hipL: [-.95, .1, .14], kneeL: [.95, 0, 0], ankL: [0, 0, -.14], hipR: [.5, -.1, -.2], kneeR: [.35, 0, 0], ankR: [-.4, 0, .2] },
  hit: { torso: [-.3, .25, .06], shR: [.1, 0, -.6], elR: [-.5, 0, 0], shL: [-.1, 0, .7], elL: [-.6, 0, 0], hipL: [-.45, .1, .16], kneeL: [.6, 0, 0], ankL: [-.15, 0, -.16], hipR: [.15, -.1, -.2], kneeR: [.5, 0, 0], ankR: [-.65, 0, .2] },
  vent: { torso: [.42, 0, 0], shR: [-.25, 0, -.2], elR: [-.3, 0, 0], shL: [-.25, 0, .2], elL: [-.3, 0, 0], hipL: [-.5, .12, .13], kneeL: [.8, 0, 0], ankL: [-.12, 0, -.13], hipR: [-.3, -.16, -.15], kneeR: [.7, 0, 0], ankR: [-.24, 0, .15] },
};

export const KNEEL = { hips: 1.1 + LEG.drop + LEG.thigh * Math.cos(.1), x: { hipL: -1.64, kneeL: 1.64, ankL: 0, hipR: .1, kneeR: 1.47, ankR: 1.35, torso: .5 } };
const JOINTS = Object.keys(POSE.stand), geoCache = {}, down = V(0, -1, 0);


export function makeBody(scene, fx, kitName, rival, twin = false) {
  const base = KITS[kitName], kit = twin ? { ...base, ...base.alt } : base, col = rgb(kit.glow), tex = plateAtlas(kit.no), own = { uGloss: { value: 1 }, uPow: { value: 1.7 } }, m = material(tex, null, own), sh = material(tex, 'shadow'), wet = material(tex, 'mirror', own), key = kitName + twin, cache = geoCache[key] || (geoCache[key] = []); let gi = 0;
  m.uniforms.uRim.value.set(...col).multiplyScalar(rival ? .4 : .3); 
  const J = buildMech(kit, true, (grp, geo) => { const k = cache[gi] || (cache[gi] = geo); gi++; grp.add(new THREE.Mesh(k, m)); const s = new THREE.Mesh(k, sh); s.renderOrder = 1; s.frustumCulled = false; grp.add(s); const w = new THREE.Mesh(k, wet); w.renderOrder = 2; w.frustumCulled = false; grp.add(w); });
  scene.add(J.root);
  const arc = makeBand(scene, col, 16, 1.3).arc(), ribbons = J.jets.map(() => makeBand(scene, col, 26, .85));

  const loose = { gun: J.shR, blade: J.shL, back: J.pack }, home = {};
  for (const [k, o] of Object.entries(loose)) home[k] = { parent: o.parent, pos: o.position.clone() };
  let off = [], cur, f;
  const wp = o => o.getWorldPosition(V(0, 0, 0)), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();

  const body = {
    kit, J,
    leave() { scene.remove(J.root, arc.mesh, ...ribbons.map(r => r.mesh), ...off.map(p => p.o)); }, 
    reset() {
      for (const [k, o] of Object.entries(loose)) { home[k].parent.add(o); o.position.copy(home[k].pos); o.quaternion.identity(); }
      off = []; cur = {}; JOINTS.forEach(n => cur[n] = [...POSE.stand[n]]); f = { fly: 0, phase: 0, lean: [0, 0], aim: 0, recoil: 0, hist: [], foot: 0, gone: 0, y: 0, jet: false, sword: 0, open: .55, paths: [[], []], ring: 0 }; m.uniforms.uHit.value = 0; arc.set([]); ribbons.forEach(r => r.set([]));
    },
    chest: () => V(J.root.position.x, J.root.position.y + 13.2, J.root.position.z),
    muzzle(k, gunGone) { return k === 'racks' ? wp(J.rack) : gunGone || k === 'chest' ? wp(J.torso).add(V(Math.sin(J.root.rotation.y) * 2.4, 2.4, Math.cos(J.root.rotation.y) * 2.4)) : wp(J.muzzle); },
    kick() { f.recoil = 1; },
    
    dent(from, part) { const c = body.chest(), d = V(from.x - c.x, 0, from.z - c.z).normalize(); m.uniforms.uHitP.value.copy(part === 'gun' && !off.gun ? wp(J.elR).add(V(0, 1.5, 0)) : part === 'blade' && !off.blade ? wp(J.elL).add(V(0, 1.5, 0)) : c).addScaledVector(d, 1.6); m.uniforms.uHit.value = 1; return m.uniforms.uHitP.value.clone(); },
    
    breakOff(part, from) {
      const o = loose[part]; if (o.parent === scene) return wp(o); J.root.updateMatrixWorld(true); scene.attach(o);
      const away = V(o.position.x - from.x, 0, o.position.z - from.z).normalize(), side = part === 'back' ? 0 : part === 'gun' ? -1 : 1, yaw = J.root.rotation.y;
      off[part] = true; off.push({ o, v: V(away.x * 7 + Math.cos(yaw) * side * 9, 11, away.z * 7 - Math.sin(yaw) * side * 9), spin: V(rv(3).x, 1.5 * side, 2.4), rest: 0, flat: part === 'back' ? 1.2 : 1.1, part });
      return o.position.clone();
    },
    glow: col,
    pose(u, foe, dt, reduced, eye, title) {
      const face = bearing(u, foe), sp = Math.hypot(u.vx, u.vz), fw = (u.vx * Math.sin(face) + u.vz * Math.cos(face)) / 44, sd = (-u.vx * Math.cos(face) + u.vz * Math.sin(face)) / 44;
      const act = u.act, k = act && act.k, rush = k === 'rush', melee = k === 'cut' || k === 'charge', jet = u.boosting || (rush && act.t >= 0), stop = u.stagger > 0 || u.clash < T.clash.from;
      f.recoil = Math.max(0, f.recoil - dt * 9); m.uniforms.uHit.value = Math.max(0, m.uniforms.uHit.value - dt / .08);
      f.fly = mix(f.fly, u.down ? 0 : jet ? 1 : sp > 16 ? .5 : 0, ease(jet ? 9 : 5, dt));
      let pose = stop ? 'hit' : u.vent > 0 ? 'vent' : rush ? 'wind' : melee ? (act.t < ATTACK.cut.hit - .07 ? 'wind' : k === 'charge' ? 'ram' : 'slash') : f.fly > .45 ? 'boost' : 'stand';
      const P = POSE[pose], quick = melee ? 24 : stop ? 16 : 8;
      f.phase += Math.min(sp, 14) * dt * .33; const st = (1 - f.fly) * clamp(sp / 8, 0, 1) * (melee || stop || u.down ? 0 : 1), a = Math.sin(f.phase), b = Math.cos(f.phase), back = fw < -.05 ? -1 : 1;
      f.lean[0] = mix(f.lean[0], u.down ? 0 : clamp(fw, -1, 1.4) * .26, ease(6, dt)); f.lean[1] = mix(f.lean[1], u.down ? 0 : clamp(sd, -1, 1) * .24, ease(6, dt));
      for (const n of JOINTS) { const c = cur[n]; for (let i = 0; i < 3; i++) c[i] = mix(c[i], P[n][i], ease(quick, dt)); if (!(n === 'shR' && off.gun) && !(n === 'shL' && off.blade)) J[n].rotation.set(c[0], c[1], c[2]); }
      J.hipL.rotation.x += a * .42 * st; J.hipR.rotation.x -= (a * .42 + .14) * st; J.kneeL.rotation.x += Math.max(0, b * back) * .7 * st; J.kneeR.rotation.x += Math.max(0, -b * back) * .7 * st;
      
      const rest = wrap(face - u.yaw); J.torso.rotation.y += clamp(rest, -.28, .28) * (melee ? .3 : 1); J.torso.rotation.z += b * .03 * st; J.torso.rotation.x += Math.sin(f.ring * .9) * .012; J.head.rotation.set(0, clamp(rest, -.9, .9) * .7, 0);
      for (const s of ['L', 'R']) J['ank' + s].rotation.x = mix(-(J['hip' + s].rotation.x + J['knee' + s].rotation.x), J['ank' + s].rotation.x, f.fly * .8);
      const reach = s => LEG.drop + LEG.thigh * Math.cos(J['hip' + s].rotation.x) + LEG.shin * Math.cos(J['hip' + s].rotation.x + J['knee' + s].rotation.x) + LEG.foot;
      J.hips.position.y = Math.max(reach('L'), reach('R')) * .992; f.y = mix(f.y, f.fly * 1.5, ease(8, dt));
      J.root.position.set(u.x, f.y, u.z); J.root.rotation.set(0, u.yaw, 0); const cy = Math.cos(u.yaw - face), sy = Math.sin(u.yaw - face);
      J.hips.rotation.set(f.lean[0] * cy + f.lean[1] * sy, 0, f.lean[1] * cy - f.lean[0] * sy);
      if (u.down) { f.gone += dt; const e = clamp(f.gone / 1.1, 0, 1) ** 2; J.hips.position.y = mix(J.hips.position.y, KNEEL.hips, e); for (const [n, v] of Object.entries(KNEEL.x)) J[n].rotation.x = mix(J[n].rotation.x, v, e); J.head.rotation.x = .6 * e; if (Math.random() < dt * 9) fx.smoke(body.chest(), 1.8, 2); }
      
      const gunAct = act && ATTACK[k] && ATTACK[k].at && k !== 'racks'; if (gunAct) f.aim = 1.3; f.aim = Math.max(0, f.aim - dt * 1.6);
      if (!off.gun && f.aim > 0 && !stop && !u.down && !melee && !rush) {
        const w = Math.min(1, f.aim * 2), d = V(foe.x - u.x, -.6 + f.recoil * 1.6, foe.z - u.z); d.y *= 1; const l = Math.hypot(d.x, d.z); d.set(d.x / l, d.y * .06, d.z / l).normalize();
        q0.copy(J.root.quaternion).multiply(J.hips.quaternion).multiply(J.torso.quaternion).invert(); d.applyQuaternion(q0); q1.setFromUnitVectors(down, d); J.shR.quaternion.slerp(q1, w); J.elR.rotation.x = mix(J.elR.rotation.x, -.05, w);
      }
      
      const apart = Math.hypot(foe.x - u.x, foe.z - u.z), cutting = (melee || rush) && k !== 'charge', idle = title || (apart < 34 && !u.act && !foe.down); f.sword = off.blade || u.down || stop ? 0 : mix(f.sword, cutting ? 1 : idle ? .92 : 0, ease(cutting ? 30 : 12, dt));
      if (f.sword > .03 && !cutting) { J.elL.rotation.x -= .45 * f.sword; J.shL.rotation.z += .62 * f.sword; } 
      f.ring += dt; J.spin.forEach((s, i) => { s.rotation.z += dt * (u.down ? 0 : .5 + f.fly * 9) * (i % 2 ? -1 : 1); }); m.uniforms.uPow.value = u.down ? mix(m.uniforms.uPow.value, .25, ease(3, dt)) : 1.6 + f.fly * .5 + Math.sin(f.ring * 2.1) * .08;
      J.root.updateMatrixWorld(true);
      
      const burn = jet && !off.back ? 1 : jet ? .55 : f.fly * .35, B = fx.beams, dir = V(u.vx, 0, u.vz), ms = Math.hypot(u.vx, u.vz);
      if (!off.back) J.jets.forEach((j, i) => {
        const p = wp(j), t = wp(J.tails[i]); if (burn > .04) B.add(p, p.clone().addScaledVector(t.sub(p), burn * (3 + Math.random() * 1.1)), .45 + burn * .5, col, Math.min(1, burn * 1.2), .3, .25);
        
        const P = f.paths[i]; if (jet && !u.down) P.unshift(p); else if (P.length) P.length = Math.max(0, P.length - 2); P.length = Math.min(P.length, 26); 
        ribbons[i].set(P.map((q, n) => { const a = P[Math.max(0, n - 1)], c = P[Math.min(P.length - 1, n + 1)], w = a.clone().sub(c).cross(eye.clone().sub(q)).normalize().multiplyScalar(.62 * (1 - n / 28)); return [q.clone().add(w), q.clone().sub(w)]; }));
        if (jet && Math.random() < dt * (reduced ? 20 : 70)) fx.motes(p, V(-u.vx * .15, -3, -u.vz * .15), col);
        if (jet && !reduced && Math.random() < dt * 26) fx.puff(2, p, rv(12, -4).addScaledVector(dir, -.4), .14, 0, .4, col, 1, 1, -12);
      }); else { f.paths = [[], []]; ribbons.forEach(r => r.set([])); }
      if (jet && !f.jet && !off.back) { const p = wp(J.pack), v = ms > 3 ? dir : V(Math.sin(u.yaw), 0, Math.cos(u.yaw)); fx.burst(p, v, col, 11); fx.burst(V(u.x, .6, u.z), V(0, 1, 0), col, 12, .5); if (!reduced) fx.sparks(p, 26, col, 60); } 
      f.jet = jet; f.open = mix(f.open, u.down || off.back ? 0 : jet ? 1 : .55, ease(jet ? 14 : 6, dt));
      if (!off.back) for (const w of J.wings) { const p = wp(w.a), q = wp(w.b); B.add(p, p.clone().lerp(q, f.open), w.w * (.8 + .7 * f.open), col, .95, .1, .12); }
      if (!off.back) lights.add(wp(J.pack).setY(5), col, .3 + burn * .5, 10);
      if (jet && Math.random() < dt * 18) fx.dust(u, 1, 1.7); if (off.back && Math.random() < dt * (jet ? 26 : 8)) fx.smoke(wp(J.torso).add(V(-Math.sin(u.yaw) * 2, 3, -Math.cos(u.yaw) * 2)), 1.2, 1);
      if (u.vent > 0 && Math.random() < dt * 40) fx.steam(wp(J.torso).add(V(-Math.sin(u.yaw) * 3 + rv(3).x, 4, -Math.cos(u.yaw) * 3)));
      if (st > .4 && Math.sign(a) !== f.foot) { f.foot = Math.sign(a); fx.dust(u, 3, 1.3); }
      if ((act && act.t < 0) || u.charged) { const p = body.muzzle(k || (u.machine === 'bulwark' ? 'racks' : 'shot'), off.gun); const w = u.charged ? 2.1 : .8 + 2 * (1 + act.t / Math.max(.01, u.cue / 60)); B.add(p, p, w, col, 1, .34); if (Math.random() < dt * 40) { const o = rv(9); fx.puff(2, p.clone().add(o), o.multiplyScalar(-4), .12, 0, .22, col); } } 
      if (f.sword > .03 && !off.blade) {
        const a = wp(J.bladeA), tip = wp(J.bladeB), z = a.clone().lerp(tip, Math.min(1, f.sword)), w = J.blade[1] * (cutting ? 1.25 : 1) * (1 + Math.sin(f.ring * 40) * .03); B.add(a, z, w, col, 1, .19, .75); lights.add(a.clone().lerp(z, .75).setY(Math.max(1.5, mix(a.y, z.y, .75))), col, cutting ? 1.1 : .7, cutting ? 15 : 10);
        if (z.y < 1.2 && Math.random() < dt * 40) fx.puff(2, z.setY(.4), rv(22, 9), .13, 0, .35, col, 1, 1, -40);
      }
      if (k === 'cut' && act.t > .08 && act.t < .46 && !off.blade) { const a = wp(J.bladeA), z = wp(J.bladeB); f.hist.unshift([a.clone().lerp(z, .12), z]); f.hist.length = Math.min(f.hist.length, 16); if (Math.random() < dt * 60) fx.puff(2, z, rv(26, 4), .14, 0, .3, col, 1, 1, -20); } else if (f.hist.length) f.hist.length = Math.max(0, f.hist.length - 2);
      arc.set(f.hist);
      
      for (const p of off) if (p.rest < 1) {
        const o = p.o; if (o.position.y > p.flat || p.v.y > 0) { p.v.y -= 42 * dt; o.position.addScaledVector(p.v, dt); o.rotateX(p.spin.x * dt); o.rotateZ(p.spin.z * dt); }
        if (o.position.y <= p.flat && p.v.y < 0) { if (!p.lay) { fx.dust(o.position, 6, 2.2); const d = V(0, -1, 0).applyQuaternion(o.quaternion).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); p.lay = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0).applyQuaternion(o.quaternion), d.normalize()).multiply(o.quaternion); } p.rest += dt * 2.6; o.position.y = p.flat; o.quaternion.slerp(p.lay, ease(14, dt)); }
      }
    },
  };
  body.reset(); return body;
}
