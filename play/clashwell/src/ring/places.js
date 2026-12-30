








import { down, glow, lit } from './light.js';

const INK = '#1d1533';
const TAU = Math.PI * 2;





export const PLACES = Object.freeze({
  cloud: { file: 'cloud-garden', air: 'fluff', hush: [0.383, 0.33, 0.17, 0.6], lamps: [[0.686, 0.6, 0.12, '#ffd98a'], [0.84, 0.17, 0.03, '#ffd98a']] },
  harbour: { file: 'candy-harbour', air: 'steam', lamps: [[0.658, 0.28, 0.08, '#fff0b0'], [0.4, 0.46, 0.07, '#ffe2a0'], [0.49, 0.5, 0.03, '#fff0b0']] },
  grove: { file: 'lantern-grove', air: 'fireflies', lamps: [[0.166, 0.36, 0.07, '#ffe27a'], [0.27, 0.3, 0.06, '#ffe27a'], [0.42, 0.41, 0.05, '#ffe27a'], [0.563, 0.337, 0.05, '#ffe27a'], [0.743, 0.33, 0.06, '#ffe27a'], [0.843, 0.383, 0.07, '#ffe27a'], [0.32, 0.593, 0.05, '#ffb84a']] },
  globe: { file: 'snowglobe-square', air: 'snow', lamps: [[0.24, 0.573, 0.06, '#ffe9c0'], [0.77, 0.577, 0.06, '#ffe9c0'], [0.412, 0.293, 0.06, '#fff6dc'], [0.036, 0.5, 0.06, '#ffe58a'], [0.925, 0.49, 0.06, '#ffe58a']] },
  fair: { file: 'starlight-fair', air: 'balloons', lamps: [[0.656, 0.3, 0.09, '#ffe66a'], [0.383, 0.155, 0.05, '#ffd98a'], [0.07, 0.73, 0.08, '#ffb84a'], [0.49, 0.72, 0.05, '#ffb84a']] },
});
export const placeUrl = (id) => new URL(`../../art/ring-arenas/ring-${(PLACES[id] ?? PLACES.fair).file}.webp`, import.meta.url).href;


export function coverStage(s, w, h, mid = s.x + s.w / 2) {
  const k = Math.max(s.w / w, s.h / h);
  const x = Math.min(s.x, Math.max(s.x + s.w - w * k, mid - (w * k) / 2));
  return { x, y: s.y + s.h - h * k, w: w * k, h: h * k };
}


export function drawPlace(g, id, img, s, { dark = [0.34, 0.1, 0.36], sides = 0.34, mid, quiet = false } = {}) {
  g.save();
  g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
  if (img?.complete && img.naturalWidth) {
    const b = coverStage(s, img.naturalWidth, img.naturalHeight, mid);
    g.drawImage(img, b.x, b.y, b.w, b.h);
    const { hush } = PLACES[id] ?? {};
    if (hush && quiet) {
      const [x, y, r] = [b.x + hush[0] * b.w, b.y + hush[1] * b.h, hush[2] * b.w];
      const l = g.createRadialGradient(x, y, r * 0.3, x, y, r);
      l.addColorStop(0, `rgba(26,10,74,${hush[3]})`); l.addColorStop(1, 'rgba(26,10,74,0)');
      g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  g.fillStyle = down(g, s.y, s.y + s.h, [[0, `rgba(12,4,48,${dark[0]})`], [0.45, `rgba(16,6,56,${dark[1]})`], [0.78, `rgba(16,6,56,${dark[1]})`], [1, `rgba(12,4,40,${dark[2]})`]]); g.fillRect(s.x, s.y, s.w, s.h);
  const side = g.createLinearGradient(s.x, 0, s.x + s.w, 0);
  side.addColorStop(0, `rgba(8,2,32,${sides})`); side.addColorStop(0.3, 'rgba(8,2,32,0)'); side.addColorStop(0.7, 'rgba(8,2,32,0)'); side.addColorStop(1, `rgba(8,2,32,${sides})`);
  g.fillStyle = side; g.fillRect(s.x, s.y, s.w, s.h);
  g.restore();
}


export function gold(g, x0, x1) {
  const wall = g.createLinearGradient(x0, 0, x1, 0);
  for (const [at, c] of [[0, '#7a4a10'], [0.2, '#ffd45e'], [0.32, '#fff6c8'], [0.5, '#e09a22'], [0.7, '#ffe38a'], [1, '#7a4a10']]) wall.addColorStop(at, c);
  return wall;
}


export function drawFloor(g, { mid, floor, H, rx }) {
  const [ry, deep] = [H * 0.095, H * 0.06];
  const disc = (dy, grow = 0) => { g.beginPath(); g.ellipse(mid, floor + dy, rx + grow, ry + grow * 0.4, 0, 0, TAU); };
  g.fillStyle = INK; disc(deep, 3); g.fill(); disc(0, 3); g.fill(); g.fillRect(mid - rx - 3, floor, rx * 2 + 6, deep);
  const wall = gold(g, mid - rx, mid + rx);
  g.fillStyle = wall; disc(deep); g.fill(); g.fillRect(mid - rx, floor, rx * 2, deep);
  g.fillStyle = down(g, floor - ry, floor + ry, [[0, '#2a1a68'], [0.5, '#4a34a4'], [1, '#8a74ea']]); disc(0); g.fill();
  g.save(); g.clip();
  g.fillStyle = 'rgba(255,255,255,.13)';
  for (const [x, w] of [[-0.62, 0.16], [-0.38, 0.05], [0.36, 0.2]]) { g.beginPath(); g.moveTo(mid + rx * x, floor - ry); g.lineTo(mid + rx * (x + w), floor - ry); g.lineTo(mid + rx * (x + w) * 1.35, floor + ry); g.lineTo(mid + rx * x * 1.35, floor + ry); g.closePath(); g.fill(); }
  g.restore();
  g.lineWidth = Math.max(1.5, H * 0.012); g.strokeStyle = wall; disc(0); g.stroke();
}

const part = (v) => v - Math.floor(v);
const wave = (q) => Math.sin(q * Math.PI);
export const MOST_AIR = 24;


const AIR = {
  fluff: { n: 9, slow: 1500, one(g, s, H, u, r, t) {
    const x = s.x + (u * 1.2 - 0.1) * s.w; const y = s.y + s.h * (0.15 + r * 0.6) + Math.sin(t / 110 + r * 20) * H * 0.05; const q = H * (0.025 + r * 0.02);
    g.globalAlpha = wave(u) * 0.8; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(0.8, H * 0.005);
    g.beginPath(); for (let i = 0; i < 5; i += 1) { const a = -Math.PI * (0.1 + i * 0.2); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.moveTo(x, y); g.lineTo(x - q * 0.15, y + q * 0.9); g.stroke();
  } },
  snow: { n: MOST_AIR, slow: 900, one(g, s, H, u, r, t) {
    g.globalAlpha = Math.min(1, wave(u) * 2) * 0.85; g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(s.x + part(r * 7.3) * s.w + Math.sin(t / 80 + r * 30) * H * 0.05, s.y + u * s.h, H * (0.008 + r * 0.012), 0, TAU); g.fill();
  } },
  fireflies: { n: 10, slow: 1100, one(g, s, H, u, r, t) {
    const x = s.x + (0.06 + r * 0.88) * s.w + Math.sin(t / 70 + r * 9) * H * 0.12; const y = s.y + s.h * (0.35 + part(r * 5.1) * 0.5) + Math.cos(t / 53 + r * 17) * H * 0.07;
    glow(g, x, y, H * 0.05, H * 0.05, '#e6ff8a', wave(u) * 0.9);
  } },
  balloons: { n: 5, slow: 1700, one(g, s, H, u, r, t) {
    const x = s.x + part(r * 3.7 + 0.1) * s.w + Math.sin(t / 130 + r * 12) * H * 0.05; const y = s.y + s.h * (0.8 - u * 0.95); const q = H * (0.035 + r * 0.02);
    g.globalAlpha = Math.min(1, wave(u) * 2) * 0.9;
    const c = ['#ff5c8a', '#ffc928', '#41dba6', '#7cc4ff', '#b69cff'][Math.floor(r * 5)];
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + q); g.lineTo(x + Math.sin(t / 60 + r) * q * 0.4, y + q * 2.6); g.stroke();
    g.fillStyle = down(g, y - q * 1.2, y + q * 1.2, [[0, lit(c, 0.5)], [0.5, c], [1, c]]); g.beginPath(); g.ellipse(x, y, q, q * 1.2, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x - q * 0.35, y - q * 0.5, q * 0.2, q * 0.3, 0.4, 0, TAU); g.fill();
  } },
  
  steam: { n: 6, slow: 420, one(g, s, H, u, r, t, b) {
    const q = H * (0.07 + u * 0.16);
    glow(g, b.x + b.w * (0.267 + u * 0.05) + Math.sin(u * 5 + r * 6) * H * 0.02, b.y + b.h * (0.42 - u * 0.28), q, q, '#ffc9e4', wave(u) * 0.42);
  } },
};



export function drawAlive(g, id, img, s, { H, t, mid, dim = 1, lampsTo = Infinity }) {
  const place = PLACES[id];
  if (!place || !img?.complete || !img.naturalWidth) return;
  const b = coverStage(s, img.naturalWidth, img.naturalHeight, mid);
  g.save();
  g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
  place.lamps.forEach(([x, y, r, c], i) => b.x + x * b.w < lampsTo && glow(g, b.x + x * b.w, b.y + y * b.h, r * b.w, r * b.w, c, dim * (0.26 + 0.16 * Math.sin(t / (52 + i * 7) + i * 2.1))));
  const air = AIR[place.air];
  const open = { ...s, w: Math.min(s.w, lampsTo - s.x) };
  for (let i = 0; i < air.n; i += 1) { const r = part(i * 0.618 + 0.13); air.one(g, open, H, part(t / (air.slow * (0.8 + r * 0.4)) + i / air.n), r, t, b); g.globalAlpha = 1; }
  g.restore();
}


export function createPictures(urlOf, ids) {
  const all = new Map();
  const picture = (id) => {
    if (!all.has(id)) { const img = new Image(); img.src = urlOf(id); all.set(id, img); }
    return all.get(id);
  };
  ids.forEach(picture);
  return picture;
}
