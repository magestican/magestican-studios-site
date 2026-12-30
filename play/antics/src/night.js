



import { FINDS } from './play.js';
import { nightOf } from './sim/hours.js';
import { mineOf } from './sim/mine.js';

export const RESTS = 0.6; 
export const GONE = 4; 
export const PATIENCE = 20; 
const MANY = 3; 
export const ROUND = ['mine', 'walker', 'nap', 'digger', 'leaf', 'guard', 'soldier', 'wash']; 

export const createWalk = () => ({ going: false, waited: 0, left: [], found: 0, ask: null, over: false, told: 0, says: null, on: 0, held: 0, missing: 0 });
const night = (c) => nightOf(c) > 0.5;
const isOne = (c, id, a) => (id === 'mine' ? mineOf(c).some((m) => m.id === a.id) : !!FINDS[id].is(c, a));
const here = (c, id) => (id === 'queen' ? !c.founding : c.ants.some((a) => isOne(c, id, a)));

export const rightOnes = (W, c) => (!W.ask ? [] : W.ask === 'queen' ? [{ queen: true }] : c.ants.filter((a) => isOne(c, W.ask, a)).map((a) => ({ ant: a.id })));


const next = (W, c) => (W.found < MANY - 1 ? W.left.find((id) => here(c, id)) ?? (W.waited > PATIENCE ? 'queen' : null) : 'queen');
function ask(W, id) { Object.assign(W, { ask: id ?? null, on: 0, held: 0, missing: 0 }); }
const ASKS = 2; 

export const invites = (W, c) => night(c) && !c.founding && !W.going && !W.over && W.told < ASKS;

export function sheSays(W, id) { if (W.says === 'torch' && id !== 'torch') W.told++; W.says = id; }

export function begin(W, c) {
  if (!night(c) || c.founding || W.over || W.going) return false;
  W.left = ROUND.filter((id) => id !== (mineOf(c).length ? 'walker' : 'mine')); 
  W.going = true; ask(W, next(W, c));
  return true;
}

export function keepUp(W, c, dt) {
  if (!night(c)) { if (W.over || W.going || W.told) Object.assign(W, createWalk()); return; }
  if (!W.going) return;
  if (!W.ask) { W.waited += dt; ask(W, next(W, c)); return; }
  W.missing = here(c, W.ask) ? 0 : W.missing + dt;
  if (W.missing > GONE) ask(W, next(W, c));
}

export function shine(W, c, at, dt) {
  if (!W.ask) return null;
  const right = (id) => { const a = c.ants.find((o) => o.id === id); return !!a && isOne(c, W.ask, a); };
  const on = W.ask === 'queen' ? (at.queen ? 'queen' : 0) : at.ants.includes(W.on) && right(W.on) ? W.on : at.ants.find(right) ?? 0;
  if (on !== W.on) Object.assign(W, { on, held: 0 });
  if (!on) return null;
  W.held += dt;
  if (W.held < RESTS) return null;
  const id = W.ask;
  W.left = W.left.filter((o) => o !== id); W.found++; W.waited = 0;
  if (id === 'queen') { W.over = true; W.going = false; ask(W, null); } else ask(W, next(W, c));
  return { id, at: on === 'queen' ? { queen: true } : { ant: on }, last: W.over };
}
