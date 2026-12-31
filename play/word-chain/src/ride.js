

















import { newGame, judge } from '../../../web-engine/wordchain/wordchainRules.js';
import { endsGame, fold, jaTails } from '../../../web-engine/wordchain/wordchainLang.js';
import { followers, continuations, lookup } from '../../../web-engine/wordchain/wordchainDict.js';
import { candidates } from '../../../web-engine/wordchain/wordchainBot.js';
import { PLACE_EVERY } from './travel.js';






export const RING = Object.freeze(['jeongdongjin', 'wondong', 'gyeonghwa', 'hwabon', 'bukcheon', 'wonchang', 'seungbu', 'chujeon']);

const OLD_RING = Object.freeze(['jeongdongjin', 'seungbu', 'bukcheon', 'chujeon']);
export const STOP_WORDS = PLACE_EVERY.words;

export const TAIL = 12;

export const AWAY = 3;
const KINDS = Object.freeze(['end', 'long', 'avoid']);

const LONG = Object.freeze({ en: 7, es: 8, pt: 8, tl: 7, id: 7, vi: 7, ko: 3, ja: 5 });

export const stopOf = (ride) => Math.floor(ride.n / STOP_WORDS);
export const placeOf = (ride) => RING[(RING.indexOf(ride.from) + stopOf(ride)) % RING.length];
export const roundOf = (ride) => Math.floor(stopOf(ride) / RING.length) + 1;

export const wordsLeft = (ride) => STOP_WORDS - (ride.n % STOP_WORDS);

export const LEG = 4;

export const rowFor = (stop) => (stop < LEG ? 2 : stop < 2 * LEG ? 4 : STOP_WORDS);
export const lettersIn = (word) => [...word.replace(/[\s'’-]/g, '')].length;

const VOWELS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const FINALS = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';





export function lettersOf(lang, word) {
  if (lang === 'zh') return [...new Set(word)];
  if (lang === 'ja') return [jaTails(word).at(-1)];
  if (lang === 'ko') {
    const c = word.charCodeAt(word.length - 1) - 0xac00;
    return [c % 28 ? FINALS[c % 28] : VOWELS[Math.floor((c % 588) / 28)]];
  }
  const last = lang === 'vi' ? word.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC') : fold(word);
  return [last.at(-1)];
}
const everyday = new WeakMap(); 
export function wishes(dict) {
  if (!everyday.has(dict)) {
    const count = new Map();
    for (const i of dict.common) {
      if (dict.lang === 'ja' && dict.words[i].endsWith('ん')) continue; 
      for (const x of lettersOf(dict.lang, dict.words[i])) count.set(x, (count.get(x) ?? 0) + 1);
    }
    
    everyday.set(dict, [...count].sort((a, b) => b[1] - a[1]).filter(([, n], k) => k < 5 || n > dict.common.size / 50).map(([x]) => x));
  }
  return everyday.get(dict);
}


export function askFor(dict, stop, rng, last = null) {
  if (stop === 0) return { kind: 'ride' };
  const kinds = KINDS.filter((k) => k !== 'long' || LONG[dict.lang]);
  const kind = kinds[(stop - 1) % kinds.length];
  if (kind === 'long') return { kind, n: LONG[dict.lang] };
  
  const pool = wishes(dict).slice(0, kind === 'end' ? 8 : 4).filter((x) => x !== last?.x);
  const x = pool[Math.floor(rng() * pool.length)];
  return kind === 'end' ? { kind, x } : { kind, x, n: AWAY };
}

export function newRide(dict, { link, from = RING[0], rng = Math.random }) {
  return {
    lang: dict.lang, link: newGame({ lang: dict.lang, link }).link, from: RING.includes(from) ? from : RING[0],
    n: 0, chain: [], own: [], used: new Set(), turn: 0, row: 0, stamps: [], done: false, ask: askFor(dict, 0, rng),
  };
}


export const gameOf = (ride) => ({
  lang: ride.lang, link: ride.link, chain: ride.chain, used: ride.used, turn: ride.turn, over: false, loser: null, reason: null,
});


function goesOn(dict, ride, entry) {
  if (endsGame(ride.lang, ride.link, dict.words[entry])) return false;
  return followers(dict, ride.link, entry, ride.used).some((j) => j !== entry && !endsGame(ride.lang, ride.link, dict.words[j]));
}


export function judgeRide(dict, ride, text) {
  const res = judge(dict, gameOf(ride), text);
  if (res.error) return { error: res.error === 'killer' ? 'dead' : res.error };
  return goesOn(dict, ride, res.entry) ? res : { error: 'dead' };
}


const hasWay = (dict, ride) => !ride.chain.length || followers(dict, ride.link, ride.chain.at(-1), ride.used).some((i) => goesOn(dict, ride, i));
const freshTrain = (ride) => ({ ...ride, chain: [], own: [], used: new Set() });


function withAWay(dict, ride) {
  if (hasWay(dict, ride)) return ride;
  const free = { ...ride, used: new Set(ride.chain.slice(-1)) };
  return hasWay(dict, free) ? free : freshTrain(free);
}


export function meets(dict, ride, entry) {
  const { ask } = ride;
  if (ask.kind === 'long') return lettersIn(dict.words[entry]) >= ask.n;
  if (ask.kind === 'ride') return false;
  return lettersOf(dict.lang, dict.words[entry]).includes(ask.x) === (ask.kind === 'end');
}






export function hookOn(dict, ride, entry, { own = false, rng = Math.random } = {}) {
  let next = {
    ...ride, n: ride.n + 1, chain: [...ride.chain, entry].slice(-TAIL), own: [...ride.own, own].slice(-TAIL), used: new Set(ride.used).add(entry),
  };
  const events = { stamped: false, arrived: null, round: false };
  if (own && !ride.done && meets(dict, ride, entry)) {
    if (ride.ask.kind === 'avoid' && ride.ask.n > 1) next.ask = { ...ride.ask, n: ride.ask.n - 1 };
    else { next.done = true; events.stamped = true; }
  }
  next.row = own ? 1 + (events.stamped ? rowFor(stopOf(ride)) : 0) : Math.max(0, ride.row - 1);
  if (next.n % STOP_WORDS === 0) {
    const stop = stopOf(next);
    if (ride.ask.kind === 'ride') events.stamped = true; 
    const stamps = next.done || events.stamped ? [...ride.stamps, (stop - 1) % RING.length] : ride.stamps;
    events.arrived = placeOf(next);
    events.round = stop % RING.length === 0;
    next = { ...next, row: Math.min(next.row, own ? 1 : 0), stamps: events.round ? [] : stamps, done: false, ask: askFor(dict, stop, rng, ride.ask) };
    if (events.round) next.used = new Set([entry]);
  }
  next.turn = next.row > 0 ? 1 : 0;
  return { ride: withAWay(dict, next), events };
}





export function wordFor(dict, ride, rng = Math.random) {
  const order = candidates(dict, gameOf(ride)).map((i) => [dict.common.has(i) ? 0 : 1, rng(), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const good = [];
  for (const [rare, , i] of order) {
    if (rare && good.length) break; 
    if (goesOn(dict, ride, i)) good.push(i);
    if (good.length === 4) break;
  }
  if (!good.length) return null;
  const ways = (i) => continuations(dict, ride.link, i, ride.used);
  return good.reduce((best, i) => (ways(i) > ways(best) ? i : best));
}


export function computerWord(dict, ride, { rng = Math.random } = {}) {
  let from = ride;
  let entry = wordFor(dict, from, rng);
  if (entry === null) { from = freshTrain(ride); entry = wordFor(dict, from, rng); }
  return { entry, ...hookOn(dict, from, entry, { rng }) };
}


export function wishLine(ride) {
  const { ask } = ride;
  if (ride.done || ask.kind === 'ride') return wordsLeft(ride) === 1 ? ['rideLeftOne', {}] : ['rideLeft', { n: wordsLeft(ride) }];
  if (ask.kind === 'long') return ['rideLong', { n: ask.n }];
  if (ask.kind === 'end') return [ride.lang === 'zh' ? 'rideWith' : 'rideEnd', { x: ask.x }];
  return [ride.lang === 'zh' ? 'rideWithout' : 'rideAvoid', { x: ask.x }];
}


export const rideKey = (lang, link) => `${lang}-${link}`;

export function pack(dict, ride) {
  const words = (list) => [...list].map((i) => dict.words[i]);
  const { from, n, own, row, stamps, done, ask } = ride;
  return { ring: RING.length, from, n, chain: words(ride.chain), own, used: words(ride.used), row, stamps, done, ask };
}





function onTodaysRing(kept) {
  if (kept.ring === RING.length || !OLD_RING.includes(kept.from)) return kept;
  const stop = stopOf(kept);
  const at = RING.indexOf(OLD_RING[(OLD_RING.indexOf(kept.from) + stop) % OLD_RING.length]);
  const from = RING[(((at - stop) % RING.length) + RING.length) % RING.length];
  const before = Math.floor((stop % RING.length) / OLD_RING.length) * OLD_RING.length;
  return { ...kept, from, stamps: Array.isArray(kept.stamps) ? kept.stamps.filter((s) => s < OLD_RING.length).map((s) => s + before) : [] };
}


export function openRide(dict, link, stored, rng = Math.random) {
  if (!stored || !Number.isSafeInteger(stored.n) || stored.n < 1 || !RING.includes(stored.from)) return null;
  const kept = onTodaysRing(stored);
  const list = (x) => (Array.isArray(x) ? x : []);
  const entries = (x) => list(x).slice(0, 200).map((w) => (typeof w === 'string' ? lookup(dict, w)[0] : undefined));
  const all = entries(kept.chain);
  const from = Math.max(all.lastIndexOf(undefined) + 1, all.length - TAIL); 
  const ride = {
    ...newRide(dict, { link, from: kept.from, rng }), n: kept.n,
    chain: all.slice(from), own: all.map((_, k) => list(kept.own)[k] === true).slice(from),
    used: new Set(entries(kept.used).filter((i) => i !== undefined)),
    stamps: [...new Set(list(kept.stamps))].filter((s) => Number.isInteger(s) && s >= 0 && s < RING.length),
    done: kept.done === true,
  };
  ride.row = Number.isInteger(kept.row) ? Math.min(Math.max(kept.row, 0), wordsLeft(ride)) : 0;
  ride.turn = ride.row > 0 ? 1 : 0;
  const { kind, x, n } = kept.ask ?? {};
  const letter = wishes(dict).includes(x);
  const count = Number.isInteger(n) && n > 0;
  const whole = kind === 'ride' || (kind === 'long' && count) || (kind === 'end' && letter) || (kind === 'avoid' && letter && count);
  ride.ask = whole ? { kind, ...(letter && { x }), ...(count && { n }) } : askFor(dict, stopOf(ride), rng);
  return withAWay(dict, ride);
}
