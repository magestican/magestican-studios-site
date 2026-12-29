




import { claimUiSounds, playFile, preloadFiles, readyEarly, stopFile } from '../../../../web-engine/brand/uiSound.js';
import { ARENA_SOUND } from './cues.js';


export const MUSIC_MANIFEST = new URL('../../assets/ring-music/music.json', import.meta.url);


export const TAKES = Object.freeze({
  
  move: 4, turn: 4, drop: 4, land: 4, awake: 3, fuse: 3, sweat: 2, wobble: 1, snore: 2,
  
  'pop-1': 4, 'pop-2': 4, 'pop-3': 3, 'pop-4': 3, 'pop-5': 2,
  jab: 4, cross: 4, kick: 3, launcher: 3, 'taken-1': 4, 'taken-2': 4, 'taken-3': 3, 'taken-4': 3,
  'special-rosie': 1, 'special-marlo': 1, 'special-wick': 1, 'special-juno': 1, 'special-pip': 1,
  
  tray: 6, 'tray-near': 1, flats: 3, block: 3, clash: 1, 'clash-won': 1,
  
  ready: 1, hurry: 1, ko: 1, dizzy: 1, 'cap-won': 1, win: 1, lose: 1,
  
  'answer-garden': 1, 'answer-harbour': 1, 'answer-grove': 1, 'answer-square': 1, 'answer-fair': 1,
  'bed-garden': 1, 'bed-harbour': 1, 'bed-grove': 1, 'bed-square': 1, 'bed-fair': 1,
  
  focus: 4, press: 3, back: 3, pause: 1, 'carry-on': 1, friend: 1,
  'pick-rosie': 1, 'pick-marlo': 1, 'pick-wick': 1, 'pick-juno': 1, 'pick-pip': 1,
});




export const GAINS = Object.freeze({ move: -11, turn: -11, land: -6, awake: -3, tray: -3, block: -3, clash: -3,
  'pop-1': 3, 'pop-2': 3, 'pop-3': 3, 'pop-4': 2, 'pop-5': 1,
  'bed-garden': -12, 'bed-harbour': -12, 'bed-grove': -12, 'bed-square': -12, 'bed-fair': -12 });
const BED_SECONDS = 10;

const SAME_MS = 50;

export const fileFor = (id, take, ext) => `${id}_${String(take + 1).padStart(2, '0')}.${ext}`;
const isBed = (id) => id.startsWith('bed-');
const gainOf = (id) => 10 ** ((GAINS[id] ?? 0) / 20);

function readable() {
  try { return new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a'; } catch { return 'm4a'; }
}

export function createBand({ base = new URL('../../assets/ring/', import.meta.url), ext = readable(), random = Math.random, now = () => performance.now(), play = playFile } = {}) {
  const urls = Object.fromEntries(Object.entries(TAKES).map(([id, n]) => [id, Array.from({ length: n }, (_, i) => new URL(fileFor(id, i, ext), base).href)]));
  
  for (const id of ['press', 'ready']) urls[id].forEach(readyEarly);
  preloadFiles(Object.keys(urls).filter((id) => !isBed(id)).flatMap((id) => urls[id]));
  const last = {};
  const asked = new Map();
  let bed = null;
  const api = {
    
    play({ id, after = 0, pan = 0 }) {
      const list = urls[id];
      if (!list) return false;
      const t = now();
      const key = `${id}|${after}`;
      if (t - (asked.get(key) ?? -Infinity) < SAME_MS) return false;
      asked.set(key, t);
      let i = Math.floor(random() * list.length) % list.length;
      if (list.length > 1 && i === last[id]) i = (i + 1) % list.length;
      last[id] = i;
      return play(list[i], gainOf(id), 1, { after, pan });
    },
    
    place(arena) {
      const id = arena && ARENA_SOUND[arena] ? `bed-${ARENA_SOUND[arena]}` : null;
      if (id === bed) return;
      if (bed) stopFile(urls[bed][0]);
      bed = id && play(urls[id][0], gainOf(id), 1, { loop: BED_SECONDS }) ? id : null;
    },
  };
  
  claimUiSounds((name) => { api.play({ id: name === 'back' ? 'back' : 'press' }); });
  return api;
}
