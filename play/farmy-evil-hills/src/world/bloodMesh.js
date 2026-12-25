

import * as THREE from 'three';
import { MARKS, markTriangles, marksPage, placeMarks } from '../../../../web-engine/horror/bloodMarks.js';
import { hallMouthAt, innerCorner } from '../../../../web-engine/horror/level.js';
import { bindSheet } from './textures.js';

let material = null;   

function bloodMaterial() {
  if (!material) {
    material = new THREE.MeshBasicMaterial({
      map: bindSheet(marksPage(), { repeat: false, flipY: true }), blending: THREE.MultiplyBlending, transparent: true,
      depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
  }
  return material;
}

export function spillBlood(ctx, seed, gates) {
  const { deck } = ctx; const { runs } = deck;
  const marks = placeMarks(deck, seed, {
    
    taken: (x, z) => (ctx.deckGroup.userData.holes || []).some((q) => Math.hypot(q.x - x, q.z - z) < 1.9) || gates.some((g) => g.kind !== 'drop' && Math.hypot(g.x - x, g.z - z) < MARKS.clearOfGate)
      || deck.rooms.some((m) => Math.hypot(m.door.x - x, m.door.z - z) < m.door.w * 0.75 + 0.6) || !!hallMouthAt(deck, x, z, 0.3),
    
    lens: (i, t, len, nx, nz) => innerCorner(runs, i, t < 5, t > len - 5, nx, nz),
  });
  const { position, uv } = markTriangles(marks);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, bloodMaterial());
  mesh.userData.marks = marks;
  mesh.renderOrder = -1;   
  ctx.deckGroup.add(mesh);
  return mesh;
}
