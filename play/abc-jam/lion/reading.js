

import { LETTER } from '../src/content.js';
import { LETTER_NOTE } from '../src/rules.js';


const OWN = new Set(['grapes', 'ice cream', 'juice', 'key', 'nose', 'octopus', 'queen', 'rainbow', 'umbrella', 'violin', 'yarn']);


export function readLetter(ch) {
  const l = LETTER[ch.toUpperCase()];
  const id = l.word.replace(' ', '-');
  return {
    ch,
    word: l.word,
    pic: `../assets/icons/abc-jam/svg/sticker/${l.pic}.svg`,
    note: `../assets/sfx/${LETTER_NOTE[l.ch]}.wav`,
    clip: `../assets/${OWN.has(l.word) ? 'voice-lion' : 'voice-wizard'}/word-${id}.m4a`,
  };
}


export function sentence(chars, upTo = chars.length) {
  const said = chars.slice(0, upTo).map((c) => readLetter(c).word).join(', ');
  return said ? said[0].toUpperCase() + said.slice(1) + (upTo >= chars.length ? '!' : '') : '';
}



const PAIRS = [['H', 'Y'], ['E', 'O']];


export function nextPair(made) {
  const used = made.map((c) => c.toUpperCase());
  return PAIRS.find((p) => !p.some((c) => used.includes(c))) ?? PAIRS.find((p) => [...p].sort().join() !== [...used].sort().join());
}


const BACK = -1; 
export const EXAMPLES = Object.freeze([
  { zh: '出口', en: 'exit', letters: [['E', -0.66, -0.36, BACK], ['E', -0.66, 0.38, BACK], ['O', 0.64, 0.02, 0]] },
  { zh: '工人', en: 'worker', letters: [['H', -0.62, 0, 1], ['Y', 0.62, 0, 2]] },
  { zh: '大王', en: 'big king', letters: [['Y', -0.64, 0, 2], ['I', -0.64, -0.14, 1], ['H', 0.62, 0, 1], ['I', 0.62, 0, 1]] },
  { zh: '山口', en: 'mountain pass', letters: [['E', -0.64, 0, BACK], ['O', 0.62, 0, 0]] },
  { zh: '大人', en: 'grown-up', letters: [['Y', -0.62, 0, 2], ['I', -0.62, -0.14, 1], ['Y', 0.6, 0, 2]] },
  { zh: '品', en: 'goods', letters: [['O', 0, -0.56, 0], ['O', -0.56, 0.52, 0], ['O', 0.56, 0.52, 0]] },
].map((e) => Object.freeze({ ...e, letters: e.letters.map(([ch, x, y, turn]) => ({ ch, x, y, turn })) })));
