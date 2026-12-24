














export const MARKS = Object.freeze({
  cell: 128, metres: 2.2,
  wall: Object.freeze(['struck', 'flung', 'slid', 'wiped']),
  floor: Object.freeze(['dragged', 'pool', 'dripped', 'tracks']),
  gap: Object.freeze([4.2, 7.6]),   
  onWall: 0.45,
  clearOfGate: 2,                   
  
  keep: Object.freeze([[255, 255, 255], [186, 132, 120], [128, 58, 50], [84, 26, 23], [52, 13, 13]]),
});

const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };


function painter(rnd) {
  const n = MARKS.cell; const d = new Float32Array(n * n);
  const wet = (x, y, k) => { const px = Math.round(x); const py = Math.round(y); if (px < 1 || py < 1 || px > n - 2 || py > n - 1) return; const i = py * n + px; if (k > d[i]) d[i] = k; };
  
  const drop = (x, y, r, ax = 0, ay = 0, k = 0.8) => {
    const long = Math.hypot(ax, ay); const m = Math.ceil(r + long) + 1;
    for (let j = -m; j <= m; j += 1) for (let i = -m; i <= m; i += 1) {
      const t = long ? Math.max(0, Math.min(1, -(i * ax + j * ay) / (long * long))) : 0;
      const e = Math.hypot(i + ax * t, j + ay * t) / (r * (1 - t * 0.8));
      if (e <= 1) wet(x + i, y + j, k * (1 - 0.35 * e * e));
    }
  };
  
  const pool = (lobes, edge = 1) => {
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
      let f = 0; for (const [cx, cy, r] of lobes) f += (r * r) / ((x - cx) ** 2 + (y - cy) ** 2 + 1);
      if (f > edge) wet(x, y, Math.min(1, 0.52 + (f - edge) * 0.55));
    }
  };
  
  const run = (x, y, len, w = 1) => {
    let at = x;
    for (let i = 0; i < len; i += 1) {
      if (rnd() < 0.07) at += rnd() < 0.5 ? -1 : 1;
      const wide = i < len * 0.35 ? w : 0;
      for (let q = 0; q <= wide; q += 1) wet(at + q, y + i, 0.78 - 0.4 * (i / len));
    }
    drop(at, y + len, 1.4, 0, 0, 0.8);
  };
  
  const pull = (x0, y0, x1, y1, wide, k0, k1, dry = 0.5) => {
    const long = Math.hypot(x1 - x0, y1 - y0); const ux = (x1 - x0) / long; const uy = (y1 - y0) / long;
    for (let s = -wide; s <= wide; s += 1) {
      const lane = rnd(); const stop = long * (1 - dry * rnd()); const bend = rnd() * 6;
      if (lane < 0.16) continue;
      for (let t = 0; t < stop; t += 0.7) {
        const go = t / long; const k = (k0 + (k1 - k0) * go) * (0.55 + 0.45 * lane) * (1 - (Math.abs(s) / (wide + 1)) ** 2 * 0.5);
        if (rnd() < go * 0.35) continue;
        const sway = Math.sin(go * 3 + bend * 0.1) * 2;
        wet(x0 + ux * t - uy * (s + sway), y0 + uy * t + ux * (s + sway), k);
      }
    }
  };
  
  const fan = (x, y, way, spread, reach, count, big = 2.6) => {
    for (let i = 0; i < count; i += 1) {
      const t = rnd() ** 0.7; const a = way + (rnd() + rnd() - 1) * spread; const r = Math.max(0.6, big * (1 - t) * (0.4 + rnd() * 0.8));
      drop(x + Math.cos(a) * reach * t, y + Math.sin(a) * reach * t, r, Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2, 0.55 + 0.35 * rnd());
    }
  };
  return { n, d, wet, drop, pool, run, pull, fan, rnd };
}


const PAINT = {
  struck(p) {
    const lobes = [[46, 52, 6.5], [53, 47, 4.6], [41, 46, 3.6], [50, 58, 3.4]]; p.pool(lobes, 1.1);
    p.fan(48, 50, -0.35, 0.75, 72, 90); p.fan(48, 50, 2.6, 1.2, 26, 24, 1.8);
    for (const [x, len, w] of [[42, 38, 1], [46, 66, 1], [50, 22, 0], [53, 48, 1], [57, 14, 0]]) p.run(x, 55, len, w);
  },
  flung(p) {
    
    for (let i = 0; i < 46; i += 1) {
      const t = i / 45 + (p.rnd() - 0.5) * 0.02; const x = 8 + 112 * t; const y = 92 - 74 * Math.sin(t * 1.75); const ax = 1; const ay = -1.15 * Math.cos(t * 1.75);
      const r = 0.8 + 2.4 * p.rnd() ** 2 * (1 - t * 0.5); p.drop(x, y + (p.rnd() - 0.5) * 7, r, ax * r * 1.6, ay * r * 1.6, 0.6 + 0.3 * p.rnd());
      if (r > 2) p.run(x, y + 1, 8 + p.rnd() * 22, 0);
    }
  },
  slid(p) {
    p.pool([[62, 46, 7.5], [70, 50, 6], [56, 53, 5]], 1.1); p.fan(63, 46, -1.57, 1.5, 34, 34, 2);
    p.pull(63, 50, 57, 127, 13, 0.85, 0.5, 0.35); p.pool([[56, 126, 7], [68, 128, 6], [45, 128, 5]], 1);
  },
  wiped(p) {
    
    [[46, 0], [52, 3], [58, 4], [64, 1]].forEach(([y, back], i) => p.pull(14 - back, y, 88 + i * 9 - back * 3, y + 15 + i * 2, 1.6, 0.9, 0.3, 0.45));
    p.pool([[13, 55, 4.6], [16, 62, 4]], 1); p.run(13, 60, 30, 1); p.run(18, 64, 16, 0);
  },
  dragged(p) {
    p.pool([[60, 20, 8.5], [70, 25, 7], [54, 29, 6]], 1.1);
    p.pull(63, 24, 58, 127, 15, 0.62, 0.34, 0.25); p.pull(54, 26, 48, 127, 3, 0.95, 0.6, 0.12); p.pull(72, 26, 68, 127, 3, 0.95, 0.55, 0.2);
    p.fan(62, 22, -1.57, 1.8, 30, 18, 1.6);
  },
  pool(p) {
    p.pool([[60, 66, 13], [77, 58, 9], [48, 80, 8], [70, 82, 7], [88, 70, 5]], 1.05);
    p.fan(64, 66, 0.4, 3.1, 54, 40, 2);
  },
  dripped(p) {
    let x = 58; for (let y = 6; y < 124; y += 6 + p.rnd() * 9) {
      x += (p.rnd() - 0.5) * 13; const r = 1.2 + p.rnd() * 2.3; p.drop(x, y, r, 0, 0, 0.85);
      for (let i = 0; i < 4; i += 1) { const a = p.rnd() * 6.28; p.drop(x + Math.cos(a) * (r + 2.5), y + Math.sin(a) * (r + 2.5), 0.6, 0, 0, 0.5); }
    }
  },
  tracks(p) {
    
    p.pool([[60, 20, 8], [70, 16, 6], [52, 27, 5]], 1.1); p.fan(61, 20, 0, 3.1, 28, 14, 1.4);
    for (let i = 0; i < 8; i += 1) {
      const x = 62 + (i % 2 ? 7 : -7) + i * 0.8; const y = 34 + i * 12; const k = 0.95 - i * 0.075;
      for (const a of [1.57, 0.85, 2.29, -1.57]) for (let t = 0; t < (a < 0 ? 3 : 7); t += 0.5) { p.wet(x + Math.cos(a) * t, y + Math.sin(a) * t, k); if (t < 5) p.wet(x + Math.cos(a) * t + 1, y + Math.sin(a) * t, k * 0.9); }
    }
  },
};


export function marksPage(seed = 1) {
  const n = MARKS.cell; const width = n * 4; const height = n * 2; const data = new Uint8Array(width * height * 4).fill(255);
  [...MARKS.wall, ...MARKS.floor].forEach((name, c) => {
    const p = painter(rng(seed * 31 + c)); PAINT[name](p);
    const left = (c % 4) * n; const top = Math.floor(c / 4) * n; const steps = MARKS.keep.length - 1;
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
      const k = p.d[y * n + x]; if (!(k > 0)) continue;
      
      const step = Math.min(steps, Math.max(1, Math.floor(k * steps + ((x + y) % 2 ? 0.3 : 0.7)))); const i = ((top + y) * width + left + x) * 4;
      data[i] = MARKS.keep[step][0]; data[i + 1] = MARKS.keep[step][1]; data[i + 2] = MARKS.keep[step][2];
    }
  });
  return { width, height, data };
}





export function placeMarks(level, seed, { taken = () => false, lens = () => false } = {}) {
  const rnd = rng(seed * 97 + 5); const out = []; const half = level.width / 2; const m = MARKS.metres / 2;
  const deal = (names) => { let left = []; let last = null; return () => { if (!left.length) { left = names.map((q) => [rnd(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); if (left[0] === last) left.push(left.shift()); } last = left.shift(); return last; }; };
  const wall = deal(MARKS.wall); const floor = deal(MARKS.floor);
  level.runs.forEach((r, i) => {
    const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0); if (!(len > 1)) return;
    const dx = (r.x1 - r.x0) / len; const dz = (r.z1 - r.z0) / len;
    for (let t = half + m + rnd() * 3; t < len - half - m; t += MARKS.gap[0] + rnd() * (MARKS.gap[1] - MARKS.gap[0])) {
      const x = r.x0 + dx * t; const z = r.z0 + dz * t; const side = rnd() < 0.5 ? 1 : -1; let on = rnd() < MARKS.onWall ? 'wall' : 'floor';
      const wx = x - dz * half * side; const wz = z + dx * half * side; const ends = [-m, 0, m].map((q) => [wx + dx * q, wz + dz * q]);
      if (on === 'wall' && (ends.some(([a, b]) => taken(a, b)) || lens(i, t, len, -dz * side, dx * side))) on = 'floor';
      if (on === 'wall') out.push({ name: wall(), on, x: wx, z: wz, nx: dz * side, nz: -dx * side });
      else { const way = rnd() < 0.5 ? 1 : -1; out.push({ name: floor(), on, x: x - dz * (rnd() - 0.5) * 0.8, z: z + dx * (rnd() - 0.5) * 0.8, dx: dx * way, dz: dz * way }); }
    }
  });
  for (const q of level.rooms || []) {
    if (q.kind === 'safe') continue;
    const w = q.x1 - q.x0; const h = q.z1 - q.z0; const want = Math.min(5, Math.floor((w * h) / 16));
    for (let k = 0; k < want; k += 1) {
      const a = rnd() * Math.PI * 2; const pad = m * 1.42;   
      if (w <= pad * 2 || h <= pad * 2) break;
      const at = { x: q.x0 + pad + rnd() * (w - pad * 2), z: q.z0 + pad + rnd() * (h - pad * 2) };
      if (out.some((o) => o.on === 'floor' && Math.hypot(o.x - at.x, o.z - at.z) < MARKS.metres)) continue;
      out.push({ name: floor(), on: 'floor', ...at, dx: Math.cos(a), dz: Math.sin(a) });
    }
  }
  return out;
}


export function markTriangles(marks, off = 0.012) {
  const position = []; const uv = []; const m = MARKS.metres / 2; const names = [...MARKS.wall, ...MARKS.floor];
  for (const q of marks) {
    const c = names.indexOf(q.name); const u0 = (c % 4) / 4; const v1 = 1 - Math.floor(c / 4) / 2;
    
    const [rx, rz, cx, cz, at] = q.on === 'wall'
      ? [q.nz, -q.nx, q.x + q.nx * off, q.z + q.nz * off, (down) => [0, MARKS.metres * (1 - down), 0]]
      : [q.dz, -q.dx, q.x, q.z, (down) => [q.dx * m * (down * 2 - 1), off, q.dz * m * (down * 2 - 1)]];
    const corner = (a, down) => { const [ox, oy, oz] = at(down); position.push(cx + rx * m * a + ox, oy, cz + rz * m * a + oz); uv.push(u0 + (a + 1) / 8, v1 - down / 2); };
    for (const [a, d] of [[-1, 1], [1, 1], [1, 0], [-1, 1], [1, 0], [-1, 0]]) corner(a, d);
  }
  return { position, uv };
}
