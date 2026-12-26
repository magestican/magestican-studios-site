


import * as THREE from 'three';

const DEPTH = { plain: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), coloured: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) };


export function manyShadows(mesh, coloured = true) {
  
  
  if (coloured && mesh.isInstancedMesh) mesh.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3).fill(1), 3);
  mesh.castShadow = true; mesh.customDepthMaterial = DEPTH[coloured ? 'coloured' : 'plain']; return mesh;
}



export function goesAlone(mesh, geos) {
  const gone = new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count), 1); gone.setUsage(THREE.DynamicDrawUsage);
  for (const g of geos) g.setAttribute('gone', gone);
  return (mesh.gone = gone);
}
export function thinsAlone(mat) {
  mat.customProgramCacheKey = () => 'goes alone';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gone; varying float vGone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGone = gone;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGone;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vGone > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard;');
  };
  return mat;
}


export function send(mesh) {
  for (const a of [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.attributes.gone, mesh.geometry.attributes.cuts]) {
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
