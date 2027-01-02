


import * as THREE from 'three';

const TALL = 32; 
const STEP = 24; 
const UPHILL = 230; 

const TEXEL = 460 / 2048; const PUSH = 4; const BIAS = 0.45;

export const reach = (far) => 190 + far;

const ray = new THREE.Vector3(); const ahead = new THREE.Vector3(); const P = new THREE.Vector3();

export function seenCorners(camera, limit, out = []) {
  const o = camera.position; let n = 0; camera.getWorldDirection(ahead).setY(0).normalize(); 
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    ray.set(x, y, 0.5).unproject(camera).sub(o).normalize(); const last = limit / Math.max(1e-3, ray.dot(ahead));
    for (const high of [0, TALL]) { const t = (high - o.y) / ray.y; const p = out[n] ||= new THREE.Vector3(); p.copy(o).addScaledVector(ray, t > 0 && t < last ? t : last); p.y = high; n += 1; }
  }
  return out;
}


export function createShade(renderer, sun, toSun, casters) {
  const z = new THREE.Vector3(...toSun).normalize(); const x = new THREE.Vector3(0, 1, 0).cross(z).normalize(); const y = z.clone().cross(x);
  const corners = []; const view = new THREE.Frustum(); const ball = new THREE.Sphere(); const both = new THREE.Matrix4(); let wide = 0; let high = 0;
  const size = (now, need) => (need <= now && need > now - 1.5 * STEP ? now : Math.ceil(need / STEP) * STEP);

  const shadows = renderer.shadowMap; const draw = shadows.render; const swapped = [];
  shadows.render = (...a) => { 
    for (const o of casters()) if (o.userData.shade && o.visible && o.castShadow) { swapped.push(o, o.geometry); o.geometry = o.userData.shade; }
    try { draw.apply(shadows, a); } finally { for (let i = 0; i < swapped.length; i += 2) swapped[i].geometry = swapped[i + 1]; swapped.length = 0; }
  };

  return {
    
    fit(camera, far) {
      camera.updateMatrixWorld(); view.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let [x0, x1, y0, y1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
      for (const p of seenCorners(camera, reach(far), corners)) { const a = p.dot(x); const b = p.dot(y); const c = p.dot(z); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); z0 = Math.min(z0, c); z1 = Math.max(z1, c); }
      wide = size(wide, x1 - x0 + 4); high = size(high, y1 - y0 + 4);
      const { shadow } = sun; const tall = high < wide * 0.62 ? 1024 : 2048; if (shadow.mapSize.y !== tall) { shadow.map?.dispose(); shadow.map = null; shadow.mapSize.y = tall; }
      const tx = wide / shadow.mapSize.x; const ty = high / tall; const cx = Math.round((x0 + x1) / 2 / tx) * tx; const cy = Math.round((y0 + y1) / 2 / ty) * ty; 
      const deep = z1 - z0 + UPHILL + 20; const cam = shadow.camera; Object.assign(cam, { left: -wide / 2, right: wide / 2, top: high / 2, bottom: -high / 2, near: 1, far: deep }); cam.updateProjectionMatrix();
      shadow.normalBias = PUSH * Math.min(1, Math.max(tx, ty) / TEXEL); shadow.bias = -BIAS / deep;
      sun.position.set(0, 0, 0).addScaledVector(x, cx).addScaledVector(y, cy).addScaledVector(z, z1 + UPHILL); sun.target.position.copy(sun.position).addScaledVector(z, -100);
    },
    
    sees(px, pz, r, py = 4) { ball.center.copy(P.set(px, py, pz)); ball.radius = r; return view.intersectsSphere(ball); },
    get map() { return { wide, high }; },
  };
}

const ONE = new THREE.Matrix4();

export function onlySeen(m, at) {
  const all = m.instanceMatrix.array.slice(); const tint = m.instanceColor?.array.slice(); let was = null; let moved = false;
  return {
    get: (i, to) => to.fromArray(all, i * 16),
    set(i, from) { from.toArray(all, i * 16); moved = true; },
    show(sees) {
      const now = []; for (let i = 0; i < at.length; i += 1) if (sees(at[i].x, at[i].z, 9)) now.push(i);
      const name = now.join(); if (name === was && !moved) return; was = name; moved = false; m.count = now.length;
      now.forEach((i, k) => { m.setMatrixAt(k, ONE.fromArray(all, i * 16)); if (tint) m.instanceColor.array.set(tint.subarray(i * 3, i * 3 + 3), k * 3); });
      m.instanceMatrix.needsUpdate = true; if (tint) m.instanceColor.needsUpdate = true;
    },
  };
}
