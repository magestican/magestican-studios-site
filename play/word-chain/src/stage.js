




import { splitWord } from './daily.js';
import { layersOf, pictureOf } from './places.js';





export const PLACES = Object.freeze({
  tall: { w: 832, h: 1216, rail: 0.7, left: 0.32, withClock: 0.54, horizon: 0.466 },
  wide: { w: 1344, h: 768, rail: 0.655, left: 0.35, withClock: 0.35, horizon: 0.455 },
});
export const WIDE_FROM = 900;

export const RIDE_ZOOM = 1.36;

export const SHORT_BELOW = 470;

export const STRIP = 44;





export function coverWithRail(place, { width, height, railY, zoom = 1 }) {
  const at = Math.min(Math.max(railY, 60), height);
  const h = Math.max(
    (width * place.h) / place.w,
    at / place.rail,
    (height - at) / (1 - place.rail),
  ) * zoom;
  const w = (h * place.w) / place.h;
  return { w: Math.round(w), h: Math.round(h), x: Math.round((width - w) * place.left), y: Math.round(at - h * place.rail) };
}









export function seenPart({ inner, page, vv }) {
  if (!vv || !(vv.height > 0) || vv.scale >= 1.05) return { top: 0, height: inner };
  const height = vv.height;
  return { top: Math.min(Math.max(vv.offsetTop || 0, 0), Math.max(0, page - height)), height };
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
  const afarEl = doc.getElementById('afar');
  const vv = w.visualViewport;
  let riding = false;      
  let room = 0;            
  let onRoom = () => {};
  let top = 0;             
  let laidWith;            

  function lay() {
    const width = root.clientWidth;
    if (w.scrollY) w.scrollTo(0, 0); 
    const { top: vt, height: vh } = seenPart({ inner: w.innerHeight, page: root.clientHeight, vv });
    const slid = vt !== top;
    top = vt;
    const strip = root.dataset.strip === 'soon' && !root.dataset.mgStrip ? STRIP : 0; 
    laidWith = root.dataset.mgStrip;
    root.style.setProperty('--vt', `${vt}px`);
    root.style.setProperty('--vh', `${vh - strip}px`);
    root.style.setProperty('--px', `${1 / (w.devicePixelRatio || 1)}px`); 
    doc.body.classList.toggle('is-short', vh < SHORT_BELOW);
    const rails = [...doc.querySelectorAll('[data-rail]')];
    
    for (const r of rails) {
      if (!('copy' in r.dataset) || !r.parentElement.getClientRects().length) continue;
      r.classList.remove('is-out');
      r.classList.toggle('is-out', r.getBoundingClientRect().bottom > vt + vh - 4);
    }
    const rail = rails.find((r) => r.getClientRects().length && !r.classList.contains('is-out'));
    const railY = rail ? rail.getBoundingClientRect().bottom - 8 : vt + vh * 0.72;
    root.style.setProperty('--rail', `${Math.round(railY + 8)}px`); 
    const wide = width >= WIDE_FROM;
    root.toggleAttribute('data-wide', riding || wide); 
    const place = riding || wide ? PLACES.wide : PLACES.tall;
    
    const clock = [...doc.querySelectorAll('.rw-clock')].some((c) => c.getClientRects().length);
    const left = riding ? 1 : clock ? place.withClock : place.left; 
    const box = coverWithRail({ ...place, left }, { width, height: vh - strip, railY: railY - vt, zoom: riding && wide ? RIDE_ZOOM : 1 });
    box.y += vt; 
    if (slid) placeEl.style.transition = 'none'; 
    room = box.w - width;
    for (const [k, v] of Object.entries(box)) placeEl.style.setProperty(`--p${k}`, `${v}px`);
    if (slid) { placeEl.getBoundingClientRect(); placeEl.style.transition = ''; }
    for (const ol of doc.querySelectorAll('.rw-train.is-running')) if (ol.getClientRects().length) toLastCar(ol);
    onRoom(room);
  }

  let queued = false;
  function later() {
    if (queued) return;
    queued = true;
    w.requestAnimationFrame(() => { queued = false; lay(); });
  }
  
  
  w.addEventListener('resize', () => { if (root.dataset.mgStrip !== laidWith) lay(); });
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

  
  async function fetchRide(id) {
    const load = (src) => { const img = new w.Image(); img.src = src; return img.decode(); };
    const { near, far } = layersOf(id);
    try { await Promise.all([load(near), load(far)]); return true; } catch { return false; } 
  }
  
  function hang(id) {
    const { near, far } = layersOf(id);
    placeEl.querySelector('picture source').srcset = riding ? near : pictureOf(id, true);
    if (riding) afarEl.querySelector('img').src = far;
  }
  
  function setPlace(id) {
    wish = id;
    root.dataset.place = id;
    const [pic, ...others] = placeEl.querySelectorAll('picture');
    for (const other of others) other.remove();
    pic.className = '';
    hang(id);
    pic.querySelector('img').src = pictureOf(id);
  }
  
  function ride(on, between = () => {}) {
    if (riding === on) return;
    const ghost = placeEl.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.classList.add('is-ghost');
    
    
    const same = 'wide' in root.dataset && w.innerWidth >= WIDE_FROM;
    for (const el of ghost.querySelectorAll(same ? 'script' : '.rw-live, script')) el.remove();
    ghost.style.translate = w.getComputedStyle(placeEl).translate;
    const afar = ghost.querySelector('.rw-afar');
    afar.removeAttribute('id');
    afar.style.translate = w.getComputedStyle(afarEl).translate; 
    placeEl.after(ghost);
    if (same) { 
      const at = placeEl.getAnimations({ subtree: true });
      ghost.getAnimations({ subtree: true }).forEach((a, k) => { if (at[k]?.animationName === a.animationName) a.currentTime = at[k].currentTime; });
    }
    riding = on;
    for (const src of placeEl.querySelectorAll('source')) src.media = on ? 'all' : `(min-width: ${WIDE_FROM}px)`;
    placeEl.classList.add('is-cut');
    placeEl.classList.toggle('is-riding', on);
    hang(root.dataset.place);
    between();
    lay();
    const gone = () => { ghost.remove(); placeEl.classList.toggle('is-cut', riding); };
    ghost.animate({ opacity: [1, 0] }, { duration: 650, easing: 'ease-in-out', fill: 'both' }).finished.then(gone, gone);
  }

  
  let jolted = 0;
  function jolt() {
    w.clearTimeout(jolted);
    placeEl.classList.remove('is-jolt');
    void placeEl.offsetWidth;
    placeEl.classList.add('is-jolt');
    jolted = w.setTimeout(() => placeEl.classList.remove('is-jolt'), 3200);
  }
  return { lay, later, top: () => top, goTo, jolt, placeEl, afarEl, ride, fetchRide, setPlace, room: () => room, onRoom: (fn) => { onRoom = fn; } };
}


export function setClock(el, seconds, { late = false } = {}) {
  el.style.setProperty('--turn', `${(Math.max(0, seconds) * 6) % 360}deg`);
  const num = el.querySelector('b');
  const text = String(Math.max(0, Math.ceil(seconds)));
  if (num.textContent !== text) num.textContent = text;
  el.classList.toggle('is-late', late);
}
