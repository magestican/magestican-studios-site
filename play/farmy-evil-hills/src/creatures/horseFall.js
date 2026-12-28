


import * as THREE from 'three';
import { CREATURE_FACE } from './rigs.js';
import { ARENA, HORSE } from '../../../../web-engine/horror/boss.js';
import { LIMP, collapseAt, crushPoint, fallSide, limp, restOn, rockOn } from '../../../../web-engine/horror/horseCollapse.js';


export function rigPoints(rig) {
  rig.root.updateMatrixWorld(true);
  const toRoot = rig.root.matrixWorld.clone().invert();
  const out = []; const v = new THREE.Vector3(); const m = new THREE.Matrix4();
  rig.root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    m.multiplyMatrices(toRoot, o.matrixWorld);
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(m); out.push(v.x, v.y, v.z); }
  });
  return out;
}


function hanging(rig, side) {
  const N = rig.named;
  const v = new THREE.Vector3();
  
  const ptsOf = (top) => {
    const out = [];
    top.updateMatrixWorld(true);
    const home = top.matrixWorld.clone().invert(); const to = new THREE.Matrix4();
    top.traverse((m) => {
      const p = m.geometry.attributes.position; to.multiplyMatrices(home, m.matrixWorld);
      for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(to).applyEuler(top.rotation); out.push(v.x, v.y, v.z); }
    });
    return out;
  };
  
  let deck = Infinity;
  for (const m of [N.barrel, ...LIMP.legs.flat().map((k) => N[k])]) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 1) deck = Math.min(deck, side * (p.getY(i) + m.position.y));
  }
  const from = (list) => (side > 0 ? list : [...list].reverse());   
  const out = [];
  from(LIMP.necks).forEach((k, i) => {
    const neck = N[`neck${k}`];
    const by = limp(ptsOf(neck), neck.position.y, side, deck + LIMP.neckUp[i], 'z');
    for (const m of [neck, N[`mane${k}`], N[`eye${k}a`], N[`eye${k}b`]]) {
      if (m) { m.rotation.reorder('ZYX'); out.push({ m, axis: 'z', by }); }
    }
  });
  for (const pair of LIMP.legs) {
    from(pair).forEach((k, i) => out.push({ m: N[k], axis: 'x', by: limp(ptsOf(N[k]), N[k].position.y, side, deck + LIMP.legUp[i], 'x') }));
  }
  return out;
}


export function startFall(b) {
  const side = fallSide(b);
  b.rig.body.scale.y = 1;   
  b.down = { side, hang: hanging(b.rig, side), middle: b.rig.body.position.z, back: restOn(rigPoints(b.rig), 0).back, over: 0 };
}


export function layHorse(b, t) {
  const d = b.down;
  if (d.over >= 1) return;
  d.over = collapseAt(t);
  const roll = d.side * d.over * (Math.PI / 2);
  for (const h of d.hang) h.m.rotation[h.axis] = h.by * d.over;
  const { lift, back } = restOn(rigPoints(b.rig), roll);
  d.back = back;
  const out = Math.sin(roll) * d.middle;
  b.mesh.rotation.set(-Math.PI / 2 + roll, b.yaw + Math.PI + CREATURE_FACE, 0, 'YXZ');
  b.mesh.position.set(b.x + Math.cos(b.yaw) * out, lift, b.z - Math.sin(b.yaw) * out);
  if (b.shade) b.shade.material.opacity = 0.44 + 0.2 * d.over;
}





export function rockOnHorse(fight, b, rock) {
  if (!b) return null;
  const falling = fight.boulder === 'falling' && fight.fatigue.gaveUp
    && Math.hypot(b.x - rock.x, b.z - rock.z) <= ARENA.crushRadius;
  if (!falling && !fight.dead) return null;
  const on = crushPoint(b, rock);
  if (b.down) return { ...on, y: rockOn(b.down.back, ARENA.boulderR, b.down.over) };
  b.standing = b.standing ?? restOn(rigPoints(b.rig), 0).back;
  const u = Math.min(1, fight.boulderT / HORSE.rockFall);
  const y = rockOn(b.standing, ARENA.boulderR, 0);
  return { x: rock.x + (on.x - rock.x) * u, y: rock.y + (y - rock.y) * u * u, z: rock.z + (on.z - rock.z) * u };
}
