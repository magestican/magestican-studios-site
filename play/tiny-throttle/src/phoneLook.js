















const COPY = ['color', 'map', 'emissive', 'emissiveMap', 'emissiveIntensity', 'alphaMap', 'aoMap', 'aoMapIntensity',
  'lightMap', 'lightMapIntensity', 'transparent', 'opacity', 'side', 'vertexColors', 'alphaTest', 'depthWrite',
  'depthTest', 'fog', 'visible', 'name', 'toneMapped', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits'];


export function toLambert(THREE, mat) {
  if (!mat || !(mat.isMeshStandardMaterial)) return mat;
  const out = new THREE.MeshLambertMaterial();
  for (const k of COPY) {
    if (mat[k] === undefined) continue;
    if (mat[k]?.isColor) out[k].copy(mat[k]); else out[k] = mat[k];
  }
  out.userData = { ...mat.userData, fromStandard: true };
  return out;
}


export function liteMaterials(THREE, root, cache = new Map()) {
  let swapped = 0;
  root.traverse((o) => {
    if (!o.material) return;
    const one = (m) => {
      if (!m?.isMeshStandardMaterial) return m;
      if (!cache.has(m)) cache.set(m, toLambert(THREE, m));
      swapped += 1;
      return cache.get(m);
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  return swapped;
}


export const BLOB = Object.freeze({ opacity: 0.28, lift: 0.003, pad: 1.15 });


export function blobShadow(THREE, geo, mat, box) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  const len = (box.max.x - box.min.x) * BLOB.pad / 2;
  const wid = (box.max.z - box.min.z) * BLOB.pad / 2;
  mesh.scale.set(len, wid, 1);
  mesh.rotation.order = 'YXZ';
  return {
    mesh,
    
    place(obj) {
      mesh.position.set(obj.position.x, obj.position.y + BLOB.lift, obj.position.z);
      mesh.rotation.y = obj.rotation.y;
      mesh.visible = obj.visible;
    },
  };
}
