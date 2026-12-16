






export const FINGER_PX = 44; 
const SCREEN_EDGE = 8; 


export function leadPx(bodyR) {
  return FINGER_PX + 2 * bodyR;
}


export function steerPoint(px, py, { touch, bodyR }) {
  return touch ? { x: px, y: py - leadPx(bodyR) } : { x: px, y: py };
}





export function touchReserve({ bottom, screenH, bodyR }) {
  return Math.max(0, leadPx(bodyR) - (screenH - SCREEN_EDGE - bottom));
}
