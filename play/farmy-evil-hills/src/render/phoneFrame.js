














export function touchBandOf(ring, picture) {
  if (!ring || !picture || !(ring.height > 0) || !(picture.height > 0)) return null;
  const band = (picture.bottom - ring.top) / picture.height;
  if (!Number.isFinite(band)) return null;
  return Math.max(0, Math.min(1, band));
}
