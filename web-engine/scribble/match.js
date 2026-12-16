

















import { COLS_PER_PIECE, PIECE_W, PIECE_H, ROWS_PER_PIECE, isShape, pageSize } from './layout.js';
import { alive, createPage, linePoints, paintStroke, rubStroke, slurpAt } from './paint.js';
import { guideMask } from './shapes.js';

export const DRAW_CHOICES = Object.freeze([45, 60, 90]);
export const DEFAULTS = Object.freeze({ drawSec: 60, bellSec: 3, slurpSec: 90 });





export const SLURP_R = 18; 
export const BASE_SPEED = 340; 
export const FULL_FUEL = 8; 
export const TUMMY_CAP = 450; 
export const HICCUP_SEC = 0.6; 
export const GHOST_SPEED = 0.7;


export const GULP_SEC = 0.4; 
export const GULP_BOOST = 2.2; 
export const GULP_MOUTH = 1.6; 
export const GULP_REFILL = 0.35; 





export const TWISTS = Object.freeze({
  plain: Object.freeze({ size: 1, speed: 1, sticky: false, drawSec: 0 }),
  giant: Object.freeze({ size: 1.5, speed: 0.7, sticky: false, drawSec: 0 }),
  zippy: Object.freeze({ size: 0.75, speed: 1.5, sticky: false, drawSec: 0 }),
  sticky: Object.freeze({ size: 1, speed: 1, sticky: true, drawSec: 0 }),
  quick: Object.freeze({ size: 1, speed: 1, sticky: false, drawSec: 25 }),
});
export const TWIST_IDS = Object.freeze(Object.keys(TWISTS));


export function dealTwist(prev = '', rnd = Math.random) {
  const ids = TWIST_IDS.filter((id) => id !== prev);
  return ids[Math.min(ids.length - 1, Math.floor(rnd() * ids.length))];
}

const ALL_STURDY = new Uint8Array(COLS_PER_PIECE * ROWS_PER_PIECE).fill(1);


export function fuelFactor(fuel) {
  return 0.55 + 0.9 * Math.min(1, Math.max(0, fuel) / FULL_FUEL);
}

export function createMatch(n, opts = {}) {
  const cfg = { ...DEFAULTS, ...opts };
  if (!TWISTS[cfg.twist]) cfg.twist = 'plain';
  const tw = TWISTS[cfg.twist];
  if (tw.drawSec) cfg.drawSec = Math.min(cfg.drawSec, tw.drawSec);
  const page = createPage(n, isShape(cfg.shape) ? cfg.shape : 'tall');
  
  const shapes = Array.isArray(cfg.shapes) ? cfg.shapes.slice(0, n) : [];
  shapes.forEach((id, seat) => { if (id) page.guides[seat] = guideMask(id); });
  if (tw.sticky) page.guides.fill(ALL_STURDY); 
  const slurpies = page.rects.map((p) => ({
    seat: p.seat,
    x: p.x + PIECE_W / 2,
    y: p.y + PIECE_H / 2,
    tx: p.x + PIECE_W / 2,
    ty: p.y + PIECE_H / 2,
    fuel: 0,
    tummy: 0,
    hiccup: 0,
    ghost: false,
    drank: 0,
    lunge: 0, 
    refill: 0, 
    size: tw.size, 
    pace: tw.speed, 
  }));
  return { cfg, page, slurpies, shapes, points: new Int32Array(n), phase: 'draw', left: cfg.drawSec, winner: -1, lastCounts: new Int32Array(n), events: [] };
}

function emit(m, e) {
  m.events.push(e);
}


export function stroke(m, seat, x0, y0, x1, y1, r, shade = 0, rubber = false) {
  if (m.phase !== 'draw') return 0;
  if (rubber) {
    const cells = rubStroke(m.page, seat, x0, y0, x1, y1, r);
    if (cells.length) emit(m, { type: 'rub', seat, cells });
    return cells.length;
  }
  const added = paintStroke(m.page, seat, x0, y0, x1, y1, r);
  emit(m, { type: 'stroke', seat, x0, y0, x1, y1, r, shade });
  return added;
}


export function aim(m, seat, x, y) {
  
  const s = m.slurpies[seat];
  const { w, h } = pageSize(m.page.n, m.page.shape);
  s.tx = Math.min(w, Math.max(0, x));
  s.ty = Math.min(h, Math.max(0, y));
}

export function speedOf(s) {
  if (s.hiccup > 0) return 0;
  const base = BASE_SPEED * (s.pace || 1) * fuelFactor(s.fuel) * (s.ghost ? GHOST_SPEED : 1) * (s.lunge > 0 ? GULP_BOOST : 1);
  return base * (1 - 0.45 * Math.min(1, s.tummy / TUMMY_CAP));
}


export function mouthOf(s) {
  return SLURP_R * (s.size || 1) * (s.lunge > 0 ? GULP_MOUTH : 1);
}


export function gulp(m, seat) {
  const s = m.slurpies[seat];
  if (m.phase !== 'slurp' || !s || s.hiccup > 0 || s.lunge > 0 || s.refill > 0) return false;
  s.lunge = GULP_SEC;
  s.refill = GULP_SEC + GULP_REFILL;
  emit(m, { type: 'gulp', seat });
  return true;
}

function ringBell(m) {
  m.phase = 'bell';
  m.left = m.cfg.bellSec;
  for (const s of m.slurpies) {
    m.points[s.seat] = linePoints(m.page, s.seat);
    s.fuel = m.points[s.seat];
  }
  emit(m, { type: 'bell', points: [...m.points] });
}

function startSlurp(m) {
  m.phase = 'slurp';
  m.left = m.cfg.slurpSec;
  m.lastCounts.set(m.page.counts);
  for (const s of m.slurpies) {
    if (m.page.counts[s.seat] <= 0) {
      s.ghost = true;
      emit(m, { type: 'out', seat: s.seat });
    }
  }
  emit(m, { type: 'slurp-start' });
  checkEnd(m);
}

function finish(m, winner, why) {
  m.phase = 'done';
  m.left = 0;
  m.winner = winner;
  emit(m, { type: 'done', winner, why });
}


function mostPaint(counts) {
  let best = -1;
  let bestN = -1;
  for (let s = 0; s < counts.length; s++) if (counts[s] > bestN) { best = s; bestN = counts[s]; }
  return best;
}

function checkEnd(m) {
  if (m.phase !== 'slurp') return;
  const left = alive(m.page);
  if (left.length === 1) return finish(m, left[0], 'last');
  
  if (left.length === 0) return finish(m, mostPaint(m.lastCounts), 'last');
}











export const SLURPY_AIR = 1.5; 
export const SHAPE_AIR = 1.12; 


export function shapeOf(s) {
  if (Array.isArray(s.shape) && s.shape.length) return s.shape.map((c) => ({ dx: c.dx, dy: c.dy, r: c.r * SHAPE_AIR }));
  const r = s.bodyR > 0 ? s.bodyR : SLURP_R * (s.size || 1);
  return [{ dx: s.bodyDx || 0, dy: s.bodyDy || 0, r: r * SLURPY_AIR }];
}



function deepest(a, b) {
  const A = shapeOf(a);
  const B = shapeOf(b);
  let best = { ratio: Infinity, need: 0, d: 0, dx: 0, dy: 0 };
  for (const p of A) for (const q of B) {
    const dx = b.x + q.dx - (a.x + p.dx);
    const dy = b.y + q.dy - (a.y + p.dy);
    const d = Math.hypot(dx, dy);
    const need = p.r + q.r;
    const ratio = d / need;
    if (ratio < best.ratio) best = { ratio, need, d, dx, dy };
  }
  return best;
}





function pushApart(a, b, o) {
  const pa = shapeOf(a)[0];
  const pb = shapeOf(b)[0];
  let ux = b.x + pb.dx - (a.x + pa.dx);
  let uy = b.y + pb.dy - (a.y + pa.dy);
  const ul = Math.hypot(ux, uy);
  if (ul < 0.01) { ux = b.seat > a.seat ? 1 : -1; uy = 0; } else { ux /= ul; uy /= ul; }
  const du = o.dx * ux + o.dy * uy;
  const t = -du + Math.sqrt(Math.max(0, du * du - o.d * o.d + o.need * o.need));
  return { ux, uy, t };
}


export function slurpyClearance(a, b) {
  return deepest(a, b).ratio;
}








export function canTurn(m, s, shape) {
  const moved = { ...s, shape };
  return m.slurpies.every((o) => o === s || !(o.shape || o.bodyR > 0) || slurpyClearance(moved, o) >= 1);
}



function pageRoom(s, w, h) {
  const C = Array.isArray(s.shape) && s.shape.length ? s.shape : [{ dx: s.bodyDx || 0, dy: s.bodyDy || 0, r: 0 }];
  let x0 = 0, x1 = w, y0 = 0, y1 = h;
  for (const c of C) {
    x0 = Math.max(x0, c.r - c.dx);
    x1 = Math.min(x1, w - c.dx - c.r);
    y0 = Math.max(y0, c.r - c.dy);
    y1 = Math.min(y1, h - c.dy - c.r);
  }
  return { x: x0 <= x1 ? [x0, x1] : null, y: y0 <= y1 ? [y0, y1] : null };
}

function keepSlurpiesApart(m) {
  const L = m.slurpies;
  const { w, h } = pageSize(m.page.n, m.page.shape);
  for (let a = 0; a < L.length; a++) {
    for (let b = a + 1; b < L.length; b++) {
      const p = L[a];
      const q = L[b];
      const o = deepest(p, q);
      if (o.ratio >= 1) continue;
      const { ux, uy, t } = pushApart(p, q, o);
      const push = t / 2 + 0.01;
      p.x -= ux * push;
      p.y -= uy * push;
      q.x += ux * push;
      q.y += uy * push;
      
      
      for (const s of [p, q]) {
        const room = pageRoom(s, w, h);
        s.x = room.x ? Math.min(room.x[1], Math.max(room.x[0], s.x)) : Math.min(w, Math.max(0, s.x));
        s.y = room.y ? Math.min(room.y[1], Math.max(room.y[0], s.y)) : Math.min(h, Math.max(0, s.y));
      }
    }
  }
}

function moveSlurpy(m, s, dt) {
  if (s.refill > 0) s.refill = Math.max(0, s.refill - dt);
  if (s.hiccup > 0) {
    s.hiccup = Math.max(0, s.hiccup - dt);
    return;
  }
  const dx = s.tx - s.x;
  const dy = s.ty - s.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, speedOf(s) * dt);
  if (d > 0.001) {
    s.x += (dx / d) * step;
    s.y += (dy / d) * step;
  }
  const { hits, total } = slurpAt(m.page, s.seat, s.x, s.y, mouthOf(s), dt);
  if (s.lunge > 0) s.lunge = Math.max(0, s.lunge - dt);
  if (total > 0) {
    s.drank += total;
    s.tummy += total;
    emit(m, { type: 'slurp', seat: s.seat, hits, total });
    for (const h of hits) if (m.page.counts[h.seat] <= 0) {
      m.slurpies[h.seat].ghost = true;
      emit(m, { type: 'out', seat: h.seat, by: s.seat });
    }
    if (s.tummy >= TUMMY_CAP) {
      s.tummy = 0;
      s.hiccup = HICCUP_SEC;
      s.lunge = 0; 
      emit(m, { type: 'hiccup', seat: s.seat });
    }
  }
}


export function step(m, dt) {
  if (m.phase === 'draw') {
    if (!m.held || m.left <= 0) m.left -= dt; 
    if (m.left <= 0) ringBell(m);
  } else if (m.phase === 'bell') {
    m.left -= dt;
    if (m.left <= 0) startSlurp(m);
  } else if (m.phase === 'slurp') {
    m.lastCounts.set(m.page.counts);
    for (const s of m.slurpies) moveSlurpy(m, s, dt);
    for (let k = 0; k < 6; k++) keepSlurpiesApart(m);
    checkEnd(m);
    if (m.phase === 'slurp') {
      m.left -= dt;
      if (m.left <= 0) finish(m, mostPaint(m.page.counts), 'time');
    }
  }
  const out = m.events;
  m.events = [];
  return out;
}






export function holdClock(m, on) {
  m.held = m.phase === 'draw' && !!on;
  return m.held;
}


export function ringNow(m) {
  if (m.phase === 'draw') m.left = 0;
}
