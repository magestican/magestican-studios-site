




import { isPangram } from '../../../web-engine/words/beeRules.js';

const clean = (r) => ({
  best: Number.isInteger(r?.best) && r.best > 0 ? r.best : 0,
  seven: r?.seven === true,
  full: Array.isArray(r?.full) ? [...new Set(r.full.filter((k) => typeof k === 'string'))] : [],
});


export function recordAfter(record, key, hive, found) {
  const r = clean(record);
  const mine = [...new Set(found)].filter((w) => hive.answers.includes(w));
  r.best = Math.max(r.best, mine.length);
  r.seven = r.seven || mine.some((w) => isPangram(w, hive.letters));
  if (mine.length === hive.answers.length && !r.full.includes(key)) r.full.push(key);
  return r;
}

const FULL = [1, 5, 10, 25];

export function prizes(record) {
  const r = clean(record);
  return [
    { id: 'ten', have: Math.min(r.best, 10), need: 10 },
    { id: 'seven', have: r.seven ? 1 : 0, need: 1 },
    ...FULL.map((need) => ({ id: need === 1 ? 'full' : `full${need}`, have: Math.min(r.full.length, need), need })),
  ];
}


export const newPrizes = (before, after) => {
  const had = new Set(prizes(before).filter((p) => p.have >= p.need).map((p) => p.id));
  return prizes(after).filter((p) => p.have >= p.need && !had.has(p.id)).map((p) => p.id);
};








export function nearest(from, spots, way) {
  let best = -1; let far = Infinity;
  for (const [i, s] of spots.entries()) {
    const dx = s.x - from.x; const dy = s.y - from.y;
    const [along, aside] = { left: [-dx, dy], right: [dx, dy], up: [-dy, dx], down: [dy, dx] }[way];
    if (along <= 4) continue;
    const d = along + Math.abs(aside) * 2;
    if (d < far) { far = d; best = i; }
  }
  return best;
}
