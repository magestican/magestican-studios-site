











import { LAND, flickTrigger } from './flightTrigger.js';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const finger = matchMedia('(any-pointer: coarse)');
const grid = document.querySelector('.game-grid.tiles');
const header = document.querySelector('.site-header');
const SEEN = 'magestican.flick.seen';

const COLS = 6;

const seen = {
  get() { try { return localStorage.getItem(SEEN); } catch { return '1'; } },
  set() { try { localStorage.setItem(SEEN, '1'); } catch {  } },
};

function start(sheet) {
  
  const tiles = [...grid.querySelectorAll('.tile')].sort((a, b) => a.dataset.n - b.dataset.n);
  const heads = [...grid.querySelectorAll('.kind-head')];
  const count = tiles.length;
  if (!count || !heads.length) return;
  const first = heads.map((h) => tiles.findIndex((t) => t.dataset.kind === h.dataset.kind));
  const kindOf = (i) => { let k = 0; while (k + 1 < first.length && first[k + 1] <= i) k += 1; return k; };

  
  const layer = document.createElement('div');
  layer.id = 'flight';
  layer.setAttribute('aria-hidden', 'true');
  const rows = Math.ceil(count / COLS);
  layer.style.setProperty('--sheet', `url("${sheet.src}")`);
  layer.style.setProperty('--sheet-size', `${COLS * 100}% ${rows * 100}%`);
  const columns = heads.map((_, k) => {
    const column = document.createElement('div');
    for (let i = first[k]; i < (first[k + 1] ?? count); i += 1) {
      const picture = document.createElement('i');
      picture.style.backgroundPosition = `${(i % COLS) * (100 / (COLS - 1))}% ${Math.floor(i / COLS) * (100 / Math.max(1, rows - 1))}%`;
      column.append(picture);
    }
    return column;
  });
  const names = heads.map((h) => {
    const name = document.createElement('p');
    const picture = h.querySelector('img').cloneNode();
    picture.loading = 'eager';
    const word = document.createElement('span');
    word.textContent = h.querySelector('h2').textContent;
    name.append(picture, word);
    return name;
  });
  const mark = document.createElement('u');
  layer.append(...columns, mark, ...names);
  document.body.append(layer);

  
  let top = 0; 
  let half = 0;
  let pitch = 0;
  let tall = 0;
  let mids = [];
  let per = 1; 
  const measure = () => {
    if (root.classList.contains('is-filtering')) return;
    top = header ? header.offsetHeight : 0;
    layer.style.top = `${top}px`;
    half = (innerHeight - top) / 2;
    const [a, b] = columns[0].children;
    tall = a.offsetHeight;
    pitch = b ? b.offsetTop - a.offsetTop : tall;
    const y = scrollY;
    mids = tiles.map((t) => { const r = t.getBoundingClientRect(); return Math.round(r.top + r.height / 2 + y); });
    
    per = Math.max(60, (mids[count - 1] - mids[0]) / Math.max(1, count - 1));
    
    const room = columns[0].getBoundingClientRect().left - names[0].getBoundingClientRect().left - 12;
    for (const n of names) {
      const word = n.lastChild;
      word.style.fontSize = '';
      const wide = word.offsetWidth;
      if (wide > room) word.style.fontSize = `${Math.max(18, Math.floor((25 * room) / wide))}px`;
    }
  };
  
  const here = (y) => {
    const m = y + top + half;
    let a = 0;
    while (a + 1 < count && mids[a + 1] <= m) a += 1;
    while (a > 0 && mids[a - 1] === mids[a]) a -= 1;
    return a;
  };

  
  let g = 0; 
  let flying = false;
  let opening = false;
  let fingers = 0;
  let handled = -1e9; 
  const trigger = flickTrigger();
  let v = 0;
  let y0 = scrollY;
  let t0 = 0;
  let frame = 0;
  let quiet = 0;
  let lit = -1;
  let g1 = 0; 
  let held = false;

  
  
  const hold = (dt) => {
    const pace = Math.abs(g - g1) * pitch / dt;
    g1 = g;
    const next = pace < (held ? 2.4 : 1.2);
    if (next !== held) { held = next; mark.className = held ? 'on' : ''; }
  };
  const draw = () => {
    mark.style.transform = `translate3d(0,${((Math.round(g) - g) * pitch).toFixed(1)}px,0)`;
    const k = kindOf(Math.round(g));
    for (let i = 0; i < names.length; i += 1) {
      columns[i].style.transform = `translate3d(0,${((first[i] - g) * pitch - tall / 2).toFixed(1)}px,0)`;
      const y = i === k ? 0
        : i < k ? Math.min((first[i + 1] - 1 - g) * pitch, -112 - (k - 1 - i) * 108)
          : Math.max((first[i] - g) * pitch, 112 + (i - k - 1) * 108);
      names[i].style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    }
    if (k !== lit) {
      if (lit >= 0) names[lit].className = '';
      names[k].className = 'on';
      lit = k;
    }
  };
  const rise = (y) => { g = here(y); g1 = g; held = false; mark.className = ''; flying = true; trigger.risen(); draw(); layer.className = 'up'; };
  const land = () => {
    const i = Math.max(0, Math.min(count - 1, Math.round(g)));
    const y = opening ? 0 : mids[i] - top - half;
    
    const beyond = !opening && ((i === 0 && scrollY < y) || (i === count - 1 && scrollY > y));
    flying = false;
    opening = false;
    v = 0;
    
    if (!beyond) scrollTo({ top: y, behavior: 'instant' });
    y0 = scrollY;
    layer.className = '';
  };
  const mayRise = (dy, y) => {
    if (calm.matches || root.classList.contains('is-filtering') || performance.now() - handled > 2500) return false;
    if ((window.visualViewport?.scale ?? 1) > 1.01) return false;
    
    if (y + innerHeight < mids[0] || y + top > mids[count - 1]) return false;
    return dy > 0 ? mids[here(y)] < mids[count - 1] : mids[here(y)] > mids[0];
  };
  const tick = (t) => {
    const dt = Math.min(50, Math.max(1, t - t0));
    const y = scrollY;
    const dy = y - y0;
    t0 = t;
    y0 = y;
    const speed = Math.abs(dy) / dt;
    v += (speed - v) * (1 - Math.exp(-dt / 40));
    const thrown = trigger.step(dy, v, innerHeight);
    if (opening) {
      g *= Math.exp(-dt / 190);
      hold(dt);
      draw();
      if (g < 0.3) { g = 0; land(); }
    } else if (flying) {
      
      const gain = 1 + 3 * Math.min(1, Math.max(0, (v - 0.5) / 2.5));
      g = Math.max(0, Math.min(count - 1, g + (dy * gain) / per));
      hold(dt);
      draw();
      if (!fingers && v < LAND) land();
    } else if (thrown && mayRise(dy, y)) rise(y);
    quiet = speed || flying ? 0 : quiet + 1;
    frame = opening || quiet < 12 ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (frame) return; quiet = 0; t0 = performance.now(); frame = requestAnimationFrame(tick); };

  addEventListener('scroll', wake, { passive: true });
  const onFinger = (e) => { fingers = e.touches.length; handled = performance.now(); if (e.type === 'touchstart') trigger.touch(); if (opening) land(); };
  for (const e of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(e, onFinger, { passive: true });
  
  addEventListener('wheel', () => { handled = -1e9; if (flying || opening) land(); }, { passive: true });
  for (const e of ['keydown', 'pointerdown']) addEventListener(e, () => { if (opening) land(); }, { passive: true });
  
  const sized = new ResizeObserver(() => { if (!flying && !opening) measure(); });
  sized.observe(document.body);
  sized.observe(root);
  addEventListener('resize', () => { if (!flying && !opening) measure(); });
  measure();

  
  if (calm.matches || scrollY > 40 || touched || seen.get() || document.hidden || root.classList.contains('is-filtering')) return;
  seen.set();
  g = count - 1;
  opening = true;
  draw();
  layer.className = 'up';
  wake();
}

let touched = false;
if (grid && finger.matches && !calm.matches && !navigator.connection?.saveData) {
  for (const e of ['touchstart', 'wheel', 'keydown', 'pointerdown']) addEventListener(e, () => { touched = true; }, { once: true, passive: true });
  
  const later = () => setTimeout(() => {
    const sheet = new Image();
    sheet.onload = () => (sheet.decode ? sheet.decode().catch(() => {}) : Promise.resolve()).then(() => start(sheet));
    sheet.src = new URL('./flight/sheet.webp', import.meta.url).href;
  }, 300);
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
}
