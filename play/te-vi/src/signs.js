






import { ALL_CARDS, piezasOf, rankOf } from '../../../web-engine/truco-rules/trucoRules.js';


export const SIGNS = Object.freeze(['brows', 'kiss', 'nose', 'right', 'left', 'mouth-right', 'mouth-left', 'bite', 'open', 'shut']);


export function cardsOf(sign, muestra) {
  const piezas = piezasOf(muestra);
  const at = SIGNS.indexOf(sign);
  if (at >= 0 && at < 5) return piezas.slice(at, at + 1);
  const plain = (test) => ALL_CARDS.filter((c) => c !== muestra && !piezas.includes(c) && test(c));
  if (sign === 'mouth-right') return plain((c) => c === '1e' || c === '1b');
  if (sign === 'mouth-left') return plain((c) => c === '7e' || c === '7o');
  if (sign === 'bite') return plain((c) => rankOf(c) === 3);
  if (sign === 'open') return plain((c) => rankOf(c) === 2);
  return [];
}

const worth = (muestra) => SIGNS.flatMap((s) => cardsOf(s, muestra));


export const signOf = (card, muestra) => SIGNS.find((s) => cardsOf(s, muestra).includes(card)) ?? null;


export function signsIn(hand, muestra) {
  const mine = SIGNS.filter((s) => cardsOf(s, muestra).some((c) => hand.includes(c)));
  return mine.length ? mine : ['shut'];
}

export const isTrue = (sign, hand, muestra) => signsIn(hand, muestra).includes(sign);


export const claim = (seat, sign, muestra) => (sign === 'shut' ? { seat, noneOf: worth(muestra) } : { seat, oneOf: cardsOf(sign, muestra) });
