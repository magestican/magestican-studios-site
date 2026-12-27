











import * as THREE from 'three';
import { puffPoints, puffTint } from './drift.js';

const sin = Math.sin; const frac = (v) => v - Math.floor(v);

export const gust = (t, p) => Math.max(0, sin(t * 0.55 + p) * 0.75 + sin(t * 0.23 + p * 2.3) * 0.25) ** 2;

export const IDLE = Object.freeze({
  reach: 16,        
  windDown: 1.6,    
  fan: 2.3,         
  wisps: 28, each: 7, wispReach: 11,
});


export const KINDS = {
  
  fan: { air: true, pose(t, p, amp, o) { o.rz = -t * IDLE.fan * amp; } },
  
  hang: { air: true, pose(t, p, amp, o) { o.rz = amp * (0.45 * sin(t * 0.9 + p) + (0.2 + 0.35 * gust(t, p)) * sin(t * 2.3 + p * 1.7)); } },
  
  flap: { air: true, pose(t, p, amp, o) { o.rx = -amp * gust(t, p) * (0.8 + 0.2 * sin(t * 6.5 + p)); } },
  
  creak: { air: true, pose(t, p, amp, o) { o.rz = amp * (0.3 * sin(t * 1.1 + p) + 0.7 * gust(t * 1.3, p) * (0.8 + 0.2 * sin(t * 2.1))); } },
  
  door: { air: true, pose(t, p, amp, o) { o.ry = amp * (0.6 * sin(t * 0.5 + p) + 0.4 * sin(t * 0.83 + p * 2)); } },
  
  needle: { pose(t, p, amp, o) { o.rz = amp * (0.8 * sin(t * 0.7 + p) + 0.12 * sin(t * 11 + p) * (0.4 + gust(t, p))); } },
  
  fly: { pose(t, p, amp, o) {
    const up = Math.min(1, Math.max(0, 0.9 + 1.6 * sin(t * 0.37 + p * 3)));
    o.x = up * amp * (0.6 * sin(t * 2.1 + p) + 0.4 * sin(t * 3.7 + p * 2));
    o.y = up * amp * 0.6 * (0.8 + 0.5 * sin(t * 2.9 + p * 5) + 0.3 * sin(t * 4.3 + p));
    o.z = up * amp * 0.2 * sin(t * 2.6 + p * 4);
  } },
  
  roll: { pose(t, p, amp, o) { o.y = amp * (1 - 2 * frac(t / (3.6 + (p % 1)) + p)); } },
  
  blink: { pose(t, p, amp, o) { if (frac(t / 2 + p) > 0.5) { o.sx = 0; o.sy = 0; } } },
  
  type: { pose(t, p, amp, o) { o.sx = 1 - Math.min(1, Math.floor(frac(t / 9 + p) * 1.6 * 14) / 14); } },
  
  fall: { pose(t, p, amp, o) { const f = frac(t / 1.4 + p); o.y = -amp * Math.min(1, (f * 1.5) ** 2); if (f > 0.9) { o.sx = 0; o.sy = 0; } } },
  
  ring: { pose(t, p, amp, o) { const f = frac(t / 1.4 + p); const k = (f * 1.5 - 1) * 2; if (t > 0 && k <= 0) { o.sx = 0; o.sz = 0; } else if (k > 0) { o.sx = 0.2 + 0.8 * k; o.sz = o.sx; } } },
  
  bob: { pose(t, p, amp, o) { o.y = amp * 0.5 * (sin(t * 1.3 + p) - 1); o.x = amp * sin(t * 0.31 + p * 2); o.ry = 0.25 * sin(t * 0.23 + p); } },
  
  turn: { pose(t, p, amp, o) { o.ry = t * 1.8 * amp; } },
};


export const SKY = [0x6a3410, 0x9a5216, 0xc87a22, 0xf0a93c, 0xffd070, 0xe89a34, 0xa85e1c, 0x5e3212]
  .map((h) => { const c = new THREE.Color(h); return [c.r * 0.9, c.g * 0.9, c.b * 0.9]; });

export function cloudAt(t, p, x, y, r, out) {
  const w = x + t * 0.05;
  const v = (0.5 - y / (2 * r)) * SKY.length - 0.5 + 0.85 * sin(w * 9 + p) + 0.5 * sin(w * 21 - y * 9 + p * 2 + t * 0.12);
  const k = Math.max(0, Math.min(SKY.length - 1.001, v)); const i = Math.floor(k); const f = k - i;
  for (let c = 0; c < 3; c += 1) out[c] = SKY[i][c] * (1 - f) + SKY[i + 1][c] * f;
  return out;
}


export const routeGlow = (t, n) => 0.7 + 0.3 * Math.max(0, sin((t / 2.6 - n / 8) * Math.PI * 2)) ** 3;

const REST = { rx: 0, ry: 0, rz: 0, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 };
const O = { ...REST };
export function poseOf(kind, t, seed, amp = 1) {
  Object.assign(O, REST); KINDS[kind].pose(t, seed, amp, O);
  return O;
}

const M = new THREE.Matrix4(); const E = new THREE.Euler(); const Q = new THREE.Quaternion();
const P = new THREE.Vector3(); const S = new THREE.Vector3(); const RGB = [0, 0, 0];
const wider = (r, q) => (r ? [Math.min(r[0], q.from), Math.max(r[1], q.to)] : [q.from, q.to]);


export function poseMesh(mesh, t, air = t) {
  const at = mesh.geometry.attributes; const pos = at.position; const a = pos.array;
  const base = (mesh.userData.liveBase ||= a.slice());
  let moved = null; let tinted = null;
  for (const q of mesh.userData.live) {
    const [hx, hy, hz] = q.at;
    if (q.kind === 'cloud') {
      for (let i = q.from; i < q.to; i += 1) { cloudAt(air, q.seed, base[i * 3] - hx, base[i * 3 + 1] - hy, q.amp, RGB); at.color.setXYZ(i, RGB[0], RGB[1], RGB[2]); }
      tinted = wider(tinted, q); continue;
    }
    if (q.kind === 'route') { const k = routeGlow(t, q.seed); for (let i = q.from; i < q.to; i += 1) { const d = i < q.lit ? k : k * q.dim; at.color.setXYZ(i, d, d, d); } tinted = wider(tinted, q); continue; }
    const o = poseOf(q.kind, KINDS[q.kind].air ? air : t, q.seed, q.amp);
    const e = M.compose(P.set(hx + o.x, hy + o.y, hz + o.z), Q.setFromEuler(E.set(o.rx, o.ry, o.rz)), S.set(o.sx, o.sy, o.sz)).elements;
    for (let i = q.from * 3; i < q.to * 3; i += 3) {
      const x = base[i] - hx; const y = base[i + 1] - hy; const z = base[i + 2] - hz;
      a[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    moved = wider(moved, q);
  }
  for (const [attr, r] of [[pos, moved], [at.color, tinted]]) {
    if (!r) continue;
    attr.clearUpdateRanges(); attr.addUpdateRange(r[0] * 3, (r[1] - r[0]) * 3); attr.needsUpdate = true;   
  }
}





export function buildIdle(group) {
  const meshes = []; const wisps = []; const v = new THREE.Vector3(); group.updateMatrixWorld(true);
  group.traverse((o) => {
    const live = o.isMesh && o.userData.live; const w = o.userData.wisp; if (!live && !w) return;
    v.setFromMatrixPosition(o.matrixWorld);
    if (live) meshes.push({ mesh: o, x: v.x, z: v.z });
    if (w) wisps.push({ x: v.x, y: v.y + w.y, z: v.z, r: w.r });
  });
  const puffs = wisps.length ? puffPoints(IDLE.wisps) : null;
  if (puffs) group.add(puffs.points);
  const st = { t: 0, air: 0, wind: 1, near: 0, steaming: 0 };
  return {
    meshes, wisps, st,
    step(dt, { focus = [], calm = false, stillAir = false, split = false, camera = null, look = null, heightPx = 900 } = {}) {
      if (calm) return;
      st.t += dt; st.wind = Math.max(0, Math.min(1, st.wind + (stillAir ? -dt : dt) / IDLE.windDown)); st.air += dt * st.wind;
      const off = (q) => Math.min(...focus.map((f) => Math.hypot(f.x - q.x, f.z - q.z)));
      st.near = 0;
      for (const q of meshes) if (off(q) < IDLE.reach) { poseMesh(q.mesh, st.t, st.air); st.near += 1; }
      if (!puffs) return;
      let n = 0; puffs.scaleFor(camera, heightPx, split);
      for (const w of wisps) {
        if (n + IDLE.each > IDLE.wisps || off(w) > IDLE.wispReach) continue;
        for (let i = 0; i < IDLE.each; i += 1, n += 1) {
          const k = frac(st.t / 4.5 + i / IDLE.each); const s = i * 2.4 + w.x;
          puffs.pos[n * 3] = w.x + w.r * sin(s * 3) * (1 - k * 0.5) + 0.07 * k * sin(st.t * 0.8 + k * 5 + s);
          puffs.pos[n * 3 + 1] = w.y + k * 0.62; puffs.pos[n * 3 + 2] = w.z + w.r * sin(s * 5) * (1 - k * 0.5);
          puffs.size[n] = 0.12 + 0.3 * k + w.r * 0.3;
          const m = puffTint(puffs.col, n, look ? look.fieldAt(w.x, w.y + 0.2, w.z) : [0.4, 0.4, 0.4], 0.5);
          puffs.alpha[n] = 0.34 * Math.min(1, k * 6) * (1 - k) * Math.min(1, m * 1.6);
        }
      }
      st.steaming = n / IDLE.each; puffs.commit(n);
    },
    stats() {
      const parts = meshes.flatMap((q) => q.mesh.userData.live);
      return { meshes: meshes.length, parts: parts.length, kinds: [...new Set(parts.map((l) => l.kind))].sort(), wisps: wisps.length, ...st };
    },
    dispose() { if (puffs) { puffs.points.removeFromParent(); puffs.dispose(); } },
  };
}
