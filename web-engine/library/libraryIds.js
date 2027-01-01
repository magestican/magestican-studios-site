









export const LIBRARY_GAME_IDS = Object.freeze([
  'team-bonding', 'farmy-evil-hills', 'farmykart', 'farmy-scrabble',
  'farmy-crosswords', 'farmy-chess', 'farmy-checkers', 'farmy-ludo', 'minesweeper', 'gomoku',
  'word-chain', 'truco', 'buraco', 'conga', 'koikoi', 'shogi', 'xiangqi', 'go', 'zelakas', '2d-fighter-ex', 'farmy-moon-life',
  'silk-and-seam', 'dachis', 'space-95', 'glassbreak', 'farmy-five', 'farmy-hive', 'farmy-herds', 'farmy-furrows',
  
  
  'rex-rampage', 'lamplighters', 'fossick', 'clashwell', 'abc-jam',
  'flipwake', 'tiny-throttle', 'glimmercoil', 'ringtitans', 'mossbeard',
  'scribble-slurp', 'emberrise', 'sparkle-scrub', 'antics', 'mages-story',
  'bluesong',
  'right-there',
  'tidebreach',
  'ringtitans-duel',
  'te-vi',
  'siete-gemas',
  'the-bear-you-drew',
]);

const IDS = new Set(LIBRARY_GAME_IDS);

export const SUB_GAMES = Object.freeze({
  'farmy-crosswords': Object.freeze({
    five: 'farmy-five', hive: 'farmy-hive', herds: 'farmy-herds', furrows: 'farmy-furrows',
  }),
});





export const PLAY_DIRS = Object.freeze({
  farmyshoot: 'team-bonding',
  'farmy-evil-hills': 'farmy-evil-hills', farmykart: 'farmykart', 'farmy-tiles': 'farmy-scrabble',
  'farmy-crosswords': 'farmy-crosswords', 'farmy-chess': 'farmy-chess',
  'farmy-checkers': 'farmy-checkers', 'farmy-ludo': 'farmy-ludo', minesweeper: 'minesweeper',
  gomoku: 'gomoku', 'word-chain': 'word-chain', truco: 'truco', buraco: 'buraco', conga: 'conga', koikoi: 'koikoi', shogi: 'shogi', xiangqi: 'xiangqi', go: 'go',
  zelakas: 'zelakas', '2d-fighter-ex': '2d-fighter-ex', 'farmy-moon-life': 'farmy-moon-life',
  'silk-and-seam': 'silk-and-seam', dachis: 'dachis', 'space-95': 'space-95',
  glassbreak: 'glassbreak',
  'rex-rampage': 'rex-rampage', lamplighters: 'lamplighters', fossick: 'fossick', clashwell: 'clashwell', 'abc-jam': 'abc-jam',
  'polarity-shmup': 'flipwake', 'tiny-throttle': 'tiny-throttle', glowtail: 'glimmercoil', 'titan-bash': 'ringtitans', mossbeard: 'mossbeard',
  'scribble-slurp': 'scribble-slurp', emberrise: 'emberrise', 'sparkle-scrub': 'sparkle-scrub', antics: 'antics', 'mages-story': 'mages-story',
  bluesong: 'bluesong',
  'right-there': 'right-there',
  'ringtitans-duel': 'ringtitans-duel',
  'te-vi': 'te-vi',
  'tidebreach': 'tidebreach',
  'siete-gemas': 'siete-gemas',
  'abc-jam/bear': 'the-bear-you-drew',
});





export const LANDING_PAGES = Object.freeze({
  farmyshoot: 'team-bonding', 'farmy-evil-hills': 'farmy-evil-hills',
  farmykart: 'farmykart', 'farmy-tiles': 'farmy-scrabble', 'farmy-crosswords': 'farmy-crosswords',
  'farmy-chess': 'farmy-chess', 'farmy-checkers': 'farmy-checkers', 'farmy-ludo': 'farmy-ludo',
  minesweeper: 'minesweeper', gomoku: 'gomoku', 'word-chain': 'word-chain', truco: 'truco', buraco: 'buraco', conga: 'conga', koikoi: 'koikoi', shogi: 'shogi', xiangqi: 'xiangqi', go: 'go',
  'zelakas-in-space': 'zelakas', '2d-fighter-ex': '2d-fighter-ex', 'farmy-moon-life': 'farmy-moon-life',
  'silk-and-seam': 'silk-and-seam', dachis: 'dachis', 'space-95': 'space-95', emberpane: 'glassbreak', 'farmy-five': 'farmy-five', 'farmy-hive': 'farmy-hive',
  'farmy-herds': 'farmy-herds', 'farmy-furrows': 'farmy-furrows',
});


export function gameIdForPage(slug) {
  return typeof slug === 'string' && Object.prototype.hasOwnProperty.call(LANDING_PAGES, slug) ? LANDING_PAGES[slug] : null;
}


export function gameIdForPlayDir(dir) {
  return typeof dir === 'string' && Object.prototype.hasOwnProperty.call(PLAY_DIRS, dir) ? PLAY_DIRS[dir] : null;
}






const FOLDED = Object.freeze({});


export function tileOf(id) {
  if (!isLibraryId(id)) return null;
  return Object.prototype.hasOwnProperty.call(FOLDED, id) ? FOLDED[id] : id;
}


export function isLibraryId(id) {
  return typeof id === 'string' && IDS.has(id);
}



export const DOOR_DIRS = Object.freeze({
  guesswise: 'farmy-five', combword: 'farmy-hive', groupseek: 'farmy-herds', gridseek: 'farmy-furrows',
});





export function resolveGameId(baseId, search = '', path = '') {
  if (!isLibraryId(baseId)) return null;
  const subs = Object.prototype.hasOwnProperty.call(SUB_GAMES, baseId) ? SUB_GAMES[baseId] : null;
  if (!subs) return baseId;
  let g = null;
  try { g = new URLSearchParams(search).get('g'); } catch { g = null; }
  if (g && Object.prototype.hasOwnProperty.call(subs, g)) return subs[g];
  const dir = /^\/play\/([^/]+)\//.exec(typeof path === 'string' ? path : '')?.[1];
  const door = dir && Object.prototype.hasOwnProperty.call(DOOR_DIRS, dir) ? DOOR_DIRS[dir] : null;
  return door && Object.values(subs).includes(door) ? door : baseId;
}
