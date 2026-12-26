









import * as THREE from 'three';


export const THROWS = {
  moon: {
    puffs: 950, clods: 40, heap: 0, gravity: 1.62, drag: 0, during: 1.5,
    out: [3.4, 9.5], up: [0.03, 0.15], heading: null, spread: 1, ring: 1.25, jets: 0,
    size: [0.1, 0.3], swell: 0.4, long: 0.3, alpha: 0.34, close: [2.5, 6.5], clod: [0.025, 0.075],
    light: 0xf6edd8, dark: 0x9d9584, sun: [-0.62, 0.78], glow: 0xffa04a, foot: 0.1,
  },
  venus: {
    puffs: 620, clods: 130, heap: 46, gravity: 8.87, drag: 1.5, during: 0.3,
    out: [3, 17], up: [0.3, 1.3], heading: [-0.85, 0.53], spread: 0.72, ring: 0.75, jets: 13,
    size: [0.16, 0.5], swell: 2.2, long: 0.11, alpha: 0.88, close: [1.2, 3.6], clod: [0.05, 0.24],
    light: 0xd98f55, dark: 0x351a0e, sun: [-0.8, 0.6], glow: 0xff7a2a, foot: 0.1,
  },
};

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const between = ([a, b], k) => a + (b - a) * k;


export function grains(kind, n = THROWS[kind].puffs, seed = 4711) {
  const S = THROWS[kind]; const rnd = seeded(seed); const list = [];
  const jets = Array.from({ length: S.jets }, (_, j) => ({ turn: ((j + 0.5) / S.jets) * 2 - 1, lift: between(S.up, 0.15 + 0.85 * rnd()), far: 0.45 + 0.55 * rnd() }));
  for (let i = 0; i < n; i += 1) {
    
    const jet = jets.length && i % 5 < 3 ? jets[i % jets.length] : null;
    const turn = jet ? jet.turn + (rnd() - 0.5) * 0.09 : ((i * 0.618034) % 1) * 2 - 1;
    const a = (S.heading ? Math.atan2(S.heading[1], S.heading[0]) : 0) + turn * Math.PI * S.spread;
    const k = rnd(); const speed = between(S.out, jet ? k * jet.far : S.heading ? k * k * 0.6 : k); const lift = jet ? jet.lift + (rnd() - 0.5) * 0.12 : between(S.up, rnd());
    list.push({
      born: S.during * (S.heading ? rnd() ** 1.6 : i / n), x: Math.cos(a) * S.ring * (0.7 + 0.5 * rnd()), z: Math.sin(a) * S.ring * (0.7 + 0.5 * rnd()),
      vx: Math.cos(a) * Math.cos(lift) * speed, vy: Math.sin(lift) * speed, vz: Math.sin(a) * Math.cos(lift) * speed,
      size: between(S.size, rnd()), shade: 0.82 + 0.36 * rnd(), spin: rnd() * 6.283,
    });
  }
  return list;
}


export function flight(g, S, t, out = {}) {
  const age = t - g.born; out.age = age; out.down = 0;
  if (age < 0) { out.x = g.x; out.y = 0; out.z = g.z; return out; }
  if (!S.drag) {
    const lands = (2 * g.vy) / S.gravity; const a = Math.min(age, lands);
    out.down = age - a; out.x = g.x + g.vx * a; out.z = g.z + g.vz * a; out.y = Math.max(0, g.vy * a - 0.5 * S.gravity * a * a);
    return out;
  }
  
  const k = (1 - Math.exp(-S.drag * age)) / S.drag;
  out.x = g.x + g.vx * k; out.z = g.z + g.vz * k; out.y = Math.max(0, g.vy * k - 0.5 * S.gravity * 0.12 * age * age);
  return out;
}

const VERT = `
attribute vec2 aCorner; attribute vec4 aLook; attribute float aLit;
varying float vLit; varying vec2 vAt; varying vec4 vLook; varying float vUp;
void main() {
  vAt = aCorner; vLit = aLit; vLook = aLook; vUp = position.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = `
precision highp float;
uniform vec3 uLight; uniform vec3 uDark; uniform vec3 uGlow; uniform float uFoot;
varying float vLit; varying vec2 vAt; varying vec4 vLook; varying float vUp;
void main() {
  float r = length(vAt); float a = atan(vAt.y, vAt.x);
  float rag = 1.0 - 0.16 * (0.5 + 0.5 * sin(a * 3.0 + vLook.z)) - 0.1 * (0.5 + 0.5 * sin(a * 7.0 - vLook.z * 2.3));
  float body = 1.0 - smoothstep(rag * 0.35, rag, r);
  float lit = smoothstep(-0.55, 0.75, vLit);
  vec3 c = mix(uDark, uLight, lit) * vLook.y;
  c = mix(c, uGlow, vLook.w);
  gl_FragColor = vec4(c, body * vLook.x * smoothstep(0.0, uFoot, vUp));
}`;


export function thrownGround(kind, basic, at = [0, 0, 0]) {
  const S = THROWS[kind]; const group = new THREE.Group(); group.position.fromArray(at); group.visible = false;
  const list = grains(kind); const n = list.length;
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(n * 12), 3); const look = new THREE.BufferAttribute(new Float32Array(n * 16), 4); const lit = new THREE.BufferAttribute(new Float32Array(n * 4), 1);
  const corner = new Float32Array(n * 8); const index = [];
  for (let i = 0; i < n; i += 1) {
    corner.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8);
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  geo.setAttribute('position', pos); geo.setAttribute('aLook', look); geo.setAttribute('aLit', lit); geo.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2)); geo.setIndex(index);
  const puffs = basic(new THREE.Mesh(geo, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { uLight: { value: new THREE.Color(S.light) }, uDark: { value: new THREE.Color(S.dark) }, uGlow: { value: new THREE.Color(S.glow) },
      uFoot: { value: S.foot } },
  })));
  puffs.frustumCulled = false; puffs.renderOrder = 3; group.add(puffs);

  
  const lump = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); lump.computeVertexNormals();
  {
    const N = lump.attributes.normal; const c = []; const hi = new THREE.Color(S.light); const lo = new THREE.Color(S.dark); const m = new THREE.Color();
    for (let i = 0; i < N.count; i += 1) { m.copy(lo).lerp(hi, Math.max(0, Math.min(0.8, 0.3 + 0.5 * (N.getX(i) * S.sun[0] + N.getY(i) * S.sun[1])))); c.push(m.r, m.g, m.b); }
    lump.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  }
  const heavy = { ...S, drag: 0 }; const lumps = grains(kind, S.clods, 90210);
  const clods = basic(new THREE.InstancedMesh(lump, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, transparent: true }), S.clods + S.heap));
  clods.frustumCulled = false; group.add(clods);

  const right = new THREE.Vector3(); const up = new THREE.Vector3(); const back = new THREE.Vector3();
  const f = {}; const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const p = new THREE.Vector3(); const s = new THREE.Vector3();
  const order = list.map((g, i) => ({ i, far: 0 }));
  
  const alpha = (age, down) => S.alpha * Math.min(1, age / 0.09) * (S.drag ? Math.max(0, 1 - age / 2.6) : Math.max(0, 1 - down / 0.45));
  function step(t, camera, heat = 0) {
    group.visible = t >= 0; if (!group.visible) return;
    camera.matrixWorld.extractBasis(right, up, back);
    const P = pos.array; const L = look.array; const B = lit.array; const eye = camera.matrixWorld.elements; const O = group.matrixWorld.elements;
    
    for (const o of order) { flight(list[o.i], S, t, f); o.far = -(f.x * back.x + f.y * back.y + f.z * back.z); }
    order.sort((a, b) => b.far - a.far);
    order.forEach((o, slot) => {
      const g = list[o.i]; flight(g, S, t, f);
      
      const near = Math.hypot(f.x + O[12] - eye[12], f.y - eye[13], f.z + O[14] - eye[14]);
      const live = f.age > 0 ? alpha(f.age, f.down) * Math.min(1, Math.max(0, (near - S.close[0]) / (S.close[1] - S.close[0]))) : 0;
      const r = live > 0 ? g.size * (1 + S.swell * (S.drag ? 1 - Math.exp(-1.6 * f.age) : f.age)) : 0;
      
      const slow = S.drag ? Math.exp(-S.drag * f.age) : f.down > 0 ? 0.15 : 1; const vy = g.vy * slow - (S.drag ? 0 : S.gravity * Math.min(f.age, 9) * (f.down > 0 ? 0 : 1));
      let ux = (g.vx * right.x + g.vz * right.z) * slow + vy * right.y; let uy = (g.vx * up.x + g.vz * up.z) * slow + vy * up.y;
      const v = Math.hypot(ux, uy); if (v > 1e-4) { ux /= v; uy /= v; } else { ux = 1; uy = 0; }
      const h = r * (1 + S.long * v); const y = f.y + r * 0.6;
      for (let k = 0; k < 4; k += 1) {
        const along = (k === 1 || k === 2 ? 1 : -1) * h; const across = (k > 1 ? 1 : -1) * r; const j = (slot * 4 + k) * 3;
        const cx = ux * along - uy * across; const cy = uy * along + ux * across;
        P[j] = f.x + right.x * cx + up.x * cy; P[j + 1] = y + right.y * cx + up.y * cy; P[j + 2] = f.z + right.z * cx + up.z * cy;
        B[slot * 4 + k] = (cx * S.sun[0] + cy * S.sun[1]) / Math.max(1e-6, (r + h) / 2);
        const w = (slot * 4 + k) * 4; L[w] = live; L[w + 1] = g.shade; L[w + 2] = g.spin;
        L[w + 3] = heat * Math.max(0, 1 - Math.hypot(f.x, f.z) / 3.4) * 0.8;   
      }
    });
    pos.needsUpdate = true; look.needsUpdate = true; lit.needsUpdate = true;
    lumps.forEach((g, i) => {
      flight(g, heavy, t, f); const r = f.age > 0 ? between(S.clod, (g.size - S.size[0]) / (S.size[1] - S.size[0])) : 0;
      const turn = Math.min(f.age, f.age - f.down) * 7; e.set(g.spin + turn, g.spin * 2 + turn * 0.7, 0); q.setFromEuler(e);
      m4.compose(p.set(f.x, f.y + r * 0.4, f.z), q, s.set(r, r * 0.8, r * 0.9)); clods.setMatrixAt(i, m4);
    });
    
    for (let i = 0; i < S.heap; i += 1) {
      const g = lumps[i]; const a = (i / S.heap) * 6.283; const [hx, hz] = S.heading; const r = (0.1 + 0.3 * ((g.spin * 7.3) % 1) ** 2) * Math.min(1, t / 0.12); const off = 0.72 + 0.5 * ((g.spin * 3.1) % 1);
      const along = Math.cos(a) * 1.55 * off; const across = Math.sin(a) * 1.25 * off;
      e.set(g.spin, g.spin * 2, 0); q.setFromEuler(e);
      m4.compose(p.set(hx * along - hz * across, r * 0.45, hz * along + hx * across), q, s.set(r, r, r)); clods.setMatrixAt(S.clods + i, m4);
    }
    clods.instanceMatrix.needsUpdate = true;
  }
  return { group, puffs, clods, step };
}



export const DIG = 3.2;
export function fallen(t, F, out = [0, 0, 0]) {
  const long = Math.hypot(...F.to.map((v, a) => v - F.from[a]));
  const u = Math.min(1, Math.max(0, t / F.time)); let s = (0.45 * u + 0.55 * u * u) * long;
  if (t > F.time) { const v = (1.55 * long) / F.time; s += DIG * (1 - Math.exp((-v * (t - F.time)) / DIG)); }
  for (let a = 0; a < 3; a += 1) out[a] = F.from[a] + ((F.to[a] - F.from[a]) * s) / long;
  return out;
}
