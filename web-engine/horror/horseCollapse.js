









export const COLLAPSE = Object.freeze({
  fall: 0.55,        
  half: 0.8,         
  flank: 0.35,       
  press: 0.28,       
  flat: 0.84,        
});


export const collapseAt = (t) => { const u = Math.max(0, Math.min(1, t / COLLAPSE.fall)); return u * u; };


export function fallSide(h) {
  
  return Math.cos(h.yaw) * h.x <= 0 ? 1 : -1;
}


export function restOn(points, roll, c = COLLAPSE) {
  const s = Math.sin(roll); const k = Math.cos(roll);
  let lo = Infinity; let hi = -Infinity;
  for (let i = 0; i < points.length; i += 3) {
    const up = points[i + 1] * s + points[i + 2] * k;
    if (up < lo) lo = up;
    if (Math.abs(points[i]) <= c.half && up > hi) hi = up;
  }
  return { lift: -lo, back: hi - lo };
}


export function crushPoint(h, rock, c = COLLAPSE) {
  const along = (rock.x - h.x) * Math.sin(h.yaw) + (rock.z - h.z) * Math.cos(h.yaw);
  const k = Math.max(-c.half, Math.min(c.half, along));
  return { x: h.x + Math.sin(h.yaw) * k, z: h.z + Math.cos(h.yaw) * k };
}


export const rockOn = (back, r, over, c = COLLAPSE) => back + r * c.flat - c.press * over;







export function limp(pts, jointY, side, floor, axis) {
  const low = (a) => {
    const s = Math.sin(a); const k = Math.cos(a); let m = Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      if ((axis === 'z' ? pts[i] : -pts[i + 2]) < 0) continue;   
      const y = jointY + pts[i + 1] * k + (axis === 'z' ? pts[i] : -pts[i + 2]) * s;
      m = Math.min(m, side * y);
    }
    return m;
  };
  
  let a = -1; let b = 1;
  for (let i = 0; i < 30; i += 1) { const mid = (a + b) / 2; if (low(side * mid) < floor) a = mid; else b = mid; }
  return side * b;
}


export const LIMP = Object.freeze({
  necks: ['L', 'C', 'R'],
  neckUp: [0, 0.17, 0.42],
  legs: [['legFL', 'legFR'], ['legHL', 'legHR']],
  legUp: [0, 0.14],
});
