






export const ART_VERSION = 'r4';



export const ART_READY = Object.freeze(new Set([
  
  'toy-car', 'rocket', 'dragon-egg', 'crown', 'alarm-clock', 'sailboat', 'diamond', 'kite', 'trumpet', 'train', 'ufo',
  'trophy', 'saxophone',
  
  'piglet', 'puppy', 'kitten', 'teddy', 'owl', 'turtle', 'penguin', 'duck', 'elephant', 'carousel-horse', 'robot',
  'dragon-hatch',
].map((id) => `things/${id}`).concat([
  
  'ladybird', 'snail', 'beetle', 'worm', 'frog', 'caterpillar', 'butterfly', 'mouse', 'cricket', 'crab', 'shrimp',
  'chick', 'lizard', 'fish',
].map((kind) => `critters/${kind}`), [
  
  'places/garden', 'places/attic', 'places/beach', 'places/pond',
])));

export const thingKey = (id) => `things/${id}`;
export const critterKey = (kind) => `critters/${kind}`;

const imgs = new Map();

export function artUrl(key) {
  return new URL(`../assets/${key}/${key.split('/')[1]}.webp?v=${ART_VERSION}`, import.meta.url).href;
}


export function preloadArt() {
  const all = [];
  for (const key of ART_READY) {
    if (imgs.has(key)) continue;
    const im = new Image();
    im.decoding = 'async';
    const p = new Promise((res) => { im.onload = res; im.onerror = res; });
    im.src = artUrl(key);
    imgs.set(key, im);
    all.push(p);
  }
  return Promise.all(all);
}


export function artFor(key) {
  const im = imgs.get(key);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}



export function paintPic(g, pic, cx, cy, size, emojiFont) {
  const im = pic.key ? artFor(pic.key) : null;
  if (im) {
    const k = size / Math.max(im.naturalWidth, im.naturalHeight);
    const w = im.naturalWidth * k;
    const h = im.naturalHeight * k;
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  g.font = `${Math.round(size)}px ${emojiFont}`;
  
  
  g.fillStyle = '#000';
  g.fillText(pic.glyph, cx, cy);
}
