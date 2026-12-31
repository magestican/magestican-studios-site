

import { act, legal, clone, toAct, might, at, costOf } from './duel.js';
import { CARDS, GOAL, MAX_GEMS } from './cards.js';

const worth = u => 1 + CARDS[u.card].cost * .5 + might(u) * .9 + (u.gold ? .4 : 0);


const early = n => -.4 * (MAX_GEMS - n) * (MAX_GEMS + 2 - n) / 4;

export function judge(s, me) {
  if (s.winner !== null) return s.winner === me ? 1e6 : -1e6;
  const side = p => {
    const q = s.players[p], foe = 1 - p;
    let v = q.score * 9 + (q.score === GOAL - 1 ? 5 : 0) + q.hand.length * 2.2 + early(q.gems);
    for (const u of s.units) if (u.owner === p) v += worth(u);
    for (const i of [0, 1]) if (s.shrines[i].owner === p) {
      const wall = at(s, i, p).reduce((n, u) => n + might(u), 0);
      const storm = at(s, 'base', foe).reduce((n, u) => n + might(u), 0);
      v += (wall >= storm ? 7 : 3.5) * (q.score === GOAL - 1 ? 3 : 1);
    }
    return v;
  };
  return side(me) - side(1 - me);
}
function blind(s, me) {
  const c = clone(s), foe = c.players[1 - me];
  foe.hand = foe.hand.map(h => ({ id: h.id, card: 'giant', gold: false, less: -99 })); 
  c.rng = (c.rng ^ 0x5bd1e995) | 0;
  c.players.forEach(p => p.deck.sort((a, b) => ((a.id * 7919 + s.turn * 31) % 101) - ((b.id * 7919 + s.turn * 31) % 101)));
  return c;
}

function settleFight(s) { while (s.phase === 'showdown') act(s, { type: 'pass' }); return s; }


export function choose(s, slack = 0, dice = Math.random) {
  const me = toAct(s), all = legal(s);
  if (s.phase === 'swap') return { type: 'swap', cards: s.players[me].hand.filter(c => costOf(s, me, c) >= 5).slice(0, 2).map(c => c.id) };
  if (s.phase === 'choose') { const h = s.players[me].hand; return { type: 'lay', card: h.reduce((a, c) => Math.abs(costOf(s, me, c) - 3) > Math.abs(costOf(s, me, a) - 3) ? c : a).id }; }
  const seen = blind(s, me);
  const scored = all.map(a => {
    const c = clone(seen);
    if (a.type === 'end') return { a, v: judge(c, me) };
    act(c, a);
    return { a, v: judge(settleFight(c), me) - .05 };
  }).sort((x, y) => y.v - x.v);
  if (slack && dice() < slack && scored.length > 1) return scored[Math.min(scored.length - 1, 1 + Math.floor(dice() * 2))].a;
  return scored[0].a;
}
