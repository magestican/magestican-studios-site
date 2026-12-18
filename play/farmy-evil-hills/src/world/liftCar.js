








export const CAR_CELL = 0.35;


export const cellsAlong = (size, cell) => Math.max(1, Math.ceil(size / cell - 1e-9));




export const JAMB = Object.freeze({ width: 0.22, depth: 0.3, z: -0.02 });


export const JAMB_SHOWS = 0.1;
export const CALL_PANEL = Object.freeze({ w: 0.088, h: 0.32, d: 0.04, y: 1.3, button: 0.031 });


export function callPanelAt(carWidth) {
  return {
    x: carWidth / 2 + JAMB_SHOWS / 2,
    y: CALL_PANEL.y,
    z: JAMB.z - JAMB.depth / 2 - CALL_PANEL.d / 2,
  };
}
