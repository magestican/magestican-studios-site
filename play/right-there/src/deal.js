










export const PLANS = Object.freeze({
  easy: [1, 1, 1, 2, 1, 1, 2, 1, 2, 2],
  mixed: [2, 2, 3, 2, 3, 3, 2, 3, 3, 3],
  hard: [3, 3, 3, 2, 3, 3, 2, 3, 2, 3],     
});
export const FLOOR = Object.freeze({ easy: 1, mixed: 2, hard: 2 });
export const LEVELS = Object.keys(PLANS);
export const AGAIN_ROUNDS = Object.freeze([3, 6, 8]);
const DEALS = 40;

export function deal(pictures, { plan = 'mixed', seen = [], random = Math.random } = {}) {
  const levels = PLANS[plan] ?? PLANS.mixed;
  const allowed = pictures.filter((p) => p.level >= (FLOOR[plan] ?? FLOOR.mixed));
  const table = allowed.length >= levels.length ? allowed : pictures;
  const old = new Set(seen);
  const lately = new Set(seen.slice(-levels.length));     
  let out = [];
  let price = 0;
  const used = (p) => out.includes(p);

  const pick = (level, round) => {
    const grounds = new Set(out.map((p) => p.ground));
    const asked = (p) => (p.thing ? out.filter((o) => o.thing === p.thing).length : 0);     
    const cost = (p) => {
      const again = grounds.has(p.ground);
      const placeWrong = AGAIN_ROUNDS.includes(round) ? !again : again;
      return (used(p) ? 1000 : 0) + (placeWrong ? 100 : 0) + (old.has(p.id) ? (lately.has(p.id) ? 40 : 25) : 0) + Math.abs(p.level - level) * 10 + (asked(p) ? 4 ** asked(p) : 0)
        + (p.thing && out.at(-1)?.thing === p.thing ? 60 : 0);     
    };
    const costs = table.map(cost);
    const best = Math.min(...costs);
    price += best;
    const pool = table.filter((p, i) => costs[i] === best);
    return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  };

  
  
  let game = null;
  for (let go = 0; go < DEALS && game?.price !== 0; go++) {
    out = [];
    price = 0;
    levels.forEach((level, round) => out.push(pick(level, round)));
    if (!game || price < game.price) game = { out, price };
  }
  return game.out.map((p) => p.id);
}


export function remember(pictures, seen, dealt) {
  const all = new Set([...seen.filter((id) => !dealt.includes(id)), ...dealt]);
  return pictures.every((p) => all.has(p.id)) ? [...new Set(dealt)] : [...all];
}
