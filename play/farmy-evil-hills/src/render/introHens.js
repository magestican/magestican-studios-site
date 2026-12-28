





const DOWN = -Math.PI / 2;


export const HEN_MARKS = Object.freeze([
  { x: 2.0, z: 0.7, to: [0.9, 1.5] }, { x: 2.75, z: 1.8, to: [2.9, 1.2] }, { x: 2.15, z: 1.75, to: [0.9, 1.5] },
  { x: 1.6, z: 1.95, to: [0.9, 1.5] }, { x: 2.8, z: 0.55, to: [2.9, 1.2] },
]);


export const faceTurn = (dx, dz) => Math.atan2(-dz, dx);


export function peckAt(i, now) {
  const beat = (now * (0.42 + i * 0.05) + i * 0.37) % 1;
  return beat < 0.55 ? Math.sin(beat * 17) ** 2 : 0;
}


export function makeIntroHens(scene, make, o) {
  const rigs = HEN_MARKS.map(({ x, z, to }) => {
    const rig = make();
    rig.root.position.set(o.x + x, 0, o.z + z);
    rig.root.rotation.set(DOWN, 0, faceTurn(to[0] - x, to[1] - z));
    scene.add(rig.root);
    return rig;
  });
  return {
    roots: rigs.map((r) => r.root),
    
    tick(now, stare = 0, him = [0.9, 1.5]) {
      rigs.forEach((r, i) => {
        const k = peckAt(i, now) * (1 - stare); const { x, z, to } = HEN_MARKS[i];
        r.body.rotation.y = k * 0.6;
        r.head.rotation.y = k * 0.9;
        const about = k > 0 ? 0 : Math.sin(now * 1.3 + i * 2) * 0.5;
        const turn = faceTurn(him[0] - x, him[1] - z) - faceTurn(to[0] - x, to[1] - z);
        r.head.scale.z = 1 + 0.24 * stare;   
        r.head.rotation.z = about * (1 - stare) + Math.atan2(Math.sin(turn), Math.cos(turn)) * stare;
      });
    },
    dispose() {   
      for (const { root } of rigs) { scene.remove(root); root.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); }
    },
  };
}
