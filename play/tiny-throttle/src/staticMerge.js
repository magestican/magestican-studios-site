




















export function mergeStatic(THREE, root, { keep = new Set() } = {}) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  const victims = [];
  let before = 0;
  const kept = (o) => { for (let p = o; p; p = p.parent) if (keep.has(p)) return true; return false; };
  root.traverse((o) => {
    if (!o.isMesh) return;
    before += 1;
    if (o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent || kept(o)) return;
    if (o.morphTargetInfluences?.length) return;
    const g = o.geometry;
    const layout = Object.keys(g.attributes).sort()
      .map((k) => `${k}:${g.attributes[k].itemSize}:${g.attributes[k].normalized ? 1 : 0}`).join(',');
    const key = `${o.material.uuid}|${layout}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
    if (!groups.has(key)) groups.set(key, { material: o.material, cast: o.castShadow, receive: o.receiveShadow, parts: [] });
    groups.get(key).parts.push(o);
    victims.push(o);
  });
  let after = before - victims.length;
  for (const grp of groups.values()) {
    if (grp.parts.length === 1) { after += 1; continue; } 
    const geo = bake(THREE, grp.parts);
    const mesh = new THREE.Mesh(geo, grp.material);
    mesh.castShadow = grp.cast;
    mesh.receiveShadow = grp.receive;
    mesh.name = 'static-merged';
    mesh.matrixAutoUpdate = false; 
    root.add(mesh);
    for (const o of grp.parts) o.removeFromParent();
    after += 1;
  }
  
  root.traverse((o) => {
    if (o === root || kept(o)) return;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  root.updateMatrixWorld(true);
  return { before, after };
}

function bake(THREE, parts) {
  const names = Object.keys(parts[0].geometry.attributes);
  let verts = 0;
  let idx = 0;
  for (const o of parts) {
    const g = o.geometry;
    verts += g.attributes.position.count;
    idx += g.index ? g.index.count : g.attributes.position.count;
  }
  const out = {};
  for (const n of names) {
    const a = parts[0].geometry.attributes[n];
    out[n] = new THREE.BufferAttribute(new Float32Array(verts * a.itemSize), a.itemSize, a.normalized);
  }
  const index = new (verts > 65535 ? Uint32Array : Uint16Array)(idx);
  const normalMat = new THREE.Matrix3();
  const v = new THREE.Vector3();
  let vo = 0;
  let io = 0;
  for (const o of parts) {
    const g = o.geometry;
    const m = o.matrixWorld;
    normalMat.getNormalMatrix(m);
    const flip = m.determinant() < 0; 
    const count = g.attributes.position.count;
    for (const n of names) {
      const src = g.attributes[n];
      const dst = out[n];
      for (let i = 0; i < count; i++) {
        if (n === 'position') { v.fromBufferAttribute(src, i).applyMatrix4(m); dst.setXYZ(vo + i, v.x, v.y, v.z); }
        else if (n === 'normal') { v.fromBufferAttribute(src, i).applyMatrix3(normalMat).normalize(); dst.setXYZ(vo + i, v.x, v.y, v.z); }
        else for (let c = 0; c < src.itemSize; c++) dst.array[(vo + i) * src.itemSize + c] = src.getComponent(i, c);
      }
    }
    const tri = g.index ? (k) => g.index.getX(k) : (k) => k;
    const n3 = g.index ? g.index.count : count;
    for (let k = 0; k < n3; k += 3) {
      index[io + k] = vo + tri(k);
      index[io + k + 1] = vo + tri(flip ? k + 2 : k + 1);
      index[io + k + 2] = vo + tri(flip ? k + 1 : k + 2);
    }
    vo += count;
    io += n3;
  }
  const geo = new THREE.BufferGeometry();
  for (const n of names) geo.setAttribute(n, out[n]);
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
