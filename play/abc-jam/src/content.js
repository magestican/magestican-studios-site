











import { T, fill } from './strings.js';

export const LETTERS = Object.freeze([
  { ch: 'A', word: 'apple', pic: 'apple', say: 'ay' },
  { ch: 'B', word: 'bear', pic: 'bear', say: 'bee' },
  { ch: 'C', word: 'cat', pic: 'cat', say: 'see' },
  { ch: 'D', word: 'dog', pic: 'dog', say: 'dee' },
  { ch: 'E', word: 'egg', pic: 'egg', say: 'ee' },
  { ch: 'F', word: 'fish', pic: 'fish', say: 'eff' },
  { ch: 'G', word: 'grapes', pic: 'grapes', say: 'jee' },
  { ch: 'H', word: 'hat', pic: 'hat', say: 'aitch' },
  { ch: 'I', word: 'ice cream', pic: 'ice_cream', say: 'eye' },
  { ch: 'J', word: 'juice', pic: 'juice', say: 'jay' },
  { ch: 'K', word: 'key', pic: 'key', say: 'kay' },
  { ch: 'L', word: 'lion', pic: 'lion', say: 'ell' },
  { ch: 'M', word: 'moon', pic: 'moon', say: 'em' },
  { ch: 'N', word: 'nose', pic: 'nose', say: 'en' },
  { ch: 'O', word: 'octopus', pic: 'octopus', say: 'oh' },
  { ch: 'P', word: 'pig', pic: 'pig', say: 'pee' },
  { ch: 'Q', word: 'queen', pic: 'queen', say: 'cue' },
  { ch: 'R', word: 'rainbow', pic: 'rainbow', say: 'ar' },
  { ch: 'S', word: 'sun', pic: 'sun', say: 'ess' },
  { ch: 'T', word: 'tiger', pic: 'tiger', say: 'tee' },
  { ch: 'U', word: 'umbrella', pic: 'umbrella', say: 'you' },
  { ch: 'V', word: 'violin', pic: 'violin', say: 'vee' },
  { ch: 'W', word: 'whale', pic: 'whale', say: 'double you' },
  
  { ch: 'X', word: 'fox', pic: 'fox', say: 'ex', ends: true },
  { ch: 'Y', word: 'yarn', pic: 'yarn', say: 'why' },
  { ch: 'Z', word: 'zebra', pic: 'zebra', say: 'zee' },
]);

export const LETTER = Object.freeze(Object.fromEntries(LETTERS.map((l) => [l.ch, l])));


export function letterPhrase(ch) {
  const l = LETTER[String(ch).toUpperCase()];
  if (!l) return '';
  return fill(l.ends ? T.letterEnds : T.letterFor, { letter: l.say, word: l.word });
}













export const SOUNDS = Object.freeze({
  a: { key: 'a', ipa: 'æ' }, b: { key: 'b', ipa: 'b' }, c: { key: 'k', ipa: 'k' }, d: { key: 'd', ipa: 'd' },
  e: { key: 'e', ipa: 'e' }, f: { key: 'f', ipa: 'f' }, g: { key: 'g', ipa: 'ɡ' }, h: { key: 'h', ipa: 'h' },
  i: { key: 'i', ipa: 'ɪ' }, k: { key: 'k', ipa: 'k' }, l: { key: 'l', ipa: 'l' }, m: { key: 'm', ipa: 'm' },
  n: { key: 'n', ipa: 'n' }, o: { key: 'o', ipa: 'ɒ' }, p: { key: 'p', ipa: 'p' }, r: { key: 'r', ipa: 'ɹ' },
  s: { key: 's', ipa: 's' }, t: { key: 't', ipa: 't' }, u: { key: 'u', ipa: 'ʌ' }, x: { key: 'ks', ipa: 'ks' },
  gg: { key: 'g', ipa: 'ɡ' }, ck: { key: 'k', ipa: 'k' }, sh: { key: 'sh', ipa: 'ʃ' }, ee: { key: 'ee', ipa: 'iː' },
  oo: { key: 'oo', ipa: 'uː' }, ar: { key: 'ar', ipa: 'ɑː' }, or: { key: 'or', ipa: 'ɔː' }, oa: { key: 'oa', ipa: 'əʊ' },
  ai: { key: 'ai', ipa: 'eɪ' }, ir: { key: 'ir', ipa: 'ɜː' }, ow: { key: 'ow', ipa: 'aʊ' },
});

const W = (g, pic) => Object.freeze([g.replace(/ /g, ''), pic, Object.freeze(g.split(' '))]);


export const WORD_STEPS = Object.freeze([
  {
    id: 'short', label: 'stepShort', words: Object.freeze([
      W('c a t', 'cat'), W('d o g', 'dog'), W('s u n', 'sun'), W('b u s', 'bus'), W('p i g', 'pig'), W('h a t', 'hat'),
      W('c u p', 'cup'), W('b e d', 'bed'), W('f o x', 'fox'), W('a n t', 'ant'), W('m a p', 'map'), W('e gg', 'egg'),
    ]),
  },
  {
    id: 'pairs', label: 'stepPairs', words: Object.freeze([
      W('f i sh', 'fish'), W('d u ck', 'duck'), W('sh ee p', 'sheep'), W('b ee', 'bee'), W('t r ee', 'tree'),
      W('m oo n', 'moon'), W('c l o ck', 'clock'), W('f r o g', 'frog'), W('m i l k', 'milk'),
    ]),
  },
  {
    id: 'more', label: 'stepMore', words: Object.freeze([
      W('s t ar', 'star'), W('c ar', 'car'), W('c or n', 'corn'), W('b oa t', 'boat'), W('t r ai n', 'train'),
      W('b ir d', 'bird'), W('ow l', 'owl'), W('c ow', 'cow'),
    ]),
  },
].map(Object.freeze));


export const SOUND_KEYS = Object.freeze([...new Set(WORD_STEPS.flatMap((s) => s.words.flatMap(([, , g]) => g.map((x) => SOUNDS[x].key))))]);
export const SOUND_IPA = Object.freeze(Object.fromEntries(Object.values(SOUNDS).map((s) => [s.key, s.ipa])));






export const DINOS = Object.freeze([
  { id: 't_rex', name: 'T-Rex', ch: 'T', pic: 't_rex', spoken: 'Tee rex' },
  { id: 'triceratops', name: 'Triceratops', ch: 'T', pic: 'triceratops' },
  { id: 'stegosaurus', name: 'Stegosaurus', ch: 'S', pic: 'stegosaurus' },
  { id: 'brachiosaurus', name: 'Brachiosaurus', ch: 'B', pic: 'brachiosaurus' },
  { id: 'ankylosaurus', name: 'Ankylosaurus', ch: 'A', pic: 'ankylosaurus' },
  { id: 'velociraptor', name: 'Velociraptor', ch: 'V', pic: 'velociraptor' },
  { id: 'spinosaurus', name: 'Spinosaurus', ch: 'S', pic: 'spinosaurus' },
  { id: 'parasaurolophus', name: 'Parasaurolophus', ch: 'P', pic: 'parasaurolophus' },
].map(Object.freeze));

export const DINO = Object.freeze(Object.fromEntries(DINOS.map((d) => [d.id, d])));


export const COLOURS = Object.freeze([
  '#ff4f6d', '#ff8c1a', '#f5b700', '#38b000', '#00a6ed', '#7b5cff', '#e040fb', '#ff5e8a', '#00b894',
  '#2e86de', '#fd7e14', '#9b59b6', '#e84393',
]);

export const colourFor = (ch) => {
  const i = String(ch).toUpperCase().charCodeAt(0) - 65;
  return COLOURS[((i % COLOURS.length) + COLOURS.length) % COLOURS.length];
};
