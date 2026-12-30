








import {
  DECK, kind, RAIN_MAN, SAKE_CUP, CURTAIN, MOON, INOSHIKACHO, AKATAN, AOTAN,
} from '../../../web-engine/koikoi/koikoiRules.js';

const BRIGHTS = DECK.filter((c) => kind(c) === 'H');
const DRY = BRIGHTS.filter((c) => c !== RAIN_MAN);





export const GOALS = Object.freeze([
  { id: 'goko', cards: BRIGHTS, need: 5, points: 10 },
  { id: 'shiko', cards: DRY, need: 4, points: 8 },
  { id: 'ameShiko', cards: BRIGHTS, need: 4, points: 7, must: RAIN_MAN },
  { id: 'sanko', cards: DRY, need: 3, points: 5 },
  { id: 'inoshikacho', cards: [...INOSHIKACHO], need: 3, points: 5 },
  { id: 'akatan', cards: [...AKATAN], need: 3, points: 5 },
  { id: 'aotan', cards: [...AOTAN], need: 3, points: 5 },
  { id: 'hanamiZake', cards: [CURTAIN, SAKE_CUP], need: 2, points: 5 },
  { id: 'tsukimiZake', cards: [MOON, SAKE_CUP], need: 2, points: 5 },
  { id: 'tane', cards: DECK.filter((c) => kind(c) === 'T'), need: 5, points: 1 },
  { id: 'tanzaku', cards: DECK.filter((c) => kind(c) === 'R'), need: 5, points: 1 },
  
  { id: 'kasu', cards: [...DECK.filter((c) => kind(c) === 'K'), SAKE_CUP], need: 10, points: 1 },
].map(Object.freeze));







export function yakuProgress(mine = [], theirs = []) {
  const me = new Set(mine);
  const them = new Set(theirs);
  return GOALS.map((g) => {
    const held = g.cards.filter((c) => me.has(c));
    const lost = g.cards.filter((c) => them.has(c));
    const hasMust = !g.must || me.has(g.must);
    const canMust = !g.must || !them.has(g.must);
    const made = held.length >= g.need && hasMust;
    
    const have = made ? g.need : Math.min(held.length, g.need - 1);
    const open = made || (canMust && g.cards.length - lost.length >= g.need);
    return { id: g.id, cards: g.cards, need: g.need, points: g.points, have, held, lost, made, open };
  });
}


const COVERED_BY = { sanko: ['shiko', 'goko', 'ameShiko'], shiko: ['goko'], ameShiko: ['goko'] };





export function nearestYaku(mine, theirs, n = 3) {
  const all = yakuProgress(mine, theirs);
  const madeIds = new Set(all.filter((y) => y.made).map((y) => y.id));
  const seen = all.filter((y) => y.open && !(COVERED_BY[y.id] ?? []).some((b) => madeIds.has(b)));
  const missing = (y) => y.need - y.have;
  const order = seen.map((y, i) => ({ y, i }))
    .sort((a, b) => missing(a.y) - missing(b.y) || b.y.points - a.y.points || a.i - b.i)
    .map((x) => x.y);
  const out = [];
  let brightGoal = false;
  for (const y of order) {
    const bright = ['goko', 'shiko', 'ameShiko', 'sanko'].includes(y.id);
    if (bright && !y.made) {
      if (brightGoal) continue;
      brightGoal = true;
    }
    out.push(y);
    if (out.length === n) break;
  }
  return out;
}
