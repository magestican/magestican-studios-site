



const PICTURE = `precision highp float; varying vec2 p; uniform vec2 size, cover0, cover1, face; uniform float t, v, m, foot, has0, has1, swirl, r; uniform sampler2D noise, pic0, pic1;
float grain(vec2 q) { vec3 k = fract(floor(q).xyx * .1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); }
vec3 look(sampler2D s, vec2 cover) { vec2 b = vec2(size.x * .5, foot * .4), q = (p - b) / (1. + .011 * (1. - cos(t * .9))) + b; return texture2D(s, vec2((q.x - size.x * .5) / cover.x + .5, q.y / cover.y)).rgb; }
void main() {
  vec2 q = p / 260.; vec4 w = texture2D(noise, q * .42 + t * vec2(.006, -.009)) - .5;
  float a = texture2D(noise, q * .5 + w.xy * .42 + t * vec2(-.011, .007)).b, b = texture2D(noise, q * 1.25 + w.zw * .5 + t * vec2(.016, -.021)).g, g = grain(p * 1.6);
  float smoke = smoothstep(.36, .78, a * .62 + b * .38), side = smoothstep(.26, .52, abs(p.x / size.x - .5)), dip = (p.y - foot + 34.) / 74., low = exp(-dip * dip), top = 1. - smoothstep(0., 90., p.y);
  float away = mix(smoothstep(.85, 1.9, length((p - face) / vec2(r, r * 1.3))), 1., swirl), end = 1. - smoothstep(foot - 16., foot + 34., p.y);
  vec3 col = vec3(0.); float k = 0., rim = 0.;
  if (has0 + has1 > 0.) {
    float e = (foot - 6. - p.y) / 130. + (a - .5) * .5 + (b - .5) * .34 + (g - .5) * .3; k = smoothstep(.0, .5, e); rim = k * (1. - smoothstep(.3, .75, e));
    float d = clamp(length((p - face) / size.xx) * .55 + a * .5 + b * .2 + (g - .5) * .14, 0., 1.2), f = m * 1.55 - .2 - d, n = smoothstep(-.03, .07, f); // the next one comes out from the face
    vec3 was = has0 > .5 ? look(pic0, cover0) : vec3(0.), is = has1 > .5 ? look(pic1, cover1) : vec3(0.); col = mix(was, is, n); k *= mix(has0, has1, n); rim += exp(-f * f / .0056) * (1. - step(1., m)) * k * 1.5;
    col *= .92 + v * .2; col = mix(col, col * vec3(.5, .33, .16) + vec3(.05, .025, .0), clamp(max(side * .75, top * .3) * (.45 + smoke * .55) + low * .3, 0., .85) * away);
  }
  float dust = smoke * (.16 + .84 * clamp(side * .8 + low * .7 + top * .35, 0., 1.)) * away * end * (.86 + v * .3) + swirl * (.55 + smoke * .75) * end; dust = min(dust, .9); // more than this is fire, not sand
  vec3 gold = mix(vec3(.36, .18, .06), vec3(.88, .60, .25), smoothstep(.2, 1., b * .6 + a * .5)); gold = mix(gold, vec3(1., .88, .62), smoothstep(.78, 1., b) * .5); gold *= .84 + g * .32;
  float cut = clamp(dust * mix(.62, .9, swirl), 0., mix(.8, .94, swirl)); // in the middle of a change the gold hides that two people stand there 
  col = col * k * (1. - cut) + gold * (dust * .74 + rim * .3 * end); gl_FragColor = vec4(min(col, 1.), clamp(k + cut * (1. - k), 0., 1.));
}`;
const GRAINS = `precision highp float; attribute vec4 seed; uniform vec2 size, face; uniform float t, v, foot, swirl, r, px, open; varying vec4 c;
vec2 way(float k, float s) {
  if (k < .5) return vec2(.05 + .13 * sin(s * 4.6 + t * .11) - .05 * s, 1.08 - 1.16 * s);
  if (k < 1.5) return vec2(.96 - .12 * sin(s * 4.1 + 1.2 + t * .09) + .05 * s, 1.05 - 1.12 * s);
  return vec2(-.08 + 1.16 * s, .90 + .065 * sin(s * 5.4 + t * .23) - .05 * sin(s * 3.14159)); }
void main() {
  float k = floor(seed.w * 3.4), s = fract(seed.x + t * (.016 + .012 * fract(seed.w * 91.7))), sheet = seed.y * 2. - 1., shine, a; vec2 at, box = vec2(size.x, foot);
  if (k < 2.5) { // three ribbons, each a folded sheet: where it turns to the light the grains lie close and shine
    vec2 o = way(k, s) * box, d = normalize(way(k, s + .01) * box - o); float turn = s * 6.5 + t * .22 + k * 2.1, wide = (30. + 30. * sin(s * 3.14159)) * (1. + .25 * sin(s * 9. - t * .3));
    at = o + vec2(-d.y, d.x) * wide * (sheet * cos(turn) + .42 * sin(sheet * 2.4 + turn * .6)) + d * 10. * sin(sheet * 3. + turn); shine = .22 + .78 * pow(abs(cos(turn * .8 + sheet * 1.3)), 3.);
    float loose = pow(seed.z, 9.) * 46. + 1. + v * 5.; at += vec2(sin(s * 43. + seed.z * 40. + t * .7), cos(s * 37. + seed.z * 71. + t * .6)) * loose * .6; a = smoothstep(0., .12, s) * (1. - smoothstep(.86, 1., s));
  } else { // the sand the picture crumbles into
    at = vec2((seed.y * 1.1 - .05) * size.x + sin(s * 6. + seed.z * 20.) * 16. + s * 34., foot - 62. + 64. * s + 15. * sin(seed.y * 9. + t * .35)); shine = .3 + .7 * pow(seed.z, 3.); a = sin(s * 3.14159) * .9; }
  float ang = seed.x * 19. + t * 1.9 + seed.y * 2., far = (.14 + .62 * seed.y) * size.x * (.75 + .5 * swirl); vec2 round = face + vec2(cos(ang), sin(ang) * 1.12) * far;
  float pull = swirl * step(.3, seed.z) * smoothstep(0., .5, swirl + seed.x * .3); at = mix(at, round, pull);
  float clear = mix(smoothstep(.95, 1.6, length((at - face) / vec2(r, r * 1.3))), .75, swirl); a *= clear * (1. - smoothstep(foot - 4., foot + 30., at.y)) * open;
  float mist = step(fract(seed.z * 31.1), .13) * step(k, 2.5), big = step(.98, fract(seed.z * 57.3)) * (1. - mist), wink = pow(.5 + .5 * sin(t * (1.1 + seed.y * 1.6) + seed.x * 90.), 6.); shine = clamp(shine + v * .25 + big * wink, 0., 1.5);
  c = vec4(mix(mix(vec3(.44, .22, .05), vec3(1., .69, .22), clamp(shine * 1.25, 0., 1.)), vec3(1., .95, .76), clamp(shine * 1.5 - .95, 0., 1.)), a * (.5 + .5 * clamp(shine, 0., 1.)) * mix(1., .25 + .75 * wink, big) * mix(1., .085, mist));
  gl_Position = vec4(at / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); gl_PointSize = px * mix(mix(.95 + seed.z * .8, 5., big), 15., mist); // the mist is what makes silk of the grains
}`;
const GRAIN = `precision mediump float; varying vec4 c; void main() { float d = length(gl_PointCoord - .5) * 2., a = c.a * (1. - smoothstep(.1, 1., d)); gl_FragColor = vec4(c.rgb * a, a * .72); }`;
const PLATE = 'attribute vec2 q; uniform vec2 size; varying vec2 p; void main() { p = vec2(q.x * .5 + .5, .5 - q.y * .5) * size; gl_Position = vec4(q, 0., 1.); }';


export const STEPS = [[2, 15000], [1.5, 10000], [1, 6000], [.7, 3500]];

export function pace(slow = 24, many = 40) {
  let step = 0, n = 0, sum = 0, before = Infinity, settled = false;
  return ms => {
    if (settled || ms > 400) return step; 
    sum += ms; if (++n < many) return step;
    const mean = sum / n; n = sum = 0;
    if (mean <= slow) settled = step > 0;
    else if (mean > before * .9) { step--; settled = true; }
    else if (step === STEPS.length - 1) settled = true;
    else { before = mean; step++; }
    return step;
  };
}

export function clouds(n = 128) {
  const out = new Uint8Array(n * n * 4); let r = 20271; const dice = () => (r = r * 16807 % 2147483647) / 2147483647, soft = x => x * x * (3 - 2 * x);
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(n * n); let amp = .5, lo = 9, hi = -9;
    for (let cells = 4; cells <= 32; cells *= 2, amp *= .5) {
      const grid = Array.from({ length: cells * cells }, dice), at = (x, y) => grid[y % cells * cells + x % cells];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * cells, Y = y / n * cells, i = X | 0, j = Y | 0, f = soft(X - i), g = soft(Y - j); sum[y * n + x] += amp * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g); }
    }
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); } sum.forEach((v, i) => { out[i * 4 + c] = (v - lo) / (hi - lo) * 255; });
  }
  return out;
}

let gl = null, cv = null, plate = null, grains = null, lost = false, running = null;
const smooth = x => { for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); return x; };
function build(vertex, fragment, first) {
  const o = gl.createProgram(), u = {};
  for (const [k, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'the context is gone'); gl.attachShader(o, s); }
  gl.bindAttribLocation(o, 0, first); gl.linkProgram(o); if (!gl.getProgramParameter(o, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(o));
  for (let i = gl.getProgramParameter(o, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(o, i); u[name] = gl.getUniformLocation(o, name); }
  return { o, u };
}
const fill = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
function make() {
  if (cv || lost) return !lost;
  cv = document.createElement('canvas'); cv.className = 'sand'; cv.setAttribute('aria-hidden', 'true');
  gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); if (!gl) { lost = true; return false; }
  try {
    plate = build(PLATE, PICTURE, 'q'); grains = build(GRAINS, GRAIN, 'seed'); plate.b = fill(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    let r = 7; grains.b = fill(new Float32Array(STEPS[0][1] * 4).map(() => (r = r * 16807 % 2147483647) / 2147483647));
    plate.noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, plate.noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, clouds()); smooth();
  } catch (e) { console.warn('no golden sand here:', e.message); lost = true; return false; }
  cv.addEventListener('webglcontextlost', () => { lost = true; running?.(); });
  return true;
}
const TURN = 900, soft = x => x * x * (3 - 2 * x);



export function gold(host, { W = 390, H, foot, still = false, voice = () => 0, over = () => {} }) {
  if (!make()) return null; running?.();
  const size = pace(), texs = new Map(), t0 = performance.now(), place = { face: [W / 2, foot * .42], r: W * .2 };
  let now = null, was = null, turned = 0, v = 0, raf = 0, last = 0, step = 0, gone = false;
  function texture(img) {
    if (!texs.has(img)) {
      const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); smooth();
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); texs.set(img, x);
    }
    return texs.get(img);
  }
  const cover = img => { if (!img) return [1, 1]; const k = Math.max(W / img.naturalWidth, foot / img.naturalHeight); return [img.naturalWidth * k, img.naturalHeight * k]; };
  function draw(at) {
    const m = still ? 1 : Math.max(0, Math.min(1, (at - turned) / TURN)), swirl = m < 1 ? Math.sin(Math.PI * m) : 0, t = still ? 31 : 20 + (at - t0) / 1000; v += ((still ? 0 : voice()) - v) * .22; if (m === 1) was = null;
    const [dots, many] = STEPS[step], k = Math.min(dots, (devicePixelRatio || 1) * host.getBoundingClientRect().width / W || 1), w = Math.round(W * k), h = Math.round(H * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enableVertexAttribArray(0);
    const use = ({ o, u, b }, per) => {
      gl.useProgram(o); gl.uniform2f(u.size, W, H); gl.uniform2fv(u.face, place.face); for (const [n, x] of Object.entries({ t, v, foot, swirl, r: place.r })) gl.uniform1f(u[n], x);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, per, gl.FLOAT, false, 0, 0); return u;
    };
    const pics = [['noise', plate.noise], ['pic0', was ? texture(was) : plate.noise], ['pic1', now ? texture(now) : plate.noise]]; let u = use(plate, 2);
    pics.forEach(([n, x], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], i); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(u.m, soft(m)); gl.uniform2fv(u.cover0, cover(was)); gl.uniform2fv(u.cover1, cover(now)); gl.uniform1f(u.has0, was ? 1 : 0); gl.uniform1f(u.has1, now ? 1 : 0);
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    u = use(grains, 4); gl.uniform1f(u.px, k); gl.uniform1f(u.open, still ? 1 : Math.min(1, (at - t0) / 900));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, many);
  }
  const run = at => { if (gone) return; raf = requestAnimationFrame(run); step = size(last ? at - last : 16); last = at; draw(at); };
  function stop() { if (gone) return; gone = true; running = null; cancelAnimationFrame(raf); for (const x of texs.values()) gl.deleteTexture(x); if (lost) { cv.remove(); over(); } }
  running = stop; host.append(cv); if (still) draw(0); else raf = requestAnimationFrame(run);
  return { stop,
    face(img, [x, y, r] = [.5, .42, .2]) {
      if (gone || img && img === now) return; was = now; now = img; turned = performance.now(); const [w, h] = img ? cover(img) : [W, foot];
      place.face = [W / 2 + (x - .5) * w, y * h]; place.r = r * w; if (still) draw(0);
    } };
}
