



import * as THREE from 'three';
import { join, turned, shell, coarse } from './armour.js';
import { tower, shard } from './city.js';
import { dreadnought, crab } from './giants.js';
import { ruin as stained } from './surfaces.js';
import { placeOf } from './places.js';
import { berth } from './berths.js';
import { trample, yields } from './trample.js';
import { onlySeen } from './shade.js';
import { BEAST } from './sim/beasts.js';

const SIDE = 16; 
const END = 44; 
const ROUND = 60; 
const HIGH = 120; 
export const FULL = 11; 
const BACK = 420; 
const at = (geo, x, y, z, yaw = 0, roll = 0, k = 1) => geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')), new THREE.Vector3(k, k, k)));
function merged(list) {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const all = new Float32Array(list.reduce((s, g) => s + g.attributes[k].array.length, 0)); let i = 0; for (const g of list) { all.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(all, 3)); }
  return out;
}

function weathered(geo, foot, r) {
  const p = geo.attributes.position; const c = geo.attributes.color; const o = r() * 9;
  for (let i = 0; i < p.count; i += 1) {
    const h = p.getY(i) - foot; const line = 2.5 + 1.6 * Math.sin(p.getX(i) * 0.21 + o) + 1.2 * Math.sin(p.getZ(i) * 0.37 + o); const wet = Math.max(0, Math.min(1, 1 - (h - line) / 5));
    c.setXYZ(i, c.getX(i) * (1 - wet * 0.55), c.getY(i) * (1 - wet * 0.5), c.getZ(i) * (0.96 - wet * 0.58));
  }
  return geo;
}

const NOISE = `float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.27 + vn(p * 4.1 + 3.3) * 0.15 + vn(p * 8.3 + 1.7) * 0.08; }
  vec3 vnd(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0); float a = h21(i), b = h21(i + vec2(1, 0)), c = h21(i + vec2(0, 1)), d = h21(i + vec2(1, 1)); float k = a - b - c + d;
    return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * vec2(b - a + k * u.y, c - a + k * u.x)); } // the height and how steep it is
  // Lumps of earth, each layer turned against the last so that no grid shows, and gone where it is finer than a point of the screen (fp metres).
  vec3 earth(vec2 p, float fp) { vec3 s = vec3(0.0); float amp = 0.5; float k = 0.42; mat2 m = mat2(1.0); for (int i = 0; i < 4; i++) { float w = amp * (1.0 - smoothstep(0.12, 0.42, fp * k)); vec3 n = vnd(m * p * k + float(i) * 7.3); s.x += amp * 0.5 + w * (n.x - 0.5); s.yz += w * k * (n.yz * m); amp *= 0.52; k *= 2.07; m = mat2(0.80, 0.60, -0.60, 0.80) * m; } return s; }
  float lace(vec2 p, float t) { vec2 q = p + 1.6 * vec2(vn(p * 0.8 + t), vn(p * 0.8 + 9.0 - t)); return smoothstep(0.80, 0.98, 1.0 - abs(2.0 * vn(q * 1.2 + t * 0.4) - 1.0)); }`;

function painted(base, uniforms, head, color, normal, rough, glow) {
  base.customProgramCacheKey = () => `${head}${color}`; 
  base.onBeforeCompile = (s) => {
    if (glow) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 along; varying vec3 vAt; varying vec2 vUv2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz; vUv2 = along;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; varying vec2 vUv2; uniform float uTime;\n${NOISE}\n${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`);
    if (rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', rough);
    if (normal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${normal}`);
  };
  return base;
}


function chart(W, H, b) {
  const k = 2; const cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d');
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'lighter';
  g.strokeStyle = '#0000ff'; g.filter = 'blur(2px)'; 
  for (const [x0, y0, x1, y1, w] of [[-20, 520, 440, 120, 22], [60, -20, 330, 660, 18], [-10, 210, 200, 300, 12], [240, 350, 440, 430, 12]]) { g.lineWidth = w * k; g.beginPath(); g.moveTo(x0 * k, y0 * k); g.quadraticCurveTo(((x0 + x1) / 2 + (r() - 0.5) * 70) * k, ((y0 + y1) / 2 + (r() - 0.5) * 70) * k, x1 * k, y1 * k); g.stroke(); }
  g.filter = 'blur(5px)'; g.fillStyle = '#ff0000'; for (const p of b.deep) { g.beginPath(); g.arc(p.x * k / 1000, p.y * k / 1000, p.r * k / 1000 + 3, 0, 7); g.fill(); }
  g.filter = 'blur(4px)'; g.fillStyle = '#00ff00'; for (const q of [...b.rocks, ...b.beacons.map((c) => ({ x: c.x, y: c.y, r: 8000 }))]) { g.beginPath(); g.arc(q.x * k / 1000, q.y * k / 1000, (q.r / 1000 + 3.2) * k, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; return t;
}


const HOLES = `vec2 hole(vec2 p, float wide, float some) { vec2 g = floor(p / wide); float k = h21(g + 17.0); if (k > some) return vec2(0.0); vec2 c = (g + 0.5 + (vec2(h21(g + 3.0), h21(g + 9.0)) - 0.5) * 0.34) * wide; float r = wide * (0.10 + 0.14 * h21(g + 5.0));
    float d = length(p - c) / r + (vn(p * 0.8) - 0.5) * 0.34; return vec2((d < 1.0 ? -(1.0 - d * d) * 0.30 * r : 0.0) + 0.13 * r * exp(-pow((d - 1.08) * 3.6, 2.0)), smoothstep(2.3, 0.6, d)); }`;

const TRACKS = `float tracks(vec2 p, vec2 d, float wide, float seed) { float way = dot(p, d) + 46.0 * vn(p * 0.009 + seed) + 9.0 * vn(p * 0.035 + seed); float strip = floor(way / wide); float f = way - strip * wide; float mid = wide * (0.3 + 0.4 * h21(vec2(strip, seed)));
    float e = abs(abs(f - mid) - 2.1); float broken = smoothstep(0.46, 0.60, vn(p * 0.024 + strip * 7.3 + seed)); return smoothstep(0.95, 0.35, e + (vn(p * 0.9) - 0.5) * 0.5) * broken * step(h21(vec2(seed, strip)), 0.55); }`;

const ONLY = {
  CRACKS: `float d_ = max(0.0, 1.0 - fp * 0.9); vec2 w_ = at + 9.0 * vec2(vn(at * 0.07), vn(at * 0.07 + 19.0)); float wide_ = abs(vn(w_ * 0.040) - 0.5); float thin_ = abs(vn(w_ * 0.115 + 31.0) - 0.5); float where_ = smoothstep(0.34, 0.62, vn(at * 0.016 + 5.0));
    float hot_ = smoothstep(0.030, 0.0, wide_) * (0.25 + 0.75 * where_) + 0.6 * smoothstep(0.045, 0.0, thin_) * where_ * smoothstep(0.16, 0.02, wide_); float crust_ = smoothstep(0.10, 0.02, wide_); c *= 1.0 - 0.6 * crust_;
    ember = vec3(1.9, 0.36, 0.045) * hot_ * (0.62 + 0.38 * vn(at * 0.3 + uTime * 0.35)) * (0.55 + 0.45 * d_);`,
  PANS: `vec2 g_ = at * 0.105 + 0.35 * vec2(vn(at * 0.12), vn(at * 0.12 + 11.0)); vec2 i_ = floor(g_); vec2 f_ = fract(g_); float a_ = 9.0; float b_ = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec2 q = o + vec2(h21(i_ + o), h21(i_ + o + 41.0)) * 0.8 - f_; float l = length(q); if (l < a_) { b_ = a_; a_ = l; } else if (l < b_) b_ = l; }
    float seam_ = smoothstep(0.13, 0.02, b_ - a_); c = mix(c, vec3(0.66, 0.63, 0.58), 0.55 * seam_); c *= 1.0 - 0.34 * smoothstep(0.06, 0.16, b_ - a_) * smoothstep(0.30, 0.16, b_ - a_);`,
  TILES: `vec2 p_ = at * 0.30; vec2 s_ = vec2(1.0, 1.7320508); vec4 h_ = floor(vec4(p_, p_ - vec2(0.5, 1.0)) / s_.xyxy) + 0.5; vec4 o_ = vec4(p_ - h_.xy * s_, p_ - (h_.zw + 0.5) * s_); bool n_ = dot(o_.xy, o_.xy) < dot(o_.zw, o_.zw); vec2 v_ = n_ ? o_.xy : o_.zw; vec2 id_ = n_ ? h_.xy : h_.zw + 0.5;
    float e_ = max(dot(abs(v_), s_ * 0.5), abs(v_.x)); float bare_ = smoothstep(0.46, 0.56, fbm(at * 0.022 + 3.0) + (h21(id_) - 0.5) * 0.16); float joint_ = smoothstep(0.42, 0.49, e_);
    c = mix(c, mix(uSlab * (0.35 + 1.0 * h21(id_ + 3.0)) * (0.6 + 0.8 * clod), vec3(0.004, 0.005, 0.008), joint_ * smoothstep(1.4, 0.3, fp)), bare_ * 0.94);`,
};
const SHORE = `uniform sampler2D uBed; uniform vec2 uSize; uniform vec3 uMudA, uMudB, uSilt, uMoss, uSlab; uniform float uStreet, uWet; ${HOLES} ${TRACKS}
  float wallOff(vec2 p) { vec2 c = vec2(uSize.x * 0.5, 600.0 - ${END}.0); vec2 q = abs(p - c) - vec2(uSize.x * 0.5 + ${SIDE}.0, 600.0) + ${ROUND}.0; return ${ROUND}.0 - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0); }`;
const FLOOR = (own) => `vec3 ember = vec3(0.0); vec2 at = vAt.xz; vec2 uv = at / uSize; float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  vec3 bed = texture2D(uBed, clamp(uv, 0.0, 1.0)).rgb * inside; float off = wallOff(at); float n = fbm(at * 0.045); float grit = vn(at * 2.3); float fp = max(length(dFdx(at)), length(dFdy(at))); vec3 lump = earth(at, fp); float clod = lump.x;
  // mud, trodden and burnt; pale silt only where nothing has driven yet
  vec3 c = mix(uMudA, uMudB, smoothstep(0.30, 0.68, n)); c = mix(c, uSilt, 0.55 * smoothstep(0.56, 0.74, fbm(at * 0.021 + 40.0)));
  c = mix(c, uMoss, 0.6 * smoothstep(0.56, 0.72, fbm(at * 0.030 + 70.0))); c *= 0.55 + 0.9 * clod;
  ${own}
  // where single machines rolled over it: a pair of ruts now and then, bent, and broken off where the mud closed again
  float rut = max(tracks(at, vec2(0.93, 0.37), 37.0, 3.0), tracks(at + 60.0, vec2(0.28, 0.96), 53.0, 11.0)); float cleat = 0.5 + 0.5 * sin((at.x + at.y * 1.7) * 2.6); c *= 1.0 - 0.5 * rut * (0.6 + 0.4 * cleat);
  // the old streets: slabs with mud in the joints, broken up where the mud has won
  vec2 sl = mat2(0.82, 0.57, -0.57, 0.82) * at * 0.17; vec2 cell = floor(sl); vec2 e = abs(fract(sl) - 0.5); float gap = smoothstep(0.455, 0.49, max(e.x, e.y) + (grit - 0.5) * 0.03); float kept = smoothstep(0.42, 0.56, bed.b * 0.85 + (fbm(at * 0.10 + 5.0) - 0.5) * 1.1 + (h21(cell) - 0.5) * 0.3) * uStreet;
  c = mix(c, mix(uSlab * (0.45 + 0.85 * h21(cell + 3.0)) * (0.6 + 0.8 * clod), vec3(0.014, 0.011, 0.008), gap), kept * 0.92);
  float rub = smoothstep(0.10, 0.60, bed.g + (vn(at * 0.9) - 0.5) * 0.5); c = mix(c, uSlab * 1.05 * (0.25 + 1.3 * vn(at * 1.9)), rub * 0.85);
  vec2 h0 = hole(at, 31.0, 0.62); vec2 h1 = hole(at + 13.0, 13.0, 0.36); float burnt = max(h0.y, h1.y * 0.8); c = mix(c, vec3(0.011, 0.009, 0.007), burnt * 0.78);
  // the water that stayed, and what has run together in the ruts and the shell holes
  float d = bed.r + (fbm(at * 0.10) - 0.5) * 0.34; float pool = smoothstep(0.44, 0.50, d); float deep = smoothstep(0.5, 0.95, d);
  float low = fbm(at * 0.052 + 20.0) + uWet + rut * 0.10 - min(0.0, h0.x + h1.x) * 0.10 - kept * 0.05; float damp = max(smoothstep(0.50, 0.66, low), smoothstep(0.16, 0.44, d)); float puddle = smoothstep(0.645, 0.675, low) * (1.0 - pool); damp = max(damp, smoothstep(34.0, 8.0, off));
  c *= 1.0 - 0.5 * damp; c = mix(c, vec3(0.007, 0.0085, 0.007), puddle * 0.9);
  vec3 sea = mix(vec3(0.018, 0.026, 0.021), vec3(0.004, 0.0065, 0.006), deep); c = mix(c, sea, pool); c = mix(c, vec3(0.16, 0.155, 0.135), (1.0 - smoothstep(0.0, 0.03, abs(d - 0.47 - 0.02 * sin(uTime * 0.7 + at.x * 0.1)))) * 0.45 * smoothstep(0.35, 0.6, vn(at * 0.4)));
  ember *= 1.0 - max(pool, rub); if (HOT_WATER == 1) { vec2 lq = at * 0.13 + 1.3 * vec2(vn(at * 0.10 + uTime * 0.03), vn(at * 0.10 + 9.0 - uTime * 0.03)); float vein = smoothstep(0.66, 0.97, 1.0 - abs(2.0 * vn(lq) - 1.0)) + 0.6 * smoothstep(0.78, 0.98, 1.0 - abs(2.0 * vn(lq * 2.3 + 4.0) - 1.0)); ember += pool * mix(vec3(0.085, 0.011, 0.002), vec3(1.25, 0.23, 0.022), mix(clamp(vein, 0.0, 1.0), 0.30, smoothstep(0.5, 2.2, fp)) * (0.55 + 0.45 * vn(at * 0.2 + uTime * 0.25))); } // a skin of crust that has cracked over the fire
  // spray that boils at the foot of the wall
  float boil = smoothstep(0.46, 0.66, fbm(at * 0.16 + vec2(uTime * 0.16, -uTime * 0.12)) + smoothstep(13.0, 0.0, off) * 0.26 - 0.06) * smoothstep(14.0, 5.0, off); c = mix(c, vec3(0.27, 0.27, 0.24), boil * 0.8);
  diffuseColor.rgb = c;`;
const SHEEN = 'float roughnessFactor = mix(mix(0.97, 0.52, damp), 0.07, max(puddle, pool)); roughnessFactor = mix(roughnessFactor, 0.9, boil);';
const RELIEF = `float flatWater = max(puddle, pool); float tall_ = h0.x + h1.x - rut * 0.38 - gap * kept * 0.35 * smoothstep(0.30, 0.08, fp); // what is wide; the lumps bring their own steepness: taken from the screen it came out in squares of 2 x 2 points
  vec2 ax = dFdx(at); vec2 ay = dFdy(at); float hx = dFdx(tall_); float hy = dFdy(tall_); float det = ax.x * ay.y - ax.y * ay.x; vec2 tilt = vec2(hx * ay.y - hy * ax.y, hy * ax.x - hx * ay.x) / (abs(det) < 1e-6 ? 1e-6 : det); tilt = (tilt * smoothstep(1.1, 0.16, fp) + lump.yz * 1.15 * (1.0 - 0.6 * kept)) * (1.0 - flatWater); vec2 wq = at * vec2(0.7, 1.3) + uTime * vec2(0.3, 0.5); tilt += flatWater * 0.05 * (vec2(vn(wq), vn(wq + 19.0)) - 0.5);
  tilt = clamp(tilt, -1.6, 1.6); normal = normalize((viewMatrix * vec4(-tilt.x, 1.0, -tilt.y, 0.0)).xyz);`;


const WHALES = [[430, 46, 96, 3.4], [640, 62, 70, 3.4], [860, 40, 118, -2.6], [1010, 66, 74, -2.6], [1180, 38, 104, 3], [760, 26, 44, 4.4], [1370, 52, 92, -3.2]];
const VEIL = 'uniform vec3 uTint; uniform vec3 uDust; uniform float uVeil;'; 
const WALL = `${VEIL} uniform float uLong; uniform vec4 uWhales[${WHALES.length}];
  float beast(float u, float y) { float f = 0.0; for (int i = 0; i < ${WHALES.length}; i++) { vec4 w = uWhales[i]; float way = sign(w.w); float du = mod(u - w.x - w.w * uTime + uLong * 0.5, uLong) - uLong * 0.5; float s = du / w.z * way; if (s < -0.75 || s > 0.52) continue;
    float v = (y - w.y - 2.0 * sin(uTime * 0.2 + float(i)) - sin(s * 2.6 - uTime * 0.9) * w.z * 0.03) / w.z; float k = s > 0.12 ? 1.0 : 0.62; float half_ = s > -0.36 ? 0.125 * sqrt(max(0.0, 1.0 - pow((s - 0.12) / 0.4, 2.0) * k)) : 0.026; float soft = 26.0;
    float body = clamp((half_ - abs(v)) * soft, 0.0, 1.0); float beat = 0.32 * (-0.46 - s); float fluke = s < -0.46 ? clamp((0.55 * (-0.46 - s) + 0.012 - abs(abs(v) - beat)) * soft, 0.0, 1.0) * smoothstep(-0.74, -0.66, s) : 0.0; float fin = (s > -0.04 && s < 0.2) ? clamp((0.024 - abs(v + 0.12 + (0.2 - s) * 0.55)) * soft, 0.0, 1.0) : 0.0;
    f = max(f, max(body, max(fluke, fin)) * (0.72 + 0.28 * sin(float(i) * 2.1))); } return f; }`;
const STANDING = `float u = vUv2.x; float v = vUv2.y; float y = v * ${HIGH}.0; vec2 p = vec2(u, y);
  vec3 c = v < 0.32 ? mix(vec3(0.0030, 0.0055, 0.0050), vec3(0.010, 0.019, 0.017), v / 0.32) : mix(vec3(0.010, 0.019, 0.017), vec3(0.052, 0.072, 0.060), min(1.0, (v - 0.32) / 0.50));
  float shaft = smoothstep(0.48, 0.74, vn(vec2(u * 0.030 + y * 0.016 + uTime * 0.02, 2.0)) * 0.7 + vn(vec2(u * 0.075 + y * 0.03, 7.0 + uTime * 0.05)) * 0.3) * smoothstep(0.02, 0.55, v); c = mix(c, vec3(0.115, 0.125, 0.098), 0.42 * shaft);
  float whale = beast(u, y); c = mix(c, vec3(0.0012, 0.0020, 0.0018), 0.95 * whale);
  float web = lace(p * vec2(0.038, 0.052) + vec2(0.0, uTime * 0.07), uTime * 0.10); c += vec3(0.050, 0.062, 0.050) * web * (0.10 + 0.35 * v) * (1.0 - 0.8 * whale);
  // where the surface leans the dust in the sky shows in it
  float lean = fbm(vec2(u * 0.05, y * 0.03 + uTime * 0.10)); c = mix(c, vec3(0.150, 0.138, 0.105), smoothstep(0.56, 0.76, lean) * 0.36 * smoothstep(0.05, 0.6, v) * (1.0 - 0.8 * whale));
  float run = smoothstep(0.62, 0.78, fbm(vec2(u * 0.24, y * 0.022 + uTime * 0.22))) * smoothstep(0.06, 0.8, v); float brim = smoothstep(0.90, 0.985, v + 0.05 * (vn(vec2(u * 0.35, uTime * 0.6)) - 0.5)); float foot = smoothstep(0.10, 0.0, v - 0.07 * fbm(vec2(u * 0.16, y * 0.10 - uTime * 0.4)));
  c = mix(c, vec3(0.25, 0.25, 0.215), clamp(brim * 0.8 + 0.42 * run + foot * 0.62 * smoothstep(0.25, 0.65, fbm(vec2(u * 0.20, y * 0.22 - uTime * 0.5))), 0.0, 1.0)); c = mix(c, vec3(0.075, 0.068, 0.053), 0.35 * smoothstep(0.30, 0.0, v)); diffuseColor.rgb = mix(c * uTint, uDust, uVeil);`;
const SURFACE = `vec2 at = vAt.xz; float s = vUv2.y; float a = fbm(at * vec2(0.030, 0.050) + uTime * 0.03); vec3 c = mix(vec3(0.010, 0.016, 0.015), vec3(0.050, 0.060, 0.050), smoothstep(0.3, 0.72, a));
  float crest = smoothstep(0.86, 0.98, 1.0 - abs(2.0 * vn(at * vec2(0.045, 0.10) + vec2(vn(at * 0.03) * 3.0, uTime * 0.08)) - 1.0)); c = mix(c, vec3(0.20, 0.20, 0.175), crest * 0.65 * smoothstep(0.4, 0.7, vn(at * 0.05 + 9.0))); c = mix(c, vec3(0.26, 0.26, 0.225), smoothstep(16.0, 0.0, s - 9.0 * vn(at * 0.14 + uTime * 0.2))); diffuseColor.rgb = mix(c * uTint, uDust, uVeil);`;


const CALM = `vec2 at = vAt.xz; vec3 v_ = cameraPosition - vAt; float off_ = length(v_); v_ /= off_; float fp = max(length(dFdx(at)), length(dFdy(at))); float a = fbm(at * 0.022 + uTime * 0.02);
  vec2 g_ = vec2(0.0); float k_ = 0.055; float s_ = 1.5; mat2 m_ = mat2(1.0); for (int i = 0; i < 5; i++) { float w_ = s_ * (1.0 - smoothstep(0.15, 0.55, fp * k_)); vec3 h_ = vnd(m_ * at * k_ + vec2(uTime * (0.10 + 0.11 * float(i)), float(i) * 5.7)); g_ += w_ * k_ * (h_.yz * m_); k_ *= 2.1; s_ *= 0.50; m_ = mat2(0.80, 0.60, -0.60, 0.80) * m_; }
  vec3 n_ = normalize(vec3(-g_.x, 1.0, -g_.y)); float f_ = 0.03 + 0.97 * pow(1.0 - clamp(dot(n_, v_), 0.0, 1.0), 4.0); vec3 r_ = reflect(-v_, n_); r_.y = abs(r_.y); vec3 sun_ = normalize(vec3(-260.0, 142.0, -60.0));
  vec3 sky_ = mix(vec3(0.120, 0.122, 0.112), vec3(0.034, 0.042, 0.044), smoothstep(0.0, 0.5, r_.y)) + vec3(0.17, 0.14, 0.095) * pow(max(0.0, dot(normalize(r_.xz), normalize(sun_.xz))), 3.0) * smoothstep(0.7, 0.1, r_.y);
  vec3 c = mix(vec3(0.007, 0.018, 0.017), vec3(0.016, 0.046, 0.040), smoothstep(0.3, 0.7, a)); c = mix(c, sky_, clamp(f_, 0.0, 1.0)); c += vec3(0.75, 0.64, 0.46) * pow(max(0.0, dot(r_, sun_)), 120.0);
  c += vec3(0.06, 0.066, 0.058) * smoothstep(0.66, 0.80, vn(at * 0.11 + uTime * 0.10)) * smoothstep(0.55, 0.75, vn(at * 0.9 - uTime * 0.25)) * smoothstep(0.9, 0.2, fp);
  diffuseColor.rgb = mix(c * uTint, uDust, max(uVeil, 1.0 - exp(-off_ * 0.0011)));`;


function ruin(r, s, kind) {
  const front = Math.PI / 2 + (r() - 0.5) * 1.6; const H = 2.9; const place = (g, x, y, z, yaw, roll) => at(join(g), x, y, z, yaw, roll); const flat = (g) => ({ pos: g.attributes.position.array, nor: g.attributes.normal.array, col: g.attributes.color.array });
  const plate = (w, d, thick = 0.42) => shell([[-w, 0, 0], [-w * 0.2, 0.1, 0], [w * (0.8 + r() * 0.3), 0, 0]], [[0, d * (0.5 + r() * 0.4), thick], [0.35, d, thick], [0.7, d * (0.8 + r() * 0.25), thick], [1, d * (0.3 + r() * 0.5), thick * 0.8]], { color: r() < 0.5 ? 0x7d776b : 0x8f8778 });
  const parts = []; let h = 8;
  if (kind === 0) { const f = 4 + Math.round(r() * 2); h = f * H * 0.8; parts.push(flat(place(tower(r, { w: s * 2.1, d: s * 0.95, floors: f, H, n: 4, bite: 0.7 + r() * 0.2, hurt: front, m: 32, lip: 0.4 }), 0, -1.4, 0, (r() - 0.5) * 0.9, (r() - 0.5) * 0.24))); } 
  else if (kind === 1) { const f = 4 + Math.round(r() * 2); h = f * H * 0.85; for (const q of [-1, 1]) parts.push(flat(place(tower(r, { w: s * 0.62, d: s * 1.8, floors: f - (q > 0 ? 1 : 0), H, n: 6, bite: 0.5 + r() * 0.35, hurt: front, m: 24, lip: 0.35 }), q * s * 0.62, -1.4, (r() - 0.5) * s * 0.3, 0.3, q * (0.13 + r() * 0.12)))); } 
  else if (kind === 2) { const n = 4; h = 9; const lean = r() < 0.5 ? 1 : -1; for (let i = 0; i < n; i += 1) parts.push(flat(place([plate(s * 1.15, s * 0.85, 0.3)], lean * i * s * 0.1, 0.6 + i * 1.5 + s * 0.1 * i, (r() - 0.5) * s * 0.2, 0.2 * i, lean * (0.1 + i * 0.13)))); parts.push(flat(place(tower(r, { w: s * 1.1, d: s * 0.8, floors: 3, H, n: 4, bite: 0.6, hurt: front, m: 20, lip: 0.35 }), -lean * s * 0.55, -1.2, -s * 0.3, r(), lean * 0.12))); } 
  else if (kind === 3) { h = s * 1.5; for (let q = -1; q <= 1; q += 1) { const f = 3 + Math.round(r() * 2); parts.push(flat(place(tower(r, { w: s * 0.8, d: s * (0.7 + r() * 0.5), floors: f, H, n: 3.4, bite: 0.55 + r() * 0.35, hurt: front, m: 20, lip: 0.35 }), q * s * 0.68, -1.4 - r() * 2, (r() - 0.5) * s * 0.7, r(), q * 0.16 + (r() - 0.5) * 0.2))); } } 
  else if (kind === 4) { h = s * 1.1; for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + r(); parts.push(flat(place([plate(s * (0.45 + r() * 0.3), s * 0.36)], Math.cos(a) * s * 0.45, s * (0.2 + r() * 0.3), Math.sin(a) * s * 0.45, r() * 6.28, 0.5 + r() * 0.7))); } } 
  else { const f = 3; h = f * H; parts.push(flat(place(tower(r, { w: s * 1.9, d: s * 1.1, floors: f, H, n: 6, bite: 0.8, hurt: front, m: 22, lip: 0.35 }), 0, -1.2, 0, r() * 3, (r() - 0.5) * 0.3))); } 
  return [parts, h];
}

function shoreline(W, H) {
  const pts = []; const L = -SIDE; const R = W + SIDE; const T = -END; const step = 4;
  for (let z = H + BACK; z > T + ROUND; z -= step) pts.push([L, z, 1, 0]);
  const arc = Math.ceil(ROUND * 1.57 / step); for (let i = 0; i < arc; i += 1) { const a = (i / arc) * Math.PI / 2; pts.push([L + ROUND - Math.cos(a) * ROUND, T + ROUND - Math.sin(a) * ROUND, Math.cos(a), Math.sin(a)]); }
  for (let x = L + ROUND; x < R - ROUND; x += step) pts.push([x, T, 0, 1]);
  for (let i = 0; i < arc; i += 1) { const a = (i / arc) * Math.PI / 2; pts.push([R - ROUND + Math.sin(a) * ROUND, T + ROUND - Math.cos(a) * ROUND, -Math.sin(a), Math.cos(a)]); }
  for (let z = T + ROUND; z < H + BACK; z += step) pts.push([R, z, -1, 0]);
  return pts;
}

function strip(pts, rows, place) {
  const pos = []; const along = []; const index = []; let u = 0; const n = rows + 1;
  pts.forEach((p, i) => { if (i) u += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); for (let j = 0; j <= rows; j += 1) { const [x, y, z, a, c] = place(p, u, j / rows); pos.push(x, y, z); along.push(a, c); } });
  for (let i = 0; i < pts.length - 1; i += 1) for (let j = 0; j < rows; j += 1) { const a = i * n + j; index.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(along, 2)); g.setIndex(index); g.computeVertexNormals(); return [g, u];
}


function bones(r, cx, cz, yaw) {
  const list = []; const BONE = 0xa3977c; const OLD = 0x857961; const spine = (t) => [Math.sin(t * 2.6) * 3, 0.5 + 0.5 * Math.sin(t * 9), t * 62];
  list.push(turned([spine(-0.34), spine(0), spine(0.35), spine(0.7)], [[0, 1.1], [0.3, 1.7], [0.75, 2], [1, 1.5]], BONE, { along: 26 }));
  for (let i = 0; i < 9; i += 1) { const a = i * 0.17; const x = -3 - 24 * (1 - Math.cos(a)); const z = -24 - 24 * Math.sin(a); const s = 1.5 - i * 0.13; const y = 0.7 - i * 0.16; const [dx, dz] = [-Math.sin(a) * 1.25, -Math.cos(a) * 1.25]; list.push(turned([[x - dx, y, z - dz], [x + dx, y - 0.1, z + dz]], [[0, s], [0.5, s * 0.72], [1, s * 0.95]], i % 3 ? BONE : OLD, { around: 8 }), turned([[x, y + s * 0.6, z], [x - dx * 0.5, y + s * 2.1, z - dz * 0.5]], [[0, s * 0.34], [1, s * 0.12]], BONE, { around: 6 })); }
  for (let i = 0; i < 13; i += 1) { const t = -0.3 + i * 0.075; const [x, y, z] = spine(t); const s = 13.5 * Math.sin(0.55 + (i / 12) * 2.1);
    for (const q of [-1, 1]) { const cut = r() < 0.16 ? 0.5 : 1; const w = s * (0.95 + r() * 0.12); list.push(turned([[x, y, z], [x + q * w * 1.05, y + s * 0.62 * cut, z - s * 0.10], ...(cut === 1 ? [[x + q * w * 0.98, y + s * 1.25, z - s * 0.2], [x + q * w * 0.52, y + s * 1.72, z - s * 0.32]] : [])], [[0, 1.05], [0.5, 0.8], [1, cut === 1 ? 0.2 : 0.6]], r() < 0.4 ? OLD : BONE, { along: 14, around: 9 })); } }
  for (const q of [-1, 1]) list.push(turned([[q * 4.5, 1.2, 46], [q * 9.5, 2.6, 60], [q * 6, 1.6, 76], [q * 0.8, 1.2, 84]], [[0, 1.3], [0.5, 1.5], [1, 0.5]], BONE, { along: 16, around: 10 }));
  list.push(shell([[0, 2, 44], [0, 5, 54], [0, 3.4, 66], [0, 1.6, 80]], [[0, 4, 1.8], [0.3, 6, 3.4], [0.6, 3, 1.8], [1, 0.8, 0.5]], { color: BONE, form: 'round', n: 2.2, around: 20, along: 14 }));
  return at(join(list), cx, 0, cz, yaw);
}


function litter(r, kind) {
  const list = [];
  if (kind === 0) for (const [x, y, z] of [[1, 1.15, 0.1], [-0.6, 1.15, 0.85], [-0.45, 1.15, -0.9]]) list.push(shell([[-x * 1.05, 0, -z * 1.05], [x * 1.05, y * 1.55, z * 1.05]], [[0, 0.17, 0.13], [1, 0.17, 0.13]], { color: 0x8a7f6c, around: 6, along: 2 }));
  else if (kind === 1) for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + r(); const w = 0.25 + r() * 0.95; const s = 0.4 + r() * 0.55; list.push(shell([[Math.cos(a) * w - s, 0.1, Math.sin(a) * w], [Math.cos(a) * w + s, 0.1 + r() * 0.7, Math.sin(a) * w + s * 0.4]], [[0, s * 0.6, s * 0.3], [0.5, s * 0.8, s * 0.36], [1, s * 0.5, s * 0.25]], { color: 0xffffff, around: 8, along: 4 })); }
  else for (let i = 0; i < 5; i += 1) { const a = i * 1.25 + r(); const w = 0.3 + r() * 0.8; const s = 0.35 + r() * 0.5; list.push(shell([[Math.cos(a) * w - s, 0, Math.sin(a) * w], [Math.cos(a) * w, s * 0.6, Math.sin(a) * w], [Math.cos(a) * w + s, 0, Math.sin(a) * w]], [[0, 0.05, 0.05], [0.5, s, s * 0.7], [1, 0.05, 0.05]], { color: 0xffffff, form: 'round', n: 2, around: 9, along: 5 })); }
  return join(list);
}


export function buildField(b, W, H, r, clock) {
  const group = new THREE.Group(); const own = (o) => { o.userData.own = true; group.add(o); return o; };
  const place = placeOf(b); const { floor: earth } = place; const tone = (c) => ({ value: new THREE.Vector3(...c) });
  const stone = stained(place.foot); const veil = { uTint: tone(place.wall), uDust: { value: new THREE.Color(place.haze) }, uVeil: { value: 0 } };
  const uniforms = { uTime: clock, uBed: { value: chart(W, H, b) }, uSize: { value: new THREE.Vector2(W, H) }, uMudA: tone(earth.mudA), uMudB: tone(earth.mudB), uSilt: tone(earth.silt), uMoss: tone(earth.moss), uSlab: tone(earth.slab), uStreet: { value: earth.street }, uWet: { value: earth.wet } };
  const head = `#define HOT_WATER ${place.define === 'CRACKS' ? 1 : 0}\n${SHORE}`;
  const flat = new THREE.PlaneGeometry(W + 200, H + BACK + 160).rotateX(-Math.PI / 2); flat.setAttribute('along', new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2));
  const floor = own(new THREE.Mesh(flat, painted(new THREE.MeshStandardMaterial({ metalness: 0, envMapIntensity: 1 }), uniforms, head, FLOOR(ONLY[place.define] || ''), RELIEF, SHEEN, 'totalEmissiveRadiance += ember;'))); floor.position.set(W / 2, 0, (H + BACK) / 2 - 40); floor.receiveShadow = true; floor.renderOrder = 0.5; 

  
  const pts = shoreline(W, H); const roll = (u, y) => Math.sin(u * 0.045) * 2 + Math.sin(u * 0.11 + y * 0.1) * 1.2 + Math.sin(u * 0.27 - y * 0.16) * 0.5;
  const [wall, long] = strip(pts, 26, ([x, z, nx, nz], u, v) => { const y = v * HIGH; const pull = 6 * (1 - v) ** 3 + 8 * Math.max(0, (v - 0.72) / 0.28) ** 2 + roll(u, y); return [x + nx * pull, y - 0.5 + (v === 1 ? Math.sin(u * 0.21) + Math.sin(u * 0.083) * 1.5 : 0), z + nz * pull, u, v]; });
  const upright = own(new THREE.Mesh(wall, painted(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false }), { ...veil, uTime: clock, uLong: { value: long }, uWhales: { value: WHALES.map((w) => new THREE.Vector4(...w)) } }, WALL, STANDING)));
  const [top] = strip(pts, 14, ([x, z, nx, nz], u, v) => { const s = v * v * 1300 - 8; return [x - nx * s, HIGH - 1 + Math.sin(u * 0.21) * (s < 0 ? 1 : 0), z - nz * s, u, s + 8]; });
  const brim = own(new THREE.Mesh(top, painted(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false }), { ...veil, uTime: clock }, VEIL, SURFACE)));
  
  const over = new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2); over.setAttribute('along', new THREE.BufferAttribute(new Float32Array(over.attributes.position.count * 2).fill(60), 2));
  const glows = { value: new THREE.Vector3() }; const lid = own(new THREE.Mesh(over, painted(new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), { ...veil, uTime: clock, uGlow: glows }, `${VEIL} uniform vec3 uGlow;`,
    `${CALM} float d_ = length(at - uGlow.xy); float ring_ = exp(-pow((d_ - 21.0 - 3.0 * vn(at * 0.12 + uTime * 0.3)) / 3.2, 2.0)) * smoothstep(0.35, 0.7, vn(at * 0.3 + uTime * 0.25)); diffuseColor.rgb += uGlow.z * (vec3(0.05, 0.42, 0.28) * exp(-d_ * d_ / 420.0) * (0.55 + 0.6 * a) + vec3(0.20, 0.23, 0.20) * ring_);`)));
  lid.position.set(W / 2, 0, (H + BACK - END) / 2); lid.visible = false;
  
  group.userData.flood = (full, glow = 0, x = 0, z = 0) => { lid.visible = full > 0; lid.position.y = (FULL + 0.6) * full - 0.6 * (1 - full);  glows.value.set(x, z, glow); upright.scale.y = brim.scale.y = (HIGH + (FULL - HIGH) * full) / HIGH; };

  coarse(true);
  const aged = place.rock ? (geo) => geo : weathered; 
  const near = b.beacons.map(() => []); 
  const reach = (BEAST.leash / 1000) + 34; const bedBy = (q) => b.beacons.findIndex((k) => Math.hypot(k.x - q.x, k.y - q.y) < reach * 1000);
  const stumps = []; const lone = []; const tall = []; 
  for (const q of b.rocks) {
    const s = q.r / 1000; const [x, z] = [q.x / 1000, q.y / 1000]; const kind = s < 4.6 ? 4 + (stumps.length % 2) : (stumps.length * 3 + 1) % 5; const [parts, h] = place.rock ? place.rock(r, s, stumps.length) : ruin(r, s, kind);
    tall.push({ x, z, r: s, h }); const bed = bedBy(q); const rock = aged(at(join(parts), x, 0, z), 0, r); stumps.push(bed < 0 ? rock : null); if (bed >= 0) near[bed].push({ rock, ...yields(x, z, s, h) }); if (place.rock) continue;
    for (let i = 0; i < 4; i += 1) { const a = r() * 6.28; lone.push(weathered(at(join([shard(r, 0.8 + r() * 1.8)]), q.x / 1000 + Math.cos(a) * (s + 1.7), 0.1, q.y / 1000 + Math.sin(a) * (s + 1.7), r() * 6.28, (r() - 0.5) * 0.7), 4, r)); }
  }
  const stood = [];
  for (const p of [...b.deep].sort((x, y) => y.r - x.r)) { 
    const [x, z, s] = [p.x / 1000, p.y / 1000, p.r / 1000]; if (s < 9 || stood.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + s * 0.9)) continue; stood.push([x, z, s * 0.9]);
    if (place.rock) { const [parts, h] = place.rock(r, s * 0.62, stumps.length); tall.push({ x, z, r: s * 0.6, h }); stumps.push(at(join(parts), x, -1.5, z)); continue; }
    const floors = Math.round(4 + s * 0.2 + r() * 4); const bite = 0.45 + r() * 0.3; tall.push({ x, z: z + s * 0.2, r: s * 0.6, h: floors * 2.7 });
    stumps.push(weathered(at(join(tower(r, { w: s * 1.3, d: s * (0.5 + r() * 0.3), floors, H: 3.2, n: 3 + r() * 1.2, twist: (r() - 0.5) * 0.25, bite, hurt: Math.PI / 2 + (r() - 0.5) * 1.8, m: 32 })), x, -1.6, z + s * 0.2, 0, (r() - 0.5) * 0.36), 0, r));
  }
  
  const round = []; const put = (x, z, big, floors, m) => round.push(place.rock ? at(join(place.rock(r, big * 0.72, round.length)[0]), x, -3, z) :weathered(at(join(tower(r, { w: big * 1.1, d: big * (0.45 + r() * 0.35), floors, n: 3.4 + r() * 3, twist: (r() - 0.5) * 0.3, bite: 0.4 + r() * 0.35, hurt: Math.PI / 2 + (r() - 0.5) * 2.4, m })), x, -3, z, 0, (r() - 0.5) * 0.34), 6, r));
  for (let z = 30; z < H + 40; z += 78) for (const s of [-1, 1]) if (r() < 0.9) put(s < 0 ? -15 - r() * 7 : W + 15 + r() * 7, z + r() * 34, 18 + r() * 8, 7 + Math.floor(r() * 9), 28);
  for (let x = 40; x < W - 20; x += 62) put(x + r() * 24, -26 - r() * 18, 26 + r() * 10, 9 + Math.floor(r() * 13), 28);
  
  const mid = [...b.beacons].sort((p, q) => Math.hypot(p.x - W * 500, p.y - H * 500) - Math.hypot(q.x - W * 500, q.y - H * 500))[0] || { x: W * 500, y: H * 500 }; if (!place.rock) lone.push(bones(r, mid.x / 1000 - 18, mid.y / 1000 - 62, 1.12));
  
  const guns = []; const giants = []; 
  b.landing.forEach((l, side) => { const g = side ? crab() : dreadnought(); const k = 1.15; const [x, z] = berth(b, side); const yaw = (side ? Math.PI : 0) + Math.sign(x - l.x / 1000) * (side ? -0.5 : 0.5); const gone = { value: 0 }; const body = own(new THREE.Mesh(at(join(g.parts), x, 0, z, yaw, 0, k), stained(place.foot, gone))); body.castShadow = true; body.receiveShadow = true; giants.push({ x, z, gone }); tall.push({ x, z, r: 16 * k, h: 24 * k });
    guns.push(...g.muzzles.map(([gx, gy, gz]) => ({ side, x: x + (Math.cos(yaw) * gx + Math.sin(yaw) * gz) * k, y: gy * k, z: z + (Math.cos(yaw) * gz - Math.sin(yaw) * gx) * k }))); });
  
  const giving = [];
  near.filter((l) => l.length).forEach((list) => {
    const mesh = own(new THREE.Mesh(merged(list.map((s) => s.rock)), stone)); mesh.castShadow = true; mesh.receiveShadow = true; let from = 0;
    for (const { rock, ...s } of list) { const n = rock.attributes.position.count; giving.push({ ...s, mesh, from, n }); from += n; }
  });
  
  const press = (s, was) => { const p = s.mesh.geometry.attributes.position; for (let i = s.from; i < s.from + s.n; i += 1) p.array[i * 3 + 1] += s.y - was; p.needsUpdate = true; };
  for (const list of [stumps.filter(Boolean), lone, round]) {
    const rows = new Map(); for (const g of list) { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); const k = `${Math.floor(c.z / 110)},${Math.floor(c.x / 150)}`; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(g); }
    for (const part of rows.values()) { const mesh = own(new THREE.Mesh(merged(part), stone)); mesh.castShadow = true; mesh.receiveShadow = true; }
  }
  
  const spots = []; for (let i = 0; i < 1500 && spots.length < 260; i += 1) { const by = r() < 0.55; const q = b.rocks[Math.floor(r() * b.rocks.length)]; const a = r() * 6.28; const x = by && q ? q.x / 1000 + Math.cos(a) * (q.r / 1000 + 2 + r() * 7) : -24 + r() * (W + 48); const z = by && q ? q.y / 1000 + Math.sin(a) * (q.r / 1000 + 2 + r() * 7) : -20 + r() * (H + 40); if (b.beacons.some((k) => Math.hypot(k.x / 1000 - x, k.y / 1000 - z) < 22) || b.deep.some((k) => Math.hypot(k.x / 1000 - x, k.y / 1000 - z) < k.r / 1000 + 2)) continue; for (let j = 0; j < 3; j += 1) spots.push([x + (r() - 0.5) * 6, z + (r() - 0.5) * 6]); }
  const M = new THREE.Matrix4(); const C = new THREE.Color(); const lying = []; const heaps = [];
  for (let kind = 0; kind < 3; kind += 1) { const mine = spots.filter((_, i) => i % 3 === kind); const m = own(new THREE.InstancedMesh(litter(r, kind), stone, mine.length)); m.castShadow = true; m.receiveShadow = true; const here = []; mine.forEach(([x, z], i) => { const s = 0.9 + r() * 1.7; here.push({ x, z, y: 0, i }); m.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s * (0.8 + r() * 0.5), s))); m.setColorAt(i, C.set(place.litter[Math.floor(r() * place.litter.length)]).multiplyScalar(0.75 + r() * 0.3)); }); m.frustumCulled = false; const seen = onlySeen(m, here); heaps.push(seen); for (const s of here) lying.push(Object.assign(s, { m: seen })); }
  coarse(false);
  group.userData.trample = (x, z, dt) => {
    const was = new Map(giving.map((s) => [s, s.y])); for (const s of trample(giving, x, z, dt)) press(s, was.get(s));
    for (const s of trample(lying, x, z, dt)) { s.m.get(s.i, M); M.elements[13] = s.y; s.m.set(s.i, M); } };
  group.userData.show = (sees) => { for (const h of heaps) h.show(sees); };
  group.userData.tall = tall; group.userData.guns = guns; group.userData.giants = giants; group.userData.veil = veil.uVeil;
  return group;
}
