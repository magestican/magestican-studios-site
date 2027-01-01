



import { isBot } from '../../../web-engine/truco-rules/trucoMatch.js';

export const CALLS = Object.freeze(['truco', 'retruco', 'vale4', 'envido', 'real', 'falta', 'flor', 'contraflor', 'contraflor-resto', 'achico', 'quiero', 'noquiero', 'mazo']);

export const CHAIRS = Object.freeze([null, 'ruben', 'beto', 'oscar']);

const WORD = { call: (e) => e.call, answer: (e) => (e.quiero ? 'quiero' : 'noquiero'), mazo: () => 'mazo' };


export function sitter(seats, seat, you) {
  const rel = (seat - Math.max(you, 0) + seats.length) % seats.length;
  if (!rel || !isBot(seats[seat])) return null;
  return seats.length === 2 ? CHAIRS[1] : CHAIRS[rel];
}


export function spoken(events, seats, you) {
  const e = (events || []).find((x) => Object.hasOwn(WORD, x.kind));
  if (!e || !isBot(seats[e.seat])) return null;
  const who = seats.length === 2 ? CHAIRS[1] : CHAIRS[(e.seat - Math.max(you, 0) + seats.length) % seats.length];
  const call = WORD[e.kind](e);
  return who && CALLS.includes(call) ? { who, call } : null;
}


export function createVoices(baseUrl, player, { duck = () => {} } = {}) {
  const url = (who, call) => new URL(`${who}-${call}.m4a`, baseUrl).href;
  let last = null;
  
  CALLS.forEach((call) => player.readyEarly?.(url(CHAIRS[1], call)));
  return {
    
    ready(players) {
      const here = players === 2 ? CHAIRS.slice(1, 2) : CHAIRS.slice(1);
      player.preloadFiles(here.flatMap((who) => CALLS.map((call) => url(who, call))));
    },
    
    say({ who, call }) {
      if (last) player.stopFile(last);
      last = url(who, call);
      const heard = player.playFile(last);
      if (heard) duck();
      return heard;
    },
    
    hush() { if (last) player.stopFile(last); },
  };
}
