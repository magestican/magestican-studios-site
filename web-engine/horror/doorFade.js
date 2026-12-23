






import { FADE } from './propFade.js';

export const LEAF_OPEN = 1.745;   
export const POST = Object.freeze({ out: 0.06, r: 0.07 });   


export function doorFade(room, wallH) {
  const { x, z, w } = room.door;
  const near = FADE.nearTall;
  const hinge = { x: x + room.side * 0.05, z: z + w / 2 };
  const leaf = w / 2;
  return {
    leaf: {
      circles: [1, 3, 5].map((k) => ({
        x: hinge.x + room.side * Math.sin(LEAF_OPEN) * leaf * k / 6, z: hinge.z - Math.cos(LEAF_OPEN) * leaf * k / 6, r: leaf / 6,
      })),
      h: wallH - 0.35, near,
    },
    frame: { circles: [-1, 1].map((s) => ({ x, z: z + s * (w / 2 + POST.out), r: POST.r })), h: wallH - 0.3, near },
  };
}






export const PANEL = Object.freeze({ w: 1.5, h: 1.95 });
export function panelFade(gate) {
  const { x, z, nx, nz } = gate;
  return {
    circles: [-1, 0, 1].map((k) => ({ x: x + nz * k * PANEL.w / 3, z: z - nx * k * PANEL.w / 3, r: PANEL.w / 6 })),
    h: PANEL.h, near: FADE.nearTall,
  };
}
