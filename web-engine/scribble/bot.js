










import { PIECE_W, PIECE_H } from './layout.js';
import { PAINT, cellCentre } from './paint.js';
import { SLURP_R, aim, gulp, stroke } from './match.js';
import { shapeLines } from './shapes.js';

export const HABITS = Object.freeze(['big', 'small', 'mixed']);
export const LEVELS = Object.freeze({
  gentle: { think: 0.9, wobble: 60 },
  keen: { think: 0.55, wobble: 30 },
  sharp: { think: 0.35, wobble: 10 },
});

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function circle(cx, cy, rad, steps = 18) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
}


const SHAPES = {
  flower(cx, cy, s) {
    const out = [{ pts: [[cx, cy + 10 * s], [cx, cy + 90 * s]], r: 4 + 3 * s, shade: 2 }];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      out.push({ pts: circle(cx + Math.cos(a) * 22 * s, cy + Math.sin(a) * 22 * s, 14 * s, 10), r: 4 + 3 * s, shade: 0 });
    }
    out.push({ pts: circle(cx, cy, 8 * s, 8), r: 6 + 4 * s, shade: 1 });
    return out;
  },
  sun(cx, cy, s) {
    const out = [{ pts: circle(cx, cy, 30 * s), r: 6 + 6 * s, shade: 0 }];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      out.push({ pts: [[cx + Math.cos(a) * 42 * s, cy + Math.sin(a) * 42 * s], [cx + Math.cos(a) * 62 * s, cy + Math.sin(a) * 62 * s]], r: 3 + 3 * s, shade: 1 });
    }
    return out;
  },
  house(cx, cy, s) {
    const w = 60 * s;
    const h = 50 * s;
    return [
      { pts: [[cx - w, cy], [cx + w, cy], [cx + w, cy + h * 2], [cx - w, cy + h * 2], [cx - w, cy]], r: 4 + 4 * s, shade: 0 },
      { pts: [[cx - w - 8 * s, cy], [cx, cy - h], [cx + w + 8 * s, cy]], r: 4 + 4 * s, shade: 1 },
      { pts: [[cx - 10 * s, cy + h * 2], [cx - 10 * s, cy + h], [cx + 10 * s, cy + h], [cx + 10 * s, cy + h * 2]], r: 3 + 2 * s, shade: 2 },
    ];
  },
  squiggle(cx, cy, s, rand) {
    const pts = [];
    let x = cx - 70 * s;
    for (let k = 0; k <= 14; k++) {
      pts.push([x, cy + Math.sin(k * 1.1 + rand() * 0.6) * 30 * s]);
      x += 10 * s;
    }
    return [{ pts, r: 5 + 5 * s, shade: Math.floor(rand() * 3) }];
  },
  dot(cx, cy, s) {
    return [{ pts: [[cx, cy], [cx + 2, cy + 1]], r: 4 + 4 * s, shade: 0 }];
  },
  
  
  dash(cx, cy, s, rand) {
    const a = rand() * Math.PI;
    const h = 28;
    return [{ pts: [[cx - Math.cos(a) * h, cy - Math.sin(a) * h], [cx + Math.cos(a) * h, cy + Math.sin(a) * h]], r: 5, shade: 0 }];
  },
};

const clampPt = ([x, y]) => [Math.min(PIECE_W - 6, Math.max(6, x)), Math.min(PIECE_H - 6, Math.max(6, y))];






function tracePlan(habit, shape) {
  const lines = shapeLines(shape);
  if (!lines.length || habit === 'small') return [];
  const out = [];
  for (const pl of lines) {
    if (habit === 'big') { out.push({ pts: pl.map(clampPt), r: 6, shade: 1 }); continue; }
    
    for (let k = 0; k + 1 < pl.length; k += 5) out.push({ pts: pl.slice(k, k + 4).map(clampPt), r: 5, shade: 1 });
  }
  return out.filter((st) => st.pts.length >= 2);
}


export function drawPlan(habit, seed, shape = null) {
  const rand = rng(seed);
  const pick = (names) => names[Math.floor(rand() * names.length)];
  const out = tracePlan(habit, shape);
  const add = (name, cx, cy, s) => {
    for (const st of SHAPES[name](cx, cy, s, rand)) out.push({ ...st, pts: st.pts.map(clampPt) });
  };
  if (habit === 'big') {
    add(pick(['sun', 'flower', 'house']), PIECE_W * 0.5, PIECE_H * 0.32, 1.6);
    add(pick(['squiggle', 'flower', 'house']), PIECE_W * 0.5, PIECE_H * 0.72, 1.3);
  } else if (habit === 'small') {
    const corners = [[40, 45], [PIECE_W - 40, 50], [45, PIECE_H - 50], [PIECE_W - 45, PIECE_H - 45]];
    for (const [x, y] of corners) add(pick(['flower', 'sun', 'dash', 'dash']), x, y, 0.45);
  } else {
    add(pick(['flower', 'house', 'sun']), PIECE_W * 0.5, PIECE_H * 0.45, 1);
    add('dot', 30, 30, 0.5);
    add(pick(['flower', 'dot']), PIECE_W - 40, PIECE_H - 50, 0.4);
  }
  return out;
}


export function createBot(seat, { habit = 'mixed', level = 'gentle', seed = seat * 7919 + 13, shape = null } = {}) {
  const plan = drawPlan(habit, seed, shape);
  const segs = [];
  for (const st of plan) for (let i = 1; i < st.pts.length; i++) segs.push({ a: st.pts[i - 1], b: st.pts[i], r: st.r, shade: st.shade });
  return { seat, habit, level, segs, next: 0, think: 0, rand: rng(seed ^ 0x9e3779b9) };
}




export const CROWD_R = 4 * SLURP_R;
export const CROWD_K = 2;


export function nearestPaint(m, seat, x, y) {
  let best = null;
  let bestD = Infinity;
  const { page } = m;
  const others = (m.slurpies || []).filter((o) => o && o.seat !== seat && !o.ghost);
  for (let s = 0; s < page.n; s++) {
    if (s === seat || page.counts[s] <= 0) continue;
    const g = page.grids[s];
    for (let i = 0; i < g.length; i++) {
      if (g[i] !== PAINT) continue;
      const c = cellCentre(page, s, i);
      let d = Math.hypot(c.x - x, c.y - y);
      if (d >= bestD) continue;
      for (const o of others) {
        const near = CROWD_R - Math.hypot(c.x - o.x, c.y - o.y);
        if (near > 0) d += CROWD_K * near;
      }
      if (d < bestD) { bestD = d; best = c; }
    }
  }
  return best;
}


export function botTick(m, bot, dt) {
  if (m.phase === 'draw') {
    const spread = m.cfg.drawSec * 0.8;
    const elapsed = m.cfg.drawSec - m.left;
    const due = Math.min(bot.segs.length, Math.ceil((elapsed / spread) * bot.segs.length));
    while (bot.next < due) {
      const sg = bot.segs[bot.next++];
      stroke(m, bot.seat, sg.a[0], sg.a[1], sg.b[0], sg.b[1], sg.r, sg.shade);
    }
    return;
  }
  if (m.phase !== 'slurp') return;
  bot.think -= dt;
  const s = m.slurpies[bot.seat];
  
  
  const arrived = Math.hypot(s.tx - s.x, s.ty - s.y) < 2;
  if (bot.think > 0 && !arrived) return;
  const lv = LEVELS[bot.level] || LEVELS.gentle;
  bot.think = lv.think * (0.8 + bot.rand() * 0.4);
  const t = nearestPaint(m, bot.seat, s.x, s.y);
  if (!t) return;
  aim(m, bot.seat, t.x + (bot.rand() - 0.5) * lv.wobble, t.y + (bot.rand() - 0.5) * lv.wobble);
  
  if (Math.hypot(t.x - s.x, t.y - s.y) < GULP_NEAR) gulp(m, bot.seat);
}


export const GULP_NEAR = 140;


export function botFinishDrawing(m, bot) {
  while (bot.next < bot.segs.length) {
    const sg = bot.segs[bot.next++];
    stroke(m, bot.seat, sg.a[0], sg.a[1], sg.b[0], sg.b[1], sg.r, sg.shade);
  }
}
