







import * as THREE from 'three';
import { restDoor } from '../../../../web-engine/horror/restArea.js';
import { FADE } from '../../../../web-engine/horror/propFade.js';
import { heap, quadGeo } from './geo.js';
import { pageMap, sheetGeo } from './findPage.js';


export const GOODS_SIGN = Object.freeze({ edge: 0xffe26a, dark: 0.2 });


export const goodsSheet = (goods) => {
  const bolts = goods.some((g) => g.ammo); const aid = goods.some((g) => !g.ammo);
  return bolts && aid ? 'goodsBoth' : bolts ? 'goodsBolts' : 'goodsAid';
};






function hangDoorSign({ group, frame, roof, steel, room, face, paint, edge }) {
  const D = restDoor(room); const S = D.sign;
  const strips = heap(edge); const [a, b] = D.strips;
  for (const q of D.strips) strips.box(q.t, q.h, 0.07, q.x, q.y, q.z);
  strips.box(a.t, 0.07, b.z - a.z + 0.07, a.x, a.y + a.h / 2 + 0.035, D.lamp.z);
  const lit = strips.mesh(); lit.userData.noBake = true; frame.add(lit);
  const sign = new THREE.Group(); group.add(sign);
  const plate = heap(steel); const top = S.y + S.size / 2; const h = Math.max(0.05, roof - top);
  plate.box(S.size + 0.06, S.size + 0.06, 0.05, S.x, S.y, S.z, { tile: 0.4 });
  const faces = heap(paint);
  for (const f of [-1, 1]) {
    plate.box(0.03, h, 0.03, S.x + f * S.size * 0.36, top + h / 2, S.z, { tile: 0.4 });
    faces.put(face(S.size), S.x, S.y, S.z + f * 0.03, { ry: f > 0 ? 0 : Math.PI });
  }
  const said = faces.mesh(); said.userData.noBake = true;
  sign.add(plate.mesh(), said);
  return { mesh: sign, circles: [{ x: S.x, z: S.z, r: S.size / 2 }], base: S.y - S.size / 2, h: roof, near: 2.8, focus: [], fade: { ...FADE, alpha: 0.05 } };
}

const lamp = (extra) => new THREE.MeshBasicMaterial({ fog: false, ...extra });


export const hangRestSign = (at, colour) => hangDoorSign({ ...at, face: (s) => quadGeo(s, s, 1, { stretch: true }), edge: lamp({ color: new THREE.Color(colour) }) });


export function hangGoodsSign(at, goods) {
  const id = goodsSheet(goods); const paint = lamp({ map: pageMap(), alphaTest: 0.5 }); const edge = lamp({ color: GOODS_SIGN.edge });
  return { ...hangDoorSign({ ...at, paint, edge, face: (s) => sheetGeo(id, s / 0.62) }), id, paint, edge };
}

const EDGE = new THREE.Color(GOODS_SIGN.edge);

export function paintGoodsSign(sign, k) {
  const s = GOODS_SIGN.dark + (1 - GOODS_SIGN.dark) * k;
  sign.paint.color.setScalar(s); sign.edge.color.copy(EDGE).multiplyScalar(s);
  for (const q of sign.fadeParts || []) if (q.orig === sign.paint) q.copy.color.setScalar(s);
}
