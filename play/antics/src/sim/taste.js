




import { LEAVES } from './species.js';

export const FIRST_LOVE = 'petal'; 
export const LOVED = 28; 
export const KEEN = 1.25; 
const DAY = 86400;

export const loved = (c, kind) => kind === c.loves;

export function nextLove(c) {
  const kinds = Object.keys(LEAVES).filter((k) => LEAVES[k].like > 0 && !c.refused.includes(k) && k !== c.loves);
  c.hadLove = [...(c.hadLove ?? []), c.loves];
  let free = kinds.filter((k) => !c.hadLove.includes(k));
  if (!free.length) { c.hadLove = [c.loves]; free = kinds; }
  c.loves = free[c.delivered % free.length] ?? c.loves;
  c.lovedFor = 0;
}

export function tasted(c, kind) { if (loved(c, kind) && ++c.lovedFor >= LOVED) nextLove(c); }

export function tasteAway(c, seconds) { if (seconds >= DAY) nextLove(c); }
export const keen = (a) => a.keen && (a.carry || a.why === 'trail' || a.why === 'fetch');
