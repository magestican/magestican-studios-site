


import { ROOMS_LAYOUT, ROOM_ART, centre } from './rooms.js';
import { TEXT } from './menuText.js';

export function titleMenu(hasSave) {
  return hasSave ? ['continue', 'prologue', 'startAgain', 'openSettings'] : ['start', 'openSettings'];
}


export function titleGrey(s) {
  return s ? Math.min(0.85, Math.max(0, s.spent.length - s.restored) * 0.17) : 0;
}


export function backTarget({ ring, panel, held, screen }) {
  if (panel === 'confirm') return 'confirm';
  if (panel) return 'panel';
  if (ring) return 'ring';
  if (held) return 'held';
  return screen === 'play' ? 'settings' : null;
}

export function stepIndex(n, i, d) {
  if (n === 0) return -1;
  if (i < 0) return d > 0 ? 0 : n - 1;
  return (i + d + n) % n;
}


export function targetsInOrder(room) {
  const r = ROOMS_LAYOUT[room];
  const of = (kind, zones) => Object.entries(zones).map(([id, poly]) => {
    const [x, y] = centre(poly);
    return { kind, id, poly, x, y };
  });
  return [...of('hotspot', r.hotspots), ...of('exit', r.exits)].sort((a, b) => a.x - b.x || a.y - b.y);
}

const NAMES = { burdock: 'Elder Burdock', thistledown: 'Mrs Thistledown', grimbold: 'Sir Grimbold', gulp: 'Old Gulp',
  queen: 'The Moth Queen', hush: 'The Hush', emberwing: 'Firebird', lumen: 'Swan', silverbough: 'Hind',
  'spire-view': 'The far spire', 'note-night': 'Night note' };

export function spotName(kind, id) {
  if (kind === 'exit') return TEXT.exit.replace('{name}', ROOM_ART[id].name);
  return NAMES[id] || id[0].toUpperCase() + id.slice(1);
}


const PAD = [[0, 'confirm'], [1, 'back'], [9, 'settings'], [12, 'prev'], [13, 'next'], [14, 'prev'], [15, 'next']];
export function padPresses(before, now) {
  return PAD.filter(([i]) => now?.buttons[i]?.pressed && !before?.buttons[i]?.pressed).map(([, a]) => a);
}




export function ringPlace(x, y, w, h, winW, winH, gap = 28, edge = 16) {
  const keep = (v, size, max) => Math.max(edge, Math.min(max - size - edge, v));
  if (x + gap + w <= winW - edge) return { left: x + gap, top: keep(y - h / 2, h, winH) };
  if (x - gap - w >= edge) return { left: x - gap - w, top: keep(y - h / 2, h, winH) };
  const left = keep(x - w / 2, w, winW);
  return { left, top: y - gap - h >= edge ? y - gap - h : keep(y + gap, h, winH) };
}

export const STILL_KEY = 'mossbeard-still';
export function loadStill(store, system) {
  try {
    const v = store?.getItem(STILL_KEY);
    return v === '1' ? true : v === '0' ? false : !!system;
  } catch { return !!system; }
}
export function setStill(v, store) {
  try { store?.setItem(STILL_KEY, v ? '1' : '0'); } catch {  }
  return !!v;
}


export const MOTES = Object.freeze([[12, 62, 9], [21, 40, 12], [28, 74, 10], [34, 55, 14], [43, 68, 11], [50, 33, 13],
  [57, 76, 9], [63, 58, 12], [70, 70, 15], [79, 63, 10], [86, 44, 13], [92, 72, 11]]);
