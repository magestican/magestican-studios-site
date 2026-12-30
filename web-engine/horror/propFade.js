

















export const FADE = Object.freeze({
  
  
  
  
  alpha: 0.25,
  
  
  pad: 0.2,
  
  
  near: 0.5,
  
  
  
  
  nearWide: 3.6,
  
  
  
  tall: 1.4,
  
  nearTall: 3.2,
  rise: 1,
  
  
  
  
  
  beside: 1.5,
  under: 1.8,
  
  
  high: 1.1,
  besideHigh: 2.2,
  
  
  
  
  gone: 1.5,
  glass: 3,
  
  
  
  focus: Object.freeze([1.7, 1.15]),
  
  
  
  focusClose: Object.freeze([1.7, 1.15, 0.5]),
  closeBy: 6,
  
  
  focusLying: Object.freeze([0.2]),
  
  
  
  out: 14,
  back: 3,
});








const LET_GO = Object.freeze({ ...FADE, alpha: 0, back: 14, hold: 0.8 });


export const KILL_CLEAR = Object.freeze({ ...FADE, alpha: 0 });
export const CLEAR = Object.freeze({ ...LET_GO, hold: 0, held: LET_GO });

export const rulesFor = (prop, alpha) => (alpha < 1 && prop.fade?.held) || prop.fade;











export function inTheWay(eye, him, prop, cfg = FADE, his = true) {
  const h = prop.h ?? 0; const base = prop.base ?? 0;
  const dx = him.x - eye.x; const dz = him.z - eye.z;
  const L2 = dx * dx + dz * dz;
  const hold = cfg.hold ?? 0;
  const focus = him.lies && prop.focus?.length !== 0 ? cfg.focusLying : prop.focus ?? (L2 < cfg.closeBy * cfg.closeBy ? cfg.focusClose : cfg.focus);
  for (const c of prop.circles) {
    const ex = c.x - eye.x; const ez = c.z - eye.z;
    if (Math.hypot(ex, ez) < c.r + cfg.near && h > eye.y - cfg.near && base < eye.y) return true;
    if (L2 < 1e-12) continue;
    const d = Math.hypot(ex, ez);
    if (prop.near && d < c.r + prop.near + hold && d * d < L2 && h > eye.y - cfg.rise) return true;
    if (his && prop.beside && L2 < cfg.closeBy * cfg.closeBy && d < c.r + prop.beside + hold && d * d < L2 && h > eye.y - cfg.under) return true;
    const t = (ex * dx + ez * dz) / L2;
    if (t <= 0 || t >= 1) continue;
    if (Math.hypot(ex - dx * t, ez - dz * t) >= c.r + cfg.pad + hold / 2) continue;
    for (const fy of focus) {
      const at = eye.y + (fy - eye.y) * t;
      if (h > at && base <= at) return true;
    }
  }
  return false;
}


export const hidesAny = (eye, seen, prop, cfg = FADE) => seen.some((q, i) => inTheWay(eye, q, prop, cfg, i === 0));


export function leftOf(eye, prop, cfg = FADE) {
  if (!prop.near && !prop.beside) return cfg.alpha;
  const d = Math.min(...prop.circles.map((c) => Math.hypot(c.x - eye.x, c.z - eye.z) - c.r));
  const k = Math.max(0, Math.min(1, (d - cfg.gone) / (cfg.glass - cfg.gone)));
  return cfg.alpha * k;
}


export function stepAlpha(a, blocking, dt, cfg = FADE, left = cfg.alpha) {
  const want = blocking ? left : 1;
  const rate = want < a ? cfg.out : cfg.back;
  const next = want + (a - want) * Math.exp(-rate * Math.max(0, dt));
  return Math.abs(next - want) < 0.005 ? want : next;
}
