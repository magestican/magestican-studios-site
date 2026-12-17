















const STEP_CSS = 5; 
const JOIN_CSS = 14; 
const MIN_R_CSS = 36, MAX_R_CSS = 120; 
const CAP_CSS = 180; 
const AHEAD_K = 2; 
const ZETA = 0.35, SETTLE_SEC = 0.8;
const OMEGA = 4 / (ZETA * SETTLE_SEC);
const SUBSTEP = 1 / 240, MAX_DT = 0.1, REST_EPS = 0.3;
const POKE_SPEED_CSS = 300;

const bump = (s, r) => { const q = Math.min(1, (s * s) / (r * r)); return (1 - q) * (1 - q); };

export function createRubber({ unit = 1, reduced = false } = {}) {
  const figures = []; 
  const zeta = reduced ? 1 : ZETA;
  const k = OMEGA * OMEGA, c = 2 * zeta * OMEGA;
  const cap = CAP_CSS * unit;
  let held = null; 
  let moving = false;

  const point = (x, y) => ({ rx: x, ry: y, x, y, vx: 0, vy: 0, bx: x, by: y });
  const allPts = (f) => f.strokes.flatMap((s) => s.pts);

  function measure(f) {
    const p = allPts(f);
    let cx = 0, cy = 0;
    for (const q of p) { cx += q.rx; cy += q.ry; }
    cx /= p.length || 1; cy /= p.length || 1;
    let size = 0;
    for (const q of p) size = Math.max(size, Math.hypot(q.rx - cx, q.ry - cy));
    Object.assign(f, { cx, cy, size });
  }

  function near(f, pts, r) {
    const r2 = r * r;
    for (const s of f.strokes) for (const q of s.pts) for (const [x, y] of pts) if ((q.rx - x) ** 2 + (q.ry - y) ** 2 <= r2) return true;
    return false;
  }

  
  function addStroke(raw, colour) {
    const step = STEP_CSS * unit;
    const pts = [];
    raw.forEach(([x, y], i) => {
      if (i) {
        const [px, py] = raw[i - 1];
        const n = Math.ceil(Math.hypot(x - px, y - py) / step);
        for (let j = 1; j < n; j++) pts.push(point(px + ((x - px) * j) / n, py + ((y - py) * j) / n));
      }
      pts.push(point(x, y));
    });
    const stroke = { colour, pts };
    const xy = raw.map(([x, y]) => [x, y]);
    const hits = figures.map((f, i) => (near(f, xy, JOIN_CSS * unit) ? i : -1)).filter((i) => i >= 0);
    if (!hits.length) {
      figures.push({ strokes: [stroke] });
      measure(figures.at(-1));
      return figures.length - 1;
    }
    
    const into = figures[hits[0]];
    into.strokes.push(stroke);
    for (const i of hits.slice(1).reverse()) { into.strokes.push(...figures[i].strokes); figures.splice(i, 1); }
    measure(into);
    return hits[0];
  }

  
  function hit(x, y, r) {
    const r2 = r * r;
    let best = -1, bd = Infinity;
    figures.forEach((f, i) => {
      for (const s of f.strokes) {
        for (let j = 0; j < s.pts.length; j++) {
          const a = s.pts[Math.max(0, j - 1)], b = s.pts[j];
          const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
          const t = l2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2)) : 0;
          const d2 = (a.x + t * dx - x) ** 2 + (a.y + t * dy - y) ** 2;
          if (d2 <= r2 && d2 < bd) { bd = d2; best = i; }
        }
      }
    });
    return best;
  }

  function grab(f, x, y) {
    if (!figures[f]) return;
    const R = Math.max(MIN_R_CSS * unit, Math.min(MAX_R_CSS * unit, 0.75 * figures[f].size));
    held = { f, gx: x, gy: y, R };
    moving = true;
    for (const q of allPts(figures[f])) { q.bx = q.x; q.by = q.y; q.vx = 0; q.vy = 0; }
  }

  function drag(x, y) {
    if (!held) return;
    let dx = x - held.gx, dy = y - held.gy;
    const len = Math.hypot(dx, dy);
    if (len > cap) { dx *= cap / len; dy *= cap / len; }
    const L = Math.min(len, cap);
    const ux = L ? dx / L : 0, uy = L ? dy / L : 0;
    const A = Math.max(held.R, AHEAD_K * L);
    for (const q of allPts(figures[held.f])) {
      const ox = q.bx - held.gx, oy = q.by - held.gy;
      const t = ox * ux + oy * uy, perp = Math.abs(ox * uy - oy * ux);
      const w = t >= 0 ? bump(perp, held.R) * bump(t, A) : bump(Math.hypot(t, perp), held.R);
      q.x = q.bx + w * dx; q.y = q.by + w * dy;
    }
  }

  function release() {
    if (!held) return;
    for (const q of allPts(figures[held.f])) { q.vx = 0; q.vy = 0; }
    held = null;
  }

  
  function poke(f, ux, uy) {
    const fig = figures[f];
    if (!fig || held) return;
    let tip = null, far = -1;
    for (const q of allPts(fig)) { const d = Math.hypot(q.rx - fig.cx, q.ry - fig.cy); if (d > far) { far = d; tip = q; } }
    const R = Math.max(MIN_R_CSS * unit, Math.min(MAX_R_CSS * unit, 0.75 * fig.size));
    for (const q of allPts(fig)) {
      const w = bump(Math.hypot(q.rx - tip.rx, q.ry - tip.ry), R);
      q.vx += w * ux * POKE_SPEED_CSS * unit; q.vy += w * uy * POKE_SPEED_CSS * unit;
    }
    moving = true;
  }

  function step(dt) {
    if (!moving) return;
    let left = Math.min(dt, MAX_DT);
    while (left > 1e-9) {
      const h = Math.min(SUBSTEP, left);
      left -= h;
      for (const [i, f] of figures.entries()) {
        if (held && held.f === i) continue;
        for (const s of f.strokes) {
          for (const q of s.pts) {
            q.vx += (-k * (q.x - q.rx) - c * q.vx) * h;
            q.vy += (-k * (q.y - q.ry) - c * q.vy) * h;
            q.x += q.vx * h; q.y += q.vy * h;
          }
        }
      }
    }
    if (!held && !busyNow()) {
      for (const f of figures) for (const q of allPts(f)) { q.x = q.rx; q.y = q.ry; q.vx = 0; q.vy = 0; }
      moving = false;
    }
  }

  function busyNow() {
    if (held) return true;
    for (const f of figures) {
      for (const s of f.strokes) {
        for (const q of s.pts) {
          if (Math.abs(q.x - q.rx) > REST_EPS || Math.abs(q.y - q.ry) > REST_EPS) return true;
          if (Math.abs(q.vx) > REST_EPS || Math.abs(q.vy) > REST_EPS) return true;
        }
      }
    }
    return false;
  }

  function clear() { figures.length = 0; held = null; moving = false; }

  
  function save(w, h) {
    const r = (v) => Math.round(v * 10) / 10;
    return JSON.stringify({ w, h, f: figures.map((f) => f.strokes.map((s) => ({ c: s.colour, p: s.pts.filter((_, i) => i % 2 === 0 || i === s.pts.length - 1).map((q) => [r(q.rx), r(q.ry)]) }))) });
  }

  




  function load(text, w, h) {
    let data;
    try { data = JSON.parse(text); } catch { return false; }
    if (!data || !Number.isFinite(data.w) || !Number.isFinite(data.h) || !data.w || !data.h || !Array.isArray(data.f)) return false;
    clear();
    const kx = w / data.w, ky = h / data.h, s = Math.min(kx, ky);
    for (const fig of data.f) {
      if (!Array.isArray(fig)) continue;
      const strokes = fig
        .filter((st) => st && typeof st.c === 'string' && Array.isArray(st.p))
        .map((st) => ({ c: st.c, p: st.p.filter((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])) }))
        .filter((st) => st.p.length);
      const all = strokes.flatMap((st) => st.p);
      if (!all.length) continue;
      const cx = all.reduce((a, q) => a + q[0], 0) / all.length, cy = all.reduce((a, q) => a + q[1], 0) / all.length;
      for (const st of strokes) addStroke(st.p.map(([x, y]) => [cx * kx + (x - cx) * s, cy * ky + (y - cy) * s]), st.c);
    }
    return true;
  }

  return {
    figures, addStroke, hit, grab, drag, release, poke, step, clear, save, load,
    busy: busyNow,
    holding: () => !!held,
    get cap() { return cap; },
  };
}
