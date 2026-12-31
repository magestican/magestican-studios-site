
const bow = (x0, y0, x1, y1, out, n = 14) => Array.from({ length: n + 1 }, (_, i) => {
  const a = -Math.PI / 2 + (i / n) * Math.PI;
  return [x0 + (x1 - x0) * (i / n) + Math.cos(a) * out, (y0 + y1) / 2 + Math.sin(a) * ((y1 - y0) / 2)];
});
const line = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * (i / n), a[1] + (b[1] - a[1]) * (i / n)]);


export const DOTTED = [line([0.08, 0], [0.08, 1]), [...line([0.08, 0], [0.28, 0], 3), ...bow(0.28, 0, 0.3, 0.47, 0.27), ...line([0.3, 0.47], [0.1, 0.47], 3),
  ...line([0.1, 0.47], [0.3, 0.47], 3), ...bow(0.3, 0.47, 0.28, 1, 0.36), ...line([0.28, 1], [0.08, 1], 3)]];
export const RATIO = 0.66; 


export function ours(n = 0) {
  const s = [[0.02, 0.05, 1.12, 0.9], [0.16, -0.03, 0.72, 1.3], [-0.12, 0.1, 1.3, 1.02]][n % 3];
  const shake = (i) => Math.sin(i * 1.7 + n) * 0.012 + Math.sin(i * 0.6 + n * 2) * 0.018;
  return DOTTED.map((st, k) => st.map(([x, y], i) => [
    x * (y < 0.47 ? s[2] : s[3]) + s[0] * (1 - y) + shake(i + k * 9), y + (k ? s[1] * (1 - y) : 0) + shake(i * 1.3 + 4)]));
}
