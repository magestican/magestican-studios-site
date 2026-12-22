






import { emergeAt, emergeY } from '../../../../web-engine/horror/entrance.js';


export const walkFace = (vx, vz, nose) => Math.atan2(vx, vz) + Math.PI + nose;


export function placeEmerging(b, gate, e, nose) {
  const k = e.phase === 'emerge' ? e.k : Number(e.phase === 'done');
  const at = emergeAt(gate, k);
  b.x = at.x; b.z = at.z;
  const seen = e.phase !== 'telegraph';
  if (b.mesh) {
    b.mesh.visible = seen;
    b.mesh.position.set(b.x, gate.kind === 'drop' ? emergeY(k) : 0, b.z);
    b.mesh.rotation.z = walkFace(gate.nx, gate.nz, nose);
  }
  if (b.shade) {
    
    b.shade.visible = seen && (gate.kind === 'drop' || (b.x - gate.x) * gate.nx + (b.z - gate.z) * gate.nz > 0);
    b.shade.position.set(b.x, 0.02, b.z);
  }
}
