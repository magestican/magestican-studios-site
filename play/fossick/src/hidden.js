













const STEPS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const STILL = 0.01;


function still(u, p, i) {
  for (let c = 0; c < 3; c++) {
    const a = u[i * 3 + c];
    if (Math.abs(a) > STILL || Math.abs(a + p[i * 3 + c]) > STILL) return false;
  }
  return true;
}




export function hiddenFaces(block, out, calm = new Uint8Array(block.n), base = null) {
  const { kind, u, p, nx, ny, nz, n } = block;
  for (let i = 0; i < n; i++) calm[i] = kind[i] && still(u, p, i) ? 1 : 0;
  let changed = false;
  for (let i = 0, x = 0, y = 0, z = 0; i < n; i++) {
    let mask = 0;
    if (calm[i]) {
      for (let f = 0; f < 6; f++) {
        const [dx, dy, dz] = STEPS[f], X = x + dx, Y = y + dy, Z = z + dz;
        if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
        if (calm[X + nx * (Y + ny * Z)]) mask |= 1 << f;
      }
    }
    const v = base ? mask + base[i] : mask;
    if (out[i] !== v) { out[i] = v; changed = true; }
    if (++x === nx) { x = 0; if (++y === ny) { y = 0; z++; } }
  }
  return changed;
}
