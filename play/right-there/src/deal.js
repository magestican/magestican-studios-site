









export const PLANS = Object.freeze({
  easy: [1, 1, 1, 2, 2],     
  mixed: [1, 1, 2, 2, 3],
  hard: [2, 2, 3, 3, 3],
});
export const LEVELS = Object.keys(PLANS);
export const AGAIN_ROUND = 3;

export function deal(pictures, { plan = 'mixed', seen = [], random = Math.random } = {}) {
  const levels = PLANS[plan] ?? PLANS.mixed;
  const old = new Set(seen);
  const out = [];
  const used = (p) => out.includes(p);

  const pick = (level, round) => {
    const grounds = new Set(out.map((p) => p.ground));
    const things = new Set(out.map((p) => p.thing).filter(Boolean));     
    const cost = (p) => {
      const again = grounds.has(p.ground);
      const placeWrong = round === AGAIN_ROUND ? !again : again;
      return (used(p) ? 1000 : 0) + (placeWrong ? 100 : 0) + (old.has(p.id) ? 30 : 0) + Math.abs(p.level - level) * 10 + (things.has(p.thing) ? 5 : 0);
    };
    const best = Math.min(...pictures.map(cost));
    const pool = pictures.filter((p) => cost(p) === best);
    return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  };

  levels.forEach((level, round) => out.push(pick(level, round)));
  return out.map((p) => p.id);
}


export function remember(pictures, seen, dealt) {
  const all = new Set([...seen, ...dealt]);
  return pictures.every((p) => all.has(p.id)) ? [...new Set(dealt)] : [...all];
}
