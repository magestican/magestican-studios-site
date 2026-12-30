





import { whiteOf } from '../sim/home.js';
import { VOICE_SECONDS } from '../voiceLength.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


export function spotOf(colony, found) {
  if (!found) return null;
  const { home } = colony;
  if (found.at) return found.at;
  if (found.leaf) { const l = colony.leaves.find((o) => o.id === found.leaf); return l ? { x: l.x, y: 2.4, z: l.y, size: 3 } : null; }
  if (found.room) { const r = home.rooms.find((o) => o.id === found.room); return r?.kind === 'garden' ? whiteOf(r) : r ? { x: r.x, y: r.y + r.h * 0.45, z: 0, size: Math.max(2.2, Math.min(r.hw, r.h) * 0.8) } : null; }
  if (found.mouth !== undefined) { const m = home.mouths[found.mouth]; return m ? { x: m.x, y: 0.8, z: 0, size: 3 } : null; }
  return null;
}
export const UP = -80, DOWN = 40; 

export function armTo(from, to) {
  let d = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  if (d > 135) d -= 360; 
  return clamp(d, UP, DOWN);
}
const shoulderOf = (b) => ({ x: b.x + ((SHOULDER[0] - FIGURE[0]) * b.width) / FIGURE[2], y: b.y + ((SHOULDER[1] - FIGURE[1]) * b.width) / FIGURE[2] });

export function pointing(b, to) {
  const s = shoulderOf(b), angle = armTo(s, to), a = (angle * Math.PI) / 180, long = ((ARM.w - ARM.pivot[0]) * b.width) / FIGURE[2];
  const on = (k) => ({ x: s.x + long * k * Math.cos(a), y: s.y + long * k * Math.sin(a) });
  return { angle, tip: on(1), next: [1, 1.1, 1.2, 1.3].map(on) };
}

export const means = ({ next }, b) => next.some((p) => p.x > b.x && p.x < b.x + b.width && p.y > b.y && p.y < b.y + b.height);


export const FIGURE = [180, 88, 476, 928], STAGE = [150, 60, 930, 956], SHOULDER = [545, 640];
export const ARM = { w: 584, h: 130, pivot: [56, 60] }; 
export const SHEET = { cell: [246, 440], figure: [13.75, 13.75, 218.167, 425.333], cols: 8, clips: { idle: { frames: 32, fps: 8 }, talk: { frames: 16, fps: 10 } } };
const K = SHEET.figure[2] / FIGURE[2]; 
const HANGS = 70, FADE = 0.16; 


export function reach(now, goal, dt, still = false) {
  if (still) return { out: goal === null ? 0 : 1, angle: goal ?? HANGS };
  const down = goal === null, angle = now.angle + ((down ? HANGS : goal) - now.angle) * Math.min(1, dt * 7);
  const step = dt / FADE, near = down && angle < HANGS - 25; 
  return { angle, out: clamp(now.out + (down ? (near ? 0 : -step) : step), 0, 1) };
}


export const talks = (line, speech, left) => !!line && (speech === 'on' || (speech === 'off' && left > 0));


export const kept = (text) => text.replace(/^[^.!?]{1,12}[.!?] /, (m) => `${m.slice(0, -1).replaceAll(' ', '\u00a0')} `);

function words(say, line) {
  say.classList.toggle('asks', !!line.seek);
  if (!line.seek) { say.textContent = kept(line.text); return; }
  const sign = document.createElement('i'), text = document.createElement('span');
  sign.style.setProperty('--icon', `var(--ui-find_${line.seek})`); text.textContent = kept(line.text);
  if (line.seek === 'mine') { sign.append(document.createElement('b')); } 
  say.replaceChildren(sign, text);
}


export class Twig {
  constructor(figure, say, boxOf, base = 'assets/look/twig/') {
    Object.assign(this, { figure, say, boxOf, said: 0, talk: 0, arm: { out: 0, angle: HANGS }, clip: 'idle', at: 0, drawn: '' });
    this.still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(STAGE[2] * K); canvas.height = Math.round(STAGE[3] * K);
    const pc = (v, of) => `${(100 * v) / of}%`;
    Object.assign(canvas.style, { left: pc(STAGE[0] - FIGURE[0], FIGURE[2]), top: pc(STAGE[1] - FIGURE[1], FIGURE[3]), width: pc(STAGE[2], FIGURE[2]), height: pc(STAGE[3], FIGURE[3]) });
    figure.append(canvas);
    this.pen = canvas.getContext('2d');
    this.art = Object.fromEntries(['rest-idle', 'rest-talk', 'point-idle', 'point-talk', 'arm'].map((n) => { const i = new Image(); i.decoding = 'async'; i.src = `${base}${n}.webp`; return [n, i]; }));
  }
  
  show(line, to, dt, speech = 'off') {
    if ((line?.said ?? 0) !== this.said) {
      this.said = line?.said ?? 0;
      this.say.hidden = !line;
      if (line) { words(this.say, line); this.talk = VOICE_SECONDS[line.id] ?? 2; this.say.classList.remove('new'); void this.say.offsetWidth; this.say.classList.add('new'); }
    }
    this.talk = line ? this.talk - dt : 0;
    const clip = talks(line, speech, this.talk) ? 'talk' : 'idle', still = !!this.still?.matches;
    if (clip !== this.clip) { this.clip = clip; this.at = 0; this.figure.classList.toggle('talks', clip === 'talk'); }
    this.at += dt;
    let goal = null;
    if (line && to) goal = pointing(this.boxOf(this.figure), to).angle;
    this.arm = reach(this.arm, goal, dt, still);
    this.draw(still ? 0 : Math.floor(this.at * SHEET.clips[clip].fps) % SHEET.clips[clip].frames, still ? 'idle' : clip);
  }
  draw(frame, clip) {
    const { out, angle } = this.arm, a = this.art, need = [out < 1 && a[`rest-${clip}`], out > 0 && a[`point-${clip}`], out > 0 && a.arm].filter(Boolean);
    const now = `${clip} ${frame} ${out.toFixed(2)} ${out > 0 ? angle.toFixed(1) : ''}`;
    if (now === this.drawn || !need.every((i) => i.complete && i.naturalWidth)) return;
    this.drawn = now;
    const p = this.pen, [w, h] = SHEET.cell, x = (FIGURE[0] - STAGE[0]) * K - SHEET.figure[0], y = (FIGURE[1] - STAGE[1]) * K - SHEET.figure[1];
    const body = (sheet) => p.drawImage(sheet, (frame % SHEET.cols) * w, Math.floor(frame / SHEET.cols) * h, w, h, x, y, w, h);
    p.clearRect(0, 0, p.canvas.width, p.canvas.height);
    if (out > 0) { 
      p.save(); p.globalAlpha = out;
      p.translate((SHOULDER[0] - STAGE[0]) * K, (SHOULDER[1] - STAGE[1]) * K); p.rotate((angle * Math.PI) / 180);
      p.drawImage(a.arm, -ARM.pivot[0] * K, -ARM.pivot[1] * K, ARM.w * K, ARM.h * K);
      p.restore(); body(a[`point-${clip}`]);
    }
    if (out < 1) { p.globalAlpha = 1 - out; body(a[`rest-${clip}`]); p.globalAlpha = 1; }
  }
}
