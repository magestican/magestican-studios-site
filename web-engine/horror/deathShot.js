










import { clampInsideLevel, eyeInside, projectPoint, verticalFov } from './dollyCamera.js';

export const DEATH_SHOT = Object.freeze({
  height: 2.2,
  fov: 48,
  
  
  across: 46.2,
  
  
  ideal: 1.7,
  far: [0.9, 1.2, 1.5, 1.8, 2.2, 2.6, 3],
  
  bearings: [0, 20, 40, 60, -20, -40, 80, 100, 120, 140, 160, 180, -160, -140, -120, -100, -80, -60],
  side: 0.88, 
  top: 0.8,
  bandDefault: 0.12, 
  body: 0.24, 
  arms: 0.55, 
  pad: 0.3,
  killerNear: 4,
  killerBehind: 0.7,
  
  
  
  killerFar: [3.4, 3.8],
  killerAims: [0, 0.2, 0.4, 0.6],
  killerIdeal: 2.4,
  killerTop: 0.9,
  killerSide: 0.75, 
  killerCost: 5,
  
  
  killerAir: 0.45,
  killerOver: 5,
  
  rates: Object.freeze({ eye: 3.4, target: 5, fov: 3.4 }),
});


export function faceSide(yaw) { return { x: Math.cos(yaw), z: Math.sin(yaw) }; }







export function deathShot({ level, line, yaw, eye, aspect, band = DEATH_SHOT.bandDefault, inWay = [] }) {
  const S = DEATH_SHOT;
  const [feet, crown] = line;
  const mid = { x: (feet.x + crown.x) / 2, z: (feet.z + crown.z) / 2 };
  const along = { x: -Math.sin(yaw), z: Math.cos(yaw) };
  const face = faceSide(yaw);
  const fov = aspect < 1 ? verticalFov(S.across, aspect) : S.fov;
  const at = (k, side) => ({
    x: feet.x + (crown.x - feet.x) * k + face.x * side, z: feet.z + (crown.z - feet.z) * k + face.z * side,
  });
  const points = [
    { ...at(0, 0.2), y: 0 }, { ...at(0, -0.2), y: 0 }, { ...at(1, 0), y: 0 }, { ...at(1, 0), y: S.body },
    { ...at(0.45, S.arms), y: 0 }, { ...at(0.45, -S.arms), y: 0 },
  ];
  const floor = -1 + 2 * band;
  
  const reach = (b) => Math.hypot(b.x - mid.x, b.z - mid.z);
  const killer = inWay.filter((b) => b.big && b.tall && reach(b) < S.killerNear).sort((a, b) => reach(a) - reach(b))[0] || null;
  const head = killer && (killer.head || killer);
  const aims = killer ? S.killerAims : [0];
  const ideal = killer ? S.killerIdeal : S.ideal;
  let best = null;
  for (const deg of S.bearings) {
    const a = (deg * Math.PI) / 180;
    const out = { x: face.x * Math.cos(a) + along.x * Math.sin(a), z: face.z * Math.cos(a) + along.z * Math.sin(a) };
    for (const d of killer ? [...S.far, ...S.killerFar] : S.far) {
      const ground = { x: mid.x + out.x * d, z: mid.z + out.z * d };
      if (!eyeInside(level, ground.x, ground.z, S.pad) || clampInsideLevel(level, mid, ground, 0.05).clamped) break;
      
      let stand = Math.abs(d - ideal) * 0.5 + (1 - Math.cos(a - 0.35)) * 1.2;
      
      stand += Math.max(0, -Math.sin(a) - 0.2) * 6;
      if (eye) {
        stand += Math.hypot(ground.x - eye.x, ground.z - eye.z) * 0.06;
        
        if (eyeInside(level, eye.x, eye.z, 0) && clampInsideLevel(level, eye, ground, 0).clamped) stand += 1.5;
      }
      for (const b of inWay) {
        
        stand += Math.max(0, b.r + 1.1 - Math.hypot(b.x - ground.x, b.z - ground.z)) * 1.5;
        const bx = b.x - mid.x; const bz = b.z - mid.z; const bl = Math.hypot(bx, bz);
        if (b.big && bl > 1e-6 && bl < S.killerNear) stand += (1 + (bx * out.x + bz * out.z) / bl) * S.killerBehind;
      }
      if (killer) {
        let air = Infinity;
        for (const p of [feet, mid, crown]) {
          const lx = p.x - ground.x; const lz = p.z - ground.z;
          const t = Math.max(0, Math.min(1, ((killer.x - ground.x) * lx + (killer.z - ground.z) * lz) / (lx * lx + lz * lz)));
          air = Math.min(air, Math.hypot(killer.x - ground.x - lx * t, killer.z - ground.z - lz * t));
        }
        stand += Math.max(0, killer.r + S.killerAir - air) * S.killerOver;
      }
      if (best && stand >= best.cost) continue;
      const e = { x: ground.x, y: S.height, z: ground.z };
      for (const lift of aims) {
        
        const target = { x: mid.x - out.x * band * d * 0.5, y: 0, z: mid.z - out.z * band * d * 0.5 };
        if (lift) {
          target.x += (head.x - target.x) * lift; target.z += (head.z - target.z) * lift; target.y = killer.tall * 0.6 * lift;
        }
        const place = { eye: e, target, fov };
        let over = 0;
        for (const p of points) {
          const q = projectPoint(place, p, aspect);
          over = Math.max(over, Math.abs(q.x) - S.side, q.y - S.top, floor - q.y);
        }
        let cost = stand + over * 8;
        if (killer) {
          const h = projectPoint(place, { x: head.x, y: killer.tall, z: head.z }, aspect);
          cost += h.depth > 0 ? Math.max(0, h.y - S.killerTop, Math.abs(h.x) - S.killerSide) * S.killerCost : 9;
        }
        if (!best || cost < best.cost - 1e-9) best = { cost, place };
      }
    }
  }
  return best && best.place;
}
