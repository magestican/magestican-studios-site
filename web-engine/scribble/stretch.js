









export const RADIUS = 0.12;
export const MAX_PULL = 0.45;
const ZETA = 0.35;
const SETTLE_SEC = 0.8;
const OMEGA = 4 / (ZETA * SETTLE_SEC); 
const SUBSTEP = 1 / 240;
const MAX_DT = 0.1;
const REST_EPS = 0.3; 

export function createStretch(w, h, { cols = 16, rows = 16, reduced = false } = {}) {
  const points = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const rx = (i / cols) * w, ry = (j / rows) * h;
      points.push({ rx, ry, x: rx, y: ry, vx: 0, vy: 0, wgt: 0, bx: rx, by: ry });
    }
  }
  const size = Math.min(w, h);
  const reach = 2 * RADIUS * size; 
  const cap = MAX_PULL * size;
  const zeta = reduced ? 1 : ZETA;
  const k = OMEGA * OMEGA, c = 2 * zeta * OMEGA;
  let held = null;
  let moving = false;

  function grab(x, y) {
    held = { x, y };
    moving = true;
    for (const p of points) {
      
      p.bx = p.x; p.by = p.y; 
      p.vx = 0; p.vy = 0;
    }
  }

  
  
  
  const FOLD_K = 1.9;
  function weight(p, r) {
    const q = Math.min(1, ((p.bx - held.x) ** 2 + (p.by - held.y) ** 2) / (r * r));
    return (1 - q) * (1 - q);
  }

  function drag(x, y) {
    if (!held) return;
    let dx = x - held.x, dy = y - held.y;
    const len = Math.hypot(dx, dy);
    if (len > cap) { dx *= cap / len; dy *= cap / len; }
    const r = Math.max(reach, FOLD_K * Math.min(len, cap));
    for (const p of points) {
      
      p.wgt = weight(p, r);
      let ox = p.bx - p.rx + p.wgt * dx, oy = p.by - p.ry + p.wgt * dy;
      const ol = Math.hypot(ox, oy);
      if (ol > cap) { ox *= cap / ol; oy *= cap / ol; }
      p.x = p.rx + ox; p.y = p.ry + oy;
    }
  }

  function release() {
    held = null;
    for (const p of points) { p.vx = 0; p.vy = 0; }
  }

  function step(dt) {
    if (held || !moving) return;
    let left = Math.min(dt, MAX_DT);
    while (left > 1e-9) {
      const h1 = Math.min(SUBSTEP, left);
      left -= h1;
      for (const p of points) {
        
        p.vx += (-k * (p.x - p.rx) - c * p.vx) * h1;
        p.vy += (-k * (p.y - p.ry) - c * p.vy) * h1;
        p.x += p.vx * h1; p.y += p.vy * h1;
      }
    }
    let still = true;
    for (const p of points) {
      if (Math.abs(p.x - p.rx) > REST_EPS || Math.abs(p.y - p.ry) > REST_EPS
        || Math.abs(p.vx) > 10 * REST_EPS || Math.abs(p.vy) > 10 * REST_EPS) { still = false; break; }
    }
    if (still) settle(api);
  }

  const api = {
    cols, rows, w, h, points, grab, drag, release, step,
    holding: () => !!held,
    busy: () => moving,
    _rest() { held = null; moving = false; },
  };
  return api;
}


export function settle(s) {
  for (const p of s.points) { p.x = p.rx; p.y = p.ry; p.vx = 0; p.vy = 0; p.wgt = 0; p.bx = p.rx; p.by = p.ry; }
  s._rest();
}



export function restPoint(s, x, y) {
  let best = null, bd = Infinity;
  for (const p of s.points) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best ? { x: x - (best.x - best.rx), y: y - (best.y - best.ry) } : { x, y };
}
