











import * as THREE from 'three';
import { PLATES } from '../../../../web-engine/horror/introPlates.js';

const NEAR = 0.3; const FAR = 420; const DEPTH = 1024;
export const plateUrl = (id) => new URL(`../../assets/intro/${id}.webp`, import.meta.url).href;

const VERT = `
attribute vec3 aRest; attribute vec3 aColor;
uniform mat4 uPlate; uniform mat4 uPlate2; uniform mat4 uRest;
varying vec4 vPlate; varying vec4 vPlate2; varying vec3 vCol; varying vec3 vN;
void main() {
  vPlate = uPlate * uRest * vec4(aRest, 1.0); vPlate2 = uPlate2 * uRest * vec4(aRest, 1.0);
  vCol = aColor; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = `
precision highp float;
uniform sampler2D uPaint; uniform sampler2D uDepth; uniform float uHas; uniform float uOcc; uniform vec3 uLift;
uniform sampler2D uPaint2; uniform sampler2D uDepth2; uniform float uHas2;
varying vec4 vPlate; varying vec4 vPlate2; varying vec3 vCol; varying vec3 vN;
float metres(float z) { float n = z * 2.0 - 1.0; return ${(2 * NEAR * FAR).toFixed(3)} / (${(FAR + NEAR).toFixed(3)} - n * ${(FAR - NEAR).toFixed(3)}); }
float at(sampler2D depth, vec2 uv) { return metres(texture2D(depth, uv).r); }
// Is the paint at uv somebody else's? Something stood in front of this point, or the paint belongs to what lies behind it.
bool other(float gap, float d) { return gap > 0.08 + d * 0.02 || gap < -(0.2 + d * 0.04 + d * d * 0.006); }
// ...or is it the soft rim of a nearer thing? Rims are two pixels wide, and ground running away from the eye is not one.
bool rim(sampler2D depth, vec2 uv, float d) {
  float near = min(at(depth, uv + vec2(0.0022, 0.0022)), at(depth, uv - vec2(0.0022, 0.0022)));
  near = min(near, min(at(depth, uv + vec2(-0.0022, 0.0022)), at(depth, uv + vec2(0.0022, -0.0022))));
  return d - near > 0.12 + d * 0.03 + min(d * d * 0.006, 8.0);
}
vec2 spot(vec4 p) { return clamp(p.xy / max(p.w, 0.001) * 0.5 + 0.5, 0.004, 0.996); }
// THE GROUND AT THE LENS'S OWN FEET LIES OUTSIDE THE PAINTING. [LL-197] On a tall phone the camera starts behind the painter and
// sees nearer ground than they did; the last row of paint was drawn out into stripes there. The last strip is folded back
// and forth instead: ground stays ground, and there is no seam where it begins.
float fold(float x) {
  float past = max(-x, x - 1.0); if (past <= 0.0) return x;
  float in_ = 0.12 - abs(mod(past, 0.24) - 0.12);
  return x < 0.0 ? in_ : 1.0 - in_;
}
vec3 painted() {
  vec2 raw = vPlate.xy / max(vPlate.w, 0.001) * 0.5 + 0.5;
  if (uOcc > 0.5 && uOcc < 1.5 && vPlate.w > 0.0 && (raw.y < 0.0 || raw.x < 0.0 || raw.x > 1.0)) return texture2D(uPaint, clamp(vec2(fold(raw.x), fold(raw.y)), 0.004, 0.996)).rgb;
  vec2 uv = spot(vPlate); float d = vPlate.w; float gap = d - at(uDepth, uv);
  if (uOcc < 0.5 || !(other(gap, d) || rim(uDepth, uv, d))) return texture2D(uPaint, uv).rgb;
  // Another shot's painter stood elsewhere and may have seen it.
  if (uHas2 > 0.5 && vPlate2.w > 0.3 && abs(vPlate2.x) < vPlate2.w * 0.99 && abs(vPlate2.y) < vPlate2.w * 0.99) {
    vec2 uv2 = spot(vPlate2); float d2 = vPlate2.w;
    if (!other(d2 - at(uDepth2, uv2), d2) && !rim(uDepth2, uv2, d2)) return texture2D(uPaint2, uv2).rgb;
  }
  // Nobody did: walk outward for paint of the same distance, mostly sideways: ground beside a post is the ground behind it.
  // If there is none, whatever came nearest to it.
  float r = 0.003; float a = 0.0; vec2 best = uv; float least = abs(gap);
  for (int i = 0; i < 22; i++) {
    vec2 to = clamp(uv + vec2(cos(a), sin(a) * 0.35) * r, 0.004, 0.996);
    float g = d - at(uDepth, to);
    if (!other(g, d) && !rim(uDepth, to, d)) { best = to; break; }
    if (abs(g) < least) { least = abs(g); best = to; }
    r *= 1.29; a += 2.76;
  }
  return texture2D(uPaint, best).rgb;
}
void main() {
  float k = max(dot(vN, normalize(vec3(0.5, 0.75, 0.45))), 0.0);
  vec3 own = vCol * (0.42 + 0.36 * k);
  // A ship painted in the hard light between worlds still shows its dark side under a sky: uLift.
  gl_FragColor = vec4(uHas > 0.5 ? max(painted(), own * uLift) : own, 1.0);
}`;


const SECOND = { title: 'ship', moonFarm: 'title', call: 'title', ship: 'title', crash: 'wreck', wreck: 'crash' };


export function plateMatrix(id, origin) {
  const p = PLATES[id]; const c = new THREE.PerspectiveCamera(p.fov, 1, NEAR, FAR);
  c.position.set(origin.x + p.eye[0], p.eye[1], origin.z + p.eye[2]);
  c.lookAt(origin.x + p.look[0], p.look[1], origin.z + p.look[2]);
  c.updateMatrixWorld(true);
  return new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
}


export const plates = (() => {
  const tex = new Map(); let failure = null;
  const load = (loader = new THREE.TextureLoader()) => {
    for (const id of Object.keys(PLATES)) {
      if (tex.has(id)) continue;
      tex.set(id, null);
      loader.load(plateUrl(id), (t) => {
        t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
        tex.set(id, t);
      }, undefined, () => { tex.delete(id); failure = `${id} did not load`; });
    }
  };
  return {
    load,
    get: (id) => tex.get(id) || null,
    get failure() { return failure; },
    get ready() { return [...tex.values()].filter(Boolean).length; },
  };
})();


export function makeIntroPlaces({ renderer, origin, own }) {
  const mats = []; const places = new Map(); let shown = null;
  
  for (const id of Object.keys(PLATES)) if (plates.get(id)) renderer.initTexture(plates.get(id));
  const depthTarget = () => {
    const t = new THREE.WebGLRenderTarget(DEPTH, DEPTH, { depthBuffer: true });
    t.depthTexture = new THREE.DepthTexture(DEPTH, DEPTH, THREE.UnsignedIntType);
    return t;
  };
  const target = depthTarget(); const target2 = depthTarget();

  const make = (side = THREE.DoubleSide) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side, fog: false, lights: false, toneMapped: false,
      uniforms: {
        uPaint: { value: null }, uDepth: { value: target.depthTexture }, uHas: { value: 0 }, uOcc: { value: 1 }, uLift: { value: new THREE.Vector3() },
        uPlate: { value: new THREE.Matrix4() }, uRest: { value: new THREE.Matrix4() },
        uPaint2: { value: null }, uDepth2: { value: target2.depthTexture }, uHas2: { value: 0 }, uPlate2: { value: new THREE.Matrix4() },
      },
    });
    mats.push(m);
    return m;
  };
  const depthMat = (rest) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: `attribute vec3 aRest; uniform mat4 uPlate; uniform mat4 uRest;
void main() { gl_Position = uPlate * uRest * vec4(aRest, 1.0); }`,
      fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide,
      uniforms: { uPlate: { value: new THREE.Matrix4() }, uRest: { value: rest } },
    });
    mats.push(m);
    return m;
  };
  const v = new THREE.Vector3();
  
  const rest = (mesh, matrix, was) => {
    const n = mesh.geometry.attributes.position.count; const p = (was || mesh.geometry).attributes.position; const a = new Float32Array(n * 3);
    if (p.count > n) throw new Error('the painted shape has more corners than the mesh that carries it');
    for (let i = 0; i < n; i += 1) {
      v.fromBufferAttribute(p, Math.min(i, p.count - 1));   
      if (matrix) v.applyMatrix4(matrix);
      v.toArray(a, i * 3);
    }
    mesh.geometry.setAttribute('aRest', new THREE.Float32BufferAttribute(a, 3));
  };
  const flat = (mesh, hex) => {
    const n = mesh.geometry.attributes.position.count; const c = new THREE.Color(hex); const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) c.toArray(a, i * 3);
    mesh.geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(a, 3));
  };

  






  function dress(name, group, { bodies = [], skip = null, sky: painted = true, late = [], unpainted = [] } = {}) {
    group.updateMatrixWorld(true);
    const m = make(); const dm = depthMat(m.uniforms.uRest.value); const list = [];
    const visit = (o, wasLate) => {
      if (o === skip) return;
      const isLate = wasLate || late.includes(o);
      if (o.isMesh && o.material === own) {
        rest(o, o.matrixWorld); o.material = m; o.userData.painted = true; list.push({ mesh: o, dm, late: isLate });
      } else if (o.isMesh && o.visible && !o.material.transparent && !unpainted.includes(o) && !bodies.some((b) => b.mesh === o)) {
        
        rest(o, o.matrixWorld, o.userData.wasPainted); list.push({ mesh: o, dm, late: isLate });
      }
      o.children.forEach((c) => visit(c, isLate));
    };
    visit(group, false);
    const moved = bodies.map(({ mesh, hex, at = {} }) => {
      const bm = make(); rest(mesh, null); flat(mesh, hex);
      mesh.userData.painted = true;
      list.push({ mesh, dm: depthMat(new THREE.Matrix4()), at, late: false });
      return { mesh, m: bm, own: mesh.material, at };
    });
    
    const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 16), make(THREE.BackSide));
    sky.position.set(origin[name].x, 0, origin[name].z);
    sky.renderOrder = -10; sky.material.depthWrite = false; flat(sky, painted ? 0x030406 : 0x000000);
    sky.material.uniforms.uOcc.value = 2;
    group.parent.add(sky); sky.updateMatrixWorld(true); rest(sky, sky.matrixWorld);
    
    list.push({ mesh: sky, dm, late: false });
    places.set(name, { group, list, moved, sky, mats: [m, ...moved.map((b) => b.m), ...(painted ? [sky.material] : [])] });
  }

  
  function borrow(copy, original, plateId, at) {
    const m = make(); m.uniforms.uOcc.value = 0; m.uniforms.uLift.value.set(0.72, 0.5, 0.34);
    m.uniforms.uPlate.value.copy(plateMatrix(plateId, at)); m.userData.plate = plateId;
    const from = []; const to = [];
    original.traverse((x) => { if (x.isMesh && x.userData.painted) from.push(x); });
    copy.traverse((x) => { if (x.isMesh && x.material === own) to.push(x); });
    to.forEach((x, i) => {
      if (!from[i]) return;
      x.geometry.setAttribute('aRest', from[i].geometry.attributes.aRest.clone()); x.material = m;
    });
  }

  
  function show(place, shot) {
    const P = places.get(place); const paint = plates.get(shot); const key = `${shot}:${paint ? 1 : 0}`;
    for (const m of mats) {
      if (!m.userData.plate) continue;
      const t = plates.get(m.userData.plate); m.uniforms.uPaint.value = t; m.uniforms.uHas.value = t ? 1 : 0;
    }
    if (!P || key === shown) return;
    shown = key;
    
    for (const [n, q] of places) { q.sky.visible = n === place; q.group.visible = n === place; }
    const M = plateMatrix(shot, origin[place]);
    
    for (const b of P.moved) { b.mesh.material = paint ? b.m : b.own; b.mesh.updateMatrixWorld(true); b.m.uniforms.uRest.value.copy(b.mesh.matrixWorld); }
    for (const m of P.mats) {
      m.uniforms.uPlate.value.copy(M); m.uniforms.uPaint.value = paint; m.uniforms.uHas.value = paint ? 1 : 0;
    }
    if (!paint) return;
    drawDepth(P, shot, M, target);
    const second = SECOND[shot]; const paint2 = second && plates.get(second);
    const M2 = paint2 && plateMatrix(second, origin[place]);
    for (const m of P.mats) {
      m.uniforms.uHas2.value = paint2 ? 1 : 0;
      if (paint2) { m.uniforms.uPaint2.value = paint2; m.uniforms.uPlate2.value.copy(M2); }
    }
    
    if (paint2) {
      for (const b of P.moved) b.m.uniforms.uPlate2.value.multiply(standing(b.mesh, b.at[second])).multiply(b.m.uniforms.uRest.value.clone().invert());
    }
    if (paint2) drawDepth(P, second, M2, target2);
  }

  
  function standing(mesh, at) {
    const here = mesh.position.clone();
    if (at) mesh.position.fromArray(at);
    mesh.updateMatrixWorld(true); const M = mesh.matrixWorld.clone();
    mesh.position.copy(here); mesh.updateMatrixWorld(true);
    return M;
  }

  
  function drawDepth(P, shot, M, into) {
    const sc = new THREE.Scene();
    for (const { mesh, dm, at, late } of P.list) {
      if (late && shot !== 'wreck') continue;
      dm.uniforms.uPlate.value.copy(M);
      if (at) {
        dm.uniforms.uRest.value.copy(standing(mesh, at[shot]));
      }
      const g = new THREE.Mesh(mesh.geometry, dm); g.frustumCulled = false; sc.add(g);
    }
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(into); renderer.clear(true, true, true);
    renderer.render(sc, new THREE.Camera());
    renderer.setRenderTarget(was);
  }

  function dispose() {
    for (const P of places.values()) for (const b of P.moved) b.mesh.material = b.own;   
    for (const m of mats) m.dispose();
    for (const t of [target, target2]) { t.depthTexture.dispose(); t.dispose(); }
    places.clear();
  }
  return { dress, borrow, show, dispose, get shown() { return shown; } };
}
