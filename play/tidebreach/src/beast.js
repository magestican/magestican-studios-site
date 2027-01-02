


import * as THREE from 'three';
import { shell, turned, ball, skin, join } from './armour.js';
import { NOISE3 } from './surfaces.js';
import { lampStone } from './cityField.js';

const BONE = 0xcdbf9f; const PLATES = 0xb3a78b; const HIDE = 0x676048; const DARK = 0x3b382d; const BELLY = 0x8f856a; const EYE = 0xff00ff; 
const WIDE = 15.5; const LONG = 18.5; const SUNK = 8.4; 
export const LAMP_Y = 20.4;


const CENTRES = [[0, -13, 0], [0, -6.6, 0], [0, 0, 0], [0, 6.6, 0], [0, 12.8, 0], ...[-1, 1].flatMap((s) => [[s * 8, -9.4, 0], [s * 9.2, -2.9, 0], [s * 9, 4, 0], [s * 7, 10.4, 0]]),
  ...Array.from({ length: 22 }, (_, i) => { const a = ((i + 0.5) / 22) * Math.PI * 2; return [Math.sin(a) * WIDE * 0.95, Math.cos(a) * LONG * 0.95, 1]; })];

function seamAt(x, z) {
  let a = 1e9; let b = 1e9;
  for (const [cx, cz, rim] of CENTRES) { const d = Math.hypot(x - cx, z - cz) + (rim ? 1.1 : 0); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return b - a;
}
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function backAt(x, z) {
  const r = Math.hypot(x / WIDE, z / LONG); if (r >= 1) return -1;
  return 5.4 + 7.4 * (1 - r ** 2.3) ** 0.62 + 0.75 * smooth(0, 3.4, seamAt(x, z));
}

function dome() {
  const R = 15; const A = 56; const pts = []; const faces = []; const colors = [];
  const at = (r, a) => { const jag = 1 + 0.055 * smooth(0.8, 1, r) * (Math.cos(a) > -0.2 ? 1 : 0.35) * Math.abs(Math.sin(a * 11)) * 2 - 0.03; return [Math.sin(a) * WIDE * r * jag, Math.cos(a) * LONG * r * jag]; };
  for (let i = 0; i <= R; i += 1) for (let j = 0; j < A; j += 1) {
    const r = (i / R) ** 0.8; const [x, z] = at(r, (j / A) * Math.PI * 2); const c = Math.min(0.995, r);
    pts.push([x, r > 0.99 ? 5.1 : Math.max(5.1, backAt(x * c / Math.max(r, 0.01), z * c / Math.max(r, 0.01))), z]);
  }
  
  for (const [r, y] of [[0.9, 3.9], [0.55, 3.1], [0, 3]]) for (let j = 0; j < A; j += 1) { const a = (j / A) * Math.PI * 2; pts.push([Math.sin(a) * WIDE * r, y, Math.cos(a) * LONG * r]); }
  const rows = pts.length / A;
  for (let i = 0; i < rows - 1; i += 1) for (let j = 0; j < A; j += 1) {
    const k = (j + 1) % A; const [a, b, c, d] = [i * A + j, i * A + k, (i + 1) * A + k, (i + 1) * A + j]; faces.push([a, c, b], [a, d, c]);
    const paint = i >= R ? BELLY : i >= R - 2 ? BONE : PLATES; colors.push(paint, paint);
  }
  return skin(pts, faces, colors);
}


const JOINTS = [[0, 7, 0, -1], [0, 7, -13, 0], [0, 7.6, -18.5, 1], [0, 8.4, -23.5, 2], [0, 7.4, -24.5, 3], [0, 5.6, 16, 0],
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([s, e]) => [s * 10.5, 7.2, e * 10.5, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([s, e], i) => [s * 17, 8, e * 14, 6 + i])];
const [BODY, NECK, NAPE, HEAD, JAW, TAIL, HIP, KNEE] = [0, 1, 2, 3, 4, 5, 6, 10];


function build() {
  const parts = []; const on = (bone, ...list) => { for (const q of list.flat(Infinity)) parts.push({ q, bone }); };
  const round = { form: 'round', n: 2.3, around: 14, along: 7 };
  on(BODY, dome());
  
  for (const [x, z, rim] of CENTRES) if (!rim && !(x === 0 && z === 0)) { const y = backAt(x, z) - 0.5; const h = x ? 1.9 : 2.8; on(BODY, shell([[x, y, z - 0.4], [x * 1.06, y + h * 0.62, z + 0.9], [x * 1.08, y + h, z + 2.6]], [[0, x ? 1.5 : 1.9, 1.9], [0.55, 0.85, 1], [1, 0.08, 0.1]], { color: BONE, ...round, around: 8, along: 4, up: [0, 0, 1] })); }
  
  on(BODY, [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + Math.PI / 4; const [c, s] = [Math.cos(a), Math.sin(a)]; return shell([[c * 3.6, 12, s * 3.6], [c * 5.4, 15.6, s * 5.4], [c * 4.6, 20, s * 4.6], [c * 2.9, 22.4, s * 2.9]], [[0, 1.7, 1.5], [0.35, 1.05, 1], [0.75, 0.6, 0.6], [1, 0.07, 0.07]], { color: BONE, ...round, around: 9, along: 8, up: [c, 0, s] }); }));
  
  const neck = shell([[0, 6.8, -11], [0, 7.2, -17], [0, 8.4, -24]], [[0, 4.4, 3.4], [0.25, 3.7, 3.1], [0.4, 3.9, 3.2], [0.55, 3.4, 2.9], [0.7, 3.6, 3], [1, 2.9, 2.6]], { color: HIDE, ...round, around: 16, along: 12 });
  parts.push({ q: neck, blend: (x, y, z) => (z > -17 ? [BODY, NECK, smooth(-10.5, -14.5, z)] : z > -21 ? [NECK, NAPE, smooth(-17, -20, z)] : [NAPE, HEAD, smooth(-21.5, -24, z)]) });
  on(HEAD, shell([[0, 9, -21.5], [0, 9.6, -25.5], [0, 8.9, -29.6], [0, 7.3, -32.4]], [[0, 2.8, 2.1], [0.3, 4.1, 2.6], [0.62, 3, 2.1], [0.88, 1.3, 1.4], [1, 0.12, 0.5]], { color: PLATES, ...round, n: 2.8, under: 3.4, around: 18, along: 14 }),
    shell([[0, 8.2, -30.6], [0, 7, -32.6], [0, 5.3, -32.8]], [[0, 1.2, 0.9], [0.55, 0.6, 0.7], [1, 0.06, 0.08]], { color: BONE, ...round, around: 8, along: 5, up: [0, 0, 1] }),
    [-1, 1].map((s) => [shell([[s * 2.4, 11.1, -28.4], [s * 3.6, 11.9, -25.4], [s * 4.3, 11.2, -21.6]], [[0, 0.5, 0.4], [0.4, 1, 0.75], [1, 0.1, 0.1]], { color: BONE, ...round, around: 8, along: 5 }), ball([s * 3.1, 9.9, -27.4], 0.95, EYE)]));
  on(JAW, shell([[0, 7, -22.5], [0, 6.3, -27], [0, 6.2, -31]], [[0, 2.5, 0.9], [0.5, 2.6, 1], [0.85, 1.3, 0.8], [1, 0.3, 0.4]], { color: BELLY, ...round, around: 12, along: 7 }));
  
  const bow = [[0, 5.8, 12], [1.2, 5, 19], [6, 3.4, 26], [13.5, 1.9, 30.5], [21, 1, 31]];
  on(TAIL, shell(bow, [[0, 4.6, 2.8], [0.3, 3.7, 2.4], [0.6, 2.3, 1.7], [0.85, 1.2, 1], [1, 0.12, 0.12]], { color: HIDE, ...round, around: 12, along: 14 }),
    [[0.6, 7.3, 15.5, 1], [2.4, 6.6, 20.5, 0.95], [5.6, 5.3, 24.8, 0.85], [9.8, 4, 28, 0.7], [14.4, 2.9, 29.8, 0.55]].map(([x, y, z, k]) => shell([[x, y - 0.8, z - 1.4 * k], [x + 0.5, y + 2.2 * k, z + 1.5 * k]], [[0, 0.8 * k, 1.9 * k], [1, 0.06, 0.1]], { color: BONE, ...round, around: 7 })));
  
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([s, e], i) => {
    const H = [s * 9.5, 6.6, e * 9.5]; const K = [s * 17, 8, e * 14]; const F = [s * 18.6, 0.6, e * 15.4];
    on(HIP + i, shell([H, [s * 14, 8.4, e * 12], K], [[0, 3.4, 3], [0.5, 3.5, 3.1], [1, 2.9, 2.7]], { color: HIDE, ...round, along: 5 }), ball([K[0], K[1] + 0.1, K[2]], 3, HIDE));
    on(KNEE + i, shell([[K[0], K[1] + 1, K[2]], [(K[0] + F[0]) / 2 + s * 0.5, 4.4, (K[2] + F[2]) / 2], F], [[0, 2.7, 2.7], [0.5, 2.5, 2.5], [0.85, 3.1, 3], [1, 3.5, 3.4]], { color: HIDE, ...round, along: 6, up: [0, 0, 1], bands: [[0.86, 1, DARK]] }),
      shell([[K[0] + s * 1.4, 9.8, K[2] + e * 0.6], [F[0] + s * 1.5, 4, F[2] + e * 0.8]], [[0, 1.3, 1], [0.5, 2, 0.9], [1, 0.6, 0.4]], { color: PLATES, ...round, around: 8, up: [s, 0, e] }),
      [-0.75, 0, 0.75].map((a) => { const b = Math.atan2(s * 0.75, -1) + a; const [x, z] = [Math.sin(b), Math.cos(b)]; return shell([[F[0] + x * 2.4, 1.2, F[2] + z * 2.4], [F[0] + x * 4.4, 1.1, F[2] + z * 4.4], [F[0] + x * 5.8, 0, F[2] + z * 5.8]], [[0, 0.9, 0.9], [0.5, 0.7, 0.7], [1, 0.07, 0.07]], { color: BONE, ...round, around: 7, along: 3 }); }));
  });
  const geo = join(parts.map((p) => ({ ...p.q, rim: null }))); geo.deleteAttribute('rim');
  const n = geo.attributes.position.count; const index = new Uint8Array(n * 4); const weight = new Float32Array(n * 4); const back = new Float32Array(n); let i = 0;
  for (const { q, bone, blend } of parts) for (let v = 0; v < q.pos.length; v += 3) {
    const [a, b, w] = blend ? blend(q.pos[v], q.pos[v + 1], q.pos[v + 2]) : [bone, 0, 0];
    index[i * 4] = a; index[i * 4 + 1] = b; weight[i * 4] = 1 - w; weight[i * 4 + 1] = w; back[i] = q === parts[0].q ? 1 : 0; i += 1;
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4)); geo.setAttribute('back', new THREE.BufferAttribute(back, 1));
  return geo;
}


function seamMap() {
  const N = 192; const d = new Uint8Array(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) d[j * N + i] = Math.min(255, seamAt(((i + 0.5) / N - 0.5) * 40, ((j + 0.5) / N - 0.5) * 40) * 64);
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

function hide(seams) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.9 });
  const own = { uLight: { value: new THREE.Color() }, uBurn: { value: 0 }, uEye: { value: 0 }, uGone: { value: 0 }, uSeams: { value: seams }, uMud: { value: 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float back; varying float vBack; varying vec3 vOn; varying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBack = back; vOn = position;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vBack; varying vec3 vOn; varying vec3 vAt; uniform vec3 uLight; uniform float uBurn, uEye, uGone, uMud; uniform sampler2D uSeams;\n${NOISE3}`)
      .replace('#include <color_fragment>', `float cleft = texture2D(uSeams, vOn.xz / 40.0 + 0.5).r * 4.0; if (uGone > 0.0 && vAt.y + 2.5 * n3(vOn * 0.7) > mix(40.0, 3.0, uGone)) discard;
        vec3 coat = vColor; float eye = step(0.9, coat.r) * step(0.9, coat.b) * step(coat.g, 0.1);
        float seam = mix(9.0, cleft, step(0.5, vBack));
        float stain = n3(vOn * 0.23) * 0.6 + n3(vOn * 0.8 + 5.0) * 0.4; float grit = n3(vOn * 2.6); float ring = 0.5 + 0.5 * sin(seam * 7.0 + stain * 3.0);
        coat *= mix(0.34, 1.14, smoothstep(0.25, 0.68, stain)) * (0.74 + 0.46 * grit);
        float fold = abs(n3(vec3(vOn.x * 0.9, vOn.y * 1.5, vOn.z * 0.9) + stain * 2.0) - 0.5); coat *= mix(1.0, mix(0.42, 1.06, smoothstep(0.02, 0.11, fold)), 1.0 - step(0.5, vBack)); // hide in folds, or the legs looked like clay
        coat *= mix(1.0, 0.86 + 0.14 * ring, step(0.5, vBack)); // rings of growth on every plate
        coat = mix(coat, vec3(0.055, 0.075, 0.030), 0.55 * smoothstep(0.56, 0.74, n3(vOn * 0.34 + 11.0))); // weed that grew on it
        coat *= mix(0.22, 1.0, smoothstep(0.10, 0.75, seam));
        float wet = uMud * 3.4 + 1.6; coat = mix(coat, vec3(0.045, 0.038, 0.026), 0.85 * smoothstep(wet, wet * 0.3, vAt.y + 2.2 * (stain - 0.5)));
        float burn = smoothstep(0.62, 0.05, seam) * uBurn; diffuseColor.rgb = mix(coat, vec3(0.02), eye);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uLight * (burn * 1.9 + 0.07 * uBurn * smoothstep(2.2, 0.0, seam) + eye * uEye * 3.4);');
  };
  m.customProgramCacheKey = () => 'beast';
  return { m, own };
}

let geo = null; let seams = null;
const ROOT = JOINTS.map(([x, y, z, p]) => (p < 0 ? [x, y, z] : [x - JOINTS[p][0], y - JOINTS[p][1], z - JOINTS[p][2]]));
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;


export function createBeast({ up = 0, hull = 0, seed = 0, still = false } = {}) {
  geo ??= build(); seams ??= seamMap();
  const { m, own } = hide(seams); const mesh = new THREE.SkinnedMesh(geo, m); const bones = JOINTS.map(() => new THREE.Bone());
  JOINTS.forEach(([, , , p], i) => { bones[i].position.set(...ROOT[i]); if (p < 0) mesh.add(bones[i]); else bones[p].add(bones[i]); });
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
  const lamp = new THREE.Mesh(lampStone(3.5), new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true })); lamp.position.y = LAMP_Y - JOINTS[0][1]; lamp.scale.y = 1.35; bones[BODY].add(lamp);
  const s = { up, hull, gait: 0, pace: 0, look: 0, reach: 0, rear: 0, hurl: 1, feet: [0, 0, 0, 0] };
  const beast = {
    mesh, lamp, state: s, gone: own.uGone,
    
    height(dx, dz) { const [c, n] = [Math.cos(s.hull), Math.sin(s.hull)]; const y = backAt(dx * c - dz * n, dx * n + dz * c); return y < 0 ? 0 : Math.max(0, y - SUNK * (1 - lift(s.up))); },
    hurl() { s.hurl = 0; },
    
    pose(dt, time, { want, face, far, aim, peek = false, color }) {
      s.up = want > s.up ? Math.min(1, s.up + dt / 1.5) : Math.max(0, s.up - dt / 2.4); if (still) s.up = want;
      const k = (v) => 1 - Math.exp(-dt * v); const was = s.hull; s.hull = turnTo(s.hull, face, k(1.5)); const spin = Math.atan2(Math.sin(s.hull - was), Math.cos(s.hull - was));
      const go = far + Math.abs(spin) * 12; s.gait += go / 15; s.pace += ((go > dt * 0.6 ? 1 : 0) - s.pace) * k(5); s.reach += ((aim === null ? 0 : 1) - s.reach) * k(5); s.hurl = Math.min(1, s.hurl + dt / 0.9);
      const to = aim === null ? 0 : Math.max(-1.5, Math.min(1.5, Math.atan2(Math.sin(aim - s.hull), Math.cos(aim - s.hull)))); s.look += ((aim === null ? (still ? 0 : Math.sin(time * 0.31 + seed * 2) * 0.35 * s.up) : to) - s.look) * k(aim === null ? 1.5 : 7);
      const u = lift(s.up); const breath = still ? 0 : Math.sin(time * (0.9 + 0.5 * u) + seed * 1.7); const sway = still ? 0 : Math.sin(s.gait * Math.PI * 2) * s.pace; const heave = Math.sin(Math.PI * s.up) * (want ? 1 : 0.4);
      const whip = s.hurl < 1 ? Math.sin(Math.PI * Math.min(1, s.hurl * 1.5)) * (1 - s.hurl) : 0;
      mesh.rotation.y = s.hull; const B = bones[BODY];
      B.position.y = JOINTS[0][1] - SUNK * (1 - u) + breath * (0.28 - 0.1 * u) + Math.abs(sway) * 0.35; B.rotation.set(-0.16 * heave + 0.05 * s.reach - 0.12 * whip, 0, sway * 0.035);
      
      s.rear += ((aim !== null && Math.cos(aim) < 0 ? -Math.cos(aim) : 0) - s.rear) * k(5); const over = s.rear * s.reach * u; const aside = over * (Math.sin(aim ?? 0) > 0 ? 0.66 : -0.66); const stoop = s.reach * (1 - whip) * (1 - s.rear);
      bones[NECK].rotation.set((0.30 - 0.55 * stoop) * u + over * 0.42 + whip * 0.9 + breath * 0.02, s.look * 0.45 + aside, 0); bones[NAPE].rotation.set((0.16 - 0.2 * stoop) * u + over * 0.38 + whip * 0.5, s.look * 0.35 + aside * 0.5, 0);
      bones[HEAD].rotation.set((-0.36 + 0.3 * stoop) * u - over * 0.42 + 0.1 * (1 - u) + whip * 0.2, s.look * 0.3 - aside * 1.5, 0); bones[JAW].rotation.x = -(0.05 + (0.42 + 0.2 * s.rear) * s.reach + 0.3 * whip) * u;
      bones[TAIL].rotation.set(-0.12 * (1 - u), (still ? 0 : Math.sin(time * 0.7 + seed) * 0.16) + sway * 0.1, 0);
      const down = [];
      for (let i = 0; i < 4; i += 1) { 
        const p = (s.gait + [0, 0.5, 0.75, 0.25][i]) % 1; const air = p < 0.25; const swing = (air ? -1 + (p / 0.25) * 2 : 1 - ((p - 0.25) / 0.75) * 2) * s.pace; const side = i % 2 ? 1 : -1; const high = air ? Math.sin((p / 0.25) * Math.PI) * s.pace : 0;
        if (s.feet[i] && !air && s.pace > 0.4) down.push(i); s.feet[i] = air;
        bones[HIP + i].rotation.set(0, side * swing * 0.30, side * (high * 0.30 + 0.5 * heave * (1 - s.up))); bones[KNEE + i].rotation.set(0, 0, -side * high * 0.34);
      }
      own.uLight.value.lerp(color, k(3)); own.uBurn.value = 0.16 + 0.84 * u * (1 + (still ? 0 : 0.14 * breath)) + whip * 1.2; own.uEye.value = Math.max(u, peek ? 0.7 : 0.05); own.uMud.value = 1 - u;
      return down.map((i) => { const [x, z] = [(i % 2 ? 1 : -1) * 18.6, (i < 2 ? -1 : 1) * 15.4]; const [c, n] = [Math.cos(s.hull), Math.sin(s.hull)]; return [x * c + z * n, -x * n + z * c]; });
    },
    dispose() { m.dispose(); lamp.geometry.dispose(); lamp.material.dispose(); },
  };
  own.uLight.value.set(0xa39c8a);
  return beast;
}

const lift = (t) => { const p = smooth(0.12, 0.92, t); return p + 0.07 * Math.sin(Math.PI * smooth(0.6, 1, t)); };
