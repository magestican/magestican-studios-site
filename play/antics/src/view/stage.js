






export const toStage = (box, x, y) => ({ x: x - box.left, y: y - box.top });

export const boxOnStage = (box, b) => ({ ...toStage(box, b.left, b.top), width: b.width, height: b.height });



export function flight(from, to, tilt = -24) {
  const at = (p, turn) => `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%) ${turn}`, easing = 'ease-in-out';
  return [
    { offset: 0, opacity: 0, transform: at(from, `rotate(${tilt}deg)`), easing },
    { offset: 0.15, opacity: 0.9, transform: at(from, `rotate(${tilt}deg)`), easing },
    { offset: 0.65, opacity: 0.9, transform: at(to, 'rotate(-10deg)'), easing },
    { offset: 0.8, opacity: 0.9, transform: at(to, 'rotate(-10deg)'), easing },
    { offset: 0.95, opacity: 0, transform: at(to, 'rotate(-10deg)'), easing },
    { offset: 1, opacity: 0, transform: at(to, 'rotate(-10deg)') },
  ];
}

export const STICKER = 52; 


export function stickerSpot(it, { w, h, top = 20, bottom = 20 }) {
  const room = STICKER + 6, x0 = room, x1 = w - room, y0 = Math.min(top + room, h / 2), y1 = Math.max(y0, h - bottom - room);
  const keep = (v, a, b) => Math.max(a, Math.min(b, v)), x = keep(it.x, x0, x1), y = keep(it.y, y0, y1), up = it.y - it.ry - room;
  if (up >= y0) return { x, y: Math.min(up, y1) };
  const side = it.x > w / 2 ? -1 : 1, beside = [side, -side].map((s) => it.x + s * (it.rx + room)).find((v) => v >= x0 && v <= x1);
  if (beside !== undefined) return { x: beside, y };
  const under = it.y + it.ry + room;
  return under <= y1 ? { x, y: Math.max(under, y0) } : { x: side < 0 ? x0 : x1, y: y0 }; 
}
