




import { PX, RECTS } from './figureRects.js';

export const FIGURES = Object.freeze(Object.keys(RECTS));
export const sheetUrl = (id) => (RECTS[id] ? new URL(`../../art/fighters/${id}/${id}.webp`, import.meta.url).href : null);


export const reachBack = (id, pose) => (RECTS[id]?.[pose] ? RECTS[id][pose][4] / PX : null);


export function figureFor(id, pose, sheet) {
  const r = RECTS[id]?.[pose];
  if (!r || !sheet?.complete || !sheet.naturalWidth) return null;
  const [x, y, w, h, fx, fy] = r;
  return { from: [x, y, w, h], to: [-fx / PX, -fy / PX, w / PX, h / PX] };
}
