




import * as THREE from 'three';

const UP = 0.05;   


export function flattenAlong(sun, out = new THREE.Matrix4()) {
  const [x, y, z] = sun;
  return out.set(1, -x / y, 0, 0, 0, 0, 0, UP, 0, -z / y, 1, 0, 0, 0, 0, 1);
}


export function makeIntroShadow(parent, roots) {
  
  const mat = new THREE.MeshBasicMaterial({
    color: 0x05070d, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,
  });
  const group = new THREE.Group(); const pairs = []; const flat = new THREE.Matrix4();
  for (const root of roots) {
    root.traverse((o) => {
      if (!o.isMesh || o.material.transparent) return;
      const m = new THREE.Mesh(o.geometry, mat);
      m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1;
      group.add(m); pairs.push([o, m]);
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
      for (const [o, m] of pairs) {
        m.visible = seen(o);
        m.geometry = o.geometry;   
        m.matrix.multiplyMatrices(flat, o.matrixWorld);
      }
    },
    dispose() { parent.remove(group); mat.dispose(); },   
  };
}
