









export const SUB = Object.freeze({ lines: 2, lineHeight: 1.5, gapPx: 13 });






export function touchBandOf(controls, picture, subPx) {
  if (!controls || !picture || !(controls.height > 0) || !(picture.height > 0)) return null;
  const font = Number.isFinite(subPx) && subPx > 0 ? subPx : 11;
  const room = SUB.lines * font * SUB.lineHeight + SUB.gapPx;
  const band = (picture.bottom - controls.top + room) / picture.height;
  if (!Number.isFinite(band)) return null;
  return Math.max(0, Math.min(1, band));
}
