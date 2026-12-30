





































import { mergeMeshes, jointBall } from '../ps1Mesh.mjs';
import { solid, folded, ringX, ringY, cloven, across as crosswise } from './solid.mjs';

const TAU = Math.PI * 2;


export const PORKER_HEIGHT_M = 1.72;









export const ZONES = Object.freeze({
  legs: { lo: 0.0, hi: 0.44 },
  torso: { lo: 0.40, hi: 0.80 },
  arms: { lo: 0.52, hi: 0.80 },
  head: { lo: 0.80, hi: 1.0 },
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









function torso(n = 9) {
  const { lo, hi } = ZONES.torso;
  const h = hi - lo;
  const rings = [
    
    [-0.07, 0.078, 0.100, 0.018],  
    [0.00, 0.128, 0.158, 0.026],   
    
    
    [0.22, 0.158, 0.190, 0.060],   
    [0.46, 0.146, 0.161, 0.100, 1.08],   
    [0.72, 0.118, 0.169, 0.124, 1.20],   
    [0.94, 0.087, 0.142, 0.139, 1.10],   
    
    
    
    [1.10, 0.062, 0.076, 0.154],
    [1.17, 0.026, 0.034, 0.158],
  
  ].map(([t, rx, ry, cx, bone = 1]) => {
    
    const r = ring(lo + h * t, rx, ry, n, { cx, yaw: Math.PI / n });
    return { ...r, pts: r.pts.map(([x, y, z], j) => (Math.abs(j - (n + 1) / 2) === 1 ? [cx + (x - cx) * bone, y * bone, z] : [x, y, z])) };
  }).map((r, i) => (i ? r : folded(r, lo)));
  
  
  
  
  
  
  
  
  const hide = (r) => {
    const [cx, cz] = [0, 2].map((k) => r.pts.reduce((n, p) => n + p[k], 0) / r.pts.length); const far = Math.max(...r.pts.map((p) => Math.hypot(p[0] - cx, p[2] - cz)));
    return { ...r, uv: r.uv.map(([, v], j) => [0.765 + (0.11 * (r.pts[j][0] - cx) + 0.06 * (r.pts[j][2] - cz)) / far, v]) };
  };
  const yoke = solid([
    
    
    [-0.216, 0.032, 0.036, 0.733], [-0.170, 0.060, 0.067, 0.742], [-0.112, 0.074, 0.079, 0.757],
    [0, 0.098, 0.088, 0.770],
    [0.112, 0.074, 0.079, 0.757], [0.170, 0.060, 0.067, 0.742], [0.216, 0.032, 0.036, 0.733],
  ].map(([y, rx, rz, cz]) => hide(ringY(y, rx, rz, 7, { cx: 0.104, cz, v: 0.76 - Math.abs(y) }))), { capFirst: true, capLast: true });
  
  
  
  const comb = solid([
    [0.862, 0.076, 0.002], [0.842, 0.054, 0.024], [0.815, 0.026, 0.020], [0.775, 0.014, 0.036], [0.725, 0.012, 0.018],
    [0.680, -0.004, 0.036], [0.625, -0.032, 0.016], [0.575, -0.054, 0.028], [0.520, -0.084, 0.001],
  ].map(([z, back, out]) => ({
    pts: [[back - out, 0, z], [back + 0.026, 0.017, z], [back + 0.026, -0.017, z]], uv: [0.57, 0.60, 0.54].map((u) => [u, Math.min(z, 0.86)]),
  })));
  return mergeMeshes([solid(rings, { capFirst: true, capLast: true }), yoke, comb]);
}








function head(n = 6) {
  const { lo, hi } = ZONES.head;
  const h = hi - lo;
  const skull = solid([
    ring(lo, 0.072, 0.082, n, { cx: 0.150 }),            
    ring(lo + h * 0.30, 0.092, 0.100, n, { cx: 0.170 }), 
    ring(lo + h * 0.62, 0.086, 0.092, n, { cx: 0.186 }), 
    ring(lo + h * 0.86, 0.050, 0.060, n, { cx: 0.168 }), 
    ring(lo + h * 0.95, 0.026, 0.032, n, { cx: 0.170 }), 
  ], { capFirst: true, capLast: true });
  
  
  const nose = solid([
    [0.196, 0.046, 0.070, 0.884, 0.88], [0.270, 0.043, 0.056, 0.888, 0.90], [0.346, 0.036, 0.046, 0.894, 0.92],
  ].map(([x, rz, ry, cz, v]) => ringX(x, rz, ry, 7, { cz, v })));   
  const jaw = solid([
    [0.180, 0.024, 0.062, 0.838, 0.84], [0.262, 0.016, 0.042, 0.822, 0.85], [0.322, 0.008, 0.028, 0.818, 0.86],
  ].map(([x, rz, ry, cz, v]) => ringX(x, rz, ry, 5, { cz, v })), { capLast: true });
  
  const brows = [-1, 1].map((s) => rod([[0.256, s * 0.014, 0.938, 0.010], [0.248, s * 0.054, 0.959, 0.019], [0.196, s * 0.092, 0.966, 0.009]], 1.2, 3, (u) => 0.28 + 0.06 * u));   
  return mergeMeshes([skull, nose, jaw, ...brows]);
}


function rod(line, flat = 1, n = 3, page = (u) => u) {
  return solid(line.map(([x, y, z, r], i) => {
    const a = line[Math.max(0, i - 1)]; const b = line[Math.min(line.length - 1, i + 1)];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const m = Math.hypot(...d);
    const q = crosswise([x, y, z], d.map((v) => v / m), r, r * flat, n, z);
    return { ...q, uv: q.uv.map(([u, v]) => [page(u), v]) };
  }), { capFirst: true });
}


function tusk(side) {
  const line = [[0.262, side * 0.040, 0.822, 0.013], [0.286, side * 0.066, 0.842, 0.012], [0.300, side * 0.076, 0.880, 0.009], [0.294, side * 0.070, 0.922, 0.001]];
  return rod(side < 0 ? line : [line[0], line[1], [0.296, side * 0.074, 0.866, 0.008]]);
}


function snout() {
  const disc = solid([
    [0.340, 0.042, 0.052, 0.898, 0.10], [0.372, 0.046, 0.056, 0.902, 0.55], [0.384, 0.038, 0.047, 0.902, 0.80],
  ].map(([x, rz, ry, cz, v]) => ringX(x, rz, ry, 7, { cz, v })), { capLast: true });
  const holes = [-1, 1].map((s) => solid([
    ringX(0.374, 0.018, 0.012, 4, { cy: s * 0.019, cz: 0.903, v: 0.92 }), ringX(0.388, 0.016, 0.010, 4, { cy: s * 0.019, cz: 0.903, v: 1.00 }),
  ], { capLast: true }));
  return mergeMeshes([disc, ...holes]);
}


function ear(side, n = 4) {
  
  return solid([
    ringY(side * 0.050, 0.014, 0.024, n, { cx: 0.150, cz: 0.934, v: 0 }),
    ringY(side * 0.094, 0.012, 0.042, n, { cx: 0.166, cz: 0.946, v: 0.4 }),
    ringY(side * 0.132, 0.008, 0.026, n, { cx: 0.196, cz: 0.918, v: 0.8 }),
    ringY(side * 0.146, 0.003, 0.006, n, { cx: 0.214, cz: 0.888, v: 1 }),
  ], { capFirst: true });
}










function armRings(side, human) {
  const { lo, hi } = ZONES.arms;
  const h = hi - lo;
  
  
  
  
  
  
  
  
  
  
  
  const y = side * (0.245 + human * 0.015);
  const reach = 0.30 + human * 0.09;
  const thick = 1.25 - human * 0.35;
  const at = (t, x, k, r, lean) => ({ z: lo + h * t, x, y: y * k, r, lean });
  const low = Math.atan2(reach * 0.55, h * 0.32); 
  return [
    
    { ...at(1.05, 0.112, 0.74, 0.020, 0), wide: 0.024 },
    
    at(0.98, 0.115, 0.86, 0.041 * thick, 0),   
    at(0.82, 0.146, 0.95, 0.054 * thick, low * 0.3),
    at(0.62, 0.190, 1, 0.040 * thick, low * 0.6),
    
    at(0.46, 0.190 + reach * 0.275, 1.04, 0.036 * thick, low),
    at(0.30, 0.190 + reach * 0.55, 1.08, 0.038 * thick, low),
    at(0.16, 0.190 + reach, 1.12, 0.025 * thick, Math.atan2(reach * 0.45, h * 0.14)),
  ];
}
const ELBOW = 4;


function across({ x, y, z, r, wide = r, lean }, n, k = 1, on = 0) {
  const pts = []; const uv = [];
  const cz = z - Math.cos(lean) * on; const cx = x + Math.sin(lean) * on;
  for (let j = 0; j < n; j += 1) {
    const a = -(j / n) * TAU; const u = Math.cos(a) * r * k;
    pts.push([cx + u * Math.cos(lean), y + Math.sin(a) * wide * k, cz + u * Math.sin(lean)]);
    uv.push([j / n, z]);
  }
  return { pts, uv };
}






function arm(side, human, bone, n = 5) {
  const R = armRings(side, human); const e = R[ELBOW];
  if (bone === 0) {
    return solid([...R.slice(0, ELBOW + 1).map((q) => across(q, n)), across(e, n, 0.68, e.r * 0.82)], { capFirst: true, capLast: true });
  }
  const limb = solid([across(e, n, 0.68, -e.r * 0.82), ...R.slice(ELBOW).map((q) => across(q, n))], { capFirst: true, capLast: true });
  if (!human) {
    
    const h = R[R.length - 1];
    const toes = [-1, 1].map((k) => solid([
      across({ ...h, y: h.y + k * 0.016, r: 0.024 }, 4, 1, -0.012), across({ ...h, y: h.y + k * 0.024, r: 0.022 }, 4, 1, 0.026),
      across({ ...h, y: h.y + k * 0.026, r: 0.007 }, 4, 1, 0.058),
    ].map((r, i) => ({ ...r, uv: r.uv.map(([u, v]) => [u, v - 0.016 - 0.008 * i]) })), { capLast: true }));   
    return mergeMeshes([limb, ...toes]);
  }
  
  
  const w = R[R.length - 1];
  const fingers = [-1, 0, 1].map((k) => solid([
    ring(w.z - 0.003, 0.011, 0.011, 3, { cx: w.x, cy: w.y + k * 0.020 }),
    ring(w.z - 0.031, 0.008, 0.008, 3, { cx: w.x + 0.048, cy: w.y + k * 0.028 }),
  ], { capLast: true }));
  return mergeMeshes([limb, ...fingers]);
}


export function porkerArmJoints(side) {
  const R = armRings(side, side < 0 ? 1 : 0);
  return [R[1], R[ELBOW]].map(({ x, y, z }) => [x, y, z]);
}












function leg(side, n = 6) {
  const { lo, hi } = ZONES.legs;
  const y = side * 0.082;
  const rings = [
    folded(ring(hi + 0.080, 0.022, 0.018, n, { cx: -0.004, cy: side * 0.046 }), hi), 
    folded(ring(hi + 0.046, 0.064, 0.050, n, { cx: 0.002, cy: side * 0.060 }), hi),
    ring(hi - 0.010, 0.086, 0.070, n, { cx: 0.026, cy: side * 0.074 }),              
    ring(hi - 0.070, 0.082, 0.072, n, { cx: 0.028, cy: y }),
    ring(hi - 0.135, 0.056, 0.056, n, { cx: 0.030, cy: y }),  
    ring(hi - 0.215, 0.040, 0.040, n, { cx: -0.020, cy: y }), 
    ring(lo + 0.125, 0.026, 0.027, n, { cx: 0.010, cy: y }),  
    ring(lo + 0.080, 0.036, 0.036, n, { cx: 0.018, cy: y }),  
    ring(lo + 0.036, 0.029, 0.034, n, { cx: 0.034, cy: y }),  
  ];
  const shank = solid(rings, { capLast: true }); 
  return mergeMeshes([shank, cloven({ lo, x: 0.038, y, long: 0.108, wide: 0.084, high: 0.050, dew: 0.060 })]);
}









export function buildPorker() {
  const { lo, hi } = ZONES.head;
  const eyeZ = lo + (hi - lo) * 0.66;
  const parts = [
    { name: 'torso', zone: 'torso', mesh: torso() },
    { name: 'head', zone: 'head', mesh: head() },
    { name: 'earL', zone: 'head', mesh: ear(-1) },
    { name: 'earR', zone: 'head', mesh: ear(+1) },
    
    
    
    { name: 'armL', zone: 'arms', mesh: arm(-1, 1, 0) },
    { name: 'armL1', zone: 'arms', mesh: arm(-1, 1, 1) },
    { name: 'armR', zone: 'arms', mesh: arm(+1, 0, 0) },
    { name: 'armR1', zone: 'arms', mesh: arm(+1, 0, 1) },
    { name: 'legL', zone: 'legs', mesh: leg(-1) },
    { name: 'legR', zone: 'legs', mesh: leg(+1) },
    
    
    
    
    
    
    
    { name: 'eyeL', zone: 'head', mesh: jointBall([0.240, -0.053, eyeZ - 0.005], 0.023, { sides: 4 }) },
    { name: 'eyeR', zone: 'head', mesh: jointBall([0.240, 0.053, eyeZ - 0.005], 0.023, { sides: 4 }) },
    { name: 'tuskL', zone: 'head', mesh: tusk(-1) },
    { name: 'tuskR', zone: 'head', mesh: tusk(+1) },
    
    { name: 'snout', zone: 'head', mesh: snout() },
  ].filter((p) => p.mesh && p.mesh.indices && p.mesh.indices.length);

  return { parts, tris: parts.reduce((n, p) => n + p.mesh.tris, 0) };
}

export function porkerTriangles() {
  return buildPorker().tris;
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
