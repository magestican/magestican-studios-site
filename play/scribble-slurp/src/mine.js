





export const MINE = Object.freeze({
  halo: '#ffffff',
  rim: '#2b1d12',
  tagFill: '#fffdf7',
  tagText: '#2b1d12',
  label: 'YOU',
  slurpyScale: 1.35,
});


export function slurpyLook(seat, me) {
  return seat === me ? { scale: MINE.slurpyScale, halo: true, tag: true } : { scale: 1, halo: false, tag: false };
}







export function drawOrder(slurpies, me) {
  const rank = (s) => (s.seat === me ? 2 : s.ghost ? 0 : 1);
  return [...slurpies].sort((a, b) => rank(a) - rank(b) || a.y - b.y);
}

const overlaps =(a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;






export function youTabPlace(me, pieces, canvas, tab, gap = 4) {
  const p = pieces[me];
  const cx = p.x + p.w / 2 - tab.w / 2;
  const cy = p.y + p.h / 2 - tab.h / 2;
  const pageTop = Math.min(...pieces.map((q) => q.y));
  const pageBottom = Math.max(...pieces.map((q) => q.y + q.h));
  const near = [
    { side: 'above', x: cx, y: p.y - gap - tab.h, pointTo: null },
    { side: 'below', x: cx, y: p.y + p.h + gap, pointTo: null },
    { side: 'left', x: p.x - gap - tab.w, y: cy, pointTo: null },
    { side: 'right', x: p.x + p.w + gap, y: cy, pointTo: null },
  ];
  const pageLeft = Math.min(...pieces.map((q) => q.x));
  const pageRight = Math.max(...pieces.map((q) => q.x + q.w));
  const far = [
    { side: 'page-top', x: cx, y: pageTop - gap - tab.h, pointTo: { x: p.x + p.w / 2, y: p.y } },
    { side: 'page-bottom', x: cx, y: pageBottom + gap, pointTo: { x: p.x + p.w / 2, y: p.y + p.h } },
    { side: 'page-left', x: pageLeft - gap - tab.w, y: cy, pointTo: { x: p.x, y: p.y + p.h / 2 } },
    { side: 'page-right', x: pageRight + gap, y: cy, pointTo: { x: p.x + p.w, y: p.y + p.h / 2 } },
  ];
  for (const c of [...near, ...far]) {
    const box = { x: c.x, y: c.y, w: tab.w, h: tab.h };
    const onScreen = box.x >= canvas.x && box.y >= canvas.y && box.x + box.w <= canvas.x + canvas.w && box.y + box.h <= canvas.y + canvas.h;
    if (onScreen && !pieces.some((q) => overlaps(box, q))) return c;
  }
  return null;
}
