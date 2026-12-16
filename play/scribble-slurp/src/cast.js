










import { SLURPY_FRAMES } from './slurpies12.js';




export const CAST = Object.freeze({
  pip: 'bristle_pip.webp',
  bo: 'bristle_bo.webp',
  rosa: 'bristle_rosa.webp',
  granny: 'granny_gesso.webp',
  slurpies: 'slurpies/sheet.webp',
  smudgie: 'smudgie/smudgie.webp',
});






export const SLURPY_SEAT_FRAMES = Object.freeze(['mint', 'red', 'blue', 'yellow', 'brown', 'orange', 'teal', 'pink',
  'green', 'sky', 'lilac', 'purple']);






export function slurpyArt(cast, seats) {
  const sheet = cast.get('slurpies');
  if (!sheet) return null;
  const out = new Map();
  for (const seat of seats) {
    const frame = SLURPY_FRAMES[SLURPY_SEAT_FRAMES[seat]];
    if (!frame) return null;
    out.set(seat, { sheet, frame });
  }
  return out;
}


export function slurpyFrame(seat) {
  return SLURPY_FRAMES[SLURPY_SEAT_FRAMES[seat]] || null;
}





export function loadCast(baseUrl, names, makeImage = () => new Image()) {
  const imgs = new Map();
  const failed = new Set();
  for (const name of names) {
    const file = CAST[name];
    if (!file) throw new Error(`no cast member "${name}"`);
    const img = makeImage();
    img.onerror = () => { failed.add(name); };
    img.src = new URL(file, baseUrl).href;
    imgs.set(name, img);
  }
  return {
    get(name) {
      const img = imgs.get(name);
      if (!img || failed.has(name) || !img.complete || !(img.naturalWidth > 0)) return null;
      return img;
    },
  };
}


export function hideIfBroken(img) {
  const hide = () => { img.hidden = true; };
  img.addEventListener('error', hide);
  if (img.complete && !(img.naturalWidth > 0) && img.getAttribute('src')) hide();
}


export function figureSize(nw, nh, height) {
  if (!(nw > 0) || !(nh > 0)) return { w: 0, h: 0 };
  return { w: (nw / nh) * height, h: height };
}
