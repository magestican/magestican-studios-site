


import * as THREE from 'three';
import { dugParts, heapAt, lowPlants, mirrored, MODULE, openness, roots } from '../sim/home.js';
import { LAID } from '../sim/colony.js';
import { BUSH } from '../sim/species.js';
import { CRUMB, places, TrashHeaps } from './heaps.js';
import { GLASS, groundAt, heapWidth, holeAt, inHole, moundOf, shaftArch, shaftRoof } from './layout.js';
import { clip, near, soilGrid, soilKey } from './soil.js';
import { crossings, going, solid, strands } from './strands.js';
import { Garden } from './garden.js';
import { goesAlone, manyShadows, send, thinsAlone } from './cost.js';
import { babyAt, hides, passer } from './before.js';
import { crumb, fit, plantOf, screw, stone, tableTop } from './models.js';
import { MEAN, texture } from './pictures.js';
import { col as ink, hash, merge, noise, paint, rod, streaks } from './standins.js';

const { w: W, h: H, air: AIR } = MODULE;
const CRUMBS = 260; 
const TILE = 12, SAND = 10; 
const EARTH = GLASS - 0.12; 
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);





const LOAM = ink('#6e4a31'), CLAY = ink('#a2663e'), DEEP = ink('#875438'), WALL = ink('#ecc793'), CAVE = ink('#f8deb2'), SHADE = ink('#cfa270'), HOLLOW = ink('#d6ac79'); 
const ROOTS = ['#8d6b45', '#a27f56', '#7f5e3c', '#96754d', '#6f5233', '#b08c62', '#86643f', '#9c7a50'];


export const wallPaint = (to, x, y, z, up) => to.copy(CAVE).lerp(WALL, 0.35 + 0.65 * noise(x * 1.3 + z * 0.7, y * 1.3)).lerp(SHADE, clamp(-up, 0, 1) * 0.6);


export function rootTube(line, hex) {
  const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(p.x, p.y, p.z))), long = curve.getLength(), rings = Math.min(48, Math.max(8, Math.round(long / 0.3))), round = line.some((p) => (p.w ?? 0) > 0.3) ? 10 : line[0].r > 0.11 ? 8 : 5;
  const geo = new THREE.TubeGeometry(curve, rings, 1, round), at = geo.attributes.position, c = new THREE.Vector3(), place = geo.attributes.uv, bark = ink(hex), shade = new THREE.Color(), soil = new THREE.Color(), colour = new Float32Array(at.count * 3), core = new Float32Array(at.count * 3); 
  for (let i = 0; i <= rings; i++) {
    const t = curve.getUtoTmapping(i / rings), f = t * (line.length - 1), a = Math.min(line.length - 2, Math.floor(f)), of = (k) => k(line[a]) + (k(line[a + 1]) - k(line[a])) * (f - a), r = of((p) => p.r), w = of((p) => p.w ?? p.r), dust = of((p) => p.dust ?? 0);
    curve.getPoint(t, c);
    for (let j = i * (round + 1); j < (i + 1) * (round + 1); j++) {
      const x = at.getX(j) - c.x, y = at.getY(j) - c.y, z = at.getZ(j) - c.z, lump = dust * (0.04 + 0.16 * noise((c.x + x) * 2.3 + z, (c.y + y) * 2.3 - z) + 0.12 * noise((c.x + x) * 5 - z * 3, (c.y + y) * 5 + z * 4));
      c.toArray(core, j * 3); at.setXYZ(j, c.x + x * (r + lump), c.y + y * (r + lump), c.z + z * (w + lump + 1.6 * r * dust * dust)); 
      place.setXY(j, (long * i) / rings / TILE, ((j - i * (round + 1)) / round) * (3 * (r + w) / TILE)); 
      shade.copy(bark).lerp(wallPaint(soil, at.getX(j), at.getY(j), at.getZ(j), y).multiplyScalar(LEVEL), Math.min(1, dust * 2.4)).toArray(colour, j * 3);
    }
  }
  geo.computeVertexNormals(); const n = geo.attributes.normal; 
  for (let i = 0; i <= rings; i++) { 
    const a = i * (round + 1), b = a + round, v = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(...v) || 1;
    for (const j of [a, b]) n.setXYZ(j, v[0] / l, v[1] / l, v[2] / l);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3)); geo.setAttribute('core', new THREE.BufferAttribute(core, 3));
  return geo;
}


const LEVEL = 0.65;
const level = (mean, to = LEVEL) => new THREE.Color(...mean.map((v) => to / v));
const tmp = new THREE.Color();
function earthColour(x, y, open) { 
  const wave = (noise(x * 0.09 + 5, y * 0.12) - 0.5) * 5, d = -y + wave;
  tmp.copy(LOAM).lerp(CLAY, clamp((d - 1.5) / 4, 0, 1)).lerp(DEEP, clamp(0.5 + 0.5 * Math.sin(d * 0.24 - 1.5), 0, 1) * 0.55);
  return tmp.lerp(WALL, 0.55 * clamp(1 - open / 0.55, 0, 1)).multiplyScalar(0.9 + noise(x * 1.1, y * 1.1) * 0.35);
}

class Builder { 
  p = []; n = []; c = []; uv = []; i = [];
  add(x, y, z, nx, ny, nz, colour, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(colour.r, colour.g, colour.b); this.uv.push(u / TILE, v / TILE); return this.p.length / 3 - 1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, a, k] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    g.setIndex(this.i);
    return g;
  }
}

const LID = 0.12; 

export function soilGeometry(colN, row, parts, ends) {
  const f = (x, y) => openness(x, y, parts), { pts, tris, rim } = soilGrid(colN, row, f), b = new Builder();
  const front = pts.map(([x, y]) => b.add(x, y, EARTH, 0, 0, 1, earthColour(x, y, f(x, y)), x, y));
  const back = pts.map(([x, y]) => b.add(x, y, -EARTH, 0, 0, -1, earthColour(x, y, f(x, y)), -x, y));
  for (let k = 0; k < tris.length; k += 3) { b.i.push(front[tris[k]], front[tris[k + 1]], front[tris[k + 2]], back[tris[k]], back[tris[k + 2]], back[tris[k + 1]]); }
  const RINGS = [1, 0.62, 0.2, -0.2, -0.62, -1], ring = new Map();
  
  
  const wall = (k, flat) => {
    const key = flat ? k : -1 - k;
    if (ring.has(key)) return ring.get(key);
    const [x, y] = pts[k], e = 0.1; let nx = f(x - e, y) - f(x + e, y), ny = f(x, y - e) - f(x, y + e); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const out = RINGS.map((r) => {
      const z = r * EARTH, bump = Math.abs(r) === 1 ? 0 : noise(x * 0.8 + z, y * 0.8 - z) * 0.22; 
      return b.add(x - nx * bump, y - ny * bump, z, nx, ny, 0, wallPaint(tmp, x, y, z, ny), flat ? x : y, z); 
    });
    ring.set(key, out);
    return out;
  };
  for (const [i, j] of rim) { const flat = Math.abs(pts[i][0] - pts[j][0]) >= Math.abs(pts[i][1] - pts[j][1]), A = wall(i, flat), B = wall(j, flat); for (let k = 0; k + 1 < A.length; k++) b.i.push(A[k], A[k + 1], B[k], B[k], A[k + 1], B[k + 1]); }
  
  if (!row) for (let x = (colN - 0.5) * W, last = null; x <= (colN + 0.5) * W + 1e-6; x += 0.25) {
    if (f(x, -LID) < 0.05) { last = null; continue; }
    const c = earthColour(x, -LID, f(x, -LID)), now = [EARTH, -EARTH].map((z) => b.add(x, -LID, z, 0, 1, 0, c, x, z));
    if (last) b.i.push(last[0], now[0], last[1], last[1], now[0], now[1]);
    last = now;
  }
  for (const side of ends) {
    const x = (colN + side / 2) * W - side * 0.12, N = 18, lo = -(row + 1) * H;
    for (let k = 0; k <= N; k++) { const y = lo + (H * k) / N; for (const z of [EARTH, -EARTH]) b.add(x, y, z, side, 0, 0, earthColour(x + z, y, 9), y, z + 40); }
    const s = b.p.length / 3 - 2 * (N + 1);
    for (let k = 0; k < N; k++) { const a = s + k * 2, q = side > 0 ? [a, a + 1, a + 2, a + 2, a + 1, a + 3] : [a, a + 2, a + 1, a + 2, a + 3, a + 1]; b.i.push(...q); }
  }
  return b.geometry();
}



export function groundGeometry(home, colN, parts) {
  const mouth = home.mouths.find((m) => m.col === colN), mid = holeAt(mouth), b = new Builder(), w = new Builder(), deep = 0.65;
  const { pts, tris, rim } = clip(W * 2, 20, (colN - 0.5) * W, -5, 0.5, (x, z) => inHole(mouth, x, z));
  const sand = ink('#e4c48d'), damp = ink('#b98d58'), moss = ink('#7f9a45'), crumb = ink('#c08a55');
  const y = (x, z) => groundAt(home, x, z) + (noise(x * 1.3, z * 1.3) - 0.6) * 0.12;
  for (const [x, z] of pts) {
    const e = 0.2, heap = groundAt(home, x, z), nx = y(x - e, z) - y(x + e, z), nz = y(x, z - e) - y(x, z + e), l = Math.hypot(nx, 2 * e, nz), g = noise(x * 0.35, z * 0.5);
    tmp.copy(sand).lerp(damp, g * 0.8).lerp(moss, clamp((g - 0.62) * 4 + (Math.abs(z) - 3.6) * 0.5, 0, 0.85) * (heap > 0.05 ? 0 : 1)).lerp(crumb, clamp(heap * 3, 0, 0.8) * hash(x, z)).multiplyScalar(0.9 + hash(x, z) * 0.18);
    b.add(x, y(x, z), z * 0.976, nx / l, (2 * e) / l, nz / l, tmp, x, z);
  }
  for (let k = 0; k < tris.length; k += 3) b.i.push(tris[k], tris[k + 2], tris[k + 1]);
  const strip = (rows, light, to = b, laid = (x, h) => [x, h]) => { 
    const s0 = to.p.length / 3;
    rows.forEach((row, n) => { const [nx, nz] = light(n); for (const [x, h, z, c, own] of row) to.add(x, h, z, nx, 0, nz, c, ...(own ?? laid(x, h, z))); });
    for (let k = 0; k + 1 < rows.length; k++) { const s = s0 + 2 * k; to.i.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); }
  };
  const at = (k) => [b.p[k * 3], b.p[k * 3 + 1], b.p[k * 3 + 2]], shade = (x, h, z, k) => earthColour(x + z, Math.min(-0.2, h), 9).clone().multiplyScalar(k);
  
  
  
  const LIP = 2, RINGS = [[0, 0.95], [deep * 0.4, 0.8], [deep, 1]], BELL = [0.3, 0.65, 1], BACK = EARTH - 0.03, FALL = 2.4, round = (z) => { const t = clamp((Math.abs(z) / EARTH + 0.85) / 1.6, 0, 1); return t * t * (3 - 2 * t); }; 
  const far = (x, h) => HOLLOW.clone().multiplyScalar(patchy(x, h)), beside = (x, h, z) => wallPaint(new THREE.Color(), x, h, z, 0).multiplyScalar(1 / FAR);
  const wall = ([x, h, z], n) => {
    const s = Math.sign(z) || 1, lip = h - deep, u = mid + 2.4 * (Math.PI / 2 - Math.abs(Math.atan2(z, x - mid)));
    if (n <= LIP) { const [low, k] = RINGS[n], y = h - low; return [x, y, z, beside(x, y, z).lerp(far(x, y), round(z)).multiplyScalar(k < 1 ? k * (0.9 + noise(x * 2 + z * 2, y * 2) * 0.2) : 1), [u, y]]; }
    const t = BELL[n - LIP - 1], q = z + (s * BACK - z) * t, y = lip - (FALL + noise(x * 1.7, s * 3) * 0.4) * Math.min(1, Math.abs(z) / 2.15) * t ** 1.4;
    return [x, y, q, beside(x, y, q).lerp(far(x, y), round(q)), [u + (x - u) * t, y]];
  };
  for (const [i, j] of rim) {
    let P = at(i), Q = at(j);
    const mx = mid - (P[0] + Q[0]) / 2, mz = -(P[2] + Q[2]) / 2, l = Math.hypot(mx, mz) || 1;
    if (-(Q[2] - P[2]) * mx + (Q[0] - P[0]) * mz < 0) [P, Q] = [Q, P];
    const light = (n) => { const t = n > LIP ? 1 : (n / LIP) * round(mz), x = (mx / l) * (1 - t), z = (mz / l) * (1 - t) + Math.sign(mz) * t, d = Math.hypot(x, z) || 1; return [x / d, z / d]; };
    const rows = (from, to) => strip(Array.from({ length: to - from + 1 }, (_, n) => [wall(P, from + n), wall(Q, from + n)]), (n) => light(from + n), w);
    rows(0, LIP); if (P[2] * Q[2] > 0 && Math.abs(P[0] - Q[0]) > 0.05) rows(LIP, LIP + BELL.length); 
  }
  
  const row = (z) => pts.map((p, k) => [p, k]).filter(([p]) => p[1] === z).sort((p, q) => p[0][0] - q[0][0]).map(([, k]) => k), ROWS = 4;
  const arch = shaftArch(home, mouth, parts), corner = ([x, h, z], n) => {
    const roof = arch(x), low = Math.min(h, roof), y = h + ((low - h) * n) / ROWS;
    return [x, y, z, roof && n === ROWS ? WALL.clone().multiplyScalar(0.85) : shade(x, y - 0.6 * hash(x, n), z, n ? 0.95 + 0.25 * hash(x * 3, n) : 1.35)];
  };
  
  const INWARD = [0, 0.25, 0.5, 0.75, 1], vault = ([x, , z], t) => { const q = z * (1 - t * 0.56), h = shaftRoof(home, arch, x, q, t); return [x, h, q, HOLLOW.clone().multiplyScalar(0.8 + 0.2 * t)]; };
  const edge = (i, j, nz) => {
    const P = at(i), Q = at(j);
    strip(Array.from({ length: ROWS + 1 }, (_, n) => [corner(P, n), corner(Q, n)]), () => [0, nz]);
    if (!arch(P[0]) && !arch(Q[0])) strip([0, -LID - 0.03].map((low) => [Q, P].map(([x, h, z]) => [x, Math.min(h, 0) + low, z * 0.992, shade(x, -0.2, z, 1 / FAR)])), () => [0, -nz], w); 
    if (arch(P[0]) || arch(Q[0])) strip(INWARD.map((t) => [vault(P, t), vault(Q, t)]), () => [0, nz], w, (x, h, z) => [x, z]);
  };
  const f = row(5), g = row(-5);
  for (let k = 0; k + 1 < f.length; k++) edge(f[k], f[k + 1], 1);
  for (let k = 0; k + 1 < g.length; k++) edge(g[k + 1], g[k], -1);
  return [b.geometry(), w.geometry()];
}


export const CLEAR = { at: { value: new THREE.Vector4() }, size: { value: 0 }, ground: { value: 0 }, hole: { value: 1 } };



export const coneFor = (v) => CLEAR.size.value * (v.whole.value > 0.3 ? 1.35 : 1);

export function fade(v, hit, dt) {
  v.whole.value += ((hit ? 1 : 0) - v.whole.value) * Math.min(1, dt * 6); if (!hit && v.whole.value < 0.02) v.whole.value = 0;
  for (const o of v.all) o.castShadow = v.whole.value < 0.5;
}


export function inCone(p, lens, at = CLEAR.at.value, size = CLEAR.size.value) {
  const to = [lens.x - at.x, lens.y - at.y, lens.z - at.z], far = Math.hypot(...to), d = [p.x - at.x, p.y - at.y, p.z - at.z];
  const along = d.reduce((s, v, i) => s + (v * to[i]) / far, 0);
  return size > 0 && along > size * 0.35 && along < far && Math.hypot(...d.map((v, i) => v - (to[i] / far) * along)) < size * (1 - along / far);
}
const NONE = { value: 0 }; 
const FEET = 'vClear.y > uClearAt.w', VAULT = 'abs(vClear.z) > 2.1'; 
const BIT = `(${FEET})`; 
const CLEAN = [BIT];


function wholeRoots(mat) {
  mat.customProgramCacheKey = () => 'whole roots';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 core; attribute float gone;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = mix(transformed, core, gone);');
  };
  return mat;
}
export function seeThrough(mat, size = CLEAR.size, where = 'true', whole = NONE) {
  if (whole !== NONE) where = 'false'; 
  mat.customProgramCacheKey = () => `clear ${where}`; 

  mat.onBeforeCompile = (s) => {
    s.uniforms.uClearAt = CLEAR.at; s.uniforms.uClearSize = size; s.uniforms.uWhole = whole;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vClear;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 clearAt = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nclearAt = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); // a crumb goes whole, by its middle\n#endif\nvClear = (modelMatrix * clearAt).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vClear; uniform vec4 uClearAt; uniform float uClearSize, uWhole;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (uWhole > grain) discard;
      if (uClearSize > 0.0 && ${where}) {
        vec3 toLens = cameraPosition - uClearAt.xyz; float far = length(toLens); toLens /= far;
        float along = dot(vClear - uClearAt.xyz, toLens), wide = uClearSize * (1.0 - along / far);
        float off = length(vClear - uClearAt.xyz - toLens * along) / max(wide, 0.001);
        if (along > uClearSize * (uClearAt.w < 0.0 ? 0.1 : 0.35) && ${CLEAN.includes(where) ? 'off < 0.96' : 'smoothstep(0.92, 1.0, off) * 1.02 <= grain + 0.01'}) discard;
      }`);
  };
  return mat;
}

const DIM = 0.78; 




export function darkHole(mat, calm = 1, to = LEVEL) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? '';
  mat.customProgramCacheKey = () => `hole ${key} ${calm} ${to}`;
  mat.onBeforeCompile = (s, r) => {
    before?.call(mat, s, r);
    s.uniforms.uHole = CLEAR.hole;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDeep;').replace('#include <project_vertex>', '#include <project_vertex>\nvDeep = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDeep; uniform float uHole;').replace('#include <color_fragment>', `${calm < 1 ? `diffuseColor.rgb = mix(vec3(${to.toFixed(2)}), diffuseColor.rgb, ${calm.toFixed(2)});` : ''}
      #include <color_fragment>
      diffuseColor.rgb *= mix(1.0, ${DIM.toFixed(2)}, clamp(0.5 - 0.5 * clamp(cameraPosition.z / 20.0, -1.0, 1.0) * vDeep.z / ${EARTH.toFixed(2)}, 0.0, 1.0));
      if (cameraPosition.y > 0.0 && vDeep.y < 0.0) {
        float pane = sign(cameraPosition.z) * ${EARTH.toFixed(2)}, came = mix(cameraPosition.y, vDeep.y, (cameraPosition.z - pane) / (cameraPosition.z - vDeep.z)); // how high the line of sight comes in: under 0.9 it can be through the arch of the tunnel (shaftArch)
        diffuseColor.rgb *= mix(1.0, 0.16, uHole * smoothstep(0.9, 1.1, came) * smoothstep(0.0, 0.9, -vDeep.y));
      }`);
  };
  return mat;
}




export function roundCorner(mat) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? '', far = HOLLOW.clone().multiplyScalar(FAR).toArray().map((v) => v.toFixed(4));
  mat.customProgramCacheKey = () => `${key} round`;
  mat.onBeforeCompile = (s, r) => {
    before?.call(mat, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFloor;').replace('#include <project_vertex>', '#include <project_vertex>\nvFloor = max(normal.y, 0.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFloor;').replace('#include <color_fragment>', `
      float facing = clamp(cameraPosition.z / 8.0, -1.0, 1.0), corner = smoothstep(-0.85, 0.75, -facing * vDeep.z / ${EARTH.toFixed(2)}) * abs(facing) * (1.0 - 0.45 * vFloor) * step(vFloor * step(${(-LID - 0.02).toFixed(2)}, vDeep.y), 0.9); // whole from 8 cm on: a ride looks from about ten, and there it was half done and the far end of the wall an upright edge. Not on the lid of the earth; a floor keeps more of its own: the ants stand on it
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(${LEVEL.toFixed(2)}), diffuseColor.rgb, ${CALM.toFixed(2)}) * vec3(${far}) / max(vColor.rgb, 0.02), corner);
      #include <color_fragment>`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 0.0, facing, 0.0)).xyz + vec3(1e-5)), corner));')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\([^;]*\)) : 1\.0;/g, '? mix($1, 1.0, corner) : 1.0;'));
  };
  return mat;
}





export function lowGrain(mat) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? '';
  const laid = (map, uv) => `mix(textureGrad(${map}, ${uv} * vec2(1.0, layA), dFdx(${uv}) * vec2(1.0, layA), dFdy(${uv}) * vec2(1.0, layA)), textureGrad(${map}, ${uv} * vec2(1.0, layA * 0.5), dFdx(${uv}) * vec2(1.0, layA * 0.5), dFdy(${uv}) * vec2(1.0, layA * 0.5)), layMore)`;
  mat.customProgramCacheKey = () => `${key} low`;
  mat.onBeforeCompile = (s, r) => {
    before?.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      float sightZ = inverseTransformDirection(normalize(vViewPosition), viewMatrix).z, face = abs(inverseTransformDirection(normalize(vNormal), viewMatrix).z);
      float layBy = clamp(-0.5 * log2(max(1.0 - sightZ * sightZ, 0.0001)), 0.0, 4.0) * (1.0 - smoothstep(0.3, 0.7, face)); // the cut face at the pane is seen from the front
      float layA = exp2(-floor(layBy)), layMore = smoothstep(0.2, 0.8, fract(layBy));
      float edgeOn = abs(dot(normalize(vNormal), normalize(vViewPosition))) / sqrt(max(1.0 - sightZ * sightZ, 0.0001)), grit = max(mix(0.15, 1.0, smoothstep(0.25, 0.7, edgeOn)), smoothstep(0.3, 0.7, face));
      #ifdef USE_MAP
        diffuseColor *= mix(vec4(${MEAN.earth.map((v) => v.toFixed(3))}, 1.0), ${laid('map', 'vMapUv')}, grit);
      #endif`)
      .replace('#include <normal_fragment_maps>', () => THREE.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', `mix(vec4(0.5, 0.5, 1.0, 1.0), ${laid('normalMap', 'vNormalMapUv')}, grit)`));
  };
  return mat;
}

const MATS = {};
const mats = () => { if (!MATS.soil) { Object.assign(MATS, build()); lay(); for (const k of ['plain', 'leaf', 'metal']) seeThrough(MATS[k]); seeThrough(MATS.crumb, CLEAR.size, BIT); seeThrough(MATS.shaft, CLEAR.ground, VAULT); MATS.roots = wholeRoots(MATS.plain.clone()); Object.assign(MATS.roots, { map: MATS.soil.map, normalMap: MATS.soil.normalMap, color: level(MEAN.earth, 1) }); MATS.rootShade = wholeRoots(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); MATS.ground = seeThrough(MATS.soil.clone(), CLEAR.ground, FEET); Object.assign(MATS.ground, { map: texture('sand', { tiled: true }), normalMap: texture('sand-normal', { tiled: true, bent: true }), color: level(MEAN.sand) }); for (const t of [MATS.ground.map, MATS.ground.normalMap]) t.repeat.setScalar(TILE / SAND); MATS.ground.side = THREE.DoubleSide; 
  lowGrain(roundCorner(darkHole(MATS.soil))); darkHole(MATS.cave, CALM); darkHole(MATS.caveBack, CALM); darkHole(MATS.shaft, CALM, BARE); darkHole(MATS.roots); 
  } return MATS; };
const CALM = 0.42, FAR = 1.45, BARE = LEVEL * FAR; 

function lay() {
  const map = texture('earth', { tiled: true }), normalMap = texture('earth-normal', { tiled: true, bent: true });
  for (const [k, to] of [['soil', LEVEL], ['cave', LEVEL], ['caveBack', LEVEL], ['shaft', BARE]]) { Object.assign(MATS[k], { map, normalMap, color: level(MEAN.earth, to) }); if (k !== 'soil') MATS[k].normalScale.setScalar(0.5); }
}
const build = () => ({
  soil: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }),
  cave: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  caveBack: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.BackSide }),
  shaft: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.45 }),
  glass: new THREE.MeshBasicMaterial({ map: streaks(), color: '#eafcff', transparent: true, opacity: 0.13, depthWrite: false }),
  crumb: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }),
  leaf: new THREE.MeshStandardMaterial({ vertexColors: true, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.6 }), 
});

const patchy = (x, y) => 0.86 + noise(x * 0.35 + 9, y * 0.35) * 0.28;

function hollowWall(cx, low, z) {
  const g = new THREE.PlaneGeometry(W, H, 24, 16).translate(cx, low + H / 2, z), at = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), k = FAR * patchy(x, y); 
    uv.setXY(i, x / TILE, y / TILE); c.set([HOLLOW.r * k, HOLLOW.g * k, HOLLOW.b * k], i * 3);
  }
  return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

const lumps = {}, lump = (d) => (lumps[d] ??= crumb(d)); 
const greens = {}, green = (kind) => (greens[kind] ??= texture(`leaf-${kind}`));

class Module {
  constructor(scene, home, colN, row, arrives) {
    Object.assign(this, { col: colN, row, key: null, dug: { rooms: [], tunnels: [] }, t: arrives ? 0 : 1, sway: [], grown: [] });
    this.from = row ? new THREE.Vector3(0, -30, 0) : new THREE.Vector3((colN < 0 ? -1 : 1) * 40, 0, 0);
    this.group = new THREE.Group(); scene.add(this.group);
    const M = mats(), cx = colN * W, top = row ? -row * H : AIR, low = -(row + 1) * H;
    const put = (geo, mat, cast = true, receive = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; this.group.add(m); return m; };
    this.soil = put(new THREE.BufferGeometry(), M.soil);
    this.roots = put(new THREE.BufferGeometry(), M.roots); this.roots.customDepthMaterial = M.rootShade;
    
    
    this.sheets = [[put(hollowWall(cx, low, -EARTH + 0.02), M.cave, false, false), 1, -EARTH + 0.02], [put(hollowWall(cx, low, EARTH - 0.02), M.caveBack, false, false), -1, EARTH - 0.02]];
    for (const s of [1, -1]) {
      const pane = put(new THREE.PlaneGeometry(W, top - low).rotateY(s > 0 ? 0 : Math.PI).translate(cx, (top + low) / 2, s * (GLASS + 0.12)), M.glass, false);
      pane.receiveShadow = false; pane.renderOrder = 5; this.sheets.push([pane, s, s * (GLASS + 0.12)]);
    }
    if (row) return;
    this.ground = put(new THREE.BufferGeometry(), M.ground, false);
    this.shaft = put(new THREE.BufferGeometry(), M.shaft, false, false);
    this.crumbs = new THREE.InstancedMesh(lump('near'), M.crumb, CRUMBS); manyShadows(this.crumbs).receiveShadow = true; this.group.add(this.crumbs);
    this.pile(home);
    const stones = [];
    for (const s of home.stones.filter((q) => Math.abs(q.x - cx) < W / 2)) {
      const g = stone().rotateY(hash(s.x, s.y) * 6).scale(s.r, s.r, s.r).translate(s.x, 0.1, s.y), c = g.attributes.color, grey = ink('#a9a39a');
      for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * grey.r, c.getY(i) * grey.g, c.getZ(i) * grey.b);
      stones.push(g);
    }
    if (stones.length) put(merge(stones), M.plain);
    this.plants(colN);
  }
  
  facing(z) { for (const [mesh, side, at] of this.sheets) mesh.visible = (z - at) * side > 0; }
  detail(far) { if (this.crumbs) this.crumbs.geometry = lump(far ? 'far' : 'near'); }
  
  pile(home) {
    if (this.row) return;
    const m = home.mouths.find((q) => q.col === this.col), step = `${Math.round(m.heap * 5)} ${openness(m.hole.x, -0.05, this.dug) < 0}`; 
    if (step === this.piled) return;
    this.piled = step;
    this.ground.geometry.dispose(); this.shaft.geometry.dispose(); [this.ground.geometry, this.shaft.geometry] = groundGeometry(home, this.col, this.dug);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), n = Math.min(CRUMBS, Math.round(26 + m.heap * 11)), wide = heapWidth(m.heap);
    for (let i = 0; i < n; i++) { 
      const a = i * 2.39996, d = 2.45 + (wide - 2.15) * hash(i, 11) ** 1.3, x = holeAt(m) + Math.cos(a) * d, z = clamp(Math.sin(a) * d * 1.05, -4.6, 4.6), k = 0.07 + hash(i, 12) ** 2 * 0.2;
      this.crumbs.setMatrixAt(i, M.compose(v.set(x, groundAt(home, x, z) + k * 0.35, z), q.setFromEuler(e.set(i, i * 2, i * 3)), s.set(k, k * 0.85, k)));
      this.crumbs.setColorAt(i, c.set('#b27a4a').lerp(DEEP, hash(i, 13) * 0.45).lerp(ink('#e0b983'), hash(i, 14) * 0.5));
    }
    this.crumbs.count = n; this.crumbs.instanceMatrix.needsUpdate = this.crumbs.instanceColor.needsUpdate = true; this.crumbs.computeBoundingSphere();
  }
  
  plants(colN) {
    const M = mats();
    const plant = (x, z, file, kind, high) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); if (z < 0) g.rotation.y = Math.PI; this.group.add(g); 
      const whole = { value: 0 }, own = (mat) => seeThrough(mat.clone(), undefined, undefined, whole), { stem, blade } = plantOf(file, high), at = blade.attributes.position, marks = [0.2, 0.5].map((k) => new THREE.Vector3(0, high * k, 0)); 
      for (let i = 0; i < at.count; i += 40) marks.push(new THREE.Vector3().fromBufferAttribute(at, i));
      const skin = own(M.leaf); skin.map = green(kind);
      const l = new THREE.Mesh(blade, skin); l.castShadow = l.receiveShadow = true; g.add(l); 
      const s = new THREE.Mesh(stem, own(M.plain)); s.castShadow = true; g.add(s);
      this.sway.push(g); this.grown.push({ g, whole, marks, all: [l, s], wide: Math.max(...marks.map((p) => p.length())) });
    };
    if (!colN) plant(BUSH.x, BUSH.y, 'plant-bush', 'bramble', 6.6);
    for (const p of lowPlants(colN)) plant(p.x, p.y, 'plant-low', p.kind, p.h);
  }
  
  joins(has) {
    const { col: c, row: r } = this, x0 = (c - 0.5) * W, x1 = (c + 0.5) * W, top = r ? -r * H : AIR, low = -(r + 1) * H, z = GLASS + 0.15, bits = [], posts = [], marks = [], bar = (kind, w, h, d, x, y, z, to = bits) => to.push(fit(kind, w, h, d).translate(x, y, z));
    this.ends = [-1, 1].filter((s) => !has(c + s, r));
    for (const s of [-1, 1]) {
      const x = s < 0 ? x0 : x1, open = !has(c + s, r);
      if (!open && s < 0) continue; 
      for (const f of [-1, 1]) {
        if (open) bar('wood', 0.7, top - low, 0.7, x - s * 0.1, (top + low) / 2, f * z, posts); else bar('brass', 0.32, top - low, 0.2, x, (top + low) / 2, f * z, posts);
        for (let y = low; y <= top; y += 0.7) marks.push(new THREE.Vector3(x - 0.3, y, f * z), new THREE.Vector3(x + 0.3, y, f * z));
        for (const y of [top - 1.2, low + 1.2]) { 
          const at = x - (open ? s * 0.1 : 0), out = open ? 0.36 : 0.22;
          bar('clip', open ? 1 : 1.7, 1, 0.34, at, y, f * (z + out), posts);
          for (const k of open ? [0] : [-0.5, 0.5]) posts.push(screw(at + k, y, f * (z + out + 0.2), 0.34, f));
        }
      }
      if (open && !r) bar('wood', 0.5, 0.5, 2 * z, x - s * 0.1, top, 0);
    }
    for (const f of [-1, 1]) { if (!r) bar('wood', W, 0.55, 0.55, (x0 + x1) / 2, top, f * z); if (has(c, r + 1)) bar('brass', W, 0.32, 0.2, (x0 + x1) / 2, low, f * z); }
    if (!has(c, r + 1)) { 
      const l = x0 - (has(c - 1, r) ? 0 : 0.3), e = x1 + (has(c + 1, r) ? 0 : 0.3);
      bar('base', e - l, 1.5, 2 * z + 1.4, (l + e) / 2, low - 0.75, 0);
    }
    if (!this.frame) { this.frame = new THREE.Mesh(new THREE.BufferGeometry(), mats().metal); this.frame.castShadow = this.frame.receiveShadow = true; this.group.add(this.frame); }
    this.frame.geometry.dispose(); this.frame.geometry = merge(bits); this.key = null; 
    if (!this.posts) { const whole = { value: 0 }, mesh = new THREE.Mesh(new THREE.BufferGeometry(), seeThrough(mats().metal.clone(), undefined, undefined, whole)); mesh.receiveShadow = true; this.group.add(mesh); this.posts = { g: this.group, whole, all: [mesh] }; this.grown.push(this.posts); } 
    const [mesh] = this.posts.all; mesh.geometry.dispose(); mesh.visible = posts.length > 0; if (posts.length) mesh.geometry = merge(posts); this.posts.marks = marks;
  }
  dig(all) {
    const parts = near(all, this.col, this.row), key = soilKey(parts);
    if (key === this.key) return false;
    this.key = key; this.dug = parts;
    this.soil.geometry.dispose(); this.soil.geometry = soilGeometry(this.col, this.row, parts, this.ends);
    const x0 = (this.col - 0.5) * W, y1 = -this.row * H, rods = [], was = new Map(this.sets?.flat().map((o) => [o.key, o.gone])); let at = 0;
    this.sets = [];
    for (const run of crossings(roots(parts))) { 
      const a = run[0];
      if (a.x < x0 || a.x >= x0 + W || a.y > y1 || a.y <= y1 - H) continue;
      this.sets.push(solid(strands(run, parts)).map((o, k) => {
        const rod = rootTube(o.line, ROOTS[k % ROOTS.length]), key = `${k}|${Math.round(a.x)},${Math.round(a.y)}`; rods.push(rod);
        return Object.assign(o, { key, gone: was.get(key) ?? 0, from: at, to: at += rod.index.count }); 
      }));
    }
    this.roots.visible = rods.length > 0;
    if (rods.length) { this.roots.geometry.dispose(); this.roots.geometry = merge(rods, [['core', 3], ['uv', 2]]); this.roots.geometry.setAttribute('gone', new THREE.BufferAttribute(new Float32Array(at), 1)); for (const o of this.sets.flat()) if (o.gone) this.shrink(o); }
    return true;
  }
  shrink({ gone, from, to }) { const g = this.roots.geometry.attributes.gone; g.array.fill(gone * gone * (3 - 2 * gone), from, to); g.needsUpdate = true; }
  drop() { this.group.traverse((o) => o.geometry?.dispose()); for (const p of this.grown) for (const o of p.all) o.material.dispose(); this.group.removeFromParent(); }
}


function babies(far) {
  const around = far ? 7 : 14, down = far ? 5 : 10; 
  const ball = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, around, down).scale(sx, sy, sz).translate(x, y, z), hex);
  const rings = Array.from({ length: 8 }, (_, i) => { const f = i / 7, a = -1.15 + f * 2.3, r = 0.2 + 0.24 * Math.sin(Math.PI * (0.16 + 0.68 * f)); return ball(r, Math.sin(a) * 0.72, 0.42 - Math.cos(a) * 0.5 + 0.12, 0, i % 2 ? '#ffe3b4' : '#fff1d2', 0.8); }); 
  const grub = merge([...rings, ball(0.23, 0.86, 0.5, 0, '#ffd79a'), ball(0.07, 1.05, 0.56, 0.09, '#a5542a'), ball(0.07, 1.05, 0.56, -0.09, '#a5542a')]);
  const legs = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => rod([0.25 - i * 0.16, 0.05, s * 0.24], [0.05 - i * 0.2, -0.24, s * 0.2], 0.05, 0.035, '#e2bd8a')));
  const pupa = merge([ball(0.34, 0.66, 0.02, 0, '#f3d9b0', 1, 0.95, 1.05), ball(0.07, 0.8, 0.1, 0.28, '#6b3a22'), ball(0.07, 0.8, 0.1, -0.28, '#6b3a22'), ball(0.27, 0.16, 0, 0, '#f6e0bc', 1.25), ball(0.42, -0.56, 0, 0, '#fbe9cb', 1.15, 0.95, 0.95), ...legs]); 
  return { egg: ball(1, 0, 0, 0, '#fffaf0', 0.8, 0.5, 0.5), grub, pupa };
}

export class HomeStandin {
  constructor(scene) {
    this.scene = scene; this.modules = new Map(); this.gardens = new Map(); this.home = null; this.wet = 0;
    const blob = (geo, mat, n) => { const m = manyShadows(new THREE.InstancedMesh(geo, mat, n), false); m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
    const near = babies(false), few = babies(true);
    this.brood = Object.fromEntries(Object.entries(near).map(([k, geo]) => [k, Object.assign(blob(geo, thinsAlone(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })), 90), { near: geo, far: few[k] })]));
    for (const o of Object.values(this.brood)) goesAlone(o, [o.near, o.far]);
    this.trash = new TrashHeaps(); this.waste = blob(lump('near'), new THREE.MeshStandardMaterial({ color: '#75603f', vertexColors: true, roughness: 1 }), 240);
    this.drops = blob(new THREE.SphereGeometry(1, 10, 6).scale(1, 1.15, 0.45), new THREE.MeshStandardMaterial({ color: '#eaf8ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }), 900); this.drops.castShadow = false;
    this.table = new THREE.Mesh(tableTop(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); this.table.receiveShadow = true; scene.add(this.table);
    this.legs = new THREE.Mesh(new THREE.BufferGeometry(), mats().plain); this.legs.castShadow = true; scene.add(this.legs);
  }
  detail(far) { this.far = far; this.waste.geometry = lump(far ? 'far' : 'near'); for (const m of Object.values(this.brood)) m.geometry = far ? m.far : m.near; for (const list of [this.gardens, this.modules]) for (const g of list.values()) g.detail(far); }
  facing(z) { for (const m of this.modules.values()) m.facing(z); }
  
  update(colony) {
    const { home } = colony;
    if (home !== this.home) {
      const first = !this.home, has = (c, r) => home.modules.some(([a, b]) => a === c && b === r);
      this.home = home;
      for (const [c, r] of home.modules) { const k = `${c},${r}`; if (!this.modules.has(k)) { const m = new Module(this.scene, home, c, r, !first); m.detail(this.far); this.modules.set(k, m); } }
      for (const m of this.modules.values()) m.joins(has);
      const wide = home.x1 - home.x0, legs = [];
      this.table.scale.set(wide / 2 + 44, 3, wide / 2 + 44); this.table.position.set((home.x0 + home.x1) / 2, home.bottom - 3, 0);
      for (const [c, r] of home.modules) if (!has(c, r + 1) && -(r + 1) * H > home.bottom) for (const s of [-1, 1]) for (const z of [-4, 4]) { const y1 = -(r + 1) * H - 1.4, y0 = home.bottom - 1.5; legs.push(fit('wood', 1.3, y1 - y0, 1.3).translate(c * W + s * 15, (y0 + y1) / 2, z)); }
      this.legs.visible = legs.length > 0; if (legs.length) { this.legs.geometry.dispose(); this.legs.geometry = merge(legs); }
      this.dugKey = '';
      this.soon = first ? Infinity : 1;
    }
    for (const m of this.modules.values()) m.pile(home);
    const dugKey = `${colony.rooms.length}|${colony.dig?.id}|${Math.round((colony.dig?.done ?? 0) * 60)}|${colony.ways.map((w) => `${w.id}:${Math.round(w.done * 60)}:${Math.round(w.wide * 20)}`)}`;
    if (dugKey !== this.dugKey) { this.dugKey = dugKey; this.parts = dugParts(home, colony.rooms, colony.dig); this.stale = [...this.modules.values()]; }
    for (let n = 0; this.stale?.length && n < (this.soon ?? 1);) if (this.stale.pop().dig(this.parts)) n++;
    this.soon = 1;
  }
  

  thinWhole(lens, may, dt) {
    const c = CLEAR.at.value, v = this.v ??= new THREE.Vector3(), far = Math.hypot(lens.x - c.x, lens.y - c.y, lens.z - c.z) || 1;
    for (const m of this.modules.values()) for (const p of m.grown) {
      if (!may && !p.whole.value && !this.clearing) continue;
      p.g.updateMatrixWorld(); v.setFromMatrixPosition(p.g.matrixWorld);
      if (p.wide && this.clearing && v.z > 0 && Math.abs(v.x - this.clearing.x) < this.clearing.wide / 2 + p.wide) { fade(p, true, dt); continue; }
      const k = clamp(((v.x - c.x) * (lens.x - c.x) + (v.y - c.y) * (lens.y - c.y) + (v.z - c.z) * (lens.z - c.z)) / far / far, 0, 1); 
      const near = may && (!p.wide || Math.hypot(v.x - c.x - (lens.x - c.x) * k, v.y - c.y - (lens.y - c.y) * k, v.z - c.z - (lens.z - c.z) * k) < p.wide + coneFor(p));
      fade(p, near && p.marks.some((q) => inCone(v.copy(q).applyMatrix4(p.g.matrixWorld), lens, c, coneFor(p))), dt);
    }
  }
  
  clearRoots(lens, her, dt, others = []) {
    const near = [];
    if (her) for (const m of this.modules.values()) for (const set of m.sets ?? []) if (set.some((o) => o.line.some((q) => Math.hypot(q.x - her.p[0], q.y - her.p[1]) < 7))) near.push(...set);
    const go = near.length ? going(near, her, lens, others) : null;
    for (const m of this.modules.values()) for (const o of (m.sets ?? []).flat()) { const to = go?.has(o) ? 1 : 0; if (o.gone !== to) { o.gone = to ? Math.min(1, o.gone + dt * 3) : Math.max(0, o.gone - dt * 3); m.shrink(o); } }
  }
  arrive(dt) { 
    for (const m of this.modules.values()) if (m.t < 1 || m.group.position.lengthSq()) { m.t = Math.min(1, m.t + dt / 1.1); const f = (1 - m.t) ** 3; m.group.position.copy(m.from).multiplyScalar(f); }
  }
  breathe(t) { let i = 0; for (const m of this.modules.values()) for (const g of m.sway) { g.rotation.z = Math.sin(t * 0.7 + i * 1.9) * 0.025; g.rotation.x = Math.sin(t * 0.53 + i++) * 0.015; } }

  grow(fills, pale) {
    for (const r of this.home.rooms) {
      if (!(fills[r.id] > 0)) continue;
      if (!this.gardens.has(r.id)) this.gardens.set(r.id, new Garden(this.scene, r, this.far));
      this.gardens.get(r.id).grow(fills[r.id], pale);
    }
  }
  
  nursery(brood, stages, fills, t, still, ants = [], dt = 0, jawsOf = () => null) { 
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    const fat = this.fat ??= new Map(), eats = new Set(); 
    for (const { act } of ants) if (act?.brood) { eats.add(act.brood); fat.set(act.brood, Math.min(0.24, (fat.get(act.brood) ?? 0) + (dt / act.span) * 0.05)); }
    if (fat.size > brood.length) for (const id of fat.keys()) if (!brood.some((b) => b.id === id)) fat.delete(id);
    const n = Math.min(brood.length, 90), put = { egg: 0, grub: 0, pupa: 0 };
    this.lies = []; 
    for (let i = 0; i < n; i++) {
      const b = brood[i], held = b.by ? jawsOf(b.by) : null;
      const at = babyAt(this.home, b, stages, fills, fat.get(b.id) ?? 0), { kind, tall: size } = at, hid = this.hid?.get(b.id)?.gone ?? 0;
      q.setFromEuler(e.set(0, at.turn + (still || kind !== 'grub' ? 0 : Math.sin(t * (eats.has(b.id) ? 9 : 3) + b.id * 1.7) * 0.18), 0.15));
      if (b.by && !held) continue; 
      if (held) v.copy(held); else { v.set(...at.p); this.lies.push([b.id, at]); }
      if (hid > 0.97) continue; 
      m.compose(v, q, s.setScalar(size * 1.3));
      this.brood[kind].gone.array[put[kind]] = hid; this.brood[kind].setMatrixAt(put[kind]++, m);
    }
    for (const [k, o] of Object.entries(this.brood)) { o.count = put[k]; send(o); }
  }
  
  clearBabies(her, lens, keep, dt) {
    const hid = this.hid ??= new Map(), all = new Set();
    for (const [id, at] of this.lies ?? []) {
      all.add(id);
      const near = her && !(id === keep && hides(at, her, lens) < 0.5) && Math.hypot(at.p[0] - her.p[0], at.p[1] - her.p[1], at.p[2] - her.p[2]) < 6, r = hid.get(id) ?? { gone: 0 };
      if (near) passer(r, at, her, lens, dt); else r.going = false;
      if (r.going || r.gone) { r.gone += ((r.going ? 1 : 0) - r.gone) * Math.min(1, dt * 9); if (!r.going && r.gone < 0.02) r.gone = 0; }
      if (r.going || r.gone) hid.set(id, r); else hid.delete(id);
    }
    for (const id of hid.keys()) if (!all.has(id)) hid.delete(id);
  }
  heap(c, dt) { 
    const rooms = this.home.rooms.filter((r) => r.kind === 'waste' && c.rooms.includes(r.id)), each = rooms.length ? Math.min(Math.floor(240 / rooms.length), Math.round(c.waste * LAID)) : 0;
    const show = this.trash.see(c, rooms, each, dt), key = rooms.map((r, i) => `${r.id}:${r.x}:${show[i]}`).join();
    if (key === this.heapKey) return;
    this.heapKey = key;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    let n = 0;
    rooms.forEach((r, k) => places(r, heapAt(r), show[k], CRUMB).slice(0, show[k]).forEach((o, i) => {
      this.waste.setMatrixAt(n++, m.compose(v.set(o.x, r.y + o.y, o.z), q.setFromEuler(new THREE.Euler(i, i * 2, i * 3)), s.setScalar(o.k)));
    }));
    this.waste.count = n; this.waste.instanceMatrix.needsUpdate = true;
  }
  mist() { this.wet = 1; }
  weather(dt) { 
    if (this.wet <= 0) { this.drops.count = 0; return; }
    this.wet = Math.max(0, this.wet - dt / 16);
    const m = new THREE.Matrix4(), mods = this.home.modules, n = Math.min(900, mods.length * 130);
    for (let i = 0; i < n; i++) {
      const [c, r] = mods[i % mods.length], size = (0.07 + hash(i, 1) ** 3 * 0.3) * Math.min(1, this.wet * 2.2), slide = hash(i, 1) > 0.75 ? (1 - this.wet) * 6 : 0;
      m.makeScale(size, size, size).setPosition((c + hash(i, 5) - 0.5) * W, -r * H - ((hash(i, 9) * H + slide) % H), (i % 2 ? 1 : -1) * (GLASS + 0.2));
      this.drops.setMatrixAt(i, m);
    }
    this.drops.count = n; send(this.drops);
  }
}


export class Places {
  constructor(scene) { this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); }
  show(list) {
    this.group.traverse((o) => { o.geometry?.dispose(); });
    this.group.clear(); this.group.visible = !!list;
    if (!list) return;
    const pane = new THREE.MeshBasicMaterial({ color: '#dffbff', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), edge = new THREE.MeshBasicMaterial({ color: '#ffc857' }), white = new THREE.MeshBasicMaterial({ color: '#fff7e6' });
    for (const [c, r] of list) {
      const x = c * W, top = r ? -r * H : 0, mid = top - H / 2, bits = [];
      const p = new THREE.Mesh(new THREE.BoxGeometry(W - 2, H - 2, GLASS * 2).translate(x, mid, 0), pane); p.renderOrder = 6; this.group.add(p);
      for (const z of [-GLASS, GLASS]) { for (const s of [-1, 1]) bits.push(box(0.8, H - 1.2, 0.8, x + s * (W / 2 - 1), mid, z, '#fff'), box(W - 1.2, 0.8, 0.8, x, mid + s * (H / 2 - 1), z, '#fff')); }
      this.group.add(new THREE.Mesh(merge(bits), edge), new THREE.Mesh(merge([box(11, 3, 1, x, mid, GLASS + 0.6, '#fff'), box(3, 11, 1, x, mid, GLASS + 0.6, '#fff')]), white));
    }
  }
}
