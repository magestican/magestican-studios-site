







export const DOOR_TAKES = Object.freeze({ type: 4, trail: 4, word: 2, special: 2, reject: 2, win: 1 });
export const DOOR_SFX = Object.freeze(Object.keys(DOOR_TAKES));






export function doorCue(event) {
  switch (event) {
    case 'type': return 'type';
    case 'trail': return 'trail';
    case 'word':
    case 'hint': return 'word';
    case 'pangram':
    case 'spangram': return 'special';
    case 'reject': return 'reject';
    case 'win': return 'win';
    default: return null;
  }
}



const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

export function trailRate(index = 0) {
  const i = Math.max(0, Math.min(PENTA.length - 1, Math.floor(Number(index) || 0)));
  return 2 ** (PENTA[i] / 12);
}





export function doorPlayer(play, isOn) {
  return (event, opts) => {
    const cue = doorCue(event);
    if (!cue || !isOn()) return false;
    return play(cue, cue === 'trail' ? trailRate(opts?.index) : 1);
  };
}


export function doorAudioDir(slug, kind) {
  return `../assets/${kind}/${slug}/`;
}
