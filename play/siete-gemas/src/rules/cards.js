


export const CARDS = {
  wolf: { type: 'unit', cost: 2, might: 2, ready: true },
  stag: { type: 'unit', cost: 3, might: 3 },
  jelly: { type: 'unit', cost: 3, might: 2 },
  knight: { type: 'unit', cost: 4, might: 4, guard: true },
  moth: { type: 'unit', cost: 4, might: 4 },
  queen: { type: 'unit', cost: 5, might: 5, break: 1, target: 'enemyAtShrine' },
  bell: { type: 'unit', cost: 2, might: 1 },
  weaver: { type: 'unit', cost: 3, might: 3 },
  giant: { type: 'unit', cost: 6, might: 7 },
  bolt: { type: 'quick', cost: 2, target: 'unit' },
  root: { type: 'quick', cost: 1, target: 'ownDefender' },
  eclipse: { type: 'spell', cost: 6, break: 2, target: 'shrine' },
  bud: { type: 'unit', cost: 0, might: 1, token: true },
};
export const SET = Object.keys(CARDS).filter(k => !CARDS[k].token);

export const GOAL = 7, DECK = 20, COPIES = 2, HAND = 4, MAX_SWAP = 2, MAX_GEMS = 10, GEMS_A_TURN = 2, ROOM = 3;
export const BOSSES = ['tide', 'clock', 'hollow'];

export function deckProblems(deck) {
  const out = [], n = {};
  if (deck.length !== DECK) out.push(`a deck has ${DECK} cards, this one has ${deck.length}`);
  for (const { card } of deck) {
    if (!SET.includes(card)) out.push(`${card} is not in the set`);
    n[card] = (n[card] || 0) + 1;
  }
  for (const [card, c] of Object.entries(n)) if (c > COPIES) out.push(`${card} is in the deck ${c} times, ${COPIES} at most`);
  return out;
}
