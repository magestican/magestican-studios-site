












const TEXTURE_KEYS = ['map', 'lightMap', 'aoMap', 'emissiveMap', 'bumpMap', 'normalMap', 'displacementMap',
  'roughnessMap', 'metalnessMap', 'alphaMap', 'envMap', 'specularMap', 'gradientMap'];

const materialsOf = (o) => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);


export function sharedOf(models) {
  const shared = new Set();
  for (const { root } of models.values()) {
    root.traverse((o) => {
      if (o.geometry) shared.add(o.geometry);
      for (const mt of materialsOf(o)) {
        shared.add(mt);
        for (const k of TEXTURE_KEYS) if (mt[k]) shared.add(mt[k]);
      }
    });
  }
  return shared;
}


export function disposeScene(scene, shared = new Set()) {
  const seen = new Set();
  const out = { geometries: 0, materials: 0, textures: 0 };
  const free = (x, key) => {
    if (!x || seen.has(x) || shared.has(x)) return;
    seen.add(x);
    x.dispose();
    out[key] += 1;
  };
  scene.traverse((o) => {
    free(o.geometry, 'geometries');
    for (const mt of materialsOf(o)) {
      for (const k of TEXTURE_KEYS) free(mt[k], 'textures');
      free(mt, 'materials');
    }
    
    if (o.shadow?.map) { o.shadow.dispose(); out.textures += 1; }
  });
  return out;
}


export function disposeModels(models) {
  if (!models) return { geometries: 0, materials: 0, textures: 0 };
  const out = { geometries: 0, materials: 0, textures: 0 };
  for (const { root } of models.values()) {
    const r = disposeScene(root);
    out.geometries += r.geometries; out.materials += r.materials; out.textures += r.textures;
  }
  return out;
}
