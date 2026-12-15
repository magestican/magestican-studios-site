













export const CAST = Object.freeze({
  pip: 'bristle_pip.webp',
  bo: 'bristle_bo.webp',
  rosa: 'bristle_rosa.webp',
  granny: 'granny_gesso.webp',
  slurpyMint: 'slurpy_mint.webp',
  slurpyRed: 'slurpy_red.webp',
  slurpyBlue: 'slurpy_blue.webp',
  slurpyYellow: 'slurpy_yellow.webp',
  slurpyPurple: 'slurpy_purple.webp',
  slurpyOrange: 'slurpy_orange.webp',
  slurpyTeal: 'slurpy_teal.webp',
  slurpyPink: 'slurpy_pink.webp',
  slurpyGreen: 'slurpy_green.webp',
  slurpySky: 'slurpy_sky.webp',
  slurpyLilac: 'slurpy_lilac.webp',
  slurpyBrown: 'slurpy_brown.webp',
  smudgie: 'smudgie/smudgie.webp',
});




export const SLURPY_SEATS = Object.freeze(['slurpyMint', 'slurpyRed', 'slurpyBlue', 'slurpyYellow', 'slurpyPurple',
  'slurpyOrange', 'slurpyTeal', 'slurpyPink', 'slurpyGreen', 'slurpySky', 'slurpyLilac', 'slurpyBrown']);






export function slurpyArt(cast, seats) {
  const out = new Map();
  for (const seat of seats) {
    const name = SLURPY_SEATS[seat];
    const img = name ? cast.get(name) : null;
    if (!img) return null;
    out.set(seat, img);
  }
  return out;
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
