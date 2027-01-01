
import { CARDS, SET, COPIES, DECK, BOSSES, GOAL } from './cards.js';
import { GUESTS, SEATS } from './guests.js';

export const PAY = { win: 30, loss: 10, boss: 60 }, PACK = 100, IN_PACK = 4, GOLD = .1, DRY = 6, MELT = { normal: 20, gold: 80 };

export const CLEAN = 2;

export const ROAD = BOSSES.flatMap(b => [null, null, b]);


export const rivalAt = stop => ({ boss: ROAD[stop] ?? null, guest: SEATS[stop] ?? null });

export const table = p => ROAD.map((_, stop) => ({ stop, ...rivalAt(stop), state: stop < p.stop ? 'beaten' : stop === p.stop ? 'waits' : 'far', news: SEATS[stop] ? unowned(p, SEATS[stop]).length : 0 }));

export const given = p => ROAD.slice(0, p.stop).filter(Boolean);

export function arrives(p) { const g = given(p), late = g.length > (p.lights ?? 0); p.lights = g.length; return late ? g.at(-1) : null; }
const CARELESS = { tide: .3, clock: .12, hollow: 0 };

export const slackOf = ({ boss, guest, again }) => again ? 0 : CARELESS[boss] ?? GUESTS[guest]?.slack ?? .3;

export const newPurse = (set = SET) => ({
  coins: 0, packs: 0, opened: 0, sure: 0, dry: 0, stop: 0, lights: 0,
  cards: Object.fromEntries(set.map(k => [k, { normal: CARDS[k].second || ['queen', 'eclipse'].includes(k) ? 0 : 2, gold: 0 }])),
});

export function mendPurse(p, set = SET) { for (const k of set) p.cards[k] ??= { normal: 0, gold: 0 }; return p; }



export function settleDuel(p, won, { guest = null, lit = GOAL, dice = Math.random, seat = null } = {}) {
  const boss = ROAD[seat ?? p.stop] ?? null, coins = won ? (boss ? PAY.boss : PAY.win) : PAY.loss;
  p.coins += coins;
  const got = { coins, boss, pack: false };
  if (won) {
    if (boss && seat === null) { p.packs++; p.sure++; got.pack = true; }
    if (GUESTS[guest]) p.offer = { guest, lit, coins, cards: offerOf(p, guest, lit <= CLEAN, dice) };
    if (seat === null) p.stop = Math.min(p.stop + 1, ROAD.length);
  }
  return got;
}
const none = c => !c.normal && !c.gold, kindsOf = guest => [...new Set(GUESTS[guest].deck.map(c => c.card))];

export const unowned = (p, guest) => kindsOf(guest).filter(k => none(p.cards[k]));

function offerOf(p, guest, clean, dice) {
  const kinds = kindsOf(guest);
  const pick = ok => { const good = kinds.filter(ok), from = good.length ? good : kinds, k = from[Math.floor(dice() * from.length)]; kinds.splice(kinds.indexOf(k), 1); return k; };
  const open = k => p.cards[k].normal < COPIES, cards = [pick(k => none(p.cards[k])), pick(open), pick(open)];
  const gold = clean ? [1, 2, 0].find(i => p.cards[cards[i]].gold < COPIES) ?? 1 : -1;
  return cards.map((card, i) => ({ card, gold: i === gold, first: none(p.cards[card]) }));
}

function add(p, card, gold) {
  const kind = gold ? 'gold' : 'normal', c = p.cards[card], first = none(c), melted = c[kind] >= COPIES ? MELT[kind] : 0;
  if (melted) p.coins += melted; else c[kind]++;
  return { card, gold, melted, first };
}

export function takeCard(p, i) {
  const c = p.offer?.cards[i]; if (!c) throw new Error('no card lies there');
  p.offer = null; return add(p, c.card, c.gold);
}
export function buyPack(p) {
  if (p.coins < PACK) throw new Error('not enough coins');
  p.coins -= PACK; p.packs++;
}

export function openPack(p, dice = Math.random) {
  if (!p.packs) throw new Error('no pack');
  p.packs--; p.opened = (p.opened || 0) + 1; 
  const out = [];
  const certain = p.sure > 0 || p.dry >= DRY - 1;
  for (let i = 0; i < IN_PACK; i++) {
    const gold = dice() < GOLD || (certain && i === IN_PACK - 1 && !out.some(c => c.gold)), kind = gold ? 'gold' : 'normal';
    
    const fresh = SET.filter(k => !out.some(c => c.card === k)); 
    const missing = fresh.filter(k => p.cards[k][kind] < COPIES), from = missing.length && dice() < .5 ? missing : fresh;
    out.push(add(p, from[Math.floor(dice() * from.length)], gold));
  }
  if (out.some(c => c.gold)) { p.dry = 0; if (p.sure) p.sure--; } else p.dry++;
  return out.sort((a, b) => a.gold - b.gold);
}

export const turns = (got, i, opened) => opened > 1 && !got[i].gold ? got.map((_, k) => k).filter(k => !got[k].gold) : [i];

export function readyDeck(p) {
  const all = SET.flatMap(card => { const o = p.cards[card]; return [...Array(o.gold).fill({ card, gold: true }), ...Array(o.normal).fill({ card, gold: false })].slice(0, COPIES).map((c, i) => ({ ...c, i })); });
  return all.sort((a, b) => a.i - b.i || b.gold - a.gold).slice(0, DECK).map(({ card, gold }) => ({ card, gold }));
}

export function rivalDeck(stop, dice = Math.random, again = false) {
  const guest = GUESTS[SEATS[stop]]; if (guest) return guest.deck.map(c => ({ card: c.card, gold: c.gold || again && guest.own.includes(c.card) }));
  const all = SET.filter(k => again || stop >= 3 || !CARDS[k].second).flatMap(card => [0, 1].map(() => ({ card, gold: again ? dice() < .5 : stop >= 5 && dice() < .2 })));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, DECK);
}
