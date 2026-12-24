








export const CRACKED = Object.freeze({
  w: 1.5, h: 1.9, tile: 2.2,
  hit: Object.freeze({ x: 0.08, y: 0.15 }),   
  arms: 11, steps: 7, wide: 0.034, thin: 0.006, margin: 0.05,
  long: 3, short: 0.45,   
  ring: 0.3,              
  hole: Object.freeze({ w: 1.22, h: 1.72, points: 17, tooth: 0.3 }),
});


const noise = (seed, i) => { const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return v - Math.floor(v); };


export function crackTriangles(seed = 1) {
  const { w, h, hit, arms, steps, wide, thin, margin } = CRACKED; const out = [];
  const inX = w / 2 - margin; const inY = h / 2 - margin;
  const arm = (x0, y0, bearing, reach, from, id) => {
    const dx = Math.cos(bearing); const dy = Math.sin(bearing);
    
    const far = Math.min(reach, dx ? (Math.sign(dx) * inX - x0) / dx : Infinity, dy ? (Math.sign(dy) * inY - y0) / dy : Infinity);
    let px = x0; let py = y0; let pw = from; let nxp = -dy; let nyp = dx;
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps; const kink = s === steps ? 0 : (s % 2 ? 1 : -1) * (0.25 + noise(seed + id, s) * 0.75) * 0.1 * Math.min(far, 0.7);
      const x = Math.max(-inX, Math.min(inX, x0 + dx * far * t - dy * kink)); const y = Math.max(-inY, Math.min(inY, y0 + dy * far * t + dx * kink));
      const l = Math.hypot(x - px, y - py) || 1; const nx = -(y - py) / l; const ny = (x - px) / l;
      const tw = from + (thin - from) * t;
      const a = [px + nxp * pw / 2, py + nyp * pw / 2]; const b = [px - nxp * pw / 2, py - nyp * pw / 2];
      const c = [x + nx * tw / 2, y + ny * tw / 2]; const d = [x - nx * tw / 2, y - ny * tw / 2];
      out.push(...b, ...d, ...a, ...a, ...d, ...c);
      if (from === wide && s === 2 && id % 2 === 0) arm(x, y, bearing + (noise(seed, id + 40) > 0.5 ? 0.7 : -0.7), far * 0.4, wide * 0.5, id + 20);
      px = x; py = y; pw = tw; nxp = nx; nyp = ny;
    }
  };
  const at = (i) => ((i + noise(seed, i % arms) * 0.7) / arms) * Math.PI * 2;
  const length = (i) => (i % CRACKED.long === 0 ? 2 : CRACKED.short * (0.7 + noise(seed, i + 60) * 0.8));
  for (let i = 0; i < arms; i += 1) arm(hit.x, hit.y, at(i), length(i), i % CRACKED.long === 0 ? wide : wide * 0.6, i);
  for (let i = 0; i < arms; i += 1) {
    if (noise(seed, i + 80) < 0.35) continue;   
    const a = at(i); const b = at(i + 1) + (i + 1 === arms ? Math.PI * 2 : 0); const q = CRACKED.ring * (0.7 + noise(seed, i + 90) * 0.6);
    const p = [hit.x + Math.cos(a) * q, hit.y + Math.sin(a) * q]; const e = [hit.x + Math.cos(b) * q * 1.1, hit.y + Math.sin(b) * q * 1.1];
    arm(p[0], p[1], Math.atan2(e[1] - p[1], e[0] - p[0]), Math.hypot(e[0] - p[0], e[1] - p[1]), wide * 0.5, i + 100);
  }
  return out;
}


export function tornHole(seed = 1) {
  const { w, h, points, tooth } = CRACKED.hole; const out = []; let left = -3;
  for (let i = 0; i < points; i += 1) {
    const a = ((i + (noise(seed, i + 200) - 0.5) * 0.7) / points) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
    
    if (left < -2 && i < points - 1 && noise(seed, i + 220) < 0.45) left = 2;
    const box = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), 0.25);
    const r = box * (1 - (left > 0 ? tooth * (0.6 + noise(seed, i) * 0.8) : noise(seed, i) * 0.09)); left -= 1;
    out.push([Math.max(-w / 2, Math.min(w / 2, c * r * w / 2)), Math.max(-h / 2, Math.min(h / 2, s * r * h / 2))]);
  }
  return out;
}







export const THROAT = Object.freeze({
  ribs: Object.freeze([1, 0.87, 0.66, 0.46]), deep: Object.freeze([1, 0.42, 0.2]), low: 1, side: 0.62, high: 0.34, end: 0.05, lift: 0.08,
  stud: 0.045, studs: Object.freeze([-0.2, 0.17]), studShade: 0.5,
});
export function throatTriangles(seed = 1) {
  const T = THROAT; const rim = tornHole(seed); const position = []; const shade = [];
  
  const at = (k, i) => { const [x, y] = rim[i % rim.length]; return [x * k, y * k + (1 - k) * THROAT.lift * CRACKED.hole.h]; };
  const tri = (a, b, c, s) => { for (const p of [a, b, c]) { position.push(p[0], p[1], 0); shade.push(s); } };
  for (let r = 0; r + 1 < T.ribs.length; r += 1) {
    for (let i = 0; i < rim.length; i += 1) {
      const a = at(T.ribs[r], i); const b = at(T.ribs[r], i + 1); const c = at(T.ribs[r + 1], i + 1); const d = at(T.ribs[r + 1], i);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const up = (b[0] - a[0]) / l;   
      const s = T.deep[r] * (up > 0.5 ? T.low : up < -0.5 ? T.high : T.side) * (0.85 + noise(seed + r, i + 240) * 0.3);
      tri(a, b, c, s); tri(a, c, d, s);
    }
  }
  const last = T.ribs[T.ribs.length - 1]; const mid = [0, THROAT.lift * CRACKED.hole.h];
  for (let i = 0; i < rim.length; i += 1) tri(at(last, i), at(last, i + 1), mid, T.end);
  
  const back = T.ribs[1];
  const reach = (x, top) => {
    let y = null;
    for (let i = 0; i < rim.length; i += 1) {
      const a = at(back, i); const b = at(back, i + 1); if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue;
      const v = a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0])); if (y === null || (top ? v > y : v < y)) y = v;
    }
    return y;
  };
  T.studs.forEach((x, k) => {
    const l = x - T.stud / 2; const q = x + T.stud / 2; const cut = k === Math.abs(seed) % 2;
    const y0 = Math.max(reach(l, false), reach(q, false)); const y1 = Math.min(reach(l, true), reach(q, true)); const top = y0 + (y1 - y0) * (cut ? 0.34 : 1);
    tri([l, y0], [q, y0], [q, top], T.studShade); tri([l, y0], [q, top], [l, top + (cut ? 0.06 : 0)], T.studShade * 0.8);
  });
  return { position, shade };
}





export const TONGUE = Object.freeze({ long: Object.freeze([0.14, 0.36]), out: 0.2, skip: 0.2, foot: 0.03 });
export function tongueTriangles(seed = 1, foot = -Infinity) {
  const rim = tornHole(seed); const out = []; const n = rim.length;
  const put = (a, b, c) => { out.push(...a, ...b, ...c, ...a, ...c, ...b); };
  for (let i = 0; i < n;) {
    const span = Math.min(n - i, 1 + Math.floor(noise(seed, i + 260) * 2.4)); const from = i; i += span;
    if (noise(seed, from + 280) < TONGUE.skip) continue;
    const base = []; for (let k = 0; k <= span; k += 1) base.push(rim[(from + k) % n]);
    const a = base[0]; const b = base[span]; const wide = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / wide; const ty = (b[1] - a[1]) / wide; const nx = ty; const ny = -tx;   
    const len = TONGUE.long[0] + (TONGUE.long[1] - TONGUE.long[0]) * noise(seed, from + 300) * Math.min(1, wide / 0.3);
    const lean = (noise(seed, from + 320) - 0.5) * wide * 0.7; const z = TONGUE.out * (0.6 + noise(seed, from + 340) * 0.8);
    const at = (x, y, along, off) => [x + nx * along, Math.max(foot, y + ny * along), off];
    const edge = base.map(([x, y]) => at(x, y, 0, 0));
    const mid = base.map(([x, y], k) => { const s = (0.5 - k / span) * wide * 0.3; return at(x + tx * s, y + ty * s, len * 0.45, z * 0.8); });
    const tip = at((a[0] + b[0]) / 2 + tx * lean, (a[1] + b[1]) / 2 + ty * lean, len, z);
    for (let k = 0; k < span; k += 1) { put(edge[k], mid[k], mid[k + 1]); put(edge[k], mid[k + 1], edge[k + 1]); put(mid[k], tip, mid[k + 1]); }
  }
  return out;
}
