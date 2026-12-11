








export const STAGE_URL = new URL('../art/cute-sky/stage/stage.webp', import.meta.url).href;

export const GEM_NAMES = ['red', 'blue', 'green', 'gold', 'stone'];



const gemAsset = (name) => (name === 'stone' ? 'stone' : `gem_${name}`);
export const gemUrl = (name) => new URL(`../art/gems/${gemAsset(name)}/${gemAsset(name)}.webp`, import.meta.url).href;




export const MEGA_ART = Object.freeze({
  pal_red: 'mega-r2/bubble_pal_red',
  pal_blue: 'mega/bubble_pal_blue',
  pal_green: 'mega/bubble_pal_green',
  pal_gold: 'mega/bubble_pal_gold',
  star: 'mega-r2/star_mark',
  jar: 'mega-r4/mega_jar',
  sign_breeze: 'mega-r2/sign_breeze',
  sign_tide: 'mega-r2/sign_tide',
  sign_firefly: 'mega-r2/sign_firefly',
  
  sign_shake: 'mega-r3/sign_globe',
  sign_wheel: 'mega-r4/sign_wheel',
});
export const MEGA_NAMES = Object.keys(MEGA_ART);






export const ARENA_ART = Object.freeze({
  cloud: 'arenas-cloud/arena_cloud',
  harbour: 'arenas/arena_harbour',
  grove: 'arenas/arena_grove',
  globe: 'arenas/arena_globe',
  fair: 'arenas/arena_fair',
});

export const arenaUrl = (id) => {
  const path = ARENA_ART[id];
  if (!path) return STAGE_URL;
  const file = path.split('/')[1];
  return new URL(`../art/${path}/${file}.webp`, import.meta.url).href;
};
export const megaUrl = (name) => {
  const path = MEGA_ART[name];
  const file = path.split('/')[1];
  return new URL(`../art/${path}/${file}.webp`, import.meta.url).href;
};
const PAL_COLOUR = { 1: 'red', 2: 'blue', 3: 'green', 4: 'gold' };

export const palArt = (colour) => `pal_${PAL_COLOUR[colour] ?? 'red'}`;

export const twistArt = (kind) => (MEGA_ART[`sign_${kind}`] ? `sign_${kind}` : null);

let picture = null;
const arenas = new Map();
const gems = new Map();
const mega = new Map();

function load(makeImage, url, done) {
  const image = makeImage();
  image.onload = () => done(image);
  image.src = url;
}

export function loadArt(makeImage = () => new Image()) {
  load(makeImage, STAGE_URL, (image) => {
    picture = image;
  });
  for (const id of Object.keys(ARENA_ART)) {
    load(makeImage, arenaUrl(id), (image) => arenas.set(id, image));
  }
  for (const name of GEM_NAMES) {
    load(makeImage, gemUrl(name), (image) => gems.set(name, image));
  }
  for (const name of MEGA_NAMES) {
    load(makeImage, megaUrl(name), (image) => mega.set(name, image));
  }
}


export const stagePicture = (arena) => arenas.get(arena) ?? picture;
export const gemPicture = (name) => gems.get(name) ?? null;
export const megaPicture = (name) => mega.get(name) ?? null;


export function coverCrop(imageW, imageH, boxW, boxH, anchorY = 0.5) {
  const scale = Math.max(boxW / imageW, boxH / imageH);
  const w = boxW / scale;
  const h = boxH / scale;
  return { sx: (imageW - w) / 2, sy: (imageH - h) * anchorY, sw: w, sh: h };
}


export function containBox(imageW, imageH, x, y, size) {
  const scale = size / Math.max(imageW, imageH);
  const w = imageW * scale;
  const h = imageH * scale;
  return { dx: x + (size - w) / 2, dy: y + (size - h) / 2, dw: w, dh: h };
}
