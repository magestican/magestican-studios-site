


import { LIFE, MAX_PIECES } from './lifeRooms.js';
import { softDot } from './lights.js';

export const MASK_W = 250;
export const MASK_H = 140;
const STAGE_W = 1000;
const STAGE_H = 562;


export function depth(shape, x, y, soft = 0.6) {
  if (typeof shape[0] === 'number') {
    const [cx, cy, rx, ry] = shape;
    const d = 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
    return smooth(d / soft);
  }
  let inside = false;
  let near = Infinity;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [xi, yi] = shape[i];
    const [xj, yj] = shape[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    const dx = xi - xj;
    const dy = yi - yj;
    const t = Math.max(0, Math.min(1, ((x - xj) * dx + (y - yj) * dy) / (dx * dx + dy * dy || 1)));
    near = Math.min(near, Math.hypot(x - xj - t * dx, y - yj - t * dy));
  }
  return inside ? smooth(near / 16) : 0;
}
const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };


export function box(shape) {
  if (typeof shape[0] === 'number') return [shape[0] - shape[2], shape[1] - shape[3], shape[0] + shape[2], shape[1] + shape[3]];
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}



const CH = { sway: [0, 0], water: [0, 1], flame: [0, 2], fog: [0, 3], light: [1, 0], hang: [1, 2], rock: [1, 2], beam: [1, 3] };
export const KINDS = Object.freeze(Object.keys(CH));
const SOFT = new Set(['fog', 'light', 'beam']); 
const FULL = 1.4; 

export function masks(fields) {
  const out = [new Uint8Array(MASK_W * MASK_H * 4), new Uint8Array(MASK_W * MASK_H * 4)];
  for (const f of fields) {
    const [m, c] = CH[f.kind];
    const [x0, y0, x1, y1] = box(f.shape);
    const top = y0;
    const px = (v, n, size) => Math.max(0, Math.min(n - 1, Math.floor((v / size) * n)));
    for (let j = px(y0, MASK_H, STAGE_H); j <= px(y1, MASK_H, STAGE_H); j++) {
      const y = ((j + 0.5) / MASK_H) * STAGE_H;
      for (let i = px(x0, MASK_W, STAGE_W); i <= px(x1, MASK_W, STAGE_W); i++) {
        let d = depth(f.shape, ((i + 0.5) / MASK_W) * STAGE_W, y, SOFT.has(f.kind) ? 1 : 0.6) * (f.k / FULL);
        if (f.kind === 'hang') d *= Math.max(0, Math.min(1, (y - top) / (y1 - top || 1))); 
        if (f.kind === 'rock') d *= Math.max(0, Math.min(1, (y1 - y) / (y1 - y0))); 
        const o = (j * MASK_W + i) * 4;
        const v = Math.min(255, Math.round(d * 255));
        if (v <= out[m][o + c]) continue;
        out[m][o + c] = v;
        if (f.kind === 'light') out[1][o + 1] = Math.round(((f.n % 8) / 8) * 255);
      }
    }
  }
  return out;
}






export const FLAME_HOT = Object.freeze([0.72, 0.88]);
export const FLICKER = Object.freeze({ a: 1.3, b: 3.7, c: 8.2, wa: 0.14, wb: 0.08, wc: 0.06 }); 
export function flicker(n, t) {
  const p = n * 43;
  const F = FLICKER;
  return 1 + F.wa * Math.sin(F.a * t + p) + F.wb * Math.sin(F.b * t + p * 1.7) + F.wc * Math.sin(F.c * t + p * 2.3);
}


export const calm = (hush) => Math.max(0.15, 1 - hush);



export function piecesAt(emitters, t, wind = 1) {
  const out = [];
  emitters.forEach((e, ei) => {
    if (e.off) return;
    const last = Math.floor(t / e.every);
    for (let k = last; k * e.every > t - e.life; k--) out.push(pieceAt(e, hash(ei * 977 + k), t - k * e.every, wind));
  });
  return out.slice(0, MAX_PIECES);
}


export const awake = (emitters, flags) => emitters.map((e) => ((e.if && !flags.includes(e.if)) || (e.unless && flags.includes(e.unless)) ? { ...e, off: true } : e));


export const MAX_UNLIT = 4;
export const unlit = (room, flags) => (flags ? (LIFE[room]?.unlit ?? []).filter((u) => !flags.includes(u.until)).flatMap((u) => u.at) : []);

export function hash(n) {
  const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return s - Math.floor(s);
}

export function pieceAt(e, r, age, wind = 1) {
  const u = age / e.life;
  const r2 = hash(r * 913);
  const r3 = hash(r2 * 577);
  const rock = e.rock ? Math.sin(age * 1.9 + r3 * 6.3) * e.rock : 0;
  const wander = e.wander ?? 0;
  let x = e.box[0] + r2 * e.box[2] + e.vx * wind * age * (0.7 + 0.6 * r3) + rock + Math.sin(age * 0.7 + r * 6.3) * wander;
  let y = e.box[1] + r3 * e.box[3] + e.vy * age * (0.8 + 0.4 * r2) + Math.cos(age * 0.53 + r2 * 6.3) * wander * 0.6;
  let turn = e.rock ? Math.sin(age * 1.9 + r3 * 6.3) * 0.9 + r * 6.3 : (r - 0.5) * 0.7 + age * (r2 - 0.5) * 0.12;
  if (e.piece === 'mist') turn = 0;
  if (e.floor && y > e.floor) y = e.floor;
  const size = e.size[0] + (e.size[1] - e.size[0]) * Math.sqrt(u);
  const fade = Math.min(1, u / (e.piece === 'smoke' ? 0.05 : 0.18)) * Math.min(1, (1 - u) / 0.45);
  const blink = e.blink ? 0.55 + 0.45 * Math.sin(age * 1.6 + r * 6.3) : 1;
  return { piece: e.piece, x, y, size, turn, alpha: Math.max(0, e.alpha * fade * blink) };
}


export const PIECES = Object.freeze({ smoke: 'cut', mist: 'cut', glow: 'cut', sparks: 'cut', leaf: 'cut', fleck: 'dot', rust: 'dot' });

export function inShape(shape, x, y) {
  if (!Array.isArray(shape[0])) return ((x - shape[0]) / shape[2]) ** 2 + ((y - shape[1]) / shape[3]) ** 2 <= 1;
  let inside = false;
  shape.forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + shape.length - 1) % shape.length];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
}


export function answerOf(room, x, y, kinds) {
  const L = LIFE[room];
  for (const [kind, sound] of kinds) {
    const there = kind === 'smoke'
      ? L.pieces.some((e) => e.piece === 'smoke' && x >= e.box[0] - 24 && x <= e.box[0] + e.box[2] + 24 && Math.abs(y - e.box[1]) <= 34)
      : L.fields.some((f) => f.kind === kind && inShape(f.shape, x, y));
    if (there) return sound;
  }
  return null;
}


const DOTS = Object.freeze({ glow: ['255,214,110', 0.4], fleck: ['92,96,102', 0.8], rust: ['150,84,40', 0.85] });

export const pieceUrl = (p) => `./assets/life/${p}/${p}.webp`;


const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
const g = (n) => n.toFixed(4);
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D img, ma, mb;
uniform float t, live, wind;
uniform vec2 drift;
uniform vec4 dark[4]; // ellipses of lights not lit yet (stage, 0..1), rx 0 = none
uniform float cold;   // 1 dark, 0 burning
uniform vec3 tap[3]; // x, y (stage, 0..1), age in seconds
vec3 at(vec2 q) { return texture2D(img, clip2(q)).rgb; }
void main() {
  vec4 a = texture2D(ma, v) * ${g(FULL)};
  vec4 b = texture2D(mb, v) * ${g(FULL)};
  float n = texture2D(mb, v).g;
  vec2 asp = vec2(1., .5625);
  // What a touch does here: a soft push that dies away, and a ring on water.
  float touch = 0.; float ring = 0.;
  for (int i = 0; i < 3; i++) {
    float d = length((v - tap[i].xy) * asp);
    float age = tap[i].z;
    touch += exp(-d * d * 180.) * exp(-age * 1.6);
    ring += sin((d - age * .07) * 260.) * exp(-pow((d - age * .07) * 55., 2.)) * exp(-age * .9);
  }
  float push = live * (1. + touch * 2.6);
  // One wind for the whole room: a slow gust that crosses it, and a quicker tremble inside the gust.
  float gust = .55 + .45 * sin(t * .43 - v.x * 5.) ;
  float w = wind * (sin(t * 1.15 - v.x * 14. + v.y * 6.) * gust + .35 * sin(t * 2.9 - v.x * 47. + v.y * 31.));
  vec2 q = v;
  q.x += w * a.r * .0062 * push;
  q.y += w * a.r * .0024 * push;
  q.x += wind * (sin(t * .8 - v.x * 9.) * gust + .3 * sin(t * 1.9 - v.x * 33.)) * b.b * .0140 * push;
  // Water: bands that run across and break up whatever it mirrors.
  float band = sin(v.y * 210. - t * 1.5 + 2. * sin(v.x * 17. + t * .5));
  q.x += a.g * live * (.0030 * band + .0024 * sin(v.y * 88. + t * 1.1));
  q.y += a.g * (live * .0022 * sin(v.x * 60. - t * .9) + ring * .006);
  // A flame leans and licks: the higher in the flame, the later.
  // Only the fire's own bright paint licks. The flame ellipse also covers the lit stone round it, and bending every
  // pixel in it made the hearth's stone face swim like a heat haze.
  vec3 c0 = at(v);
  float hot = smoothstep(${g(FLAME_HOT[0])}, ${g(FLAME_HOT[1])}, dot(c0, vec3(.3, .59, .11))) * smoothstep(.1, .3, c0.r - c0.b);
  float lick = sin(v.y * 160. + t * 6.1 + n * 20.) + .6 * sin(v.y * 90. + t * 3.7);
  q += a.b * hot * push * vec2(.0026 * lick, .0052 * sin(t * 4.3 + v.x * 220.));
  vec3 c = at(q);
  // Fog: the painting slides along the drift in two turns that cross-fade, so it flows and never jumps back.
  float f = min(1., a.a);
  if (f > .003) {
    vec2 go = drift * vec2(.016, .016) + vec2(.006 * sin(v.y * 19. + t * .21), .004 * sin(v.x * 13. - t * .17));
    float u0 = fract(t * .07); float u1 = fract(t * .07 + .5);
    vec3 fog = mix(at(q - go * (u0 - .5) * 2.4), at(q - go * (u1 - .5) * 2.4), abs(u0 * 2. - 1.));
    float veil = sin(v.x * 11. - t * .23 * sign(drift.x + .01) + 2. * sin(v.y * 9. + t * .13));
    c = mix(c, fog * (1. + .17 * veil * live), f * live);
  }
  // Lamps: their own warm paint brightens and dims, with a little of it on what stands near.
  float p = n * 43.;
  float fl = ${g(FLICKER.wa)} * sin(${g(FLICKER.a)} * t + p) + ${g(FLICKER.wb)} * sin(${g(FLICKER.b)} * t + p * 1.7) + ${g(FLICKER.wc)} * sin(${g(FLICKER.c)} * t + p * 2.3);
  float warm = clamp((c.r - c.b) * 2.2, 0., 1.);
  c *= 1. + min(1.4, b.r) * (fl * live + touch * .35) * (.45 + .95 * warm);
  c *= 1. + a.g * live * (.13 * band * (.4 + .6 * sin(v.x * 23. - t * .7)) ) + a.g * ring * .5;
  // Daylight thins as clouds go over.
  c *= 1. + b.a * live * (.15 * sin(t * .31 + v.x * 3. + n * 9.) + .06 * sin(t * .83 - v.x * 8.));
  // A light nobody has lit: its paint and its glow lose their warmth and most of their brightness.
  float sh = 0.;
  for (int i = 0; i < 4; i++) {
    if (dark[i].z <= 0.) continue;
    sh = max(sh, smoothstep(0., .8, 1. - length((v - dark[i].xy) / dark[i].zw)));
  }
  if (sh > 0.) {
    float L = dot(c, vec3(.3, .59, .11));
    vec3 tone = mix(c / max(L, .02), vec3(.96, 1.01, .98), .7);
    c = mix(c, tone * (L * 1.1 / (1. + 4. * L)), sh * cold);
  }
  gl_FragColor = vec4(c, 1.);
}`.replace('clip2(q)', 'clamp(q, .001, .999)');

export const CATCH_S = 1.6;

export function caught(s) {
  if (s >= CATCH_S) return 0;
  const u = Math.max(0, s / CATCH_S);
  return Math.min(1, Math.max(0, 1 - u - 0.35 * Math.sin(u * Math.PI * 3) * (1 - u)));
}



export const LIFE_FPS = 30;


export const LIFE_DPR = 1.5;


export function shadeBox(view, w, h) {
  if (!view || (view[0] <= 0 && view[1] >= 1)) return null;
  const pad = 0.08 * (view[1] - view[0]);
  const x0 = Math.max(0, Math.floor((view[0] - pad) * w));
  const x1 = Math.min(w, Math.ceil((view[1] + pad) * w));
  return [x0, 0, x1 - x0, h];
}

export class RoomLife {
  
  constructor(canvas) {
    this.canvas = canvas;
    this.taps = [];
    this.room = null;
    this.ready = false;
    canvas.hidden = true;
    
    const gl = canvas.getContext?.('webgl', { alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
    if (!gl) return;
    this.gl = gl;
    canvas.addEventListener?.('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; canvas.hidden = true; });
    const part = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('mossbeard life', gl.getProgramInfoLog(prog));
      this.gl = null;
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['img', 'ma', 'mb', 't', 'live', 'wind', 'drift', 'tap', 'dark', 'cold'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    this.tex = [0, 1, 2].map((i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      const tx = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tx);
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      return tx;
    });
    gl.uniform1i(this.u.img, 0);
    gl.uniform1i(this.u.ma, 1);
    gl.uniform1i(this.u.mb, 2);
  }

  
  enter(room, img) {
    this.room = room;
    this.ready = false;
    this.taps = [];
    this.canvas.hidden = true;
    this.cold = null;
    if (!this.gl || !LIFE[room]?.fields.length) return;
    const take = () => { if (this.room === room && this.gl) this.load(room, img); };
    if (img.complete && img.naturalWidth) take();
    else img.addEventListener('load', take, { once: true });
  }

  load(room, img) {
    const { gl } = this;
    const put = (i, ...rest) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...rest); };
    try { put(0, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch { return; }
    const m = masks(LIFE[room].fields);
    for (const i of [0, 1]) put(i + 1, MASK_W, MASK_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, m[i]);
    this.ready = true;
    this.whole = true; 
  }

  
  
  tapsAt(now) { return this.taps.map((q) => ({ x: q.x * STAGE_W, y: q.y * STAGE_H, age: (now - q.at) / 1000 })); }

  touch(x, y, now) { this.taps = [{ x: x / STAGE_W, y: y / STAGE_H, at: now }, ...this.taps].slice(0, 3); }

  
  draw(now, { hush = 0, still = false, flags = null }, view = null) {
    const { gl, canvas } = this;
    const out = unlit(this.room, flags);
    this.catching(out, now, still);
    if (!gl || !this.ready || (still && !out.length)) { if (!canvas.hidden) { canvas.hidden = true; this.whole = true; } return; }
    if (canvas.hidden) { canvas.hidden = false; this.whole = true; }
    const scale = Math.min(globalThis.devicePixelRatio || 1, LIFE_DPR) * (this.half ? 0.6 : 1);
    const w = Math.max(2, Math.min(1920, Math.round(canvas.clientWidth * scale)));
    const h = Math.max(2, Math.min(1080, Math.round(canvas.clientHeight * scale)));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; this.whole = true; }
    this.pace(now);
    
    if (!this.whole && this.painted !== undefined && now - this.painted < 1000 / LIFE_FPS - 2) return;
    this.painted = now;
    const L = LIFE[this.room];
    gl.viewport(0, 0, w, h);
    const cut = this.whole ? null : shadeBox(view, w, h);
    if (cut) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...cut); } else gl.disable(gl.SCISSOR_TEST);
    this.whole = false;
    gl.uniform1f(this.u.t, still ? 0 : (now / 1000) % 3600);
    gl.uniform1f(this.u.live, still ? 0 : calm(hush));
    gl.uniform1f(this.u.wind, L.wind);
    gl.uniform2f(this.u.drift, L.drift[0], L.drift[1]);
    const taps = [0, 1, 2].flatMap((i) => { const q = still ? null : this.taps[i]; return q ? [q.x, q.y, (now - q.at) / 1000] : [-9, -9, 99]; });
    gl.uniform3fv(this.u.tap, taps);
    const d = Array.from({ length: MAX_UNLIT }, (_, i) => { const e = this.dark?.[i]; return e ? [e[0] / STAGE_W, e[1] / STAGE_H, e[2] / STAGE_W, e[3] / STAGE_H] : [0, 0, 0, 0]; }).flat();
    gl.uniform4fv(this.u.dark, d);
    gl.uniform1f(this.u.cold, this.cold);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  
  catching(out, now, still) {
    if (out.length) { this.dark = out; this.cold = 1; this.lit = null; return; }
    if (!this.cold) { this.cold = 0; return; }
    this.lit ??= now;
    const s = (now - this.lit) / 1000;
    this.cold = still ? 0 : caught(s);
    if (!still && s < CATCH_S) this.cold = Math.max(this.cold, 0.001); 
  }

  

  pace(now) {
    if (this.half) return;
    if (!this.since || now - this.since > 5000) { this.since = now; this.frames = 0; }
    this.frames += 1;
    if (now - this.since < 2000) return;
    this.slow = (this.frames * 1000) / (now - this.since) < 40 ? (this.slow ?? 0) + 1 : 0;
    if (this.slow >= 3) this.half = true;
    this.since = now;
    this.frames = 0;
  }
}





export const SPELL_PIECES = Object.freeze({ sprout: 'leaf' });
export function swapRedGreen(px) {
  for (let i = 0; i < px.length; i += 4) { 
    const r = px[i];
    const g = px[i + 1];
    px[i] = 0.35 * r + 0.3 * g;
    px[i + 1] = 0.8 * r + 0.1 * g;
    px[i + 2] = px[i + 2] * 1.1;
  }
  return px;
}
function greened(doc, im) {
  const c = doc?.createElement?.('canvas');
  const x = c?.getContext?.('2d');
  if (!x) return im;
  c.width = im.width;
  c.height = im.height;
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  swapRedGreen(d.data);
  x.putImageData(d, 0, 0);
  return c;
}

export class Pieces {
  constructor(canvas, newImage, doc) {
    this.canvas = canvas;
    this.ctx = canvas.getContext?.('2d') ?? null;
    this.art = {};
    this.puffs = [];
    if (!this.ctx) return;
    for (const [p, a] of Object.entries(DOTS)) this.art[p] = softDot(doc, ...a);
    for (const p of Object.keys(PIECES)) {
      if (PIECES[p] === 'dot') continue;
      const im = newImage();
      im.onload = () => {
        this.art[p] = im;
        for (const [d, base] of Object.entries(SPELL_PIECES)) if (base === p) this.art[d] = greened(doc, im);
      };
      im.src = pieceUrl(p);
    }
  }

  
  touch(room, x, y, now) {
    for (const e of LIFE[room]?.pieces ?? []) {
      const [bx, by, bw, bh] = e.box;
      const dx = Math.max(bx - x, 0, x - bx - bw);
      const dy = Math.max(by - y, 0, y - by - bh);
      if (Math.hypot(dx, dy) > 40) continue;
      const many = e.piece === 'leaf' || e.piece === 'glow' || e.piece === 'sparks' ? 3 : 1;
      for (let i = 0; i < many; i++) this.puffs.push({ e: { ...e, alpha: Math.min(1, e.alpha * 1.4), box: e.piece === 'leaf' ? [x - 20, y - 10, 40, 20] : e.box }, r: hash(now + i), at: now });
    }
    this.puffs = this.puffs.slice(-8);
  }

  
  paintSpell(f) {
    const { ctx, canvas } = this;
    if (!ctx) return;
    const scale = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const w = Math.max(2, Math.round(canvas.clientWidth * scale));
    const h = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    this.drawSpell(ctx, w / STAGE_W, f);
  }

  
  drawSpell(ctx, k, f) {
    if (!ctx || !f) return;
    if (f.flare && f.flare.alpha > 0) {
      this.flares ??= {};
      const dot = (this.flares[f.flare.rgb] ??= softDot(this.canvas.ownerDocument ?? document, f.flare.rgb, 0.45));
      if (dot) {
        const r = f.flare.r * k;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = f.flare.alpha * 0.85;
        ctx.drawImage(dot, f.flare.x * k - r, f.flare.y * k - r, r * 2, r * 2);
        ctx.globalAlpha = f.flare.alpha * 0.7; 
        ctx.drawImage(dot, f.flare.x * k - r * 0.4, f.flare.y * k - r * 0.4, r * 0.8, r * 0.8);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    for (const p of f.pieces) {
      const im = this.art[p.piece];
      if (!im) continue;
      const pw = p.size * k;
      const ph = (pw * im.height) / im.width;
      ctx.setTransform(Math.cos(p.turn), Math.sin(p.turn), -Math.sin(p.turn), Math.cos(p.turn), p.x * k, p.y * k);
      ctx.globalAlpha = p.alpha;
      ctx.drawImage(im, -pw / 2, -ph / 2, pw, ph);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }

  
  draw(room, now, { hush = 0, still = false, flags = [] }, over = null) {
    const { ctx, canvas } = this;
    if (!ctx) return;
    const L = LIFE[room];
    const scale = Math.min(globalThis.devicePixelRatio || 1, 1.5);
    const w = Math.max(2, Math.round(canvas.clientWidth * scale));
    const h = Math.max(2, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (still) { over?.(ctx, w / STAGE_W); return; } 
    const k = w / STAGE_W;
    over?.(ctx, k);
    if (!L) return;
    this.puffs = this.puffs.filter((q) => (now - q.at) / 1000 < q.e.life);
    const here = [...piecesAt(awake(L.pieces, flags), now / 1000 + 600, L.wind), ...this.puffs.map((q) => pieceAt(q.e, q.r, (now - q.at) / 1000, L.wind))];
    for (const p of here.slice(0, MAX_PIECES)) {
      const im = this.art[p.piece];
      if (!im) continue;
      const pw = p.size * k;
      const ph = (pw * im.height) / im.width;
      ctx.setTransform(Math.cos(p.turn), Math.sin(p.turn), -Math.sin(p.turn), Math.cos(p.turn), p.x * k, p.y * k);
      ctx.globalAlpha = p.alpha * calm(hush);
      ctx.drawImage(im, -pw / 2, -ph / 2, pw, ph);
    }
    ctx.globalAlpha = 1;
  }
}
