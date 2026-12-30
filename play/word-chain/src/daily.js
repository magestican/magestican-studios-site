















import { defaultLink, endsGame, jaHead, toHiragana } from '../../../web-engine/wordchain/wordchainLang.js';
import { continuations, lookup } from '../../../web-engine/wordchain/wordchainDict.js';
import { newGame, judge, play } from '../../../web-engine/wordchain/wordchainRules.js';
import { DAILY_WORDS } from './dailyWords.js';

export const RIDE_SECONDS = 60;
const KEEP_RIDES = 8;       
const KEEP_DAYS = 400;



export function dayNumber(date) {
  const days = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 11, 31);
  return Math.max(1, Math.round(days / 86400000) + 1);
}

export function dailyWord(lang, day) {
  const list = DAILY_WORDS[lang] ?? DAILY_WORDS.en;
  return list[(day - 1) % list.length];
}





export function openingDay(param, today) {
  const n = /^\d{1,5}$/.test(param ?? '') ? Number(param) : NaN;
  return n >= 1 && Math.abs(n - today) <= 1 ? n : today;
}


export function nextTrainIn(date) {
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const min = Math.max(1, Math.ceil((midnight - date) / 60000));
  return { h: Math.floor(min / 60), m: min % 60 };
}



export const newRide = ({ day, lang, now }) => ({ day, lang, at: now, log: [], done: false });

const elapsed = (ride, now) => Math.max(0, (now - ride.at) / 1000);
export const secondsLeft = (ride, now) => Math.max(0, RIDE_SECONDS - elapsed(ride, now));


export function rideState(dict, ride) {
  const engine = lookup(dict, dailyWord(ride.lang, ride.day))[0];
  let game = play(dict, newGame({ lang: ride.lang }), engine);
  let chain = [{ entry: engine, text: dict.words[engine], s: 0 }];
  for (const [s, word] of ride.log) {
    if (word === undefined) {
      if (chain.length < 2) continue;
      chain = chain.slice(0, -1);
      game = { ...game, chain: game.chain.slice(0, -1) };
      continue;
    }
    const j = judge(dict, game, word);
    if (j.entry === undefined) continue; 
    game = play(dict, game, j.entry);
    chain = [...chain, { entry: j.entry, text: dict.words[j.entry], s }];
  }
  return { game, chain };
}

export const carriages = (dict, ride) => rideState(dict, ride).chain.length - 1;


export function tryWord(dict, ride, text, now) {
  if (secondsLeft(ride, now) <= 0) return { error: 'over' };
  const { game } = rideState(dict, ride);
  const j = judge(dict, game, text);
  if (j.entry === undefined) return { error: j.error };
  const link = defaultLink(ride.lang);
  const word = dict.words[j.entry];
  const used = new Set(game.used).add(j.entry);
  if (endsGame(ride.lang, link, word) || continuations(dict, link, j.entry, used) <= 0) return { error: 'dead' };
  return { ride: { ...ride, log: [...ride.log, [Math.floor(elapsed(ride, now)), word]] } };
}


export function uncouple(dict, ride, now) {
  if (secondsLeft(ride, now) <= 0 || carriages(dict, ride) < 1) return ride;
  return { ...ride, log: [...ride.log, [Math.floor(elapsed(ride, now))]] };
}


const PACE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const MAX_PACE = 120;

export const paceCode = (dict, ride) => rideState(dict, ride).chain.slice(1).map((c) => PACE[c.s]).join('');


export function readPace(code) {
  if (typeof code !== 'string' || code.length > MAX_PACE) return null;
  const out = [...code].map((c) => PACE.indexOf(c));
  return out.every((s, k) => s >= 0 && s <= RIDE_SECONDS && (k === 0 || s >= out[k - 1])) ? out : null;
}

export const carriagesAt = (pace, second) => pace.filter((s) => s <= second).length;


export const shareQuery = (dict, ride) => `day=${ride.day}&wl=${ride.lang}&f=${paceCode(dict, ride)}`;


const isInt = (n) => Number.isInteger(n) && n >= 0;
const isEntry = (e) => Array.isArray(e) && isInt(e[0]) && e[0] <= RIDE_SECONDS && (e.length === 1 || typeof e[1] === 'string');
const isRide = (r) => !!r && isInt(r.day) && r.day >= 1 && typeof r.lang === 'string' && isInt(r.at) && Array.isArray(r.log) && r.log.every(isEntry);

export function cleanBook(raw) {
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    rides: list(raw?.rides).filter(isRide).map(({ day, lang, at, log, done }) => ({ day, lang, at, log, done: done === true })).slice(-KEEP_RIDES),
    days: [...new Set(list(raw?.days).filter((d) => isInt(d) && d >= 1))].sort((a, b) => a - b).slice(-KEEP_DAYS),
  };
}

export const rideOf = (book, lang, day) => book.rides.find((r) => r.lang === lang && r.day === day) ?? null;

export function withRide(book, ride) {
  const others = book.rides.filter((r) => r.lang !== ride.lang || r.day !== ride.day);
  return cleanBook({ rides: [...others, ride], days: [...book.days, ride.day] });
}


export function streak(book, today) {
  const days = new Set(book.days);
  let d = days.has(today) ? today : today - 1;
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
}


const jaLast = (w) => /(?:[^ぁぃぅぇぉゃゅょゎー][ぁぃぅぇぉゃゅょゎ]?|[ぁぃぅぇぉゃゅょゎ])ー*$/.exec(w)?.[0] ?? w.slice(-1);


export function splitWord(lang, link, word) {
  let head = 1;
  let tail = 1;
  if (lang === 'vi') {
    const [a, b = ''] = word.split(' ');
    
    return [b ? `${a} ` : a, '', b];
  }
  if (lang === 'ja') {
    head = jaHead(toHiragana(word)).length;
    tail = jaLast(word).length;
  } else if (link === 'two') {
    head = 2;
    tail = 2;
  }
  const n = word.length;
  tail = Math.min(tail, n);
  head = Math.min(head, n - tail);
  return [word.slice(0, head), word.slice(head, n - tail), word.slice(n - tail)];
}
