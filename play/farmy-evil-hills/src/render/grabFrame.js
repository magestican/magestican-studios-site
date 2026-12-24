






















export function hudBandOf(prompt, picture) {
  if (!prompt || !picture || !(prompt.height > 0) || !(picture.height > 0)) return null;
  const band = (picture.bottom - prompt.top) / picture.height;
  if (!Number.isFinite(band)) return null;
  return Math.max(0, Math.min(1, band));
}






export const BESIDE = 0.38;
export function grabBandOf(prompt, bar, picture) {
  const under = hudBandOf(prompt, picture);
  if (under == null || !(picture.width > 0)) return under;
  return prompt.right <= picture.left + picture.width * BESIDE ? (hudBandOf(bar, picture) ?? 0) : under;
}






export const KEY = Object.freeze({ floor: 1.45, max: 2.2 });

export const KEY_PALE = Object.freeze({ floor: 0.95, max: 2.2 });
export const keyFor = (kind) => (kind === 'cow' ? KEY_PALE : KEY);




export const KEY_FADE = 0.8;   
export const KEY_BLOW = 0.5;


export function keyShare(was, lens, struck, dt) {
  if (lens !== null) return lens;
  const less = Math.max(0, was - dt / KEY_FADE);
  return struck ? Math.max(Math.min(was, KEY_BLOW), less) : less;
}









export const ROCK_KEY = Object.freeze({ luma: 1.6, chroma: 0.6 });


export function rockLight(out, field, key = ROCK_KEY) {
  const y = 0.2126 * field[0] + 0.7152 * field[1] + 0.0722 * field[2];
  const on = (c) => key.luma * (y > 1e-4 ? 1 + (c / y - 1) * key.chroma : 1);
  out.x = on(field[0]); out.y = on(field[1]); out.z = on(field[2]);
  return out;
}





export function grabKeyLight(out, u, key = KEY) {
  const k = Math.max(0, Math.min(1, u || 0));
  if (k <= 0) return out;
  const lum = 0.2126 * out.x + 0.7152 * out.y + 0.0722 * out.z;
  const want = Math.min(key.max, Math.max(lum, key.floor));
  const s = lum > 1e-4 ? want / lum : 0;
  const lifted = lum > 1e-4 ? [out.x * s, out.y * s, out.z * s] : [want, want, want];
  out.x += (lifted[0] - out.x) * k;
  out.y += (lifted[1] - out.y) * k;
  out.z += (lifted[2] - out.z) * k;
  return out;
}
