



const DEEP_SCALE = 0.55; 
const DEEP_Z = -1.6; 





export function doorWalkPose(door, walk) {
  if (!door) return { s: 1, z: 0, fade: 0 };
  const u = Math.min(1, Math.max(0, door.t / walk));
  const k = 1 - Math.abs(2 * u - 1); 
  const ease = k * k * (3 - 2 * k);
  return { s: 1 + (DEEP_SCALE - 1) * ease, z: DEEP_Z * ease, fade: ease };
}
