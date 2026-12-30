



























import { mergeMeshes, jointBall } from '../ps1Mesh.mjs';
import { solid, across } from './solid.mjs';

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








function barrel(n = 12) {
  
  
  
  
  const slices = [
    [-0.452, 0.714, 0.684, 0.698, 0.018],   
    [-0.438, 0.736, 0.632, 0.682, 0.060],
    [-0.412, 0.764, 0.574, 0.666, 0.104],
    [-0.365, 0.793, 0.522, 0.652, 0.140],   
    [-0.28, 0.822, 0.480, 0.645, 0.170],
    [-0.17, 0.830, 0.476, 0.648, 0.171],    
    [-0.04, 0.812, 0.472, 0.640, 0.156],    
    [0.10, 0.792, 0.440, 0.622, 0.161],     
    [0.25, 0.798, 0.412, 0.610, 0.163],     
    [0.37, 0.830, 0.404, 0.604, 0.152],     
    [0.46, 0.848, 0.410, 0.602, 0.138],     
    [0.56, 0.826, 0.434, 0.608, 0.122],
    [0.65, 0.775, 0.474, 0.612, 0.104],     
    [0.70, 0.730, 0.512, 0.612, 0.084],
    [0.735, 0.684, 0.552, 0.614, 0.055],
    [0.750, 0.640, 0.592, 0.616, 0.020],
  ];
  
  return solid(slices.map(([x, top, bottom, cz, ry]) => {
    const pts = []; const uv = [];
    for (let j = 0; j < n; j += 1) {
      const a = -(j / n) * TAU; const up = Math.sin(a);
      pts.push([x, Math.cos(a) * ry, cz + up * (up > 0 ? top - cz : cz - bottom)]);
      uv.push([j / n, (x + 1) / 2]);
    }
    return { pts, uv };
  }), { capFirst: true, capLast: true });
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


export const HORSE_DOCK = Object.freeze([-0.400, 0, (ZONES.barrel.lo + ZONES.barrel.hi) / 2 + 0.085]);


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
    [[hi + 0.20, 0.050, 0.024, x - 0.045, y * 0.66],   
      [hi + 0.13, 0.086, 0.034, x - 0.030, y * 0.84],  
      [hi + 0.08, 0.096, 0.050, x - 0.016, y * 0.92],
      [hi + 0.02, 0.092, 0.070, x], [hi - 0.14, 0.058, 0.058, x + 0.012]],
    [[lo + 0.14, 0.029, 0.031, x]],   
  ] : [
    [[hi + 0.24, 0.060, 0.026, x - 0.010, y * 0.66],   
      [hi + 0.17, 0.100, 0.042, x - 0.010, y * 0.86],
      [hi + 0.11, 0.120, 0.060, x - 0.008, y * 0.94],
      [hi + 0.04, 0.122, 0.080, x - 0.004],            
      [hi - 0.05, 0.094, 0.078, x + 0.018]],
    [[hi - 0.20, 0.060, 0.057, x - 0.004]],     
    [[lo + 0.15, 0.030, 0.032, x - 0.022]],
  ];
  const q = ([z, rx, ry, cx, cy = y], m = n) => ring(z, rx, ry, m, { cx, cy });
  const j = ({ x: cx, z, rx, ry }, k = 1, on = 0, m = n) => ring(z + on * rx, rx * k, ry * k, m, { cx, cy: y });
  
  const round = (o, up, m) => (o.rx > 0.06 ? [j(o, 0.88, up * 0.52, m), j(o, 0.48, up * 0.92, m)] : [j(o, 0.66, up * 0.80, m)]);
  const inner = (i) => ({ ...joint[i], rx: joint[i].rx * (i > 1 ? 0.97 : 0.92), ry: joint[i].ry * (i > 1 ? 0.97 : 0.92) });
  const pieces = between.map((mid, i) => {
    const m = i ? n : n + 3;   
    return solid([
      
      ...(i ? [...round(inner(i), 1, m).reverse(), j(inner(i), 1, 0, m)] : []), ...mid.map((o) => q(o, m)), j(joint[i + 1], 1, 0, m), ...round(joint[i + 1], -1, m),
    ], { capFirst: true, capLast: true });
  });
  
  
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
