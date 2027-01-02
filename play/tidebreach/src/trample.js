


const WIDE = 21; 
const DEEP = 4.5; 
const DOWN = 7; 


export const yields = (x, z, r, h) => ({ x, z, y: 0, wide: WIDE + r * 0.6, deep: h * 0.55 });



export const bends = (x, z, high) => ({ x, z, y: 0, wide: WIDE + 8, deep: high * 0.85 });


export function trample(spots, x, z, dt) {
  const moved = [];
  for (const s of spots) {
    const { wide = WIDE, deep = DEEP } = s;
    if (s.y <= -deep || Math.hypot(s.x - x, s.z - z) > wide) continue;
    s.y = Math.max(-deep, s.y - DOWN * dt); moved.push(s);
  }
  return moved;
}
