


export const ROPE = 0.45; const SOFT = 12; const FAR = 6; 
export function follow(at, x, z, dt) {
  const dx = x - at.x; const dz = z - at.z; const d = Math.hypot(dx, dz);
  if (!(d < FAR)) { at.x = x; at.z = z; return at; }
  if (d > ROPE) { const k = ((d - ROPE) / d) * (1 - Math.exp(-dt * SOFT)); at.x += dx * k; at.z += dz * k; }
  return at;
}
