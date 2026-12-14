



import { CLIMBS } from './sim.js';
import { isUnlocked, continueClimb } from './save.js';

export const SCREENS = ['title', 'select', 'play', 'pause', 'tally', 'fallen'];

export function initial() {
  return { screen: 'title', climb: 0, run: 0 };
}


const play = (st, climb) => ({ screen: 'play', climb, run: st.run + 1 });

export function go(st, action, save) {
  const { screen } = st;
  const type = typeof action === 'string' ? action : action.type;
  switch (screen) {
    case 'title':
      if (type === 'start') return play(st, continueClimb(save));
      if (type === 'climbs') return { ...st, screen: 'select' };
      return st;
    case 'select':
      if (type === 'pick') {
        const i = action.index;
        return isUnlocked(save, i) ? play(st, i) : st;
      }
      if (type === 'back') return { ...st, screen: 'title' };
      return st;
    case 'play':
      if (type === 'pause' || type === 'back') return { ...st, screen: 'pause' };
      if (type === 'clear') return { ...st, screen: 'tally' };
      if (type === 'fail') return { ...st, screen: 'fallen' };
      return st;
    case 'pause':
      if (type === 'resume' || type === 'back') return { ...st, screen: 'play' };
      if (type === 'retry') return play(st, st.climb);
      if (type === 'climbs') return { ...st, screen: 'select' };
      return st;
    case 'tally':
      if (type === 'next') {
        const n = st.climb + 1;
        return n < CLIMBS.length && isUnlocked(save, n) ? play(st, n) : { ...st, screen: 'select' };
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




const VEIL = { title: 0.38, select: 0.6, pause: 0.72, tally: 0.72, fallen: 0.72, play: 0 };
export const veilFor = (screen) => VEIL[screen] ?? 0;
