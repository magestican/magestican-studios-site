















export const APART = Object.freeze({ chicken: 0.5, porker: 1.08, cow: 1.25 });

export const YIELD = Object.freeze({ chicken: 1, porker: 0.3, cow: 0.12 });

export const SHUFFLE_MPS = 1.2;

const ASIDE = 0.9;


export const inTheWay = (b) => !!b.alive && !b.latched && !b.entering && !(b.kick > 0) && APART[b.kind] > 0;


function wayOut(from, at, b, aside) {
  let x = b.x - at.x; let z = b.z - at.z;
  let l = Math.hypot(x, z);
  if (l < 1e-6) { x = 1; z = 0; l = 1; }
  x /= l; z /= l;
  if (!aside) return { x, z };
  const wx = at.x - from.x; const wz = at.z - from.z; const w = Math.hypot(wx, wz) || 1;
  const side = wx * z - wz * x >= 0 ? 1 : -1;
  x -= (wz / w) * side * ASIDE; z += (wx / w) * side * ASIDE;
  l = Math.hypot(x, z);
  return { x: x / l, z: z / l };
}





export function stepApart(from, to, animals, dt, { moveIt, moveHim, still = false }) {
  let at = { x: to.x, z: to.z };
  for (const b of animals) {
    if (!inTheWay(b)) continue;
    const need = APART[b.kind];
    const gap = Math.hypot(b.x - at.x, b.z - at.z);
    if (gap >= need) continue;
    const into = Math.max(0, Math.hypot(b.x - from.x, b.z - from.z) - gap);   
    if (!still) {
      const go = Math.min(need - gap, into > 0 ? into * YIELD[b.kind] : SHUFFLE_MPS * dt);
      const d = wayOut(from, at, b, into > 0 && YIELD[b.kind] === 1);
      const u = wayOut(from, at, b, false);
      const far = go / Math.max(0.5, d.x * u.x + d.z * u.z);   
      const n = moveIt(b, d.x * far, d.z * far);
      b.x = n.x; b.z = n.z;
    }
    const back = Math.min(need - Math.hypot(b.x - at.x, b.z - at.z), into);
    if (back <= 1e-9) continue;
    const u = wayOut(from, at, b, false);
    const n = moveHim(at, -u.x * back, -u.z * back);
    
    at = Math.hypot(n.x - at.x, n.z - at.z) < back * 0.5 ? { x: from.x, z: from.z } : { x: n.x, z: n.z };
  }
  return at;
}
