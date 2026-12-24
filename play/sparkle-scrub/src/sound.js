








export const SFX_TAKES = Object.freeze({
  rub_dust: 3, rub_mud: 3, rub_sand: 3, rub_goo: 3, squeak: 3, glint: 4, shine: 2,
  scurry: 3, hop: 2, flutter: 2, shake: 2, wipe: 3, pop: 4,
  whoosh: 2, launch: 2, hatch: 1, ring: 2, twirl: 2, roll: 2, row: 1,
  catch: 3, gem: 2, unlock: 1, 
});


export const MENU_CUES = Object.freeze(['tap', 'back', 'slot', 'sound']);
export const MENU_TAKES = Object.freeze({ tap: 2, slot: 3 });

export const MUSIC_TRACKS = Object.freeze(['wash']);





export const MUSIC_LEVEL = 0.26;


export const RUB_GAP_MS = 150;


export function rubFor(dirt) {
  const name = `rub_${dirt}`;
  return Object.prototype.hasOwnProperty.call(SFX_TAKES, name) ? name : null;
}


export function fleeFor(move) {
  if (move === 'hop') return 'hop';
  if (move === 'fly') return 'flutter';
  return 'scurry';
}


const ACT_SOUND = Object.freeze({
  zoom: 'whoosh', fly: 'whoosh', sail: 'whoosh', launch: 'launch', hatch: 'hatch', ring: 'ring',
  spin: 'twirl', wobble: 'twirl', shake: 'shake',
});
export function actFor(act) {
  return Object.prototype.hasOwnProperty.call(ACT_SOUND, act) ? ACT_SOUND[act] : null;
}





export function createGap(gap) {
  let last = -Infinity;
  return (t) => {
    if (t - last < gap) return false;
    last = t;
    return true;
  };
}


export function followSound(music, soundOn) {
  if (!music) return false;
  if (music.isOn() !== !!soundOn) music.setOn(!!soundOn);
  return music.isOn();
}
