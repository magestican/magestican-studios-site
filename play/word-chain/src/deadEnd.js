













import { defaultLink } from '../../../web-engine/wordchain/wordchainLang.js';
import { followers, headOf, isKiller, lookup, tailsOf } from '../../../web-engine/wordchain/wordchainDict.js';
import { newGame, judge, play } from '../../../web-engine/wordchain/wordchainRules.js';
import { DAILY_WORDS } from './dailyWords.js';

export const LANG = 'ko';
const LINK = defaultLink(LANG);
export const STEPS = 7;         
export const HINT_FROM = 3;     
export const BETS = 4;          
const WAYS = 3;                 
const LOOKED_AT = 40;           





export const DEAD_ENDS = Object.freeze(`이름|기름|어둠|리듬|수컷|도넛|사냥꾼|기쁨|기슭|수탉|인턴|이야기꾼|지난여름|사기꾼|리액션|사과잼|자리다툼|어저께|장사꾼|
  이것저것|지름|어스름|리셉션|인플레이션|치킨|나무꾼|아픔|산기슭|일꾼|시즌|유턴|사이시읏`.split('|').map((w) => w.trim()));
const FIRSTS = DAILY_WORDS[LANG];


const at = (dict, word) => lookup(dict, word)[0];


const lines = new WeakMap();
function lineOf(dict, dead) {
  if (!lines.has(dict)) lines.set(dict, new Map());
  const held = lines.get(dict);
  if (!held.has(dead)) {
    const trap = at(dict, DEAD_ENDS[dead]);
    const head = headOf(dict, LINK, trap);
    held.set(dead, { dict, trap, head, next: new Map(), bad: (i) => tailsOf(dict, LINK, i).includes(head) });
  }
  return held.get(dead);
}





function after(line, i) {
  const ending = tailsOf(line.dict, LINK, i).join(' ');
  if (!line.next.has(ending)) {
    const all = followers(line.dict, LINK, i).filter((j) => j !== line.trap && !isKiller(line.dict, LINK, j));
    line.next.set(ending, { all, safe: all.filter((j) => !line.bad(j)), known: all.filter((j) => line.dict.common.has(j)) });
  }
  return line.next.get(ending);
}
const safeAfter = (line, i, used) => after(line, i).safe.filter((j) => j !== i && !used.has(j));
const someSafe = (line, i, used, ok) => after(line, i).safe.some((j) => j !== i && !used.has(j) && ok(j));


const hasWayOut = (line, i, used) => someSafe(line, i, used, (mine) => someSafe(line, mine, used, (x) => x !== i && someSafe(line, x, used, (y) => y !== mine)));


function pull(line, i, used, ways) {
  const f = after(line, i).known.filter((j) => j !== i && !used.has(j));
  const ok = f.filter((j) => !line.bad(j)).length;
  return ok < ways ? -1 : (f.length - ok) / f.length;
}

function draw(line, pool, used, ways, rng) {
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const looked = pool.length > LOOKED_AT ? [...new Set(Array.from({ length: LOOKED_AT }, () => pick(pool)))] : pool;
  const weighed = looked.map((i) => [pull(line, i, used, ways), i]).filter(([p]) => p >= 0).sort((a, b) => b[0] - a[0]);
  
  while (weighed.length) {
    const top = weighed.filter(([p]) => p === weighed[0][0]);
    const [, i] = pick(top);
    if (hasWayOut(line, i, used)) return i;
    weighed.splice(weighed.findIndex(([, j]) => j === i), 1);
  }
  return null;
}


function answer(line, mine, used, rng) {
  const all = safeAfter(line, mine, used);
  const known = all.filter((i) => line.dict.common.has(i));
  return draw(line, known, used, WAYS, rng) ?? draw(line, all, used, 1, rng) ?? all.find((i) => hasWayOut(line, i, used)) ?? null;
}
const canAnswer = (line, mine, used) => someSafe(line, mine, used, (i) => hasWayOut(line, i, used));



export function deadSyllables(dict, dead) {
  const { head, bad } = lineOf(dict, dead);
  const ends = new Set([...dict.common].filter(bad).map((i) => dict.words[i].at(-1)));
  ends.delete(head);
  return [head, ...[...ends].sort()];
}


export function firstFor(dict, dead, rng) {
  const line = lineOf(dict, dead);
  const fits = (i) => i !== undefined && !line.bad(i)
    && pull(line, i, new Set([line.trap, i]), WAYS) >= 0 && hasWayOut(line, i, new Set([line.trap, i]));
  
  const left = FIRSTS.map((_, k) => k);
  while (left.length) {
    const [k] = left.splice(Math.floor(rng() * left.length), 1);
    if (fits(at(dict, FIRSTS[k]))) return k;
  }
  return 0; 
}


export function leadsTo(dict, dead) {
  const line = lineOf(dict, dead);
  const hits = FIRSTS.filter((w) => line.bad(at(dict, w)));
  return hits[0] ?? dict.words[[...dict.common].find((i) => line.bad(i) && i !== line.trap)];
}


const isBet = (n) => isInt(n) && n < BETS;

export function trapQuery({ dead, first, bet = null, how = null }) {
  const r = how ? `&r=${how.dead}.${how.n}${how.end === 'trap' ? 'x' : ''}${isBet(how.bet) ? `&was=${how.bet}` : ''}` : '';
  return `dead=${dead}&first=${first}${isBet(bet) ? `&bet=${bet}` : ''}${r}`;
}


export function readTrap(params) {
  const num = (name, list) => { const v = params.get(name); return /^\d{1,3}$/.test(v ?? '') && Number(v) < list.length ? Number(v) : null; };
  const dead = num('dead', DEAD_ENDS);
  const first = num('first', FIRSTS);
  if (dead === null || first === null) return null;
  const wager = (name) => { const v = params.get(name); return /^\d$/.test(v ?? '') && isBet(Number(v)) ? Number(v) : null; };
  const m = /^(\d{1,3})\.([0-7])(x?)$/.exec(params.get('r') ?? '');
  const honest = m && Number(m[1]) < DEAD_ENDS.length && !(m[3] && Number(m[2]) === STEPS);
  return { dead, first, bet: wager('bet'), how: honest ? { dead: Number(m[1]), n: Number(m[2]), end: m[3] ? 'trap' : Number(m[2]) === STEPS ? 'through' : 'late', bet: wager('was') } : null };
}
export const trapKey = ({ dead, first }) => `${dead}.${first}`;



export const newTrapRide = ({ dead, first, timer, now }) => ({ dead, first, timer, turnAt: now, log: [], end: null, done: false });

export const pageToMove = (ride) => !ride.end && ride.log.length % 2 === 1;

export const carriagesPast = (ride) => Math.ceil(ride.log.length / 2) - (ride.end === 'trap' ? 1 : 0);
export const showsHint = (ride) => !ride.end && Math.floor(ride.log.length / 2) >= HINT_FROM;

export const turnLeft = (ride, now) => (!ride.timer || ride.end || pageToMove(ride) ? null : Math.max(0, ride.timer - (now - ride.turnAt) / 1000));


export function trapState(dict, ride) {
  const first = at(dict, FIRSTS[ride.first]);
  let game = play(dict, newGame({ lang: LANG }), first);
  const chain = [{ text: dict.words[first], who: 'first' }];
  ride.log.forEach((word, k) => {
    const { entry } = judge(dict, game, word);
    if (entry === undefined) return; 
    game = play(dict, game, entry);
    chain.push({ text: dict.words[entry], who: k % 2 ? 'page' : 'me' });
  });
  if (ride.end === 'trap') chain.push({ text: DEAD_ENDS[ride.dead], who: 'dead' });
  return { game, chain };
}
const usedIn = (line, game) => new Set(game.used).add(line.trap);


export function playTrapWord(dict, ride, text, now) {
  if (ride.end || pageToMove(ride) || turnLeft(ride, now) === 0) return { error: 'over' };
  const { game } = trapState(dict, ride);
  const j = judge(dict, game, text);
  if (j.entry === undefined) return { error: j.error };
  const line = lineOf(dict, ride.dead);
  const log = [...ride.log, dict.words[j.entry]];
  if (line.bad(j.entry)) return { ride: { ...ride, log, end: 'trap' } };
  if (log.length === STEPS * 2 - 1) return { ride: { ...ride, log, end: 'through' } };
  if (!canAnswer(line, j.entry, usedIn(line, game).add(j.entry))) return { error: 'dead' };
  return { ride: { ...ride, log } };
}


export function pageAnswers(dict, ride, now, rng) {
  if (!pageToMove(ride)) return ride;
  const { game } = trapState(dict, ride);
  const line = lineOf(dict, ride.dead);
  const i = answer(line, game.chain.at(-1), usedIn(line, game), rng);
  return { ...ride, log: [...ride.log, dict.words[i]], turnAt: now };
}


export const standStill = (ride) => (ride.end || pageToMove(ride) ? ride : { ...ride, end: 'late' });


export function savingWord(dict, ride) {
  const line = lineOf(dict, ride.dead);
  const upTo = { ...ride, end: null, log: ride.end === 'trap' ? ride.log.slice(0, -1) : ride.log };
  const { game } = trapState(dict, upTo);
  const used = usedIn(line, game);
  const from = game.chain.at(-1);
  const rank = (i) => [dict.common.has(i) ? 0 : 1, dict.words[i].length, -after(line, i).safe.length];
  const ways = safeAfter(line, from, used).map((i) => [rank(i), i]).sort(([a], [b]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const best = ways.find(([, i]) => canAnswer(line, i, new Set(used).add(i)));
  return best ? dict.words[best[1]] : null;
}


const KEEP_RIDES = 8;
const KEEP_KEYS = 300;
const isInt = (n) => Number.isInteger(n) && n >= 0;
const isDead = (n) => isInt(n) && n < DEAD_ENDS.length;
const isKey = (k) => typeof k === 'string' && /^\d+\.\d+$/.test(k);
const isRide = (r) => !!r && isDead(r.dead) && isInt(r.first) && r.first < FIRSTS.length && isInt(r.timer) && isInt(r.turnAt)
  && Array.isArray(r.log) && r.log.length < STEPS * 2 && r.log.every((w) => typeof w === 'string') && [null, 'through', 'trap', 'late'].includes(r.end);

export function cleanTraps(raw) {
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    day: isInt(raw?.day) ? raw.day : 0,
    three: list(raw?.three).filter((t) => isDead(t?.dead) && isInt(t.first) && t.first < FIRSTS.length).map(({ dead, first }) => ({ dead, first })).slice(0, 3),
    laid: list(raw?.laid).filter(isKey).slice(-KEEP_KEYS),
    ridden: list(raw?.ridden).filter(isKey).slice(-KEEP_KEYS),
    rides: list(raw?.rides).filter(isRide).map(({ dead, first, timer, turnAt, log, end, done }) => ({ dead, first, timer, turnAt, log, end, done: done === true })).slice(-KEEP_RIDES),
  };
}


export function withThree(dict, book, day, rng) {
  if (book.day === day && book.three.length === 3) return book;
  const seen = [...book.laid, ...book.ridden].map((k) => Number(k.split('.')[0]));
  const all = DEAD_ENDS.map((_, k) => k);
  
  const order = [...all.filter((k) => !seen.includes(k)), ...[...new Set([...seen].reverse())].reverse()];
  const pool = order.slice(0, Math.max(3, Math.min(6, all.length - new Set(seen).size)));
  const three = [];
  while (three.length < 3) three.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return { ...book, day, three: three.map((dead) => ({ dead, first: firstFor(dict, dead, rng) })) };
}

const add = (list, key) => (list.includes(key) ? list : [...list, key]);
export const withLaid = (book, trap) => cleanTraps({ ...book, laid: add(book.laid, trapKey(trap)) });
export const withTrapRide = (book, ride) => cleanTraps({
  ...book, ridden: add(book.ridden, trapKey(ride)), rides: [...book.rides.filter((r) => trapKey(r) !== trapKey(ride)), ride],
});
export const trapRideOf = (book, trap) => book.rides.find((r) => trapKey(r) === trapKey(trap)) ?? null;
export const howItWent = (ride, bet = null) => ({ dead: ride.dead, n: carriagesPast(ride), end: ride.end, bet });
