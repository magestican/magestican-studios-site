



import * as THREE from 'three';
import { HOUSES } from './machines.js';
import { join, turned, shell, coarse } from './armour.js';
import { tower, shard } from './city.js';
import { lampStone, merged } from './cityField.js';
import { createBeast } from './beast.js';
import { createEffects } from './effects.js';
import { ruin } from './surfaces.js';

const R = 30; 
const STEP = 57; 
const DEEP = 34; 
const PITCH = [0.98, 1.16]; 
const ABYSS = 0x0d0e0d;
const corner = (i, r = R) => [Math.sin((i * Math.PI) / 3) * r, Math.cos((i * Math.PI) / 3) * r];


function seaTop() {
  const pos = []; const edge = []; const N = 5;
  for (let i = 0; i < 6; i += 1) {
    const [a, b] = [corner(i), corner(i + 1)]; const at = (u, v) => [a[0] * u + b[0] * v, 0, a[1] * u + b[1] * v, u + v];
    for (let p = 0; p < N; p += 1) for (let q = 0; q < N - p; q += 1) {
      const t = [[p, q], [p + 1, q], [p, q + 1]]; const k = q < N - p - 1 ? [...t, [p + 1, q], [p + 1, q + 1], [p, q + 1]] : t;
      for (const [u, v] of k) { const c = at(u / N, v / N); pos.push(c[0], c[1], c[2]); edge.push(c[3]); }
    }
  }
  return geometry(pos, edge);
}

function seaSides() {
  const pos = []; const edge = [];
  for (let i = 0; i < 6; i += 1) {
    const [a, b] = [corner(i), corner(i + 1)]; const [c, d] = [corner(i, R * 0.86), corner(i + 1, R * 0.86)];
    for (const [x, y, z, t] of [[a[0], 0, a[1], 0], [c[0], -DEEP, c[1], 1], [b[0], 0, b[1], 0], [b[0], 0, b[1], 0], [c[0], -DEEP, c[1], 1], [d[0], -DEEP, d[1], 1]]) { pos.push(x, y, z); edge.push(t); }
  }
  return geometry(pos, edge);
}
function geometry(pos, edge) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  return g;
}
const NOISE = `float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;
const VERTEX = 'attribute float edge; varying float vEdge; varying vec3 vAt; void main() { vEdge = edge; vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

const TOP = `varying float vEdge; varying vec3 vAt; uniform float uTime, uLit, uFire; uniform vec3 uHouse; ${NOISE}
  float fbm(vec2 p) { return vn(p) * 0.5 + vn(p * 2.1 + 7.0) * 0.28 + vn(p * 4.3 + 3.0) * 0.15 + vn(p * 8.9) * 0.07; }
  void main() { vec2 p = vAt.xz; float n = fbm(p * 0.11); float grit = fbm(p * 0.6 + 4.0); float ash = fbm(p * 0.045 + 50.0);
    vec3 mud = mix(vec3(0.020, 0.018, 0.015), vec3(0.092, 0.082, 0.066), smoothstep(0.30, 0.72, n)) * (0.45 + 1.1 * grit); // Greenport's ground: wet sea floor, pools standing in it
    float wet = smoothstep(0.56, 0.60, fbm(p * 0.075 + 21.0)); mud = mix(mud, vec3(0.010, 0.022, 0.018) + vec3(0.05, 0.075, 0.062) * smoothstep(0.62, 0.9, vn(p * vec2(0.3, 0.7) + uTime * 0.25)), wet * 0.9);
    vec3 coal = mix(vec3(0.010, 0.009, 0.008), vec3(0.046, 0.038, 0.032), smoothstep(0.35, 0.7, n)) * (0.5 + 1.0 * grit); // Redcliff's ground: burnt black, still alight in its cracks
    vec2 q = p + 5.0 * vec2(vn(p * 0.12), vn(p * 0.12 + 8.0)); float crack = min(abs(2.0 * vn(q * 0.13) - 1.0), abs(2.0 * vn(q * 0.21 + 13.0) - 1.0) * 1.4); float hot = smoothstep(0.075, 0.0, crack) * smoothstep(0.34, 0.60, ash); float beat = 0.65 + 0.35 * sin(uTime * 0.9 + ash * 20.0);
    coal += vec3(1.0, 0.24, 0.025) * (hot * 1.7 + smoothstep(0.24, 0.0, crack) * smoothstep(0.34, 0.60, ash) * 0.07) * beat;
    vec3 c = mix(mud, coal, uFire);
    float rough = (vn(p * 0.8) - 0.5) * 0.05; float lip = smoothstep(0.93, 0.955, vEdge + rough); c = mix(c, vec3(0.13, 0.12, 0.10) * (0.5 + grit), lip); // the broken edge of the slab
    float line = smoothstep(0.855, 0.87, vEdge) * (1.0 - smoothstep(0.895, 0.91, vEdge)); c = mix(c, uHouse * 0.85, line * 0.75); c += uHouse * 0.10 * smoothstep(0.62, 0.9, vEdge) * (1.0 - lip);
    c = mix(c, vec3(1.0, 0.80, 0.46) * 1.35, max(line, smoothstep(0.84, 0.855, vEdge) * (1.0 - smoothstep(0.915, 0.93, vEdge)) * step(0.99, uLit)) * uLit);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;
const SIDE = `varying float vEdge; varying vec3 vAt; uniform float uTime, uFire; uniform vec3 uHouse, uAbyss; ${NOISE}
  void main() { float along = vAt.x * 0.9 + vAt.z * 0.7; float fall = vn(vec2(along * 0.9, vAt.y * 0.10 + uTime * 1.3)) * 0.6 + vn(vec2(along * 2.3, vAt.y * 0.16 + uTime * 2.0)) * 0.4;
    float beds = vn(vec2(along * 0.12, vAt.y * 0.8)) * 0.6 + vn(vec2(along * 0.5, vAt.y * 2.1)) * 0.4; vec3 rock = mix(vec3(0.016, 0.014, 0.012), vec3(0.085, 0.074, 0.060), beds);
    vec3 run = mix(vec3(0.21, 0.23, 0.205), vec3(1.0, 0.26, 0.03) * 1.3, uFire); float where_ = smoothstep(0.60, 0.72, vn(vec2(along * 0.16, 3.0))); // water runs off the one, what melted off the other
    vec3 c = mix(rock, run, where_ * smoothstep(0.40, 0.72, fall + 0.25 * (1.0 - vEdge)) * (1.0 - 0.6 * vEdge));
    gl_FragColor = vec4(mix(c, uAbyss, smoothstep(0.10, 0.95, vEdge)), 1.0);
    #include <colorspace_fragment>
  }`;










export function createWarMap({ renderer, picture, sky, kits, solid, provinces, neighbours, gates, chance, still }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(ABYSS); scene.environment = sky;
  const camera = new THREE.PerspectiveCamera(24, 1, 20, 2400);
  scene.add(new THREE.HemisphereLight(0xa3a9a6, 0x3a332b, 1.5));
  const sun = new THREE.DirectionalLight(0xf6e6d0, 4.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 1; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 600 });
  sun.position.set(-230, 190, 40); scene.add(sun, sun.target);
  const clock = { value: 0 }; const abyss = { value: new THREE.Color(ABYSS) };
  const colour = HOUSES.map((h) => new THREE.Color(h.css));
  const top = seaTop(); const sides = seaSides();
  const stone = ruin();

  
  coarse(true);
  const quarter = (n) => {
    const r = chance(70 + n); const list = []; const put = (geo, x, y, z, roll = 0) => list.push(geo.applyMatrix4(new THREE.Matrix4().makeRotationZ(roll).setPosition(x, y, z)));
    const ring = [[-17, -7], [-9, -17], [9, -17], [17, -7]];
    for (const [x, z] of ring) {
      const w = 7 + r() * 4;
      put(join(tower(r, { w, d: w * (0.8 + r() * 0.3), floors: 4 + Math.floor(r() * 5) + (z < -10 ? 3 : 0), H: 2.5, n: 2 + r() * 0.8, lip: 0.4, bite: r() < 0.6 ? 0.2 + r() * 0.45 : 0, hurt: r() * 6.28, twist: (r() - 0.5) * 0.5, m: 22 })), x + (r() - 0.5) * 4, -1, z + (r() - 0.5) * 4, (r() - 0.5) * 0.14);
    }
    for (let i = 0; i < 3; i += 1) put(join([shard(r, 1.2 + r() * 1.6)]), (r() - 0.5) * 40, 0.2, 2 + r() * 6, (r() - 0.5) * 0.5);
    return merged(list);
  };
  const quarters = Array.from({ length: 7 }, (_, n) => quarter(n));
  
  const gateGeo = merged([join([
    turned([[0, -1, 0], [0, 5, 0]], [[0, 15], [0.8, 14], [1, 11]], 0x6d675b, { seams: [0.5], around: 24 }), turned([[0, 4, 0], [0, 52, 0]], [[0, 5.4], [0.5, 3.4], [1, 1]], 0x8a8272, { seams: [0.25, 0.5, 0.75], around: 20 }),
    [0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; const [c, s] = [Math.cos(a), Math.sin(a)]; return shell([[c * 13, 2, s * 13], [c * 7, 20, s * 7], [c * 8.5, 36, s * 8.5]], [[0, 0.8, 2.6], [0.45, 0.6, 1.8], [1, 0.2, 0.5]], { color: 0x9a917f, up: [c, 0, s], seams: [0.3, 0.62] }); }),
  ])]);
  coarse(false);
  const lampGeo = lampStone(4.6);

  const STAND = [['trooper', -8, 5, 2.7], ['bastion', 8, 4, 3.6], ['trooper', -15, 9, 2.4]];
  const tiles = provinces.map((p) => {
    const group = new THREE.Group(); group.position.set(p.x * STEP, 0, p.y * STEP); scene.add(group);
    const own = { uTime: clock, uHouse: { value: new THREE.Color() }, uFire: { value: 0 }, uLit: { value: 0 }, uAbyss: abyss };
    const mat = (fragmentShader) => new THREE.ShaderMaterial({ uniforms: own, vertexShader: VERTEX, fragmentShader, toneMapped: false });
    const sea = new THREE.Mesh(top, mat(TOP)); const fall = new THREE.Mesh(sides, mat(SIDE)); fall.material.side = THREE.DoubleSide;
    const shade = new THREE.Mesh(top, new THREE.ShadowMaterial({ opacity: 0.55 })); shade.position.y = 0.05; shade.receiveShadow = true;
    const gate = gates.includes(p.id);
    const city = new THREE.Mesh(gate ? gateGeo : quarters[(p.row * 2 + Math.round(p.x * 2 + 8) * 3) % 7], stone); city.castShadow = true; city.receiveShadow = true; if (gate) city.position.z = -7;
    const beast = gate ? null : createBeast({ up: 1, hull: 2.5, seed: p.id, still }); 
    const lamp = gate ? new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true })) : beast.lamp; const light = lamp.material; if (gate) { lamp.position.set(0, 56, -7); lamp.scale.set(1.6, 2.16, 1.6); }
    group.add(sea, fall, shade, city); if (gate) group.add(lamp);
    if (beast) { lamp.scale.set(1.9, 2.5, 1.9); lamp.position.y += 7; beast.mesh.scale.setScalar(0.5); beast.mesh.position.set(1, 0, -5); group.add(beast.mesh); }
    const machines = HOUSES.map((_, side) => { const g = new THREE.Group(); for (const [c, x, z, turn] of STAND) { const m = new THREE.Mesh(kits[c][side].geo, solid); m.position.set(x, 0.1, z); m.scale.setScalar(0.9); m.rotation.y = side ? turn : turn - Math.PI + 0.6; m.castShadow = true; g.add(m); } group.add(g); return g; });
    return { p, group, own, city, lamp, light, beast, machines, up: 0, side: -1, flip: 1, from: 0, sway: chance(p.id + 3)() * 6.28 };
  });
  const fx = createEffects(scene, { still, seen: () => true });

  let open = []; let chosen = -1; let owners = []; let shots = 0;
  
  function hold(map, show = false) {
    owners = [...map];
    for (const t of tiles) { const side = map[t.p.id]; if (t.side === side) continue; t.from = t.side; t.side = side; t.flip = show && !still && t.from >= 0 ? 0 : 1; if (t.flip === 1) dress(t, side); }
  }
  function dress(t, side) { t.own.uHouse.value.copy(colour[side]); t.own.uFire.value = side; t.light.color.set(HOUSES[side].glow).multiplyScalar(1.45); t.machines.forEach((m, i) => { m.visible = i === side; }); }
  
  function choose(list, id) { open = list; chosen = id; }

  
  const V = new THREE.Vector3(); let laid = ''; let whole = null;
  function lay({ left, top: above, right, bottom }) {
    const size = renderer.getSize(new THREE.Vector2()); const key = [size.x, size.y, left, above, right, bottom].map(Math.round).join();
    if (key === laid) return; laid = key; for (const t of tiles) { t.city.position.y = 0; t.city.visible = t.lamp.visible = true; }
    const [w, h] = [right - left, bottom - above]; const pitch = PITCH[h > w * 0.8 ? 1 : 0];
    const mid = provinces.reduce((s, p) => s + p.y, 0) / provinces.length * STEP;
    camera.aspect = size.x / size.y; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const box = () => {
      let [x0, x1, y0, y1] = [9, -9, 9, -9];
      for (const { p } of tiles) for (let i = 0; i < 6; i += 1) for (const y of gates.includes(p.id) ? [60, -12] : [16, -12]) { const [cx, cz] = corner(i, y > 40 ? 6 : R); V.set(p.x * STEP + cx, y, p.y * STEP + cz).project(camera); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
      return [x0, x1, y0, y1];
    };
    const from = (far) => { camera.position.set(0, Math.sin(pitch) * far, mid + Math.cos(pitch) * far); camera.rotation.set(-pitch, 0, 0); camera.updateMatrixWorld(); };
    let [near, far] = [300, 2200];
    for (let i = 0; i < 18; i += 1) { const d = (near + far) / 2; from(d); const [x0, x1, y0, y1] = box(); if ((x1 - x0) / 2 * size.x > w || (y1 - y0) / 2 * size.y > h) near = d; else far = d; }
    from(far);
    const [x0, x1, y0, y1] = box(); 
    whole = { at: camera.position.clone(), pitch, x: ((x0 + x1) / 2 + 1) / 2 * size.x - (left + right) / 2, y: (1 - (y0 + y1) / 2) / 2 * size.y - (above + bottom) / 2 };
    camera.setViewOffset(size.x, size.y, whole.x, whole.y, size.x, size.y); camera.updateProjectionMatrix();
  }
  
  function near(id, k, { left, top: above, right, bottom }) {
    const size = renderer.getSize(new THREE.Vector2()); const a = Math.min(1, k); const down = Math.max(0, k - 1); const g = tiles[id].group.position;
    const room = Math.min((right - left) / size.x * camera.aspect, (bottom - above) / size.y); 
    const far = (R * 2.1) / (2 * Math.tan((camera.fov * Math.PI) / 360) * room) * (1 - 0.72 * down); const pitch = 0.62 + 0.3 * down;
    const seen = () => { camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); V.set(g.x, 8, g.z).project(camera); return [(V.x + 1) / 2 * size.x, (1 - V.y) / 2 * size.y]; };
    camera.position.copy(whole.at); camera.rotation.set(-whole.pitch, 0, 0); const [x0, y0] = seen(); 
    camera.position.lerpVectors(whole.at, V.set(g.x, 8 + Math.sin(pitch) * far, g.z + Math.cos(pitch) * far), a); camera.rotation.set(-(whole.pitch + (pitch - whole.pitch) * a), 0, 0); const [x1, y1] = seen();
    camera.setViewOffset(size.x, size.y, x1 - ((x0 - whole.x) * (1 - a) + (left + right) / 2 * a), y1 - ((y0 - whole.y) * (1 - a) + (above * 0.35 + bottom * 0.65) * a), size.x, size.y);
    const low = Math.max(0, Math.min(1, a * 2 - 0.6)); 
    if (low) for (const t of tiles) if (t.group.position.z > g.z + 1 && Math.abs(t.group.position.x - g.x) < STEP * 1.6) { t.city.position.y = -62 * low; t.city.visible = low < 1; if (!t.beast) t.lamp.visible = false; }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); if (k > 0) laid = ''; 
  }
  
  function where(id) {
    const size = renderer.getSize(new THREE.Vector2()); const g = tiles[id].group.position; const px = (x, y, z) => { V.set(g.x + x, g.y + y, g.z + z).project(camera); return [(V.x + 1) / 2 * size.x, (1 - V.y) / 2 * size.y]; };
    const [x, y] = px(0, 0, 0); const [r] = px(R * 0.866, 0, 0); const [, n] = px(0, 0, R * 0.62); const [, t] = px(0, 0, -R * 0.8);
    return { x, y, half: r - x, name: n, top: t };
  }

  
  const below = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uTime: clock, uAbyss: abyss }, toneMapped: false, vertexShader: 'varying vec3 vAt; void main() { vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vAt; uniform float uTime; uniform vec3 uAbyss; ${NOISE}
      const mat2 R2 = mat2(0.80, 0.60, -0.60, 0.80);
      float soft(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = R2 * p * 2.03 + 11.7; a *= 0.5; } return s; } // every layer turned, or its squares show
      void main() { vec2 p = vAt.xz - vec2(0.0, 100.0); float near = 1.0 - smoothstep(60.0, 460.0, length(p * vec2(0.8, 1.0))); vec2 q = R2 * vAt.xz * 0.011 + vec2(uTime * 0.012, -uTime * 0.008);
        vec2 w = vec2(soft(q * 1.3 + uTime * 0.01), soft(q * 1.3 + 17.0)); float mist = soft(q * vec2(1.0, 1.7) + w * 2.4); float fire = smoothstep(0.62, 0.80, soft(q * 0.9 + 40.0 + w * 0.8)); vec3 c = mix(uAbyss * 0.40, vec3(0.046, 0.044, 0.039), smoothstep(0.36, 0.76, mist) * (0.25 + near * 0.75)); c += vec3(0.105, 0.028, 0.004) * fire * smoothstep(0.42, 0.7, mist) * near; gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` }));
  below.position.y = -DEEP - 26; scene.add(below);

  let time = 0; let due = 0.6;
  function draw(dt) {
    time += dt; if (!still) clock.value = time;
    for (const t of tiles) {
      const can = open.includes(t.p.id); const lift = t.p.id === chosen ? 9 : can ? 2.5 : 0;
      t.up += (lift - t.up) * (still ? 1 : 1 - Math.exp(-dt * 8));
      let dip = 0;
      if (t.flip < 1) { const was = t.flip; t.flip = Math.min(1, t.flip + dt / 1.3); dip = Math.sin(t.flip * Math.PI) * 30; if (was < 0.5 && t.flip >= 0.5) { dress(t, t.side); } if (was < 0.9 && t.flip >= 0.9) for (let i = 0; i < 5; i += 1) fx.splash(t.group.position.x + (i - 2) * 9, t.group.position.z + 14, 13); }
      t.group.position.y = t.up - dip + (still ? 0 : Math.sin(time * 0.7 + t.sway) * 0.7);
      t.own.uLit.value = t.p.id === chosen ? 1 : can ? (still ? 0.8 : 0.72 + 0.28 * Math.sin(time * 2.4)) : 0;
      t.beast?.pose(dt, time, { want: 1, face: 2.5, far: 0, aim: null, color: colour[t.flip < 0.5 ? t.from : t.side] || colour[0] });
      if (!still) t.lamp.rotation.y = time * 0.6 + t.sway;
    }
    
    if (!still && (due -= dt) < 0) {
      due = 0.35 + Math.random() * 0.8; shots += 1;
      const list = open.filter((id) => tiles[id].flip === 1); const id = list[Math.floor(Math.random() * list.length)]; const foes = id === undefined ? [] : neighbours(id).filter((n) => owners[n] !== owners[id]);
      if (foes.length) {
        const pair = [tiles[id], tiles[foes[Math.floor(Math.random() * foes.length)]]]; if (shots % 2) pair.reverse(); const [a, b] = pair.map((t) => t.group.position);
        const from = { x: a.x + (Math.random() - 0.5) * 20, y: 8, z: a.z + 4 }; const to = { x: b.x + (Math.random() - 0.5) * 24, y: 2, z: b.z + (Math.random() - 0.5) * 14 };
        const gun = (v) => v.set(from.x, from.y, from.z); fx.shot(shots % 4 ? 'cannon' : 'lance', from, to, HOUSES[pair[0].side].glow, gun); if (shots % 3 === 0) fx.blast(to.x, 4, to.z, 8, 0.4);
      }
    }
    fx.draw(dt, camera);
    picture.draw(scene, camera, time, 0);
  }
  return { hold, choose, lay, near, where, draw };
}
