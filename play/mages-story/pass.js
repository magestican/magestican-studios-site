





const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);
const PAGES = ['pause', 'tower', 'trade'], GROUND = ['room', 'floor'];

export const LONG = { through: .5, on: .5, over: .3, plain: .5, still: .2 };

export function wayOf(from, to, moving = true) {
  if (!moving) return 'still';
  if (from === 'pause' && to === 'title') return 'plain';
  if (PAGES.includes(from) || PAGES.includes(to)) return 'over';
  if (GROUND.includes(from) && GROUND.includes(to)) return 'on';
  if (to === 'opening' && from !== 'waking' || from === 'opening' || GROUND.includes(from) && to === 'hall') return 'through';
  return 'plain';
}


export const walks = way => way === 'on' || way === 'through';




export function pass(way, t, { W = 390, pace = 0, from = null, to = null, lit = 0, mouth = [W / 2, 300] } = {}) {
  t = clamp(t); const left = 1 - t, r = { old: { alpha: 1, zoom: 1, x: 0, y: 0, front: Infinity, edge: 0 }, now: { x: 0, y: 0 }, him: [0, 0], light: { much: 0, x: mouth[0], y: mouth[1] } };
  if (way === 'on') {
    const a = from || to || [0, 0], b = to || a, dx = a[0] - b[0], dy = a[1] - b[1];
    r.him = [dx * left, dy * left]; r.now = { x: pace * left, y: dy * left }; r.old.x = -pace * t; r.old.y = -dy * t;      
    const both = Math.max(0, W - pace);                                                                                    
    r.old.front = W - pace * t - both * t ** 3; r.old.edge = both * 3 * t * left;                                          
  } else if (way === 'through') {
    const rise = lit > .5 ? 1 : soft(clamp(t / .4)), fall = 1 - soft(clamp((t - .4) / .6));
    r.old.alpha = lit > .5 ? 1 - soft(clamp(t / .5)) : 1 - soft(clamp((t - .15) / .4)); r.old.zoom = 1 + 1.2 * t * t;
    const at = to || mouth, go = soft(clamp((t - .3) / .7)); r.light = { much: (lit > .5 ? lit : .6) * rise * fall, x: mix(mouth[0], at[0], go), y: mix(mouth[1], at[1], go) };
    r.him = [to ? -pace * left : 0, 0];
  } else r.old.alpha = 1 - t;
  return r;
}
