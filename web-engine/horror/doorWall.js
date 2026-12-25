










export function wallPieces(a, b, openings, least = 0.02) {
  let left = [{ a, b }];
  for (const o of openings) {
    left = left.flatMap((p) => (o.b <= p.a || o.a >= p.b ? [p] : [{ a: p.a, b: Math.min(p.b, o.a) }, { a: Math.max(p.a, o.b), b: p.b }]))
      .filter((p) => p.b - p.a > least);
  }
  return left;
}


export function doorsInWall(level, run, nx, nz) {
  const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0) || 1;
  const dx = (run.x1 - run.x0) / len; const dz = (run.z1 - run.z0) / len;
  const out = [];
  for (const { door } of level.rooms) {
    const rx = door.x - run.x0; const rz = door.z - run.z0;
    if (Math.abs(rx * nx + rz * nz - level.width / 2) > 0.05) continue;
    const u = rx * dx + rz * dz;
    if (u > 0 && u < len) out.push({ a: u - door.w / 2, b: u + door.w / 2 });
  }
  return out;
}
