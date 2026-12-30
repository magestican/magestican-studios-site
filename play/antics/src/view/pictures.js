


import * as THREE from 'three';

export const LEAF_KINDS = ['bramble', 'rose', 'oak', 'petal', 'mint', 'orange'];
export const SIGNS = ['ant', 'back', 'broom', 'brush', 'care', 'earth', 'garden', 'go', 'hole', 'leaf', 'loud', 'homes', 'mist', 'module', 'pause', 'quiet', 'rest', 'seek', 'shield', 'tank', 'trail', 'whole',
  'blind', 'lamp', 'warm', 'album', 'find_queen', 'find_leaf', 'find_digger', 'find_guard', 'find_wash', 'find_soldier', 'find_walker', 'find_nap', 'dot', 'dab'];
export const PICTURES = ['earth', 'earth-normal', 'sand', 'sand-normal', 'room', 'queen', ...LEAF_KINDS.map((k) => `leaf-${k}`), 'wing-fore', 'wing-hind', 'moth-wing', 'moth-body', ...SIGNS.map((k) => `sign-${k}`)];

export const MEAN = { earth: [0.485, 0.417, 0.327], sand: [0.758, 0.654, 0.487] };

export const urlOf = (name) => new URL(`../../assets/nature/${name}.webp`, import.meta.url).href;
const store = {};

async function drawn(url) {
  for (let n = 0; ; n++) {
    try { return await new Promise((ok, no) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => no(new Error(`no picture at ${url}`)); img.src = url; }); } catch (e) { if (n === 2) throw e; }
    await new Promise((ok) => setTimeout(ok, 400 * (n + 1)));
  }
}

export async function loadPictures(read = drawn) { await Promise.all(PICTURES.map(async (k) => { store[k] = await read(urlOf(k)); })); }
export const picture = (name) => store[name] ?? null;


export function texture(name, { tiled = false, bent = false } = {}) {
  if (!PICTURES.includes(name)) throw new Error(`no picture is called ${name}`);
  const t = new THREE.Texture(picture(name));
  if (tiled) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (!bent) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (t.image) t.needsUpdate = true;
  return t;
}


export function cover(t, w, h, at = [0.5, 0.5]) {
  const own = (t.image?.width || 4) / (t.image?.height || 3), want = w / h;
  t.repeat.set(Math.min(1, want / own), Math.min(1, own / want));
  t.offset.set(...['x', 'y'].map((k, i) => Math.max(0, Math.min(1 - t.repeat[k], at[i] - t.repeat[k] / 2))));
}

export const signUrls = () => Object.fromEntries([...SIGNS.map((k) => [k, k]), ['find_garden', 'garden'], ['find_mine', 'ant']].map(([k, sign]) => [k, `url("${urlOf(`sign-${sign}`)}")`]));
