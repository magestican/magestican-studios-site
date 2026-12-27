





export const MAX_WIDTH_PX = 2800;

export const fitScale = (box, h) => Math.min(box.w, box.h / h);
export const maxScale = (box, h) => Math.max(MAX_WIDTH_PX, fitScale(box, h) * 2);


export function clampCamera(cam, box, h) {
  const s = Math.max(fitScale(box, h), Math.min(maxScale(box, h), cam.s));
  const half = { x: box.w / 2 / s, y: box.h / 2 / s };
  const hold = (v, size, reach) => (size <= reach * 2 ? size / 2 : Math.max(reach, Math.min(size - reach, v)));
  return { x: hold(cam.x, 1, half.x), y: hold(cam.y, h, half.y), s };
}

export const wholePicture = (box, h) => ({ x: 0.5, y: h / 2, s: fitScale(box, h) });

export const toPicture = (cam, box, px, py) => ({ x: cam.x + (px - box.w / 2) / cam.s, y: cam.y + (py - box.h / 2) / cam.s });
export const toScreen = (cam, box, x, y) => ({ x: (x - cam.x) * cam.s + box.w / 2, y: (y - cam.y) * cam.s + box.h / 2 });

export const panBy = (cam, box, h, dx, dy) => clampCamera({ ...cam, x: cam.x - dx / cam.s, y: cam.y - dy / cam.s }, box, h);


export function zoomAt(cam, box, h, factor, px, py) {
  const s = Math.max(fitScale(box, h), Math.min(maxScale(box, h), cam.s * factor));
  const p = toPicture(cam, box, px, py);
  return clampCamera({ x: p.x - (px - box.w / 2) / s, y: p.y - (py - box.h / 2) / s, s }, box, h);
}


export const closeUp = (ring, box, h) => clampCamera({ x: ring.x, y: ring.y, s: Math.min(box.w, box.h) / Math.max(0.24, ring.r * 5) }, box, h);


export function glide(a, b, k) {
  const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  const s = a.s * (b.s / a.s) ** e;
  
  const m = Math.abs(b.s - a.s) < 1e-6 ? e : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s);
  return { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m, s };
}
