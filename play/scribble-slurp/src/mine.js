





import { bodyRadius } from './feel.js';
import { slurpyFrame } from './cast.js';
import { SLURPY_FRAME } from './slurpies12.js';
import { SLURP_R } from '../../../web-engine/scribble/match.js';

export const MINE = Object.freeze({
  halo: '#ffffff',
  rim: '#2b1d12',
  tagFill: '#fffdf7',
  tagText: '#2b1d12',
  label: 'YOU',
  slurpyScale: 1.35,
});


export function slurpyLook(seat, me) {
  return seat === me ? { scale: MINE.slurpyScale, halo: true, tag: true } : { scale: 1, halo: false, tag: false };
}







export function drawOrder(slurpies, me) {
  const rank = (s) => (s.seat === me ? 2 : s.ghost ? 0 : 1);
  return [...slurpies].sort((a, b) => rank(a) - rank(b) || a.y - b.y);
}

const overlaps =(a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;






export function youTabPlace(me, pieces, canvas, tab, gap = 4) {
  const p = pieces[me];
  const cx = p.x + p.w / 2 - tab.w / 2;
  const cy = p.y + p.h / 2 - tab.h / 2;
  const pageTop = Math.min(...pieces.map((q) => q.y));
  const pageBottom = Math.max(...pieces.map((q) => q.y + q.h));
  const near = [
    { side: 'above', x: cx, y: p.y - gap - tab.h, pointTo: null },
    { side: 'below', x: cx, y: p.y + p.h + gap, pointTo: null },
    { side: 'left', x: p.x - gap - tab.w, y: cy, pointTo: null },
    { side: 'right', x: p.x + p.w + gap, y: cy, pointTo: null },
  ];
  const pageLeft = Math.min(...pieces.map((q) => q.x));
  const pageRight = Math.max(...pieces.map((q) => q.x + q.w));
  const far = [
    { side: 'page-top', x: cx, y: pageTop - gap - tab.h, pointTo: { x: p.x + p.w / 2, y: p.y } },
    { side: 'page-bottom', x: cx, y: pageBottom + gap, pointTo: { x: p.x + p.w / 2, y: p.y + p.h } },
    { side: 'page-left', x: pageLeft - gap - tab.w, y: cy, pointTo: { x: p.x, y: p.y + p.h / 2 } },
    { side: 'page-right', x: pageRight + gap, y: cy, pointTo: { x: p.x + p.w, y: p.y + p.h / 2 } },
  ];
  for (const c of [...near, ...far]) {
    const box = { x: c.x, y: c.y, w: tab.w, h: tab.h };
    const onScreen = box.x >= canvas.x && box.y >= canvas.y && box.x + box.w <= canvas.x + canvas.w && box.y + box.h <= canvas.y + canvas.h;
    if (onScreen && !pieces.some((q) => overlaps(box, q))) return c;
  }
  return null;
}




export const YOU_TAB = Object.freeze({ w: 32, h: 17, gap: 3, frame: 7, gutter: 16 });
const TAB_BAND = YOU_TAB.h + YOU_TAB.gap + YOU_TAB.frame + 2;




const F = SLURPY_FRAME;
export const SLURPY_ART = Object.freeze({ cx: 0.489, cy: 0.543, body: (2 * F.bodyR) / F.w, aspect: F.h / F.w, tip: { x: F.tip[0] / F.w, y: F.tip[1] / F.h } });
const PILL_UP = 27; 
const HALO_OUT = 5.5; 








export function slurpyPlace(nx, ny, r, faceLeft) {
  const A = SLURPY_ART;
  const w = (2 * r) / A.body;
  const h = w * A.aspect;
  const tx = faceLeft ? 1 - A.tip.x : A.tip.x;
  const left = nx - w * tx;
  const top = ny - h * A.tip.y;
  const bx = faceLeft ? 1 - A.cx : A.cx;
  return { cx: left + w * bx, cy: top + h * A.cy, w, h, left, top, right: left + w, bottom: top + h };
}






export function slurpyFaceLeft(x, pageW, w, going, was) {
  const back = w * SLURPY_ART.tip.x;
  if (x < back && x <= pageW - back) return true;
  if (pageW - x < back && x >= back) return false;
  if (going < -0.5) return true;
  if (going > 0.5) return false;
  return was === true;
}






function seatShape(seat) {
  return (slurpyFrame(seat) || slurpyFrame(0)).shape;
}






export function slurpyShape(r, faceLeft, tilt = 0, seat = 0) {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return seatShape(seat).map(([dx, dy, k]) => {
    const x = (dx * c - dy * s) * r;
    const y = (dx * s + dy * c) * r;
    return { dx: faceLeft ? -x : x, dy: y, r: k * r };
  });
}





const SPOUT_BALL = 3;
function overflow(shape, x, y, pageW, pageH) {
  let worst = 0;
  for (const [i, c] of shape.entries()) {
    if (i === SPOUT_BALL) continue;
    const cx = x + c.dx;
    const cy = y + c.dy;
    worst = Math.max(worst, c.r - cx, cx + c.r - pageW, c.r - cy, cy + c.r - pageH);
  }
  return worst;
}


export function poseOffPage(r, faceLeft, tilt, x, y, pageW, pageH, seat = 0) {
  return overflow(slurpyShape(r, faceLeft, tilt, seat), x, y, pageW, pageH) > POSE_SLACK * r + 1e-6;
}













export function drawnPose({ goal, shown, turned, pulse = 1, offPage, clear }) {
  let tilt = turned || shown === undefined || Math.abs(goal - shown) < 0.01 ? goal : shown + (goal - shown) * 0.25;
  if (offPage(tilt, 1)) tilt = goal;
  if (!turned && shown !== undefined && Math.abs(tilt - shown) > 1e-9 && !clear(tilt, 1) && clear(shown, 1)) tilt = shown;
  let k = 1;
  for (const c of [pulse, 1 + (pulse - 1) / 2]) {
    if (c > 1 && !offPage(tilt, c) && clear(tilt, c)) { k = c; break; }
  }
  return { tilt, k };
}

const TILT_STEP = 7.5; 
const TILT_MAX = 105; 
export const POSE_SLACK = 0.02; 










export function slurpyPose({ x, y, r, pageW, pageH, going = 0, was, wasTilt = 0, ok = () => true, seat = 0 }) {
  const w = (2 * r) / SLURPY_ART.body;
  const pref = slurpyFaceLeft(x, pageW, w, going, was);
  const slack = POSE_SLACK * r;
  const lastDeg = (wasTilt * 180) / Math.PI;
  const all = [];
  for (const faceLeft of [pref, !pref]) {
    for (let deg = -TILT_MAX; deg <= TILT_MAX; deg += TILT_STEP) {
      const tilt = (deg * Math.PI) / 180;
      const over = Math.max(0, overflow(slurpyShape(r, faceLeft, tilt, seat), x, y, pageW, pageH) - slack);
      
      const cost = 4 * Math.abs(deg) + (faceLeft !== pref ? 50 : 0) + 0.2 * Math.abs(deg - lastDeg);
      all.push({ faceLeft, tilt, over, cost });
    }
  }
  
  
  all.sort((a, b) => (a.over > 0) - (b.over > 0) || a.over - b.over || a.cost - b.cost);
  for (const c of all) {
    const changed = was !== undefined && (c.faceLeft !== was || Math.abs(c.tilt - wasTilt) > 1e-9);
    if (!changed || ok(c.faceLeft, c.tilt)) return { faceLeft: c.faceLeft, tilt: c.tilt };
  }
  return { faceLeft: was === true, tilt: wasTilt };
}


function slurpyExtent(r, faceLeft) {
  const p = slurpyPlace(0, 0, r, faceLeft);
  const halo = r * 1.25 + HALO_OUT;
  return {
    left: Math.min(p.left, p.cx - halo),
    right: Math.max(p.right, p.cx + halo),
    top: Math.min(p.top, p.cy - halo) - PILL_UP,
    bottom: Math.max(p.bottom, p.cy + halo),
  };
}






export function slurpyReach(s, k = 1) {
  const r = bodyRadius(SLURP_R, s, 1.35, MINE.slurpyScale, k); 
  
  
  const L = slurpyExtent(r, true);
  const R = slurpyExtent(r, false);
  return {
    side: Math.max(-L.left, R.right),
    up: Math.max(-L.top, -R.top),
    down: Math.max(L.bottom, R.bottom),
  };
}







export function bigPageFit(area, size, k = 1) {
  const screenW = area.w + 2 * area.x;
  const reach = slurpyReach(Math.min(area.w / size.w, area.h / size.h), k);
  const left = Math.max(area.x, YOU_TAB.gutter + reach.side);
  const right = Math.min(area.x + area.w, screenW - YOU_TAB.gutter - reach.side);
  const top = area.y + Math.max(TAB_BAND, reach.up);
  const bottom = area.y + area.h - reach.down;
  const w = Math.max(1, right - left);
  const h = Math.max(1, bottom - top);
  const s = Math.min(w / size.w, h / size.h);
  return { s, x: left + (w - size.w * s) / 2, y: top + (h - size.h * s) / 2 };
}





export function bigPageMark(me, rects, f, area, screenW) {
  const i = rects.findIndex((r) => r.seat === me);
  if (i < 0) return null;
  const T = YOU_TAB;
  const grown = rects.map((r) => ({ x: f.x + r.x * f.s - T.frame, y: f.y + r.y * f.s - T.frame, w: r.w * f.s + 2 * T.frame, h: r.h * f.s + 2 * T.frame }));
  const bounds = { x: T.gutter, y: area.y, w: screenW - 2 * T.gutter, h: area.h };
  const place = youTabPlace(i, grown, bounds, T, T.gap);
  if (!place) return null;
  const box = { x: place.x, y: place.y, w: T.w, h: T.h };
  const mid = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const side = { above: 'down', 'page-top': 'down', below: 'up', 'page-bottom': 'up', left: 'right', 'page-left': 'right', right: 'left', 'page-right': 'left' }[place.side];
  const tip =
    side === 'down' ? { x: mid.x, y: box.y + box.h + 6 }
    : side === 'up' ? { x: mid.x, y: box.y - 6 }
    : side === 'right' ? { x: box.x + box.w + 6, y: mid.y }
    : { x: box.x - 6, y: mid.y };
  return { box, side, tip };
}





export function boardTabShows(tab, pill, margin = 8, piece = null) {
  if (!pill) return true;
  const near = (b) => b.x - margin < pill.x + pill.w && pill.x < b.x + b.w + margin && b.y - margin < pill.y + pill.h && pill.y < b.y + b.h + margin;
  return !(near(tab) || (piece && near(piece)));
}
