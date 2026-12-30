
































import { emptyMesh, mergeMeshes } from '../ps1Mesh.mjs';
import { solid, ringX, folded, across } from './solid.mjs';













export const CHICKEN_HEIGHT_M = 0.72;









export const ZONES = Object.freeze({
  legs: Object.freeze({ lo: 0.03, hi: 0.21 }),
  torso: Object.freeze({ lo: 0.22, hi: 0.74 }),
  head: Object.freeze({ lo: 0.75, hi: 0.99 }),
});

const TAU = Math.PI * 2;













function ring(z, rx, ry, n, { yaw = 0, cx = 0, cy = 0 } = {}) {
  const pts = []; const uv = [];
  for (let j = 0; j < n; j += 1) {
    const a = yaw - (j / n) * TAU;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]);
    uv.push([j / n, z]);
  }
  return { pts, uv };
}










function torso(n = 6) {
  const { lo, hi } = ZONES.torso;
  const h = hi - lo;
  
  const profile = [
    [0.00, 0.110, 0.080, 0.010],
    [0.16, 0.195, 0.150, -0.010],
    [0.38, 0.250, 0.185, -0.035],  
    [0.62, 0.230, 0.170, -0.020],
    [0.82, 0.165, 0.125, 0.020],
    [1.00, 0.095, 0.078, 0.055],   
    [1.035, 0.050, 0.044, 0.050],   
  ];
  
  
  
  
  
  const rings = profile.map(([t, rx, ry, cx]) => ring(lo + t * h, rx, ry, n, { cx })).map((r, i, all) => (i === all.length - 1 ? folded(r, hi) : r));
  return solid(rings, { capFirst: true, capLast: true });
}













const NECK_HEAD_PROFILE = [
  [0.00, 0.085, 0.078, 0.040],
  [0.30, 0.066, 0.060, 0.070],   
  [0.55, 0.070, 0.064, 0.098],   
  [0.66, 0.088, 0.078, 0.112],   
  [0.79, 0.098, 0.088, 0.120],   
  [0.90, 0.086, 0.077, 0.120],
  [0.97, 0.060, 0.052, 0.112],   
  [1.00, 0.026, 0.022, 0.106],
];





const NECK_TOP_ROW = 2;




export const CHICKEN_NECK_TOP_T = NECK_HEAD_PROFILE[NECK_TOP_ROW][0];

function neckHeadRings(rows, n) {
  const { lo, hi } = ZONES.head;
  const h = hi - lo;
  return rows.map(([t, rx, ry, cx]) => ring(lo + t * h, rx, ry, n, { cx }));
}
















function neck(n = 8) {
  return solid(neckHeadRings(NECK_HEAD_PROFILE.slice(0, NECK_TOP_ROW + 1), n), { capFirst: true, capLast: true });
}


function skull(n = 8) {
  const { lo, hi } = ZONES.head; const up = lo + (hi - lo) * 0.83;
  
  const brows = [-1, 1].map((s) => {
    const line = [[0.204, 0.020, 0.006, 0.005], [0.184, 0.059, 0.019, 0.011], [0.138, 0.074, 0.024, 0.005]];   
    return solid(line.map(([x, y, z, r], i) => {
      const a = line[Math.max(0, i - 1)]; const b = line[Math.min(line.length - 1, i + 1)];
      const d = [b[0] - a[0], s * (b[1] - a[1]), b[2] - a[2]]; const m = Math.hypot(...d);
      return across([x, s * y, up + z], d.map((v) => v / m), r, r * 1.5, 4, up + z);
    }), { capFirst: true });
  });
  return mergeMeshes([solid(neckHeadRings(NECK_HEAD_PROFILE.slice(NECK_TOP_ROW), n), { capFirst: true, capLast: true }), ...brows]);
}







function beak() {
  const { lo, hi } = ZONES.head;
  const z = lo + (hi - lo) * 0.80;
  const rings = [   
    ringX(0.186, 0.026, 0.034, 5, { cz: z + 0.004, v: z - 0.02 }),
    ringX(0.222, 0.017, 0.022, 5, { cz: z - 0.002, v: z }),
    ringX(0.250, 0.006, 0.007, 5, { cz: z - 0.026, v: z + 0.02 }),  
  ];
  return solid(rings, { capFirst: true, capLast: true });
}


export function henEye(side) {
  const { lo, hi } = ZONES.head; const t = [0.70, side * 0.70, -0.10]; const m = Math.hypot(...t);
  return { at: [0.172, side * 0.066, lo + (hi - lo) * 0.83], way: t.map((v) => v / m) };
}







function eye(side) {
  const { at, way } = henEye(side); const out = (d) => at.map((v, i) => v + way[i] * d);
  return solid([
    across(out(-0.016), way, 0.024, 0.025, 6, 0), across(out(0.004), way, 0.021, 0.023, 6, 0.30),
    across(out(0.011), way, 0.011, 0.012, 6, 0.66), across(out(0.013), way, 0.003, 0.003, 6, 1),
  ], { capLast: true });
}


function ruff(blades = 9) {
  const z = ZONES.torso.hi; const out = [];
  for (let i = 0; i < blades; i += 1) {
    const a = (i / blades) * TAU; const c = Math.cos(a); const s = Math.sin(a); const long = [0.094, 0.126, 0.080, 0.112, 0.134, 0.086, 0.118, 0.076, 0.104][i % 9];
    const at = (r, h) => [0.050 + c * (0.088 + r), s * (0.074 + r), z + h];
    
    const lean = [c * 0.62, s * 0.62, -0.78]; const m = Math.hypot(...lean); const way = lean.map((v) => v / m);
    out.push(solid([
      across(at(-0.016, 0.012), way, 0.010, 0.030, 3, 0), across(at(long * 0.40, -long * 0.36), way, 0.012, 0.034, 3, 0.5),
      across(at(long * 0.80, -long * 0.80), way, 0.002, 0.003, 3, 1),
    ]));   
  }
  return mergeMeshes(out);
}


function comb() {
  const { hi } = ZONES.head;
  
  
  const points = [[0.158, 0.020, 0.014], [0.122, 0.026, 0.028], [0.082, 0.024, 0.022]].map(([x, r, up]) => solid([
    ring(hi - 0.030, r, 0.013, 3, { cx: x, yaw: Math.PI }), ring(hi + up * 0.35, r * 0.95, 0.010, 3, { cx: x - 0.004, yaw: Math.PI }),
    ring(hi + up, 0.003, 0.003, 3, { cx: x - 0.022, cy: 0.008, yaw: Math.PI }),
  ]));
  const wattles = [-1, 1].map((s) => solid([
    ring(hi - 0.075, 0.009, 0.006, 3, { cx: 0.200, cy: s * 0.016 }), ring(hi - 0.125, 0.016, 0.010, 3, { cx: 0.196, cy: s * 0.022 }),
    ring(hi - 0.145, 0.004, 0.003, 3, { cx: 0.194, cy: s * 0.022 }),
  ]));
  return mergeMeshes([...points, ...wattles]);
}








function leg(side, n = 5) {
  const { lo, hi } = ZONES.legs;
  const y = 0.062;
  
  const mine = (r) => (side > 0 ? r : { ...r, pts: r.pts.map(([a, b, c]) => [a, -b, c]).reverse() });
  const rings = [
    folded(ring(hi + 0.045, 0.040, 0.032, n, { cx: -0.012, cy: y * 0.8 }), hi),   
    ring(hi, 0.060, 0.046, n, { cx: -0.010, cy: y }),        
    ring(hi - 0.045, 0.042, 0.034, n, { cx: 0.002, cy: y }), 
    ring(hi - 0.092, 0.018, 0.017, n, { cx: -0.020, cy: y }),
    ring(lo + 0.020, 0.012, 0.012, n, { cx: 0.010, cy: y }), 
    ring(lo, 0.011, 0.011, n, { cx: 0.020, cy: y }),
  ];
  const shank = solid(rings.map(mine));
  
  
  const toes = [[0.082, 0], [0.066, 0.046], [0.066, -0.046], [-0.042, 0]].map(([x, d]) => solid([
    ringX(0.016, 0.013, 0.011, 3, { cy: y + d * 0.1, cz: lo + 0.013, v: lo + 0.010 }),
    ringX(0.018 + x, 0.005, 0.005, 3, { cy: y + d, cz: lo + 0.005, v: lo }),
  ].map(mine)));
  return mergeMeshes([shank, ...toes]);
}









function wing(side, n = 4) {
  const { lo, hi } = ZONES.torso;
  const h = hi - lo;
  
  
  
  
  
  
  
  
  
  
  
  
  const y = side * 0.240;
  const rings = [
    ring(lo + h * 0.84, 0.020, 0.010, n, { cx: 0.004, cy: y * 0.52 }),   
    ring(lo + h * 0.72, 0.065, 0.030, n, { cx: -0.010, cy: y * 0.82 }),
    ring(lo + h * 0.50, 0.115, 0.038, n, { cx: -0.040, cy: y }),
    ring(lo + h * 0.26, 0.100, 0.030, n, { cx: -0.090, cy: y * 0.99 }),
    ring(lo + h * 0.06, 0.016, 0.010, n, { cx: -0.165, cy: y * 0.86 }),  
  ];
  return solid(rings);
}


function tail(n = 3) {
  const { lo, hi } = ZONES.torso;
  const h = hi - lo;
  
  const quills = [[0, 1.06, -0.315], [-1, 1.00, -0.345], [1, 0.97, -0.335], [-2, 0.86, -0.325], [2, 0.82, -0.330]];
  return mergeMeshes(quills.map(([k, top, x]) => solid([
    ring(lo + h * 0.50, 0.040, 0.040, n, { cx: -0.165, cy: k * 0.022 }),
    ring(lo + h * (0.50 + (top - 0.50) * 0.68), 0.017, 0.037, n, { cx: -0.165 + (x + 0.165) * 0.74, cy: k * 0.050 }),
    ring(lo + h * top, 0.004, 0.010, n, { cx: x, cy: k * 0.068 }),
  ])));
}








export function buildChicken() {
  const parts = [
    { name: 'torso', zone: 'torso', mesh: torso() },
    
    
    
    
    { name: 'neck', zone: 'head', mesh: neck() },
    { name: 'head', zone: 'head', mesh: skull() },
    { name: 'beak', zone: 'head', mesh: beak() },
    { name: 'comb', zone: 'head', mesh: comb() },
    
    
    
    
    
    
    { name: 'legL', zone: 'legs', mesh: leg(-1) },
    { name: 'legR', zone: 'legs', mesh: leg(+1) },
    { name: 'wingL', zone: 'torso', mesh: wing(-1) },
    { name: 'wingR', zone: 'torso', mesh: wing(+1) },
    { name: 'tail', zone: 'torso', mesh: tail() },
    { name: 'ruff', zone: 'torso', mesh: ruff() },
    { name: 'eyeL', zone: 'head', mesh: eye(-1) },
    { name: 'eyeR', zone: 'head', mesh: eye(1) },
  ].filter((p) => p.mesh && p.mesh.indices && p.mesh.indices.length);

  return { parts, tris: parts.reduce((n, p) => n + p.mesh.tris, 0) };
}


export function chickenTriangles() {
  return buildChicken().tris;
}


export function partBounds(mesh) {
  const b = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (let i = 0; i < mesh.positions.length; i += 3) {
    for (let a = 0; a < 3; a += 1) {
      b.min[a] = Math.min(b.min[a], mesh.positions[i + a]);
      b.max[a] = Math.max(b.max[a], mesh.positions[i + a]);
    }
  }
  return b;
}
