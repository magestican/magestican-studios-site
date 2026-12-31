

export const THICK = 13; 
const CELL = 2;
const PAD = 24;
export const LEG = 13;
const FACE_MIN = 15;
const FACE_MAX = 24;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const len = (s) => s.slice(1).reduce((n, p, i) => n + dist(p, s[i]), 0);


export function even(stroke, step = 2) {
  const out = [stroke[0]];
  let left = step;
  for (let i = 1; i < stroke.length; i += 1) {
    let a = stroke[i - 1];
    const b = stroke[i];
    let d = dist(a, b);
    while (d >= left) {
      const k = left / d;
      a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      out.push(a);
      d -= left;
      left = step;
    }
    left -= d;
  }
  if (dist(out.at(-1), stroke.at(-1)) > 0.5) out.push(stroke.at(-1));
  return out;
}

export function extent(strokes) {
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of strokes) for (const [x, y] of s) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return { l, t, r, b, w: r - l, h: b - t };
}


export function lay(strokes, least = 0) {
  const kept = strokes.filter((s) => s.length > 1 && len(s) > 0);
  if (!kept.length) return null;
  const e = extent(kept);
  const size = Math.max(e.h, e.w * 0.85);
  if (size <= least) return null;
  const k = 100 / size;
  return { k, x: e.l, y: e.t, strokes: kept.map((s) => even(s.map(([x, y]) => [(x - e.l) * k, (y - e.t) * k]))) };
}

const nearest = (from, pts) => {
  let best = [Infinity, null, null];
  for (const a of from) for (const b of pts) { const d = dist(a, b); if (d < best[0]) best = [d, a, b]; }
  return best;
};


export function seams(strokes) {
  const out = [];
  strokes.forEach((s, i) => {
    for (const [end, own] of [[s[0], s.slice(18)], [s.at(-1), s.slice(0, -18)]]) {
      const [d, , b] = nearest([end], [...strokes.filter((_, k) => k !== i).flat(), ...own]);
      if (d > THICK * 0.6 && d < 26) out.push([end, b]);
    }
  });
  let parts = strokes.map((s) => s);
  const all = [...strokes, ...out];
  parts = all.reduce((groups, s) => {
    const near = groups.filter((g) => nearest(s, g)[0] < THICK * 0.8);
    return [...groups.filter((g) => !near.includes(g)), [...s, ...near.flat()]];
  }, []);
  while (parts.length > 1) {
    const [first, ...rest] = parts;
    const near = rest.map((g) => nearest(first, g)).map((n, i) => [...n, i]).sort((a, b) => a[0] - b[0])[0];
    out.push([near[1], near[2]]);
    parts = [[...first, ...rest[near[3]]], ...rest.filter((_, i) => i !== near[3])];
  }
  return out.map((s) => even(s));
}

function grid(strokes) {
  const e = extent(strokes);
  const W = Math.ceil((e.w + PAD * 2) / CELL);
  const H = Math.ceil((e.h + PAD * 2) / CELL);
  const g = { W, H, x0: e.l - PAD, y0: e.t - PAD, on: new Uint8Array(W * H) };
  for (const s of strokes) for (const [x, y] of s) stamp(g, x, y, THICK / 2);
  return g;
}
const at = (g, x, y) => {
  const [i, j] = [Math.floor((x - g.x0) / CELL), Math.floor((y - g.y0) / CELL)];
  return i >= 0 && j >= 0 && i < g.W && j < g.H ? g.on[j * g.W + i] : 0;
};
function stamp(g, x, y, r) {
  const n = Math.ceil(r / CELL);
  const [ci, cj] = [Math.floor((x - g.x0) / CELL), Math.floor((y - g.y0) / CELL)];
  for (let j = cj - n; j <= cj + n; j += 1) for (let i = ci - n; i <= ci + n; i += 1) {
    if (i < 0 || j < 0 || i >= g.W || j >= g.H) continue;
    if (Math.hypot(g.x0 + (i + 0.5) * CELL - x, g.y0 + (j + 0.5) * CELL - y) <= r) g.on[j * g.W + i] = 1;
  }
}


function fill(g) {
  const { W, H, on } = g;
  const out = new Uint8Array(W * H);
  const todo = [0];
  out[0] = 1;
  while (todo.length) {
    const c = todo.pop();
    const i = c % W;
    for (const n of [i > 0 ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) {
      if (n < 0 || n >= W * H || out[n] || on[n]) continue;
      out[n] = 1;
      todo.push(n);
    }
  }
  for (let c = 0; c < W * H; c += 1) if (!on[c] && !out[c]) on[c] = 2;
}


function depth(g) {
  const { W, H, on } = g;
  const d = Float32Array.from(on, (v) => (v ? 1e6 : 0));
  const see = (c, n, w) => { if (d[n] + w < d[c]) d[c] = d[n] + w; };
  for (let j = 1; j < H - 1; j += 1) for (let i = 1; i < W - 1; i += 1) { const c = j * W + i; see(c, c - 1, 1); see(c, c - W, 1); see(c, c - W - 1, 1.414); see(c, c - W + 1, 1.414); }
  for (let j = H - 2; j > 0; j -= 1) for (let i = W - 2; i > 0; i -= 1) { const c = j * W + i; see(c, c + 1, 1); see(c, c + W, 1); see(c, c + W + 1, 1.414); see(c, c + W - 1, 1.414); }
  return d.map((v) => v * CELL);
}

function face(g) {
  const d = depth(g);
  const e = extent([cells(g)]);
  let best = null;
  cells(g).forEach(([x, y, c]) => {
    if (y > e.t + e.h * 0.52) return;
    
    const score = Math.min(d[c], FACE_MAX) - ((y - e.t) / e.h) * 16 - (Math.abs(x - (e.l + e.r) / 2) / e.w) * 3;
    if (!best || score > best.score) best = { score, x, y, deep: d[c] };
  });
  const r = Math.max(FACE_MIN, Math.min(FACE_MAX, best.deep));
  return { x: best.x, y: Math.max(best.y, e.t + r * 0.8), r, grown: best.deep < FACE_MIN };
}

const cells = (g) => {
  const out = [];
  for (let c = 0; c < g.on.length; c += 1) if (g.on[c]) out.push([g.x0 + ((c % g.W) + 0.5) * CELL, g.y0 + (Math.floor(c / g.W) + 0.5) * CELL, c]);
  return out;
};


function ears(g, f) {
  const r = f.r * 0.5;
  return [-1, 1].map((side) => {
    let best = null;
    for (let a = 22; a <= 68; a += 4) {
      const [dx, dy] = [Math.sin((a * Math.PI) / 180) * side, -Math.cos((a * Math.PI) / 180)];
      let t = 0;
      while (at(g, f.x + dx * t, f.y + dy * t)) t += 1;
      const [x, y] = [f.x + dx * (t + r * 0.25), f.y + dy * (t + r * 0.25)];
      let air = 0;
      for (let k = 0; k < 16; k += 1) if (!at(g, x + Math.cos(k * 0.3927) * r, y + Math.sin(k * 0.3927) * r)) air += 1;
      const score = Math.min(air, 11) * 2 - Math.abs(a - 42) * 0.12 - t * 0.12;
      if (!best || score > best.score) best = { score, x, y, r };
    }
    return { x: best.x, y: best.y, r: best.r };
  });
}


function legs(g) {
  const under = new Map();
  for (const [x, y] of cells(g)) under.set(x, Math.max(under.get(x) ?? -Infinity, y + CELL / 2));
  const low = Math.max(...under.values());
  const touch = [...under].filter(([, y]) => y >= low - 12).map(([x]) => x);
  const [l, r] = [Math.min(...touch), Math.max(...touch)];
  const wide = Math.max((r - l) * 0.6, 13);
  const mid = (l + r) / 2;
  const xs = [...under.keys()];
  return {
    ground: low + LEG,
    feet: [mid - wide / 2, mid + wide / 2].map((x) => {
      const near = xs.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
      return { x, hip: { x: near, y: under.get(near) - THICK * 0.4 } };
    }),
  };
}

export function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (pts) => pts.reduce((h, c) => {
    while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 0) h.pop();
    return [...h, c];
  }, []);
  return [...half(p).slice(0, -1), ...half(p.reverse()).slice(0, -1)];
}
const ring = (x, y, r) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 0.5236) * r, y + Math.sin(i * 0.5236) * r]);


export function body(strokes) {
  const links = seams(strokes);
  const g = grid([...strokes, ...links]);
  fill(g);
  const belly = cells(g).filter(([, , c]) => g.on[c] === 2).map(([x, y]) => [x, y]);
  const f = face(g);
  if (f.grown) stamp(g, f.x, f.y, f.r);
  const ear = ears(g, f);
  const { ground, feet } = legs(g);
  const all = cells(g);
  const mass = all.length;
  const x = all.reduce((n, c) => n + c[0], 0) / mass;
  const y = all.reduce((n, c) => n + c[1], 0) / mass;
  const turn = all.reduce((n, c) => n + (c[0] - x) ** 2 + (c[1] - y) ** 2, 0) / mass; 
  const edge = hull([...all.map(([a, b]) => [a, b]), ...ear.flatMap((e) => ring(e.x, e.y, e.r)),
    ...feet.flatMap((q) => [[q.x - 7, ground], [q.x + 7, ground]])]);
  return {
    strokes, links, belly, cell: CELL, face: f, ears: ear, feet, ground, mass: mass * CELL * CELL, com: { x, y }, turn, edge, box: extent([all]),
    inside: (px, py) => at(g, px, py) > 0,
  };
}
