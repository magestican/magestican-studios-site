














import { normalise, keyOf, head, tails, fold } from './wordchainLang.js';






const LOADERS = Object.freeze({
  en: () => import('./data/en.js'),
  es: () => import('./data/es.js'),
  pt: () => import('./data/pt.js'),
  tl: () => import('./data/tl.js'),
  ja: () => import('./data/ja.js'),
  ko: () => import('./data/ko.js'),
  id: () => import('./data/id.js'),
  vi: () => import('./data/vi.js'),
  zh: () => import('./data/zh.js'),
});

const SLICE_MS = 8;

const breathe = () => globalThis.scheduler?.yield?.() ?? new Promise((r) => { setTimeout(r); });





export async function loadDict(lang, { now = () => performance.now(), pause = breathe } = {}) {
  const mod = await (LOADERS[lang] ?? LOADERS.en)();
  const work = building(mod.LANG, mod);
  let began = now();
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
    if (now() - began < SLICE_MS) continue;
    await pause();
    began = now();
  }
}










function createSounds(SOUNDS) {
  const usual = new Map();
  for (const line of String(SOUNDS).split('\n')) {
    const [sound, chars = ''] = line.split(' ');
    for (const c of chars) usual.set(c, sound);
  }
  const ends = [];                 
  const readings = new Map();      
  const twice = new Map();         
  const note = (c, s) => readings.set(c, (readings.get(c) ?? new Set()).add(s));
  return {
    add(word, first = usual.get(word[0]), last = usual.get(word[3])) {
      ends.push([first, last]);
      note(word[0], first);
      note(word[3], last);
    },
    close() {
      for (const [c, all] of readings) {
        if (all.size > 1) for (const s of all) twice.set(s, [...(twice.get(s) ?? []), `${s}/${c}`]);
      }
    },
    head: (i, word) => (readings.get(word[0]).size > 1 ? `${ends[i][0]}/${word[0]}` : ends[i][0]),
    tails(i, word) {
      const s = ends[i][1];
      const own = [...readings.get(word[3])].filter((r) => r !== s).map((r) => `${r}/${word[3]}`);
      return [s, ...(twice.get(s) ?? []), ...own];
    },
    last: (i) => ends[i][1],
  };
}


export function createDict(lang, data) {
  const work = building(lang, data);
  for (;;) { const { done, value } = work.next(); if (done) return value; }
}


function* building(lang, { WORDS, COMMON = '', SOUNDS = '', UNSAID = '', TRADITIONAL = '' }) {
  const words = [];
  const sounds = lang === 'zh' ? createSounds(SOUNDS) : null;
  const surface = [];
  const byKey = new Map();
  const bySurface = new Map();
  const byFold = new Map();
  let n = 0;
  for (const line of String(WORDS).split('\n')) {
    if ((n += 1) % 256 === 0) yield;
    if (!line) continue;
    const sp = lang === 'ja' || lang === 'zh' ? line.indexOf(' ') : -1;
    const word = sp > 0 ? line.slice(0, sp) : line;
    const written = lang === 'ja' && sp > 0 ? line.slice(sp + 1) : null;
    const key = keyOf(lang, word);
    if (key === null || byKey.has(key)) continue;
    const i = words.length;
    words.push(word);
    surface.push(written);
    byKey.set(key, i);
    sounds?.add(word, ...(sp > 0 ? line.slice(sp + 1).split(' ') : []));
    if (written) bySurface.set(written, [...(bySurface.get(written) ?? []), i]);
    if (!['ja', 'ko', 'vi', 'zh'].includes(lang)) {
      
      
      const f = fold(word);
      byFold.set(f, byFold.has(f) ? -1 : i);
    }
  }
  sounds?.close();
  const common = new Set();
  for (const w of String(COMMON).split('\n')) {
    if ((n += 1) % 256 === 0) yield;
    const i = byKey.get(keyOf(lang, w));
    if (i !== undefined) common.add(i);
  }
  
  const unsaid = new Set(String(UNSAID).split('\n').map((w) => byKey.get(w)).filter((i) => i !== undefined));
  const simplified = new Map((String(TRADITIONAL).match(/../g) ?? []).map((p) => [p[0], p[1]]));
  return { lang, words, surface, byKey, bySurface, byFold, common, unsaid, simplified, sounds, heads: new Map() };
}


export function lookup(dict, text) {
  const raw = String(text ?? '').normalize('NFC').trim();
  const key = keyOf(dict.lang, raw);
  if (key !== null && dict.byKey.has(key)) return [dict.byKey.get(key)];
  if (dict.lang === 'ja') return dict.bySurface.get(raw) ?? [];
  if (key !== null && dict.simplified.size) {
    
    for (const keep of ['乾', '']) {
      const i = dict.byKey.get([...key].map((c) => (keep.includes(c) ? c : dict.simplified.get(c) ?? c)).join(''));
      if (i !== undefined) return [i];
    }
  }
  if (key !== null && dict.byFold.size) {
    const i = dict.byFold.get(fold(key));
    if (i !== undefined && i >= 0) return [i];
  }
  return [];
}


function headIndex(dict, link) {
  let idx = dict.heads.get(link);
  if (idx) return idx;
  idx = new Map();
  dict.words.forEach((w, i) => {
    const h = headOf(dict, link, i);
    if (!idx.has(h)) idx.set(h, []);
    idx.get(h).push(i);
  });
  dict.heads.set(link, idx);
  return idx;
}




function cached(dict, kind, link, i, fn) {
  const name = `${kind}:${link}`;
  let arr = dict.cache?.get(name);
  if (!arr) {
    if (!dict.cache) dict.cache = new Map();
    arr = new Array(dict.words.length);
    dict.cache.set(name, arr);
  }
  return arr[i] ?? (arr[i] = fn(dict.lang, link, dict.words[i]));
}
export const headOf = (dict, link, i) => cached(dict, 'h', link, i, link === 'sound' ? (_lang, _link, w) => dict.sounds.head(i, w) : head);
export const tailsOf = (dict, link, i) => cached(dict, 't', link, i, link === 'sound' ? (_lang, _link, w) => dict.sounds.tails(i, w) : tails);


export const soundAsked = (dict, i) => [dict.words[i][3], dict.sounds.last(i)];


export function startingWith(dict, link, heads) {
  const idx = headIndex(dict, link);
  const out = [];
  for (const h of heads) for (const i of idx.get(h) ?? []) out.push(i);
  return out;
}


export const followers = (dict, link, i, used = new Set()) => startingWith(dict, link, tailsOf(dict, link, i)).filter((j) => !used.has(j));







export function continuations(dict, link, i, used = new Set()) {
  const idx = headIndex(dict, link);
  const hs = tailsOf(dict, link, i);
  let n = 0;
  for (const h of hs) n += idx.get(h)?.length ?? 0;
  for (const j of used) if (hs.includes(headOf(dict, link, j))) n--;
  return n;
}






export function isKiller(dict, link, i) {
  let n = continuations(dict, link, i);
  if (tailsOf(dict, link, i).includes(headOf(dict, link, i))) n -= 1;
  return n <= 0;
}


export function display(dict, i) {
  const w = dict.words[i];
  const s = dict.surface[i];
  return s ? `${s} (${w})` : w;
}


export const shapeOf = (lang, text) => normalise(lang, text);
