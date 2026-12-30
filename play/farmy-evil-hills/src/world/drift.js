








import * as THREE from 'three';
import { DRIFT, ventsAlong, makeDrift, stepDrift, puffOf, partedBy, nearestBeasts } from '../../../../web-engine/horror/drift.js';

let PUFF = null;

export function puffSprite() {
  if (PUFF) return PUFF;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  PUFF = new THREE.CanvasTexture(c);
  return PUFF;
}

const VERT = `
attribute float aSize;
attribute vec3 aCol;
attribute float aAlpha;
varying vec3 vCol;
varying float vA;
uniform float uScale;
void main() {
  vCol = aCol;
  vA = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(0.2, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform sampler2D uMap;
varying vec3 vCol;
varying float vA;
void main() {
  float a = texture2D(uMap, gl_PointCoord).a;
  gl_FragColor = vec4(vCol, vA * a);
}`;






export function puffPoints(cap) {
  const pos = new Float32Array(cap * 3);
  const col = new Float32Array(cap * 3);
  const size = new Float32Array(cap);
  const alpha = new Float32Array(cap);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { uMap: { value: puffSprite() }, uScale: { value: 500 } },
    
    
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.userData.noBake = true;
  points.renderOrder = 2;
  return {
    points, pos, col, size, alpha,
    scaleFor(camera, heightPx, split) {
      if (camera) mat.uniforms.uScale.value = (split ? heightPx / 2 : heightPx) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    },
    commit(n) {
      geo.setDrawRange(0, n);
      for (const k of ['position', 'aCol', 'aSize', 'aAlpha']) geo.attributes[k].needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}


export function puffTint(col, i, L, white) {
  
  
  const m = Math.max(L[0], L[1], L[2], 1e-6); const k = Math.min(1, 0.85 / m) * 0.9;
  const g = 0.8 * Math.min(1, m * 2);
  for (let c = 0; c < 3; c += 1) col[i * 3 + c] = L[c] * k * (1 - white) + g * white;
  return m;
}


export const DARK_AIR = 0.85;


export function driftSources(vents, { height }) {
  const out = [];
  for (const v of vents) {
    if (v.kind === 'stock') out.push({ name: 'steamElbow', x: v.x, z: v.z, yaw: Math.atan2(v.nx, v.nz), y: v.y, top: height - 0.17 });
    else if (v.kind === 'processing') out.push({ name: 'floorVent', x: v.x, z: v.z, yaw: Math.atan2(v.nx, v.nz) });
  }
  return out;
}





export function buildDrift({ runs, archetype, seed, width, height, doors = [], solids = [], open = () => false }) {
  const inDoor = (x, z) => doors.some((d) => Math.abs(x - d.x) < width * 0.6 && Math.abs(z - d.z) < d.w);
  
  
  
  const behindProp = (v) => v.nx !== 0 || v.nz !== 0 ? solids.some((p) => Math.hypot(v.x - p.x, v.z - p.z) < (p.r || 0.3) + 0.55) : false;
  const vents = ventsAlong(runs, { archetype, seed, width, height }).filter((v) => !inDoor(v.x, v.z) && !behindProp(v)
    
    && !((v.nx !== 0 || v.nz !== 0) && open(v.x, v.z)));
  
  for (const v of vents) if (v.kind === 'stock') { v.x += v.nx * 0.14; v.z += v.nz * 0.14; }
  const st = makeDrift(vents, { archetype, seed, width, height });
  const puffs = puffPoints(DRIFT.budget);
  const { points, pos, col, size, alpha } = puffs;
  let lastAlive = 0;
  return {
    points, vents, st,
    step(dt, { focus = [], beasts = [], split = false, calm = false, camera = null, look = null, heightPx = 900 } = {}) {
      lastAlive = stepDrift(st, dt, { focus, budget: split ? DRIFT.splitBudget : DRIFT.budget, calm });
      puffs.scaleFor(camera, heightPx, split);
      const n = st.n; const eye = camera ? { x: camera.matrixWorld.elements[12], z: camera.matrixWorld.elements[14] } : null;
      const lamp = 1 - DARK_AIR * (look && look.dark ? look.dark() : 0);
      const bodies = eye && beasts.length ? [...focus, ...nearestBeasts(beasts, eye)] : focus;   
      for (let i = 0; i < n; i += 1) {
        const p = puffOf(st, i);
        pos[i * 3] = st.x[i]; pos[i * 3 + 1] = st.y[i]; pos[i * 3 + 2] = st.z[i];
        size[i] = p.size;
        const L = look ? look.fieldAt(st.x[i], st.y[i] + 0.3, st.z[i]) : [0.4, 0.4, 0.4];
        
        const m = puffTint(col, i, L, st.kind.white || 0);
        alpha[i] = p.alpha * lamp * Math.min(1, m * 1.6) * (eye ? partedBy(st.x[i], st.z[i], p.size, eye, bodies) : 1);   
      }
      puffs.commit(n);
      return n;
    },
    stats() {
      const at = [];
      for (let i = 0; i < Math.min(st.n, 12); i += 1) at.push([+st.x[i].toFixed(2), +st.y[i].toFixed(2), +st.z[i].toFixed(2), +alpha[i].toFixed(3)]);
      return { kind: archetype, vents: vents.length, alive: st.n, spawned: st.spawned, budget: DRIFT.budget, split: DRIFT.splitBudget, lastAlive, at };
    },
    dispose() { puffs.dispose(); },
  };
}
