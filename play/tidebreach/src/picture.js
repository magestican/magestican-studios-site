





import * as THREE from 'three';


export function skyFor(renderer, place) {
  const room = new THREE.Scene(); const c = (hex) => ({ value: new THREE.Color(hex) });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uSky: c(place.sky), uTop: c(place.top), uLand: c(place.ground), uSun: c(place.sun) },
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSky, uTop, uLand, uSun;
      void main() { vec3 d = normalize(vD); vec3 c = mix(uSky * 1.25, uTop, smoothstep(0.02, 0.75, d.y)); c = mix(c, uLand * 0.35, smoothstep(0.02, -0.12, d.y));
        float s = max(dot(d, normalize(vec3(-0.86, 0.46, -0.20))), 0.0); c += uSun * (pow(s, 60.0) * 9.0 + pow(s, 7.0) * 1.1); gl_FragColor = vec4(c, 1.0); }`,
  }));
  room.add(dome);
  const maker = new THREE.PMREMGenerator(renderer); const sky = maker.fromScene(room, 0.02); maker.dispose(); dome.geometry.dispose(); dome.material.dispose();
  return sky; 
}



const LIGHT = { type: THREE.HalfFloatType, format: 'RGB', internalFormat: 'R11F_G11F_B10F' };
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = `uniform sampler2D uDepth; uniform mat4 uBack; uniform vec2 uPx;
  vec3 eyeAt(vec2 uv) { vec4 p = uBack * vec4(vec3(uv, texture2D(uDepth, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;

const CORNERS = `varying vec2 vUv; ${DEPTH} uniform float uScale;
  void main() {
    vec3 p = eyeAt(vUv); if (-p.z > 900.0) { gl_FragColor = vec4(1.0); return; }
    vec3 r = eyeAt(vUv + vec2(uPx.x, 0.0)) - p, l = p - eyeAt(vUv - vec2(uPx.x, 0.0)), u = eyeAt(vUv + vec2(0.0, uPx.y)) - p, d = p - eyeAt(vUv - vec2(0.0, uPx.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832; float sum = 0.0;
    for (int i = 0; i < 12; i++) { float t = (float(i) + 0.5) / 12.0; float a = turn + t * 15.0; float reach = 7.0 * t * uScale / -p.z;
      vec3 v = eyeAt(vUv + vec2(cos(a), sin(a) * uPx.y / uPx.x) * reach) - p; float far = dot(v, v); sum += max(dot(v, n) - 0.12, 0.0) / (far + 0.6) * smoothstep(110.0, 20.0, far) * 1.9; }
    gl_FragColor = vec4(pow(clamp(1.0 - sum / 12.0 * 2.6, 0.0, 1.0), 1.25));
  }`;
const DOWN = `varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uPx; uniform float uFirst;
  void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0); c += min(texture2D(uFrom, vUv + o * uPx).rgb, vec3(12.0)); } c *= 0.25;
    if (uFirst > 0.5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(0.95, 1.9, m); } gl_FragColor = vec4(c, 1.0); }`;
const UP = `varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uPx;
  void main() { vec3 c = texture2D(uFrom, vUv).rgb * 4.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { if (x == 0 && y == 0) continue; c += texture2D(uFrom, vUv + vec2(x, y) * uPx).rgb * (x == 0 || y == 0 ? 2.0 : 1.0); } gl_FragColor = vec4(c / 16.0, 1.0); }`;
const DEVELOP = `varying vec2 vUv; ${DEPTH} uniform sampler2D uScene, uGlow, uCorners; uniform float uHas, uTime, uField, uDay; uniform vec2 uCornerPx; uniform mat4 uWorld; uniform vec3 uHaze;
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main() {
    vec3 c = texture2D(uScene, vUv).rgb; vec3 eye = eyeAt(vUv); vec3 at = (uWorld * vec4(eye, 1.0)).xyz; float lum = dot(c, vec3(0.3, 0.59, 0.11));
    if (uHas > 0.5) { float a = 0.0; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) a += texture2D(uCorners, vUv + (vec2(x, y) - 1.5) * uCornerPx).r; a /= 16.0; c *= mix(mix(vec3(0.16, 0.19, 0.25), vec3(1.0), a), vec3(1.0), smoothstep(1.2, 2.5, lum)); }
    float far = -eye.z; float lit = smoothstep(1.2, 2.5, lum);
    vec2 sky = at.xz + vec2(1.87, 0.43) * at.y; float cloud = vn(sky * 0.0075 + vec2(uTime * 0.012, uTime * 0.005)) * 0.68 + vn(sky * 0.021 + vec2(uTime * 0.02, 4.0)) * 0.32;
    c *= mix(vec3(1.0), vec3(0.52, 0.55, 0.56), smoothstep(0.50, 0.70, cloud) * (1.0 - lit) * uField);
    // mist lies in the low places and drifts, thicker the farther away
    float bank = vn(at.xz * 0.016 + vec2(uTime * 0.05, -uTime * 0.02)) * 0.65 + vn(at.xz * 0.045 - uTime * 0.04) * 0.35; float low = smoothstep(26.0, 0.0, at.y);
    c = mix(c, uHaze * 1.25, clamp(smoothstep(90.0, 420.0, far) * low * smoothstep(0.30, 0.75, bank) * 0.62 * uField, 0.0, 0.7) * (1.0 - lit * 0.7));
    c = mix(c * mix(vec3(0.62, 0.86, 1.12), vec3(1.0), uDay) * uDay, c, max(step(1.0, uDay), lit)); // at night everything but the lamps goes down and colder
    c += texture2D(uGlow, vUv).rgb * 0.42;
    c = film(c * 1.12); float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(g), c, 1.04); c += vec3(0.010, 0.006, -0.006) * smoothstep(0.3, 1.0, g);
    vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.95 * uField;
    c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c + (h21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
  }`;

export function createPicture(renderer) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const u = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
  const pass = (fragmentShader, uniforms, more = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: u(uniforms), depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const V2 = () => new THREE.Vector2(); const back = new THREE.Matrix4();
  const corners = pass(CORNERS, { uDepth: null, uBack: back, uPx: V2(), uScale: 1 });
  const down = pass(DOWN, { uFrom: null, uPx: V2(), uFirst: 0 }); const up = pass(UP, { uFrom: null, uPx: V2() }, { blending: THREE.AdditiveBlending, transparent: true });
  const develop = pass(DEVELOP, { uDepth: null, uBack: back, uPx: V2(), uScene: null, uGlow: null, uCorners: null, uHas: 0, uTime: 0, uField: 1, uDay: 1, uCornerPx: V2(), uWorld: new THREE.Matrix4(), uHaze: new THREE.Color() });
  const sheet = new THREE.Mesh(tri, develop); sheet.frustumCulled = false; const stage = new THREE.Scene(); stage.add(sheet); const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const print = (mat, to) => { sheet.material = mat; renderer.setRenderTarget(to); renderer.render(stage, flat); };
  let main = null; let dark = null; let glow = []; let level = 2;
  const drop = () => { for (const t of [main, dark, ...glow]) t?.dispose(); main?.depthTexture?.dispose(); main = null; dark = null; glow = []; };

  
  function size(picture) {
    drop(); level = picture; if (!level) return;
    const { x: w, y: h } = renderer.getDrawingBufferSize(V2()); const soft = { ...LIGHT, depthBuffer: false };
    const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); depthTexture.format = THREE.DepthStencilFormat;
    main = new THREE.WebGLRenderTarget(w, h, { ...LIGHT, samples: 4, stencilBuffer: true, depthTexture });
    const half = (n) => [Math.max(2, Math.round(w / n)), Math.max(2, Math.round(h / n))];
    if (level > 1) dark = new THREE.WebGLRenderTarget(...half(2), { depthBuffer: false });
    glow = [2, 4, 8, 16, 32].map((n) => new THREE.WebGLRenderTarget(...half(n), soft));
  }

  
  function draw(scene, camera, time, field = 1, day = 1) {
    if (!level) { renderer.info.autoReset = true; renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    if (!main) size(level);
    renderer.info.autoReset = false; renderer.info.reset();
    
    
    main.stencilBuffer = true; renderer.setRenderTarget(main); main.stencilBuffer = false; renderer.render(scene, camera);
    back.copy(camera.projectionMatrixInverse); const set = (m, o) => { for (const [k, v] of Object.entries(o)) m.uniforms[k].value = v; };
    if (dark) { set(corners, { uDepth: main.depthTexture, uScale: camera.projectionMatrix.elements[0] * 0.5 }); corners.uniforms.uPx.value.set(1 / main.width, 1 / main.height); print(corners, dark); }
    renderer.autoClear = false;
    glow.forEach((t, i) => { const from = i ? glow[i - 1] : main; set(down, { uFrom: from.texture, uFirst: i ? 0 : 1 }); down.uniforms.uPx.value.set(0.5 / from.width, 0.5 / from.height); print(down, t); });
    for (let i = glow.length - 1; i > 0; i -= 1) { up.uniforms.uFrom.value = glow[i].texture; up.uniforms.uPx.value.set(1 / glow[i].width, 1 / glow[i].height); print(up, glow[i - 1]); }
    set(develop, { uDepth: main.depthTexture, uScene: main.texture, uGlow: glow[0].texture, uCorners: dark?.texture || null, uHas: dark ? 1 : 0, uTime: time, uField: field, uDay: day });
    if (dark) develop.uniforms.uCornerPx.value.set(1 / dark.width, 1 / dark.height); develop.uniforms.uWorld.value.copy(camera.matrixWorld); if (scene.fog) develop.uniforms.uHaze.value.copy(scene.fog.color);
    print(develop, null); renderer.autoClear = true;
  }
  return { size, draw };
}
