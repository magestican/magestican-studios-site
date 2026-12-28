














import { DARK } from '../../../../web-engine/horror/prelightDeck.mjs';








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


export function promptEdgeOf(prompt, picture) {
  if (!prompt || !(prompt.height > 0) || !(picture && picture.width > 0)) return null;
  const edge = (prompt.right - picture.left) / picture.width;
  return edge <= BESIDE ? edge : null;
}






export const WORDS = Object.freeze({ wait: 0.8, half: 0.42 });
export function wordsStep(was, edge, lefts, dt) {
  const t = (was ? was.t : 0) + dt;
  return { t, on: !!(was && was.on) || edge === null || t >= WORDS.wait || Math.min(...lefts) >= edge };
}

export function leftEdge(p, fov, aspect) {
  if (!(p.depth > 0.1)) return 0;
  return (1 + p.x - WORDS.half / (p.depth * Math.tan((fov * Math.PI) / 360) * aspect)) / 2;
}






export const KEY = Object.freeze({ floor: 1.45, max: 2.2 });

export const KEY_PALE = Object.freeze({ floor: 0.95, max: 2.2 });





export const KEY_STRAW = Object.freeze({ floor: 1.7, max: 2.2, chroma: 0.25 });
export const keyFor = (kind) => ({ cow: KEY_PALE, chicken: KEY_STRAW }[kind] || KEY);




export const KEY_FADE = 0.8;   
export const KEY_BLOW = 0.5;


export function keyShare(was, lens, struck, dt) {
  if (lens !== null) return lens;
  const less = Math.max(0, was - dt / KEY_FADE);
  return struck ? Math.max(Math.min(was, KEY_BLOW), less) : less;
}




export const KEY_AIM = Object.freeze({ most: 0.6, near: 3, far: 8, rise: 3 });   


export function aimKey(was, share, d, dt) {
  if (d === null) return share;
  const want = KEY_AIM.most * Math.max(0, Math.min(1, (KEY_AIM.far - d) / (KEY_AIM.far - KEY_AIM.near)));
  return Math.max(share, Math.min(want, was + KEY_AIM.rise * dt));
}






export const MATE_SIGHT = Math.cos(0.35);
export function aimedBy(body, birds) {
  if (!body || !body.aim) return null;
  let best = null;
  for (const b of birds) {
    if (!b.alive || !b.mesh || !b.mesh.visible) continue;
    const dx = b.x - body.x; const dz = b.z - body.z; const d = Math.hypot(dx, dz);
    if (d > KEY_AIM.far || (best && d >= best.d)) continue;
    if (d > 0.3 && (-Math.sin(body.yaw) * dx + Math.cos(body.yaw) * dz) / d < MATE_SIGHT) continue;
    best = { b, d };
  }
  return best;
}









export const ROCK_KEY = Object.freeze({ luma: 1.6, chroma: 0.6 });


export function rockLight(out, field, key = ROCK_KEY) {
  const y = 0.2126 * field[0] + 0.7152 * field[1] + 0.0722 * field[2];
  const on = (c) => key.luma * (y > 1e-4 ? 1 + (c / y - 1) * key.chroma : 1);
  out.x = on(field[0]); out.y = on(field[1]); out.z = on(field[2]);
  return out;
}








export const HOLD = Object.freeze({ lift: 0.5, him: 0.5, lit: 1.05, chroma: 0.5 });
export const darkInHold = (dark, hold) => dark * (1 - HOLD.lift * Math.max(0, Math.min(1, hold || 0)));


export function heldLight(out, hold, dark) {
  const u = Math.max(0, Math.min(1, hold || 0)); const off = Math.max(0, Math.min(1, dark || 0));
  const least = HOLD.lit + (HOLD.him - HOLD.lit) * off; const hue = HOLD.chroma + (1 - HOLD.chroma) * off;
  const lum = 0.2126 * out.x + 0.7152 * out.y + 0.0722 * out.z;
  if (u <= 0 || lum >= least) return out;
  const s = lum > 1e-4 ? least / lum : 0;
  for (const c of ['x', 'y', 'z']) out[c] += ((s ? least + (out[c] * s - least) * hue : least) - out[c]) * u;
  return out;
}






export function grabKeyLight(out, u, key = KEY, dark = 0) {
  const k = Math.max(0, Math.min(1, u || 0));
  if (k <= 0) return out;
  const lum = 0.2126 * out.x + 0.7152 * out.y + 0.0722 * out.z;
  const want = Math.min(key.max, Math.max(lum, key.floor * (1 - (1 - DARK.key) * dark)));
  const s = lum > 1e-4 ? want / lum : 0;
  const hue = key.chroma ?? 1;
  const lifted = [out.x, out.y, out.z].map((v) => (lum > 1e-4 ? want + (v * s - want) * hue : want));
  out.x += (lifted[0] - out.x) * k;
  out.y += (lifted[1] - out.y) * k;
  out.z += (lifted[2] - out.z) * k;
  return out;
}
