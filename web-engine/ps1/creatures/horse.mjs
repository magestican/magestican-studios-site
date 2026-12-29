



























import { mergeMeshes, jointBall } from '../ps1Mesh.mjs';
import { solid } from './solid.mjs';

const TAU = Math.PI * 2;








export const HORSE_HEIGHT_M = 2.6;

export const ZONES = Object.freeze({
  legs: { lo: 0.0, hi: 0.50 },
  barrel: { lo: 0.44, hi: 0.76 },
  necks: { lo: 0.70, hi: 1.0 },
});

function ring(z, rx, ry, n, { yaw = 0, cx = 0, cy = 0 } = {}) {
  const pts = []; const uv = [];
  for (let j = 0; j < n; j += 1) {
    const a = yaw - (j / n) * TAU;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]);
    uv.push([j / n, z]);
  }
  return { pts, uv };
}








function barrel(n = 8) {
  const { lo, hi } = ZONES.barrel;
  const mid = (lo + hi) / 2;
  const h = (hi - lo) / 2;
  
  
  
  const slices = [
    [-0.425, h * 0.42, 0.070, mid + 0.030],  
    [-0.37, h * 0.84, 0.128, mid + 0.004],   
    [-0.25, h * 1.05, 0.165, mid - 0.004],   
    [-0.06, h * 1.00, 0.150, mid],
    [0.16, h * 0.98, 0.152, mid + 0.008],    
    [0.42, h * 0.92, 0.140, mid + 0.020],    
    [0.60, h * 0.78, 0.115, mid + 0.038],    
    [0.70, h * 0.60, 0.090, mid + 0.056],
  ];
  const rings = slices.map(([x, rz, ry, cz]) => {
    const pts = []; const uv = [];
    for (let j = 0; j < n; j += 1) {
      const a = -(j / n) * TAU;
      pts.push([x, cz + Math.sin(a) * rz > 0 ? Math.cos(a) * ry : Math.cos(a) * ry, 0]);
      uv.push([j / n, 0]);
    }
    return { pts, uv };
  });
  void rings;
  
  
  
  const real = slices.map(([x, rz, ry, cz]) => {
    const pts = []; const uv = [];
    for (let j = 0; j < n; j += 1) {
      const a = -(j / n) * TAU;
      pts.push([x, Math.cos(a) * ry, cz + Math.sin(a) * rz]);
      uv.push([j / n, (x + 1) / 2]);
    }
    return { pts, uv };
  });
  return solid(real, { capFirst: true, capLast: true });
}







function across(c, t, rh, rw, n, v) {
  
  const m = Math.hypot(t[0], t[1]) || 1;
  const sd = [-t[1] / m, t[0] / m, 0];
  const ov = [t[1] * sd[2] - t[2] * sd[1], t[2] * sd[0] - t[0] * sd[2], t[0] * sd[1] - t[1] * sd[0]];
  const pts = []; const uv = [];
  for (let j = 0; j < n; j += 1) {
    const a = -(j / n) * TAU;
    const p = Math.cos(a) * rw; const q = Math.sin(a) * rh;
    pts.push([c[0] + sd[0] * p + ov[0] * q, c[1] + sd[1] * p + ov[1] * q, c[2] + sd[2] * p + ov[2] * q]);
    uv.push([j / n, v]);
  }
  return { pts, uv };
}






const NECKS = Object.freeze({
  0: { yaw: 0, len: 1.16, size: 1.18, nod: 0.72 },
  [-1]: { yaw: -0.62, len: 1.0, size: 1.06, nod: 0.50 },
  1: { yaw: 0.56, len: 0.86, size: 1.0, nod: 0.95 },
});

const NECK_LINE = Object.freeze([
  [-0.12, -0.05, 0.150, 0.080],
  [0.02, 0.05, 0.128, 0.072],
  [0.11, 0.135, 0.098, 0.058],
  [0.17, 0.200, 0.076, 0.048],
  [0.20, 0.240, 0.060, 0.042],
]);

const HEAD_LINE = Object.freeze([
  [-0.035, 0.040, 0.034, 0.000],
  [0.020, 0.062, 0.050, 0.010],
  [0.075, 0.064, 0.047, 0.012],
  [0.140, 0.041, 0.033, 0.002],
  [0.195, 0.038, 0.035, 0.002],
  [0.232, 0.022, 0.024, 0.006],
]);

function neckFrame(k) {
  const q = NECKS[k];
  const c = Math.cos(q.yaw); const sn = Math.sin(q.yaw);
  const at = (f, h) => [0.62 + c * f * q.len, k * 0.045 + sn * f * q.len, ZONES.necks.lo - 0.04 + h * q.len];
  const poll = at(NECK_LINE[4][0], NECK_LINE[4][1]);
  const t = [c * Math.cos(q.nod), sn * Math.cos(q.nod), -Math.sin(q.nod)];
  const over = [c * Math.sin(q.nod), sn * Math.sin(q.nod), Math.cos(q.nod)];
  const side = [-sn, c, 0];
  
  const head = (a, o, d) => poll.map((p, i) => p + (t[i] * a + over[i] * o + side[i] * d) * q.size);
  return { q, c, sn, at, t, head };
}


function neckDir(i, c, sn) {
  const a = NECK_LINE[Math.max(0, i - 1)]; const b = NECK_LINE[Math.min(NECK_LINE.length - 1, i + 1)];
  const f = b[0] - a[0]; const h = b[1] - a[1]; const m = Math.hypot(f, h);
  return [(c * f) / m, (sn * f) / m, h / m];
}


function neck(k, n = 6) {
  const { q, c, sn, at, t, head } = neckFrame(k);
  const line = NECK_LINE.map(([f, h, rh, rw], i) => across(at(f, h), neckDir(i, c, sn), rh * q.size, rw * q.size, n, i * 0.14));
  const skull = HEAD_LINE.map(([a, rh, rw, drop], i) => across(head(a, -drop, 0), t, rh * q.size, rw * q.size, n, 0.62 + i * 0.076));
  
  
  const ears = [-1, 1].map((e) => {
    const [root, tip] = [head(-0.012, 0.030, e * 0.026), head(-0.098, 0.058, e * 0.050)];
    const d = tip.map((v, i) => v - root[i]); const m = Math.hypot(...d); const way = d.map((v) => v / m);
    const mid = root.map((v, i) => v + d[i] * 0.45);   
    return solid([across(root, way, 0.011 * q.size, 0.013 * q.size, 4, 0.58), across(mid, way, 0.009 * q.size, 0.022 * q.size, 4, 0.54), across(tip, way, 0.002, 0.003, 4, 0.50)], { capFirst: true });
  });
  return mergeMeshes([
    solid(line, { capFirst: true, capLast: true }),
    solid(skull, { capFirst: true, capLast: true }),
    ...ears,
  ]);
}


function mane(k, n = 4) {
  const { q, c, sn, at, t, head } = neckFrame(k);
  const fin = [];
  for (let i = 0; i <= 8; i += 1) {
    const u = 0.6 + (i / 8) * 3.4; const a = Math.min(3, Math.floor(u)); const w = u - a;
    const mix = (j) => NECK_LINE[a][j] + (NECK_LINE[a + 1][j] - NECK_LINE[a][j]) * w;
    const d0 = neckDir(a, c, sn); const d1 = neckDir(a + 1, c, sn);
    const d = d0.map((x, j) => x + (d1[j] - x) * w); const m = Math.hypot(...d);
    const tall = (i % 2 ? 0.044 : 0.022) * q.size; const flat = Math.hypot(d[0], d[1]) / m;
    const o = mix(2) * q.size + tall * 0.35;
    const p = at(mix(0), mix(1));
    fin.push(across([p[0] - (c * d[2] / m) * o, p[1] - (sn * d[2] / m) * o, p[2] + flat * o], d.map((x) => x / m), tall, 0.011 * q.size, n, i / 8));
  }
  const lock = [[-0.03, 0.050, 0.014, 0.022], [0.03, 0.060, 0.012, 0.020], [0.085, 0.056, 0.004, 0.006]]
    .map(([a, o, rh, rw], i) => across(head(a, o, 0), t, rh * q.size, rw * q.size, n, i / 2));
  return mergeMeshes([
    solid(fin, { capFirst: true, capLast: true }),
    solid(lock, { capFirst: true, capLast: true }),
  ]);
}


export function eyePoint(k, side) {
  return neckFrame(k).head(0.040, 0.018, side * 0.044);
}


export const HIND_X = -0.24;






export const HORSE_JOINTS = Object.freeze({
  fore: Object.freeze({ joints: [[0.50, 0.50], [0.488, 0.24], [0.506, 0.085]], toe: [0.568, 0], heel: [0.488, 0] }),
  hind: Object.freeze({ joints: [[HIND_X, 0.50], [-0.20, 0.37], [-0.288, 0.23], [-0.246, 0.085]], toe: [-0.18, 0], heel: [-0.26, 0] }),
});
const legY = (front, side) => side * (front ? 0.108 : 0.126);

export function horseLegPivots() {
  const out = {};
  for (const [end, front] of [['F', true], ['H', false]]) for (const [s, side] of [['L', -1], ['R', 1]]) {
    HORSE_JOINTS[front ? 'fore' : 'hind'].joints.forEach(([x, z], i) => { out[`leg${end}${s}${i || ''}`] = [x, legY(front, side), z]; });
  }
  return out;
}








function leg(front, side, n = 5) {
  const { lo, hi } = ZONES.legs;
  const y = legY(front, side);
  const J = HORSE_JOINTS[front ? 'fore' : 'hind'].joints;
  const x = J[0][0];
  const at = (i, rx, ry) => ({ x: J[i][0], z: J[i][1], rx, ry });
  
  const joint = front ? [null, at(1, 0.044, 0.043), at(2, 0.031, 0.033)]
    : [null, at(1, 0.072, 0.072), at(2, 0.048, 0.046), at(3, 0.031, 0.033)];
  const between = front ? [
    [[hi + 0.15, 0.040, 0.030, x, y * 0.80],    
      [hi + 0.04, 0.086, 0.078, x], [hi - 0.14, 0.058, 0.058, x + 0.012]],
    [[lo + 0.14, 0.029, 0.031, x]],   
  ] : [
    [[hi + 0.18, 0.050, 0.036, x, y * 0.78],    
      [hi + 0.06, 0.104, 0.088, x]],            
    [[hi - 0.20, 0.060, 0.057, x - 0.004]],     
    [[lo + 0.15, 0.030, 0.032, x - 0.022]],
  ];
  const q = ([z, rx, ry, cx, cy = y]) => ring(z, rx, ry, n, { cx, cy });
  const j = ({ x: cx, z, rx, ry }, k = 1, on = 0) => ring(z + on * rx, rx * k, ry * k, n, { cx, cy: y });
  
  const round = (o, up) => (o.rx > 0.06 ? [j(o, 0.88, up * 0.52), j(o, 0.48, up * 0.92)] : [j(o, 0.66, up * 0.80)]);
  const pieces = between.map((mid, i) => solid([
    ...(i ? [...round(joint[i], 1).reverse(), j(joint[i])] : []), ...mid.map(q), j(joint[i + 1]), ...round(joint[i + 1], -1),
  ], { capFirst: true, capLast: true }));
  
  
  const last = joint[joint.length - 1];
  const px = x + (front ? 0.020 : 0.012);
  pieces.push(mergeMeshes([
    solid([j(last, 0.66, 0.80), j(last), q([lo + 0.03, 0.032, 0.036, px])], { capFirst: true, capLast: true }),
    solid([q([lo + 0.030, 0.040, 0.042, px]), q([lo, 0.044, 0.046, px + 0.004])], { capLast: true }),
  ]));
  return pieces;
}


function tail(n = 4) {
  const { lo, hi } = ZONES.barrel;
  const mid = (lo + hi) / 2;
  return solid([
    ring(mid + 0.085, 0.040, 0.034, n, { cx: -0.400 }),
    ring(mid + 0.030, 0.046, 0.044, n, { cx: -0.455 }),
    ring(mid - 0.10, 0.056, 0.058, n, { cx: -0.500 }),
    ring(mid - 0.26, 0.044, 0.046, n, { cx: -0.505 }),
    ring(mid - 0.40, 0.012, 0.014, n, { cx: -0.480 }),
  ].reverse(), { capFirst: true, capLast: true });
}


export function buildHorse() {
  const eyes = [];
  for (const k of [-1, 0, 1]) {
    for (const side of [-1, 1]) {
      eyes.push({
        name: `eye${k === 0 ? 'C' : (k < 0 ? 'L' : 'R')}${side < 0 ? 'a' : 'b'}`,
        zone: 'necks',
        mesh: jointBall(eyePoint(k, side), 0.013, { sides: 5 }),
      });
    }
  }
  const parts = [
    { name: 'barrel', zone: 'barrel', mesh: barrel() },
    
    { name: 'neckL', zone: 'necks', mesh: neck(-1) },
    { name: 'neckC', zone: 'necks', mesh: neck(0) },
    { name: 'neckR', zone: 'necks', mesh: neck(+1) },
    { name: 'maneL', zone: 'necks', mesh: mane(-1) },
    { name: 'maneC', zone: 'necks', mesh: mane(0) },
    { name: 'maneR', zone: 'necks', mesh: mane(+1) },
    ...[['legFL', true, -1], ['legFR', true, +1], ['legHL', false, -1], ['legHR', false, +1]]
      .flatMap(([name, front, side]) => leg(front, side).map((mesh, i) => ({ name: name + (i || ''), zone: 'legs', mesh }))),
    { name: 'tail', zone: 'barrel', mesh: tail() },
    ...eyes,
  ].filter((p) => p.mesh && p.mesh.indices && p.mesh.indices.length);

  return { parts, tris: parts.reduce((n, p) => n + p.mesh.tris, 0) };
}

export function horseTriangles() {
  return buildHorse().tris;
}


export function partBounds(mesh) {
  const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < mesh.positions.length; i += 3) {
    for (let a = 0; a < 3; a += 1) {
      b.min[a] = Math.min(b.min[a], mesh.positions[i + a]);
      b.max[a] = Math.max(b.max[a], mesh.positions[i + a]);
    }
  }
  return b;
}
