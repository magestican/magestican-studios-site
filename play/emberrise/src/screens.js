



import { CLIMBS, NIGHT_INDEX } from './sim.js';
import { isUnlocked, continueClimb, isNightOpen } from './save.js';

import { SCENES, ENDING } from './story.js';

export const SCREENS = ['title', 'select', 'story', 'play', 'pause', 'tally', 'fallen', 'dawn', 'settings'];

export function initial() {
  return { screen: 'title', climb: 0, run: 0 };
}


const play = (st, climb) => ({ screen: 'play', climb, run: st.run + 1 });





const tell = (st, climb) => ({ screen: 'story', climb, run: st.run, line: 0 });
const begin = (st, climb, save) => (climb > 0 && save?.seen && !save.seen[climb] && SCENES[climb] ? tell(st, climb) : play(st, climb));

const LAST = CLIMBS.length - 1;

export function go(st, action, save) {
  const { screen } = st;
  const type = typeof action === 'string' ? action : action.type;
  switch (screen) {
    case 'title':
      if (type === 'start') return begin(st, continueClimb(save), save);
      if (type === 'climbs') return { ...st, screen: 'select' };
      if (type === 'story') return tell(st, 0);
      if (type === 'settings') return { ...st, screen: 'settings', from: 'title' };
      return st;
    case 'select':
      if (type === 'pick') {
        const i = action.index;
        return isUnlocked(save, i) ? begin(st, i, save) : st;
      }
      
      if (type === 'night') return isNightOpen(save) ? play(st, NIGHT_INDEX) : st;
      if (type === 'back') return { ...st, screen: 'title' };
      return st;
    case 'story':
      if (type === 'next') return st.line + 1 < SCENES[st.climb].lines.length ? { ...st, line: st.line + 1 } : play(st, st.climb);
      if (type === 'skip') return play(st, st.climb);
      if (type === 'back') return { ...st, screen: 'select' };
      return st;
    case 'dawn':
      if (type === 'next') return st.line + 1 < ENDING.lines.length ? { ...st, line: st.line + 1 } : { ...st, screen: 'tally' };
      if (type === 'skip' || type === 'back') return { ...st, screen: 'tally' };
      return st;
    case 'play':
      if (type === 'pause' || type === 'back') return { ...st, screen: 'pause' };
      
      if (type === 'clear' && st.climb === NIGHT_INDEX) return { ...st, screen: 'fallen' };
      if (type === 'clear') return st.climb === LAST ? { ...st, screen: 'dawn', line: 0 } : { ...st, screen: 'tally' };
      if (type === 'fail') return { ...st, screen: 'fallen' };
      return st;
    case 'pause':
      if (type === 'resume' || type === 'back') return { ...st, screen: 'play' };
      if (type === 'retry') return play(st, st.climb);
      if (type === 'climbs') return { ...st, screen: 'select' };
      if (type === 'settings') return { ...st, screen: 'settings', from: 'pause' };
      return st;
    case 'settings':
      
      if (type === 'back') return { ...st, screen: st.from === 'pause' ? 'pause' : 'title' };
      return st;
    case 'tally':
      if (type === 'next') {
        const n = st.climb + 1;
        return n < CLIMBS.length && isUnlocked(save, n) ? begin(st, n, save) : { ...st, screen: 'select' };
      }
      if (type === 'retry') return play(st, st.climb);
      if (type === 'climbs' || type === 'back') return { ...st, screen: 'select' };
      return st;
    case 'fallen':
      if (type === 'retry') return play(st, st.climb);
      if (type === 'climbs' || type === 'back') return { ...st, screen: 'select' };
      return st;
    default:
      return initial();
  }
}


export const runs = (st) => st.screen === 'play';

export const frozen = (st) => ['pause', 'tally', 'fallen'].includes(st.screen) || (st.screen === 'settings' && st.from === 'pause');




const VEIL = { title: 0.38, select: 0.6, story: 0.55, pause: 0.72, tally: 0.72, fallen: 0.72, play: 0, dawn: 0, settings: 0.72 };
export const veilFor = (screen) => VEIL[screen] ?? 0;
