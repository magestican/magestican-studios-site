

import { SCREENS, keyAction, padAction, padHeld, padPresses, towards, stick } from './menuNav.js';

const CONTROLS = 'button, input, [role="button"]';






export function installMenus({ battle, pan }) {
  const names = Object.keys(SCREENS);
  const root = (s) => document.getElementById(s);
  const there = (e) => !!e && !e.disabled && e.getClientRects().length > 0;
  const top = () => names.find((s) => !root(s).hidden) || null;
  const controls = (s) => [...root(s).querySelectorAll(CONTROLS)].filter(there);
  let by = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  
  function using(what) { by = what; document.body.classList.toggle('keys', what === 'keys'); document.body.classList.toggle('pad', what === 'pad'); }

  function focusFirst(s) {
    if (!s || by === 'touch') return; 
    const first = SCREENS[s].first.flatMap((q) => [...root(s).querySelectorAll(q)]).find(there) || controls(s)[0];
    first?.focus({ preventScroll: true });
  }
  function go(s, dir) {
    const list = controls(s);
    const at = list.indexOf(document.activeElement);
    if (at < 0) { focusFirst(s); return; }
    const to = list[towards(list.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }), at, dir)];
    to?.focus({ preventScroll: true });
    to?.scrollIntoView({ block: 'nearest' });
  }
  const click = (e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); 
  function press(s) {
    const e = document.activeElement;
    if (!root(s).contains(e) || !there(e)) focusFirst(s); else if (e.tagName !== 'INPUT') click(e);
  }
  function act(s, a) {
    if (a.act === 'go') go(s, a.dir); else if (a.act === 'press') press(s); else root(s).querySelector(SCREENS[s].back).click();
  }

  
  let was = null;
  const watch = () => { const s = top(); if (s === was) return; was = s; if (s) focusFirst(s); else document.activeElement?.blur?.(); };
  const seen = new MutationObserver(watch);
  for (const s of names) seen.observe(root(s), { attributes: true, attributeFilter: ['hidden'] });
  watch();

  addEventListener('pointerdown', (e) => using(e.pointerType === 'touch' ? 'touch' : 'mouse'), true);
  
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    using('keys');
    const s = top();
    if (s && document.activeElement === document.body && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); focusFirst(s); return; }
    const a = keyAction(s, e.key, document.activeElement?.tagName === 'INPUT');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    act(s, a);
  }, true);

  let since = {}; let last = 0;
  requestAnimationFrame(function poll(now) {
    requestAnimationFrame(poll);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const pad = [...(navigator.getGamepads?.() || [])].find((g) => g?.connected);
    if (!pad) { since = {}; return; }
    let s = top();
    const r = padPresses(since, padHeld(pad, !!s), now);
    since = r.since;
    if (r.presses.length) using('pad');
    for (const w of r.presses) {
      s = top();
      if (!s) battle(w); else { const a = padAction(s, w); if (a) act(s, a); }
    }
    if (!top()) {
      const x = stick(pad.axes[0]) || stick(pad.axes[2]); const y = stick(pad.axes[1]) || stick(pad.axes[3]);
      if (x || y) { using('pad'); pan(x, y, dt); }
    }
  });

  return {
    top,
    
    back() { const s = top(); if (s && SCREENS[s].back) root(s).querySelector(SCREENS[s].back).click(); },
    
    keep(draw) {
      const e = document.activeElement;
      const key = e?.id ? `#${CSS.escape(e.id)}` : Object.entries(e?.dataset || {}).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
      draw();
      if (key && document.activeElement !== e) document.querySelector(`.deck:not([hidden]) ${key}`)?.focus({ preventScroll: true });
    },
  };
}
