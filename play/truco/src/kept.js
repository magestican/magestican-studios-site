


import { isTrucoCard, legalActions, actor } from '../../../web-engine/truco/trucoRules.js';
import { viewFor, isBot, botLevel } from '../../../web-engine/truco/trucoMatch.js';

export const KEPT_VERSION = 1;


export function keep(match, { truco = false } = {}) {
  return match && !match.game.over ? { v: KEPT_VERSION, truco: !!truco, match } : null;
}


export function revive(raw, settings, me = 'you') {
  try {
    if (raw?.v !== KEPT_VERSION) return null;
    const { match } = raw;
    const { seats, game } = match;
    const { opts, hand: h, scores } = game;
    const n = settings.size;
    if (seats.length !== n || seats[0] !== me || !Number.isInteger(match.seed) || !Array.isArray(match.history)) return null;
    if (!seats.slice(1).every((s) => isBot(s) && botLevel(s) === settings.level)) return null;
    if (opts.players !== n || opts.target !== settings.target || !!opts.flor !== !!settings.flor || opts.variant !== settings.variant) return null;
    if (game.over || scores.length !== 2 || !scores.every((p) => Number.isInteger(p) && p >= 0 && p < opts.target)) return null;
    const cards = [...h.hands.flat(), ...h.bazas.flat().map((p) => p.card), ...(h.muestra ? [h.muestra] : [])];
    if (h.hands.length !== n || !cards.every(isTrucoCard) || new Set(cards).size !== cards.length) return null;
    if (h.dealt.length !== n || !h.dealt.every((d) => d.length === 3 && d.every(isTrucoCard))) return null;
    if ((opts.variant === 'uy') !== !!h.muestra) return null;
    
    const s = actor(game);
    if (!h.over && !(Number.isInteger(s) && s >= 0 && s < n && legalActions(viewFor(match, s).game, s).length)) return null;
    return { match, truco: raw.truco === true };
  } catch { return null; }
}
