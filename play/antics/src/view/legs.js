



let T = null;
export const setLegs = (table) => { T = table; };
export const legs = () => T;


export const stepOn = (gone, size, edge = 0) => (2 * Math.PI * gone) / ((T.stride + (T.edge.stride - T.stride) * edge) * size);


export const OUT = 0.9;


export const stoop = (feet) => Math.max(-0.16, Math.min(0.25, (feet[1] + feet[3]) / 4));

const mix = (out, a, b, f) => { for (let i = 0; i < 5; i++) out[i] = a[i] + (b[i] - a[i]) * f; return out; };
const at = (out, rows, loops, k) => {
  const n = rows.length, u = (loops - Math.floor(loops)) * n, i = Math.floor(u) % n;
  return mix(out, rows[i][k], rows[(i + 1) % n][k], u - Math.floor(u));
};
const row = [0, 0, 0, 0, 0], rim = [0, 0, 0, 0, 0], hand = [0, 0, 0, 0, 0], hold = [0, 0, 0, 0, 0];
const read = (out, set, k, phase, moving, reach, rub, grip) => {
  at(out, set.walk, phase / (2 * Math.PI), k); mix(out, set.stand[k], out, moving);
  if (k < 2 && reach > 0) { at(hand, T.clean, rub, k); at(hold, set.cut, rub, k); mix(out, out, mix(hand, hand, hold, grip), reach); }
  return out;
};



export function poseLeg(q, k, phase, { moving = 1, reach = 0, rub = 0, grip = 0, edge = 0 }) {
  read(row, T, k, phase, moving, reach, rub, grip);
  if (edge > 0) mix(row, row, read(rim, T.edge, k, phase, moving, reach, rub, grip), edge);
  q.set(row[0], row[1], row[2], row[3]).normalize();
  return row[4];
}
