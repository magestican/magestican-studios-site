






import { ENTRANCE, emergeAt, emergeY } from '../../../../web-engine/horror/entrance.js';


export const walkFace = (vx, vz, nose) => Math.atan2(vx, vz) + Math.PI + nose;



export const DUCT_LOW = 0.54;

const UP_FROM = 0.72;


export function squeeze(mesh, gate, k) {
  const up = gate.kind === 'duct' ? Math.min(1, Math.max(0, (k - UP_FROM) / (1 - UP_FROM))) : 1;
  const s = up * up * (3 - 2 * up);
  mesh.scale.set(1 - 0.2 * (1 - s), 1 + 0.15 * (1 - s), 1 - (1 - DUCT_LOW) * (1 - s));
}






export function climbing(kind, e) {
  if (kind !== 'breach' || (e.phase !== 'burst' && e.phase !== 'emerge')) return -1;
  const T = ENTRANCE.breach;
  return e.phase === 'burst' ? e.k * T.burst : T.burst + e.k * T.emerge;
}


export function placeEmerging(b, gate, e, nose) {
  const k = e.phase === 'emerge' ? e.k : Number(e.phase === 'done');
  const at = emergeAt(gate, k);
  b.x = at.x; b.z = at.z;
  const seen = e.phase !== 'telegraph';
  if (b.mesh) {
    b.mesh.visible = seen;
    b.mesh.position.set(b.x, gate.kind === 'drop' ? emergeY(k) : 0, b.z);
    b.mesh.rotation.z = walkFace(gate.nx, gate.nz, nose);
    squeeze(b.mesh, gate, k);
  }
  if (b.shade) {
    
    b.shade.visible = seen && (gate.kind === 'drop' || (b.x - gate.x) * gate.nx + (b.z - gate.z) * gate.nz > 0);
    b.shade.position.set(b.x, 0.02, b.z);
  }
}
