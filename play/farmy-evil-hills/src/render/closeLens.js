











import { FADE } from '../../../../web-engine/horror/propFade.js';


export const HEAD = Object.freeze({ r: 0.1, h: 1.9 });





const GONE = Object.freeze({ ...FADE, alpha: 0, near: 0.42, back: 14 });


export const createHead = (mesh) => ({ mesh, circles: [{ x: 0, z: 0, r: HEAD.r }], h: HEAD.h, focus: [], fade: GONE });


export function headAt(head, him) {
  head.circles[0].x = him ? him.x : Infinity; head.circles[0].z = him ? him.z : Infinity;
  return head;
}





export function baldCount(geometry) {
  const hair = (geometry.userData.parts || []).find((p) => p.name === 'hair');
  const index = geometry.index && geometry.index.array;
  if (!hair || !index) return Infinity;
  if (geometry.userData.bald === undefined) {
    const at = index.findIndex((v) => v >= hair.start);
    geometry.userData.bald = at < 0 ? Infinity : at;
  }
  return geometry.userData.bald;
}


export function hairWithHead(body, head) {
  const before = body.onBeforeRender; const after = body.onAfterRender;
  body.onBeforeRender = function draw(r, s, c, geometry, ...rest) {
    if ((head.alpha ?? 1) < 0.5) geometry.setDrawRange(0, baldCount(geometry));
    before.call(this, r, s, c, geometry, ...rest);
  };
  body.onAfterRender = function drawn(r, s, c, geometry, ...rest) {
    geometry.setDrawRange(0, Infinity);
    after.call(this, r, s, c, geometry, ...rest);
  };
}


export const sightOf = (him, aiming, spot) => (aiming && spot ? [him, spot] : him);
