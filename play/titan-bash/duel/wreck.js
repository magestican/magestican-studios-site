

import * as THREE from 'three';
import { V, rgb, material, facadeTex, plateAtlas, LOOK } from './look.js';
import { Builder } from './machine.js';

const SLABS = 90, SHARDS = 170, r = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

function slabGeometry() { 
  const b = new Builder(false), w = 2.6, h = 3.5, d = .55, c = [1, 1, 1], u = [[.5, .5], [.6857, .5], [.6857, .75], [.5, .75]], plain = [[.01, .01], [.02, .01], [.02, .02], [.01, .02]]; b.at({});
  const f = (z, s) => [V(-w * s, -h, z), V(w * s, -h, z), V(w * s, h * .8, z), V(-w * s, h, z)];
  b.quad(...f(d, 1), 0, c, 0, null, u); b.quad(...f(-d, -1), 0, c, 0, null, u);
  const F = f(d, 1), B = [F[0], F[1], F[2], F[3]].map(p => V(p.x, p.y, -d)), dark = [.55, .55, .6];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(F[j], F[i], B[i], B[j], 0, dark, 0, null, plain); }
  return b.geometry();
}

export function makeWreck(scene, fx) {
  const shard = new Builder(true); shard.box({ p: [0, 0, 0], s: [1.5, .7, 2.1], t: [.6, .8], c: 0xffffff, cell: 0, ch: .1 });
  const pool = (geo, map, own, n, flat) => {
    const mesh = new THREE.InstancedMesh(geo, material(map, null, own), n), sh = new THREE.InstancedMesh(geo, material(map, 'shadow'), n), col = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    mesh.instanceColor = col; sh.instanceMatrix = mesh.instanceMatrix; sh.renderOrder = 1; for (const m of [mesh, sh]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
    return { mesh, sh, flat, at: 0, all: Array.from({ length: n }, () => ({ on: false, p: V(0, -99, 0), v: V(0, 0, 0), q: new THREE.Quaternion(), ax: V(1, 0, 0), spin: 0, s: 1, wait: 0, hot: 0, k: 1, hit: false })) };
  };
  const P = { slab: pool(slabGeometry(), facadeTex(), { uWin: { value: 1 }, uGloss: { value: .5 } }, SLABS, .7), shard: pool(shard.geometry(), plateAtlas(''), { uGloss: { value: .6 } }, SHARDS, .4) };
  const m4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), sc = V(1, 1, 1), up = V(0, 1, 0), n = V(0, 0, 0);
  const put = (k, i) => { const o = P[k].all[i]; P[k].mesh.setMatrixAt(i, m4.compose(o.p, o.q, sc.setScalar(o.on ? o.s * o.k : 0))); P[k].dirty = true; };
  const wreck = {
    
    toss(k, p, v, { s = 1, col = [1, 1, 1], wait = 0, hot = 0, turn } = {}) {
      const B = P[k], i = B.at; B.at = (i + 1) % B.all.length; const o = B.all[i];
      Object.assign(o, { on: true, rest: 0, s, wait, hot, k: 1, hit: false, spin: r(1.5, 5) }); o.p.copy(p); o.v.copy(v); o.ax.set(r(-1, 1), r(-.4, .4), r(-1, 1)).normalize(); o.q.setFromEuler(turn || new THREE.Euler(r(6.28), r(6.28), r(6.28)));
      B.mesh.instanceColor.setXYZ(i, ...col); B.mesh.instanceColor.needsUpdate = true; B.mesh.visible = B.sh.visible = true; put(k, i);
    },
    
    tower(t, w, low, high, tint) {
      const col = rgb(LOOK.walls[t.id % 4]).map(c => c * 1.05), rows = Math.max(1, Math.round((high - low) / 7));
      for (let j = 0; j < rows; j++) for (let f = 0; f < 4; f++) for (const e of [-.5, .5]) {
        if (Math.random() < .2) continue;
        const a = f * Math.PI / 2, x = Math.sin(a) * w + Math.cos(a) * e * w, z = Math.cos(a) * w - Math.sin(a) * e * w, y = low + (j + .5) * (high - low) / rows, out = r(5, 15);
        wreck.toss('slab', V(t.x + x, y, t.z + z), V(Math.sin(a) * out + r(-4, 4), r(1, 9), Math.cos(a) * out + r(-4, 4)), { s: r(.55, 1.15), col, wait: r(.3) + (1 - j / rows) * .22, turn: new THREE.Euler(0, a, 0) });
      }
      for (let i = 0; i < 26; i++) wreck.toss('shard', V(t.x + r(-w, w), r(low, high), t.z + r(-w, w)), V(r(-20, 20), r(4, 20), r(-20, 20)), { s: r(.5, 2.2), col: tint, wait: r(.35) });
    },
    
    plates(p, cols, count, fast = 26, hot = .6) { for (let i = 0; i < count; i++) { const a = r(6.28), v = r(.35, 1) * fast; wreck.toss('shard', p.clone().add(V(r(-1.5, 1.5), r(-2, 2), r(-1.5, 1.5))), V(Math.cos(a) * v, r(.3, 1.2) * fast, Math.sin(a) * v), { s: r(.35, 1.25), col: cols[i % cols.length], hot: Math.random() < .4 ? hot * r(.6, 1.6) : 0 }); } },
    
    
    step(dt, eye, foe, units) {
      const S = foe.clone().sub(eye), LL = S.lengthSq() || 1;
      for (const k of ['slab', 'shard']) {
        const B = P[k];
        for (let i = 0; i < B.all.length; i++) {
          const o = B.all[i]; if (!o.on) continue;
          if (o.p.y < 3) for (const u of units) { if (u.y > 3) continue; const dx = o.p.x - u.x, dz = o.p.z - u.z, d = Math.hypot(dx, dz) || 1, far = 4.2 + (k === 'slab' ? 3.4 : 1.2) * o.s; if (d < far) { const f = Math.min(1, dt * 14) * (far - d) / d; o.p.x += dx * f; o.p.z += dz * f; put(k, i); } }
          if (o.rest && o.k > .99) continue;
          const t = n.copy(o.p).sub(eye).dot(S) / LL, inWay = !o.rest && t > 0 && t < .98 && n.addScaledVector(S, -t).length() < 8 * t + (k === 'slab' ? 3.6 : 1) * o.s;
          o.k += ((inWay ? 0 : 1) - o.k) * (1 - Math.exp(-(inWay ? 16 : 5) * dt));
          if (o.rest) { put(k, i); continue; }
          if (o.wait > 0) { o.wait -= dt; if (inWay) put(k, i); continue; }
          o.v.y -= 38 * dt; o.p.addScaledVector(o.v, dt); o.q.premultiply(dq.setFromAxisAngle(o.ax, o.spin * dt));
          if (o.hot > 0) { o.hot -= dt; if (Math.random() < dt * 34) fx.fire(o.p, .8 * o.s, .5); }
          const low = B.flat * o.s;
          if (o.p.y < low && o.v.y < 0) {
            o.p.y = low; if (!o.hit) { o.hit = true; if (k === 'slab' || Math.random() < .3) fx.dust(o.p, k === 'slab' ? 2 : 1, 1.4 * o.s); }
            o.v.y *= -.28; o.v.x *= .55; o.v.z *= .55; o.spin *= .45;
            if (Math.abs(o.v.y) < 2.2) { 
              n.set(0, k === 'slab' ? 0 : 1, k === 'slab' ? 1 : 0).applyQuaternion(o.q); const s = n.y < 0 ? -1 : 1; o.q.premultiply(dq.setFromUnitVectors(n.multiplyScalar(s), up)); o.rest = 1;
            }
          }
          put(k, i);
        }
        if (B.dirty) { B.mesh.instanceMatrix.needsUpdate = true; B.dirty = false; }
      }
    },
    clear() { for (const k in P) { P[k].all.forEach((o, i) => { o.on = false; o.rest = 0; o.p.set(0, -99, 0); put(k, i); }); P[k].mesh.instanceMatrix.needsUpdate = true; P[k].mesh.visible = P[k].sh.visible = false; } },
  };
  return wreck;
}
