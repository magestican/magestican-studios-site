




import { splitWord } from './daily.js';
import { pictureOf } from './places.js';





export const PLACES = Object.freeze({
  tall: { w: 832, h: 1216, rail: 0.7, left: 0.32, withClock: 0.54, horizon: 0.466 },
  wide: { w: 1344, h: 768, rail: 0.655, left: 0.35, withClock: 0.35, horizon: 0.455 },
});
export const WIDE_FROM = 900;

export const SHORT_BELOW = 470;





export function coverWithRail(place, { width, height, railY }) {
  const at = Math.min(Math.max(railY, 60), height);
  const h = Math.max(
    (width * place.h) / place.w,
    at / place.rail,
    (height - at) / (1 - place.rail),
  );
  const w = (h * place.w) / place.h;
  return { w: Math.round(w), h: Math.round(h), x: Math.round((width - w) * place.left), y: Math.round(at - h * place.rail) };
}


export function trainCars({ words, lang, link, look = () => 'car', engine = true, doc = globalThis.document }) {
  return words.map((word, k) => {
    const li = doc.createElement('li');
    const kind = engine && k === 0 ? 'engine' : look(k);
    li.className = `rw-car rk-${kind}`;
    li.lang = lang;
    const text = doc.createElement('span');
    text.className = 'rw-word';
    const [head] = k > 0 ? splitWord(lang, link, word) : [''];
    if (head) text.append(Object.assign(doc.createElement('i'), { textContent: head }));
    text.append(word.slice(head.length));
    li.append(text);
    return li;
  });
}


export const toLastCar = (ol) => { ol.scrollLeft = ol.scrollWidth; };

export function createStage({ w = globalThis } = {}) {
  const doc = w.document;
  const root = doc.documentElement;
  const placeEl = doc.getElementById('place');
  const vv = w.visualViewport;

  function lay() {
    const width = root.clientWidth;
    const height = w.innerHeight;
    const seen = vv && vv.height < height - 60 && vv.scale < 1.05 ? vv : null;
    const vh = seen ? seen.height : height;
    root.style.setProperty('--vt', `${seen ? seen.offsetTop : 0}px`);
    root.style.setProperty('--vh', `${vh}px`);
    root.style.setProperty('--px', `${1 / (w.devicePixelRatio || 1)}px`); 
    doc.body.classList.toggle('is-short', vh < SHORT_BELOW);
    const rails = [...doc.querySelectorAll('[data-rail]')];
    
    for (const r of rails) {
      if (!('copy' in r.dataset) || !r.parentElement.getClientRects().length) continue;
      r.classList.remove('is-out');
      r.classList.toggle('is-out', r.getBoundingClientRect().bottom > (seen?.offsetTop ?? 0) + vh - 4);
    }
    const rail = rails.find((r) => r.getClientRects().length && !r.classList.contains('is-out'));
    const railY = rail ? rail.getBoundingClientRect().bottom - 8 : (seen?.offsetTop ?? 0) + vh * 0.72;
    const place = width >= WIDE_FROM ? PLACES.wide : PLACES.tall;
    
    const clock = [...doc.querySelectorAll('.rw-clock')].some((c) => c.getClientRects().length);
    const box = coverWithRail(clock ? { ...place, left: place.withClock } : place, { width, height, railY });
    for (const [k, v] of Object.entries(box)) placeEl.style.setProperty(`--p${k}`, `${v}px`);
    for (const ol of doc.querySelectorAll('.rw-train.is-running')) if (ol.getClientRects().length) toLastCar(ol);
  }

  let queued = false;
  function later() {
    if (queued) return;
    queued = true;
    w.requestAnimationFrame(() => { queued = false; lay(); });
  }
  for (const [t, type] of [[w, 'resize'], [w, 'orientationchange'], [w, 'pageshow'], [vv, 'resize'], [vv, 'scroll']]) t?.addEventListener(type, later);
  doc.fonts?.ready?.then(later);

  
  let wish = root.dataset.place;
  async function goTo(id) {
    if (id === wish) return;
    wish = id;
    const old = placeEl.querySelector('picture');
    const next = old.cloneNode(true);
    next.className = 'is-next';
    next.querySelector('source').srcset = pictureOf(id, true);
    const img = next.querySelector('img');
    img.src = pictureOf(id);
    try { await img.decode(); } catch { if (wish === id) wish = root.dataset.place; return; } 
    if (wish !== id) return;
    old.after(next);
    root.dataset.place = id;
    await Promise.allSettled(next.getAnimations().map((a) => a.finished));
    next.className = '';
    old.remove();
  }

  
  let jolted = 0;
  function jolt() {
    w.clearTimeout(jolted);
    placeEl.classList.remove('is-jolt');
    void placeEl.offsetWidth;
    placeEl.classList.add('is-jolt');
    jolted = w.setTimeout(() => placeEl.classList.remove('is-jolt'), 3200);
  }
  return { lay, later, goTo, jolt };
}


export function setClock(el, seconds, { late = false } = {}) {
  el.style.setProperty('--turn', `${(Math.max(0, seconds) * 6) % 360}deg`);
  const num = el.querySelector('b');
  const text = String(Math.max(0, Math.ceil(seconds)));
  if (num.textContent !== text) num.textContent = text;
  el.classList.toggle('is-late', late);
}
