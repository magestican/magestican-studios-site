













export const CAST = Object.freeze({
  pip: 'bristle_pip.webp',
  bo: 'bristle_bo.webp',
  rosa: 'bristle_rosa.webp',
  granny: 'granny_gesso.webp',
  slurpyRed: 'slurpy_red.webp',
  slurpyMint: 'slurpy_mint.webp',
  smudgie: 'smudgie.webp',
});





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
