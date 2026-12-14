













export const SETTLED = Object.freeze(['burrow', 'garden', 'hollow', 'wood', 'spire']);
export const UNSETTLED = Object.freeze(['bridge', 'mire', 'hall', 'edge']);





export const CLEAR = Object.freeze(['burrow', 'garden']);

export const AIR = Object.freeze({
  hollow: { rgb: [57, 80, 85], near: 0.86, far: 0.26, most: 0.42 }, 
  wood: { rgb: [111, 128, 116], near: 0.9, far: 0.5, most: 0.5 }, 
  spire: { rgb: [111, 131, 135], near: 0.9, far: 0.48, most: 0.4 }, 
});

const NONE = Object.freeze({ a: 0, rgb: Object.freeze([0, 0, 0]) });


export function airAt(room, k) {
  const air = AIR[room];
  if (!air) return NONE;
  const t = Math.max(0, Math.min(1, (air.near - k) / (air.near - air.far)));
  const a = t >= 1 ? air.most : air.most * t * t * (3 - 2 * t);
  return { a: +a.toFixed(4), rgb: air.rgb };
}
