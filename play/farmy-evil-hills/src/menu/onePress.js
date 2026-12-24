













export const DOUBLE_MS = 450;

export const SAME_SPOT = 56;

export const OVER_MS = 700;





export function pressCounts(p, screen) {
  if (!screen || !(screen.shownAt > 0)) return true;
  if (p.madeAt < screen.shownAt) return false;
  const age = p.madeAt - screen.shownAt;
  if (screen.name === 'over') return age >= OVER_MS;
  if (age >= DOUBLE_MS || screen.x == null) return true;
  return Math.hypot(p.x - screen.x, p.y - screen.y) > SAME_SPOT;
}





export function installOnePress({ name, win = window, clock = () => performance.now() }) {
  let screen = { name: name(), shownAt: 0, x: null, y: null };
  let last = { x: null, y: null };
  let dropping = false;
  const drop = (e) => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };

  const down = (e) => {
    if (e.isTrusted === false) return;
    const t = e.changedTouches ? e.changedTouches[0] : e;
    const press = { madeAt: e.timeStamp, x: t.clientX, y: t.clientY };
    dropping = !pressCounts(press, screen);
    if (dropping) drop(e); else last = press;
  };
  const click = (e) => {
    
    if (e.isTrusted === false || e.detail === 0) return;
    if (dropping) drop(e);
  };
  
  win.addEventListener('pointerdown', down, { capture: true });
  win.addEventListener('touchstart', down, { capture: true, passive: false });
  win.addEventListener('click', click, true);

  return {
    
    shown() {
      const now = name();
      const mine = { name: now, shownAt: clock(), x: last.x, y: last.y };
      screen = mine;
      const frame = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
      if (frame) frame(() => { if (screen === mine) mine.shownAt = clock(); });
    },
    get screen() { return screen; },
  };
}
