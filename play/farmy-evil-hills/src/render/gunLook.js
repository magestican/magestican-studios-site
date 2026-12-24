










export const GUN_PAINT = Object.freeze({
  receiver: 0x8f999d, nose: 0xc6ced0, guard: 0xe2e6e4,
  bottle: 0x9c4326, magazine: 0x6c757a, grip: 0x2a2421, trigger: 0x3a3f42, stock: 0x6c757a, butt: 0x2a2421,
});


export const faceShade = (up) => (up >= 0 ? 0.72 + 0.56 * up : 0.72 + 0.4 * up);


export function gunColours(name, mesh, toRgb) {
  const { r, g, b } = toRgb(GUN_PAINT[name] ?? GUN_PAINT.receiver);
  const p = mesh.positions; const I = mesh.indices;
  const shade = new Array(p.length / 3).fill(faceShade(0));
  for (let i = 0; i < I.length; i += 3) {
    const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
    const u = [0, 1, 2].map((k) => p[c + k] - p[a + k]); const v = [0, 1, 2].map((k) => p[d + k] - p[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const up = n[2] / (Math.hypot(...n) || 1);
    for (const k of [I[i], I[i + 1], I[i + 2]]) shade[k] = faceShade(up);
  }
  return shade.flatMap((s) => [r, g, b].map((x) => Math.min(1, x * s)));
}


export const GUN_FLOOR = 0.62;

export function gunLight(l) {
  const mean = (l.x + l.y + l.z) / 3;
  if (mean < GUN_FLOOR) { const d = GUN_FLOOR - mean; l.x += d; l.y += d; l.z += d; }
  return l;
}
