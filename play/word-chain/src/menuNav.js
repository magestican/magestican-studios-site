















export function showsTitle(params, { linkRoom = false, framed = false } = {}) {
  if (linkRoom || framed) return false;
  for (const k of ['go', 'mode', 'words', 'watch', 'join', 'room']) if (params.has(k)) return false;
  return true;
}


export const TITLE_BUTTONS = Object.freeze(['daily-open', 'dead-from-title', 'ride-open', 'start', 'friend-open', 'prizes-open', 'settings-open']);


export const MENU_BUTTONS = Object.freeze(['menu-resume', 'new-game', 'give-up', 'menu-room', 'menu-options', 'menu-title']);


export function screenOf({ dead = false, daily = false, boards = [], title = false } = {}) {
  if (dead) return 'dead';
  if (daily) return 'daily';
  return boards.at(-1) ?? (title ? 'title' : 'game');
}


export function oneBack(screen) {
  return { title: 'none', daily: 'daily', dead: 'dead', game: 'title' }[screen] ?? 'board';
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







export function resumeDeadline(held, key, now) {
  if (!held || held.key == null || held.key !== key || !(held.left > 0)) return null;
  return now + held.left;
}






export function canPauseClock(mode) {
  return mode === 'bot' || mode === 'local';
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


export const MENU_CUES = Object.freeze(['tap', 'back', 'toggleOn', 'toggleOff', 'open', 'focus', 'error', 'tick']);

export const MENU_GAINS = Object.freeze({
  tap: 1, back: 1, toggleOn: 1, toggleOff: 1, open: 1, focus: 0.8, error: 1, tick: 1,
});


export function menuCue(id) {
  if (id === 'menu-resume' || id === 'leave-room' || id === 'menu-title') return 'back';
  if (['friend-open', 'prizes-open', 'settings-open', 'menu-options'].includes(id)) return 'open';
  return 'tap';
}
