

































import { mergeMeshes, jointBall } from '../ps1Mesh.mjs';
import { solid, folded, ringX, ringY, cloven } from './solid.mjs';

const TAU = Math.PI * 2;


export const COW_HEIGHT_M = 2.05;








export const ZONES = Object.freeze({
  legs: { lo: 0.0, hi: 0.42 },
  torso: { lo: 0.38, hi: 0.86 },
  udder: { lo: 0.30, hi: 0.58 },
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










function torso(n = 10) {
  const { lo, hi } = ZONES.torso;
  const h = hi - lo;
  const rings = [
    
    [-0.06, 0.080, 0.100, 0.012],   
    [0.00, 0.130, 0.152, 0.010],
    
    
    [0.20, 0.156, 0.196, -0.022, 1.16],   
    [0.44, 0.140, 0.160, -0.058, 0.98],   
    [0.64, 0.146, 0.180, -0.086, 1.04],   
    [0.82, 0.122, 0.174, -0.106, 1.15],   
    
    [0.99, 0.090, 0.116, -0.114],
    [1.07, 0.034, 0.040, -0.108],
  ].map(([t, rx, ry, cx, bone = 1]) => {
    const r = ring(lo + h * t, rx, ry, n, { cx });
    return { ...r, pts: r.pts.map(([x, y, z], j) => (Math.abs(j - n / 2) === 1 ? [cx + (x - cx) * bone, y * bone, z] : [x, y, z])) };
  }).map((r, i, all) => (!i ? folded(r, lo) : i > all.length - 3 ? folded(r, hi) : r));
  return solid(rings, { capFirst: true, capLast: true });
}










function head(n = 8) {
  
  
  
  const neck = solid([
    [0.740, 0.078, 0.086, -0.090, 0.00], [0.850, 0.076, 0.088, -0.056, 0.06], [0.925, 0.046, 0.058, -0.040, 0.12],
  ].map(([z, rx, ry, cx, v]) => { const r = ring(z, rx, ry, 6, { cx }); return { pts: r.pts, uv: r.uv.map(([u]) => [u, v]) }; }), { capFirst: true, capLast: true });
  const face = solid([
    [-0.075, 0.046, 0.066, 0.898, 0.14],   
    [-0.010, 0.066, 0.096, 0.888, 0.28],   
    [0.050, 0.060, 0.080, 0.866, 0.46],
    [0.110, 0.048, 0.056, 0.834, 0.70],    
    [0.162, 0.041, 0.050, 0.804, 1.00],
  ].map(([x, rz, ry, cz, v]) => ringX(x, rz, ry, n, { cz, v })), { capFirst: true, capLast: true });
  const jaw = solid([
    [0.000, 0.024, 0.056, 0.812, 0.30], [0.100, 0.018, 0.042, 0.762, 0.66], [0.186, 0.014, 0.036, 0.724, 0.96], [0.202, 0.007, 0.024, 0.722, 1.00],
  ].map(([x, rz, ry, cz, v]) => ringX(x, rz, ry, 5, { cz, v })), { capLast: true });
  return mergeMeshes([neck, face, jaw]);
}


function snout(n = 8) {
  const nose = solid([
    [0.158, 0.042, 0.051, 0.804, 0.00], [0.196, 0.042, 0.060, 0.790, 0.35], [0.246, 0.037, 0.056, 0.780, 0.65], [0.262, 0.024, 0.040, 0.778, 0.80],
  ].map(([x, rz, ry, cz, v]) => ringX(x, rz, ry, n, { cz, v })), { capFirst: true, capLast: true });
  const holes = [-1, 1].map((s) => solid([
    ringX(0.244, 0.013, 0.015, 4, { cy: s * 0.032, cz: 0.788, v: 0.92 }), ringX(0.266, 0.009, 0.011, 4, { cy: s * 0.029, cz: 0.786, v: 0.96 }),
    ringX(0.2665, 0.001, 0.001, 4, { cy: s * 0.029, cz: 0.786, v: 1.00 }),
  ]));
  return mergeMeshes([nose, ...holes]);
}


function horn(side, n = 3) {
  const { lo, hi } = ZONES.head;
  const h = hi - lo;
  const y = side * 0.070;
  return solid([
    
    
    ring(lo + h * 0.62, 0.024, 0.024, n, { cx: -0.046, cy: y * 0.72 }),
    ring(lo + h * 0.80, 0.018, 0.018, n, { cx: -0.040, cy: y * 1.45 }),
    ring(lo + h * 0.97, 0.009, 0.009, n, { cx: -0.012, cy: y * 1.60 }),
  ], { capFirst: true, capLast: true });
}


function ear(side, n = 4) {
  return solid([
    ringY(side * 0.070, 0.014, 0.018, n, { cx: -0.040, cz: 0.905, v: 0.2 }),
    ringY(side * 0.125, 0.012, 0.034, n, { cx: -0.034, cz: 0.896, v: 0.4 }),
    ringY(side * 0.176, 0.008, 0.012, n, { cx: -0.026, cz: 0.872, v: 0.6 }),
  ], { capFirst: true, capLast: true });
}







function udder(n = 6) {
  const { lo, hi } = ZONES.udder;
  const h = hi - lo;
  const bag = solid([
    
    ring(lo + h * 1.14, 0.050, 0.085, n, { cx: 0.030 }),
    ring(lo + h * 0.95, 0.080, 0.120, n, { cx: 0.095 }),
    ring(lo + h * 0.62, 0.105, 0.150, n, { cx: 0.128 }),
    ring(lo + h * 0.32, 0.108, 0.148, n, { cx: 0.138 }),
    ring(lo + h * 0.10, 0.084, 0.114, n, { cx: 0.138 }),
    ring(lo - h * 0.02, 0.040, 0.058, n, { cx: 0.134 }),
  ], { capFirst: true, capLast: true });
  const teats = [-1, 1].map((t) => solid([
    ring(lo + h * 0.14, 0.032, 0.032, 5, { cx: 0.158, cy: t * 0.062 }),
    ring(lo - 0.014, 0.021, 0.021, 5, { cx: 0.172, cy: t * 0.070 }),
    ring(lo - 0.042, 0.018, 0.018, 5, { cx: 0.177, cy: t * 0.073 }),
    ring(lo - 0.050, 0.008, 0.008, 5, { cx: 0.178, cy: t * 0.074 }),
  ], { capLast: true }));
  return mergeMeshes([bag, ...teats]);
}













const TENTACLE_RINGS = 8;




function tentacleCentre(side, i) {
  const { lo, hi } = ZONES.udder;
  const t = i / (TENTACLE_RINGS - 1);
  return {
    
    z: hi - 0.02 - t * (hi - lo + 0.06),
    r: 0.042 * (1 - t * 0.72),
    
    y: side * (0.150 + Math.sin(t * Math.PI * 0.8) * 0.115),
    x: 0.130 + Math.sin(t * 2.4) * 0.085 + t * 0.055,
  };
}
















export const TENTACLE_SEGMENT_ROWS = Object.freeze([[0, 3], [3, 5], [5, 7]]);

function tentacleSegment(side, seg, n = 4) {
  const [a, b] = TENTACLE_SEGMENT_ROWS[seg];
  const rings = [];
  for (let i = a; i <= b; i += 1) {
    const c = tentacleCentre(side, i);
    rings.push(ring(c.z, c.r, c.r, n, { cx: c.x, cy: c.y }));
  }
  return solid(rings, { capFirst: true, capLast: true });
}




export function tentacleJoints(side) {
  return TENTACLE_SEGMENT_ROWS.map(([a]) => {
    const c = tentacleCentre(side, a);
    return [c.x, c.y, c.z];
  });
}






function leg(side, n = 6) {
  const { lo, hi } = ZONES.legs;
  const y = side * 0.098;
  const rings = [
    folded(ring(hi + 0.100, 0.024, 0.020, n, { cx: -0.030, cy: side * 0.052 }), hi), 
    folded(ring(hi + 0.060, 0.070, 0.054, n, { cx: -0.022, cy: side * 0.070 }), hi),
    ring(hi, 0.096, 0.078, n, { cx: -0.006, cy: side * 0.088 }),                     
    ring(hi - 0.064, 0.086, 0.074, n, { cx: 0.016, cy: y }),
    ring(hi - 0.130, 0.056, 0.058, n, { cx: 0.022, cy: y }),   
    ring(hi - 0.210, 0.040, 0.042, n, { cx: -0.038, cy: y }),  
    ring(lo + 0.118, 0.027, 0.029, n, { cx: -0.008, cy: y }),  
    ring(lo + 0.080, 0.037, 0.038, n, { cx: 0.004, cy: y }),   
    ring(lo + 0.036, 0.031, 0.037, n, { cx: 0.022, cy: y }),
  ];
  const shank = solid(rings, { capFirst: true, capLast: true });
  
  
  return mergeMeshes([shank, cloven({ lo, x: 0.028, y, long: 0.116, wide: 0.094, high: 0.048, dew: 0.062 })]);
}





function tail(n = 3) {
  return solid([
    ring(0.545, 0.026, 0.026, n, { cx: -0.120 }),
    ring(0.465, 0.024, 0.024, n, { cx: -0.180, cy: 0.074 }),
    ring(0.370, 0.018, 0.018, n, { cx: -0.205, cy: 0.150 }),
    ring(0.245, 0.013, 0.013, n, { cx: -0.200, cy: 0.182 }),
    ring(0.195, 0.024, 0.024, n, { cx: -0.198, cy: 0.186 }),
    ring(0.110, 0.006, 0.006, n, { cx: -0.190, cy: 0.180 }),
  ], { capFirst: true, capLast: true });
}


export function buildCow() {
  const { lo, hi } = ZONES.head;
  const eyeZ = lo + (hi - lo) * 0.47;
  const parts = [
    { name: 'torso', zone: 'torso', mesh: torso() },
    { name: 'udder', zone: 'torso', mesh: udder() },
    { name: 'head', zone: 'head', mesh: head() },
    { name: 'snout', zone: 'head', mesh: snout() },
    { name: 'hornL', zone: 'head', mesh: horn(-1) },
    { name: 'hornR', zone: 'head', mesh: horn(+1) },
    { name: 'earL', zone: 'head', mesh: ear(-1) },
    { name: 'earR', zone: 'head', mesh: ear(+1) },
    
    
    
    
    
    
    
    
    
    
    
    
    { name: 'tentacleL', zone: 'tentacles', mesh: tentacleSegment(-1, 0) },
    { name: 'tentacleL1', zone: 'tentacles', mesh: tentacleSegment(-1, 1) },
    { name: 'tentacleL2', zone: 'tentacles', mesh: tentacleSegment(-1, 2) },
    { name: 'tentacleR', zone: 'tentacles', mesh: tentacleSegment(+1, 0) },
    { name: 'tentacleR1', zone: 'tentacles', mesh: tentacleSegment(+1, 1) },
    { name: 'tentacleR2', zone: 'tentacles', mesh: tentacleSegment(+1, 2) },
    { name: 'legL', zone: 'legs', mesh: leg(-1) },
    { name: 'legR', zone: 'legs', mesh: leg(+1) },
    { name: 'tail', zone: 'torso', mesh: tail() },
    
    
    { name: 'eyeL', zone: 'head', mesh: jointBall([0.046, -0.074, eyeZ], 0.024, { sides: 6, axis: [1, 0, 0.3] }) },
    { name: 'eyeR', zone: 'head', mesh: jointBall([0.046, 0.074, eyeZ], 0.024, { sides: 6, axis: [1, 0, 0.3] }) },
  ].filter((p) => p.mesh && p.mesh.indices && p.mesh.indices.length);

  return { parts, tris: parts.reduce((n, p) => n + p.mesh.tris, 0) };
}

export function cowTriangles() {
  return buildCow().tris;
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
