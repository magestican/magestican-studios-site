















export function showsTitle(params, { linkRoom = false, framed = false } = {}) {
  if (linkRoom || framed) return false;
  for (const k of ['play', 'train', 'mode', 'seed', 'hand', 'muestra', 'rules', 'watch', 'join']) if (params.has(k)) return false;
  return true;
}


export function navKey(key) {
  return { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[key] || null;
}





export function stepFocus(at, step, n) {
  if (n <= 0) return -1;
  if (at < 0) return 0;
  return (((at + Math.sign(step)) % n) + n) % n;
}


export const STEP = Object.freeze({ up: -1, left: -1, down: 1, right: 1 });





export function boardStep(rows, r, c, word) {
  if (!rows.length) return null;
  if (r < 0) return [0, 0];
  if (word === 'up' || word === 'down') {
    const to = (r + STEP[word] + rows.length) % rows.length;
    return [to, Math.min(c, rows[to] - 1)];
  }
  const to = c + STEP[word];
  return to >= 0 && to < rows[r] ? [r, to] : null;
}







export function handStep(i, word, n) {
  if (!(n > 0)) return 0;
  const at = Math.min(Math.max(Number.isInteger(i) ? i : 0, 0), n - 1);
  if (word === 'left') return at > 0 ? at - 1 : at;
  if (word === 'right') return at < n - 1 ? at + 1 : at;
  return null;
}


export function clampCursor(i, n) {
  if (!(n > 0)) return 0;
  return Math.min(Math.max(Number.isInteger(i) ? i : 0, 0), n - 1);
}

const DEAD = 0.5;

export function padHeld(p) {
  const held = new Set();
  if (!p) return held;
  const on = (i) => !!p.buttons?.[i]?.pressed;
  const [x = 0, y = 0] = p.axes || [];
  if (on(12) || y < -DEAD) held.add('up');
  if (on(13) || y > DEAD) held.add('down');
  if (on(14) || x < -DEAD) held.add('left');
  if (on(15) || x > DEAD) held.add('right');
  if (on(0)) held.add('confirm');
  if (on(1)) held.add('back');
  if (on(9)) held.add('start');
  return held;
}

export const REPEAT_DELAY_MS = 400;
export const REPEAT_MS = 150;
const DIRS = new Set(['up', 'down', 'left', 'right']);

export function padPresses(state, held, now) {
  const prev = state?.since || {};
  const since = {};
  const presses = [];
  for (const w of held) {
    if (!(w in prev)) { presses.push(w); since[w] = { next: now + REPEAT_DELAY_MS }; continue; }
    const s = { ...prev[w] };
    if (DIRS.has(w) && now >= s.next) { presses.push(w); s.next = now + REPEAT_MS; }
    since[w] = s;
  }
  return { presses, state: { since } };
}





export const PAD_KEY = Object.freeze({
  up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', confirm: 'Enter', back: 'Escape', start: 'Escape',
});


export const MENU_CUES = Object.freeze(['tap', 'back', 'toggleOn', 'toggleOff', 'open', 'focus', 'error']);

export const MENU_TAKES = Object.freeze({ tap: 4, focus: 2 });

export const MENU_GAINS = Object.freeze({ tap: 1, back: 1, toggleOn: 1, toggleOff: 1, open: 1, focus: 0.8, error: 1 });


export function menuCue(id) {
  if (/^(menu-resume|leave-room|.*-title|.*-done)$/.test(id)) return 'back';
  if (/^(see-options|title-train|menu-train|menu-options|menu-prizes|menu-friend|result-options)$/.test(id)) return 'open';
  return 'tap';
}


export const TITLE_OUT_MS = 520;

export const RESULT_AFTER_MS = 1100;
