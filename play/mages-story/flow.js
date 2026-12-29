
import { READY, WAYS } from './doors.js';
export const NATIONS = ['tree', 'web', 'wave', 'wolf', 'eye', 'cog', 'flame', 'moon', 'rib', 'wing', 'sun'];

export const TRIBES = {
  bioh: { sells: ['tree', 'wing', 'moon'], coin: 'mana', price: 25, place: 'swamp-dream' },
  mechanos: { sells: ['cog', 'flame', 'sun'], coin: 'steam', price: 60, place: 'workshop-dream' },
  scavengers: { sells: ['web', 'rib', 'eye'], coin: 'spirit', price: 12, place: 'field-dream' },
};
export const SWARM = 6;

const wayOf = s => WAYS[s.road.at(-1)] || [];

export const roomOf = s => (s.room !== 'light' && wayOf(s).includes(s.room) ? s.room : null);

export function onward({ room, ...s }) { const all = wayOf(s), next = all.includes(room) ? all[all.indexOf(room) + 1] : null; return next ? { ...s, room: next } : s; }


export const fresh = () => ({ road: ['wolf'], room: WAYS.wolf[0], keys: ['wave'], swarm: SWARM, soul: 26, mana: 0, steam: 0, spirit: 0 });

export const sellerOf = n => Object.keys(TRIBES).find(t => TRIBES[t].sells.includes(n));
export const doorsLeft = s => NATIONS.filter(n => !s.road.includes(n));

export const firstDoor = s => Math.max(0, doorsLeft(s).findIndex(n => s.keys.includes(n)));


export function press(s, nation) {
  if (s.keys.includes(nation)) return { go: 'open' };
  const tribe = sellerOf(nation);
  return tribe ? { go: 'trade', tribe } : { go: 'holds' };
}

export function climb({ room, ...s }, nation) {
  return { ...s, ...(READY.includes(nation) && { room: WAYS[nation][0] }), road: [...s.road, nation], keys: s.keys.filter(k => k !== nation), swarm: SWARM, hurt: 0 };
}

export function buy(s, nation) {
  const { coin, price } = TRIBES[sellerOf(nation)];
  if (s.keys.includes(nation) || s.road.includes(nation)) return { ok: false, why: 'has', s };
  if (s[coin] < price) return { ok: false, why: 'poor', s };
  return { ok: true, s: { ...s, [coin]: s[coin] - price, keys: [...s.keys, nation], soul: Math.min(100, s.soul + 6) } };
}


export const felled = s => ({ ...s, mana: s.mana + 25, steam: s.steam + 60, spirit: s.spirit + 12, soul: Math.min(100, s.soul + 14) });


export const canGoOn = s => doorsLeft(s).length === 0 || doorsLeft(s).some(n => press(s, n).go === 'open'
  || (sellerOf(n) && s[TRIBES[sellerOf(n)].coin] >= TRIBES[sellerOf(n)].price));

export * from './beast.js';
export * from './fights.js';
