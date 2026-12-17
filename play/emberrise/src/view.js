



import { FIELD_W, EMBER_R, GRAVITY } from './sim.js';



export const MIN_VIEW = 600;



export function layout(cssW, cssH) {
  const scale = Math.min(cssW / FIELD_W, cssH / MIN_VIEW);
  const fieldW = FIELD_W * scale;
  return { w: cssW, h: cssH, scale, offX: (cssW - fieldW) / 2, fieldW, viewH: cssH / scale };
}


export function toScreen(L, wx, wy, camY) {
  return { x: L.offX + wx * L.scale, y: L.h - (wy - camY) * L.scale };
}

export function screenYToWorld(L, py, camY) {
  return camY + (L.h - py) / L.scale;
}



export function steerTarget(L, px) {
  const x = (px - L.offX) / L.scale;
  return Math.max(0, Math.min(FIELD_W, x));
}




export function gaugeBox(btn, canvas) {
  return { x: btn.left - canvas.left + btn.width / 2, y: btn.top - canvas.top + btn.height / 2, r: btn.width / 2 };
}







export const PLATE_H = 12;
export function emberBehindLedge(s) {
  const e = s.ember;
  if (!(e.vy > 0)) return false;
  const apex = e.y + (e.vy * e.vy) / (2 * GRAVITY);
  for (const l of s.ledges) {
    if (l.broken) continue;
    if (Math.abs(e.x - l.x) < l.w / 2 + EMBER_R && e.y - EMBER_R < l.y && e.y + EMBER_R > l.y - PLATE_H &&
      apex - EMBER_R > l.y) return true;
  }
  return false;
}



const HEAT_STOPS = [
  [0, [214, 52, 34]],
  [1.3, [255, 128, 32]],
  [2.6, [255, 214, 64]],
  [4, [255, 252, 236]],
];

export function heatRgb(heat) {
  const h = Math.max(0, Math.min(4, heat || 0));
  for (let i = 1; i < HEAT_STOPS.length; i++) {
    const [h1, c1] = HEAT_STOPS[i];
    const [h0, c0] = HEAT_STOPS[i - 1];
    if (h <= h1) {
      const t = (h - h0) / (h1 - h0);
      return c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
    }
  }
  return HEAT_STOPS[HEAT_STOPS.length - 1][1].slice();
}

export const rgb = (c, a = 1) => (a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);


export function progress(s) {
  const goal = s.climb.goal - (s.drop || 0);
  return Math.max(0, Math.min(1, s.best / goal));
}


export const metres = (y) => Math.max(0, Math.floor(y / 10));

export function clock(t) {
  if (t == null || !Number.isFinite(t)) return '--:--';
  const m = Math.floor(t / 60);
  const sec = Math.floor(t % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export const starText = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
