
































export const MOVE = Object.freeze({
  
  
  
  
  
  deadzone: 0.1,
  
  
  
  turnRate: 9,
  
  
  
  maxBasisStepDeg: 8,
});









export function moveBasis(eye, target) {
  const fx = target.x - eye.x; const fz = target.z - eye.z;
  const m = Math.hypot(fx, fz);
  if (!(m > 1e-9)) return { fx: 0, fz: 1, rx: -1, rz: 0 };
  return { fx: fx / m, fz: fz / m, rx: -fz / m, rz: fx / m };
}








export function moveVector(basis, fwd, strafe, deadzone = MOVE.deadzone) {
  const raw = Math.hypot(fwd, strafe);
  if (!(raw > deadzone)) return { dx: 0, dz: 0, mag: 0 };
  
  const mag = Math.min(1, (raw - deadzone) / (1 - deadzone));
  const ux = strafe / raw; const uz = fwd / raw;
  return {
    dx: (basis.fx * uz + basis.rx * ux) * mag,
    dz: (basis.fz * uz + basis.rz * ux) * mag,
    mag,
  };
}







export const yawFor = (dx, dz) => Math.atan2(-dx, dz);

export const facingOf = (yaw) => ({ x: -Math.sin(yaw || 0), z: Math.cos(yaw || 0) });


export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));







export function turnToward(yaw, want, rate = MOVE.turnRate, dt = 0) {
  if (!(dt > 0)) return yaw;
  const d = wrapAngle(want - yaw);
  return wrapAngle(yaw + d * (1 - Math.exp(-rate * dt)));
}










export const steerYaw = (yaw, dx, dz, held, dt) => (held ? yaw : turnToward(yaw, yawFor(dx, dz), MOVE.turnRate, dt));


export function basisAngle(a, b) {
  const dot = Math.max(-1, Math.min(1, a.fx * b.fx + a.fz * b.fz));
  return (Math.acos(dot) * 180) / Math.PI;
}








export function basisContinuity(bases) {
  let max = 0; let at = -1;
  for (let i = 1; i < bases.length; i += 1) {
    const d = basisAngle(bases[i - 1], bases[i]);
    if (d > max) { max = d; at = i; }
  }
  return { max, at };
}







export function stickFor(basis, dx, dz) {
  const m = Math.hypot(dx, dz);
  if (!(m > 1e-9)) return { fwd: 0, strafe: 0 };
  const ux = dx / m; const uz = dz / m;
  return { fwd: ux * basis.fx + uz * basis.fz, strafe: ux * basis.rx + uz * basis.rz };
}










export const AT_HAND = Object.freeze({ near: 1.3, far: 2.3 });
export function aimBasis(was, live, it, him, dt, pressed = false) {
  if (!it) return { basis: live, yaw: yawFor(live.fx, live.fz) };
  const d = Math.hypot(it.x - him.x, it.z - him.z);
  const share = was && pressed ? Math.min(1, Math.max(0, (d - AT_HAND.near) / (AT_HAND.far - AT_HAND.near))) : 1;
  const yaw = turnToward(was ? was.yaw : yawFor(live.fx, live.fz), yawFor(it.x - him.x, it.z - him.z), MOVE.turnRate * share, dt);
  return { basis: moveBasis({ x: 0, z: 0 }, { x: -Math.sin(yaw), z: Math.cos(yaw) }), yaw };
}
