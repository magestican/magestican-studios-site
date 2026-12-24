













import { FADE } from '../../../../web-engine/horror/propFade.js';


export const NEAR = 1.4;

export const FREE = Object.freeze({ ...FADE, alpha: 0.5, focusClose: FADE.focus });
const GIRTH = { chicken: 0.25 };
const NONE = Object.freeze([]);





export function markBystanders(birds, held, heightOf) {
  for (const b of birds) {
    const over = b !== held && b.alive;
    b.circles = over ? [{ x: b.x, z: b.z, r: GIRTH[b.kind] ?? 0.45 }] : NONE;
    if (over) { b.h = heightOf(b.kind); b.near = NEAR; b.fade = held ? undefined : FREE; }
  }
  return birds;
}
