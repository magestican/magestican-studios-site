




import { createTug } from '../../../web-engine/scribble/tug.js';
import { BRISTLES } from './bristles.js';
import { seedDoodles } from './doodles.js';
import { SLURPY_FRAME } from './slurpies12.js';

const PAPER = '#fffdf6';
const LINE = 11;
const MAX_BITS = 40;

export const COOL = Object.freeze([0, 2, 6, 4]); 
export const WARM = Object.freeze([1, 5, 7, 3]); 
export const SLURPY_R = 33; 
export const FULL_GROW = 0.022; 
export const LEAN = 0.2;
export const TUG_SEATS = Object.freeze([0, 1]); 

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


export const unitFor = (w, h) => clamp(Math.min(w, h) / 390, 1, 1.5);


export const nearHalf = (x, y, w, h, top) => (h - top >= w ? y > (h + top) / 2 : x < w / 2);


export function stance(home, tall) {
  if (tall) return { flip: false, tilt: home === 0 ? -0.45 : 0.5 };
  return { flip: home === 1, tilt: -0.12 };
}

export function createMineMode({ w, h, top = 0, reduced = false, cue = () => {}, random = Math.random }) {
  const u = unitFor(w, h);
  let W = w, H = h, T = top, t = 0, touched = false, nudge = 1.2;
  const tug = createTug({ w, h, unit: u, top, reduced, random });
  const turn = { cool: 0, warm: 0 };
  const lean = [0, 0];
  const bits = []; 

  function colourAt(x, y) {
    const near = nearHalf(x, y, W, H, T);
    const seats = near ? COOL : WARM;
    const k = near ? turn.cool++ : turn.warm++;
    return seats[k % seats.length];
  }

  const tall = () => H - T >= W;
  
  const rooms = tug.homes.map((s) => ({ x: s.x - 110 * u, y: s.y - 95 * u, w: 220 * u, h: 190 * u }));
  const seeds = seedDoodles(w, h, [...rooms, { x: 0, y: 0, w, h: T + 64 }]);
  for (const s of seeds.slice(0, 2)) {
    
    tug.add(s.lines.map((l) => l.map(([x, y]) => [s.x + (x - s.x) * 1.5, s.y + (y - s.y) * 1.5])), colourAt(s.x, s.y));
  }

  function spray(x, y, colour, n, { to = null, speed = 160, life = 0.6 } = {}) {
    if (reduced) return;
    for (let i = 0; i < n && bits.length < MAX_BITS; i++) {
      const a = random() * Math.PI * 2, v = speed * (0.4 + 0.6 * random()) * u;
      bits.push({ x, y, x0: x, y0: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (2.5 + 3 * random()) * u, colour, t: 0, life: life * (0.7 + 0.5 * random()), to });
    }
  }

  function step(dt) {
    t += dt;
    if (!touched && !reduced && (nudge -= dt) <= 0 && tug.figures.length) {
      nudge = 2.4;
      const f = tug.figures[Math.floor(random() * tug.figures.length)];
      if (!f.gulp && !f.grips.size) { const a = random() * Math.PI * 2; tug.poke(f, Math.cos(a), Math.sin(a)); }
    }
    for (const e of tug.step(dt)) {
      cue(e);
      if (e.type === 'gulp') spray(e.x, e.y, e.colour, 9, { to: tug.homes[e.home], life: 0.55 });
      if (e.type === 'hiccup') spray(tug.homes[e.home].x, tug.homes[e.home].y, TUG_SEATS[e.home], 16, { speed: 320 });
      if (e.type === 'slip') spray(e.x, e.y, e.colour, 6, { speed: 200, life: 0.35 });
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += dt;
      if (b.t >= b.life) { bits.splice(i, 1); continue; }
      const k = b.t / b.life;
      if (b.to) { 
        const kk = k * k, out = Math.sin(k * Math.PI) * 0.25;
        b.x = b.x0 + (b.to.x - b.x0) * kk + b.vx * out; b.y = b.y0 + (b.to.y - b.y0) * kk + b.vy * out;
      } else { b.vx *= Math.exp(-3 * dt); b.vy = b.vy * Math.exp(-3 * dt) + 260 * u * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    }
    
    tug.homes.forEach((s, i) => {
      let best = null, bd = Infinity;
      for (const f of tug.figures) { const d = Math.hypot(f.ox - s.x, f.oy - s.y); if (!f.gulp && d < bd) { bd = d; best = f; } }
      let want = 0;
      if (best) {
        const st = stance(i, tall());
        let a = Math.atan2(best.oy - s.y, st.flip ? s.x - best.ox : best.ox - s.x) - st.tilt;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        want = clamp(a, -LEAN, LEAN);
      }
      lean[i] += (want - lean[i]) * (1 - Math.exp(-5 * dt));
    });
  }

  

  function trace(ctx, pts, dx, dy, shake) {
    ctx.beginPath();
    const at = (i) => {
      const p = pts[i];
      return shake ? [p.x + dx + Math.sin(t * 70 + i * 1.7) * shake, p.y + dy + Math.cos(t * 83 + i * 2.1) * shake] : [p.x + dx, p.y + dy];
    };
    let [px, py] = at(0);
    ctx.moveTo(px, py);
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = at(i);
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x; py = y;
    }
    ctx.lineTo(px + 0.01, py);
    ctx.stroke();
  }

  function drawFigure(ctx, strokes, { lift = 0, thin = 0, shake = 0 }) {
    const width = LINE * u * (1 - 0.4 * thin);
    ctx.lineWidth = width;
    ctx.strokeStyle = `rgba(58,42,28,${0.13 + 0.07 * lift})`;
    for (const s of strokes) trace(ctx, s.pts, (1 + 4 * lift) * u, (3 + 9 * lift) * u, shake);
    for (const s of strokes) {
      const [main, , light] = BRISTLES[s.colour].shades;
      ctx.lineWidth = width;
      ctx.strokeStyle = main;
      trace(ctx, s.pts, 0, 0, shake);
      ctx.lineWidth = width * 0.24; 
      ctx.strokeStyle = light;
      trace(ctx, s.pts, -width * 0.16, -width * 0.2, shake);
    }
  }

  function drawPaper(ctx) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    
    tug.homes.forEach((s, i) => {
      const r = 190 * u;
      const g = ctx.createRadialGradient(s.hx, s.hy, 10, s.hx, s.hy, r);
      const c = BRISTLES[TUG_SEATS[i]].shades[2];
      g.addColorStop(0, `${c}88`);
      g.addColorStop(1, `${c}00`);
      ctx.fillStyle = g;
      ctx.fillRect(s.hx - r, s.hy - r, r * 2, r * 2);
    });
  }

  
  
  function drawBelly(ctx, s, i) {
    s.belly.forEach((f, n) => {
      const x = tall() ? s.hx + (40 + n * 19) * u : s.hx + (i ? 1 : -1) * 22 * u;
      const y = tall() ? s.hy + (i ? -24 : 26) * u : s.hy + (98 + n * 21) * u;
      const r = 8 * u, [main, dark, light] = BRISTLES[f.strokes[0].colour].shades;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = main;
      ctx.fill();
      ctx.lineWidth = 1.5 * u;
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.beginPath(); 
      ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = light;
      ctx.fill();
    });
  }

  function drawSlurpy(ctx, s, i, art, drawFrame) {
    const st = stance(i, tall());
    const away = Math.hypot(s.x - s.hx, s.y - s.hy) > 6 * u;
    const full = s.belly.length;
    const R = SLURPY_R * u * (1 + FULL_GROW * full);
    const breath = reduced ? 0 : Math.sin(t * 2.1 + i * 1.9) * 0.025;
    
    const wobble = reduced ? 0 : (full >= 4 ? Math.sin(t * 17) * 0.05 : 0) + (away ? Math.sin(t * 11) * 0.09 : 0);
    const hop = Math.sin(Math.min(1, s.hop) * Math.PI) * 16 * u;
    ctx.save();
    ctx.translate(s.x, s.y - hop);
    if (st.flip) ctx.scale(-1, 1);
    ctx.rotate(st.tilt + lean[i] + wobble);
    ctx.scale(1 + breath, 1 - breath);
    const k = R / SLURPY_FRAME.bodyR;
    if (art) drawFrame(art, -SLURPY_FRAME.tip[0] * k, -SLURPY_FRAME.tip[1] * k, k);
    else { 
      const [main, dark] = BRISTLES[TUG_SEATS[i]].shades;
      ctx.lineCap = 'round';
      ctx.lineWidth = R * 0.4;
      ctx.strokeStyle = dark;
      ctx.beginPath(); ctx.moveTo(-R * 1.4, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = main;
      ctx.beginPath(); ctx.arc(-R * 1.4, 0, R, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  
  function draw(ctx, art, drawFrame) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawPaper(ctx);
    tug.homes.forEach((s, i) => drawBelly(ctx, s, i));
    const limit = 0.2 * Math.max(W, H);
    for (const f of tug.figures) {
      drawFigure(ctx, f.strokes, {
        lift: f.grips.size ? 1 : 0,
        thin: clamp(tug.stretch(f) / (limit * 2), 0, 1),
        shake: reduced ? 0 : f.strain * 2.6 * u,
      });
    }
    for (const d of tug.drawing.values()) drawFigure(ctx, [{ colour: d.colour, pts: d.raw.map(([x, y]) => ({ x, y })) }], {});
    for (const b of bits) {
      ctx.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2.5);
      ctx.fillStyle = BRISTLES[b.colour].shades[0];
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    tug.homes.forEach((s, i) => drawSlurpy(ctx, s, i, art?.get(TUG_SEATS[i]), drawFrame));
    ctx.restore();
  }

  return {
    tug,
    step,
    draw,
    bits,
    down(id, x, y) {
      touched = true;
      
      const near = nearHalf(x, y, W, H, T), was = { ...turn };
      if (tug.down(id, x, y, colourAt(x, y)) !== 'draw') turn[near ? 'cool' : 'warm'] = was[near ? 'cool' : 'warm'];
    },
    move: (id, x, y) => tug.move(id, x, y),
    up: (id) => tug.up(id),
    resize(w2, h2, top2) {
      if (w2 === W && h2 === H && top2 === T) return;
      W = w2; H = h2; T = top2;
      tug.resize(w2, h2, top2);
    },
  };
}
