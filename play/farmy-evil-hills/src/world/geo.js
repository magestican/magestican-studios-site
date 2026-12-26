


import * as THREE from 'three';

export function readyGeometry(geo, colour = null) {
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  if (colour === null) col.fill(1);
  else {
    const c = new THREE.Color(colour);
    for (let i = 0; i < n; i += 1) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  }
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}


export function boxGeo(w, h, d, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const uv = g.attributes.uv;
  
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f += 1) {
    const [fw, fh] = dims[f];
    for (let k = 0; k < 6; k += 1) {
      const i = f * 6 + k;
      uv.setXY(i, uv.getX(i) * (fw / tile), uv.getY(i) * (fh / tile));
    }
  }
  return readyGeometry(g);
}


export function cylGeo(rTop, rBot, h, segs = 8, tile = 1, { open = false } = {}) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1, open).toNonIndexed();
  const uv = g.attributes.uv;
  const circ = Math.PI * (rTop + rBot);
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (circ / tile), uv.getY(i) * (h / tile));
  return readyGeometry(g);
}


export function quadGeo(w, h, tile = 1, { stretch = false } = {}) {
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
  if (!stretch) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (w / tile), uv.getY(i) * (h / tile));
  }
  return readyGeometry(g);
}

const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1); const P = new THREE.Vector3(); const C = new THREE.Color();





export function heap(material) {
  const parts = []; const alive = [];
  const corners = () => parts.reduce((n, q) => n + q.attributes.position.count, 0);
  const live = (kind, at, seed, build, amp = 1) => { const from = corners(); build(); alive.push({ kind, at, seed, amp, from, to: corners() }); };
  const put = (geo, x, y, z, { rx = 0, ry = 0, rz = 0, hex = null } = {}) => {
    geo.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));
    if (hex !== null) { const a = geo.attributes.aColor; C.set(hex); for (let i = 0; i < a.count; i += 1) a.setXYZ(i, C.r, C.g, C.b); }
    parts.push(geo);
  };
  const mesh = () => {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['aColor', 3]]) {
      const all = new Float32Array(parts.reduce((n, q) => n + q.attributes[name].array.length, 0));
      let at = 0; for (const q of parts) { all.set(q.attributes[name].array, at); at += q.attributes[name].array.length; }
      g.setAttribute(name, new THREE.BufferAttribute(all, size));
    }
    for (const q of parts) q.dispose();
    const m = new THREE.Mesh(g, material); if (alive.length) m.userData.live = alive;
    return m;
  };
  return { put, mesh, live, box: (w, h, d, x, y, z, o = {}) => put(boxGeo(w, h, d, o.tile || 0.5), x, y, z, o) };
}
