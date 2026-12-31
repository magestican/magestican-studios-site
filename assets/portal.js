








import { loadLibrary, updateLibrary, defaultStorage, LIBRARY_EVENT } from '/web-engine/library/libraryStore.js';
import { LIBRARY_KEY, setFav, favourites } from '/web-engine/library/libraryModel.js';
import { matches, shelvesFor } from '/web-engine/library/shelves.js';
import { wireAges, inAgeOrder, pageOf } from './ageFilter.js';
import { localDayNumber } from '/web-engine/account/dayKey.js';





const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const storage = defaultStorage();
const today = () => localDayNumber(Date.now());
const str = (k) => $(`#portal-strings [data-k="${k}"]`)?.textContent ?? '';
const tiles = $$('.tile');
const byId = new Map(tiles.map((t) => [t.dataset.game, t]));
const idOfPage = new Map(tiles.map((t) => [pageOf(t.querySelector('h3 a')?.getAttribute('href')), t.dataset.game]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');


const rtf = (() => {
  try { return new Intl.RelativeTimeFormat(document.documentElement.lang || 'en', { numeric: 'auto' }); } catch { return null; }
})();
const ago = (days) => (rtf ? rtf.format(-days, 'day') : (days ? `${days}d` : str('today')));

const partsOf = (id) => {
  const t = byId.get(id);
  if (!t) return null;
  const img = t.querySelector('.game-art img');
  return {
    play: t.querySelector('a.art-play')?.getAttribute('href') ?? '#',
    
    src: (img?.getAttribute('srcset') ?? '').split(',')[0].trim().split(/\s+/)[0] || img?.getAttribute('src') || '',
    at: img?.style.objectPosition ?? '',
    name: t.querySelector('h3')?.textContent?.trim() ?? '',
  };
};

function mini(id, fav) {
  const p = partsOf(id);
  if (!p) return '';
  return `<a class="mini${fav ? ' is-fav' : ''}" href="${esc(p.play)}"><img src="${esc(p.src)}" width="160" height="90" style="object-position: ${esc(p.at)}" loading="lazy" decoding="async" alt=""><span>${esc(p.name)}</span></a>`;
}

function renderShelves() {
  const box = $('#shelves');
  if (!box) return;
  const s = shelvesFor(loadLibrary(storage), [...byId.keys()], today());
  const out = [];
  if (s.cont) {
    const p = partsOf(s.cont.id);
    out.push(`<a class="continue" href="${esc(p.play)}"><img src="${esc(p.src)}" width="160" height="90" alt="">`
      + `<span class="continue-copy"><span class="continue-k">${esc(str('continue'))}</span><strong>${esc(p.name)}</strong>`
      + `<span class="continue-when">${esc(ago(s.cont.days))}</span></span>`
      + `<span class="cta cta-primary">${esc(str('resume'))}</span></a>`);
  }
  const yours = [...s.favs.map((id) => mini(id, true)), ...s.recent.map((id) => mini(id, false))].join('');
  if (yours) out.push(`<h2 class="shelf-h">${esc(str('yours'))}</h2><div class="rail">${yours}</div>`);
  box.innerHTML = out.join('');
}

const favSet = () => new Set(favourites(loadLibrary(storage)));

function paintHearts() {
  const f = favSet();
  for (const t of tiles) {
    const b = t.querySelector('.heart');
    if (!b) continue;
    b.hidden = false;
    b.setAttribute('aria-pressed', String(f.has(t.dataset.game)));
  }
}


const kindOf = new Map($$('.kind-head').map((h) => [h.dataset.kind, h.textContent.trim()]));
let band = null; 
function applyFilter() {
  const q = $('#game-search')?.value ?? '';
  let shown = 0;
  for (const t of tiles) {
    const ok = matches({
      alt: `${t.dataset.name ?? ''} ${t.dataset.search ?? ''}`,
      
      text: [...$$('h3, .t-what', t).map((e) => e.textContent), kindOf.get(t.dataset.kind)].join(' '),
    }, q) && (!band || band.includes(t.dataset.game));
    t.hidden = !ok;
    if (ok) shown += 1;
  }
  
  document.documentElement.classList.toggle('is-filtering', q.trim() !== '' || band !== null);
  const nm = $('.no-match');
  if (nm) {
    nm.hidden = shown > 0;
    nm.textContent = str('nomatch');
  }
}

function wireSearch() {
  const s = $('#game-search');
  if (s) {
    s.parentElement.hidden = false;
    s.addEventListener('input', () => {
      applyFilter();
      
      const games = $('#games');
      if (s.value.trim() !== '' && games?.getBoundingClientRect().top < 0) games.scrollIntoView({ block: 'start' });
    });
  }
}

function wireAgeRow() {
  const row = $('.ages');
  if (!row) return;
  const grid = tiles[0]?.parentElement;
  
  const laid = grid ? [...grid.children] : [];
  wireAges({
    row,
    more: $('.age-more'),
    onChange: (next) => {
      if (!next && !band) return;
      band = next && next.map((page) => idOfPage.get(page)).filter(Boolean);
      
      if (grid && band) for (const id of inAgeOrder([...byId.keys()], band)) { if (byId.has(id)) grid.append(byId.get(id)); }
      else grid?.append(...laid);
      applyFilter();
    },
  });
}



function syncSoon() {
  try {
    const p = JSON.parse(localStorage.getItem('arbelo.account.v1') || 'null');
    if (!p || !p.uid) return;
    import('/web-engine/account/account.js').then((m) => m.syncLibrarySoon()).catch(() => {});
  } catch {  }
}

function wireHearts() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.tile .heart');
    if (!b) return;
    const id = b.closest('.tile').dataset.game;
    const on = b.getAttribute('aria-pressed') !== 'true';
    updateLibrary(storage, (l) => setFav(l, id, on, today()));
    syncSoon();
  });
}

try {
  renderShelves();
  paintHearts();
  wireSearch();
  wireAgeRow();
  wireHearts();
  window.addEventListener(LIBRARY_EVENT, () => { renderShelves(); paintHearts(); applyFilter(); });
  window.addEventListener('storage', (e) => {
    if (e.key === LIBRARY_KEY) { renderShelves(); paintHearts(); applyFilter(); }
  });
} catch {  }
