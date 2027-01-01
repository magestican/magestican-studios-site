











import { ALL_CARDS, piezasOf, rankOf, suitOf } from '../../../web-engine/truco-rules/trucoRules.js';
import { createLooks, sawIt } from './rival.js';
import { cardsOf, SIGNS, signOf } from './signs.js';
import { HER_SIGN_MS, MARTA, NAMES, RUBEN, SETTLE_MS, TAP_MS, TERESA } from './table.js';

export const EXERCISES = Object.freeze(['make', 'read', 'unseen']);

export const NEEDED = 5;
export const DEAL_MS = 750; 
export const NEXT_MS = 1900; 
export const SHAKE_MS = 900; 
const SHOW_MS = HER_SIGN_MS + 500; 


export const ASKED = Object.freeze([['bite', 'open'], ['mouth-right', 'mouth-left'], ['right', 'left'], ['brows', 'kiss', 'nose'], ['brows', 'kiss', 'nose', 'right', 'left']]);
const PLAIN = [1, 3, 6, 7, 12]; 
const PIEZA = [2, 4, 5, 11, 10]; 

const one = (list, random) => list[Math.floor(random() * list.length)];
const mixed = (list, random) => list.map((c) => [random(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c);





export function question(ex, hits, random = Math.random, { want = null, not = null } = {}) {
  const last = !want && hits >= NEEDED - 1;
  const poor = last && ex === 'make' && random() < 0.4;
  const sign = want ?? (poor ? 'shut' : one(ASKED[Math.min(hits, NEEDED - 1)].filter((s) => s !== not), random));
  for (;;) {
    const suit = one(['o', 'c', 'e', 'b'], random);
    
    const muestra = `${last && !poor ? PIEZA[SIGNS.indexOf(sign)] : one(PLAIN, random)}${suit}`;
    const cards = cardsOf(sign, muestra);
    const card = sign === 'shut' ? null : one(cards, random);
    if (card === undefined) continue; 
    const free = ALL_CARDS.filter((c) => c !== muestra && c !== card);
    let others;
    if (ex === 'read') {
      const wrong = free.filter((c) => !cards.includes(c));
      const twin = one(wrong.filter((c) => rankOf(c) === rankOf(card) && !signOf(c, muestra)), random); 
      const signed = mixed(wrong.filter((c) => signOf(c, muestra) && c !== twin), random);
      others = [hits >= 2 && twin ? twin : signed.pop(), signed.pop()];
    } else others = mixed(free.filter((c) => !signOf(c, muestra)), random).slice(0, card ? 2 : 3);
    const hand = mixed(card ? [card, ...others] : others, random);
    return { sign, card, muestra, hand, lit: ex === 'unseen' || (ex === 'make' && hits < 2) };
  }
}


export function createLesson(ex, start, { random = Math.random } = {}) {
  let hits = 0;
  let asked = 0;
  let owed = null; 
  let q = null;
  let phase = 'next'; 
  let due = start; 
  let helped = false;
  let made = null;
  let chin = false;
  let eyes = ex === 'unseen' ? 'you' : 'shut';
  let his = null; 
  let line = '';
  const soon = []; 
  const looks = ex === 'unseen' ? createLooks(start + DEAL_MS, random) : null;
  const hunt = () => ex === 'unseen' && hits === 3;
  const ev = (seat, act, more) => ({ who: NAMES[seat], seat, act, ...more });
  const to = (name, at = Infinity) => { phase = name; due = at; };

  const ask = () => {
    asked += 1;
    const want = owed && asked >= owed.at ? owed.sign : null;
    if (want) owed = null;
    q = question(ex, hits, random, { want, not: q?.sign });
    helped = false;
    line = '';
    return { act: 'question', ex, hits, mine: q.hand.slice(), muestra: q.muestra, lit: q.lit };
  };
  
  const shows = (ms) => { to('show', ms + SHOW_MS); return ev(TERESA, 'signs', { sign: q.sign }); };
  const help = () => { if (!helped) { helped = true; owed = { sign: q.sign, at: asked + 2 }; } };
  const right = (ms) => {
    if (!helped) hits += 1;
    line = helped ? 'later' : '';
    to('after', ms + NEXT_MS);
    return [{ act: 'hit', hits }];
  };

  const settle = (ms) => {
    const { sign, ...when } = made;
    made = null;
    
    if (sign === 'unsure' || (ex === 'unseen' && sign !== q.sign)) return [ev(TERESA, 'tilt', { read: sign })];
    if (sign === q.sign) {
      if (looks && sawIt(looks.until(when.to), when)) return [ev(RUBEN, 'te-vi', { from: eyes }), ev(TERESA, 'caught')];
      return [ev(TERESA, 'nod'), ...right(ms)];
    }
    help();
    line = 'thisOne';
    to('shake', ms + SHAKE_MS);
    return [ev(TERESA, 'doubt')];
  };

  const look = (ms) => {
    const out = [];
    const { at } = looks.at(ms);
    if (at === eyes) return out;
    if (his && at !== 'mate') {
      if (!his.caught) { line = 'missed'; looks.signNext(); }
      his = null;
    }
    eyes = at;
    if (at === 'glass') out.push(ev(RUBEN, 'down'));
    if (at === 'rise') out.push(ev(RUBEN, 'up'));
    if (at === 'mate') { his = { sign: one(SIGNS.slice(0, 5), random), caught: false }; out.push(ev(RUBEN, 'signs', { sign: his.sign, to: MARTA })); }
    return out;
  };

  const open = () => phase === 'ask' && ex !== 'read' && !hunt();

  return {
    lesson: ex,
    get hits() { return hits; },
    get question() { return q; },
    get phase() { return phase; },
    get eyes() { return eyes; },
    get chin() { return chin; },
    get open() { return chin && !made && open(); },
    get done() { return phase === 'done'; },
    
    get line() { return line; },
    
    get may() {
      if (phase === 'wait') return 'next';
      if (phase !== 'ask') return '';
      return ex === 'make' && !made ? 'show' : ex === 'read' ? 'repeat' : '';
    },
    get moves() { return ex === 'read' && (phase === 'ask' || phase === 'show') && !helped ? q.hand.map((card) => ({ type: 'play', card })) : []; },

    tick(ms) {
      const out = soon.splice(0);
      if (looks && phase !== 'done') out.push(...look(ms));
      if (made && ms >= made.to + SETTLE_MS) out.push(...settle(ms));
      if (ms >= due && !made) {
        if (phase === 'next' || phase === 'after') {
          if (hits >= NEEDED) { to('done'); out.push({ act: 'learned', ex }); } else { out.push(ask()); to('deal', ms + DEAL_MS); }
        } else if (phase === 'deal') {
          if (ex === 'read') { line = 'which'; out.push(shows(ms)); } else {
            to('ask');
            line = ex === 'make' ? (q.lit ? 'askLit' : 'askBest') : hunt() ? 'catchHim' : 'signs';
            if (hunt()) looks.signNext();
          }
        } else if (phase === 'shake') out.push(shows(ms));
        else if (phase === 'show') {
          out.push(ev(TERESA, 'rests'));
          to(ex === 'read' && helped ? 'wait' : 'ask');
        }
      }
      if (open() !== chin && !made) { chin = open(); out.push(ev(TERESA, chin ? 'chin' : 'chin-down')); }
      return out;
    },

    sign({ sign, from, to: until, how }) {
      if (!this.open) return false;
      made = { sign, from, to: until ?? from + TAP_MS, how };
      return true;
    },

    
    go(ms) {
      const { may } = this;
      if (may === 'next') to('next', ms);
      if (may === 'repeat') return [shows(ms)];
      if (may === 'show') { help(); line = 'thisOne'; return [shows(ms)]; }
      return [];
    },

    
    act(ms, move) {
      if (!this.moves.some((a) => a.card === move?.card)) return null;
      const good = move.card === q.card;
      const out = [{ act: 'lit', card: q.card, chosen: move.card }];
      if (good) return [...out, ev(TERESA, 'rests'), ev(TERESA, 'nod'), ...right(ms)];
      help();
      line = 'itWas';
      to('shake', ms + SHAKE_MS);
      return [...out, ev(TERESA, 'rests'), ev(TERESA, 'doubt')];
    },

    catch(ms) {
      if (!his || his.caught || phase !== 'ask') return null;
      his.caught = true;
      soon.push(...right(ms));
      line = 'gotHim';
      return { act: 'caught-him', sign: his.sign };
    },
  };
}
