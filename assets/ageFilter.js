









export const ageOf = (address, ids) => {
  const hash = String(address).split('#')[1] ?? '';
  return ids.includes(hash) ? hash : '';
};


export const pageOf = (href) => String(href ?? '').split(/[?#]/)[0].replace(/\/$/, '').split('/').pop().replace(/\.html$/, '');


export const inAgeOrder = (ids, band) => (band ? [...band, ...ids.filter((id) => !band.includes(id))] : [...ids]);





export function wireAges({ row, more, win = window, onChange }) {
  const links = [...row.querySelectorAll('.age-link')];
  const ids = links.map((a) => a.dataset.age);
  const show = (scroll) => {
    const age = ageOf(win.location.hash, ids);
    const on = links.find((a) => a.dataset.age === age);
    for (const a of links) {
      if (a === on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    if (more) {
      more.hidden = !on;
      if (on) more.setAttribute('href', on.getAttribute('href'));
    }
    onChange(on ? on.dataset.ageGames.split(' ') : null);
    if (scroll && on) row.scrollIntoView({ block: 'start' });
  };
  const go = (age) => {
    win.history.pushState(null, '', age ? `#${age}` : win.location.pathname + win.location.search);
    show(true);
  };
  row.addEventListener('click', (e) => {
    const a = e.target.closest('.age-link');
    
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(a.getAttribute('aria-current') === 'true' ? '' : a.dataset.age);
  });
  win.addEventListener('popstate', () => show(false));
  show(true);
  return { clear: () => { if (ageOf(win.location.hash, ids)) go(''); } };
}
