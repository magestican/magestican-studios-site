

import { WARM } from './ink.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const BEHIND = 16, SMALL = .9;                                       

export const behind = (x, foot, px = x, py = foot) => [x + (px - x) * SMALL, foot - BEHIND - (foot - py) * SMALL];

export const looks = (x, him) => clamp((him - x) / 60, -1, 1);

export const mirror = i => { const flip = p => p.map(([x, y]) => [-x, y]), m = Object.create(i); m.path = (p, ...o) => i.path(flip(p), ...o); m.fill = (p, ...o) => i.fill(flip(p), ...o); m.dot = (x, ...o) => i.dot(-x, ...o); return m; };


export function seen(s, talk = 0) {
  const side = s < 0 ? 'left' : 'right', r = clamp((Math.abs(s) - .3) / .3), t = clamp(talk), out = [];
  const add = (view, a) => { if (a <= .02) return; if (t < .98) out.push([view, 'quiet', a]); if (t > .02) out.push([view, 'speak', a * (t < .98 ? t : 1)]); };
  if (r < .98) add('front', 1); add(side, r < .98 ? r : 1); return out;
}


export function card({ tall, size: [W, H] }, [sx, sy, w, h, fx, fy], x, y, high, breath = 0, sill = Infinity, within = [-Infinity, Infinity]) {
  const k = high / tall, up = 1 + .006 * breath, top = y - fy * k * up, all = h * k * up, part = clamp((sill - top) / all);
  const wide = w * k, left = x - fx * k, a = clamp((within[0] - left) / wide), b = Math.max(a, clamp((within[1] - left) / wide)); return [[left + a * wide, top, wide * (b - a), all * part], [(sx + a * w) / W, sy / H, w * (b - a) / W, h / H * part]];
}

export const side = (p, view, how) => { const v = p[view] || p.front || p.right; return v[how] || v.quiet; };

export const HIGH = 221;

export const twin = (n, a) => {
  if (n === 'arm' || n === 'shoulder') return n + a[0]; if (n === 'strap') return a[0] ? 'straploose' : n;
  if (n === 'serpent') return a[0] < 0 ? 'serpentl' : 'serpentr'; if (n === 'beech') return a[0] ? 'beechup' : n; if (n === 'bundle') return `bundle${'abcd'[(a[0] || 1) - 1]}`;
  if (n === 'coat') return a[0] === '#c8703a' ? 'coatrust' : a[0] === WARM ? 'coatwarm' : n; return n === 'face' && a[0] === '#ff5a4a' ? 'facered' : n;
};


export function crowd({ ink, put, him, rect, show, sheet = () => null, time = () => 0 }) {
  const turns = new Map(), says = new Map(), ease = (m, id, to, k) => { const v = m.has(id) ? m.get(id) + (to - m.get(id)) * k : to; m.set(id, v); return v; };
  const dark = (X, Y, k, a) => { for (const w of [46, 34, 22]) rect?.('#04060c', X - w * k, Y - 2, 2 * w * k, 6, .34 * a); };
  const paint = (who, X, Y, s, talk, k, alpha, n, sill, within) => {
    const all = sheet(), p = all?.who[who]; if (!p) return false;
    for (const [view, how, a] of seen(s, talk)) { const [box, cut] = card(all, side(p, view, how), X, Y, HIGH * k, Math.sin(time() * 1.5 + n), sill, within); show(box, cut, a * alpha); } return true;
  };
  const thing = (who, X, Y, { k = 1, turn = 0, alpha = 1, view = 'front', flip = false } = {}) => {
    const all = sheet(), p = all?.who[who]; if (!p) return false; const [box, cut] = card(all, side(p, view, 'quiet'), X, Y, HIGH * k); if (flip) { box[0] = 2 * X - box[0] - box[2]; cut[0] += cut[2]; cut[2] = -cut[2]; } show(box, cut, alpha, [X, Y, turn]); return true;
  };
  return {
    of: draw => [ink(draw), ink(i => draw(mirror(i)))],
    

    stand([right, left], x, foot, { turn = 0, alpha = 1, k = 1, id = x, look = looks(x, him.x), ground = true, who = null, says: talk = false } = {}) {
      const s = ease(turns, id, look, .14), t = ease(says, id, talk ? 1 : 0, .12), [X, Y] = behind(x, foot); if (ground) dark(X, Y, k, alpha);
      if (who && paint(who, X, Y, s, t, k * SMALL, alpha, x)) return;
      const r = clamp(.5 + s * .9); for (const [g, a] of [[right, r], [left, 1 - r]]) if (a > .02) put(g, X, Y, { k: k * SMALL, turn, alpha: alpha * a });
    },
    
    thing,
    
    solid: (who, X, Y, o) => !!sheet()?.solid?.includes(who) && thing(who, X, Y, o),
    
    has: who => !!sheet()?.who[who],
    

    lay: (who, X, Y, { look = looks(X, him.x), k = 1, alpha = 1, says: talk = 0, id = X, sill, within } = {}) => paint(who, X, Y, ease(turns, `lay${id}`, look, .1), ease(says, `lay${id}`, talk ? 1 : 0, .1), k * SMALL, alpha, X, sill, within),
  };
}
