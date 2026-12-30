











import { BODY_UV, frameOf } from '../ps1/ps1Mesh.mjs';


const CM = 1 / 176;

export const HOLD = 5.5;
export const TUBE = 2.2;







const SHAPES = Object.freeze({
  open: {
    palm: [[-1.6, 3.0, -2.8, 2.8], [1.6, 4.1, -2.5, 2.3], [6.8, 4.7, -1.7, 1.5]],
    finger: [[6.2, -0.1], [10.1, 0.5], [12.7, 1.3], [14.6, 2.3]],
    thumb: [[1.4, 2.5, 0.8], [5.0, 5.3, 1.6], [8.4, 6.6, 2.2]],
  },
  half: {
    palm: [[-1.6, 3.0, -2.8, 2.8], [1.6, 4.1, -2.7, 2.1], [6.8, 4.7, -2.3, 1.0]],
    finger: [[6.2, -0.7], [9.9, 0.9], [11.1, 3.4], [10.3, 5.6]],
    thumb: [[1.4, 2.4, 1.0], [4.6, 4.6, 2.7], [7.7, 4.9, 4.2]],
  },
  fist: {
    palm: [[-1.6, 3.0, -2.8, 2.8], [1.4, 4.1, -3.8, 1.2], [6.0, 4.6, -4.8, -2.0]],
    finger: [[6.3, -3.4], [8.9, -0.5], [7.6, 2.8], [5.0, 3.6]],
    thumb: [[1.2, 2.7, 0.2], [2.9, 4.6, 2.9], [6.3, 4.4, 4.7]],
  },
});

const FINGERS = Object.freeze([[3.45, 0.2, 0.94], [1.15, 0.5, 1.04], [-1.15, 0.1, 0.98], [-3.4, -0.7, 0.80]]);

const FINGER_W = Object.freeze([1.28, 1.24, 1.12, 0.86]);
const FINGER_T = Object.freeze([1.25, 1.22, 1.10, 0.84]);
const THUMB_W = Object.freeze([1.8, 1.5, 1.02]);



const STRIP = Object.freeze({ mid: 0.19, edge: [0.35, 0.03] });
const FINGER_V = Object.freeze([0.06, 0.38, 0.68, 0.90]);
const PALM_U = Object.freeze([0.55, 0.65, 0.85, 0.95, 0.85, 0.65]);
const PALM_V = Object.freeze([0.06, 0.40, 0.86]);

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));


function skin(m, rings, uvs, apex, apexUv, heel = null) {
  const base = m.positions.length / 3; const n = rings[0].length;
  const all = [...rings.flat(), apex]; const uv = [...uvs.flat(), apexUv];
  if (heel) { all.push(heel); uv.push(uvs[0][0]); }
  const tris = [];
  for (let r = 0; r + 1 < rings.length; r += 1) {
    for (let j = 0; j < n; j += 1) {
      const a = r * n + j; const b = r * n + ((j + 1) % n); const c = a + n; const d = b + n;
      tris.push([a, b, d], [a, d, c]);
    }
  }
  const last = (rings.length - 1) * n;
  for (let j = 0; j < n; j += 1) tris.push([last + j, last + ((j + 1) % n), n * rings.length]);
  if (heel) for (let j = 0; j < n; j += 1) tris.push([(j + 1) % n, j, n * rings.length + 1]);
  
  let out = 0;
  for (let j = 0; j < n; j += 1) {
    const mid = mul(rings[0].reduce(add), 1 / n); const a = rings[0][j]; const b = rings[0][(j + 1) % n]; const c = rings[1][j];
    out += dot(cross(sub(b, a), sub(c, a)), sub(a, mid));
  }
  const normals = all.map(() => [0, 0, 0]);
  for (const t of tris) {
    
    const [i, j, k] = out > 0 ? t : [t[0], t[2], t[1]];
    m.indices.push(base + i, base + j, base + k); m.tris += 1;
    const f = cross(sub(all[j], all[i]), sub(all[k], all[i]));
    for (const v of [i, j, k]) normals[v] = add(normals[v], f);
  }
  all.forEach((p, i) => { m.positions.push(...p); m.normals.push(...unit(normals[i])); m.uvs.push(...uv[i]); });
}


function digit(m, line, wide, thick, sideHint, at, stripV) {
  const rings = []; const uvs = [];
  line.forEach((p, i) => {
    const dir = unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]));
    const up = unit(cross(sideHint, dir)); const side = cross(dir, up);
    rings.push([add(p, mul(up, thick[i])), add(p, mul(side, wide[i])), sub(p, mul(up, thick[i])), sub(p, mul(side, wide[i]))]);
    const v = stripV[i];
    uvs.push([[STRIP.mid, v], [STRIP.edge[0], v], [STRIP.mid, v], [STRIP.edge[1], v]]);
  });
  const end = line[line.length - 1]; const before = line[line.length - 2];
  const tip = add(end, mul(unit(sub(end, before)), thick[thick.length - 1] * 0.9));
  skin(m, rings.map((r) => r.map(at)), uvs, at(tip), [STRIP.mid, 0.98]);
}


export function xanderHand(o = {}) {
  const { centre = [0, 0, 0], forward = [1, 0, 0], up = [0, 0, 1], side = 1, style = 'half', uv = BODY_UV.hand } = o;
  const S = SHAPES[style] || SHAPES.half; const fr = frameOf(forward, up); const hand = side >= 0 ? 1 : -1;
  const at = ([x, y, z]) => add(centre, add(mul(fr.f, x * CM), add(mul(fr.s, y * hand * CM), mul(fr.u, z * CM))));
  const m = { positions: [], normals: [], uvs: [], indices: [], tris: 0 };
  
  const lead = [0, 0, 1];   
  const rings = S.palm.map(([x, w, back, front], i) => {
    const mid = (back + front) / 2; const k = lead[i] * 0.5;
    return [[x + k, w, mid], [x + k, w * 0.6, back], [x - k, -w * 0.6, back], [x - k * 1.6, -w, mid], [x - k, -w * 0.6, front], [x + k, w * 0.6, front]];
  });
  const [kx, , kb, kf] = S.palm[2];
  skin(m, rings.map((r) => r.map(at)), rings.map((r, i) => r.map((_, j) => [PALM_U[j], PALM_V[i]])), at([kx + 0.8, 0, (kb + kf) / 2]), [0.75, 0.92],
    at([-4.2, 0, 0]));   
  for (const [y, ahead, long] of FINGERS) {
    
    const [k] = S.finger; const shut = style === 'fist'; const l = shut ? 1 : long;
    const line = S.finger.map(([x, z]) => [k[0] + ahead * (shut ? 0.4 : 1) + (x - k[0]) * l, y, k[1] + (z - k[1]) * l]);
    digit(m, line, FINGER_W, FINGER_T, [0, 1, 0], at, FINGER_V);
  }
  digit(m, S.thumb, THUMB_W, THUMB_W, [0.3, -0.5, 0.8], at, [FINGER_V[0], 0.55, FINGER_V[3]]);
  
  for (let i = 0; i < m.uvs.length; i += 2) {
    m.uvs[i] = uv[0] + m.uvs[i] * (uv[2] - uv[0]); m.uvs[i + 1] = uv[1] + m.uvs[i + 1] * (uv[3] - uv[1]);
  }
  return m;
}
