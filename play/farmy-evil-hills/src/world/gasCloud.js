







const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (t) => t * t * (3 - 2 * t);

function noise(u, v, cells, seed) {
  const x = u * cells; const y = v * cells; const x0 = Math.floor(x); const y0 = Math.floor(y); const w = (q) => ((q % cells) + cells) % cells;
  const fx = smooth(x - x0); const fy = smooth(y - y0); const at = (i, j) => hash(w(x0 + i), w(y0 + j), seed);
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
}

function billow(u, v) {
  let sum = 0; let amp = 0.55; let all = 0;
  for (const [cells, seed] of [[3, 1], [6, 2], [12, 3]]) { const q = noise(u, v, cells, seed); sum += amp * (0.4 * (1 - Math.abs(q * 2 - 1)) + 0.6 * q); all += amp; amp *= 0.5; }
  return sum / all;
}


export const CLOUD = Object.freeze({ size: 128, crown: [214, 224, 138], fold: [70, 84, 30], clear: 0.4, thick: 0.82, light: 3.2 });


export function cloudPixels(size = CLOUD.size) {
  const h = new Float32Array(size * size); const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) h[y * size + x] = billow(x / size, y / size);
  const step = Math.max(1, Math.round(size / 40));
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const i = y * size + x; const up = h[((y + step) % size) * size + x];
    
    const lit = Math.max(0, Math.min(1, 0.42 + (h[i] - up) * CLOUD.light)); const a = smooth(Math.max(0, Math.min(1, (h[i] - CLOUD.clear) / (CLOUD.thick - CLOUD.clear))));
    for (let c = 0; c < 3; c += 1) out[i * 4 + c] = Math.round(CLOUD.fold[c] + (CLOUD.crown[c] - CLOUD.fold[c]) * lit);
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return out;
}






export const RISE = Object.freeze({ mid: [1, 1, 0.8, 0.34, 0], end: [0.75, 0.55, 0.16, 0, 0] });
export function cloudCards(band, every = 0.85) {
  const n = Math.max(3, Math.round(band / every) + 1); const out = [];
  for (let i = 0; i < n; i += 1) out.push({ u: -band / 2 + (band * i) / (n - 1), off: [(i * 0.381) % 1, (i * 0.137) % 1], scale: 0.42 + 0.1 * (i % 3), way: i % 2 ? -1 : 1, tops: i === 0 || i === n - 1 ? RISE.end : RISE.mid });
  return out;
}

let url = null;

export function cloudUrl(size = CLOUD.size) {
  if (url !== null) return url;
  url = '';
  const c = typeof document !== 'undefined' ? document.createElement('canvas') : null; const g = c?.getContext?.('2d');
  if (!g || !c.toDataURL || typeof ImageData === 'undefined') return url;
  c.width = size; c.height = size;
  const px = cloudPixels(size); const d = new ImageData(size, size);
  for (let y = 0; y < size; y += 1) d.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
  g.putImageData(d, 0, 0);
  url = c.toDataURL('image/png');
  return url;
}
