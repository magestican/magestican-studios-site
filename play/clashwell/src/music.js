




import { ARENA_IDS } from '../../../web-engine/clashwell/tour.js';


export const MUSIC_TRACKS = Object.freeze(['title', ...ARENA_IDS, 'results']);


export function musicFor(screen, arena) {
  if (screen === 'end') return 'results';
  if (screen === 'match' && ARENA_IDS.includes(arena)) return arena;
  return 'title';
}


export function followTrack(music, id) {
  if (!music || music.track() === id) return false;
  music.setTrack(id);
  return true;
}


export function followSound(music, soundOn) {
  if (!music) return false;
  if (music.isOn() !== !!soundOn) music.setOn(!!soundOn);
  return music.isOn();
}
