






import { clampCamera, closeUp, glide, panBy, toPicture, toScreen, wholePicture, zoomAt } from './camera.js';
import { marginFor, ringOf } from './hit.js';

const TAP_MS = 450;
const TAP_PX = 9;
const RED = '#d3201f';
const CROSS_MS = 2000;
const GLIDE_MS = 1700;
const RING_MS = 420;

const LOOK_GLIDE_MS = 900;

const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function createHuntView(canvas, { onPoint, onLook = () => {} }) {
  const g = canvas.getContext('2d');
  let box = { w: 1, h: 1 };
  let dpr = 1;
  let img = null;
  let h = 4 / 3;
  let cam = wholePicture(box, h);
  let canPoint = false;
  let ring = null; 
  let spot = false; 
  let crosses = []; 
  let marks = []; 
  let looks = new Map(); 
  let move = null; 
  let pointer = null; 
  let asked = 0;

  const ask = () => { if (!asked) asked = requestAnimationFrame(draw); };

  function size() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const whole = cam.s <= Math.min(box.w, box.h / h) * 1.001;
    dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    box = { w: r.width, h: r.height };
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    if (move) move.to = closeUp(ring, box, h);
    else if (spot && ring) cam = closeUp(ring, box, h);
    else cam = whole ? wholePicture(box, h) : clampCamera(cam, box, h);
    ask();
  }
  new ResizeObserver(size).observe(canvas);

  function penCross(x, y, a, colour = '40,40,44') {
    const p = toScreen(cam, box, x, y);
    
    for (const [c, width] of [['250,249,244', 9], [colour, 4.5]]) {
      g.strokeStyle = `rgba(${c},${a})`;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(p.x - 10, p.y - 9); g.lineTo(p.x + 10, p.y + 10);
      g.moveTo(p.x + 10, p.y - 11); g.lineTo(p.x - 9, p.y + 10);
      g.stroke();
    }
  }

  
  function penRing(k) {
    const p = toScreen(cam, box, ring.x, ring.y);
    const r = Math.max(24, ring.r * cam.s * 1.5 + 10);
    for (const [colour, width] of [['rgba(255,255,255,.75)', 9], [RED, 5.5]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.beginPath();
      const end = (Math.PI * 2 + 0.35) * k;
      for (let a = 0; a <= end; a += 0.08) {
        const wob = 1 + 0.045 * Math.sin(a * 2 + 0.6) + 0.02 * a;
        const q = a - 2.2;
        g[a ? 'lineTo' : 'moveTo'](p.x + Math.cos(q) * r * wob, p.y + Math.sin(q) * r * wob * 0.94);
      }
      g.stroke();
    }
  }

  
  function penLook(l, now) {
    const k = still() ? 1 : Math.min(1, (now - l.at) / LOOK_GLIDE_MS);
    const e = k * k * (3 - 2 * k);
    const v = (n) => l.from[n] + (l[n] - l.from[n]) * e;
    const p = toScreen(cam, box, v('x'), v('y'));
    const r = Math.max(16, Math.min(90, v('w') * cam.s * 0.22));
    for (const [colour, width] of [['rgba(250,249,244,.8)', 5], ['rgba(40,40,44,.85)', 2]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke();
    }
    g.font = '15px Marker, cursive';
    const wide = g.measureText(l.name).width + 12;
    const left = Math.max(2, Math.min(box.w - wide - 2, p.x - wide / 2));
    const top = p.y + r + 26 > box.h ? p.y - r - 26 : p.y + r + 4;
    g.fillStyle = '#f6f1e3';
    g.fillRect(left, top, wide, 22);
    g.fillStyle = '#1b1a18';
    g.fillText(l.name, left + 6, top + 16);
    return k < 1;
  }

  function draw(now) {
    asked = 0;
    let again = false;
    if (move) {
      const k = Math.min(1, (now - move.at) / GLIDE_MS);
      cam = glide(move.from, move.to, k);
      if (k < 1) again = true; else move = null;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, box.w, box.h);
    if (img) {
      const a = toScreen(cam, box, 0, 0);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, a.x, a.y, cam.s, cam.s * h);
      if (spot && ring) {
        const p = toScreen(cam, box, ring.x, ring.y);
        const r = Math.max(60, ring.r * cam.s * 3.2);
        const shade = g.createRadialGradient(p.x, p.y, r * 0.8, p.x, p.y, r * 1.7);
        shade.addColorStop(0, 'rgba(10,8,6,0)');
        shade.addColorStop(1, 'rgba(10,8,6,.42)');
        g.fillStyle = shade;
        g.fillRect(a.x, a.y, cam.s, cam.s * h);
      }
    }
    crosses = crosses.filter((c) => c.until > now);
    for (const c of crosses) { penCross(c.x, c.y, Math.min(1, (c.until - now) / (CROSS_MS * 0.6))); again = true; }
    for (const l of looks.values()) if (penLook(l, now)) again = true;
    for (const [x, y] of marks) penCross(x, y, 0.9);
    if (ring) {
      const k = still() ? 1 : Math.min(1, (now - ring.at) / RING_MS);
      if (k > 0) penRing(k);
      if (k < 1) again = true;
    }
    if (pointer) {
      g.strokeStyle = '#fff'; g.lineWidth = 5;
      g.beginPath(); g.arc(pointer.x, pointer.y, 15, 0, 7); g.stroke();
      g.strokeStyle = '#1b1a18'; g.lineWidth = 2;
      g.beginPath(); g.arc(pointer.x, pointer.y, 15, 0, 7); g.stroke();
    }
    if (again) ask();
  }

  function point(px, py) {
    if (!img || !canPoint) return;
    const p = toPicture(cam, box, px, py);
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > h) return;
    onPoint({ x: p.x, y: p.y, margin: marginFor(cam.s) });
  }
  const zoom = (f, px, py) => { move = null; cam = zoomAt(cam, box, h, f, px, py); onLook(); ask(); };

  
  const down = new Map();
  let tap = null;
  let pinch = null;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const spread = () => {
    const [a, b] = [...down.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.setPointerCapture?.(e.pointerId);
    pointer = null;
    down.set(e.pointerId, at(e));
    if (down.size === 1) tap = { ...at(e), t: performance.now() };
    else { tap = null; if (down.size === 2) pinch = spread(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const was = down.get(e.pointerId);
    if (!was) return;
    const p = at(e);
    if (tap && Math.hypot(p.x - tap.x, p.y - tap.y) > TAP_PX) tap = null;
    down.set(e.pointerId, p);
    if (down.size === 2 && pinch) {
      const next = spread();
      move = null;
      cam = panBy(cam, box, h, next.x - pinch.x, next.y - pinch.y);
      cam = zoomAt(cam, box, h, next.d / pinch.d, next.x, next.y);
      pinch = next;
      onLook();
    } else if (down.size === 1 && !tap) {
      move = null;
      cam = panBy(cam, box, h, p.x - was.x, p.y - was.y);
    }
    ask();
  });
  const up = (e) => {
    if (!down.delete(e.pointerId)) return;
    pinch = down.size === 2 ? spread() : null;
    if (e.type === 'pointerup' && tap && down.size === 0 && performance.now() - tap.t <= TAP_MS) point(tap.x, tap.y);
    if (down.size === 0) tap = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = at(e);
    zoom(Math.exp(-Math.max(-80, Math.min(80, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * 0.004), p.x, p.y);
  }, { passive: false });

  
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step && !['+', '=', '-', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault();
    pointer ??= { x: box.w / 2, y: box.h / 2 };
    if (step) {
      const by = e.shiftKey ? 60 : 16;
      const nx = pointer.x + step[0] * by;
      const ny = pointer.y + step[1] * by;
      const x = Math.max(20, Math.min(box.w - 20, nx));
      const y = Math.max(20, Math.min(box.h - 20, ny));
      cam = panBy(cam, box, h, x - nx, y - ny); 
      pointer = { x, y };
    } else if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) point(pointer.x, pointer.y); }
    else {
      
      
      const on = toPicture(cam, box, pointer.x, pointer.y);
      zoom(e.key === '-' ? 1 / 1.25 : 1.25, pointer.x, pointer.y);
      const p = toScreen(cam, box, on.x, on.y);
      pointer = { x: Math.max(20, Math.min(box.w - 20, p.x)), y: Math.max(20, Math.min(box.h - 20, p.y)) };
    }
    ask();
  });
  canvas.addEventListener('blur', () => { pointer = null; ask(); });

  return {
    
    show(image) {
      img = image;
      h = image.naturalHeight / image.naturalWidth;
      ring = null; spot = false; crosses = []; marks = []; looks.clear(); move = null; pointer = null;
      cam = wholePicture(box, h);
      ask();
    },
    clear() { img = null; ring = null; crosses = []; marks = []; looks.clear(); spot = false; move = null; ask(); },
    pointing(on) { canPoint = on; canvas.classList.toggle('pointing', on); },
    miss(x, y) { const t = performance.now(); crosses.push({ x, y, at: t, until: t + CROSS_MS }); ask(); },
    ring(outline) { if (!ring) ring = { ...ringOf(outline), at: performance.now() }; ask(); },
    unring() { ring = null; spot = false; ask(); },
    
    reveal(outline) {
      const t = performance.now();
      const drawn = !!ring;
      looks.clear();
      spot = true;
      ring = { ...ringOf(outline), at: drawn ? -1e9 : t + (still() ? 0 : GLIDE_MS * 0.8) };
      const to = closeUp(ring, box, h);
      if (still()) cam = to; else move = { from: wholePicture(box, h), to, at: t };
      ask();
    },
    
    lookNow: () => [cam.x, cam.y, box.w / cam.s].map((n) => Math.max(0, Math.min(400, Math.round(n * 100)))),
    
    looks(list) {
      const now = performance.now();
      for (const { seat, name, at: [x, y, wide] } of list) {
        const to = { x: x / 100, y: y / 100, w: Math.min(1, wide / 100) };
        looks.set(seat, { name, ...to, from: looks.get(seat) ?? to, at: now });
      }
      ask();
    },
    lookGone(seat) { if (looks.delete(seat)) ask(); },
    marks(list) { marks = list ?? []; if (marks.length) { move = null; cam = wholePicture(box, h); } ask(); },
  };
}
