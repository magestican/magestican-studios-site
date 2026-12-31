





import { filmRule } from './tileFilmsRule.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const line = navigator.connection;
const grid = document.querySelector('.game-grid.tiles');
const tiles = new Map([...(grid?.querySelectorAll('.tile[data-film]') ?? [])].map((t) => [t.dataset.game, t]));

if (tiles.size) {
  const header = document.querySelector('.site-header');
  let film = null;
  let refused = false;

  const drop = (v) => {
    v.onended = null;
    v.onplaying = null;
    v.onerror = null;
    v.pause();
    v.classList.remove('on');
    
    setTimeout(() => { v.removeAttribute('src'); v.load(); v.remove(); }, 160);
  };
  const stop = () => { if (film) drop(film); film = null; };
  const play = (id) => {
    
    if (film?.dataset.of === id) { film.currentTime = 0; film.play().catch(() => {}); return; }
    stop();
    const v = document.createElement('video');
    film = v;
    v.className = 'tile-film';
    v.dataset.of = id;
    v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1;
    v.disablePictureInPicture = true;
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.onplaying = () => v.classList.add('on');
    v.onended = () => rule.ended();
    v.onerror = () => { if (film === v) rule.halt(); };
    v.src = new URL(`./films/${tiles.get(id).dataset.film || id}.mp4`, import.meta.url).href;
    tiles.get(id).querySelector('.art-play img').after(v);
    
    v.play().catch((e) => { if (film !== v) return; refused ||= e.name === 'NotAllowedError'; rule.halt(); });
  };

  const rule = filmRule({
    play,
    stop,
    allowed: () => !refused && !calm.matches && !line?.saveData && !/2g/.test(line?.effectiveType ?? '') && !document.hidden
      && !document.getElementById('flight')?.classList.contains('up'),
    boxes: () => [...tiles].filter(([, t]) => !t.hidden).map(([id, t]) => {
      const { top, bottom, left } = t.querySelector('.game-art').getBoundingClientRect();
      return { id, top, bottom, left };
    }),
    view: () => ({ top: header ? Math.max(0, header.getBoundingClientRect().bottom) : 0, bottom: innerHeight }),
  });

  
  grid.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const tile = e.target.closest('.tile[data-film]');
    rule.over(tile ? tile.dataset.game : null);
  }, { passive: true });
  grid.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') rule.over(null); }, { passive: true });
  for (const name of ['touchstart', 'touchend', 'touchcancel']) addEventListener(name, (e) => rule.finger(e.touches.length), { passive: true });
  addEventListener('scroll', () => rule.scrolled(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) rule.halt(); });
  addEventListener('pagehide', () => rule.halt());
  calm.addEventListener('change', () => rule.halt());
}
