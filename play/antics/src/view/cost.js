


import * as THREE from 'three';

const DEPTH = { plain: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), coloured: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) };


export function manyShadows(mesh, coloured = true) {
  
  
  if (coloured && mesh.isInstancedMesh) mesh.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3).fill(1), 3);
  mesh.castShadow = true; mesh.customDepthMaterial = DEPTH[coloured ? 'coloured' : 'plain']; return mesh;
}


export function send(mesh) {
  for (const a of [mesh.instanceMatrix, mesh.instanceColor]) {
    if (!a || !mesh.count) continue;
    a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * a.itemSize); a.needsUpdate = true;
  }
}

const trianglesOf = (o) => ((o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1);

export function costOf(scene) {
  const all = { calls: 0, triangles: 0, shadowCalls: 0, shadowTriangles: 0 };
  scene.traverseVisible((o) => {
    if (!o.isMesh) return;
    const n = trianglesOf(o);
    if (!n) return;
    all.calls++; all.triangles += n;
    if (o.castShadow) { all.shadowCalls++; all.shadowTriangles += n; }
  });
  return all;
}
