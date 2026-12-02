


import { TOOLS, STICK_PRICE, MAX_STICKS, GRADES, held, priceOf } from './economy.js';


export function benchTools(purse, { mallet = false, room = false } = {}) {
  const list = ['pick'];
  if (mallet) list.push('mallet');
  if (room) return list;
  list.push(...TOOLS.map((t) => t.id).filter((id) => purse.tools.includes(id)));
  if (purse.sticks > 0) list.push('dynamite');
  return list;
}


export const nextTool = (list, tool) => list[(list.indexOf(tool) + 1) % list.length];


export const TOOL_KEYS = Object.freeze(Object.fromEntries(['pick', 'mallet', ...TOOLS.map((t) => t.id), 'dynamite'].map((id, k) => [String(k + 1), id])));


export function counterRows(purse, levels) {
  const rows = [];
  for (const level of levels) {
    for (const grade of GRADES) {
      const n = purse.finds[level.id]?.[grade] || 0;
      if (n) rows.push({ key: `${level.id}-${grade}`, level, grade, n, price: priceOf(purse, level, grade), only: held(purse, level.id) === 1 });
    }
  }
  return rows;
}


export function shelfRows(purse) {
  const state = (price) => (purse.coins < price ? 'dear' : 'open');
  return [
    ...TOOLS.map((t) => ({ id: t.id, price: t.price, state: purse.tools.includes(t.id) ? 'owned' : state(t.price) })),
    { id: 'dynamite', price: STICK_PRICE, state: purse.sticks >= MAX_STICKS ? 'full' : state(STICK_PRICE) },
  ];
}


export function cheatPurse(purse, params) {
  const out = { ...purse };
  if (params.has('coins')) out.coins = Math.max(0, Math.floor(Number(params.get('coins')) || 0));
  if (params.has('tools')) { const want = params.get('tools'); out.tools = TOOLS.map((t) => t.id).filter((id) => want === 'all' || want.split(',').includes(id)); }
  if (params.has('sticks')) out.sticks = Math.min(MAX_STICKS, Math.max(0, Math.floor(Number(params.get('sticks')) || 0)));
  return out;
}
