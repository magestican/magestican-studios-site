























export function createOverlayHistory(history, o) {
  const defer = o.defer ?? ((fn) => queueMicrotask(fn));
  let entry = false;
  let closing = false;
  let skip = false;
  let pushAfter = false;
  const safe = (fn) => {
    try { fn(); return true; } catch { return false; }
  };
  return {
    opened() {
      if (entry) { closing = false; return; }
      entry = true;
      if (skip) pushAfter = true;
      else if (!safe(() => history.pushState(null, '', o.url()))) entry = false;
    },
    closed() {
      if (!entry || o.isOpen() || closing) return;
      closing = true;
      defer(() => {
        if (!closing) return;
        closing = false;
        if (o.isOpen()) return;
        entry = false;
        if (pushAfter) { pushAfter = false; return; }
        skip = true;
        if (!safe(() => history.back())) skip = false;
      });
    },
    popstate() {
      if (skip) {
        skip = false;
        if (pushAfter) { pushAfter = false; safe(() => history.pushState(null, '', o.url())); }
        return true;
      }
      if (entry) { entry = false; closing = false; o.closeAll(); return true; }
      return false;
    },
    follow(href) {
      if (!entry || skip || pushAfter) return false;
      entry = false;
      closing = false;
      o.replace(href);
      return true;
    },
    reset() { entry = false; closing = false; skip = false; pushAfter = false; },
    get hasEntry() { return entry; },
  };
}



export const OVERLAYS = [
  {
    sel: '.mg-screen',
    isOpen: (e) => e.dataset.open === '1',
    close: (e) => {
      e.dataset.open = '0';
      e.querySelector('.mg-screen-tab')?.setAttribute('aria-expanded', 'false');
      const hint = e.querySelector('.mg-screen-hint');
      if (hint) hint.hidden = true;
    },
  },
  { sel: '.live-sheet', isOpen: (e) => e.dataset.open === '1', close: (e) => { e.dataset.open = '0'; } },
  { sel: 'details.lang-switch', isOpen: (e) => e.open, close: (e) => { e.open = false; } },
];


export function installOverlayHistory(doc = document, win = window, overlays = OVERLAYS) {
  if (!win.history || !win.MutationObserver) return null;
  const all = () => overlays.flatMap((o) => [...doc.querySelectorAll(o.sel)].map((el) => ({ o, el })));
  const anyOpen = () => all().some(({ o, el }) => o.isOpen(el));
  const h = createOverlayHistory(win.history, {
    url: () => win.location.href,
    isOpen: anyOpen,
    closeAll: () => { for (const { o, el } of all()) if (o.isOpen(el)) o.close(el); },
    replace: (href) => win.location.replace(href),
  });
  let was = anyOpen();
  new win.MutationObserver(() => {
    const now = anyOpen();
    if (now === was) return;
    was = now;
    if (now) h.opened();
    else h.closed();
  }).observe(doc.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-open', 'open'] });
  win.addEventListener('popstate', () => { h.popstate(); was = anyOpen(); });
  win.addEventListener('pageshow', (e) => { if (e.persisted) h.reset(); });
  doc.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target?.closest ? e.target.closest('a[href]') : null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    const u = new URL(a.href, win.location.href);
    if (u.origin !== win.location.origin) return;
    if (u.pathname === win.location.pathname && u.search === win.location.search) return;
    if (h.follow(u.href)) e.preventDefault();
  });
  return h;
}
