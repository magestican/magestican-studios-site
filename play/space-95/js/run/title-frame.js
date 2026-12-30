




const AIR = 0.02; 
const LOWEST = 0.8; 
const HALF = 0.55; 








export function freeFor(boxes, column, tall, aspect) {
  const reach = (tall * HALF) / aspect;
  let [top, bottom] = [0, 1];
  for (const [l, t, r, b] of boxes) {
    if (r < column - reach || l > column + reach) continue;
    if ((t + b) / 2 < 0.5) top = Math.max(top, b);
    else bottom = Math.min(bottom, t);
  }
  const rest = Math.min(LOWEST, bottom - AIR);
  return { rest, room: Math.max(0, rest - tall - AIR - top) };
}


export const liftIn = (up, room) => (room > 0 ? room * (1 - Math.exp(-Math.max(0, up) / room)) : 0);





export function overTarget(share, dist, pitch, slope) {
  const n = (1 - 2 * share) * slope;
  return (n * dist) / (Math.cos(pitch) + n * Math.sin(pitch));
}
