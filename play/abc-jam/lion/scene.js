

import { GLYPHS } from './glyphs.js';
import { readLetter, sentence } from './reading.js';

export const LION = '../assets/icons/abc-jam/svg/sticker/lion.svg';
export const COLOURS = Object.freeze(['#e0304f', '#c2540a', '#7a5a00', '#237a00', '#0074a8', '#6a45f0', '#b51fd0', '#d12a60',
  '#00806a', '#1f6fc0', '#b8520a', '#8440a5', '#cc2c74']);
export const colourOf = (ch) => COLOURS[(ch.toUpperCase().charCodeAt(0) - 65) % COLOURS.length];

const LOOSE = 0.9; 
const TURN = 0.36; 
const READ = 1.0; 
const TAIL = 2.6; 
const ASK = 1.2;
const ASK_FILM = 3.2; 
export const PRESS = 0.16;
const COME = 0.45; 


export function timeline(durs, next = []) {
  const singAt = LOOSE + durs.length * TURN + READ;
  const words = [];
  let t = singAt;
  for (const d of durs) { words.push(t); t += Math.max(0.52, d + 0.08); }
  const ask = t + TAIL - ASK;
  return { turns: durs.map((_, i) => LOOSE + i * TURN), words, singAt, sung: t, ask, next, loose: next.map((_, i) => ask + 0.2 + i * 0.4), end: ask + (next.length ? ASK_FILM : ASK) };
}

const ease = (p) => { const q = Math.min(1, Math.max(0, p)); return 1 - (1 - q) ** 3; };
const hop = (since) => (since >= 0 && since < 0.4 ? Math.sin((since / 0.4) * Math.PI) : 0);

const LONGEST = 4.3; 

export function row(chars) {
  const wide = chars.map((ch) => GLYPHS[ch][0] / 100);
  const n = chars.length;
  const all = wide.reduce((a, b) => a + b, 0) + 0.26 * (n - 1);
  if (all > LONGEST) return { w: LONGEST, x: wide.map((_, i) => (i - (n - 1) / 2) * ((LONGEST - 1.1) / (n - 1))) };
  let at = -all / 2;
  return { w: all, x: wide.map((w) => { const x = at + w / 2; at += w + 0.26; return x; }) };
}


export function stateAt(letters, tl, t) {
  const said = tl.words.filter((w) => t >= w).length;
  const start = row(letters.map((l) => l.ch));
  const mid = box(letters);
  const asks = t > tl.ask;
  const film = asks && tl.next.length > 0;
  return {
    letters: letters.map((l, i) => {
      const p = ease((t - LOOSE - i * TURN) / TURN);
      const x = mid.x + start.x[i];
      const turn = (((l.turn + 1) % 4) + 4) % 4 - 1; 
      return { ch: l.ch, x: x + (l.x - x) * p, y: mid.y + (l.y - mid.y) * p, turn: turn * p, hop: hop(t - tl.words[i]) };
    }),
    lion: said ? hop(t - tl.words[said - 1]) : 0,
    said,
    aside: film ? ease((t - tl.ask) / COME) : 0, 
    loose: tl.next.map((ch, i) => ({ ch, x: (i ? 1 : -1) * (0.68 + 3 * (1 - ease((t - tl.loose[i]) / COME))), y: 0, turn: 0, hop: 0 }))
      .filter((_, i) => t >= tl.loose[i]),
    zh: film ? '下一句，他会唱什么？' : '', 
    text: film ? 'What do I sing next?' : asks ? 'More letters!' : said ? sentence(letters.map((l) => l.ch), said) : 'Ooh, letters!',
  };
}

export function sizeOf(l) {
  const [w, h] = GLYPHS[l.ch];
  return Math.round(l.turn) % 2 ? [h / 100, w / 100] : [w / 100, h / 100];
}


export function box(letters) {
  if (!letters.length) return { x: 0, y: 0, w: 1, h: 1 };
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of letters) {
    const [w, h] = sizeOf(l);
    x0 = Math.min(x0, l.x - w / 2); x1 = Math.max(x1, l.x + w / 2);
    y0 = Math.min(y0, l.y - h / 2); y1 = Math.max(y1, l.y + h / 2);
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}


export function frame(letters, W, H) {
  const b = box(letters);
  const loose = row(letters.map((l) => l.ch)).w;
  const unit = Math.min(W * 0.34, (W * 0.88) / Math.max(b.w, loose), (H * 0.54) / b.h);
  return { unit, cx: W / 2 - b.x * unit, cy: H * 0.335 - b.y * unit };
}


export function closing(s, view, W, H) {
  const b = box(s.letters);
  const unit = Math.min(view.unit, (H * 0.21) / b.h, (W * 0.7) / b.w);
  const to = { unit, cx: W / 2 - b.x * unit, cy: H * 0.17 - b.y * unit };
  const mix = (k) => view[k] + (to[k] - view[k]) * s.aside;
  return { pile: { unit: mix('unit'), cx: mix('cx'), cy: mix('cy') }, loose: { unit: W * 0.3, cx: W / 2, cy: H * 0.5 } };
}

const paths = new Map();
const outline = (ch) => { if (!paths.has(ch)) paths.set(ch, new Path2D(GLYPHS[ch][2])); return paths.get(ch); };
const FONT = '"Baloo 2", "Arial Rounded MT Bold", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';


export function draw(ctx, W, H, s, view, pics, clock = 0) {
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 0, W, H);
  
  ctx.save();
  ctx.translate(W * 0.2, H * 0.85);
  ctx.rotate(clock * 0.03);
  ctx.fillStyle = 'rgba(255, 246, 224, .3)';
  const far = W + H;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * far, Math.sin(a) * far);
    ctx.lineTo(Math.cos(a + 0.24) * far, Math.sin(a + 0.24) * far);
    ctx.fill();
  }
  ctx.restore();

  const at = s.aside ? closing(s, view, W, H) : { pile: view };
  s.letters.forEach((l, i) => drawLetter(ctx, l, at.pile, clock, i));
  
  s.loose?.forEach((l, i) => drawLetter(ctx, { ...l, turn: Math.sin(clock * 2.6 + i * 1.9) * 0.07 }, at.loose, clock, i + 5));
  drawLion(ctx, W, H, s, view, pics, clock);
}

function drawLetter(ctx, l, view, clock, i) {
  const [w, h] = GLYPHS[l.ch];
  
  const k = (view.unit / 100) * (1 - l.hop * PRESS);
  ctx.save();
  ctx.translate(view.cx + l.x * view.unit, view.cy + (l.y + Math.sin(clock * 1.6 + i) * 0.008) * view.unit);
  ctx.rotate((l.turn * Math.PI) / 2);
  ctx.scale(k, k);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = colourOf(l.ch);
  ctx.fill(outline(l.ch));
  ctx.restore();
}

function drawLion(ctx, W, H, s, view, pics, clock) {
  const foot = view.foot ? H * 0.075 : 0;
  const size = Math.min(W * 0.27, H * 0.31);
  const pad = Math.min(W * 0.04, 40);
  const y = H - foot - pad - size / 2;
  const lion = pics.get(LION);
  if (lion) {
    const k = (1 + Math.sin(clock * 2.1) * 0.014) * (1 + s.lion * 0.06);
    ctx.save();
    ctx.translate(pad + size / 2, y - s.lion * size * 0.13);
    ctx.rotate(Math.sin(clock * 0.9) * 0.03);
    ctx.scale(k, k);
    ctx.drawImage(lion, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  
  const x = pad + size + size * 0.17;
  const w = Math.min(W - x - pad, size * 4.4);
  const h = size * 0.98;
  const top = y - h / 2;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.roundRect(x, top, w, h, h * 0.2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 1, y - h * 0.1); ctx.lineTo(x - size * 0.13, y + h * 0.06); ctx.lineTo(x + 1, y + h * 0.16); ctx.fill();
  const inner = w - h * 0.3;
  const icons = s.zh ? [] : s.letters.slice(0, s.said);
  if (icons.length) {
    const ico = Math.min(h * 0.44, inner / icons.length);
    icons.forEach((l, i) => {
      const img = pics.get(readLetter(l.ch).pic);
      const big = ico * (1 + l.hop * 0.18);
      if (img) ctx.drawImage(img, x + h * 0.15 + ico * (i + 0.5) - big / 2, top + h * 0.31 - big / 2, big, big);
    });
  }
  ctx.fillStyle = '#2b1b4a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (s.zh) {
    wrap(ctx, s.text, inner, h * 0.4, h * 0.25, x + h * 0.17, top + h * 0.32);
    wrap(ctx, s.zh, inner, h * 0.4, h * 0.25, x + h * 0.17, top + h * 0.68);
  } else wrap(ctx, s.text, inner, icons.length ? h * 0.42 : h * 0.7, h * 0.27, x + h * 0.17, icons.length ? top + h * 0.75 : y);
  if (view.foot) {
    ctx.fillRect(0, H - foot, W, foot);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    let px = foot * 0.4;
    do { ctx.font = `600 ${px}px ${FONT}`; px *= 0.94; } while (ctx.measureText(view.foot).width > W * 0.92 && px > 6);
    ctx.fillText(view.foot, W / 2, H - foot / 2);
  }
}


function wrap(ctx, text, w, h, size, x, mid) {
  for (let px = size; px > 5; px *= 0.92) {
    ctx.font = `800 ${px}px ${FONT}`;
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > w) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    if (lines.length * px * 1.1 > h || lines.some((l) => ctx.measureText(l).width > w)) continue;
    lines.forEach((l, i) => ctx.fillText(l, x, mid + (i - (lines.length - 1) / 2) * px * 1.1));
    return;
  }
}
