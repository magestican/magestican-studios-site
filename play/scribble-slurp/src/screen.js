







export function screenTransform(dpr, rect) {
  return [dpr, 0, 0, dpr, -rect.left * dpr, -rect.top * dpr];
}


export function shownAt(dpr, rect, x, y) {
  const [a, , , d, e, f] = screenTransform(dpr, rect);
  return { x: rect.left + (a * x + e) / dpr, y: rect.top + (d * y + f) / dpr };
}






export function screenBox(rect) {
  return { w: rect.right, h: rect.bottom, top: Math.max(0, rect.top) };
}
