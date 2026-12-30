












































import { prelight, flickerSchedule } from '../ps1/prelight.mjs';
import { insideTest, runRect } from './level.js';

export const LIGHT = Object.freeze({
  mount: 0.22,
  
  
  
  
  
  
  
  
  
  radius: 1.5,
  cutoff: 4,
  ambient: 0.08,
  
  
  
  
  bounce: Object.freeze({ x: 0.3, z: 0.2, up: 0.25 }),
  gain: 2,
  
  
  
  
  
  white: Object.freeze({ knee: 1.1, top: 1.5 }),
  intensity: Object.freeze({ sodium: 8.0, fluorescent: 7.0, emergency: 12.0 }),
  room: Object.freeze({ radius: 2.2, intensity: 6.0, mount: 0.25 }),
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  bay: Object.freeze({ radius: 2.6, intensity: 5.0, colour: 0xffe8cf }),
  
  
  
  dimmedAt: 0.85,
  flicker: Object.freeze({ rate: 30, seconds: 30 }),
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  shade: Object.freeze({ inner: 0.2, outer: 0.5, spill: 0.12, lift: 2.0, up: 0.5, skirt: 0.8 }),
});















export function shadeCone(spacing, drop, ax = 1, az = 0) {
  return { tanIn: (LIGHT.shade.inner * spacing) / drop, tanOut: (LIGHT.shade.outer * spacing) / drop, ax, az };
}






export function shadeAt(f, x, y, z) {
  if (!f.shade) return 1;
  const below = f.y - y;
  const S = LIGHT.shade;
  
  
  let e = 1 - below / S.skirt;
  e = e < 0 ? 0 : e > 1 ? 1 : e;
  const spill = S.spill + (S.up - S.spill) * e * e * (3 - 2 * e);
  if (below <= 1e-6) return spill;
  const sh = f.shade;
  const along = Math.abs((x - f.x) * sh.ax + (z - f.z) * sh.az);
  const tan = along / below;
  let t = (sh.tanOut - tan) / (sh.tanOut - sh.tanIn);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const s = t * t * (3 - 2 * t);
  return spill + (1 - spill) * s;
}


export const LIGHT_MODES = Object.freeze({
  normal: Object.freeze({ scale: 1, tint: Object.freeze([1, 1, 1]), ambient: 1 }),
  
  
  
  
  
  
  out: Object.freeze({ scale: 0.12, tint: Object.freeze([0.62, 0.95, 1.3]), ambient: 1, grey: 0.8, cold: Object.freeze([0.014, 0.036, 0.066]) }),
  dim: Object.freeze({ scale: 0.45, tint: Object.freeze([1, 1, 1]), ambient: 0.75 }),   
  emergency: Object.freeze({ scale: 0.55, tint: Object.freeze([1, 0.22, 0.2]), ambient: 0.7 }),
});


const LOW_BATTERY = Object.freeze({ scale: 0.3, tint: Object.freeze([1, 1, 1]), ambient: 1 });

export const modeFor = (f, mode) => {
  if (f.own) return LIGHT_MODES.normal;
  if (f.battery) return mode === LIGHT_MODES.out ? LOW_BATTERY : LIGHT_MODES.normal;
  return mode;
};







export const ARENA_LAMP = Object.freeze({ first: 3, step: 4, boost: 2.5, post: 1.8 });








export function arenaLamps(len, posts = []) {
  const own = [];
  for (const q of posts) for (const s of [-1, 1]) own.push({ u: q.z + s * ARENA_LAMP.post, side: Math.sign(q.x) || 1 });
  const out = [];
  let side = -1; let u = ARENA_LAMP.first - ARENA_LAMP.step;
  const fill = (to) => {
    const n = Math.round((to - u) / ARENA_LAMP.step);
    const from = u;
    for (let k = 1; k < n; k += 1) { side = -side; out.push({ u: from + ((to - from) * k) / n, side }); }
  };
  for (const l of own) { fill(l.u); out.push(l); side = l.side; u = l.u; }
  fill(len + 1);
  return out;
}

export function arenaDressing(deck, arch) {
  const fixtures = [];
  deck.runs.forEach((run, ri) => {
    const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0);
    const dx = (run.x1 - run.x0) / len; const dz = (run.z1 - run.z0) / len;
    
    
    
    
    const side = (run.w || 3.2) / 4;
    arenaLamps(len, deck.posts).forEach((l, k) => {
      const u = l.u; const o = -l.side * side;
      fixtures.push({ x: run.x0 + dx * u - dz * o, z: run.z0 + dz * u + dx * o, run: ri, progress: u, dead: false, flicker: k % 3 === 1, phase: u, boost: ARENA_LAMP.boost });
    });
  });
  return { lights: { kind: arch.lights.kind, colour: arch.lights.colour, fixtures }, rooms: [] };
}

export function hexRgb(h) {
  const n = typeof h === 'number' ? h : parseInt(String(h).replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}







export function fixturesFor(dressing, plan, { height = 2.95, seed = 1 } = {}) {
  const out = [];
  const kind = dressing.lights.kind;
  const colour = hexRgb(dressing.lights.colour);
  const base = LIGHT.intensity[kind] === undefined ? LIGHT.intensity.sodium : LIGHT.intensity[kind];
  
  
  const spacing = dressing.lights.spacing || ARENA_LAMP.step * 2;
  const drop = height - LIGHT.mount;
  const cones = plan.runs.map((r) => {
    const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0) || 1;
    return shadeCone(spacing, drop, (r.x1 - r.x0) / len, (r.z1 - r.z0) / len);
  });
  dressing.lights.fixtures.forEach((f, i) => {
    out.push({
      x: f.x, y: height - LIGHT.mount, z: f.z, colour,
      radius: LIGHT.radius, intensity: f.dead ? 0 : base * LIGHT.shade.lift * (f.boost || 1), cutoff: LIGHT.cutoff,
      shade: cones[f.run] || shadeCone(spacing, drop),
      flicker: !!f.flicker && !f.dead, dead: !!f.dead, kind, run: f.run, progress: f.progress,
      seed: (seed * 7919 + i * 131 + 17) >>> 0, phase: f.phase || 0,
    });
  });
  dressing.rooms.forEach((r, i) => {
    out.push({
      x: r.light.x, y: height - LIGHT.room.mount, z: r.light.z, colour: hexRgb(r.light.colour),
      radius: LIGHT.room.radius, intensity: LIGHT.room.intensity * (r.light.k ?? 1), cutoff: LIGHT.cutoff,
      flicker: false, dead: false, kind: r.room.kind === 'safe' ? 'safe' : 'room', run: -1, progress: -1,
      ...(r.room.kind === 'safe' ? { battery: true } : {}),   
      seed: (seed * 7919 + 5000 + i * 131) >>> 0, phase: 0,
    });
  });
  const bayColour = hexRgb(LIGHT.bay.colour);
  (plan.bays || []).forEach((b, i) => {
    out.push({
      x: b.car.x, y: height - LIGHT.mount, z: b.car.z, colour: bayColour,
      radius: LIGHT.bay.radius, intensity: LIGHT.bay.intensity, cutoff: LIGHT.cutoff,
      flicker: false, dead: false, kind: 'bay', run: -1, progress: -1,
      seed: (seed * 7919 + 9000 + i * 131) >>> 0, phase: 0,
    });
  });
  return out;
}

const inRectPad = (r, x, z, pad) => x >= r.x0 + pad && x <= r.x1 - pad && z >= r.z0 + pad && z <= r.z1 - pad;


















export function visibilityFor(plan, { step = 0.25, pad = 0.2, skirt = 0.45 } = {}) {
  const rects = plan.runs.map(runRect);
  const roomRects = [...plan.rooms, ...(plan.halls || [])].map((m) => ({ x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 }));
  const inside = insideTest(plan, pad);
  const loose = -0.03;
  const sameBox = (ax, az, bx, bz) => {
    for (const r of rects) if (inRectPad(r, ax, az, loose) && inRectPad(r, bx, bz, loose)) return true;
    for (const r of roomRects) if (inRectPad(r, ax, az, loose) && inRectPad(r, bx, bz, loose)) return true;
    return false;
  };
  return (from, to) => {
    const ax = from[0]; const az = from[2]; const bx = to[0]; const bz = to[2];
    if (sameBox(ax, az, bx, bz)) return true;
    const d = Math.hypot(bx - ax, bz - az);
    if (d <= skirt * 2) return true;
    const n = Math.max(1, Math.ceil(d / step));
    for (let i = 1; i < n; i += 1) {
      const t = i / n;
      const along = t * d;
      if (along < skirt || d - along < skirt) continue;
      if (!inside(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
    return true;
  };
}


export function fixturesNear(fixtures, box) {
  const out = [];
  fixtures.forEach((f, i) => {
    if (!(f.intensity > 0)) return;
    const range = f.radius * f.cutoff;
    const dx = Math.max(box.x0 - f.x, 0, f.x - box.x1);
    const dy = Math.max(box.y0 - f.y, 0, f.y - box.y1);
    const dz = Math.max(box.z0 - f.z, 0, f.z - box.z1);
    if (Math.hypot(dx, dy, dz) < range) out.push(i);
  });
  return out;
}

function boundsOf(P) {
  const b = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
  for (let i = 0; i < P.length; i += 3) {
    b.x0 = Math.min(b.x0, P[i]); b.x1 = Math.max(b.x1, P[i]);
    b.y0 = Math.min(b.y0, P[i + 1]); b.y1 = Math.max(b.y1, P[i + 1]);
    b.z0 = Math.min(b.z0, P[i + 2]); b.z1 = Math.max(b.z1, P[i + 2]);
  }
  return b;
}







export function bakeSurface(positions, normals, fixtures, { visible = null, ambient = LIGHT.ambient, gain = LIGHT.gain, bounce = null } = {}) {
  const n = positions.length / 3;
  const parts = [];
  const near = fixturesNear(fixtures, boundsOf(positions));
  for (const fi of near) {
    const f = fixtures[fi];
    
    
    
    
    
    const head = f.shade ? gain * 8 : gain;
    const scaled = [{ x: f.x, y: f.y, z: f.z, colour: f.colour, radius: f.radius, intensity: f.intensity / head, cutoff: f.cutoff }];
    const c = prelight(positions, normals, scaled, { ambient: 0, visible, quantise: false });
    if (bounce && normals) {
      const all = prelight(positions, null, scaled, { ambient: 0, visible, quantise: false });
      for (let v = 0; v < n; v += 1) {
        const nx = normals[v * 3]; const ny = normals[v * 3 + 1]; const nz = normals[v * 3 + 2];
        const share = nx * nx * bounce.x + ny * ny * bounce.up + nz * nz * bounce.z;
        for (let j = v * 3; j < v * 3 + 3; j += 1) c[j] = Math.max(c[j], all[j] * share);
      }
    }
    let any = false;
    for (let v = 0; v < n; v += 1) {
      const k = f.shade ? head * shadeAt(f, positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]) : head;
      for (let j = v * 3; j < v * 3 + 3; j += 1) {
        c[j] = Math.min(gain, c[j] * k);
        if (c[j] > 0.004) any = true;
      }
      const j = v * 3; const w = whiteShare(c[j], c[j + 1], c[j + 2]);
      if (w < 1) { c[j] *= w; c[j + 1] *= w; c[j + 2] *= w; }
    }
    if (any) parts.push({ f: fi, contrib: c, own: !!f.own, battery: !!f.battery });
  }
  return { n, ambient, gain, parts };
}


export function whiteShare(r, g, b) {
  const w = Math.min(r, g, b); const { knee, top } = LIGHT.white;
  return w <= knee ? 1 : (knee + (top - knee) * (1 - Math.exp(-(w - knee) / (top - knee)))) / w;
}


export const lampGrey = (r, g, b) => 0.5 * Math.max(r, g, b) + (r + g + b) / 6;






export function combineLight(bake, levels, out, albedo = null, mode = LIGHT_MODES.normal) {
  const n = bake.n; const g = bake.gain;
  const amb = bake.ambient * mode.ambient;
  for (let i = 0; i < n * 3; i += 1) out[i] = amb + (mode.cold ? mode.cold[i % 3] : 0);
  for (const p of bake.parts) {
    const m = modeFor(p, mode);
    const k = (levels ? levels[p.f] : 1) * m.scale;
    if (k <= 0) continue;
    const c = p.contrib;
    const tr = m.tint[0] * k; const tg = m.tint[1] * k; const tb = m.tint[2] * k;
    const gy = m.grey || 0;
    for (let i = 0; i < n; i += 1) {
      const j = i * 3; const l = gy * lampGrey(c[j], c[j + 1], c[j + 2]); const own = 1 - gy;
      out[j] += (c[j] * own + l) * tr; out[j + 1] += (c[j + 1] * own + l) * tg; out[j + 2] += (c[j + 2] * own + l) * tb;
    }
  }
  for (let i = 0; i < n * 3; i += 1) {
    let v = out[i] > g ? g : out[i];
    if (albedo) v *= albedo[i];
    out[i] = v;
  }
  return out;
}





export function sampleLight(x, y, z, fixtures, levels, { ambient = LIGHT.ambient, gain = LIGHT.gain, visible = null, mode = LIGHT_MODES.normal } = {}) {
  let r = ambient * mode.ambient; let g = r; let b = r;
  if (mode.cold) { r += mode.cold[0]; g += mode.cold[1]; b += mode.cold[2]; }
  const put = (p, q, t, m) => { const l = (m.grey || 0) * lampGrey(p, q, t); const own = 1 - (m.grey || 0); r += (p * own + l) * m.tint[0]; g += (q * own + l) * m.tint[1]; b += (t * own + l) * m.tint[2]; };
  const from = [x, y, z]; const to = [0, 0, 0];
  for (let i = 0; i < fixtures.length; i += 1) {
    const f = fixtures[i];
    const m = modeFor(f, mode);
    const k = (levels ? levels[i] : 1) * m.scale;
    if (!(f.intensity > 0) || k <= 0) continue;
    const dx = f.x - x; const dy = f.y - y; const dz = f.z - z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const range = f.radius * f.cutoff;
    if (d >= range) continue;
    if (visible) { to[0] = f.x; to[1] = f.y; to[2] = f.z; if (!visible(from, to)) continue; }
    const q = d / f.radius;
    const att = 1 / (1 + q * q);
    const w = 1 - (d / range) * (d / range);
    const s = f.intensity * att * w * k * (f.shade ? shadeAt(f, x, y, z) : 1);
    if (gain === Infinity) { put(f.colour[0] * s, f.colour[1] * s, f.colour[2] * s, m); continue; }   
    
    const full = k > 0 ? s / k : 0; const p = Math.min(gain, f.colour[0] * full); const q2 = Math.min(gain, f.colour[1] * full); const t = Math.min(gain, f.colour[2] * full);
    const e = whiteShare(p, q2, t) * k; put(p * e, q2 * e, t * e, m);
  }
  return [Math.min(gain, r), Math.min(gain, g), Math.min(gain, b)];
}




























































































export const MOVER = Object.freeze({ chroma: 0.25, knee: 0.62, ceiling: 0.86, floor: 0.30 });







export const DARK = Object.freeze({ from: 0.45, floor: 0.16, key: 0.36, edge: 0.7 });
export const darkOf = (mode) => Math.max(0, Math.min(1, (DARK.from - mode.scale) / (DARK.from - LIGHT_MODES.out.scale)));
export const floorIn = (dark) => MOVER.floor + (DARK.floor - MOVER.floor) * dark;

export function moverTint(rgb, out = [0, 0, 0], o = {}) {
  const chroma = o.chroma === undefined ? MOVER.chroma : o.chroma;
  const knee = o.knee === undefined ? MOVER.knee : o.knee;
  const ceiling = o.ceiling === undefined ? MOVER.ceiling : o.ceiling;
  const floor = o.floor === undefined ? MOVER.floor : o.floor;
  
  
  const y = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  let r = y + (rgb[0] - y) * chroma;
  let g = y + (rgb[1] - y) * chroma;
  let b = y + (rgb[2] - y) * chroma;
  
  
  if (r < 0) r = 0; if (g < 0) g = 0; if (b < 0) b = 0;
  const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
  if (mx > knee) {
    const span = ceiling - knee > 1e-4 ? ceiling - knee : 1e-4;
    const over = mx - knee;
    
    
    const k = (knee + over / (1 + over / span)) / mx;
    r *= k; g *= k; b *= k;
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  if (floor > 0 && knee > floor) {
    const yOut = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (yOut < knee) {
      const want = floor + (knee - floor) * (yOut / knee);
      if (yOut <= 1e-6) { r = floor; g = floor; b = floor; }
      else { const k = want / yOut; r *= k; g *= k; b *= k; }
    }
  }
  out[0] = r; out[1] = g; out[2] = b;
  return out;
}


export function flickerFor(fixture) {
  if (!fixture.flicker || !(fixture.intensity > 0)) return null;
  return flickerSchedule(fixture.seed, LIGHT.flicker.rate * LIGHT.flicker.seconds, { rate: LIGHT.flicker.rate });
}





export function levelsAt(fixtures, schedules, t, out, overrides = null) {
  for (let i = 0; i < fixtures.length; i += 1) {
    const s = schedules[i];
    let v = s ? s.at(t + fixtures[i].phase) : 1;
    if (overrides && overrides[i] !== undefined && overrides[i] !== null) v *= overrides[i];
    out[i] = v;
  }
  return out;
}


export function transformPoints(positions, m) {
  
  const out = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i]; const y = positions[i + 1]; const z = positions[i + 2];
    out[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  return out;
}
export function transformNormals(normals, m) {
  
  const out = new Float32Array(normals.length);
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i]; const y = normals[i + 1]; const z = normals[i + 2];
    const nx = m[0] * x + m[4] * y + m[8] * z;
    const ny = m[1] * x + m[5] * y + m[9] * z;
    const nz = m[2] * x + m[6] * y + m[10] * z;
    const l = Math.hypot(nx, ny, nz) || 1;
    out[i] = nx / l; out[i + 1] = ny / l; out[i + 2] = nz / l;
  }
  return out;
}
