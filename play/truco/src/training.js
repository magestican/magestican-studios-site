







import { createMatch, act, viewFor, SOLO } from '../../../web-engine/truco-rules/trucoMatch.js';
import { power, isPieza, piezaIndex, envidoPoints, envidoValue, rankOf, suitOf, handWinnerFromBazas, team } from '../../../web-engine/truco-rules/trucoRules.js';
import { sampleDeals, signalWeights, handOdds, breakEven, seededRng } from '../../../web-engine/truco-rules/trucoBot.js';

export const EXERCISES = Object.freeze(['order', 'envido', 'beat', 'quiero', 'open']);

export const NEEDED = 5;
export const RIVAL = 'bot:medium#1';
const TRIES = 6000;

const sorted = (cards, muestra) => [...cards].sort((a, b) => power(b, muestra) - power(a, muestra));
const deal = (seed, variant, mano = 0) => createMatch({ seats: [SOLO, RIVAL], target: 30, flor: false, variant, seed, mano });
const mine = (m) => m.game.hand.hands[0];
const mu = (m) => m.game.hand.muestra;
const isTwelve = (c, muestra) => isPieza(c, muestra) && rankOf(c) === 12;   
const ofSuit = (cards) => Math.max(...cards.map((c) => cards.filter((d) => suitOf(d) === suitOf(c)).length));


export function envidoSum(cards, muestra) {
  const all = [];
  for (const c of cards) all.push({ sum: [envidoValue(c)], cards: [c] });
  for (let i = 0; i < cards.length; i++) {
    for (let j = 0; j < cards.length; j++) {
      if (i === j) continue;
      if (i < j && suitOf(cards[i]) === suitOf(cards[j])) {
        all.push({ sum: [20, ...[envidoValue(cards[i]), envidoValue(cards[j])].sort((a, b) => b - a)], cards: [cards[i], cards[j]] });
      }
      const k = piezaIndex(cards[i], muestra);
      if (k >= 0) all.push({ sum: [[30, 29, 28, 27, 27][k], envidoValue(cards[j])], cards: [cards[i], cards[j]] });
    }
  }
  const best = envidoPoints(cards, muestra);
  return all.filter((s) => s.sum.reduce((a, b) => a + b, 0) === best).sort((a, b) => b.sum.length - a.sum.length)[0];
}


export function counts(cards, muestra, rng) {
  const right = envidoPoints(cards, muestra);
  const v = cards.map(envidoValue);
  const raw = v.reduce((a, b) => a + b, 0);
  const pair = cards.filter((c) => cards.some((d) => d !== c && suitOf(d) === suitOf(c)));
  const slips = [
    right - 20, 20 + raw, raw, right + 10,
    envidoPoints(cards, null),
    pair.length >= 2 ? 20 + pair.slice(0, 2).reduce((a, c) => a + Math.min(rankOf(c), 10), 0) : 20 + Math.max(...v),
    right + 1, right - 1, right + 2,
  ].filter((n, i, a) => n >= 0 && n <= 40 && n !== right && a.indexOf(n) === i);
  const first = slips.splice(Math.floor(rng() * Math.min(3, slips.length)), 1)[0];
  return [right, first, slips[0]].sort((a, b) => a - b);
}


const ORDER = {
  uy: [
    (p, c, m) => p[0] - p[1] >= 4 && !c.some((x) => isPieza(x, m)),
    (p, c, m) => p[0] - p[1] <= 3 && !c.some((x) => isPieza(x, m)),
    (p, c, m) => c.filter((x) => isPieza(x, m)).length === 1 && p[1] >= 9,
    (p, c, m) => c.filter((x) => isPieza(x, m)).length === 2,
    (p, c, m) => isTwelve(c[0], m),
  ],
  ar: [
    (p) => p[0] - p[1] >= 4,
    (p) => p[0] - p[1] <= 3,
    (p, c) => p[0] >= 11 && c.slice(1).some((x) => rankOf(x) === rankOf(c[0])),   
    (p) => p[0] >= 11 && p[1] >= 9,
    (p) => p[1] >= 8 && p[0] - p[1] === 1,
  ],
};
const figures = (c) => c.filter((x) => rankOf(x) >= 10).length;
const ENVIDO = {
  uy: [
    (c, m) => ofSuit(c) === 2 && !figures(c) && !c.some((x) => isPieza(x, m)),
    (c, m) => ofSuit(c) === 2 && c.some((x) => rankOf(x) >= 10 && c.some((y) => y !== x && suitOf(y) === suitOf(x))) && !c.some((x) => isPieza(x, m)),
    (c, m) => ofSuit(c) === 1 && !c.some((x) => isPieza(x, m)),
    (c, m) => c.filter((x) => isPieza(x, m)).length === 1 && !c.some((x) => isTwelve(x, m)),
    (c, m) => c.some((x) => isTwelve(x, m)),
  ],
  ar: [
    (c) => ofSuit(c) === 2 && !figures(c),
    (c) => ofSuit(c) === 2 && c.some((x) => rankOf(x) >= 10 && c.some((y) => y !== x && suitOf(y) === suitOf(x))),
    (c) => ofSuit(c) === 1,
    (c) => envidoPoints(c) === 20,
    (c) => ofSuit(c) === 3 && !figures(c),
  ],
};

const BEAT = [
  (w) => w === 1,
  (w) => w === 2,
  (w) => w === 0,
  (w, his) => w >= 2 && his >= 8,
  (w, his, c, m) => w === 3 || (w >= 1 && his >= 11) || (w === 2 && c.some((x) => isPieza(x, m))),
];

const YES = [0.66, 0.58, 0.5, 0.43, 0.36];
const NO = [0.08, 0.11, 0.14, 0.16, 0.18];

function search(seed, ask) {
  for (let i = 0; i < TRIES; i++) {
    const q = ask((Math.imul(seed + i, 0x9E3779B1) ^ (seed >>> 3)) >>> 0 || 1);
    if (q) return q;
  }
  return null;
}

const MAKE = {
  
  order: (hits, variant) => (seed) => {
    const match = deal(seed, variant);
    const c = sorted(mine(match), mu(match));
    const p = c.map((x) => power(x, mu(match)));
    if (p[0] === p[1] || !ORDER[variant][hits](p, c, mu(match))) return null;
    return { match, legal: c.map((card) => ({ type: 'play', card })), right: [c[0]], best: c[0], pieza: isPieza(c[0], mu(match)) };
  },
  
  envido: (hits, variant) => (seed) => {
    const match = deal(seed, variant);
    const c = mine(match);
    if (!ENVIDO[variant][hits](c, mu(match))) return null;
    const n = envidoPoints(c, mu(match));
    return { match, legal: counts(c, mu(match), seededRng(seed)).map((k) => ({ type: 'count', n: k })), right: [n], best: n, ...envidoSum(c, mu(match)) };
  },
  
  beat: (hits, variant) => (seed) => {
    let match = deal(seed, variant, 1);
    const his = match.game.hand.hands[1][seed % 3];
    match = act(match, RIVAL, { type: 'play', card: his }).match;
    const m = mu(match);
    const c = sorted(mine(match), m);
    const p = c.map((x) => power(x, m));
    const h = power(his, m);
    const win = p.filter((x) => x > h);
    if (p.includes(h) || new Set(p).size < 3 || !BEAT[hits](win.length, h, c, m)) return null;
    const best = win.length ? c[win.length - 1] : c[2];
    return { match, legal: c.map((card) => ({ type: 'play', card })), right: [best], best, his, none: !win.length };
  },
  
  quiero: (hits, variant) => (seed) => {
    const yes = ((seed >>> 7) & 1) === 1;
    let match = deal(seed, variant, hits < 2 ? 1 : 0);
    if (hits >= 2) {
      const m = mu(match);
      const low = (cards) => [...cards].sort((a, b) => power(a, m) - power(b, m));
      const mineFirst = low(mine(match))[1];
      match = act(match, SOLO, { type: 'play', card: mineFirst }).match;
      const his = low(match.game.hand.hands[1]);
      match = act(match, RIVAL, { type: 'play', card: his.find((c) => power(c, m) > power(mineFirst, m)) ?? his[0] }).match;
      if (match.game.hand.turn === 0) match = act(match, SOLO, { type: 'play', card: low(mine(match))[1] }).match;
    }
    const called = act(match, RIVAL, { type: 'truco' });
    if (called.error) return null;
    match = called.match;
    const view = viewFor(match, 0);
    const rng = seededRng(seed);
    const look = (n) => { const deals = sampleDeals(view, rng, n); return handOdds(view, deals, null, signalWeights(view, deals, 'truco')); };
    const fits = (p) => (yes ? p >= YES[hits] : p <= NO[hits]);
    if (!fits(look(40))) return null;   
    const odds = look(400);
    if (!fits(odds)) return null;
    const best = odds > breakEven(2, 1) ? 'quiero' : 'noquiero';
    return { match, legal: [{ type: 'quiero' }, { type: 'noquiero' }], right: [best], best, odds, ofTen: Math.max(1, Math.round(odds * 10)) };
  },
  
  open: (hits, variant) => (seed) => {
    const match = deal(seed, variant);
    const c = mine(match);
    if (new Set(c.map((x) => power(x, mu(match)))).size < 3 || !canWin(match.game.hand, 0)) return null;
    if (c.filter((x) => missed(match, x)).length !== (hits < 2 ? 1 : 2)) return null;
    return { match, legal: c.map((card) => ({ type: 'play', card })) };
  },
};


export function question(id, hits, { variant = 'uy', seed = 1 } = {}) {
  const q = search(seed, MAKE[id](Math.min(hits, NEEDED - 1), variant));
  return q && { id, ...q };
}

const said = (a) => a.card ?? a.n ?? a.type;

export const judge = (q, action) => ({ right: q.right.includes(said(action)), said: said(action), best: q.best });



export function canWin(h, mano, { hands = h.hands, results = h.results, lead = h.turn, down = h.bazas.at(-1)?.length === 1 ? h.bazas.at(-1)[0] : null, turn = h.turn } = {}) {
  const won = handWinnerFromBazas(results, team(mano));
  if (won !== null) return won === 0;
  if (!hands[turn].length) return team(mano) === 0;
  const outcomes = hands[turn].map((card) => {
    const left = hands.map((x, s) => (s === turn ? x.filter((c) => c !== card) : x));
    if (!down) return canWin(h, mano, { hands: left, results, lead: turn, down: { seat: turn, card }, turn: 1 - turn });
    const a = power(card, h.muestra);
    const b = power(down.card, h.muestra);
    const next = a === b ? down.seat : a > b ? turn : down.seat;
    return canWin(h, mano, { hands: left, results: [...results, a === b ? 'parda' : team(next)], lead: next, down: null, turn: next });
  });
  return turn === 0 ? outcomes.some(Boolean) : outcomes.every(Boolean);
}


export function missed(match, card) {
  const { hand: h, mano } = match.game;
  if (h.pending || h.turn !== 0) return null;
  const after = (c) => canWin(act(match, SOLO, { type: 'play', card: c }).match.game.hand, mano);
  if (after(card)) return null;
  return sorted(h.hands[0].filter((c) => c !== card), h.muestra).reverse().find(after) ?? null;
}


export function hisCard(match) {
  const { hand: h, mano } = match.game;
  const after = (c) => canWin(act(match, RIVAL, { type: 'play', card: c }).match.game.hand, mano);
  const low = sorted(h.hands[1], h.muestra).reverse();
  const down = h.bazas.at(-1)?.length === 1 ? power(h.bazas.at(-1)[0].card, h.muestra) : Infinity;
  return low.find((c) => !after(c)) ?? low.find((c) => power(c, h.muestra) > down) ?? low[0];
}






const ASK = { order: 'trainOrder', envido: 'trainEnvido', beat: 'trainBeat', quiero: 'trainQuiero', open: 'trainOpen' };
const legalPlays = (match) => mine(match).map((card) => ({ type: 'play', card }));

export function pose(id, hits, { variant = 'uy', seed = 1 } = {}) {
  const q = question(id, hits, { variant, seed });
  return q && { id, hits, q, match: q.match, legal: q.legal, line: [[ASK[id]]], lit: [], muestra: false, next: null, right: null, clean: true, before: null };
}


function why(q, right) {
  const head = right ? [['trainRight']] : [];
  if (q.id === 'order') {
    if (q.pieza) return { line: [...head, ['trainPieza']], lit: [q.best], muestra: true };
    return { line: right ? head : [['trainWas']], lit: [q.best] };
  }
  if (q.id === 'envido') {
    const pieza = isPieza(q.cards[0], mu(q.match));
    const key = pieza ? 'trainWorth' : q.sum.length > 1 ? 'trainPair' : 'trainLone';
    const sum = q.sum.length > 1 ? `${q.sum.join(' + ')} = ${q.best}` : String(q.best);
    return { line: [...head, pieza ? [key, { n: q.sum[0], sum }] : [key, { sum }]], lit: q.cards, muestra: pieza };
  }
  if (q.id === 'beat') return { line: q.none ? [...head, ['trainLow']] : right ? head : [['trainWas']], lit: [q.best] };
  return { line: [...head, ['trainOdds', { n: q.ofTen }]], lit: [] };
}


export function reply(s, action) {
  if (s.next || !s.legal.some((a) => said(a) === said(action))) return s;
  if (s.id !== 'open') {
    const { right } = judge(s.q, action);
    
    const match = s.id === 'beat' ? act(s.match, SOLO, action).match : s.match;
    return { ...s, match, legal: [], next: 'next', right, hits: s.hits + (right ? 1 : 0), ...why(s.q, right) };
  }
  const better = missed(s.match, action.card);
  const match = act(s.match, SOLO, action).match;
  if (better) return { ...s, match, legal: [], line: [['trainMissed']], lit: [better], next: 'back', clean: false, before: s };
  return settle({ ...s, match });
}

function settle(s) {
  const h = s.match.game.hand;
  if (h.over) return { ...s, legal: [], line: [['trainWon']], lit: [], next: 'next', right: s.clean, hits: s.hits + (s.clean ? 1 : 0) };
  return h.turn === 1 ? { ...s, legal: [], lit: [], next: 'his' } : { ...s, legal: legalPlays(s.match), line: [[ASK.open]], lit: [], next: null };
}

export const his = (s) => (s.next === 'his' ? settle({ ...s, match: act(s.match, RIVAL, { type: 'play', card: hisCard(s.match) }).match }) : s);

export const goodAnswers = (s) => s.legal.map(said).filter((x) => (s.id === 'open' ? !missed(s.match, x) : s.q.right.includes(x)));

export const takeBack = (s) => (s.next === 'back' ? { ...s.before, clean: false } : s);


export const openDone = (raw) => EXERCISES.filter((id) => Array.isArray(raw?.done) && raw.done.includes(id));
export const withDone = (done, id) => EXERCISES.filter((x) => x === id || done.includes(x));
