


import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { cameFrom, letter } from './send.js';

const from = cameFrom(location.search);
try { initAnalytics({ page: 'te-vi-multas' }); } catch {  }
const count = (what, more = {}) => { try { trackEvent(what, { game: 'te-vi', level: 'multas', from_place: from, ...more }); } catch {  } };
count('game_start');


const files = new Map();
const picture = async (n) => {
  if (files.has(n)) return;
  files.set(n, null);
  try {
    const r = await fetch(document.querySelector(`#multa-${n} img`).src);
    if (!r.ok) throw new Error(String(r.status));
    files.set(n, new File([await r.blob()], `multa-${n}.jpg`, { type: 'image/jpeg' }));
  } catch { files.delete(n); } 
};
const phone = matchMedia('(pointer: coarse)').matches && Boolean(navigator.canShare);
if (phone) {
  const seen = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) picture(Number(e.target.id.slice(6))); }, { rootMargin: '200px' });
  for (const li of document.querySelectorAll('#fines > li')) seen.observe(li);
}

document.querySelector('#fines').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.dataset.appeal) { count('play_click', { mode: a.dataset.appeal }); return; }
  const n = Number(a.dataset.send);
  count('match_end', { outcome: 'sent', mode: String(n) });
  const file = files.get(n);
  if (!phone || !file || !navigator.canShare({ files: [file] })) return; 
  e.preventDefault();
  navigator.share({ files: [file], text: letter(n, document.querySelector(`#multa-${n} img`).alt) })
    .catch((why) => { if (why?.name !== 'AbortError') location.href = a.href; }); 
});



const alive = document.querySelector('#alive');
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
if (alive && !navigator.connection?.saveData) {
  let here = false;
  const go = () => { if (here && !quiet.matches && !document.hidden) alive.play().then(() => alive.classList.add('on'), () => {}); else { alive.pause(); if (quiet.matches) alive.classList.remove('on'); } };
  new IntersectionObserver(([e]) => { here = e.isIntersecting; go(); }, { threshold: 0.3 }).observe(alive);
  quiet.addEventListener('change', go);
  document.addEventListener('visibilitychange', go);
}
