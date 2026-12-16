







export const GHOST_CONTRAST = 1.6;

const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

function luminance([r, g, b]) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}


export function contrast(a, b) {
  const la = luminance(hexToRgb(a));
  const lb = luminance(hexToRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}


export function over(color, alpha, wall) {
  const c = hexToRgb(color);
  const w = hexToRgb(wall);
  return rgbToHex(c.map((v, i) => v * alpha + w[i] * (1 - alpha)));
}




export function ghostPaint(sky) {
  const darkest = sky.reduce((a, b) => (luminance(hexToRgb(a)) <= luminance(hexToRgb(b)) ? a : b));
  const base = hexToRgb(darkest);
  const target = GHOST_CONTRAST + 0.15;
  for (let k = 1; k <= 100; k++) {
    const color = rgbToHex(base.map((v) => v * (1 - k / 100)));
    if (sky.every((s) => contrast(color, s) >= target)) return { color, alpha: 1 };
  }
  return { color: '#000000', alpha: 1 };
}
