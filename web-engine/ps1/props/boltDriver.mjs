































import { emptyMesh, pushQuadOut } from '../ps1Mesh.mjs';









function box(m, c, h) {
  const [cx, cy, cz] = c;
  const [hx, hy, hz] = h;
  const v = (sx, sy, sz) => [cx + sx * hx, cy + sy * hy, cz + sz * hz];
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const q = (a, b, d, e) => pushQuadOut(m, c, a, b, d, e, ...uv);
  q(v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1));      
  q(v(-1, -1, -1), v(-1, 1, -1), v(-1, 1, 1), v(-1, -1, 1));  
  q(v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1));      
  q(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1));  
  q(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1));      
  q(v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1));  
  return m;
}








function tiltedBox(m, c, h, angle) {
  const [cx, cy, cz] = c;
  const [hx, hy, hz] = h;
  const s = Math.sin(angle); const co = Math.cos(angle);
  const v = (sx, sy, sz) => {
    const x = sx * hx; const z = sz * hz;
    return [cx + x * co - z * s, cy + sy * hy, cz + x * s + z * co];
  };
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const q = (a, b, d, e) => pushQuadOut(m, c, a, b, d, e, ...uv);
  q(v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1));
  q(v(-1, -1, -1), v(-1, 1, -1), v(-1, 1, 1), v(-1, -1, 1));
  q(v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1));
  q(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1));
  q(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1));
  q(v(-1, -1, -1), v(1, -1, -1), v(1, 1, -1), v(-1, 1, -1));
  return m;
}


const BORE_Z = 0.012;








export function buildBoltDriver() {
  const parts = [
    
    { name: 'receiver', mesh: box(emptyMesh(), [0.02, 0, 0], [0.17, 0.026, 0.034]) },
    
    { name: 'nose', mesh: box(emptyMesh(), [0.40, 0, BORE_Z], [0.22, 0.013, 0.014]) },
    
    { name: 'guard', mesh: box(emptyMesh(), [0.63, 0, BORE_Z], [0.016, 0.024, 0.026]) },
    
    { name: 'bottle', mesh: box(emptyMesh(), [0.33, 0, -0.026], [0.13, 0.021, 0.021]) },
    
    { name: 'magazine', mesh: tiltedBox(emptyMesh(), [0.10, 0, -0.085], [0.028, 0.014, 0.055], 0.2) },
    
    { name: 'grip', mesh: tiltedBox(emptyMesh(), [-0.05, 0, -0.078], [0.022, 0.017, 0.050], -0.25) },
    
    { name: 'trigger', mesh: box(emptyMesh(), [0.0, 0, -0.045], [0.02, 0.010, 0.012]) },
    
    { name: 'stock', mesh: tiltedBox(emptyMesh(), [-0.26, 0, -0.022], [0.12, 0.013, 0.018], 0.12) },
    { name: 'butt', mesh: box(emptyMesh(), [-0.37, 0, -0.045], [0.016, 0.020, 0.058]) },
  ].filter((p) => p.mesh && p.mesh.indices && p.mesh.indices.length);

  return { parts, tris: parts.reduce((n, p) => n + p.mesh.tris, 0) };
}


export function muzzlePoint() {
  return [0.646, 0, BORE_Z];
}








export const BOLT_DRIVER_LENGTH_M = (() => {
  let lo = Infinity; let hi = -Infinity;
  for (const p of buildBoltDriver().parts) {
    for (let i = 0; i < p.mesh.positions.length; i += 3) {
      if (p.mesh.positions[i] < lo) lo = p.mesh.positions[i];
      if (p.mesh.positions[i] > hi) hi = p.mesh.positions[i];
    }
  }
  return hi - lo;
})();


export function partBounds(mesh) {
  const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < mesh.positions.length; i += 3) {
    for (let a = 0; a < 3; a += 1) {
      b.min[a] = Math.min(b.min[a], mesh.positions[i + a]);
      b.max[a] = Math.max(b.max[a], mesh.positions[i + a]);
    }
  }
  return b;
}
