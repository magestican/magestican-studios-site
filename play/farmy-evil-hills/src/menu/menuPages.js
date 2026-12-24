








export const PAGES = Object.freeze({
  boot: ['home', 'friend', 'options', 'keys'],
  paused: ['home', 'options', 'keys', 'papers', 'paper'],
});

export const SHARED = Object.freeze({ options: 'pgOptions', keys: 'pgKeys' });
const CARD = Object.freeze({ boot: 'bootCard', paused: 'pauseCard' });


export function pageOf(card, page) {
  return (PAGES[card] || []).includes(page) ? page : 'home';
}





export function installMenuPages({ doc = document, onShow = () => {} } = {}) {
  
  const first = [...(doc.querySelectorAll?.('#bootCard > .menuPage') || [])].find((p) => !p.hidden);
  const at = { boot: first ? first.dataset.page : 'home', paused: 'home' };
  const cardOf = (el) => (el.closest('#pauseCard') ? 'paused' : 'boot');

  function show(card, wanted) {
    const root = doc.getElementById(CARD[card]);
    if (!root) return;
    const page = pageOf(card, wanted);
    const shared = SHARED[page] && doc.getElementById(SHARED[page]);
    if (shared && shared.parentElement !== root) root.appendChild(shared);
    for (const p of root.querySelectorAll('.menuPage')) p.hidden = p.dataset.page !== page;
    root.scrollTop = 0;
    const from = at[card];
    at[card] = page;
    onShow(card, page, from);
  }

  doc.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-open]');
    if (b) show(cardOf(b), b.dataset.open);
  });
  return { show, page: (card) => at[card] };
}
