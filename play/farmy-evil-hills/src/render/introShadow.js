




import * as THREE from 'three';

const UP = 0.05;   


export function flattenAlong(sun, out = new THREE.Matrix4()) {
  const [x, y, z] = sun;
  return out.set(1, -x / y, 0, 0, 0, 0, 0, UP, 0, -z / y, 1, 0, 0, 0, 0, 1);
}



export const SOFT = 0.02;


export function makeIntroShadow(parent, roots, soft = []) {
  
  const mat = new THREE.MeshBasicMaterial({
    color: 0x05070d, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,
  });
  const group = new THREE.Group(); const pairs = []; const flat = new THREE.Matrix4();
  for (const root of roots) {
    root.traverse((o) => {
      if (!o.isMesh || o.material.transparent) return;
      for (const side of soft.includes(o) ? [0, -SOFT, SOFT] : [0]) {
        const m = new THREE.Mesh(o.geometry, mat);
        m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1;
        group.add(m); pairs.push([o, m, side]);
      }
    });
  }
  parent.add(group);
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  return {
    cast(sun) {
      group.visible = !!sun;
      if (!sun) return;
      flattenAlong(sun.dir, flat); mat.opacity = sun.shadow; mat.color.setHex(sun.shade);
      for (const root of roots) root.updateMatrixWorld(true);
      const [sx, , sz] = sun.dir; const flatRay = Math.hypot(sx, sz);
      for (const [o, m, side] of pairs) {
        m.visible = seen(o);
        m.geometry = o.geometry;   
        m.matrix.multiplyMatrices(flat, o.matrixWorld);
        m.matrix.elements[12] -= (side * sz) / flatRay; m.matrix.elements[14] += (side * sx) / flatRay;
      }
    },
    dispose() { parent.remove(group); mat.dispose(); },   
  };
}
