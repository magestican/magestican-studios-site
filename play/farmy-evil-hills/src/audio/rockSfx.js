




import { makeTakes } from './takes.js';

export const ROCK_TAKES = Object.freeze({
  cableSnap: ['cableSnap_01.m4a', 'cableSnap_02.m4a'],
  rockDeck: ['rockDeck_01.m4a', 'rockDeck_02.m4a'],
  
  
  rockHorse: ['rockHorse_01.m4a', 'rockHorse_02.m4a'],
});


const BY_MOMENT = { cut: 'cableSnap', missed: 'rockDeck', crushed: 'rockHorse' };

export function makeRockSfx(rig) {
  const t = makeTakes(ROCK_TAKES, rig);
  return {
    load: t.load,
    
    play: (moment, o) => t.play(BY_MOMENT[moment], o),
    get ready() { return t.ready; },
    get failure() { return t.failure; },
    get byEffect() { return t.byEffect; },
  };
}

export const rockSfx = makeRockSfx();
