








export function pillarShaft({ rTop, rBot, height, sides = 10, ring = 0.5, tile = 1.1, foot = 0 }) {
  const rings = Math.max(1, Math.ceil(height / ring));
  const wraps = Math.max(1, Math.round((Math.PI * (rTop + rBot)) / tile));
  const n = sides * rings * 6;
  const position = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  let at = 0;
  const put = (i, j) => {
    const a = (i / sides) * Math.PI * 2;
    const t = foot / height + (1 - foot / height) * (j / rings);
    const r = rBot + (rTop - rBot) * t;
    position.set([Math.sin(a) * r, t * height, Math.cos(a) * r], at * 3);
    normal.set([Math.sin(a), 0, Math.cos(a)], at * 3);
    uv.set([(i / sides) * wraps, (t * height) / tile], at * 2);
    at += 1;
  };
  for (let j = 0; j < rings; j += 1) {
    for (let i = 0; i < sides; i += 1) {
      put(i, j); put(i + 1, j); put(i + 1, j + 1);
      put(i, j); put(i + 1, j + 1); put(i, j + 1);
    }
  }
  return { position, normal, uv };
}
