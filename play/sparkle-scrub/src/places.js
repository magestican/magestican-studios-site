









import { artFor, critterKey, paintPic } from './art.js';
import { catchRadius } from './replay.js';

export const LINE = 0.778; 




export const PLACES = Object.freeze({
  garden: Object.freeze({ pal: 'butterfly', at: [0.83, 0.42], run: 0.07, size: 0.085 }), 
  attic: Object.freeze({ pal: 'mouse', at: [0.078, 0.534], run: 0, size: 0.085 }), 
  beach: Object.freeze({ pal: 'crab', at: [0.86, 0.695], run: 0.06, size: 0.08 }), 
  pond: Object.freeze({ pal: 'frog', at: [0.14, 0.775], run: 0, size: 0.09 }), 
});
const TRUNK = 0.122; 
export const placeKey = (id) => `places/${id}`;



export function placeFit(W, H, top, iw, ih) {
  const above = ih * LINE;
  const k = Math.max(W / iw, top / above);
  return { k, x0: (W - iw * k) / 2, y0: top - above * k, tableH: (ih - above) * k };
}
export const onScreen = (fit, iw, ih, u, v) => [fit.x0 + u * iw * fit.k, fit.y0 + v * ih * fit.k];





export function palSpot(id, { W, H, fit, iw, ih, b, shelf }) {
  const p = PLACES[id];
  const px = iw * fit.k;
  const side = (W - b.lumpW) / 2; 
  const size = Math.min(p.size * px, side - 20);
  if (size >= 44) { 
    const run = Math.min(p.run * px, (side - size) / 2 - 8);
    const reach = run + size / 2 + 8;
    let [x, y] = onScreen(fit, iw, ih, ...p.at);
    const trunk = id === 'attic' && size === p.size * px && x >= reach && x <= side - reach;
    if (id === 'attic' && !trunk) y = onScreen(fit, iw, ih, 0, PLACES.pond.at[1])[1]; 
    x = x < W / 2 ? Math.min(Math.max(x, reach), side - reach) : Math.max(Math.min(x, W - reach), W - side + reach);
    return { x, y: Math.max(y, shelf + size / 2), size, run, trunk };
  }
  if (id === 'garden') {
    const sz = Math.min(p.size * px, 56);
    const [, y] = onScreen(fit, iw, ih, ...p.at);
    return { x: W / 2, y: Math.max(shelf + sz * 0.6, Math.min(y, b.top - sz * 0.5)), size: sz, run: W / 2 - sz / 2 - 12, trunk: false };
  }
  const sz = Math.max(26, Math.min(p.size * px, 56, H - b.base - 10));
  const left = 16 + sz / 2;
  return { x: id === 'beach' ? W / 2 : left, y: H - 6 - sz / 2, size: sz, run: id === 'beach' ? W / 2 - left : 0, trunk: false };
}



export function palAt(id, t, still) {
  if (still) return { go: id === 'garden' || id === 'beach' ? 0.7 : 0, lift: 0, dir: 1, show: 1, bob: 0 };
  if (id === 'garden') { 
    return { go: Math.sin(t * 0.32), lift: Math.sin(t * 0.64) * 0.25 + Math.sin(t * 2.1) * 0.08, dir: Math.cos(t * 0.32) > 0 ? 1 : -1, show: 1, bob: 0 };
  }
  if (id === 'attic') { 
    const p = t % 9;
    const show = p < 1 ? p : p < 6.5 ? 1 : p < 7.3 ? 1 - (p - 6.5) / 0.8 : 0;
    return { go: 0, lift: 0, dir: 1, show: show * show * (3 - 2 * show), bob: Math.sin(t * 3) * 0.02 };
  }
  if (id === 'beach') { 
    const p = (t % 14) / 14;
    const leg = p < 0.5 ? p * 2 : 2 - p * 2;
    const step = Math.floor(leg * 4) / 4 + Math.min(1, ((leg * 4) % 1) * 2.5) / 4;
    const runs = (leg * 4) % 1 < 0.4;
    return { go: Math.min(1, step) * 2 - 1, lift: 0, dir: p < 0.5 ? 1 : -1, show: 1, bob: runs ? Math.sin(t * 26) * 0.03 : 0 };
  }
  return { go: 0, lift: 0, dir: 1, show: 1, bob: Math.sin(t * 1.6) * 0.025 }; 
}

const ease = (x) => x * x * (3 - 2 * x);
let cache = null; 

export const PAL_AWAY_S = 6;
let caught = null; 
let last = null; 



function palmFoot(g, at, px) {
  const [x, y] = at(0.952, 0.572);
  const rx = px * 0.066;
  const ry = px * 0.024;
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  f.addColorStop(0, 'rgb(255,246,170)');
  f.addColorStop(0.82, 'rgb(253,240,168)');
  f.addColorStop(1, 'rgba(248,234,170,0)');
  g.fillStyle = f;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}

function still(id, im, W, H, top, dpr, wash) {
  const key = `${id}:${W}x${H}@${dpr}:${Math.round(top)}`;
  if (cache && cache.key === key && cache.im === im) return cache;
  const c = cache ? cache.c : document.createElement('canvas');
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingQuality = 'high';
  const iw = im.naturalWidth;
  const ih = im.naturalHeight;
  const fit = placeFit(W, H, top, iw, ih);
  const cut = ih * LINE;
  g.drawImage(im, 0, 0, iw, cut, fit.x0, fit.y0, iw * fit.k, top - fit.y0);
  if (id === 'beach') palmFoot(g, (u, v) => onScreen(fit, iw, ih, u, v), iw * fit.k);
  
  g.fillStyle = wash;
  g.fillRect(0, 0, W, top);
  g.drawImage(im, 0, cut, iw, ih - cut, fit.x0, top, iw * fit.k, Math.max(fit.tableH, H - top));
  cache = { key, im, c, fit, iw, ih };
  return cache;
}



export function drawPlace(g, id, { W, H, top, b, shelf, dpr, now, reduceMotion, wash, happy }) {
  const im = artFor(placeKey(id));
  if (!im || !PLACES[id]) { last = null; return false; }
  const s = still(id, im, W, H, top, dpr, wash);
  g.drawImage(s.c, 0, 0, W, H);
  const t = now / 1000;
  const at = (u, v) => onScreen(s.fit, s.iw, s.ih, u, v);
  const px = s.iw * s.fit.k; 
  g.save();
  
  if (!reduceMotion) { g.save(); LIFE[id](g, { t, at, px, W, H, top }); g.restore(); }
  drawPal(g, id, palSpot(id, { W, H, fit: s.fit, iw: s.iw, ih: s.ih, b, shelf }), { t, at, reduceMotion, happy });
  g.restore();
  return true;
}

function drawPal(g, id, spot, { t, at, reduceMotion, happy }) {
  const p = palAt(id, t, reduceMotion);
  const { size } = spot;
  const x = spot.x + p.go * spot.run;
  const y = spot.y + p.lift * size;
  const hop = happy && !reduceMotion ? Math.abs(Math.sin(t * 5)) * 0.6 : 0;
  
  const back = caught && caught.id === id ? Math.min(1, Math.max(0, (t - caught.at - PAL_AWAY_S) / 0.6)) : 1;
  const show = Math.min(back, happy ? 1 : p.show);
  last = show > 0.5 ? { id, x, y: y - hop * size * 0.6, size } : null;
  if (show <= 0) return;
  g.save();
  g.globalAlpha = 1;
  
  
  let slide = 0;
  if (id === 'attic') {
    slide = (1 - show) * (spot.trunk ? size * 1.1 : -(spot.x + size));
    if (spot.trunk) {
      const [edge] = at(TRUNK, 0);
      g.beginPath();
      g.rect(edge - size * 3, y - size * 2, size * 3, size * 3);
      g.clip();
    }
  }
  const flap = id === 'garden' && !reduceMotion ? 0.72 + 0.28 * Math.abs(Math.sin(t * 5)) : 1;
  g.fillStyle = 'rgba(40,30,60,0.16)'; 
  if (id !== 'garden') { g.beginPath(); g.ellipse(x + slide, y + size * 0.42, size * 0.4 * (1 - hop * 0.4), size * 0.08, 0, 0, Math.PI * 2); g.fill(); }
  g.translate(x + slide, y - hop * size * 0.6);
  g.scale(-(id === 'attic' && spot.trunk ? -p.dir : p.dir) * flap * back, (1 + p.bob) * back); 
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  paintPic(g, { key: critterKey(PLACES[id].pal), glyph: '' }, 0, 0, size, 'sans-serif');
  g.restore();
}




export function tapPal(x, y, now) {
  if (!last || Math.hypot(x - last.x, y - last.y) > catchRadius(last.size)) return null;
  const got = { kind: PLACES[last.id].pal, x: last.x, y: last.y, size: last.size };
  caught = { id: last.id, at: now / 1000 };
  last = null;
  return got;
}

const blob = (g, x, y, rx, ry, rgb, a) => {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  f.addColorStop(0, `rgba(${rgb},${a})`);
  f.addColorStop(0.6, `rgba(${rgb},${a * 0.8})`);
  f.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = f;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
};
const dash = (g, x, y, w, h, style) => { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); };


const BEACH_FRONT = [[0.243, 0.536, 0.078, 0.078], [0.688, 0.56, 0.046, 0.05], [0.8, 0.56, 0.1, 0.12]];


const BEACH_DRY_FROM = 0.76;

const LIFE = {
  
  garden(g, { t, at, px, W, H, top }) {
    const sway = Math.sin(t * 0.7) * px * 0.012 + Math.sin(t * 1.9) * px * 0.003;
    for (let i = 0; i < 5; i++) {
      blob(g, W / 2 + (((i * 0.618) % 1) - 0.5) * W * 0.9 + sway * (1 + (i % 3) * 0.4), top + (H - top) * (0.2 + ((i * 0.37) % 0.7)), px * 0.13, px * 0.036, '255,250,214', 0.3);
    }
    for (let i = 0; i < 3; i++) {
      const p = ((t + i * 6.3) % 19) / 11; 
      if (p > 1) continue;
      const [x, y] = at(0.3 + i * 0.2 + p * 0.08 + Math.sin(p * 14 + i) * 0.02, 0.1 + p * 0.62);
      g.save();
      g.globalAlpha = Math.min(1, p * 8, (1 - p) * 8);
      g.translate(x, y);
      g.rotate(Math.sin(p * 14 + i) * 0.9);
      dash(g, 0, 0, px * 0.024, px * 0.012, i % 2 ? '#7fcb68' : '#a5dc80');
      g.restore();
    }
  },
  
  attic(g, { t, at, px }) {
    const [ax, ay] = at(0.445, 0.25);
    const [bx] = at(0.555, 0.25);
    const [cx, cy] = at(0.76, 0.775);
    const [dx] = at(0.36, 0.775);
    const beam = g.createLinearGradient(0, ay, 0, cy);
    const a = 0.34 + Math.sin(t * 0.4) * 0.05;
    beam.addColorStop(0, `rgba(255,250,225,${a})`);
    beam.addColorStop(1, 'rgba(255,250,225,0.04)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(ax, ay); g.lineTo(bx, ay); g.lineTo(cx, cy); g.lineTo(dx, cy);
    g.fill();
    for (let i = 0; i < 16; i++) {
      const p = (i * 0.618 + t * 0.012 * (1 + (i % 3) * 0.4)) % 1;
      const [x, y] = at(0.5 + p * 0.05 + Math.sin(t * 0.25 + i * 2.4) * (0.04 + p * 0.14), 0.28 + p * 0.48);
      dash(g, x, y, px * 0.006, px * 0.006, `rgba(255,255,240,${0.75 * Math.sin(p * Math.PI)})`);
    }
  },
  
  beach(g, { t, at, px }) {
    for (let i = 0; i < 12; i++) {
      const a = Math.max(0, Math.sin(t * 0.8 + i * 1.9));
      const [x, y] = at(0.05 + ((i * 0.618) % 1) * 0.9 + Math.sin(t * 0.3 + i) * 0.01, 0.395 + ((i * 0.37) % 1) * 0.09);
      dash(g, x, y, px * 0.045, px * 0.004, `rgba(225,250,255,${0.55 * a})`);
    }
    const reach = ease(0.5 + 0.5 * Math.sin(t * 0.55));
    const [x0, y0] = at(0, 0.545);
    const [x1, y1] = at(1, 0.557 + reach * 0.022);
    
    for (const hole of BEACH_FRONT) {
      const [hx, hy] = at(hole[0], hole[1]);
      g.beginPath();
      g.rect(x0 - px, y0 - px, px * 3, px * 3);
      g.ellipse(hx, hy, hole[2] * px, hole[3] * px, 0, 0, Math.PI * 2);
      g.clip('evenodd');
    }
    g.beginPath();
    g.rect(x0 - px, y0 - px, px * 3, px * 3);
    g.rect(at(BEACH_DRY_FROM, 0)[0], y0 - px, px, px * 3);
    g.clip('evenodd');
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y0);
    for (let i = 24; i >= 0; i--) g.lineTo(x0 + ((x1 - x0) * i) / 24, y1 + Math.sin(i * 1.3 + t * 0.5) * px * 0.004);
    g.closePath();
    g.fillStyle = 'rgba(190,240,246,0.55)';
    g.fill();
    g.lineWidth = Math.max(2, px * 0.006);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    for (let i = 0; i <= 24; i++) g.lineTo(x0 + ((x1 - x0) * i) / 24, y1 + Math.sin(i * 1.3 + t * 0.5) * px * 0.004);
    g.stroke();
  },
  
  pond(g, { t, at, px }) {
    for (let i = 0; i < 8; i++) {
      const a = Math.max(0, Math.sin(t * 0.6 + i * 2.3));
      const [x, y] = at(0.28 + ((i * 0.618) % 1) * 0.44, 0.46 + ((i * 0.43) % 1) * 0.28);
      dash(g, x, y, px * 0.05, px * 0.005, `rgba(235,255,250,${0.5 * a})`);
    }
    const ring = (u, v, p) => {
      if (p <= 0 || p >= 1) return;
      const [x, y] = at(u, v);
      g.lineWidth = Math.max(1.5, px * 0.004 * (1 - p));
      g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - p)})`;
      g.beginPath();
      g.ellipse(x, y, px * (0.01 + p * 0.07), px * (0.003 + p * 0.02), 0, 0, Math.PI * 2);
      g.stroke();
    };
    ring(0.34, 0.68, (t % 7) / 3);
    ring(0.66, 0.5, ((t + 3.5) % 8) / 3);
    const p = (t % 12) / 1.1; 
    if (p < 1) {
      const [x, y] = at(0.36 + p * 0.07, 0.62 - Math.sin(p * Math.PI) * 0.12);
      const [, water] = at(0, 0.625);
      g.save();
      g.beginPath();
      g.rect(0, 0, 9999, water);
      g.clip();
      g.translate(x, y);
      g.scale(-1, 1);
      g.rotate(0.7 - p * 1.4);
      paintPic(g, { key: critterKey('fish'), glyph: '' }, 0, 0, px * 0.06, 'sans-serif');
      g.restore();
    }
    ring(0.36, 0.625, (t % 12) / 2);
    ring(0.43, 0.625, ((t % 12) - 1) / 2);
  },
};
