






import * as THREE from 'three';
import { TREASURE, ROCK, MATERIALS, FATIGUE_FROM } from './structure.js';
import { SUN } from './game.js';
import { rotate } from './physics.js';
import { Packer, perCube } from './pack.js';
import { hiddenFaces } from './hidden.js';

const PAPER = '#efe4c8';
const INK = '#2b1c10';

const LIGHT = new THREE.Vector3(...SUN);
const SCALE = 0.985;      
const OUTLINE = 0.055;    
const FOV = 26;
const TILT = 0.26;        
const MAX_DUST = 420;
const CHIPS = 56;         
const UP = new THREE.Vector3(0, 1, 0);
const STILL = matchMedia('(prefers-reduced-motion: reduce)');


const REDRAW_S = 0.25;
const SAME = 5e-4;        
const STRESS_HZ = 7;      

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const NOISE = `
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 hash22(vec2 p) { float h = hash21(p); return vec2(h, hash21(p + h + 17.1)); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
  // Lines whose width carries the tone. cover 0 = no ink, 1 = solid. When the lines would be finer than the
  // pixels they fade into the flat tone they stand for, which is what keeps a far block free of moire.
  float hatch(vec2 uv, float angle, float freq, float cover, float wobble) {
    if (cover <= 0.001) return 0.0;
    float c = cos(angle), s = sin(angle);
    float l = (uv.x * c + uv.y * s) * freq + wobble * (vnoise(uv * 2.7 + angle * 7.0) - 0.5);
    float fw = fwidth(l);
    float d = abs(fract(l) - 0.5) * 2.0;
    float line = 1.0 - smoothstep(cover - fw * 2.0, cover + fw * 2.0, d);
    return mix(line, cover, smoothstep(0.32, 0.6, fw));
  }
  // Distance from the cell walls of a jittered grid: jagged, joined lines, which is what a crack looks like.
  float cellEdge(vec2 p) {
    vec2 g = floor(p), f = fract(p);
    float f1 = 9.0, f2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 r = o + hash22(g + o) - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
    }
    return sqrt(f2) - sqrt(f1);
  }
`;

const SHADOW_FN = `
  uniform highp sampler2D uShadow;
  uniform float uShadowTexel;
  float shadowAt(vec4 sc, float bias) {
    vec3 p = sc.xyz / sc.w;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
    float s = 0.0;
    for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
      vec2 o = (vec2(float(x), float(y)) - 0.5) * uShadowTexel * 1.5;
      // textureLod: no gradient is needed from a depth map, and one inside a loop is a compiler warning on ANGLE.
      s += step(p.z - bias, textureLod(uShadow, p.xy + o, 0.0).r);
    }
    return s * 0.25;
  }
`;

const CUBE_VERT = `
  attribute vec3 aCell;
  attribute float aKind;
  attribute float aTone;
  attribute float aMat;
  attribute float aFox;
  attribute vec3 aClue;
  attribute vec3 aStress;
  attribute vec2 aFlags;
  attribute float aMark;
  uniform mat4 uShadowMat;
  varying vec3 vLocal, vNormalO, vBlock, vWorld, vNormalW, vClue, vStress;
  varying vec4 vShadow;
  varying float vKind, vTone, vMat, vFox, vLoose, vReveal, vHover;
  void main() {
    // FA7: a face flush against a still neighbour (hidden.js) is sent outside the clip box, so it is never shaded.
    // Bit order is BoxGeometry's face order: +x, -x, +y, -y, +z, -z.
    vec3 an = abs(normal);
    float face = an.x > 0.5 ? (normal.x > 0.0 ? 0.0 : 1.0) : an.y > 0.5 ? (normal.y > 0.0 ? 2.0 : 3.0) : (normal.z > 0.0 ? 4.0 : 5.0);
    // The mask rides in aFox's whole part (WebGL allows 16 attributes and the cubes already used them all; a 17th,
    // aHide, failed to link and drew no cubes at all). The fraction is the foxing, always under 1.
    float hide = floor(aFox);
    if (mod(floor(hide / exp2(face) + 0.001), 2.0) > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vTone = aTone;
    vLocal = position; vNormalO = normal; vBlock = aCell + position;
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = mat3(instanceMatrix) * normal;
    vShadow = uShadowMat * w;
    vKind = aKind; vMat = aMat; vFox = fract(aFox); vClue = aClue; vStress = aStress;
    vLoose = aFlags.x; vReveal = aFlags.y;
    vHover = aMark;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const CUBE_FRAG = `
  precision highp float;
  precision highp sampler3D;
  uniform sampler3D uOcc;
  uniform sampler2D uDigits;
  uniform vec3 uDims, uLight, uInk, uPigment, uAccent, uEye;
  uniform float uSurvey;
  varying vec3 vLocal, vNormalO, vBlock, vWorld, vNormalW, vClue, vStress;
  varying vec4 vShadow;
  varying float vKind, vTone, vMat, vFox, vLoose, vReveal, vHover;
  ${NOISE}
  ${SHADOW_FN}
  // Outside the block is empty air. Clamp-to-edge alone would read the outer cubes as neighbours of themselves,
  // which darkened every outer face of the first render to a grey cross-hatch, chalk included.
  float occ(vec3 p) {
    vec3 t = (p + 0.5) / uDims;
    if (t.x < 0.0 || t.y < 0.0 || t.z < 0.0 || t.x > 1.0 || t.y > 1.0 || t.z > 1.0) return 0.0;
    return texture(uOcc, t).r;
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 NO = vNormalO, an = abs(NO);
    bool isX = an.x > 0.5, isY = an.y > 0.5;
    vec2 uv = isX ? vBlock.zy : (isY ? vBlock.xz : vBlock.xy);
    vec2 f = isX ? vLocal.zy : (isY ? vLocal.xz : vLocal.xy);
    float edge = 0.5 - max(abs(f.x), abs(f.y));

    // TONE. Lambert, then what surrounds this face, then the cast shadow.
    float lam = max(dot(N, uLight), 0.0);
    float ao = 1.0;
    if (vLoose < 0.5) {
      vec3 T = isX ? vec3(0, 1, 0) : vec3(1, 0, 0), B = cross(NO, T);
      vec3 q = vBlock + NO * 0.62;
      ao = 1.0 - 0.62 * 0.25 * (occ(q + T * 0.5) + occ(q - T * 0.5) + occ(q + B * 0.5) + occ(q - B * 0.5));
    }
    float bias = 0.0025 + 0.004 * (1.0 - lam);
    float shade = shadowAt(vShadow, bias);
    float tone = (0.34 + 0.66 * lam) * ao * mix(0.52, 1.0, shade);

    vec3 base;
    float ink = 0.0;
    bool pigment = vKind > 0.5 && (uSurvey < 0.5 || vReveal > 0.5);

    if (pigment) {
      // TREASURE: a watercolour wash. The colourist's pigment mottles, pools darker where the wash met the
      // edge, and leaves the paper showing on the side the light comes from.
      float mott = vnoise(uv * 2.3 + 3.1) * 0.6 + vnoise(uv * 6.1) * 0.4;
      vec3 wash = vTone < 0.5 ? uPigment : vTone < 1.5 ? uAccent : uEye;
      base = mix(wash * 1.12, wash * 0.74, mott);
      base = mix(base, wash * 0.52, 1.0 - smoothstep(0.0, 0.17, edge + (mott - 0.5) * 0.04));
      float hi = smoothstep(0.34, 0.5, dot(f, normalize(vec2(-1.0, 1.0))) + (mott - 0.5) * 0.25) * lam;
      base = mix(base, vec3(0.97, 0.93, 0.82), hi * 0.62);
      base *= mix(0.68, 1.06, tone);
      // Sepia only where it is dark, so the colour is the first thing the eye reads (GD-007).
      float cover = clamp((0.62 - tone) * 0.75, 0.0, 0.42);
      ink = hatch(uv, 0.9, 7.0, cover, 0.6) * 0.5;
    } else {
      // ROCK as a geologic map pattern, in block coordinates, so the strata run on across cubes and hardness
      // reads with no colour at all (GD-007, GD-074).
      float pat = 0.0;
      float vWet = clamp(vStress.z - 2.0, 0.0, 1.0);
      // Where shading hatch starts. Chalk must stay pale in the light: at 0.86 for every rock, its lit face carried
      // as much line as slate, and the pattern that tells the rocks apart was lost under the shading.
      float shadeFrom = vMat < 0.5 ? 0.6 : (vMat < 1.5 ? 0.68 : (vMat < 2.5 ? 0.72 : (vMat < 3.5 ? 0.64 : 0.62)));
      if (vMat < 0.5) {            // chalk: sparse stipple
        base = vec3(0.955, 0.925, 0.84);
        vec2 p = uv * 5.5, g = floor(p);
        float r = hash21(g + 3.3);
        float d = length(fract(p) - 0.25 - hash22(g) * 0.5);
        float aa = fwidth(p.x) * 1.2;
        pat = (r > 0.55 ? 1.0 - smoothstep(0.15 - aa, 0.15 + aa, d) : 0.0) * 0.72;
      } else if (vMat < 1.5) {     // limestone: horizontal bedding with brick ticks
        base = vec3(0.86, 0.80, 0.63);
        float y = vBlock.y * 3.0;
        float course = floor(y);
        float aa = fwidth(y) * 1.2;
        float bed = 1.0 - smoothstep(0.05, 0.05 + aa + 0.03, abs(fract(y) - 0.5));
        float u = (isX ? vBlock.z : vBlock.x) * 1.5 + course * 0.5;
        float tick = isY ? 0.0 : (1.0 - smoothstep(0.03, 0.03 + fwidth(u) * 1.2, abs(fract(u) - 0.5)));
        pat = isY ? hatch(uv, 0.0, 3.0, 0.12, 0.3) * 0.7 : max(bed, tick) * 0.8;
      } else if (vMat < 2.5) {     // flint: dense dark knots
        base = vec3(0.62, 0.60, 0.56);
        float e = cellEdge(uv * 3.6 + 9.0);
        float blob = smoothstep(0.1, 0.34, e + (vnoise(uv * 9.0) - 0.5) * 0.14);
        pat = blob * 0.82;
      } else if (vMat > 7.5) {     // blue ice: long soft fractures and caught air, gold where the sun has it, wet as it goes
        base = mix(vec3(0.74, 0.87, 0.94), vec3(0.86, 0.94, 0.97), vnoise(uv * 0.8 + 2.0));
        float c = uv.x * 0.8 + uv.y * 0.35 + (vnoise(uv * 0.6 + 7.0) - 0.5) * 2.2;
        float aa = fwidth(c) * 1.2;
        pat = (1.0 - smoothstep(0.02, 0.02 + aa + 0.02, abs(fract(c) - 0.5))) * 0.34;
        vec2 p = uv * 4.0, g = floor(p);
        float d = length(fract(p) - 0.25 - hash22(g) * 0.5);
        float ab = fwidth(p.x) * 1.2;
        if (hash21(g + 2.7) > 0.74) pat = max(pat, (1.0 - smoothstep(0.03, 0.03 + ab, abs(d - 0.14))) * 0.4);
        float sun = smoothstep(0.83, 0.9, dot(N, uLight)) * shade * (1.0 - step(0.5, vLoose));
        base = mix(base, vec3(1.0, 0.90, 0.58), sun * 0.62);
        base = mix(base, vec3(0.45, 0.72, 0.86), vWet * (0.35 + 0.4 * smoothstep(0.45, 0.55, vnoise(uv * 3.0 + 11.0))));
      } else if (vMat > 6.5) {     // opal: milk white, broken into small pale flecks of colour that shift as the block turns
        base = vec3(0.94, 0.93, 0.89);
        vec2 p = uv * 4.2, g = floor(p);
        float r = hash21(g + 5.7);
        float lit = 0.5 + 0.5 * sin(r * 40.0 + vLocal.x * 0.6 + dot(N, vec3(5.0, 7.0, 3.0)));
        vec3 play = r < 0.34 ? vec3(0.36, 0.74, 0.66) : r < 0.67 ? vec3(0.48, 0.60, 0.88) : vec3(0.90, 0.56, 0.62);
        base = mix(base, play, 0.22 + 0.5 * lit * step(0.3, hash21(g + 1.9)));
        float e = cellEdge(uv * 2.6 + 4.0);
        pat = (1.0 - smoothstep(0.02, 0.02 + fwidth(uv.x) * 3.0 + 0.03, e)) * 0.34;
      } else if (vMat > 5.5) {     // red desert rock: short broken dashes in wandering beds
        base = vec3(0.86, 0.56, 0.40);
        float along = isX ? vBlock.z : vBlock.x;
        float y = (isY ? uv.y * 1.6 + uv.x * 0.3 : vBlock.y * 2.6) + (vnoise(vec2(along * 0.7, vBlock.y)) - 0.5) * 0.9;
        float aa = fwidth(y) * 1.2;
        float dash = step(0.42, hash21(vec2(floor(along * 1.7 + floor(y) * 0.37), floor(y))));
        pat = (1.0 - smoothstep(0.04, 0.04 + aa + 0.03, abs(fract(y) - 0.5))) * dash * 0.55;
      } else if (vMat > 4.5) {     // dry sandstone: grains, and cross-beds that lean one way and then the other
        base = vec3(0.95, 0.82, 0.55);
        float along = (isX ? vBlock.z : vBlock.x), bedOf = floor((vBlock.y + 0.5) / 2.0);
        float lean = mod(bedOf, 2.0) < 0.5 ? 0.55 : -0.55;
        float c = isY ? uv.x * 0.6 + uv.y * 1.1 + sin(uv.x * 0.9) * 0.5 : vBlock.y * 2.0 + along * lean + (vnoise(vec2(along, bedOf) * 0.7) - 0.5) * 0.6;
        float aa = fwidth(c) * 1.2;
        pat = (1.0 - smoothstep(0.03, 0.03 + aa + 0.03, abs(fract(c) - 0.5))) * 0.42;
        vec2 p = uv * 9.0, g = floor(p);
        float d = length(fract(p) - 0.25 - hash22(g) * 0.5);
        pat = max(pat, hash21(g + 8.1) > 0.7 ? (1.0 - smoothstep(0.1, 0.1 + fwidth(p.x) * 1.2, d)) * 0.5 : 0.0);
      } else if (vMat > 3.5) {     // paper shale: leaves on its sides, a faint ripple on the flat a sheet lifts by
        base = vec3(0.89, 0.84, 0.74);
        if (isY) {
          float c = (uv.x * 0.5 + uv.y) * 1.2 + (vnoise(uv * 0.9 + 4.0) - 0.5) * 2.4;
          float aa = fwidth(c) * 1.2;
          pat = (1.0 - smoothstep(0.03, 0.03 + aa + 0.03, abs(fract(c) - 0.5))) * 0.4;
        } else {
          float y = vBlock.y * 6.0 + (vnoise(vec2((isX ? vBlock.z : vBlock.x) * 0.8, vBlock.y * 2.0)) - 0.5) * 0.35;
          float aa = fwidth(y) * 1.2;
          float leaf = 0.22 + 0.4 * step(0.6, hash21(vec2(floor(y), 3.0)));
          pat = (1.0 - smoothstep(0.03, 0.03 + aa + 0.02, abs(fract(y) - 0.5))) * leaf;
        }
      } else {                     // slate: diagonal cleavage
        base = vec3(0.64, 0.68, 0.70);
        float c = (vBlock.x + vBlock.y * 1.6 + vBlock.z * 0.7) * 3.6 + (vnoise(uv * 2.2) - 0.5) * 0.5;
        float aa = fwidth(c) * 1.2;
        pat = (1.0 - smoothstep(0.08, 0.08 + aa + 0.04, abs(fract(c) - 0.5))) * 0.72;
      }

      // Foxing: a faint stain of the pigment, on rock close to the specimen. A warning, before any colour shows.
      if (vFox > 0.0) {
        float sp = smoothstep(0.34, 0.74, vnoise(uv * 3.4 + 21.0) * 0.55 + vnoise(uv * 11.0) * 0.45);
        base = mix(base, uPigment, vFox * (0.2 + 0.32 * sp));
      }
      base *= mix(0.8, 1.02, tone);

      // Survey: this face counts the treasure cubes along its line. Digit from a generated atlas.
      float clear = 1.0;
      if (uSurvey > 0.5) {
        float count = isX ? vClue.x : (isY ? vClue.y : vClue.z);
        vec2 d = isX ? vec2(-NO.x * vLocal.z, vLocal.y) : (isY ? vec2(vLocal.x, -NO.y * vLocal.z) : vec2(NO.z * vLocal.x, vLocal.y));
        vec2 at = clamp(d * 1.24 + 0.5, 0.0, 1.0);
        float digit = texture2D(uDigits, vec2((floor(count + 0.5) + at.x) / 10.0, at.y)).r;
        float halo = 1.0 - smoothstep(0.28, 0.4, length(d));
        clear = 1.0 - halo * 0.92;
        ink = max(ink, digit * (count < 0.5 ? 0.55 : 1.0));
      }
      float cover = clamp((shadeFrom - tone) * 0.62, 0.0, 0.62);
      float h = hatch(uv, 0.78, 7.5, cover, 0.7);
      if (tone < shadeFrom - 0.3) h = max(h, hatch(uv, -0.78, 7.5, (shadeFrom - 0.3 - tone) * 0.8, 0.7));
      if (tone < 0.33) h = max(h, hatch(uv, 0.0, 9.0, (0.33 - tone) * 1.3, 0.7));
      ink = max(ink, max(pat, h * 0.85) * clear);
    }

    // CRACKS: jagged ink, more of it as the bond tires. Blows and fatigue both draw here.
    if (vStress.x > 0.02) {
      float e = cellEdge(uv * 3.1 + vBlock.yz * 0.4);
      float reach = step(vnoise(uv * 1.7 + 5.0), vStress.x * 1.5 + 0.1);
      float aa = fwidth(uv.x) * 3.1 * 1.3;
      ink = max(ink, (1.0 - smoothstep(0.015, 0.04 + aa, e)) * reach);
    }
    // A chipped cube carries the marks of the blows it has already taken.
    if (vStress.z > 0.02 && vStress.z < 1.5) {
      float e = cellEdge(f * 6.0 + 3.0);
      float near = 1.0 - smoothstep(0.1, 0.13 + 0.26 * vStress.z, length(f));
      ink = max(ink, (1.0 - smoothstep(0.04, 0.16, e)) * near);
    }
    vec3 col = mix(base, uInk, ink);

    // STRAIN: red ticks over a tiring bond. The one read of the load on the rock itself.
    if (vStress.y > ${FATIGUE_FROM.toFixed(3)}) {
      float s = clamp((vStress.y - ${FATIGUE_FROM.toFixed(3)}) / ${(1 - FATIGUE_FROM).toFixed(3)}, 0.0, 1.0);
      float r = hatch(uv, 2.2, 10.0, 0.26 + 0.42 * s, 0.9);
      col = mix(col, vec3(0.72, 0.09, 0.07), r * 0.92);
    }

    // The cube's own outline, in slightly wandering ink.
    float aa = fwidth(edge);
    float wob = (vnoise(uv * 5.3) - 0.5) * 0.016;
    float w = max(0.017, aa * 0.75);
    float line = 1.0 - smoothstep(w, w + aa * 1.2, edge + wob);
    col = mix(col, uInk, line * 0.92);

    // Marked to be blasted: the wash over the whole face and a thick red edge, so it never reads as the tool's own mark.
    if (vHover > 1.5) {
      float w3 = max(0.07, aa * 1.8);
      float l3 = 1.0 - smoothstep(w3, w3 + aa * 1.2, edge);
      col = mix(mix(col, vec3(0.95, 0.45, 0.16), vKind > 0.5 ? 0.0 : 0.5), vec3(0.69, 0.09, 0.06), l3);
    } else if (vHover > 0.5) {
      float w2 = max(0.05, aa * 1.5);
      float l2 = 1.0 - smoothstep(w2, w2 + aa * 1.2, edge);
      col = vKind > 0.5 ? mix(col, vec3(0.72, 0.09, 0.07), l2) : mix(mix(col, vec3(1.0, 0.94, 0.66), 0.55), uInk, l2);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;


const OUTLINE_VERT = `
  uniform float uGrow;
  void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position * (1.0 + uGrow), 1.0); }
`;
const OUTLINE_FRAG = `
  uniform vec3 uInk;
  void main() { gl_FragColor = vec4(uInk, 1.0); }
`;



const GHOST_VERT = `
  attribute float aKind;
  attribute float aMark;
  varying vec3 vLocal, vNormalO;
  varying float vBlast;
  void main() {
    vLocal = position; vNormalO = normal;
    vBlast = aMark > 1.5 ? 1.0 + step(0.5, aKind) : 0.0;
    gl_Position = aKind > 0.5 || vBlast > 0.5 ? projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const GHOST_FRAG = `
  uniform vec3 uPigment;
  uniform float uStrength;
  varying vec3 vLocal, vNormalO;
  varying float vBlast;
  void main() {
    vec3 an = abs(vNormalO);
    vec2 f = an.x > 0.5 ? vLocal.zy : (an.y > 0.5 ? vLocal.xz : vLocal.xy);
    float edge = 0.5 - max(abs(f.x), abs(f.y));
    float line = 1.0 - smoothstep(0.02, 0.07, edge);
    // The rock a stick would take, deep in the block: what the player is asked to light is seen before it is lit.
    if (vBlast > 0.5 && vBlast < 1.5) { gl_FragColor = vec4(0.69, 0.09, 0.06, 0.08 + 0.5 * line); return; }
    float a = 0.1 + 0.3 * line;
    // Treasure the charge would crack.
    if (vBlast > 1.5 && uStrength > 0.0) { gl_FragColor = vec4(0.72, 0.09, 0.07, 0.5 + 0.4 * line); return; }
    gl_FragColor = vec4(uPigment, a * uStrength);
  }
`;

const DEPTH_VERT = `
  void main() {
    #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    #else
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
    #endif
  }
`;




const BENCH_VERT = `
  uniform mat4 uShadowMat;
  varying vec3 vWorld;
  varying vec4 vShadow;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz; vShadow = uShadowMat * w;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const BENCH_FRAG = `
  precision highp float;
  uniform vec3 uInk;
  uniform float uR, uBack, uStrength, uFront, uFade;
  varying vec3 vWorld;
  varying vec4 vShadow;
  ${NOISE}
  ${SHADOW_FN}
  void main() {
    vec2 p = vWorld.xz;
    float s = 1.0 - shadowAt(vShadow, 0.002);
    float back = p.y + uBack;                       // how far this side of the far edge
    float side = 1.0 - smoothstep(0.72, 1.0, abs(p.x) / (uR * 6.2));
    float near = mix(uFront, 1.0, 1.0 - smoothstep(uR * uFade, uR * (uFade + 2.5), p.y));
    // Boards run away from the eye, so the seams converge and the sheet gets a ground. Ends are staggered.
    float w = uR * 0.82, u = p.x / w + 0.5, board = floor(u), fu = fract(u);
    float aa = fwidth(u);
    float seam = 1.0 - smoothstep(0.012, 0.012 + aa * 1.4, min(fu, 1.0 - fu));
    float run = p.y / (uR * 4.6) + hash21(vec2(board, 3.0)), fr = fract(run), ra = fwidth(run);
    float butt = 1.0 - smoothstep(0.004, 0.004 + ra * 1.4, min(fr, 1.0 - fr));
    float tint = hash21(vec2(board, floor(run)));
    // Grain: long lines that swell and break, never a solid tone.
    vec2 g = vec2(p.x * (9.0 / uR) + (vnoise(vec2(p.x * 2.0, p.y * 0.35) + board * 7.0) - 0.5) * 1.6, p.y * 0.4);
    float grain = hatch(g, 0.0, 1.6, 0.1 + 0.26 * vnoise(vec2(g.x * 0.8 + board * 5.0, p.y * 1.1 / uR)), 0.5);
    float edgeA = fwidth(back);
    float lip = 1.0 - smoothstep(uR * 0.03, uR * 0.03 + edgeA * 1.2, back);
    float far = smoothstep(0.0, uR * 1.6, back);
    float ink = max(max(seam, butt) * 0.5, grain * (0.16 + 0.1 * tint) * far);
    // Fine and nearly straight: at 2.4 lines a unit with a wobble of 0.9 the shadow read as cobbles, not as hatching.
    float h = hatch(p, 0.7, 5.0, 0.42, 0.22);
    float h2 = hatch(p, -0.7, 5.0, 0.24, 0.22);
    ink = max(ink, max(h, h2) * s * 0.55);
    ink = max(ink, s * 0.2);
    ink = max(ink * uStrength, lip * 0.8 * max(uStrength, 0.6));
    float wash = (0.16 + 0.12 * tint) * uStrength;
    float a = ink + wash * (1.0 - ink);
    vec3 col = mix(vec3(0.63, 0.43, 0.18), uInk, ink / max(a, 0.001));
    gl_FragColor = vec4(col, a * side * near);
  }
`;


const GLORY_VERT = `
  varying vec2 vP;
  void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const GLORY_FRAG = `
  precision highp float;
  uniform vec3 uInk;
  uniform float uGrow, uSpin;
  varying vec2 vP;
  void main() {
    float r = length(vP), a = atan(vP.y, vP.x) / 6.2831853 + uSpin;
    float n = a * 24.0, id = floor(n), f = abs(fract(n) - 0.5) * 2.0;
    float odd = mod(id, 2.0);
    float reach = mix(0.74, 1.0, odd) * uGrow;
    float t = clamp(r / max(reach, 0.001), 0.0, 1.0);
    float wide = mix(0.4, 0.62, odd) * (1.0 - t * 0.55);
    float aa = fwidth(r) * 24.0 / (6.2831853 * max(r, 0.02)) * 2.0;
    float ray = (1.0 - smoothstep(wide - aa, wide + aa, f)) * (1.0 - smoothstep(0.55, 1.0, t));
    float rim = (1.0 - smoothstep(0.02, 0.02 + aa * 1.4, abs(f - wide))) * (1.0 - smoothstep(0.5, 0.9, t));
    float glow = (1.0 - smoothstep(0.0, 0.85, r)) * 0.4 * uGrow;
    vec3 gold = vec3(0.96, 0.71, 0.13);
    float alpha = max(max(ray * 0.62, glow), rim * 0.5);
    gl_FragColor = vec4(mix(gold, uInk, rim * 0.55), alpha);
  }
`;


const BRASS_VERT = `
  varying vec3 vN, vV, vW;
  varying vec2 vU;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; vU = uv; vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const BRASS_FRAG = `
  precision highp float;
  uniform vec3 uInk, uLight, uBrass;
  uniform float uTicks, uRockR;
  varying vec3 vN, vV, vW;
  varying vec2 vU;
  ${NOISE}
  void main() {
    vec3 N = normalize(vN), V = normalize(vV);
    float lam = max(dot(N, uLight), 0.0);
    float rim = dot(N, V);
    float tone = 0.3 + 0.7 * lam;
    vec3 col = uBrass * mix(0.62, 1.1, tone);
    col = mix(col, vec3(0.98, 0.93, 0.74), smoothstep(0.86, 0.97, dot(N, normalize(uLight + V))) * 0.8);
    // Lines running along the tube. Across it, with a wobble, they made blotchy tiger stripes on the first render.
    float c = clamp((0.62 - tone) * 0.7, 0.0, 0.5);
    float l = hatch(vec2(vU.y * 8.0, 0.0), 0.0, 1.0, c, 0.0);
    if (uTicks > 0.0) {
      float t = fract(vU.x * uTicks);
      float aa = fwidth(vU.x * uTicks);
      float mark = 1.0 - smoothstep(0.03, 0.03 + aa * 1.3, abs(t - 0.5));
      l = max(l, mark * step(0.25, abs(vU.y - 0.5)) * 0.9);
    }
    col = mix(col, uInk, max(l, 1.0 - smoothstep(0.2, 0.38, rim)));
    // Brass in front of the rock goes faint. Rings ignore picking, so a solid ring would hide cubes a tap still
    // reaches, and the middle rings cross the very centre of the block at rest.
    float across = length(cross(vW, V));
    float over = (1.0 - smoothstep(uRockR, uRockR + 0.6, across)) * step(0.0, dot(vW, V));
    gl_FragColor = vec4(col, mix(1.0, 0.16, over));
  }
`;

const DUST_VERT = `
  attribute float aSize;
  attribute float aLife;
  varying float vLife;
  uniform float uPx;
  void main() {
    vLife = aLife;
    vec4 mv = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aLife > 0.0 ? uPx * aSize / -mv.z : 0.0;
  }
`;
const DUST_FRAG = `
  uniform vec3 uInk;
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.32, 0.5, d)) * min(1.0, vLife * 2.5);
    if (a < 0.02) discard;
    gl_FragColor = vec4(uInk, a * 0.85);
  }
`;

export class PlateView {
  constructor(canvas) {
    this.canvas = canvas;
    const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0x000000, 0);
    this.renderer = r;
    this.coarse = matchMedia('(pointer: coarse)').matches;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
    this.zoom = 1;
    this.zoomGoal = 1;
    this.knock = 0;
    this.spill = this.spillGoal = 0;
    this.onTitle = false;
    this.fit = null;    
    this.fitGoal = { x: 0, y: 0, w: 1, h: 1 };
    this.shadowSize = this.coarse ? 1024 : 2048;
    this.shadowTarget = new THREE.WebGLRenderTarget(this.shadowSize, this.shadowSize, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
      depthTexture: new THREE.DepthTexture(this.shadowSize, this.shadowSize, THREE.UnsignedIntType),
    });
    this.shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
    this.shadowMat = new THREE.Matrix4();
    this.depthMaterial = new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: 'void main(){gl_FragColor=vec4(1.0);}', side: THREE.DoubleSide });
    this.digits = this.makeDigits();
    this.shared = {
      uShadow: { value: this.shadowTarget.depthTexture },
      uShadowTexel: { value: 1 / this.shadowSize },
      uShadowMat: { value: this.shadowMat },
      uInk: { value: rgb(INK) },
      uLight: { value: LIGHT.clone() },
    };
    this.makeDust();
    this.lastStress = 0;
    this.time = 0;
    this.idle = 0;
    this.dirty = true;
    this.maxPx = 2;
    this.eye = new Float32Array(32);
    this.game = null;
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  makeDigits() {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 640, 64);
    g.fillStyle = '#fff';
    g.font = '52px "IM Fell English", Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d < 10; d++) g.fillText(String(d), d * 64 + 32, 34);
    const t = new THREE.CanvasTexture(c);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  }

  makeDust() {
    const g = new THREE.BufferGeometry();
    this.dust = { pos: new Float32Array(MAX_DUST * 3), vel: new Float32Array(MAX_DUST * 3), size: new Float32Array(MAX_DUST), life: new Float32Array(MAX_DUST), at: 0 };
    g.setAttribute('position', new THREE.BufferAttribute(this.dust.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.dust.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aLife', new THREE.BufferAttribute(this.dust.life, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, uniforms: { uInk: this.shared.uInk, uPx: { value: 300 } } });
    this.dustPoints = new THREE.Points(g, m);
    this.dustPoints.frustumCulled = false;
    this.dustPoints.renderOrder = 5;
    this.scene.add(this.dustPoints);
  }

  
  setGame(game) {
    this.clearGame();
    this.game = game;
    const b = game.block, n = b.n;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const tones = new Float32Array(n);
    const cell = new Float32Array(n * 3), kind = new Float32Array(n), mat = new Float32Array(n), fox = new Float32Array(n), clue = new Float32Array(n * 3);
    const survey = !!game.level.survey;
    const near = this.treasureDistance();
    for (let i = 0; i < n; i++) {
      const [x, y, z] = b.xyz(i);
      cell[i * 3] = x; cell[i * 3 + 1] = y; cell[i * 3 + 2] = z;
      kind[i] = game.original[i] === TREASURE ? 1 : 0;
      tones[i] = kind[i] ? game.spec.cells(x, y, z).tone || 0 : 0;
      mat[i] = game.originalMat[i];
      fox[i] = survey || kind[i] ? 0 : near[i] === 1 ? 0.8 : near[i] === 2 ? 0.28 : 0;
      if (survey) { clue[i * 3] = b.countAlong(x, y, z, 0); clue[i * 3 + 1] = b.countAlong(x, y, z, 1); clue[i * 3 + 2] = b.countAlong(x, y, z, 2); }
    }
    this.values = [];
    const inst = (name, array, size, usage) => {
      const v = perCube(array, size);
      v.attribute = new THREE.InstancedBufferAttribute(v.out, size);
      if (usage) v.attribute.setUsage(usage);
      geo.setAttribute(name, v.attribute);
      this.values.push(v);
      return v;
    };
    inst('aCell', cell, 3);
    inst('aKind', kind, 1);
    inst('aTone', tones, 1);
    inst('aMat', mat, 1);
    this.foxHide = inst('aFox', new Float32Array(fox), 1, THREE.DynamicDrawUsage);
    this.fox = fox;
    inst('aClue', clue, 3);
    this.stress = inst('aStress', new Float32Array(n * 3), 3, THREE.DynamicDrawUsage);
    this.flags = inst('aFlags', new Float32Array(n * 2), 2, THREE.DynamicDrawUsage);
    this.mark = inst('aMark', new Float32Array(n), 1, THREE.DynamicDrawUsage);
    this.calm = new Uint8Array(n);
    this.marked = '|';
    this.occData = new Uint8Array(n);
    this.occ = new THREE.Data3DTexture(this.occData, b.nx, b.ny, b.nz);
    this.occ.format = THREE.RedFormat; this.occ.type = THREE.UnsignedByteType;
    this.occ.minFilter = this.occ.magFilter = THREE.LinearFilter;
    this.occ.wrapS = this.occ.wrapT = this.occ.wrapR = THREE.ClampToEdgeWrapping;
    this.occ.unpackAlignment = 1;

    this.uniforms = {
      ...this.shared,
      uOcc: { value: this.occ },
      uDigits: { value: this.digits },
      uDims: { value: new THREE.Vector3(b.nx, b.ny, b.nz) },
      uPigment: { value: rgb(game.level.pigment) },
      uAccent: { value: rgb(game.level.accent || game.level.pigment) },
      uEye: { value: rgb(game.level.eye || game.level.pigment) },
      uSurvey: { value: survey ? 1 : 0 },
    };
    const material = new THREE.ShaderMaterial({ vertexShader: CUBE_VERT, fragmentShader: CUBE_FRAG, uniforms: this.uniforms });
    this.packer = new Packer(n);
    this.places = new Float32Array(n * 16);   
    this.cubes = new THREE.InstancedMesh(geo, material, n);
    this.cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.cubes.frustumCulled = false;
    this.scene.add(this.cubes);

    const outline = new THREE.ShaderMaterial({ vertexShader: OUTLINE_VERT, fragmentShader: OUTLINE_FRAG, side: THREE.BackSide, uniforms: { uInk: this.shared.uInk, uGrow: { value: OUTLINE } } });
    this.outline = new THREE.InstancedMesh(geo, outline, n);
    this.outline.instanceMatrix = this.cubes.instanceMatrix;
    this.outline.frustumCulled = false;
    this.scene.add(this.outline);

    this.ghostUniforms = { uPigment: this.uniforms.uPigment, uStrength: { value: survey ? 0 : 1 } };
    const ghost = new THREE.ShaderMaterial({ vertexShader: GHOST_VERT, fragmentShader: GHOST_FRAG, uniforms: this.ghostUniforms, transparent: true, depthTest: false, depthWrite: false });
    this.ghost = new THREE.InstancedMesh(geo, ghost, n);
    this.ghost.instanceMatrix = this.cubes.instanceMatrix;
    this.ghost.frustumCulled = false;
    this.ghost.renderOrder = 4;
    this.ghost.visible = !survey;
    this.scene.add(this.ghost);

    this.spill = this.spillGoal = 0;
    this.makeBench();
    this.makeGlory();
    this.makeStick();
    this.makeCradle();
    this.exposedCache = new Uint8Array(n);
    this.looseMark = new Uint8Array(n);
    this.lastRock = -1;
    this.refreshStructure();
    this.refreshStress();
    this.fitShadow();
    this.drawn = new Float32Array(n * 16 + 4).fill(NaN);   
    this.stressWas = NaN;
    this.dirty = true;
    this.resize();
    this.syncCubes();
  }

  
  setQuality({ px, shadow }) {
    this.maxPx = px;
    const base = this.coarse ? 1024 : 2048, size = Math.round(base * shadow);
    if (size !== this.shadowSize) {
      this.shadowSize = size;
      this.shadowTarget.setSize(size, size);
      this.shared.uShadowTexel.value = 1 / size;
    }
    this.resize();
  }

  
  
  moved() {
    const a = this.places, was = this.drawn, q = this.game.q;
    let turned = false;
    for (let i = 0; i < a.length; i++) if (!(Math.abs(a[i] - was[i]) < SAME)) { turned = true; break; }
    for (let c = 0; c < 4; c++) if (!(Math.abs(q[c] - was[a.length + c]) < SAME)) turned = true;
    this.cast = turned || this.dirty || this.won > 0 || this.stick.visible;
    if (this.cast || this.boom.visible || this.dustAlive) return true;
    const P = this.camera.projectionMatrix.elements, W = this.camera.matrixWorld.elements;
    for (let i = 0; i < 16; i++) if (Math.abs(P[i] - this.eye[i]) > 1e-5 || Math.abs(W[i] - this.eye[16 + i]) > 1e-4) return true;
    return false;
  }

  remember() {
    const a = this.places;
    this.drawn.set(a);
    this.drawn.set(this.game.q, a.length);
    this.eye.set(this.camera.projectionMatrix.elements);
    this.eye.set(this.camera.matrixWorld.elements, 16);
    this.dirty = false;
    this.idle = 0;
  }

  clearGame() {
    if (!this.game) return;
    for (const m of [this.cubes, this.outline, this.ghost]) { this.scene.remove(m); m.material.dispose(); }
    this.cubes.geometry.dispose();
    this.cubes.dispose();
    this.occ.dispose();
    this.scene.remove(this.bench); this.bench.geometry.dispose(); this.bench.material.dispose();
    for (const m of [this.glory, this.chips, this.chipEdge]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose?.(); }
    for (const o of [this.stick, this.boom]) { this.scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); }); }
    this.scene.remove(this.cradle);
    this.cradle.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.game = null;
  }

  
  treasureDistance() {
    const { game } = this, b = game.block;
    const out = new Uint8Array(b.n);
    const tested = [];
    for (let i = 0; i < b.n; i++) if (game.original[i] === TREASURE) tested.push(b.xyz(i));
    for (let i = 0; i < b.n; i++) {
      if (game.original[i] !== ROCK) continue;
      const [x, y, z] = b.xyz(i);
      let best = 9;
      for (const t of tested) {
        const d = Math.abs(x - t[0]) + Math.abs(y - t[1]) + Math.abs(z - t[2]);
        if (d < best) best = d;
        if (best === 1) break;
      }
      out[i] = best;
    }
    return out;
  }

  makeBench() {
    const R = this.game.radius, back = R * (this.onTitle ? 3.4 : 6), front = R * 6;
    const g = new THREE.PlaneGeometry(R * 12.4, back + front).rotateX(-Math.PI / 2).translate(0, 0, (front - back) / 2);
    const m = new THREE.ShaderMaterial({
      vertexShader: BENCH_VERT, fragmentShader: BENCH_FRAG, transparent: true, depthWrite: false,
      uniforms: { ...this.shared, uR: { value: R }, uBack: { value: back }, uStrength: { value: this.onTitle ? 0.75 : 1 }, uFront: { value: this.onTitle ? 0.1 : 0.45 }, uFade: { value: this.onTitle ? 0.1 : 1.5 } },
    });
    this.bench = new THREE.Mesh(g, m);
    
    this.bench.position.y = this.onTitle ? this.game.benchY : this.game.floorY;
    this.bench.renderOrder = -2;
    this.scene.add(this.bench);
  }

  
  makeGlory() {
    const R = this.game.radius;
    this.glory = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: GLORY_VERT, fragmentShader: GLORY_FRAG, transparent: true, depthWrite: false,
      uniforms: { uInk: this.shared.uInk, uGrow: { value: 0 }, uSpin: { value: 0 } },
    }));
    this.glory.scale.setScalar(R * 2.1);
    this.glory.renderOrder = -1;
    this.glory.visible = false;
    this.scene.add(this.glory);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.chips = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), CHIPS);
    this.chipEdge = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), CHIPS);
    const colours = [this.game.level.pigment, '#f2bd1d', '#ec6f9c', '#6fa8e6', '#7cc06f'];
    for (let i = 0; i < CHIPS; i++) this.chips.setColorAt(i, new THREE.Color(colours[i % colours.length]).convertLinearToSRGB());
    for (const m of [this.chips, this.chipEdge]) { m.frustumCulled = false; m.visible = false; this.scene.add(m); }
    this.won = 0;
  }

  win() {
    const R = this.game.radius;
    this.won = 1e-6;
    this.glory.visible = true;
    if (STILL.matches) return;
    this.chipAt = [];
    for (let i = 0; i < CHIPS; i++) {
      const a = Math.random() * 6.283, up = 0.35 + Math.random() * 0.9, v = R * (1.1 + Math.random() * 1.5);
      this.chipAt.push({ x: 0, y: 0, z: 0, vx: Math.cos(a) * v, vy: up * R * 2.2, vz: Math.sin(a) * v * 0.6, s: R * (0.045 + Math.random() * 0.06), w: 2 + Math.random() * 6, ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize() });
    }
    this.chips.visible = this.chipEdge.visible = true;
    this.puff(0, 0, 0, 90, R * 1.5, 0.16);
  }

  
  makeStick() {
    const flat = (c, side) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).convertLinearToSRGB(), side: side || THREE.FrontSide, toneMapped: false });
    const g = this.stick = new THREE.Group();
    const put = (geo, colour, y, grow = 1.16) => {
      const m = new THREE.Mesh(geo, flat(colour)), o = new THREE.Mesh(geo, flat(INK, THREE.BackSide));
      o.scale.set(grow, 1 + (grow - 1) * 0.5, grow);
      m.add(o);
      m.position.y = y;
      g.add(m);
      return m;
    };
    put(new THREE.CylinderGeometry(0.27, 0.27, 1.15, 14), '#c8321d', 0.45);
    for (const y of [0.12, 0.78]) put(new THREE.CylinderGeometry(0.285, 0.285, 0.13, 14), '#fbf6e6', y, 1.02);
    this.wick = put(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(0, 0.5, 0), '#8c6a3a', 1.02, 1.7);
    this.spark = put(new THREE.OctahedronGeometry(0.2), '#f2bd1d', 1.6, 1.35);
    g.visible = false;
    this.scene.add(g);
    this.boom = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe9b0').convertLinearToSRGB(), transparent: true, depthWrite: false, toneMapped: false }));
    this.boom.visible = false;
    this.boom.renderOrder = 6;
    this.scene.add(this.boom);
    this.boomAt = 0;
    this.sparkAt = 0;
  }

  
  setStick(at, left = null) {
    const g = this.stick;
    if (!g) return;
    if (g.visible !== !!at) this.dirty = true;
    g.visible = !!at;
    if (!at) return;
    const n = [0, 0, 0];
    n[at.axis] = at.dir;
    const [x, y, z] = rotate(this.game.q, n), p = this.game.worldOf(at.i);
    g.position.set(p[0] + x * 0.42, p[1] + y * 0.42, p[2] + z * 0.42);
    g.quaternion.setFromUnitVectors(UP, (this.stickN ||= new THREE.Vector3()).set(x, y, z));
    const long = 0.06 + 0.55 * (left ?? 1);
    this.wick.scale.y = long;
    this.spark.visible = left != null;
    if (left == null) return;
    this.spark.position.y = 1.04 + long;
    if (STILL.matches) return;
    this.spark.rotation.y = this.time * 5;
    this.spark.scale.setScalar(1 + 0.22 * Math.sin(this.time * 11));
    if (this.time - this.sparkAt > 0.09) {
      this.sparkAt = this.time;
      const h = 1.04 + long + 0.42;
      this.puff(p[0] + x * h, p[1] + y * h, p[2] + z * h, 2, 1.1, 0.07);
    }
  }

  blast(e) {
    this.puff(e.x, e.y, e.z, 130, 8, 0.24);
    if (STILL.matches) return;   
    this.knock = Math.max(this.knock, 1.6);
    this.boom.position.set(e.x, e.y, e.z);
    this.boom.visible = true;
    this.boomAt = this.time;
  }

  stepBlast() {
    if (!this.boom.visible) return;
    const t = (this.time - this.boomAt) / 0.38;
    if (t >= 1) { this.boom.visible = false; return; }
    this.boom.scale.setScalar(1 + 2.4 * (1 - (1 - t) ** 3));
    this.boom.material.opacity = 0.85 * (1 - t) ** 1.5;
  }

  stepWin(dt) {
    if (!this.won) return;
    this.won += dt;
    const t = STILL.matches ? 1 : Math.min(1, this.won / 0.7), u = this.glory.material.uniforms;
    u.uGrow.value = 1 - (1 - t) ** 3;
    if (!STILL.matches) u.uSpin.value += dt * 0.006;
    
    const d = this.camera.getWorldDirection(this.glory.position);
    d.multiplyScalar(this.game.radius * 1.6);
    this.glory.quaternion.copy(this.camera.quaternion);
    if (!this.chips.visible) return;
    const m = (this.chipM ||= new THREE.Matrix4()), q = (this.chipQ ||= new THREE.Quaternion());
    const pos = (this.chipP ||= new THREE.Vector3()), sc = (this.chipS ||= new THREE.Vector3());
    const R = this.game.radius, floor = this.game.floorY;
    this.chipAt.forEach((c, i) => {
      c.vy -= R * 2.6 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      
      if (c.y < floor + c.s / 2) { c.y = floor + c.s / 2; c.vx = c.vz = c.vy = 0; c.w = 0; c.turn = Math.round((c.turn || 0) / 1.5708) * 1.5708; c.ax.set(0, 1, 0); }
      c.turn = (c.turn || 0) + c.w * dt;
      q.setFromAxisAngle(c.ax, c.turn);
      pos.set(c.x, c.y, c.z);
      this.chips.setMatrixAt(i, m.compose(pos, q, sc.setScalar(c.s)));
      this.chipEdge.setMatrixAt(i, m.compose(pos, q, sc.setScalar(c.s * 1.22)));
    });
    this.chips.instanceMatrix.needsUpdate = this.chipEdge.instanceMatrix.needsUpdate = true;
  }

  
  
  makeCradle() {
    
    
    
    const { game } = this, b0 = game.block, tube = 0.07 + game.radius * 0.01;
    const gap = 0.22 + game.radius * 0.012;
    const R0 = Math.hypot(b0.nx, b0.nz) / 2 + 0.35;
    const R1 = Math.max(R0 + gap, game.radius * 0.92), R2 = R1 + gap;
    this.ringRadius = R2 + tube;
    const brass = (ticks, tone = '#c49a3c') => new THREE.ShaderMaterial({
      vertexShader: BRASS_VERT, fragmentShader: BRASS_FRAG,
      transparent: true,
      uniforms: { uInk: this.shared.uInk, uLight: this.shared.uLight, uBrass: { value: rgb(tone) }, uTicks: { value: ticks }, uRockR: { value: Math.max(b0.nx, b0.ny, b0.nz) * 0.58 } },
    });
    const dark = brass(0, '#9d7a2e'), plain = brass(0);
    const torus = (r, ticks) => new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 120), brass(ticks));
    const rod = (a, b, rad = tube * 0.62) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, d.length(), 10), dark);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      return m;
    };
    const stud = (x, y, z, r = tube * 1.5) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), plain); s.position.set(x, y, z); return s; };
    const v = (x, y, z) => new THREE.Vector3(x, y, z);

    this.cradle = new THREE.Group();
    this.scene.add(this.cradle);

    
    
    const yFoot = game.benchY;
    const Ra = R2 + gap;
    this.cradle.add(rod(v(0, yFoot, 0), v(0, -R2, 0), tube * 0.95));
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 0.34, R0 * 0.4, tube * 1.6, 28), dark);
    foot.position.y = yFoot + tube * 0.8;
    this.cradle.add(foot);
    
    if (!this.onTitle) {
      const post = rod(v(0, game.floorY, 0), v(0, yFoot, 0), tube * 1.5), uv = post.geometry.attributes.uv;
      
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
      this.cradle.add(post);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 0.3, R0 * 0.46, tube * 2, 28), dark);
      base.position.y = game.floorY + tube;
      this.cradle.add(base);
    }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(Ra, tube * 0.8, 8, 80, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), dark);
    this.cradle.add(arc);
    this.cradle.add(rod(v(0, R2, 0), v(0, Ra, 0)), stud(0, Ra, 0), stud(0, -Ra, 0));
    this.frameX = R2 + tube;
    this.frameTop = Ra + tube;

    this.gOuter = new THREE.Group();
    this.gMiddle = new THREE.Group();
    this.gInner = new THREE.Group();
    this.cradle.add(this.gOuter);
    this.gOuter.add(this.gMiddle);
    this.gMiddle.add(this.gInner);

    this.gOuter.add(torus(R2, 72), stud(0, R2, 0), stud(0, -R2, 0));
    this.gOuter.add(rod(v(R1, 0, 0), v(R2, 0, 0)), rod(v(-R1, 0, 0), v(-R2, 0, 0)), stud(R2, 0, 0), stud(-R2, 0, 0));

    const middle = torus(R1, 0);
    middle.rotation.x = Math.PI / 2;
    this.gMiddle.add(middle, stud(R1, 0, 0), stud(-R1, 0, 0));
    this.gMiddle.add(rod(v(0, 0, R0), v(0, 0, R1)), rod(v(0, 0, -R0), v(0, 0, -R1)));

    const inner = torus(R0, 36);
    inner.rotation.x = Math.PI / 2;
    this.gInner.add(inner, stud(0, 0, R0), stud(0, 0, -R0));
    const b = game.block;
    const pins = game.spec.pins;
    pins.forEach((p, k) => {
      const side = k === 0 ? -1 : 1;
      const py = p[1] - b.cy, pz = p[2] - b.cz, px = p[0] - b.cx;
      const zz = Math.max(-R0 * 0.8, Math.min(R0 * 0.8, pz));
      const xx = Math.sqrt(R0 * R0 - zz * zz) * side;
      this.gInner.add(rod(v(xx, 0, zz), v(px, py, pz)), stud(xx, 0, zz, tube * 1.25));
    });
  }

  
  fitShadow() {
    const R = this.game.radius * 2.9 + 3;
    const c = this.shadowCam;
    c.left = -R; c.right = R; c.top = R; c.bottom = -R;
    c.near = 1; c.far = R * 4;
    c.position.copy(LIGHT).multiplyScalar(R * 2);
    c.up.set(0, 1, 0);
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.shadowMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }

  
  refreshStructure() {
    const { game } = this, b = game.block;
    for (let i = 0; i < b.n; i++) {
      this.occData[i] = b.kind[i] ? 255 : 0;
      this.exposedCache[i] = b.kind[i] && (b.kind[i] === TREASURE || b.exposed(i)) ? 1 : 0;
    }
    this.occ.needsUpdate = true;
    this.dirty = true;
    this.lastRock = b.rockLeft;
    this.lastTreasure = this.countTreasure();
    const fl = this.flags.array;
    for (let i = 0; i < b.n; i++) fl[i * 2 + 1] = b.kind[i] === TREASURE && b.exposed(i) ? 1 : fl[i * 2 + 1];
    this.flags.needsUpdate = true;
  }

  countTreasure() { const { kind, n } = this.game.block; let t = 0; for (let i = 0; i < n; i++) if (kind[i] === TREASURE) t++; return t; }

  
  refreshStress() {
    const { game } = this, b = game.block;
    b.refreshDamage();
    const s = this.stress.array;
    let worstRed = 0, sum = 0;
    for (let i = 0; i < b.n; i++) {
      if (!b.kind[i]) continue;
      if (b.kind[i] === TREASURE) {
        s[i * 3] = b.cracks[i] / 2;
        s[i * 3 + 1] = 0;
        s[i * 3 + 2] = 0;
        sum += s[i * 3];
        continue;
      }
      let u = 0;
      b.eachBond(i, (_j, k) => { if (b.util[k] > u) u = b.util[k]; });
      const d = b.damage[i];
      
      const red = Math.max(u, d);
      if (red > worstRed) worstRed = red;
      s[i * 3] = d;
      s[i * 3 + 1] = red;
      const full = MATERIALS[game.originalMat[i]].hp;
      s[i * 3 + 2] = full > 1 ? 1 - b.hp[i] / full : 0;
      
      if (game.warmth[i] > 0.04) s[i * 3 + 2] = 2 + game.warmth[i];
      sum += d + red + s[i * 3 + 2];
    }
    this.worstRed = worstRed;
    if (Math.abs(sum - this.stressWas) < 1e-3) return;
    this.stressWas = sum;
    this.dirty = true;
    this.stress.needsUpdate = true;
  }

  
  syncCubes() {
    const { game } = this, b = game.block;
    const a = this.places;
    const [qx, qy, qz, qw] = game.q;
    const xx = qx * qx, yy = qy * qy, zz = qz * qz, xy = qx * qy, xz = qx * qz, yz = qy * qz, wx = qw * qx, wy = qw * qy, wz = qw * qz;
    const r00 = 1 - 2 * (yy + zz), r01 = 2 * (xy - wz), r02 = 2 * (xz + wy);
    const r10 = 2 * (xy + wz), r11 = 1 - 2 * (xx + zz), r12 = 2 * (yz - wx);
    const r20 = 2 * (xz - wy), r21 = 2 * (yz + wx), r22 = 1 - 2 * (xx + yy);
    const { u, p, n, nx, ny, cx, cy, cz, kind } = b;
    
    const show = this.exposedCache, mark = this.mark.array, inner = this.ghost.visible;
    for (let i = 0, m = 0; i < n; i++, m += 16) {
      if (!kind[i] || !(show[i] || (inner && mark[i] > 1.5))) { a[m] = a[m + 1] = a[m + 2] = a[m + 4] = a[m + 5] = a[m + 6] = a[m + 8] = a[m + 9] = a[m + 10] = 0; a[m + 15] = 1; continue; }
      const z = (i / (nx * ny)) | 0, rest = i - z * nx * ny, y = (rest / nx) | 0, x = rest - y * nx;
      const ux = u[i * 3], uy = u[i * 3 + 1], uz = u[i * 3 + 2];
      const X = x - cx + ux + p[i * 3], Y = y - cy + uy + p[i * 3 + 1], Z = z - cz + uz + p[i * 3 + 2];
      
      const ta = uz * 0.9, tb = -ux * 0.9;
      const c0x = r00 + r01 * tb, c0y = r10 + r11 * tb, c0z = r20 + r21 * tb;
      const c1x = r01 - r00 * tb + r02 * -ta, c1y = r11 - r10 * tb + r12 * -ta, c1z = r21 - r20 * tb + r22 * -ta;
      const c2x = r02 + r01 * ta, c2y = r12 + r11 * ta, c2z = r22 + r21 * ta;
      a[m] = c0x * SCALE; a[m + 1] = c0y * SCALE; a[m + 2] = c0z * SCALE; a[m + 3] = 0;
      a[m + 4] = c1x * SCALE; a[m + 5] = c1y * SCALE; a[m + 6] = c1z * SCALE; a[m + 7] = 0;
      a[m + 8] = c2x * SCALE; a[m + 9] = c2y * SCALE; a[m + 10] = c2z * SCALE; a[m + 11] = 0;
      a[m + 12] = r00 * X + r01 * Y + r02 * Z; a[m + 13] = r10 * X + r11 * Y + r12 * Z; a[m + 14] = r20 * X + r21 * Y + r22 * Z; a[m + 15] = 1;
    }
    const fl = this.flags.array;
    let flagsChanged = false;
    game.loose.eachLoose((i, px, py, pz, x, y, z, w) => {
      const m = i * 16;
      const X = x * x, Y = y * y, Z = z * z, XY = x * y, XZ = x * z, YZ = y * z, WX = w * x, WY = w * y, WZ = w * z;
      a[m] = (1 - 2 * (Y + Z)) * SCALE; a[m + 1] = 2 * (XY + WZ) * SCALE; a[m + 2] = 2 * (XZ - WY) * SCALE; a[m + 3] = 0;
      a[m + 4] = 2 * (XY - WZ) * SCALE; a[m + 5] = (1 - 2 * (X + Z)) * SCALE; a[m + 6] = 2 * (YZ + WX) * SCALE; a[m + 7] = 0;
      a[m + 8] = 2 * (XZ + WY) * SCALE; a[m + 9] = 2 * (YZ - WX) * SCALE; a[m + 10] = (1 - 2 * (X + Y)) * SCALE; a[m + 11] = 0;
      a[m + 12] = px; a[m + 13] = py; a[m + 14] = pz; a[m + 15] = 1;
      if (!fl[i * 2]) { fl[i * 2] = 1; fl[i * 2 + 1] = 1; flagsChanged = true; }
    });
    if (flagsChanged) { this.flags.needsUpdate = true; this.dirty = true; }
  }

  
  packCubes() {
    if (hiddenFaces(this.game.block, this.foxHide.array, this.calm, this.fox)) this.foxHide.needsUpdate = true;
    const placed = this.cubes.instanceMatrix;
    for (const v of this.packer.pack(this.places, placed.array, this.values)) v.attribute.needsUpdate = true;
    placed.needsUpdate = true;
    this.cubes.count = this.outline.count = this.ghost.count = this.packer.count;
  }

  syncCradle() {
    const e = (this.euler ||= new THREE.Euler(0, 0, 0, 'YXZ'));
    const q = (this.qv ||= new THREE.Quaternion());
    q.set(...this.game.q);
    e.setFromQuaternion(q, 'YXZ');
    this.gOuter.rotation.set(0, e.y, 0);
    this.gMiddle.rotation.set(e.x, 0, 0);
    this.gInner.rotation.set(0, 0, e.z);
  }

  
  setStage(rect) { this.fitGoal = rect; if (!this.fit) this.fit = { ...rect }; }

  resize() {
    const W = innerWidth, H = innerHeight;
    this.W = W; this.H = H;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.maxPx));
    this.renderer.setSize(W, H, false);
    this.dustPoints.material.uniforms.uPx.value = H * this.renderer.getPixelRatio() * 2;
    this.dirty = true;
    this.applyCamera();
  }

  
  
  applyCamera() {
    if (!this.game || !this.fit) return;
    const { W, H, fit } = this, cam = this.camera;
    
    const worldW = (this.frameX + 0.2) * 2 * (1 + 0.12 * this.spill);
    const top = this.frameTop + 0.2;
    const bottom = this.game.benchY - 0.3 + (this.game.floorY - this.game.radius * 0.9 - this.game.benchY) * this.spill;
    const worldH = top - bottom;
    const mid = (top + bottom) / 2;
    const px = Math.min(fit.w / worldW, fit.h / worldH) * this.zoom;
    const tanV = Math.tan((FOV / 2) * Math.PI / 180);
    const dist = H / (2 * tanV * px);
    cam.aspect = W / H;
    const shake = this.knock;
    const sx = shake ? (Math.sin(this.time * 91) * shake * 0.12) : 0, sy = shake ? (Math.cos(this.time * 77) * shake * 0.12) : 0;
    cam.position.set(sx, mid + Math.sin(TILT) * dist + sy, Math.cos(TILT) * dist);
    cam.lookAt(sx, mid + sy, 0);
    const ox = W / 2 - (fit.x + fit.w / 2), oy = H / 2 - (fit.y + fit.h / 2);
    cam.setViewOffset(W, H, ox, oy, W, H);
    cam.near = Math.max(1, dist - this.game.radius * 6);
    cam.far = dist + this.game.radius * 12;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  
  ray(clientX, clientY) {
    const v = new THREE.Vector3((clientX / this.W) * 2 - 1, -(clientY / this.H) * 2 + 1, 0.5).unproject(this.camera);
    const o = this.camera.position;
    const d = v.sub(o).normalize();
    return { origin: [o.x, o.y, o.z], dir: [d.x, d.y, d.z] };
  }
  pickAt(clientX, clientY) {
    if (!this.game) return null;
    const { origin, dir } = this.ray(clientX, clientY);
    return this.game.pick(origin, dir);
  }
  
  
  setMarks(rock = [], blast = []) {
    if (!this.game) return;
    const key = `${rock.join()}|${blast.join()}`;
    if (key === this.marked) return;
    this.marked = key;
    const a = this.mark.array;
    a.fill(0);
    for (const i of rock) a[i] = 1;
    for (const i of blast) a[i] = 2;
    this.mark.needsUpdate = true;
    this.dirty = true;
  }

  
  axes() {
    const e = this.camera.matrixWorld.elements;
    return { right: [e[0], e[1], e[2]], up: [e[4], e[5], e[6]], back: [e[8], e[9], e[10]] };
  }

  addZoom(mult) { this.zoomGoal = Math.max(0.7, Math.min(3.2, this.zoomGoal * mult)); }

  puff(x, y, z, count, speed, size) {
    const D = this.dust;
    for (let k = 0; k < count; k++) {
      const i = D.at; D.at = (D.at + 1) % MAX_DUST;
      const a = Math.random() * 6.283, c = Math.random() * 2 - 1, s = Math.sqrt(1 - c * c), v = speed * (0.3 + Math.random());
      D.pos[i * 3] = x + (Math.random() - 0.5) * 0.7; D.pos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.7; D.pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.7;
      D.vel[i * 3] = Math.cos(a) * s * v; D.vel[i * 3 + 1] = c * v + speed * 0.4; D.vel[i * 3 + 2] = Math.sin(a) * s * v;
      D.size[i] = size * (0.5 + Math.random());
      D.life[i] = 0.5 + Math.random() * 0.7;
    }
  }

  
  handle(events) {
    for (const e of events) {
      if (e.type === 'dig') { this.puff(e.x, e.y, e.z, e.mallet ? 22 : 12, 3.4, 0.16); this.knock = Math.max(this.knock, e.mallet ? 0.5 : 0.14); }
      else if (e.type === 'trickle') this.puff(e.x, e.y, e.z, 5, 0.5, 0.1);
      else if (e.type === 'pour') this.puff(e.x, e.y, e.z, 9, 1.4, 0.12);
      else if (e.type === 'opal') this.puff(e.x, e.y, e.z, 16, 3, 0.1);
      else if (e.type === 'melt') this.puff(e.x, e.y, e.z, 5, 0.8, 0.09);
      else if (e.type === 'thaw') this.puff(e.x, e.y, e.z, 7, 1.2, 0.1);
      else if (e.type === 'chip') { this.puff(e.x, e.y, e.z, 6, 2.4, 0.12); this.knock = Math.max(this.knock, 0.1); }
      else if (e.type === 'burst') { this.puff(e.x, e.y, e.z, 34, 6.5, 0.2); this.knock = Math.max(this.knock, 0.6 * e.strength); }
      else if (e.type === 'clack') { if (e.strength > 0.14) this.puff(e.x, this.game.floorY + 0.2, e.z, 3 + (e.strength * 10) | 0, 2, 0.13); this.knock = Math.max(this.knock, e.strength * e.size > 2 ? 0.34 : 0); }
      else if (e.type === 'knock') { if (e.strength > 0.2) this.puff(e.x, e.y, e.z, 4, 2.2, 0.12); }
      else if (e.type === 'crack') { this.puff(e.x, e.y, e.z, 26, 5, 0.18); this.knock = Math.max(this.knock, 0.9); }
      else if (e.type === 'snap') { this.knock = Math.max(this.knock, 0.28); }
      else if (e.type === 'blast') this.blast(e);
      else if (e.type === 'snuff') { const p = this.stick.position; this.puff(p.x, p.y, p.z, 8, 1, 0.1); }
      else if (e.type === 'creak') { this.puff(e.x, e.y, e.z, 5, 0.9, 0.1); this.knock = Math.max(this.knock, 0.08); }
      else if (e.type === 'collapse') { this.knock = Math.max(this.knock, 1.5); this.spillGoal = 1; }
      else if (e.type === 'freed') { this.win(); this.knock = Math.max(this.knock, 0.5); }
    }
  }

  stepDust(dt) {
    const D = this.dust;
    const was = this.dustAlive;
    this.dustAlive = false;
    for (let i = 0; i < MAX_DUST; i++) {
      if (D.life[i] <= 0) continue;
      D.life[i] -= dt;
      this.dustAlive = true;
      D.vel[i * 3 + 1] -= 9 * dt;
      D.pos[i * 3] += D.vel[i * 3] * dt; D.pos[i * 3 + 1] += D.vel[i * 3 + 1] * dt; D.pos[i * 3 + 2] += D.vel[i * 3 + 2] * dt;
      if (D.life[i] < 0) D.life[i] = 0;
    }
    if (!was && !this.dustAlive) return;
    const g = this.dustPoints.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aLife.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
  }

  
  frame(dt) {
    const { game } = this;
    if (!game) return false;
    this.time += dt;
    const k = Math.min(1, dt * 7);
    this.zoom += (this.zoomGoal - this.zoom) * k;
    const f = this.fit, g = this.fitGoal;
    for (const c of ['x', 'y', 'w', 'h']) f[c] += (g[c] - f[c]) * Math.min(1, dt * 5);
    this.spill += (this.spillGoal - this.spill) * Math.min(1, dt * 3);
    this.knock *= Math.exp(-dt * 11);
    if (this.knock < 0.002) this.knock = 0;
    this.applyCamera();

    this.idle += dt;
    if (game.block.rockLeft !== this.lastRock || this.countTreasure() !== this.lastTreasure) this.refreshStructure();
    this.lastStress += dt;
    if (this.lastStress > 1 / STRESS_HZ) { this.lastStress = 0; this.refreshStress(); }
    this.syncCubes();
    this.syncCradle();
    this.stepDust(dt);
    this.stepWin(dt);
    this.stepBlast();

    if (!this.moved() && this.idle < REDRAW_S) return false;
    this.packCubes();
    const r = this.renderer;
    
    if (this.cast) this.drawShadows(r);
    r.render(this.scene, this.camera);
    this.remember();
    return true;
  }

  drawShadows(r) {
    this.outline.visible = this.bench.visible = this.dustPoints.visible = false;
    const ghostOn = this.ghost.visible;
    const boomOn = this.boom.visible;
    this.boom.visible = false;
    const gloryOn = this.glory.visible, chipsOn = this.chips.visible;
    this.ghost.visible = this.glory.visible = this.chipEdge.visible = false;
    this.scene.overrideMaterial = this.depthMaterial;
    r.setRenderTarget(this.shadowTarget);
    r.clear();
    r.render(this.scene, this.shadowCam);
    r.setRenderTarget(null);
    this.scene.overrideMaterial = null;
    this.outline.visible = this.bench.visible = this.dustPoints.visible = true;
    this.ghost.visible = ghostOn;
    this.boom.visible = boomOn;
    this.glory.visible = gloryOn; this.chipEdge.visible = chipsOn;
  }

  
  setGhost(strength) { if (this.ghostUniforms) { this.ghostUniforms.uStrength.value = strength; this.dirty = true; } }
}

export const PAPER_COLOUR = PAPER;
