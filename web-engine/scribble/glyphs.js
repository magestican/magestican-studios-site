




const N = 40; 
export const GOOD = 0.14; 
const WORST = 0.23; 

const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
const l = (...p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]);


const SHAPES = [
  ['A', l(0, 1, 0.35, 0, 0.7, 1), l(0.14, 0.62, 0.56, 0.62)],
  ['B', l(0, 0, 0, 1), [...l(0, 0), ...arc(0.28, 0.25, 0.27, 0.25, -90, 90), [0, 0.5], ...arc(0.3, 0.75, 0.32, 0.25, -90, 90), [0, 1]]],
  ['C', arc(0.42, 0.5, 0.4, 0.5, -45, -315, 20)],
  ['D', l(0, 0, 0, 1), [[0, 0], ...arc(0.1, 0.5, 0.55, 0.5, -90, 90, 20), [0, 1]]],
  ['E', l(0.6, 0, 0, 0, 0, 1, 0.6, 1), l(0, 0.5, 0.5, 0.5)],
  ['F', l(0.6, 0, 0, 0, 0, 1), l(0, 0.48, 0.5, 0.48)],
  ['G', [...arc(0.42, 0.5, 0.4, 0.5, -45, -360, 22), [0.45, 0.5]]],
  ['G', [...arc(0.42, 0.5, 0.4, 0.5, -45, -315, 20), [0.72, 0.55], [0.45, 0.55]]],
  ['H', l(0, 0, 0, 1), l(0.65, 0, 0.65, 1), l(0, 0.5, 0.65, 0.5)],
  ['I', l(0, 0, 0, 1)],
  ['I', l(0.3, 0, 0.3, 1), l(0, 0, 0.6, 0), l(0, 1, 0.6, 1)],
  ['J', [[0.5, 0], ...arc(0.25, 0.75, 0.25, 0.25, 0, 180)]],
  ['J', [[0.4, 0], ...arc(0.15, 0.75, 0.25, 0.25, 0, 160)], l(0.1, 0, 0.7, 0)],
  ['K', l(0, 0, 0, 1), l(0.6, 0, 0, 0.55), l(0.15, 0.45, 0.62, 1)],
  ['L', l(0, 0, 0, 1, 0.58, 1)],
  ['M', l(0, 1, 0, 0, 0.4, 0.6, 0.8, 0, 0.8, 1)],
  ['M', l(0, 1, 0.18, 0, 0.42, 0.7, 0.66, 0, 0.84, 1)],
  ['N', l(0, 1, 0, 0, 0.66, 1, 0.66, 0)],
  ['O', arc(0.42, 0.5, 0.42, 0.5, 0, 360, 28)],
  ['O', arc(0.5, 0.5, 0.5, 0.5, 0, 360, 28)],
  ['P', l(0, 0, 0, 1), [[0, 0], ...arc(0.28, 0.27, 0.3, 0.27, -90, 90), [0, 0.54]]],
  ['Q', arc(0.45, 0.48, 0.45, 0.48, 0, 360, 28), l(0.55, 0.65, 0.95, 1.05)],
  ['R', l(0, 0, 0, 1), [[0, 0], ...arc(0.28, 0.26, 0.3, 0.26, -90, 90), [0, 0.52], [0.6, 1]]],
  ['S', [...arc(0.32, 0.26, 0.3, 0.26, -30, -270, 14), ...arc(0.32, 0.74, 0.32, 0.25, -90, 150, 14)]],
  ['T', l(0, 0, 0.7, 0), l(0.35, 0, 0.35, 1)],
  ['U', [[0, 0], ...arc(0.32, 0.68, 0.32, 0.32, 180, 0), [0.64, 0]]],
  ['V', l(0, 0, 0.35, 1, 0.7, 0)],
  ['W', l(0, 0, 0.22, 1, 0.45, 0.35, 0.68, 1, 0.9, 0)],
  ['X', l(0, 0, 0.65, 1), l(0.65, 0, 0, 1)],
  ['Y', l(0, 0, 0.35, 0.48, 0.7, 0), l(0.35, 0.48, 0.35, 1)],
  ['Y', l(0, 0, 0.35, 0.5), l(0.7, 0, 0.1, 1)],
  ['Z', l(0, 0, 0.65, 0, 0, 1, 0.65, 1)],
  ['1', l(0, 0.25, 0.25, 0, 0.25, 1)],
  ['1', l(0, 0.25, 0.25, 0, 0.25, 1), l(0, 1, 0.5, 1)],
  ['2', [...arc(0.32, 0.28, 0.3, 0.28, -160, 30), [0, 1], [0.64, 1]]],
  ['3', [...arc(0.27, 0.25, 0.28, 0.25, -140, 90), ...arc(0.27, 0.74, 0.32, 0.26, -90, 140)]],
  ['3', [[0, 0], [0.55, 0], [0.22, 0.4], ...arc(0.25, 0.7, 0.32, 0.3, -90, 140)]],
  ['4', l(0.45, 0, 0, 0.65, 0.65, 0.65), l(0.45, 0, 0.45, 1)],
  ['4', l(0, 0, 0, 0.5, 0.55, 0.5), l(0.55, 0, 0.55, 1)],
  ['5', [[0.55, 0], [0.06, 0], [0.02, 0.42], ...arc(0.27, 0.68, 0.32, 0.31, -110, 140)]],
  ['6', [[0.5, 0], [0.15, 0.35], ...arc(0.3, 0.7, 0.3, 0.3, 180, -180, 22)]],
  ['7', l(0, 0, 0.6, 0, 0.2, 1)],
  ['7', l(0, 0, 0.6, 0, 0.2, 1), l(0.15, 0.5, 0.58, 0.5)],
  ['8', [...arc(0.3, 0.25, 0.25, 0.25, 90, 450, 20), ...arc(0.3, 0.75, 0.3, 0.25, -90, 270, 20)]],
  ['9', [...arc(0.3, 0.3, 0.3, 0.3, 0, -360, 22), [0.6, 0.3], [0.5, 1]]],
];



const ring = (x, y, r) => arc(x, y, r, r, 0, 360, 20);
const NOT = [
  [l(0, 0, 1, 0, 1, 1, 0, 1, 0, 0)],
  [l(0, 0, 1.5, 0, 1.5, 1, 0, 1, 0, 0)],
  [l(0, 1, 0.5, 0, 1, 1, 0, 1)],
  [l(0, 1, 0, 0.45, 0.5, 0, 1, 0.45, 1, 1, 0, 1)],
  [l(0, 1, 0, 0.45, 1, 0.45, 1, 1, 0, 1), l(0, 0.45, 0.5, 0, 1, 0.45)],
  [Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; })],
  [l(0.2, 1, 0.5, 0, 0.8, 1, 0, 0.38, 1, 0.38, 0.2, 1)],
  [ring(0, 0, 0.48), ...Array.from({ length: 8 }, (_, i) => { const c = Math.cos((i * Math.PI) / 4), n = Math.sin((i * Math.PI) / 4); return l(c * 0.7, n * 0.7, c, n); })],
  [ring(0, 0, 1), ring(-0.35, -0.3, 0.1), ring(0.35, -0.3, 0.1), arc(0, 0.1, 0.45, 0.45, 160, 20)],
  [ring(0, 0, 0.6), l(-0.5, -0.4, -0.45, -0.9, -0.1, -0.6), l(0.1, -0.6, 0.45, -0.9, 0.5, -0.4)],
  [ring(0, -0.8, 0.2), l(0, -0.6, 0, 0.2), l(-0.4, -0.3, 0.4, -0.3), l(-0.3, 0.9, 0, 0.2, 0.3, 0.9)],
  [l(0, 1, -0.8, 0.2, -0.8, -0.3, -0.4, -0.5, 0, -0.1, 0.4, -0.5, 0.8, -0.3, 0.8, 0.2, 0, 1)],
  [l(0, 1, 0.1, 0, 0.2, 1, 0.3, 0, 0.4, 1, 0.5, 0, 0.6, 1, 0.7, 0, 0.8, 1)],
];


export function cloud(strokes, n = N) {
  const lens = strokes.map((s) => s.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0));
  const total = lens.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return null;
  const out = [];
  let s = 0, i = 1, into = 0, before = 0; 
  for (let k = 0; k < n; k++) {
    const want = (total * (k + 0.5)) / n;
    while (s < strokes.length - 1 && want > before + lens[s]) { before += lens[s]; s++; i = 1; into = 0; }
    const st = strokes[s];
    for (;;) {
      const a = st[i - 1], b = st[i] ?? a, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (before + into + d >= want || i >= st.length - 1) {
        const f = d ? Math.min(1, (want - before - into) / d) : 0;
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
        break;
      }
      into += d; i++;
    }
  }
  const all = strokes.flat();
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), size = Math.max(x1 - x0, y1 - y0);
  return out.map(([x, y]) => [(x - (x0 + x1) / 2) / size, (y - (y0 + y1) / 2) / size]);
}

const LETTERS = SHAPES.map(([char, ...strokes]) => ({ char, pts: cloud(strokes) })).concat(NOT.map((strokes) => ({ char: null, pts: cloud(strokes) })));


function apart(a, b, limit, worst) {
  const nearA = a.map(() => 9), nearB = b.map(() => 9);
  a.forEach((p, i) => b.forEach((q, j) => {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < nearA[i]) nearA[i] = d;
    if (d < nearB[j]) nearB[j] = d;
  }));
  if (Math.max(...nearA, ...nearB) > worst || nearA.reduce((x, y) => x + y, 0) / a.length > limit) return 9;
  const pairs = [];
  a.forEach((p, i) => b.forEach((q, j) => pairs.push([Math.hypot(p[0] - q[0], p[1] - q[1]), i, j])));
  pairs.sort((x, y) => x[0] - y[0]);
  const doneA = new Set(), doneB = new Set();
  let sum = 0;
  for (const [d, i, j] of pairs) {
    if (doneA.has(i) || doneB.has(j)) continue;
    doneA.add(i); doneB.add(j); sum += d;
  }
  return sum / a.length;
}


export function readGlyph(strokes, { upsideDown = false, good = GOOD, worst = WORST } = {}) {
  const real = strokes.filter((s) => s.length > 1);
  if (!real.length) return null;
  let pts = cloud(real);
  if (!pts) return null;
  if (upsideDown) pts = pts.map(([x, y]) => [-x, -y]);
  let best = null;
  for (const L of LETTERS) {
    const off = apart(pts, L.pts, Math.min(good, best?.off ?? 9), worst);
    if (!best || off < best.off) best = { char: L.char, off };
  }
  return best?.char && best.off <= good ? best : null;
}


export const glyphStrokes = SHAPES.map(([char, ...strokes]) => ({ char, strokes }));
