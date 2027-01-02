


export const CLEAR = 85; 
const AWAY = 33; 


export function berth(b, side) {
  const l = b.landing[side]; let best = null;
  for (const hand of side ? [1, -1] : [-1, 1]) for (let dx = 0; dx <= 84; dx += 7) for (let dz = -14; dz <= 14; dz += 7) {
    const [x, z] = [l.x / 1000 + hand * (AWAY + dx), l.y / 1000 + dz]; let cost = (dx + Math.abs(dz)) * 0.12 + (hand === (side ? 1 : -1) ? 0 : 0.5);
    for (const q of b.rocks) cost += Math.max(0, q.r / 1000 + 17 - Math.hypot(q.x / 1000 - x, q.y / 1000 - z));
    for (const q of b.beacons) cost += 10 * Math.max(0, CLEAR - Math.hypot(q.x / 1000 - x, q.y / 1000 - z));
    for (const u of b.units) if (u.state === 'field' && u.hp > 0) cost += Math.max(0, 30 - Math.hypot(u.x / 1000 - x, u.y / 1000 - z));
    if (!best || cost < best.cost) best = { cost, x, z };
  }
  return [best.x, best.z];
}
