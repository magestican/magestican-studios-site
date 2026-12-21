






















export function hudBandOf(prompt, picture) {
  if (!prompt || !picture || !(prompt.height > 0) || !(picture.height > 0)) return null;
  const band = (picture.bottom - prompt.top) / picture.height;
  if (!Number.isFinite(band)) return null;
  return Math.max(0, Math.min(1, band));
}






export const KEY = Object.freeze({ floor: 1.45, max: 2.2 });





export function grabKeyLight(out, u) {
  const k = Math.max(0, Math.min(1, u || 0));
  if (k <= 0) return out;
  const lum = 0.2126 * out.x + 0.7152 * out.y + 0.0722 * out.z;
  const want = Math.min(KEY.max, Math.max(lum, KEY.floor));
  const s = lum > 1e-4 ? want / lum : 0;
  const lifted = lum > 1e-4 ? [out.x * s, out.y * s, out.z * s] : [want, want, want];
  out.x += (lifted[0] - out.x) * k;
  out.y += (lifted[1] - out.y) * k;
  out.z += (lifted[2] - out.z) * k;
  return out;
}
