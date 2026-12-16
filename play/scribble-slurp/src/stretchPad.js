








import { createStretch, restPoint, settle } from '../../../web-engine/scribble/stretch.js';
import { seedDoodles } from './doodles.js';

const HIT_CSS = 14; 
const LINE_CSS = 11;


export function nearStroke(segs, x, y, r) {
  const r2 = r * r;
  for (const [a, b, c, d] of segs) {
    const dx = c - a, dy = d - b, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / l2)) : 0;
    const ex = a + t * dx - x, ey = b + t * dy - y;
    if (ex * ex + ey * ey <= r2) return true;
  }
  return false;
}


function tri(g, src, W, H, s0, s1, s2, d0, d1, d2) {
  const den = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y);
  if (!den) return;
  const a = ((d1.x - d0.x) * (s2.y - s0.y) - (d2.x - d0.x) * (s1.y - s0.y)) / den;
  const b = ((d1.y - d0.y) * (s2.y - s0.y) - (d2.y - d0.y) * (s1.y - s0.y)) / den;
  const c = ((d2.x - d0.x) * (s1.x - s0.x) - (d1.x - d0.x) * (s2.x - s0.x)) / den;
  const d = ((d2.y - d0.y) * (s1.x - s0.x) - (d1.y - d0.y) * (s2.x - s0.x)) / den;
  const e = d0.x - a * s0.x - c * s0.y, f = d0.y - b * s0.x - d * s0.y;
  
  const mx = (d0.x + d1.x + d2.x) / 3, my = (d0.y + d1.y + d2.y) / 3;
  const grow = (p) => { const dx = p.x - mx, dy = p.y - my, l = Math.hypot(dx, dy) || 1; return [p.x + (dx / l) * 1.2, p.y + (dy / l) * 1.2]; };
  g.save();
  g.beginPath();
  g.moveTo(...grow(d0)); g.lineTo(...grow(d1)); g.lineTo(...grow(d2));
  g.closePath();
  g.clip();
  g.setTransform(a, b, c, d, e, f);
  const x0 = Math.max(0, Math.min(s0.x, s1.x, s2.x) - 6), y0 = Math.max(0, Math.min(s0.y, s1.y, s2.y) - 6);
  const x1 = Math.min(W, Math.max(s0.x, s1.x, s2.x) + 6), y1 = Math.min(H, Math.max(s0.y, s1.y, s2.y) + 6);
  if (x1 > x0 && y1 > y0) g.drawImage(src, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  g.restore();
}


function drawWarp(g, src, model, W, H) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  if (!model || !model.busy()) { g.drawImage(src, 0, 0); return; }
  const { cols, points } = model;
  const P = (i, j) => points[j * (cols + 1) + i];
  const R = (p) => ({ x: p.rx, y: p.ry });
  const moved = (p) => Math.abs(p.x - p.rx) > 0.05 || Math.abs(p.y - p.ry) > 0.05;
  
  
  const live = [];
  for (let j = 0; j < model.rows; j++) {
    for (let i = 0; i < cols; i++) {
      const p00 = P(i, j), p10 = P(i + 1, j), p01 = P(i, j + 1), p11 = P(i + 1, j + 1);
      if (moved(p00) || moved(p10) || moved(p01) || moved(p11)) live.push([p00, p10, p01, p11]);
    }
  }
  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  for (const [p00, , , p11] of live) g.rect(p00.rx, p00.ry, p11.rx - p00.rx, p11.ry - p00.ry);
  g.clip('evenodd');
  g.drawImage(src, 0, 0);
  g.restore();
  for (const [p00, p10, p01, p11] of live) {
    tri(g, src, W, H, R(p00), R(p10), R(p11), p00, p10, p11);
    tri(g, src, W, H, R(p00), R(p11), R(p01), p00, p11, p01);
  }
}






export function contentPoint(box, px, clientX, clientY) {
  const x = clientX - box.left - box.clientLeft, y = clientY - box.top - box.clientTop;
  if (x < 0 || y < 0 || x > box.clientWidth || y > box.clientHeight || !box.clientWidth || !box.clientHeight) return null;
  return { x: (x * px.w) / box.clientWidth, y: (y * px.h) / box.clientHeight };
}





export function createStretchPicture({ canvas, reduced = () => false }) {
  const g = canvas.getContext('2d');
  const src = document.createElement('canvas');
  let model = null, pointer = null, raf = 0, last = 0, held = false;

  const paint = () => drawWarp(g, src, model, canvas.width, canvas.height);
  function loop(t) {
    raf = 0;
    const dt = last ? (t - last) / 1000 : 1 / 60;
    last = t;
    if (model) model.step(dt);
    paint();
    if (model && (model.busy() || held)) raf = requestAnimationFrame(loop);
    else last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const box = { left: r.left, top: r.top, clientLeft: canvas.clientLeft, clientTop: canvas.clientTop, clientWidth: canvas.clientWidth, clientHeight: canvas.clientHeight };
    return contentPoint(box, { w: canvas.width, h: canvas.height }, e.clientX, e.clientY);
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (!model || pointer !== null || e.button > 0) return;
    const p = at(e);
    if (!p) return;
    pointer = e.pointerId; held = true;
    model.grab(p.x, p.y);
    try { canvas.setPointerCapture(e.pointerId); } catch {  }
    e.preventDefault();
    kick();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const r = canvas.getBoundingClientRect();
    
    const k = canvas.width / (canvas.clientWidth || 1);
    model.drag((e.clientX - r.left - canvas.clientLeft) * k, (e.clientY - r.top - canvas.clientTop) * k);
    kick();
  });
  const up = (e) => {
    if (e.pointerId !== pointer) return;
    model.release();
    pointer = null; held = false;
    kick();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    
    show() {
      const W = canvas.width, H = canvas.height;
      src.width = W; src.height = H;
      src.getContext('2d').drawImage(canvas, 0, 0);
      
      const n = Math.max(8, Math.round(Math.min(W, H) / 40));
      model = createStretch(W, H, { cols: Math.round((n * W) / Math.min(W, H)), rows: Math.round((n * H) / Math.min(W, H)), reduced: reduced() });
      pointer = null; held = false;
      paint();
    },
    get model() { return model; },
    holding: () => held,
  };
}

export function createStretchPad({ host, colours, reduced = () => false, ignore = 'button, a, input, select, [data-mg-dock], #more' }) {
  const cv = document.createElement('canvas');
  cv.className = 'stretch-pad';
  cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);
  const g = cv.getContext('2d');
  const ink = document.createElement('canvas');
  
  
  const ig = ink.getContext('2d');
  let segs = []; 

  let dpr = 1, W = 0, H = 0, model = null, on = false, raf = 0, last = 0;
  let mode = null; 
  let colourAt = 0, lastPt = null, seeded = false, pointer = null, touched = false;

  function fit() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(host.clientWidth * dpr), h = Math.round(host.clientHeight * dpr);
    if (w === W && h === H) return;
    
    const old = W && H ? (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(ink, 0, 0); return c; })() : null;
    W = w; H = h;
    cv.width = ink.width = W; cv.height = ink.height = H;
    if (old) {
      ig.drawImage(old, 0, 0, W, H);
      const kx = w / old.width, ky = h / old.height;
      segs = segs.map(([a, b, c, d]) => [a * kx, b * ky, c * kx, d * ky]);
    }
    
    const cols = Math.max(6, Math.round(W / (28 * dpr)));
    const rows = Math.max(6, Math.round(H / (28 * dpr)));
    model = createStretch(W, H, { cols, rows, reduced: reduced() });
    if (!seeded) seed();
    paint();
  }

  function line(pts, colour) {
    ig.strokeStyle = colour;
    ig.lineWidth = LINE_CSS * dpr;
    ig.lineCap = ig.lineJoin = 'round';
    ig.beginPath();
    pts.forEach(([x, y], i) => (i ? ig.lineTo(x, y) : ig.moveTo(x, y)));
    if (pts.length === 1) ig.lineTo(pts[0][0] + 0.1, pts[0][1]);
    ig.stroke();
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = pts[Math.max(0, i - 1)], [c, d] = pts[i];
      segs.push([a, b, c, d]);
    }
  }

  function seed() {
    seeded = true;
    
    const hr = host.getBoundingClientRect();
    const blocked = [...host.querySelectorAll('h1, .bristles, .sub, button:not([hidden]), .corner')]
      .map((el) => el.getBoundingClientRect())
      .filter((b) => b.width && b.height)
      .map((b) => ({ x: (b.left - hr.left) * dpr, y: (b.top - hr.top) * dpr, w: b.width * dpr, h: b.height * dpr }));
    for (const d of seedDoodles(W, H, blocked)) for (const l of d.lines) line(l, colours[d.shape % colours.length]);
  }

  function clear() {
    ig.clearRect(0, 0, W, H);
    segs = [];
    if (model) settle(model);
    paint();
  }

  const paint = () => drawWarp(g, ink, model, W, H);

  function loop(t) {
    raf = 0;
    if (!on) return;
    const dt = last ? (t - last) / 1000 : 1 / 60;
    last = t;
    if (model) model.step(dt);
    paint();
    if (model && (model.busy() || mode)) raf = requestAnimationFrame(loop);
    else last = 0;
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(loop); };

  function at(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
  }

  function onPaint(x, y) {
    return nearStroke(segs, x, y, (HIT_CSS + LINE_CSS / 2) * dpr);
  }

  function down(e) {
    if (!on || pointer !== null || e.button > 0) return;
    if (e.target.closest && e.target.closest(ignore)) return;
    touched = true;
    const p = at(e);
    const rp = model ? restPoint(model, p.x, p.y) : p;
    pointer = e.pointerId;
    if (onPaint(rp.x, rp.y)) {
      mode = 'pull';
      model.grab(p.x, p.y);
    } else {
      mode = 'draw';
      lastPt = [rp.x, rp.y];
      colourAt = (colourAt + 1) % colours.length;
      line([lastPt], colours[colourAt]);
    }
    try { host.setPointerCapture(e.pointerId); } catch {  }
    e.preventDefault();
    kick();
  }

  function move(e) {
    if (e.pointerId !== pointer) return;
    const p = at(e);
    if (mode === 'pull') model.drag(p.x, p.y);
    else if (mode === 'draw') {
      const rp = restPoint(model, p.x, p.y);
      line([lastPt, [rp.x, rp.y]], colours[colourAt]);
      lastPt = [rp.x, rp.y];
    }
    kick();
  }

  function up(e) {
    if (e.pointerId !== pointer) return;
    if (mode === 'pull') model.release();
    mode = null; pointer = null; lastPt = null;
    kick();
  }

  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', up);
  const ro = new ResizeObserver(() => { if (on) fit(); });
  ro.observe(host);
  
  
  
  const corner = host.querySelector('.corner');
  if (corner) new ResizeObserver(() => {
    if (touched || !seeded || !W) return;
    ig.clearRect(0, 0, W, H);
    segs = [];
    seed();
    paint();
  }).observe(corner);

  return {
    canvas: cv,
    clear,
    active(yes) {
      on = !!yes;
      if (!on) { if (model) settle(model); mode = null; pointer = null; return; }
      fit();
      paint();
    },
    get model() { return model; },
  };
}
