
import { CARDS, SET, COPIES, DECK, BOSSES } from './cards.js';

export const PAY = { win: 30, loss: 10, boss: 60 }, PACK = 100, IN_PACK = 4, GOLD = .1, DRY = 6, MELT = { normal: 20, gold: 80 };

export const ROAD = BOSSES.flatMap(b => [null, null, b]);

export const newPurse = (set = SET) => ({
  coins: 0, packs: 0, opened: 0, sure: 0, dry: 0, stop: 0,
  cards: Object.fromEntries(set.map(k => [k, { normal: CARDS[k].second || ['queen', 'eclipse'].includes(k) ? 0 : 2, gold: 0 }])),
});

export function mendPurse(p, set = SET) { for (const k of set) p.cards[k] ??= { normal: 0, gold: 0 }; return p; }


export function settleDuel(p, won) {
  const boss = ROAD[p.stop] ?? null, coins = won ? (boss ? PAY.boss : PAY.win) : PAY.loss;
  p.coins += coins;
  const got = { coins, boss, pack: false };
  if (won) {
    if (boss) { p.packs++; p.sure++; got.pack = true; }
    p.stop = Math.min(p.stop + 1, ROAD.length);
  }
  return got;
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
    const card = from[Math.floor(dice() * from.length)], c = p.cards[card];
    const melted = c[kind] >= COPIES, first = !c.normal && !c.gold;
    if (melted) p.coins += MELT[kind]; else c[kind]++;
    out.push({ card, gold, melted: melted ? MELT[kind] : 0, first });
  }
  if (out.some(c => c.gold)) { p.dry = 0; if (p.sure) p.sure--; } else p.dry++;
  return out.sort((a, b) => a.gold - b.gold);
}

export const turns = (got, i, opened) => opened > 1 && !got[i].gold ? got.map((_, k) => k).filter(k => !got[k].gold) : [i];

export function readyDeck(p) {
  const all = SET.flatMap(card => { const o = p.cards[card]; return [...Array(o.gold).fill({ card, gold: true }), ...Array(o.normal).fill({ card, gold: false })].slice(0, COPIES).map((c, i) => ({ ...c, i })); });
  return all.sort((a, b) => a.i - b.i || b.gold - a.gold).slice(0, DECK).map(({ card, gold }) => ({ card, gold }));
}

export function rivalDeck(stop, dice = Math.random) {
  const all = SET.filter(k => stop >= 3 || !CARDS[k].second).flatMap(card => [0, 1].map(() => ({ card, gold: stop >= 5 && dice() < .2 })));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, DECK);
}
