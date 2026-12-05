





import { HAND } from './world.js';

export const BOW_KEY = 'mossbeard-bowed-v1';


export const PEOPLE = Object.freeze(Object.fromEntries(Object.entries(HAND)
  .map(([room, spots]) => [room, Object.keys(spots).filter((id) => spots[id] === 'talkTo' || spots[id] === 'bowTo')])
  .filter(([, who]) => who.length)));

const SAYS_SO = new Set(['use-mire-lumen']); 
const key = (room, who) => `${room}:${who}`;


export function bowsTo(s, a, r, greeted) {
  if (a.verb !== 'use' || a.item || !s.flags.includes('have-hat')) return null;
  if (!PEOPLE[s.room]?.includes(a.target)) return null;
  if (SAYS_SO.has(r.line)) return a.target;
  return greeted.includes(key(s.room, a.target)) ? null : a.target;
}

export function loadGreeted(storage) {
  try {
    const list = JSON.parse(storage?.getItem(BOW_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((k) => typeof k === 'string' && PEOPLE[k.split(':')[0]]?.includes(k.split(':')[1])) : [];
  } catch { return []; }
}

export function greet(storage, greeted, room, who) {
  const next = greeted.includes(key(room, who)) ? greeted : [...greeted, key(room, who)];
  try { storage?.setItem(BOW_KEY, JSON.stringify(next)); } catch {  }
  return next;
}

export function forgetGreeted(storage) {
  try { storage?.removeItem(BOW_KEY); } catch {  }
}
