








const SIGNS = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'];

export function whenPerson(win = globalThis.window) {
  return new Promise((resolve) => {
    
    if (!win?.addEventListener || win.navigator?.userActivation?.hasBeenActive || win.scrollY > 0) { resolve(); return; }
    const seen = (e) => {
      
      if (e?.type === 'scroll' && e.target !== win.document) return;
      for (const s of SIGNS) win.removeEventListener(s, seen, true);
      resolve();
    };
    for (const s of SIGNS) win.addEventListener(s, seen, { capture: true, passive: true });
  });
}
