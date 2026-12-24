








export const PLAIN_VIEW = Object.freeze({ near: 10, edge: 0.95 });


export function inPlainView({ dist, out, at, ahead, open }) {
  return (out || dist <= PLAIN_VIEW.near) && ahead
    && Math.abs(at.x) < PLAIN_VIEW.edge && Math.abs(at.y) < PLAIN_VIEW.edge && open();
}


export function countLine(deckNo, hunting, seen) {
  if (hunting) return `DECK ${deckNo} \u00b7 ${hunting} HUNTING`;
  return seen ? `DECK ${deckNo}` : `DECK ${deckNo} \u00b7 CLEAR`;
}





export const AT_HIS_FEET = 3;
export const keysAside = (deckNo, hunting, seen, aimD = null) => (deckNo > 1 && (hunting > 0 || !!seen)) || (aimD !== null && aimD < AT_HIS_FEET);
