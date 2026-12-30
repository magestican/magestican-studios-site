

import { at } from '../rules/duel.js';
import { CARDS, GOAL } from '../rules/cards.js';

export const DUEL = ['swap', 'quick', 'seventh', 'play', 'take', 'showdown', 'broken', 'gems', 'move', 'keep', 'end'];
export const STEPS = [...DUEL, 'pack', 'golden'];
export const newHelp = () => ({ on: true, seen: [] });

export function flip(help) { help.on = !help.on; if (help.on) help.seen = []; return help.on; }
export function learn(help, ...steps) { if (help.on) for (const k of steps) if (!help.seen.includes(k)) help.seen.push(k); }

const card = (s, id) => s.players.flatMap(p => p.hand).find(c => c.id === id).card;
const uniq = l => [...new Set(l)], foes = (s, z, me) => at(s, z, 1 - me).length > 0;
const goes = a => a.type === 'move' && a.to !== 'base';
const enters = (s, a, me) => goes(a) && s.shrines[a.to].owner !== me && !foes(s, a.to, me);
const attacks = (s, a, me) => goes(a) && foes(s, a.to, me);
const held = (s, me) => [0, 1].filter(z => s.shrines[z].owner === me && at(s, z, me).length);
const pair = m => m.length && { cards: m.flatMap(a => a.units), zones: m.map(a => a.to) };
const plays = L => L.filter(a => a.type === 'play');


const LIGHT = {
  swap: (s, L) => L.some(a => a.type === 'swap') && { cards: L.flatMap(a => a.cards || []), button: true },
  quick: (s, L) => s.phase === 'showdown' && plays(L).length && { cards: plays(L).map(a => a.card) },
  seventh: (s, L, me) => {
    const m = L.filter(a => goes(a) && s.shrines[a.to].owner !== me), h = held(s, me);
    return s.phase !== 'showdown' && s.players[me].score === GOAL - 1 && (m.length || h.length) && { zones: [...h, ...m.map(a => a.to)], last: true };
  },
  play: (s, L) => { const p = plays(L).filter(a => a.to === 'base' && CARDS[card(s, a.card)].type === 'unit'); return p.length && { cards: p.map(a => a.card), zones: ['base'] }; },
  take: (s, L, me) => pair(L.filter(a => enters(s, a, me))),
  showdown: (s, L, me) => pair(L.filter(a => attacks(s, a, me))),
  broken: (s, L) => { const p = plays(L).filter(a => CARDS[card(s, a.card)].break); return p.length && { cards: p.map(a => a.card), energy: true }; },
  gems: (s, L) => plays(L).length && { cards: plays(L).map(a => a.card), energy: true },
  move: (s, L) => pair(L.filter(goes)),
  keep: (s, L, me) => L.some(a => a.type === 'end') && held(s, me).length && { zones: held(s, me), cards: held(s, me).flatMap(z => at(s, z, me).map(u => u.id)) },
  end: (s, L) => L.length === 1 && L[0].type === 'end' && { button: true },
};
const whole = help => DUEL.every(k => help.seen.includes(k));


export function offer(help, s, L, me = 0) {
  if (!help.on || !L.length || s.phase === 'choose') return null;
  if (whole(help)) return { step: 'done', cards: [], zones: [] };
  for (const step of DUEL) {
    if (help.seen.includes(step) || (step === 'gems' && !help.seen.includes('play'))) continue;
    const l = LIGHT[step](s, L, me); if (l) return { step, ...l, cards: uniq(l.cards || []), zones: uniq(l.zones || []) };
  }
  return null;
}

export function did(help, s, a, me = 0) {
  if (!help.on) return;
  if (whole(help)) { help.on = false; return; } 
  if (a.type === 'swap') return learn(help, 'swap');
  if (s.phase === 'showdown') { if (a.type === 'play' || s.players[me].hand.some(c => CARDS[c.card].type === 'quick')) learn(help, 'quick'); return; }
  if (s.players[me].score === GOAL - 1 && (a.type === 'end' || goes(a))) learn(help, 'seventh');
  if (a.type === 'play') { if (help.seen.includes('play')) learn(help, 'gems'); learn(help, 'play'); if (CARDS[card(s, a.card)].break) learn(help, 'broken'); }
  if (goes(a)) { if (help.seen.includes('take')) learn(help, 'move'); if (enters(s, a, me)) learn(help, 'take'); if (attacks(s, a, me)) learn(help, 'showdown'); }
  if (a.type === 'end') learn(help, 'end', ...(held(s, me).length ? ['keep'] : []));
}

export const offerPack = (help, step) => help.on && !help.seen.includes(step);
