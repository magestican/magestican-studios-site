
















































import { ps1Vertex, FRAGMENT } from '../ps1/ps1Shader.mjs';
import { CULL_NDC, NEAR_W } from '../ps1/ps1Snap.mjs';

const DROPPED = `vec4(${CULL_NDC.x.toFixed(1)}, ${CULL_NDC.y.toFixed(1)}, ${CULL_NDC.z.toFixed(1)}, 1.0)`;


export const FOG = Object.freeze({ near: 9, far: 24 });








export const LOOK_SHADE = Object.freeze({ keyTerm: 0.30, introDim: 0.95 });











export const NEAR_DARK = Object.freeze({ from: 2.8, full: 1, most: 0.85, dim: 0.4, bright: 1.6 });

export function nearDark(depth, light = NEAR_DARK.bright, k = NEAR_DARK) {
  const part = (v) => Math.min(1, Math.max(0, v));
  return k.most * part((k.from - depth) / (k.from - k.full)) * part((light - k.dim) / (k.bright - k.dim));
}






export const FLASH_CEILING = 1;

export function flashShade(d, k = FLASH_CEILING) {
  const shot = 6 / (1 + d * d * 0.3);
  return shot / (1 + (shot / k) ** 6) ** (1 / 6);
}


export function fogFactor(depth, near = FOG.near, far = FOG.far) {
  const f = (depth - near) / Math.max(far - near, 0.001);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}


export function replaceLine(src, anchor, lines, what = anchor) {
  const first = src.indexOf(anchor);
  if (first < 0) throw new Error(`lookShader: anchor not found in the vendored shader - "${what}" - ps1Shader.mjs changed; update the injection`);
  if (src.indexOf(anchor, first + anchor.length) >= 0) throw new Error(`lookShader: anchor found twice - "${what}" - the injection would be ambiguous`);
  return src.slice(0, first) + lines.join('\n') + src.slice(first + anchor.length);
}



export const ANCHORS = Object.freeze({
  cull: `    gl_Position = ${DROPPED};`,
  shadeDecl: 'varying float vShade;',
  clip: '  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  fold: '  vColor = aColor;',
  precision: 'precision mediump float;',
  flash: '  vShade += uFlash * lam * 6.0 / (1.0 + fd * fd * 0.30);',
  quant: '  c = floor(clamp(c, 0.0, 1.0) * 31.0 + 0.5) / 31.0;',
  texSample: '  vec3 c = texture2D(uMap, vUv).rgb * vShade;',
  out: '  gl_FragColor = vec4(c, uAlpha);',
});


export const PALE = Object.freeze({ knee: 0.5, top: 0.9 });

export function paleShare(r, g, b) {
  const w = Math.min(r, g, b); const span = PALE.top - PALE.knee;
  return w <= PALE.knee ? 1 : (PALE.knee + span * (1 - Math.exp((PALE.knee - w) / span))) / w;
}


export const INJECT = Object.freeze({
  
  
  
  
  
  behind: `    gl_Position = clip.w <= ${NEAR_W.toExponential()} ? clip : ${DROPPED};`,
  vertexDecls: [
    'varying float vPale;',
    'varying float vFog;',
    'uniform float uFogNear;',
    'uniform float uFogFar;',
    'uniform float uNearDark;',
    'uniform float uPrelit;',
    'uniform vec3 uLocal;',
    'uniform vec3 uRim;',
    'uniform vec3 uLift;',
    'uniform float uLiftFrom;',
    'uniform float uCrown;',
    'varying vec3 vRim;',
  ],
  
  
  
  
  fog: `  vFog = max(clamp((clip.w - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0), uNearDark * clamp((${NEAR_DARK.from.toFixed(2)} - clip.w) / ${(NEAR_DARK.from - NEAR_DARK.full).toFixed(2)}, 0.0, 1.0) * clamp((dot(aColor * uLocal, vec3(0.2126, 0.7152, 0.0722)) - ${NEAR_DARK.dim.toFixed(2)}) / ${(NEAR_DARK.bright - NEAR_DARK.dim).toFixed(2)}, 0.0, 1.0));`,
  fold: '  vColor = aColor * (vShade + uPrelit) * uLocal;',
  shadeOne: '  vShade = 1.0;',
  paleOn: '  vPale = uPrelit;',
  flash: [
    '  float shot = lam * 6.0 / (1.0 + fd * fd * 0.30);',
    `  vShade += uFlash * shot / pow(1.0 + pow(shot / ${FLASH_CEILING.toFixed(2)}, 6.0), 1.0 / 6.0);`,
  ],
  
  
  
  
  rim: '  vRim = uRim * pow(1.0 - abs(dot(n, normalize((modelViewMatrix * vec4(position, 1.0)).xyz))), 1.5) * (0.4 + 0.6 * max(0.0, wn.y)) + (float(gl_VertexID) >= uLiftFrom ? uLift * mix(1.0, 0.1 + 4.0 * max(0.0, wn.y), uCrown) : vec3(0.0));',
  rimDecl: 'varying vec3 vRim;',
  rimAdd: '  c += vRim;',
  
  
  
  seeDecl: 'uniform highp vec4 uSee;',
  see: '  gl_FragColor = vec4(c, uSee.z > 0.0 ? mix(uAlpha, 1.0, smoothstep(0.6, 1.0, length((gl_FragCoord.xy - uSee.xy) / uSee.zw))) : uAlpha);',
  fragDecl: 'varying float vFog;',
  
  
  
  
  
  paleDecl: 'varying float vPale;',
  pale: [
    '  float pale = min(c.r, min(c.g, c.b));',
    `  if (vPale > 0.5 && pale > ${PALE.knee.toFixed(2)}) c *= (${PALE.knee.toFixed(2)} + ${(PALE.top - PALE.knee).toFixed(2)} * (1.0 - exp((${PALE.knee.toFixed(2)} - pale) / ${(PALE.top - PALE.knee).toFixed(2)}))) / pale;`,
  ],
  fragMix: '  c = mix(c, vec3(0.0), vFog);',
  texDecl: 'varying vec3 vColor;',
  texSample: '  vec3 c = texture2D(uMap, vUv).rgb * vColor * vShade;',
});


export const RIM = Object.freeze([0.42, 0.52, 0.56]);

export const rimAt = (l) => 0.33 + 0.67 * Math.min(1, Math.max(0, (l.x + l.y + l.z) / 3));












export const HAIR_LIFT = Object.freeze([0.17, 0.125, 0.06]);

export const crownShare = (up) => 0.1 + 4 * Math.max(0, up);

export const NO_HAIR = 1e9;

export const hairFrom = (geometry) => (geometry?.userData?.parts || []).find((p) => p.name === 'hair')?.start ?? NO_HAIR;


export function edgeOn(u, geometry, l) {
  const k = rimAt(l);
  u.uRim.value.set(RIM[0] * k, RIM[1] * k, RIM[2] * k);
  u.uLift.value.set(...HAIR_LIFT);
  u.uLiftFrom.value = hairFrom(geometry);
  u.uCrown.value = 1;
}


export const GLOW = Object.freeze({ rim: 1.1, lift: 0.16 });
export function glowOn(u, { colour: [r, g, b], k }) {
  u.uRim.value.set(r * k * GLOW.rim, g * k * GLOW.rim, b * k * GLOW.rim);
  u.uLift.value.set(r * k * GLOW.lift, g * k * GLOW.lift, b * k * GLOW.lift);
  u.uLiftFrom.value = 0;
  u.uCrown.value = 0;
}
export function edgeOff(u) {
  u.uRim.value.set(0, 0, 0);
  u.uLiftFrom.value = NO_HAIR;
  u.uCrown.value = 0;
}


export function lookVertex(opt = {}) {
  let s = ps1Vertex({ flash: true, ...opt });
  s = replaceLine(s, ANCHORS.shadeDecl, [ANCHORS.shadeDecl, ...INJECT.vertexDecls], 'vShade declaration');
  s = replaceLine(s, ANCHORS.clip, [ANCHORS.clip, INJECT.fog], 'the clip line');
  s = replaceLine(s, ANCHORS.fold, [INJECT.fold, INJECT.shadeOne, INJECT.paleOn, INJECT.rim], 'vColor = aColor');
  s = replaceLine(s, ANCHORS.cull, [INJECT.behind], 'the culled corner');
  if (s.includes('uFlashPos')) s = replaceLine(s, ANCHORS.flash, INJECT.flash, 'the muzzle light');
  return s;
}


export function lookFragment(kind = 'colour') {
  const make = FRAGMENT[kind];
  if (!make) throw new Error(`lookShader: unknown fragment kind "${kind}"`);
  let s = make();
  s = replaceLine(s, ANCHORS.precision, [ANCHORS.precision, INJECT.fragDecl], 'precision');
  if (kind === 'textured') {
    s = replaceLine(s, ANCHORS.precision, [ANCHORS.precision, INJECT.texDecl], 'precision (textured)');
    s = replaceLine(s, ANCHORS.precision, [ANCHORS.precision, INJECT.rimDecl], 'precision (rim)');
    s = replaceLine(s, ANCHORS.texSample, [INJECT.texSample, INJECT.rimAdd], 'the texture sample');
  }
  s = replaceLine(s, ANCHORS.precision, [ANCHORS.precision, INJECT.seeDecl], 'precision (window)');
  s = replaceLine(s, ANCHORS.out, [INJECT.see], 'the colour written');
  const pale = kind !== 'ghost';
  if (pale) s = replaceLine(s, ANCHORS.precision, [ANCHORS.precision, INJECT.paleDecl], 'precision (pale)');
  s = replaceLine(s, ANCHORS.quant, [...(pale ? INJECT.pale : []), INJECT.fragMix, ANCHORS.quant], 'the quantise line');
  return s;
}







export function lookModeUniforms(mode, fog = FOG) {
  if (mode === 'intro') return { uFogNear: 9000, uFogFar: 9001, uNearDark: 0, uPrelit: 0, uDim: LOOK_SHADE.introDim };
  if (mode === 'game') return { uFogNear: fog.near, uFogFar: fog.far, uNearDark: NEAR_DARK.most, uPrelit: 1, uDim: LOOK_SHADE.keyTerm };
  throw new Error(`lookShader: unknown look mode "${mode}"`);
}







export const NATIVE_PATCH = `
--- a/web-engine/ps1/ps1Shader.mjs
+++ b/web-engine/ps1/ps1Shader.mjs
@@ ps1Vertex(opt = {})
-export function ps1Vertex(opt = {}) {
-  const flash = !!opt.flash;
+export function ps1Vertex(opt = {}) {
+  const flash = !!opt.flash;
+  const look = !!opt.look;   // fog + pre-lit vertices (FEH-40 D9)
   return [
     'uniform vec2 uRes;',
     ...
     'varying float vShade;',
+    ...(look ? [
+      '${INJECT.vertexDecls.join("', '")}',
+    ] : []),
     'void main() {',
     '  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
+    ...(look ? ['${INJECT.fog.trim()}'] : []),
     ...
-    '  vColor = aColor;',
+    ...(look ? [
+      '${INJECT.fold.trim()}',
+      '${INJECT.shadeOne.trim()}',
+      '${INJECT.paleOn.trim()}',
+      '${INJECT.rim.trim()}',
+    ] : ['  vColor = aColor;']),
@@ ps1FragmentColour(opt = {}) / ps1FragmentTextured(opt = {})
     'precision mediump float;',
+    ...(look ? ['${INJECT.fragDecl}', '${INJECT.paleDecl}', '${INJECT.seeDecl}'] : []),
+    ...(look && textured ? ['${INJECT.texDecl}', '${INJECT.rimDecl}'] : []),
     ...
-    '  vec3 c = texture2D(uMap, vUv).rgb * vShade;', quantLine,
+    look ? '${INJECT.texSample.trim()}' : '  vec3 c = texture2D(uMap, vUv).rgb * vShade;',
+    ...(look && textured ? ['${INJECT.rimAdd.trim()}'] : []),
+    ...(look ? ['${INJECT.pale[0].trim()}', '${INJECT.pale[1].trim()}'] : []),
+    ...(look ? ['${INJECT.fragMix.trim()}'] : []),
+    quantLine,
-    '${ANCHORS.out.trim()}',
+    look ? '${INJECT.see.trim()}' : '${ANCHORS.out.trim()}',
`;
