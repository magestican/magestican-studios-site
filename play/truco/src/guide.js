


import { team, power, isPieza } from '../../../web-engine/truco/trucoRules.js';


export const STEPS = Object.freeze(['throw', 'answer', 'envido', 'pieza', 'truco']);

export const GUIDE_WORDS = Object.freeze({
  throw: 'guideThrow', answer: 'guideAnswer', envido: 'guideEnvido', pieza: 'guidePieza', truco: 'guideTruco',
});

export const GOOD_ENVIDO = 25;


export function goodCard(h, me) {
  const worth = (c) => power(c, h.muestra);
  const mine = (h.hands[me] || []).filter(Boolean).sort((a, b) => worth(a) - worth(b));
  const down = h.bazas.at(-1) || [];
  if (!down.length) return mine[Math.floor(mine.length / 2)] ?? null; 
  const best = (ours) => Math.max(-1, ...down.filter((p) => (team(p.seat) === team(me)) === ours).map((p) => worth(p.card)));
  const rival = best(false);
  if (best(true) > rival) return mine[0] ?? null;
  return mine.find((c) => worth(c) > rival) ?? mine[0] ?? null;
}






export function guideStep({ view, legal, taught = [], envido = 0 }) {
  const h = view?.game.hand;
  if (!h || view.you < 0 || !legal?.length) return null;
  const me = view.you;
  const open = (id) => !taught.includes(id);
  const can = (type, call) => legal.some((a) => a.type === type && (!call || a.call === call));
  if (h.pending) return can('quiero') && open('answer') ? { id: 'answer', cards: [], calls: ['quiero', 'noquiero'] } : null;
  if (!can('play') || can('flor')) return null; 
  if (open('throw')) return { id: 'throw', cards: [goodCard(h, me)], calls: [] };
  if (open('envido') && can('envido', 'envido') && envido >= GOOD_ENVIDO) return { id: 'envido', cards: [], calls: ['envido'], n: envido };
  const pieza = h.hands[me].find((c) => c && isPieza(c, h.muestra));
  if (open('pieza') && pieza && !h.results.length) return { id: 'pieza', cards: [pieza], calls: [], muestra: true };
  if (open('truco') && can('truco') && h.truco.level === 0 && h.results.at(-1) === team(me)) return { id: 'truco', cards: [], calls: ['truco'] };
  return null;
}




export function openGuide(saved, { won = 0 } = {}) {
  const taught = Array.isArray(saved?.taught) ? STEPS.filter((s) => saved.taught.includes(s)) : [];
  if (typeof saved?.on !== 'boolean') return { on: won === 0, chosen: false, taught };
  return { on: saved.on, chosen: saved.chosen === true, taught };
}

export const flipGuide = (g) => ({ on: !g.on, chosen: true, taught: g.on ? g.taught : [] });
export const learned = (g, id) => (g.taught.includes(id) ? g : { ...g, taught: [...g.taught, id] });
export const guideAfterWin = (g) => (g.chosen ? g : { ...g, on: false });
