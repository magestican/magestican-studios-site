




import { SCENE, shapeFor } from './roomLife.js';

export const MOST = 0.28;   


export function leanFor(edge, width, height, shape = shapeFor(width, height)) {
  const s = SCENE[shape];
  const at = (lean) => s.table * Math.max(width / s.w, (height * (1 + lean)) / s.h) - height * lean;
  let [lo, hi] = [0, MOST];
  for (let i = 0; i < 24; i += 1) { const mid = (lo + hi) / 2; if (at(mid) > edge) lo = mid; else hi = mid; }
  return lo;
}


export function createPeople(doc, baseUrl) {
  const made = new Map();
  return {
    face(who) {
      if (!made.has(who)) {
        const box = doc.createElement('div');
        box.className = `tr-face ${who}`;
        const im = doc.createElement('img');
        im.src = new URL(`${who}.webp`, baseUrl).href;
        im.alt = '';
        im.width = 512; im.height = 512;
        im.draggable = false;
        box.append(im);
        made.set(who, box);
      }
      return made.get(who);
    },
  };
}
