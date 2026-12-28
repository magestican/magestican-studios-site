


import * as THREE from 'three';

export const air = {
  uHaze: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },
  uSunV: { value: new THREE.Vector3(0, 0, -1) }, 
  uUpV: { value: new THREE.Vector3(0, 1, 0) }, 
  uCamY: { value: 0 },
  uMistY: { value: -4 },
  uStart: { value: 26 },
  uDensity: { value: 0.012 },
  uRim: { value: 0.6 },
  uLamp: { value: 0 },
  uJoX: { value: 0 }, 
  uRain: { value: 0 },
  uTime: { value: 0 },
  uPulse: { value: 0 }, 
};

const FRAG_HEAD = `
uniform vec3 uHaze, uGlow, uSunV, uUpV; uniform float uCamY, uMistY, uStart, uDensity, uRim, uLamp;
varying float vGlow;`;

const FRAG_RIM = `
vec3 toEye = normalize(vViewPosition);
float rim = RIM_ON * pow(1. - abs(dot(normal, toEye)), 3.) * clamp(dot(normal, uSunV) * .6 + .5, 0., 1.);
outgoingLight += uGlow * rim * uRim + diffuseColor.rgb * vGlow * (.25 + .5 * uLamp);
#include <opaque_fragment>
float far = 1. - exp(-max(length(vViewPosition) - uStart, 0.) * uDensity);
float wy = uCamY - dot(vViewPosition, uUpV);
far = max(far, smoothstep(uMistY, uMistY - 7., wy) * .9);
MIST_IN_CANYON
vec3 airColor = mix(uHaze, uGlow, pow(max(dot(-toEye, uSunV), 0.), 22.) * .6);
gl_FragColor.rgb = mix(gl_FragColor.rgb, airColor, far * (1. - vGlow * .5));`;


const FRAG_GROUND = `
#include <color_fragment>
{
#ifdef PAINTED_GROUND
  // The painter's strokes (tools/runGround.py): grey, half light, so twice the picture is the ground's own colour. The land is seen
  // nearly edge on, so the growth is laid out four times as deep as it is wide, and a second, larger copy breaks the repeat.
  float flatness = smoothstep(.45, .8, vUp);
  float patches = noise(vWorld.xz * .22) * .6 + noise(vWorld.xz * .9) * .4;
  float away = smoothstep(24., 80., length(vViewPosition));
  vec2 at = vec2(vWorld.x, vWorld.z * .26 - vWorld.y * .5);
  vec3 small = texture2D(uGrowth, at / 5.2).rgb * 2.;
  vec3 large = texture2D(uGrowth, at.yx / 17.3 + .37).rgb * 2.;
  vec3 stroke = mix(small, large, .35 + .45 * away);
  vec3 grass = diffuseColor.rgb * (.82 + .34 * patches) * mix(vec3(1.), stroke, 1. - .35 * away);
  vec3 sheet = texture2D(uCliff, vec2(vWorld.x * .8 + vWorld.z, vWorld.y) / mix(6.5, 11., uBeds)).rgb * 2.;
  // where the ground lies in beds, its stones do too: here and there a long flat bed of them, and plain soil between
  float bed = smoothstep(.46, .74, noise(vec2(vWorld.x * .085, vWorld.y * .5 + sin(vWorld.x * .11) * .6)));
  sheet = mix(vec3(1.), sheet, mix(1., .14 + .5 * bed, uBeds));
  float pile = vWorld.y * .62 + noise(vWorld.xz * .22) * .7;
  float id = hash2(vec2(floor(pile) + 3.7, 5.3));
  vec3 earth = diffuseColor.rgb * (.88 + .16 * id) * sheet;
  earth = mix(earth, earth * vec3(.42, .74, .78), step(.72, id));
  earth *= 1. - .42 * smoothstep(.9, .99, fract(pile));
  diffuseColor.rgb = mix(earth, grass, flatness);
#else
  float flatness = smoothstep(.45, .8, vUp);
  float n = noise(vWorld.xz * .22) * .6 + noise(vWorld.xz * .9) * .4;
  // short growth: thin upright strokes, gone before they get smaller than a pixel
  float strokes = noise(vec2(vWorld.x * 9. + noise(vWorld.xz) * 3., vWorld.z * 2.6)) - .5;
  float near = 1. - smoothstep(20., 48., length(vViewPosition));
  vec3 grass = diffuseColor.rgb * (.78 + .4 * n) * (1. + near * .22 * strokes);
  // reams: thin sheet edges, a dark seam between two piles, now and then a coloured folder
  float pile = vWorld.y * .62 + noise(vWorld.xz * .22) * .7;
  float id = hash2(vec2(floor(pile) + 3.7, 5.3));
  vec3 earth = diffuseColor.rgb * (.88 + .16 * id);
  earth = mix(earth, earth * vec3(.42, .74, .78), step(.72, id));
  earth *= 1. - near * .22 * smoothstep(.55, .9, noise(vec2(vWorld.x * .35 + vWorld.z * .35, vWorld.y * 11.)));
  earth *= 1. - .42 * smoothstep(.9, .99, fract(pile));
  diffuseColor.rgb = mix(earth, grass, flatness);
#endif
}`;

const FRAG_CANYON = 'far = max(far, vColor.a * smoothstep(uMistY + 3.5, uMistY - 4.5, wy) * .9);';


const FRAG_WATER = `
#include <color_fragment>
{
  vec2 w = vWorld.xz;
  float swell = noise(vec2(w.x * .35 + uTime * .25, w.y * .8 - uTime * .2)) * .6 + noise(vec2(w.x * 1.1 - uTime * .3, w.y * 2.4)) * .4;
  diffuseColor.rgb = mix(diffuseColor.rgb, uHaze, .15 + .6 * smoothstep(.35, .75, swell));
  float close = 1. - smoothstep(24., 70., length(vViewPosition));
  diffuseColor.rgb += uGlow * .3 * close * (1. - smoothstep(.0, .035, abs(swell - .56)));
  vec2 cell = floor(w * .7);
  float id = hash2(cell + 9.1);
  float age = fract(uTime * .8 + id * 7.);
  float ring = abs(length(fract(w * .7) - .5) - age * .42);
  diffuseColor.rgb += uGlow * .5 * uRain * close * (1. - age) * (1. - smoothstep(.02, .06, ring)) * step(.45, id);
}`;
const NOISE = `
varying vec3 vWorld; varying float vUp;
float hash2(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + 1.), f.x), f.y);
}`;

const VERT_SWAY = `
#include <begin_vertex>
#ifdef USE_INSTANCING
{
  float lift = max(transformed.y, 0.);
  float phase = instanceMatrix[3].x * .31 + instanceMatrix[3].z * .17;
  transformed.x += sin(uTime * 2.1 + phase) * .07 * lift;
  transformed.y *= 1. + uPulse * .07;
}
#endif`;


const VERT_NOTE = `
#include <begin_vertex>
#ifdef USE_INSTANCING
{
  vNote = vec2(position.x, position.y - .42);
  float away = uJoX - instanceMatrix[3].x + instanceMatrix[3].z * .12;
  float k = clamp(away / 2.4, 0., 1.);
  vDone = step(.5, k);
  float lift = max(position.y, 0.);
  transformed.x *= max(.06, abs(1. - 2. * k));
  transformed.y += sin(k * 3.1416) * .45;
  transformed.z += sin(uTime * 2.3 + instanceMatrix[3].x * .4) * .07 * lift;
}
#endif`;
const FRAG_NOTE = `
#include <color_fragment>
{
  vec2 q = vNote / .8;
  float ruled = step(.42, fract(q.y * 5.)) * step(abs(q.x), .34) * step(abs(q.y), .3);
  float close = 1. - smoothstep(24., 60., length(vViewPosition));
  vec3 todo = diffuseColor.rgb * (1. - .3 * ruled * close);
  vec2 a = q - vec2(-.13, -.14);
  float s1 = max(abs(a.x + a.y) - .06, abs(a.x - a.y) - .2);
  vec2 b = q - vec2(.1, .03);
  float s2 = max(abs(b.y - b.x * 1.35) - .11, abs(b.x + b.y * .74) - .36);
  float mark = step(min(s1, s2), 0.);
  vec3 did = mix(mix(diffuseColor.rgb, vec3(1.), .6), vec3(.02, .46, .27), mark);
  diffuseColor.rgb = mix(todo, did, vDone);
}`;







const TINT_GAIN = '1.667';
const FRAG_SKIN = `
vec4 paint = texture2D(map, vMapUv, 4. * (1. - smoothstep(.12, .5, vSkin.y)));
SKIN_CUT
diffuseColor.rgb = mix(diffuseColor.rgb * vColor.rgb, paint.rgb * mix(vec3(1.), vColor.rgb * ${TINT_GAIN}, vSkin.x), vSkin.z * uSkin);`;


const groundLoads = [];
export const groundLoaded = () => Promise.all(groundLoads);

const tiles = new Map();

export function tile(name) {
  const had = tiles.get(name);
  if (had) return had;
  if (typeof document === 'undefined') return new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); 
  const tex = new THREE.Texture();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.image = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
  const dot = tex.image.getContext('2d');
  dot.fillStyle = '#808080';
  dot.fillRect(0, 0, 1, 1);
  tex.needsUpdate = true;
  groundLoads.push(
    new Promise((done) =>
      new THREE.ImageLoader().load(
        `assets/art/${name.includes('/') ? name : `run/${name}`}.webp`,
        (img) => {
          tex.dispose(); 
          tex.image = img;
          tex.needsUpdate = true;
          done();
        },
        undefined,
        () => done(),
      ),
    ),
  );
  tiles.set(name, tex);
  return tex;
}






export function airMaterial({
  sway = false,
  ground = null,
  water = false,
  note = false,
  map = null,
  side = THREE.FrontSide,
  skin = null,
} = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: skin?.texture ?? map, side, alphaTest: skin?.card ? 0.4 : 0 });
  if (water) Object.assign(mat, { transparent: true, depthWrite: false, opacity: 0.92 });
  mat.alphaToCoverage = Boolean(skin?.card); 
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, air);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow; uniform float uTime, uPulse;')
      .replace('#include <begin_vertex>', `${sway ? VERT_SWAY : '#include <begin_vertex>'}\nvGlow = aGlow;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>${FRAG_HEAD}`)
      .replace('#include <opaque_fragment>', FRAG_RIM)
      .replace('MIST_IN_CANYON', ground ? FRAG_CANYON : '')
      
      .replace('RIM_ON', ground ? '(.22 * smoothstep(.6, .95, vUp))' : water ? '.3' : '1.');
  };
  if (note) {
    const plain = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      plain(sh, r);
      const vary = 'varying vec2 vNote; varying float vDone;';
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${vary} uniform float uJoX;`)
        .replace('#include <begin_vertex>', VERT_NOTE);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${vary}`)
        .replace('#include <color_fragment>', FRAG_NOTE);
    };
  }
  if (ground || water) {
    const plain = mat.onBeforeCompile;
    const painted = Boolean(ground?.growth && ground.cliff);
    const [growth, cliff] = painted ? [ground?.growth, ground?.cliff].map((n) => tile(String(n))) : []; 
    mat.onBeforeCompile = (sh, r) => {
      plain(sh, r);
      if (painted)
        Object.assign(sh.uniforms, { uGrowth: { value: growth }, uCliff: { value: cliff }, uBeds: { value: ground?.beds ? 1 : 0 } });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorld; varying float vUp;')
        .replace('vGlow = aGlow;', 'vGlow = aGlow; vWorld = position; vUp = normal.y;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>${NOISE}${water ? ' uniform float uTime, uRain;' : ''}${painted ? '\n#define PAINTED_GROUND\nuniform sampler2D uGrowth, uCliff; uniform float uBeds;' : ''}`,
        )
        .replace('#include <color_fragment>', water ? FRAG_WATER : FRAG_GROUND);
    };
  }
  if (skin) {
    const plain = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      plain(sh, r);
      sh.uniforms.uSkin = skin.on;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aSkin; varying vec3 vSkin;')
        .replace('vGlow = aGlow;', 'vGlow = aGlow; vSkin = aSkin;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSkin; uniform float uSkin;')
        .replace('#include <map_fragment>', '')
        .replace('#include <color_fragment>', FRAG_SKIN.replace('SKIN_CUT', skin.card ? 'diffuseColor.a = paint.a;' : ''));
    };
  }
  mat.customProgramCacheKey = () =>
    `run-air-${sway}-${ground && (ground.growth ? 'painted' : 'plain')}-${water}-${note}-${skin ? skin.card : 'bare'}`;
  return mat;
}






export function flatMaterial(map, strength = 0) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, map });
  const [k, gain] = strength ? [strength.toFixed(3), '2.'] : ['vPaint', TINT_GAIN];
  mat.onBeforeCompile = (sh) => {
    if (!strength) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aSkin; varying float vPaint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = aSkin.z;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPaint;');
    }
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `diffuseColor.rgb *= mix(vec3(1.), texture2D(map, vMapUv).rgb * ${gain}, ${k});`,
    );
  };
  mat.customProgramCacheKey = () => `run-flat-${k}`;
  return mat;
}
