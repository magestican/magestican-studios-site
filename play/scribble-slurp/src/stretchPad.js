









import { createStretch } from '../../../web-engine/scribble/stretch.js';
import { createRubber } from '../../../web-engine/scribble/rubber.js';
import { seedDoodles } from './doodles.js';

export const PAD_KEY = 'scribble-slurp:pad';


export const padKey = (w, h) => `${PAD_KEY}:${w > h ? 'wide' : 'tall'}`;
const HINT_EVERY_SEC = 4.5; 

const HIT_CSS = 14; 
const LINE_CSS = 11;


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

export function createStretchPad({ host, colours, reduced = () => false, ignore = 'button, a, input, select, [data-mg-dock], #more', store = globalThis.localStorage }) {
  const cv = document.createElement('canvas');
  cv.className = 'stretch-pad';
  cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);
  const g = cv.getContext('2d');

  let dpr = 1, W = 0, H = 0, rubber = null, on = false, raf = 0, last = 0;
  let mode = null; 
  let colourAt = 0, drawing = null, seeded = false, pointer = null, touched = false, own = false, hintIn = HINT_EVERY_SEC;

  const read = () => { try { return store && store.getItem(padKey(W, H)); } catch { return null; } };
  const keep = () => { try { if (store && rubber && W && H) store.setItem(padKey(W, H), rubber.save(W, H)); } catch {  } };

  function fit() {
    const nd = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(host.clientWidth * nd), h = Math.round(host.clientHeight * nd);
    if (w === W && h === H && rubber) return;
    
    
    const before = rubber && W && H && padKey(W, H) === padKey(w, h) ? rubber.save(W, H) : null;
    if (rubber && W && H && !before && own) keep();
    dpr = nd; W = w; H = h;
    cv.width = W; cv.height = H;
    rubber = createRubber({ unit: dpr, reduced: reduced() });
    if (before) rubber.load(before, W, H);
    else {
      
      const saved = read();
      if (saved && rubber.load(saved, W, H) && rubber.figures.length) { own = true; seeded = true; }
      else seed();
    }
    paint();
  }

  function seed() {
    seeded = true;
    
    const hr = host.getBoundingClientRect();
    const blocked = [...host.querySelectorAll('h1, .bristles, .sub, button:not([hidden]), .corner')]
      .map((el) => el.getBoundingClientRect())
      .filter((b) => b.width && b.height)
      .map((b) => ({ x: (b.left - hr.left) * dpr, y: (b.top - hr.top) * dpr, w: b.width * dpr, h: b.height * dpr }));
    for (const d of seedDoodles(W, H, blocked)) for (const l of d.lines) rubber.addStroke(l, colours[d.shape % colours.length]);
  }

  function clear() {
    if (rubber) rubber.clear();
    drawing = null;
    own = true; 
    keep();
    paint();
  }

  function stroke(pts, colour) {
    g.strokeStyle = colour;
    g.beginPath();
    pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
    if (pts.length === 1) g.lineTo(pts[0].x + 0.1, pts[0].y);
    g.stroke();
  }

  function paint() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineWidth = LINE_CSS * dpr;
    g.lineCap = g.lineJoin = 'round';
    if (rubber) for (const f of rubber.figures) for (const s of f.strokes) stroke(s.pts, s.colour);
    if (drawing) stroke(drawing.pts.map(([x, y]) => ({ x, y })), drawing.colour);
  }

  function loop(t) {
    raf = 0;
    if (!on) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60;
    last = t;
    if (!touched && !reduced() && rubber && rubber.figures.length && !mode) {
      hintIn -= dt;
      if (hintIn <= 0) {
        
        hintIn = HINT_EVERY_SEC;
        const f = Math.floor(Math.random() * rubber.figures.length);
        const a = Math.random() * Math.PI * 2;
        rubber.poke(f, Math.cos(a), Math.sin(a));
      }
    }
    if (rubber) rubber.step(dt);
    paint();
    if (rubber && (rubber.busy() || mode || (!touched && !reduced() && rubber.figures.length))) raf = requestAnimationFrame(loop);
    else last = 0;
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(loop); };

  function at(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr };
  }

  function down(e) {
    if (!on || pointer !== null || e.button > 0 || !rubber) return;
    if (e.target.closest && e.target.closest(ignore)) return;
    touched = true;
    const p = at(e);
    pointer = e.pointerId;
    const f = rubber.hit(p.x, p.y, (HIT_CSS + LINE_CSS / 2) * dpr);
    if (f >= 0) {
      mode = 'pull';
      rubber.grab(f, p.x, p.y);
    } else {
      mode = 'draw';
      colourAt = (colourAt + 1) % colours.length;
      drawing = { colour: colours[colourAt], pts: [[p.x, p.y]] };
    }
    try { host.setPointerCapture(e.pointerId); } catch {  }
    e.preventDefault();
    kick();
  }

  function move(e) {
    if (e.pointerId !== pointer) return;
    const p = at(e);
    if (mode === 'pull') rubber.drag(p.x, p.y);
    else if (mode === 'draw') drawing.pts.push([p.x, p.y]);
    kick();
  }

  function up(e) {
    if (e.pointerId !== pointer) return;
    if (mode === 'pull') rubber.release();
    else if (mode === 'draw' && drawing) {
      rubber.addStroke(drawing.pts, drawing.colour);
      drawing = null;
      own = true;
      keep();
    }
    mode = null; pointer = null;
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
    if (own || touched || !seeded || !W || !rubber) return;
    rubber.clear();
    seed();
    paint();
  }).observe(corner);

  return {
    canvas: cv,
    clear,
    active(yes) {
      on = !!yes;
      if (!on) { if (rubber) rubber.release(); mode = null; pointer = null; drawing = null; return; }
      fit();
      paint();
      kick();
    },
    get rubber() { return rubber; },
  };
}
