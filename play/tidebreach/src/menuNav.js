




export const SCREENS = Object.freeze({
  title: { first: ['#carry', '#deploy'], back: null },
  friends: { first: ['#fDeploy', '#fShare'], back: '#fLeave' },
  missions: { first: ['#mGo'], back: '#mBack' },
  fields: { first: ['#fieldCards button'], back: '#fdBack' },
  opening: { first: ['#openSkip'], back: '#openSkip' },
  way: { first: ['#land'], back: '#wayBack' },
  world: { first: ['#attack'], back: '#toTitle' },
  settings: { first: ['#setSound button'], back: '#setBack' },
  hangar: { first: ['#bays .on'], back: '#fromHangar' },
  report: { first: ['#onward'], back: '#onward' },
  pause: { first: ['#resume'], back: '#resume' },
});

const DIRS = Object.freeze({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] });

export const navKey = (key) => ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' })[key] || null;






export function towards(boxes, at, dir) {
  if (!boxes.length) return -1;
  if (at < 0) return 0;
  const [dx, dy] = DIRS[dir];
  const a = boxes[at];
  let best = -1; let bestD = Infinity;
  boxes.forEach((b, i) => {
    if (i === at) return;
    
    const along = dx ? dx * (b.x + b.w / 2 - a.x - a.w / 2) - (a.w + b.w) / 2 : dy * (b.y + b.h / 2 - a.y - a.h / 2) - (a.h + b.h) / 2;
    const middle = dx ? dx * (b.x + b.w / 2 - a.x - a.w / 2) : dy * (b.y + b.h / 2 - a.y - a.h / 2);
    if (middle <= 1 || along < -Math.min(dx ? a.w : a.h, dx ? b.w : b.h) * 0.6) return;
    const across = dx ? Math.max(0, Math.abs(b.y + b.h / 2 - a.y - a.h / 2) - (a.h + b.h) / 4) : Math.max(0, Math.abs(b.x + b.w / 2 - a.x - a.w / 2) - (a.w + b.w) / 4);
    const d = Math.max(0, along) + across * 3;
    if (d < bestD) { bestD = d; best = i; }
  });
  if (best >= 0) return best;
  return dy ? (at + dy + boxes.length) % boxes.length : at;
}


export function keyAction(screen, key, inText = false) {
  if (!screen) return null;
  if (key === 'Escape') return SCREENS[screen].back ? { act: 'back' } : null;
  const dir = navKey(key);
  if (!dir || (inText && (dir === 'left' || dir === 'right'))) return null;
  return { act: 'go', dir };
}


const BUTTONS = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'lb', 5: 'rb', 6: 'lt', 7: 'rt', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };


export function padHeld(p, menu) {
  const held = new Set();
  for (const [i, word] of Object.entries(BUTTONS)) if (p?.buttons?.[i]?.pressed) held.add(word);
  const [x = 0, y = 0] = (menu && p?.axes) || [];
  if (y < -0.5) held.add('up'); if (y > 0.5) held.add('down');
  if (x < -0.5) held.add('left'); if (x > 0.5) held.add('right');
  return held;
}

export const REPEAT_DELAY_MS = 400;
export const REPEAT_MS = 150;

export function padPresses(since, held, now) {
  const next = {}; const presses = [];
  for (const w of held) {
    if (!(w in since)) { presses.push(w); next[w] = now + REPEAT_DELAY_MS; } else if (DIRS[w] && now >= since[w]) { presses.push(w); next[w] = now + REPEAT_MS; } else next[w] = since[w];
  }
  return { presses, since: next };
}


export function padAction(screen, word) {
  if (DIRS[word]) return { act: 'go', dir: word };
  if (word === 'a') return { act: 'press' };
  if (word === 'b') return SCREENS[screen].back ? { act: 'back' } : null;
  if (word === 'start') return { act: screen === 'pause' ? 'back' : 'press' };
  return null;
}


export const stick = (v = 0) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
