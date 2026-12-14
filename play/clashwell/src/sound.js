

















import { CLOSING_TICKS } from './fx.js';

export const MENU_CUES = Object.freeze(['tap', 'back', 'toggleOn', 'toggleOff', 'open', 'focus']);
const BACK_IDS = new Set(['select-back', 'leave-room', 'quit', 'to-title']);


export function menuCue(id, soundOn) {
  if (id === 'pad' || String(id).startsWith('pad-')) return null;
  if (id === 'sound' || id === 'sound-title') return soundOn ? 'toggleOn' : 'toggleOff';
  if (BACK_IDS.has(id)) return 'back';
  if (id === 'pick-fighter') return 'open';
  return 'tap';
}









export const MUSIC_TRACKS = Object.freeze(['title', 'cloud', 'harbour', 'grove', 'globe', 'fair', 'results']);
const ARENA_MUSIC = new Set(['cloud', 'harbour', 'grove', 'globe', 'fair']);


export function musicFor(screen, arena) {
  if (screen === 'end') return 'results';
  if (screen === 'match' && ARENA_MUSIC.has(arena)) return arena;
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



export const SILENT_EVENTS = Object.freeze(['over', 'twist-end']);






const TWIST_CUES = Object.freeze({ breeze: 'breeze', tide: 'tide', firefly: 'firefly', melt: 'melt', wheel: 'wheel' });



export const MEGA_CUES = Object.freeze(['twistSign', ...Object.values(TWIST_CUES), 'star', 'jar', 'mega', 'pal']);

const chainCue = (steps) => (steps >= 4 ? 'chain4' : `chain${steps}`);


export function cueFor(e, mine) {
  const ownHands = mine === null || e.player === mine;
  switch (e.type) {
    case 'lock':
      if (!ownHands) return null;
      if (e.steps.length === 0) return mine === null ? null : 'lock';
      
      if (e.steps.length === 1) return e.pal ? 'pal' : 'clear';
      return chainCue(e.steps.length);
    case 'rise': return ownHands ? 'rise' : null;
    case 'fire': return e.kind === 'heavy' ? 'heavy' : 'light';
    case 'clash': return 'clash';
    case 'land': return 'hit';
    case 'squeeze': return 'squeeze';
    case 'round': return e.winner === null ? null : 'ko';
    case 'start': return 'start';
    
    case 'star': return ownHands ? 'star' : null;
    case 'jar': return ownHands ? 'jar' : null;
    case 'mega': return 'mega';
    case 'twist-sign': return 'twistSign';
    case 'twist': return TWIST_CUES[e.kind] ?? null;
    default: return null;
  }
}






export const FIGHT_CUES = Object.freeze(['dizzy', 'cheer']);


export function fightCues(e) {
  if (e.type !== 'round' || e.winner === null || e.winner === undefined) return [];
  return [{ cue: 'dizzy', afterMs: 450 }, { cue: 'cheer', afterMs: 750 }];
}






export function incomingCue(attacks, mine) {
  if (mine === null || mine === undefined || !attacks) return null;
  return attacks.some((a) => a.from !== mine && a.left === CLOSING_TICKS - 1) ? 'incoming' : null;
}


export function pieceCue(before, after) {
  if (!before || !after) return null;
  if (after.rot !== before.rot) return 'turn';
  return after.x !== before.x ? 'move' : null;
}





export function createCuePlayer(play, now = () => performance.now(), gapMs = 50) {
  const last = new Map();
  return (cue) => {
    if (!cue) return false;
    const at = now();
    if (at - (last.get(cue) ?? -Infinity) < gapMs) return false;
    last.set(cue, at);
    return play(cue);
  };
}
