
















import { chooseAction } from '../../../web-engine/truco-rules/trucoBot.js';
import { createMatch, act as play, nextHand, rematch, viewFor } from '../../../web-engine/truco-rules/trucoMatch.js';
import { TRUCO_CALLS, actor, legalActions } from '../../../web-engine/truco-rules/trucoRules.js';
import { createLooks, sawIt } from './rival.js';
import { claim, isTrue, signsIn } from './signs.js';

export const YOU = 0;
export const MARTA = 1;
export const TERESA = 2;
export const RUBEN = 3;
export const NAMES = Object.freeze(['you', 'marta', 'teresa', 'ruben']);
const SEATS = ['you', 'bot:medium#1', 'bot:hard#2', 'bot:medium#3'];
const LEVEL = [null, 'medium', 'hard', 'medium'];

export const OPEN_MS = 2300; 
export const TAP_MS = 700; 
export const SETTLE_MS = 450; 
export const MORE_MS = 2800; 
export const HER_SIGN_MS = 1700; 
export const TELL_MS = 1650; 
export const THINK_MS = [1500, 2300]; 
export const ANSWER_MS = [1700, 2500]; 
export const BAZA_MS = 2100; 
const FOOLED = 2; 

const between = ([a, b], roll) => a + (b - a) * roll;

export function createTable(start, { random = Math.random, seed = Math.floor(random() * 2 ** 32), match: first = {}, scores = null } = {}) {
  let match = createMatch({ seats: SEATS, variant: 'uy', target: 40, seed, mano: YOU, ...first });
  if (scores) match = { ...match, game: { ...match.game, scores: [...scores] } }; 
  let hands = 0;
  let lies = 0; 
  let t; 

  const begin = (ms) => {
    hands += 1;
    t = {
      from: ms,
      phase: 'greet',
      looks: createLooks(ms + OPEN_MS - 200, random), 
      eyes: 'you',
      chin: false,
      made: null, 
      signs: [], 
      told: [[], [], [], []], 
      tells: hands > 2 ? 0 : null, 
      hers: null, 
      his: null, 
      hisDone: hands < 2, 
      next: Infinity, 
      dealt: false,
    };
  };
  begin(start);

  
  const letThemPlay = () => { t.phase = 'play'; if (!t.hisDone) t.looks.signNext(); };

  const h = () => match.game.hand;
  const turn = () => actor(match.game);
  const ev = (seat, act, more) => ({ who: NAMES[seat], seat, act, ...more });
  const wait = (ms, range) => { t.next = ms + between(range, random()); };

  
  const gently = (seat, action) => {
    if (action.call !== 'falta') return action;
    const legal = legalActions(match.game, seat);
    return legal.find((a) => a.call === 'real') ?? legal.find((a) => a.call === 'envido') ?? legal.find((a) => a.type === 'quiero') ?? action;
  };

  
  const move = (ms, seat, action) => {
    const answers = h().pending?.kind;
    const level = h().pending?.kind === 'truco' ? h().pending.level : h().truco.level;
    const r = play(match, SEATS[seat], action);
    if (r.error) return null;
    match = r.match;
    const out = [];
    if (action.type === 'play') out.push(ev(seat, 'card', { card: action.card, baza: h().bazas.findIndex((b) => b.some((p) => p.card === action.card)) }));
    else {
      const say = { truco: TRUCO_CALLS[level], envido: action.call, contraflor: action.resto ? 'contraflor-resto' : 'contraflor' }[action.type] ?? action.type;
      out.push(ev(seat, 'say', { say, to: answers }));
    }
    let hold = 0;
    for (const e of match.game.events) {
      if (e.kind === 'baza') { out.push({ act: 'baza', n: e.n, seat: e.seat, result: e.result }); hold = BAZA_MS; }
      if (e.kind === 'envido' && e.accepted) out.push(ev(e.seat, 'points', { points: e.points }));
      if (e.kind === 'points') out.push({ act: 'score', team: e.team, points: e.pts, why: e.why, scores: match.game.scores.slice() });
    }
    if (h().over) {
      t.phase = 'over';
      const lied = t.signs.filter((s) => s.passed && !isTrue(s.sign, h().dealt[YOU], h().muestra)).length;
      lies = lied ? lies + lied : t.signs.some((s) => s.passed) ? 0 : lies;
      out.push({ act: 'over', team: h().winner ?? match.game.winner, worth: h().worth, lastWord: action.type === 'play' ? null : seat, game: match.game.over ? match.game.winner : null, lied });
    }
    wait(ms + hold, h().pending ? ANSWER_MS : THINK_MS);
    return out;
  };

  const settle = (ms) => {
    const { sign } = t.made;
    if (sign === 'unsure') { t.made = null; return [ev(TERESA, 'tilt', { read: sign })]; }
    const seen = sawIt(t.looks.until(t.made.to), t.made);
    const believed = lies < FOOLED || isTrue(sign, h().dealt[YOU], h().muestra);
    const said = { ...claim(YOU, sign, h().muestra), sign };
    if (believed) t.told[TERESA].push(said);
    if (seen) t.told[RUBEN].push(said);
    const result = { sign, how: t.made.how, seen, passed: believed };
    t.signs.push(result);
    t.made = null;
    t.next = Math.max(t.phase === 'signs' ? ms + MORE_MS : 0, t.next === Infinity ? 0 : t.next, ms + THINK_MS[0]);
    const out = [];
    if (seen) out.push(ev(RUBEN, 'te-vi', { from: t.eyes }), ev(TERESA, 'caught'));
    else out.push(ev(TERESA, believed ? 'nod' : 'doubt'));
    out.push({ act: 'sign', ...result });
    return out;
  };

  
  const wantsChin = () => t.phase === 'signs' || (t.phase === 'play' && turn() === YOU);

  return {
    get phase() { return t.phase; },
    get eyes() { return t.eyes; },
    get chin() { return t.chin; },
    get open() { return t.chin && !t.made && !t.hers?.at; },
    get game() { return match.game; },
    get signs() { return t.signs; },
    get told() { return t.told; },
    get hands() { return hands; },
    
    get mine() { return h().hands[YOU]; },
    get muestra() { return h().muestra; },
    get moves() { return t.phase === 'play' || (t.phase === 'signs' && turn() === YOU) ? legalActions(match.game, YOU) : []; },

    
    tick(ms) {
      const out = [];
      if (!t.dealt) { t.dealt = true; out.push({ act: 'deal', mine: h().dealt[YOU].slice(), muestra: h().muestra, mano: match.game.mano }); }
      if (t.phase === 'greet' && ms >= t.from + OPEN_MS) { t.phase = 'signs'; t.next = Infinity; }
      if (t.phase !== 'over' && ms >= t.from + OPEN_MS - 200) {
        const { at, from } = t.looks.at(ms);
        if (at !== t.eyes) {
          if (t.his && at !== 'mate') {
            if (!t.his.caught) t.told[MARTA].push(claim(RUBEN, t.his.sign, h().muestra));
            t.his = null;
          }
          t.eyes = at;
          if (at === 'glass') out.push(ev(RUBEN, 'down'));
          if (at === 'rise') out.push(ev(RUBEN, 'up'));
          if (at === 'mate') {
            t.his = { sign: signsIn(h().dealt[RUBEN], h().muestra)[0], from, caught: false };
            t.hisDone = true;
            out.push(ev(RUBEN, 'signs', { sign: t.his.sign }));
          }
        }
      }
      if (t.made && ms >= t.made.to + SETTLE_MS) out.push(...settle(ms));
      
      if (t.phase === 'signs' && !t.made && ms >= t.next) { letThemPlay(); wait(ms, THINK_MS); }
      if (t.hers?.at && ms >= t.hers.at + HER_SIGN_MS) { t.hers = { done: true }; out.push(ev(TERESA, 'rests')); wait(ms, THINK_MS); }
      
      if (t.phase === 'play' && !t.hers && !t.made && !h().pending && h().results.length === 0) {
        
        if (t.tells === null && t.hisDone && !t.his) { t.tells = ms + TELL_MS; out.push(ev(TERESA, 'tells')); }
        const look = t.looks.at(ms);
        if (t.tells !== null && ms >= t.tells && look.at === 'glass' && look.to - ms > HER_SIGN_MS && ms - look.from > 350) {
          t.hers = { at: ms };
          t.chin = false;
          out.push(ev(TERESA, 'signs', { sign: signsIn(h().dealt[TERESA], h().muestra)[0] }));
        }
      }
      const chin = wantsChin() && !t.hers?.at;
      if (chin !== t.chin && !t.made) { t.chin = chin; out.push(ev(TERESA, chin ? 'chin' : 'chin-down')); }
      const seat = turn();
      const herTurnToSign = !t.hers && !h().pending && h().results.length === 0; 
      if (t.phase === 'play' && seat !== null && seat !== YOU && !t.made && !t.hers?.at && !herTurnToSign && ms >= t.next) {
        const chosen = chooseAction({ ...viewFor(match, seat), told: t.told[seat] }, { level: LEVEL[seat], rng: random });
        out.push(...move(ms, seat, hands === 1 ? gently(seat, chosen.action) : chosen.action));
      }
      return out;
    },

    
    sign({ sign, from, to, how }) {
      if (!t.chin || t.made || t.hers?.at || t.phase === 'over') return false;
      t.made = { sign, from, to: to ?? from + TAP_MS, how };
      return true;
    },

    
    go(ms) { if (t.phase === 'signs' && !t.made) t.next = ms; },

    
    act(ms, action) {
      if (turn() !== YOU || t.made || !['signs', 'play'].includes(t.phase)) return null;
      const out = move(ms, YOU, action);
      if (out && t.phase === 'signs') letThemPlay();
      return out;
    },

    
    catch() {
      if (!t.his || t.his.caught) return null;
      t.his.caught = true;
      return { act: 'caught-him', sign: t.his.sign };
    },

    next(ms) {
      if (t.phase !== 'over') return false;
      match = match.game.over ? rematch(match, Math.floor(random() * 2 ** 32)) : nextHand(match);
      begin(ms);
      return true;
    },
  };
}
