








export const CRACKED = Object.freeze({
  w: 1.5, h: 1.9, tile: 2.2,
  hit: Object.freeze({ x: 0.08, y: 0.15 }),   
  arms: 11, steps: 7, wide: 0.034, thin: 0.006, margin: 0.05,
  long: 3, short: 0.45,   
  ring: 0.3,              
  hole: Object.freeze({ w: 1.1, h: 1.6, points: 22, tooth: 0.16 }),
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
  const { w, h, points, tooth } = CRACKED.hole; const out = [];
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
    
    const box = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), 0.25);
    const r = box * (1 - (i % 2 ? tooth + noise(seed, i) * tooth : noise(seed, i) * 0.05));
    out.push([Math.max(-w / 2, Math.min(w / 2, c * r * w / 2)), Math.max(-h / 2, Math.min(h / 2, s * r * h / 2))]);
  }
  return out;
}
