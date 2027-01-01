










import { PACE } from '../../shared/ui/cardFlight.js';
import { team, power } from '../../../web-engine/truco/trucoRules.js';


export const TABLE_SOUNDS = Object.freeze({
  mine: 5, throw: 4, theirs: 5, kill: 4, deal: 3, mazo: 2, turn: 4, over: 4, truco: 3, envido: 3, flor: 2, quiero: 3, noquiero: 3,
  'baza-won': 3, 'baza-lost': 3, parda: 2, 'hand-won': 3, 'hand-lost': 3, match: 6, 'game-won': 1, 'game-lost': 1,
});


export const LEAD = Object.freeze({ mine: 0.046, kill: 0.048, theirs: 0.012 });

export const ANSWER = 0.36;

export const AFTER_CALL = 0.75;

export const AFTER_VOICE = 1.15;
export const MATCHES_AFTER = 1;
export const MATCH_GAP = 0.19;
export const MATCHES_AT_MOST = 6;

const CALL = { truco: 'truco', retruco: 'truco', vale4: 'truco', flor: 'flor', contraflor: 'flor', 'contraflor-resto': 'flor', achico: 'noquiero' };
const callSound = (call) => CALL[call] ?? 'envido'; 


export function touchEvents(action, seat) {
  if (action.type === 'play') return [{ kind: 'play', seat, card: action.card }];
  if (action.type === 'quiero' || action.type === 'noquiero') return [{ kind: 'answer', seat, quiero: action.type === 'quiero' }];
  if (action.type === 'mazo') return [{ kind: 'mazo', seat }];
  return [{ kind: 'call', seat, call: action.call ?? action.type }];
}


export function kills(play, hand) {
  const baza = hand.bazas.find((b) => b.some((p) => p.card === play.card && p.seat === play.seat));
  const before = (baza || []).slice(0, (baza || []).findIndex((p) => p.card === play.card));
  if (!before.length) return false;
  const at = (c) => power(c, hand.muestra);
  const best = before.reduce((a, b) => (at(b.card) > at(a.card) ? b : a));
  return team(best.seat) !== team(play.seat) && at(play.card) > at(best.card);
}









export function soundsFor(events, { game, you, next }, { flight = PACE.flight / 1000, touch = true, answer = true, voiced = false } = {}) {
  const list = events || [];
  const out = [];
  const move = list.find((e) => e.kind === 'play' || e.kind === 'call' || e.kind === 'answer' || e.kind === 'mazo');
  if (!move) return out;
  const mine = you >= 0 && move.seat === you;
  const land = move.kind === 'play' ? flight : 0;
  if (touch) {
    if (move.kind === 'play') {
      const name = kills(move, game.hand) ? 'kill' : mine ? 'mine' : 'theirs';
      if (mine && flight > 0) out.push({ name: 'throw', at: 0 });
      out.push({ name, at: Math.max(0, land - LEAD[name]) });
    } else {
      const name = move.kind === 'call' ? callSound(move.call) : move.kind === 'mazo' ? 'mazo' : move.quiero ? 'quiero' : 'noquiero';
      if (!voiced || name === 'truco' || name === 'mazo') out.push({ name, at: 0 }); 
    }
  }
  if (!answer || game.over) return out; 
  const at = land + (move.kind === 'play' ? ANSWER : voiced ? AFTER_VOICE : AFTER_CALL);
  const points = list.filter((e) => e.kind === 'points').reduce((n, e) => n + e.pts, 0);
  const matches = (from) => {
    for (let i = 0; i < Math.min(points, MATCHES_AT_MOST); i += 1) out.push({ name: 'match', at: from + i * MATCH_GAP });
  };
  const ours = (t) => you >= 0 && t === team(you);
  const baza = list.find((e) => e.kind === 'baza');
  if (game.hand.over) {
    const last = list.filter((e) => e.kind === 'points' && ['bazas', 'noquiero', 'mazo'].includes(e.why)).at(-1);
    if (you >= 0 && last) out.push({ name: ours(last.team) ? 'hand-won' : 'hand-lost', at });
    matches(at + (you >= 0 && last ? MATCHES_AFTER : 0));
  } else if (points) matches(at);
  else if (baza) out.push({ name: you < 0 || baza.result === 'parda' ? 'parda' : ours(team(baza.seat)) ? 'baza-won' : 'baza-lost', at });
  else if (game.hand.pending) return out; 
  else if (you >= 0 && next === you) out.push({ name: 'turn', at });
  else if (mine) out.push({ name: 'over', at });
  return out;
}


export function tableKey(game) {
  const plain = (k, x) => (k === 'echo' ? undefined : x);
  return JSON.stringify([game.handNo, game.hand.bazas, game.hand.calls, game.scores, game.over], plain);
}



export const FIRST = Object.freeze(['deal', 'turn', 'throw', 'mine', 'theirs']);


export function createTableSound({ play, stop, preload, early = () => {}, base, random = Math.random, clock = () => Date.now() }) {
  const urls = Object.fromEntries(Object.entries(TABLE_SOUNDS).map(([name, n]) => [name,
    Array.from({ length: n }, (_, i) => new URL(`${name}_0${i + 1}.m4a`, base).href)]));
  FIRST.forEach((name) => urls[name].forEach((u) => early(u)));
  preload(Object.values(urls).flat());
  const last = {};
  let strings = null; 
  
  function one(name, at = 0) {
    const takes = urls[name];
    let i = Math.floor(random() * takes.length) % takes.length;
    if (takes.length > 1 && i === last[name]) i = (i + 1) % takes.length;
    last[name] = i;
    if (name === 'turn' || name === 'over') strings = { url: takes[i], due: clock() + at * 1000 };
    return play(takes[i], 1, 1, at > 0 ? { after: at } : null);
  }
  return {
    urls,
    move(events, now, how) {
      
      if (strings && clock() < strings.due) stop(strings.url);
      strings = null;
      for (const s of soundsFor(events, now, how)) one(s.name, s.at);
    },
    
    deal(lead = false) { one('deal'); if (lead) one('turn', 1.05); },
    
    point(at = 0) { one('match', at); },
    gameEnd(won, at = 0) { one(won ? 'game-won' : 'game-lost', at); },
    
    hush() { for (const u of Object.values(urls).flat()) stop(u); },
  };
}
