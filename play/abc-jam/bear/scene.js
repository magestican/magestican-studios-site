

import { LEG, THICK, even } from './body.js';
import { DOTTED, RATIO } from './letters.js';

export const ALIVE = 2.0; 
const SILENCE = 1.2; 
const STANDS = 2.0; 
export const REPLAY = 1.5; 
const EMPTY = 2.2; 
const BORN = Object.freeze({ shiver: 0.1, fill: 0.45, rise: 0.8, ears: [1.05, 1.2], face: 1.35 });


export function compose(b, life, film = false) {
  const draw = film ? REPLAY : 0;
  const walk = draw + ALIVE;
  const down = walk + life.length;
  const word = down + SILENCE;
  const over = word + STANDS;
  const heavy = (b.mass / 5600) ** 0.3;
  const sounds = [
    ...BORN.ears.map((t, i) => ({ t: draw + t, what: 'pop', rate: (1 + i * 0.12) / heavy, gain: 0.45 })),
    ...life.events.map((e, i) => (e.what === 'step'
      ? { t: walk + e.t, what: 'tap', rate: (0.72 + ((i * 7) % 5) * 0.035 + (e.foot ? 0.08 : 0)) / heavy, gain: 0.3 }
      : { t: walk + e.t, what: 'thud', rate: 1.05 / heavy, gain: 0.35 + 0.65 * e.hard })),
    { t: word, what: 'bear', rate: 1, gain: 1 },
  ];
  return { b, life, lying: lying(b, life), film, draw, walk, down, word, over, end: over + (film ? EMPTY : 0), sounds };
}


export function lying(b, life) {
  const f = life.frames.at(-1);
  const at = b.edge.map(([x, y]) => [x - b.com.x, y - b.com.y]).map(([x, y]) => [f.x + x * Math.cos(f.th) - y * Math.sin(f.th), f.y + x * Math.sin(f.th) + y * Math.cos(f.th)]);
  return { l: Math.min(...at.map((p) => p[0])), r: Math.max(...at.map((p) => p[0])), t: Math.min(...at.map((p) => p[1])), b: b.ground };
}


export function wordAbove(c, W, H, ground, s) {
  const top = ground - (c.b.ground - c.lying.t) * s;
  return { y: top * 0.52, size: Math.min(W * 0.17, H * 0.2, top * 0.62) };
}


export function follow(life) {
  let c = life.frames[0].x;
  return life.frames.map((f, i) => {
    const want = f.x + life.side * (f.on === 'walk' ? 14 : 4);
    c += (want - c) * Math.min(1, 0.045 + i * 0.0001);
    return c;
  });
}

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (p) => { const q = clamp(p); return q * q * (3 - 2 * q); };
const spring = (p) => { const q = clamp(p); return 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2; };


export function moment(c, t) {
  const s = t - c.draw;
  const { frames, fps, fell } = c.life;
  const i = Math.max(0, Math.min(frames.length - 1, Math.round((t - c.walk) * fps)));
  const pose = frames[i];
  const run = t - c.walk;
  const hit = c.life.events.find((e) => e.what === 'hit')?.t ?? fell;
  const mood = run < fell - 0.1 ? 'calm' : run < hit ? 'oh' : run < hit + 0.55 ? 'shut' : 'flat';
  return {
    i, pose, mood,
    drawn: c.film ? clamp(t / (c.draw - 0.15)) : 1,
    shiver: s > BORN.shiver && s < BORN.rise ? Math.sin(((s - BORN.shiver) / (BORN.rise - BORN.shiver)) * Math.PI) : 0,
    fill: ease((s - BORN.fill) / 0.45),
    rise: spring((s - BORN.rise) / 0.4),
    ears: BORN.ears.map((e) => spring((s - e) / 0.28)),
    face: spring((s - BORN.face) / 0.22),
    look: ease((s - 1.55) / 0.2) * c.life.side * (run < fell ? 1 : 1 - ease((run - hit - 0.6) / 0.3)),
    said: t >= c.word && t < c.over ? spring((t - c.word) / 0.25) : 0,
    gone: ease((t - c.over) / 0.35),
    camera: ease((s - BORN.fill) / 0.8),
    steps: c.life.events.filter((e) => e.what === 'step' && e.t <= run),
    since: run - hit,
  };
}


const INK = '#2b1b4a';
const FUR = '#a8602a';
const BELLY = '#efbf80';
const CREAM = '#fff1d6';
const LINE = '#4a2410';
export const FONT = '"Baloo 2", "Arial Rounded MT Bold", "PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", system-ui, sans-serif';

const trace = (strokes, path = new Path2D()) => {
  for (const s of strokes) {
    path.moveTo(...s[0]);
    for (let i = 1; i < s.length - 1; i += 1) path.quadraticCurveTo(...s[i], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2);
    path.lineTo(...s.at(-1));
  }
  return path;
};
const skins = new WeakMap();
function skin(b) {
  if (!skins.has(b)) {
    const belly = new Path2D();
    for (const [x, y] of b.belly) belly.rect(x - b.cell * 0.9, y - b.cell * 0.9, b.cell * 1.8, b.cell * 1.8);
    skins.set(b, { line: trace([...b.strokes, ...b.links]), belly });
  }
  return skins.get(b);
}
const disc = (ctx, x, y, r, f, ry = r) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, r), Math.max(0, ry), 0, 0, 7); ctx.fillStyle = f; ctx.fill(); };


function place(ctx, W, H, ground, cam, clock, bear) {
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W * 0.78, H * 0.12);
  ctx.rotate(clock * 0.025);
  ctx.fillStyle = 'rgba(255, 246, 224, .3)';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (W + H), Math.sin(a) * (W + H));
    ctx.lineTo(Math.cos(a + 0.24) * (W + H), Math.sin(a + 0.24) * (W + H));
    ctx.fill();
  }
  ctx.restore();
  const s = cam.s;
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(0, ground, W, H - ground);
  ctx.fillStyle = INK;
  ctx.fillRect(0, ground - s * 0.9, W, s * 1.8);
  ctx.lineCap = 'round';
  const first = Math.floor(-cam.x / s / 34) - 1;
  for (let i = first; i < first + W / s / 34 + 3; i += 1) {
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
    if (h < 0.3) continue;
    const wx = i * 34 + h * 22;
    const near = bear ? Math.max(0, 1 - Math.abs(wx - bear.x) / 46) * Math.sign(wx - bear.x || 1) : 0;
    const bend = Math.sin(clock * 1.3 + i * 1.7) * 2 + near * 9;
    ctx.strokeStyle = '#1f8a3b';
    ctx.lineWidth = s * 2.2;
    for (const k of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(cam.x + (wx + k * 2.4) * s, ground - s);
      ctx.quadraticCurveTo(cam.x + (wx + k * 3.4) * s, ground - s * 5, cam.x + (wx + k * 5 + bend) * s, ground - s * (k ? 8 : 11) * (1 - Math.abs(near) * 0.3));
      ctx.stroke();
    }
  }
}


export const DOTS = (() => {
  const out = [];
  for (const s of DOTTED) {
    let gone = 0;
    even(s, 0.004).forEach((p, i, all) => {
      if (i) gone += Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]);
      if (i && gone < 0.062) return;
      if (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05)) return;
      gone = 0;
      out.push(p);
    });
  }
  return out;
})();

function dotted(ctx, box, clock, alpha) {
  DOTS.forEach(([x, y], n) => {
    const wave = clock ? Math.max(0, 1 - Math.abs(((clock * 13) % (DOTS.length + 14)) - n) / 5) : 0;
    ctx.globalAlpha = alpha * (0.34 + wave * 0.5);
    disc(ctx, box.x + x * box.h, box.y + y * box.h, box.h * 0.019 * (1 + wave * 0.45), INK);
  });
  ctx.globalAlpha = 1;
}
export const letterBox = (W, H, ground) => {
  const h = Math.min(H * 0.62, (W * 0.62) / RATIO, ground * 0.8);
  return { h, x: (W - h * RATIO) / 2, y: ground - h - ground * 0.07 };
};
export const groundOf = (W, H, film) => H * (film ? 0.7 : 0.86);

function ink(ctx, line, wide) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, colour] of [[THICK + 11, '#fff'], [THICK + 5, LINE], [THICK, FUR]].slice(0, wide)) { ctx.lineWidth = w; ctx.strokeStyle = colour; ctx.stroke(line); }
}

function bear(ctx, c, m, clock) {
  const { b } = c;
  const { line, belly } = skin(b);
  const { pose } = m;
  const f = b.face;
  const lift = sunk(m);
  const squash = m.rise > 0 && m.rise < 1.2 ? (m.rise - 1) * 0.12 : 0;
  
  const world = (px, py) => { const [x, y] = [px - b.com.x, py - b.com.y]; return [pose.x + x * Math.cos(pose.th) - y * Math.sin(pose.th), pose.y + lift + x * Math.sin(pose.th) + y * Math.cos(pose.th)]; };
  const limbs = m.rise > 0.02 ? b.feet.map((q, i) => { const [hx, hy] = world(q.hip.x, q.hip.y); return { hx, hy, x: pose.feet[i].x, y: b.ground - pose.feet[i].up - 4, th: pose.on === 'fall' ? pose.th * pose.loose : 0 }; }) : [];
  const leg = (q, w, colour, pad) => {
    ctx.lineWidth = w; ctx.strokeStyle = colour;
    ctx.beginPath(); ctx.moveTo(q.hx, q.hy); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.th); disc(ctx, c.life.side * 2, 0, 8.5 + pad, colour, 5 + pad); ctx.restore();
  };
  const jitter = m.shiver * 1.6;
  const inBody = (draw) => {
    ctx.save();
    ctx.translate(pose.x + Math.sin(clock * 71) * jitter, pose.y + lift + Math.cos(clock * 83) * jitter * 0.6);
    ctx.rotate(pose.th + Math.sin(clock * 47) * jitter * 0.012);
    ctx.scale(1 - squash, 1 + squash + (m.mood === 'flat' || m.mood === 'calm' ? Math.sin(clock * 2.4) * 0.008 * m.face : 0));
    ctx.translate(-b.com.x, -b.com.y);
    draw();
    ctx.restore();
  };
  const head = f.grown ? f.r * clamp(m.fill * 1.05) : 0;
  const layer = (pad, colour) => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const q of limbs) leg(q, 9 + pad * 2, colour, pad);
    inBody(() => {
      b.ears.forEach((e, i) => { if (m.ears[i] > 0) disc(ctx, e.x, e.y, e.r * m.ears[i] + pad, colour); });
      if (head) disc(ctx, f.x, f.y, head + pad, colour);
      ctx.lineWidth = THICK + pad * 2; ctx.strokeStyle = colour; ctx.stroke(line);
    });
  };
  layer(5.5, '#fff');
  layer(2.5, LINE);
  for (const q of limbs) leg(q, 9, '#7c431b', 0);
  inBody(() => {
    b.ears.forEach((e, i) => { const r = e.r * m.ears[i]; if (r > 0) { disc(ctx, e.x, e.y, r, FUR); disc(ctx, e.x, e.y, r * 0.5, '#f0a88a'); } });
    
    ctx.lineWidth = THICK + 5; ctx.strokeStyle = LINE; ctx.stroke(line);
    if (head) disc(ctx, f.x, f.y, head + 2.5, LINE);
    if (m.fill > 0) {
      ctx.save();
      const top = b.box.b - (b.box.h + 4) * m.fill;
      ctx.beginPath(); ctx.rect(b.box.l - 20, top, b.box.w + 40, b.box.h + 40); ctx.clip();
      ctx.fillStyle = BELLY; ctx.fill(belly);
      ctx.restore();
    }
    ctx.lineWidth = THICK; ctx.strokeStyle = FUR; ctx.stroke(line);
    if (head) disc(ctx, f.x, f.y, head, FUR);
    if (m.face > 0) mug(ctx, f, m, clock);
  });
}

function mug(ctx, f, m, clock) {
  const r = f.r * 0.92;
  ctx.save();
  ctx.translate(f.x + m.look * r * 0.12, f.y);
  ctx.scale(m.face, m.face);
  disc(ctx, 0, r * 0.3, r * 0.52, CREAM, r * 0.4);
  disc(ctx, 0, r * 0.12, r * 0.19, INK, r * 0.14);
  const blink = m.mood === 'flat' ? (m.since % 2.3 < 0.16 ? 0.1 : 1) : clock % 3.1 < 0.11 ? 0.1 : 1;
  const wide = m.mood === 'oh' ? 1.35 : 1;
  for (const s of [-1, 1]) {
    const [x, y] = [s * r * 0.5, -r * 0.22];
    if (m.mood === 'shut') {
      ctx.strokeStyle = INK; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x + s * r * 0.15, y - r * 0.13); ctx.lineTo(x - s * r * 0.1, y); ctx.lineTo(x + s * r * 0.15, y + r * 0.13); ctx.stroke();
      continue;
    }
    disc(ctx, x, y, r * 0.24 * wide, '#fff', r * 0.24 * wide * blink);
    if (blink === 1) { disc(ctx, x + m.look * r * 0.08, y + r * 0.02, r * 0.155, INK); disc(ctx, x + m.look * r * 0.08 - r * 0.05, y - r * 0.05, r * 0.05, '#fff'); }
    else { ctx.strokeStyle = INK; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - r * 0.16, y); ctx.lineTo(x + r * 0.16, y); ctx.stroke(); }
  }
  ctx.strokeStyle = INK; ctx.lineWidth = r * 0.085; ctx.lineCap = 'round';
  ctx.beginPath();
  if (m.mood === 'oh') { disc(ctx, 0, r * 0.45, r * 0.13, INK, r * 0.16); } else if (m.mood === 'calm') {
    ctx.moveTo(-r * 0.2, r * 0.38); ctx.quadraticCurveTo(-r * 0.1, r * 0.52, 0, r * 0.4); ctx.quadraticCurveTo(r * 0.1, r * 0.52, r * 0.2, r * 0.38); ctx.stroke();
  } else { ctx.moveTo(-r * 0.17, r * 0.46); ctx.lineTo(r * 0.17, r * 0.46); ctx.stroke(); }
  ctx.restore();
}


function traces(ctx, c, m) {
  for (const e of m.steps) {
    const f = c.life.frames[Math.min(c.life.frames.length - 1, Math.round(e.t * c.life.fps))]?.feet[e.foot];
    if (f) disc(ctx, f.x, c.b.ground + 5, 5.5, 'rgba(43, 27, 74, .16)', 2.2);
  }
  if (m.since > 0 && m.since < 0.6) {
    const p = m.since / 0.6;
    for (let i = 0; i < 7; i += 1) disc(ctx, m.pose.x + (i - 3) * (13 + p * 11), c.b.ground - 3 - Math.sin(p * Math.PI) * (6 + ((i * 5) % 7)), (6 - Math.abs(i - 3)) * (1 - p), '#fff');
  }
}


export const sunk = (m) => (1 - Math.min(1, m.rise)) * LEG * m.camera;


export function camera(c, W, H, m, from, ground) {
  const { b } = c;
  const s = Math.min(W * 0.4, H * 0.42) / 100;
  c.path ??= follow(c.life);
  const to = { s, x: W / 2 - c.path[m.i] * s, y: ground - b.ground * s };
  const k = m.camera;
  if (!from || k >= 1) return to;
  const at = { s: from.s + (to.s - from.s) * k, x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
  
  at.y -= Math.max(0, at.y + b.ground * at.s - ground) * ease(m.camera / 0.4);
  return at;
}

export function word(ctx, W, y, text, size, colour = INK, fit = 0.9) {
  let px = size;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  do { ctx.font = `800 ${px}px ${FONT}`; px *= 0.95; } while (ctx.measureText(text).width > W * fit && px > 6);
  ctx.fillStyle = colour;
  ctx.fillText(text, W / 2, y);
}


export function filmed(b, W, box) {
  const s = Math.min(box.h / 100, (W * 0.88) / b.box.w);
  return { s, x: W / 2 - ((b.box.l + b.box.r) / 2) * s, y: box.y + box.h - 100 * s };
}


export function paint(ctx, W, H, c, t, clock, { from = null, texts }) {
  const m = moment(c, t);
  const ground = groundOf(W, H, c.film);
  const box = letterBox(W, H, ground);
  const laid = c.film ? filmed(c.b, W, box) : from;
  const cam = camera(c, W, H, m, laid, ground);
  place(ctx, W, H, ground, cam, clock, m.camera > 0.5 && !m.gone ? m.pose : null);
  if (m.camera < 0.3) dotted(ctx, box, 0, 1 - m.camera / 0.3);
  if (m.gone < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - m.gone;
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.s, cam.s);
    if (m.drawn < 1) ink(ctx, trace(upTo(c.b.strokes, m.drawn)), 3);
    else { traces(ctx, c, m); bear(ctx, c, m, clock); }
    ctx.restore();
  }
  if (m.said && !m.gone) { const a = wordAbove(c, W, H, ground, cam.s); word(ctx, W, a.y, texts.bear, a.size * m.said); }
  if (m.gone > 0) {
    dotted(ctx, box, clock, m.gone);
    if (c.film) {
      ctx.globalAlpha = m.gone;
      word(ctx, W, box.y * 0.52, texts.yours, W * 0.1);
      word(ctx, W, ground + (H - ground) * 0.22, texts.address, W * 0.05);
      ctx.globalAlpha = 1;
    }
  }
}


export function upTo(strokes, part) {
  let left = strokes.reduce((n, s) => n + s.length, 0) * part;
  const out = [];
  for (const s of strokes) { if (left < 2) break; out.push(s.slice(0, Math.ceil(left))); left -= s.length; }
  return out;
}


export function paper(ctx, W, H, clock, strokes, still) {
  const ground = groundOf(W, H, false);
  const box = letterBox(W, H, ground);
  place(ctx, W, H, ground, { s: Math.min(W * 0.4, H * 0.42) / 100, x: W / 2 }, clock, null);
  dotted(ctx, box, still ? 0 : clock + 0.001, strokes.length ? 0.55 : 1);
  const s = box.h / 100;
  ctx.save();
  ctx.scale(s, s);
  const good = strokes.filter((q) => q.length > 1).map((q) => q.map(([x, y]) => [x / s, y / s]));
  if (good.length) ink(ctx, trace(good), 3);
  ctx.restore();
  return box;
}
