



export const DOTS = ['#35b6ff', '#ffd92e', '#ff7ad1']; 


export function mineOf(c) {
  return Array.isArray(c.mine) ? c.mine.filter((m) => m && DOTS.includes(m.dot) && c.ants.some((a) => a.id === m.id)) : [];
}
export const dotOf = (c, id) => mineOf(c).find((m) => m.id === id)?.dot ?? null;

export const canPaint = (c, id) => c.ants.some((a) => a.id === id) && !dotOf(c, id) && mineOf(c).length < DOTS.length;

export function paintDot(c, id) {
  if (!canPaint(c, id)) return null;
  const has = mineOf(c), dot = DOTS.find((d) => !has.some((m) => m.dot === d));
  c.mine = [...has, { id, dot }];
  return dot;
}

export function nextMine(c, id = 0) {
  const all = mineOf(c);
  return all.length ? all[(all.findIndex((m) => m.id === id) + 1) % all.length] : null;
}
