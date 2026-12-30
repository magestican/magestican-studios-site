





import { keyOf, unpackWords } from './hiveWords.js';


export const HIVE_LANGS = Object.freeze(['en', 'es']);


export function hiveLang(chosen, page = 'en') {
  for (const want of [chosen, page]) {
    const short = String(want ?? '').toLowerCase().split('-')[0];
    if (HIVE_LANGS.includes(short)) return short;
  }
  return 'en';
}


export const hiveGame = (lang) => (lang === 'en' ? 'bee' : `bee-${lang}`);

const shape = ({ id, letters, centre, answers }) => {
  const list = Array.isArray(answers) ? answers : answers.split(' ');
  const shown = new Map(list.map((w) => [keyOf(w), w]));
  return Object.freeze({ id, letters: [...letters], centre, answers: [...shown.keys()], shown });
};


export async function loadHives(lang) {
  if (lang === 'es') {
    const { HIVES, ACCEPTED } = await import('./es.js');
    return { lang, hives: HIVES.map(shape), accepted: unpackWords(ACCEPTED) };
  }
  const [{ BEE_PUZZLES }, { BEE_ACCEPTED }] = await Promise.all([
    import('../../../../web-engine/words/data/beePuzzles.js'), import('../../../../web-engine/words/data/beeAccepted.js'),
  ]);
  return { lang: 'en', hives: BEE_PUZZLES.map(shape), accepted: new Set(BEE_ACCEPTED) };
}


export const written = (hive, key) => hive.shown.get(key) ?? key;





export function refusal(word, hive, found, accepted) {
  const k = keyOf(word);
  if (k.length < 4) return 'short';
  if ([...k].some((c) => !hive.letters.includes(c))) return 'letter';
  if (!k.includes(hive.centre)) return 'centre';
  if (found.has(k)) return 'again';
  return accepted.has(k) || hive.answers.includes(k) ? null : 'unknown';
}
