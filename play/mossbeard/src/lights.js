



import { hash } from './life.js';

const TAU = Math.PI * 2;
const ease = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const at = (kind, x, y, o) => Object.freeze({ kind, x, y, ...o });


export const LIGHTS = Object.freeze({
  wood: [
    at('eyes', 431, 240, { gap: 8, shy: 110 }), 
    
    
    
    at('caps', 494, 409, { r: 1.1, taken: true }),
    at('caps', 488, 414, { r: 0.9 }),
    at('caps', 501, 415, { r: 1 }),
    at('caps', 507, 411, { r: 0.8 }),
    at('caps', 497, 420, { r: 0.75 }),
    at('caps', 513, 419, { r: 0.85 }),
    at('caps', 471, 397, { r: 0.7 }),
    at('caps', 527, 427, { r: 0.65 }),
  ],
  mire: [at('wisp', 905, 196, { reach: 54, shy: 150, near: [840, 110, 985, 250] })],
  
  spire: [at('hush', 392, 292, { rx: 88, ry: 120, foot: 452, h: 236, wide: 480, tall: 821 })],
  
  
  edge: [
    at('woken', 281, 334, { flag: 'stone-root', rx: 24, ry: 34 }),
    at('woken', 328, 314, { flag: 'stone-iron', rx: 15, ry: 32 }),
    at('woken', 356, 288, { flag: 'stone-night', rx: 24, ry: 56 }),
  ],
  title: [at('lamp', 928, 246, { path: [[926, 246], [942, 240], [958, 243], [967, 238], [977, 239]], secs: 46, rest: 20 })],
});


export function eyesAt(e, t, taps = []) {
  const CYCLE = 17;
  const k = Math.floor(t / CYCLE);
  const u = t - k * CYCLE - 3 - hash(k + 5) * 3; 
  const look = 6.5;
  if (u <= 0 || u >= look) return 0;
  let open = ease(u / 1.4) * ease((look - u) / 0.5);
  const blink = 2.8 + hash(k + 9) * 1.6;
  open *= 1 - ease(1 - Math.abs(u - blink) / 0.16);
  return frightened(e, taps, 9) ? 0 : open;
}


export function wokenAt(e, flags, t, still = false) {
  if (!flags?.includes(e.flag)) return 0;
  return still ? 0.85 : 0.82 + 0.14 * Math.sin(t * TAU * WOKEN_RATE + e.x);
}
const WOKEN_RATE = 1 / 6;


export function capAt(e, flags, t, still = false) {
  if (e.taken && flags?.includes('got-glowcap')) return 0;
  return still ? 0.85 : 0.8 + 0.18 * Math.sin(t * TAU * CAP_RATE + e.x * 0.7 + e.y);
}
const CAP_RATE = 1 / 5;


export const frightened = (e, taps, secs) => taps.some((q) => q.age < secs && Math.hypot(q.x - e.x, q.y - e.y) < e.shy);


export function wispAt(e, t, taps = []) {
  let x = e.x + e.reach * (0.7 * Math.sin(t * 0.23) + 0.3 * Math.sin(t * 0.61 + 2));
  let y = e.y + e.reach * (0.45 * Math.sin(t * 0.31 + 1) + 0.15 * Math.sin(t * 1.1));
  for (const q of taps) {
    const d = Math.hypot(x - q.x, y - q.y) || 1;
    if (d > e.shy) continue;
    const go = 46 * ease(q.age / 0.5) * (1 - ease((q.age - 1.5) / 4));
    x += ((x - q.x) / d) * go;
    y += ((y - q.y) / d) * go;
  }
  const [x0, y0, x1, y1] = e.near; 
  x = Math.max(x0, Math.min(x1, x));
  y = Math.max(y0, Math.min(y1, y));
  return { x, y, a: 0.62 + 0.2 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.3) };
}


export function lampAt(e, t) {
  const u = (t % (e.secs + e.rest)) / e.secs;
  if (u >= 1) return null;
  const seg = u * (e.path.length - 1);
  const i = Math.min(e.path.length - 2, Math.floor(seg));
  const f = seg - i;
  const [[ax, ay], [bx, by]] = [e.path[i], e.path[i + 1]];
  const step = Math.abs(Math.sin(t * 2.6)); 
  return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f - step * 1.2, a: ease(u / 0.08) * ease((1 - u) / 0.08) * (0.8 + 0.2 * step) };
}



const FIGURE = Object.freeze([
  [-0.80, 0.46, 0.34, 0.8], [-0.70, 0.44, 0.34, 0.7], [-0.36, 0.86, 0.34, 1], [-0.16, 0.9, 0.42, 0.95], [0.06, 0.8, 0.44, 0.9],
  [0.3, 0.86, 0.46, 0.8], [0.54, 1, 0.4, 0.64], [0.76, 1.14, 0.3, 0.42], [0.92, 1.3, 0.2, 0.3],
]);

export function hushAt(e, t, lean = 0) {
  return FIGURE.map(([v, w, h, thick], i) => {
    const up = (1 - v) / 2; 
    return {
      x: e.x + Math.sin(t * 0.5 + v * 1.4) * 5 * (1.25 - up) - lean * 34 * up ** 1.3,
      y: e.y + v * e.ry + lean * 10 * up,
      rx: e.rx * w * (1 + 0.05 * Math.sin(t * 0.8 + i * 0.5)),
      ry: e.ry * h * 1.15,
      a: (0.72 + 0.16 * lean) * thick,
    };
  });
}





export const HUSH_ART = './assets/npcs/hush.webp';
export const HUSH_SWAY_S = 8;

export function hushPose(e, t, lean = 0, still = false) {
  const sway = still ? 0 : Math.sin((t * TAU) / HUSH_SWAY_S);
  return {
    x: e.x + sway * 4 - lean * 18,
    foot: e.foot,
    h: e.h,
    w: (e.h * e.wide) / e.tall,
    tilt: sway * 0.012 - lean * 0.05,
    a: 0.74 + 0.14 * lean,
  };
}


export const HUSH_HEM = 0.38;
export const hemAlpha = (up) => ease(up / HUSH_HEM);





export function hemFaded(doc, im) {
  if (!im?.complete || !im.naturalWidth) return null;
  const c = doc.createElement('canvas');
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  const x = c.getContext?.('2d');
  if (!x) return null;
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'destination-in';
  const g = x.createLinearGradient(0, c.height, 0, 0);
  for (let i = 0; i <= 8; i++) g.addColorStop((i / 8) * HUSH_HEM, `rgba(0,0,0,${hemAlpha((i / 8) * HUSH_HEM)})`);
  g.addColorStop(1, 'rgba(0,0,0,1)');
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}


export function softDot(doc, rgb, mid = 0.35) {
  const c = doc.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext?.('2d');
  if (!x) return null;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.18, `rgba(${rgb},${mid})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return c;
}

export class Lights {
  constructor(doc) {
    this.lean = 0;
    const dot = (...a) => softDot(doc, ...a);
    this.dots = { amber: dot('255,196,92'), pale: dot('206,255,214'), warm: dot('255,206,120'), green: dot('150,255,120'), grey: dot('74,78,84', 0.75), dark: dot('22,26,34', 0.8) };
    this.doc = doc;
    this.hushFaded = null;
    this.hush = doc.createElement?.('img') ?? null;
    if (this.hush) {
      this.hush.decoding = 'async';
      this.hush.src = HUSH_ART;
    }
  }

  
  drawHush(ctx, k, e, t, look) {
    if (look.gone) return;
    const im = (this.hushFaded ??= hemFaded(this.doc, this.hush));
    if (!im) return;
    if (!look.still) {
      this.lean += ((look.speaking ? 1 : 0) - this.lean) * 0.03;
      
      for (const p of hushAt(e, t, this.lean).slice(-3)) {
        ctx.setTransform(k, 0, 0, k, p.x * k, p.y * k);
        ctx.globalAlpha = Math.min(1, p.a * 0.7);
        ctx.drawImage(this.dots.grey, -p.rx, -p.ry, p.rx * 2, p.ry * 2);
      }
    }
    const p = hushPose(e, t, look.still ? 0 : this.lean, look.still);
    ctx.setTransform(k, 0, 0, k, p.x * k, p.foot * k);
    ctx.rotate(p.tilt);
    ctx.globalAlpha = p.a;
    ctx.drawImage(im, -p.w / 2, -p.h, p.w, p.h);
  }

  
  draw(ctx, k, place, t, look) {
    if (!this.dots.amber) return;
    const put = (im, x, y, rx, ry, a) => {
      if (a <= 0.004) return;
      ctx.setTransform(k, 0, 0, k, x * k, y * k);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(im, -rx, -ry, rx * 2, ry * 2);
    };
    const D = this.dots;
    
    for (const e of LIGHTS[place] ?? []) {
      if (e.kind !== 'woken') continue;
      const a = wokenAt(e, look.flags, t, look.still);
      put(D.warm, e.x, e.y, e.rx * 2.4, e.ry * 1.5, a * 0.5);
      put(D.warm, e.x, e.y - e.ry * 0.2, e.rx * 1.3, e.ry * 0.9, a * 0.55);
      put(D.amber, e.x, e.y - e.ry * 0.25, e.rx * 0.7, e.rx * 0.7, a);
    }
    
    for (const e of LIGHTS[place] ?? []) {
      if (e.kind !== 'caps') continue;
      const a = capAt(e, look.flags, t, look.still);
      
      put(D.green, e.x, e.y, 26 * e.r, 17 * e.r, a * 0.5);
      put(D.green, e.x, e.y, 10 * e.r, 7 * e.r, a * 0.95);
      put(D.pale, e.x, e.y - 0.8, 4 * e.r, 3 * e.r, a);
    }
    if (look.still) {
      for (const e of LIGHTS[place] ?? []) if (e.kind === 'hush') this.drawHush(ctx, k, e, t, look);
      ctx.globalAlpha = 1;
      return;
    }
    for (const e of LIGHTS[place] ?? []) {
      if (e.kind === 'eyes') {
        const o = eyesAt(e, t, look.taps);
        for (const side of [-0.5, 0.5]) {
          put(D.amber, e.x + e.gap * side, e.y, 7, 7 * o, 0.45 * o);
          put(D.amber, e.x + e.gap * side, e.y, 3.4, 2.6 * o, o);
        }
      } else if (e.kind === 'wisp') {
        const w = wispAt(e, t, look.taps);
        put(D.pale, w.x, w.y, 52, 52, w.a * 0.42);
        put(D.pale, w.x, w.y, 13, 14, w.a);
      } else if (e.kind === 'lamp') {
        const l = lampAt(e, t);
        if (!l) continue;
        put(D.warm, l.x, l.y, 13, 13, l.a * 0.5);
        put(D.warm, l.x, l.y, 4, 4, l.a);
      } else if (e.kind === 'hush') {
        this.drawHush(ctx, k, e, t, look);
      }
    }
    ctx.globalAlpha = 1;
  }
}

export const RATES = Object.freeze({ lampBob: 2.6 / Math.PI, wisp: 2.3 / TAU, woken: WOKEN_RATE, caps: CAP_RATE }); 
