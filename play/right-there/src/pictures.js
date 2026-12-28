







import { OUTLINES } from './outlines.js';


export const WHERE = {
  leaves: 'I dropped it under the maple trees on my way home.',
  pebbles: 'I dropped it on the river bank.',
  gravel: 'I dropped it on the gravel by the park gate.',
  kitchen: 'I dropped it on the kitchen floor at breakfast.',
  picnic: 'I lost it on the picnic cloth after lunch.',
  cobbles: 'I dropped it in the old street behind the market.',
  boards: 'I dropped it on the workshop floor.',
  garden: 'I dropped it on the garden path this morning.',
  station: 'I dropped it in the station, running for a train.',
  blanket: 'I lost it on the blanket on my bed.',
};


export const AIR = {
  leaves: 'wood', gravel: 'wood', pebbles: 'river', boards: 'corridor', blanket: 'corridor',
  cobbles: 'yard', garden: 'yard', picnic: 'yard', kitchen: 'yard', station: 'yard',
};


const ROWS = [
  ['leaves', 'button', 3, 'one dark purple button'],
  ['leaves', 'key', 2, 'one brass key'],
  ['leaves', 'coin', 3, 'one copper coin'],
  ['pebbles', 'key', 3, 'one steel key'],
  ['pebbles', 'marble', 3, 'one green marble'],
  ['pebbles', 'button', 2, 'one grey button'],
  ['gravel', 'earbud', 3, 'one grey earbud'],
  ['gravel', 'paperclip', 2, 'one paperclip'],
  ['gravel', 'ring', 3, 'one gold ring'],
  ['kitchen', 'marble', 3, 'one orange marble'],
  ['kitchen', 'coin', 1, 'one copper coin'],     
  ['kitchen', 'button', 2, 'one grey button'],
  ['picnic', 'ring', 2, 'one silver ring'],
  ['picnic', 'button', 3, 'one green button'],
  ['picnic', 'paperclip', 3, 'one paperclip'],
  ['cobbles', 'marble', 3, 'one grey marble'],
  ['cobbles', 'key', 2, 'one steel key'],
  ['cobbles', 'screw', 3, 'one screw'],
  ['boards', 'earbud', 3, 'one black earbud'],
  ['boards', 'key', 2, 'one brass key'],
  ['boards', 'screw', 3, 'one screw'],
  ['garden', 'ring', 3, 'one gold ring'],
  ['garden', 'marble', 2, 'one grey marble'],
  ['garden', 'earbud', 3, 'one black earbud'],
  ['station', 'key', 2, 'one brass key'],
  ['station', 'paperclip', 3, 'one paperclip'],
  ['station', 'button', 2, 'one cream button'],
  ['blanket', 'paperclip', 3, 'one paperclip'],
  ['blanket', 'button', 2, 'one green button'],
  ['blanket', 'ring', 1, 'one gold ring'],     
];



const EASY = [
  ['leaves', 'button', 'one blue button'],
  ['pebbles', 'key', 'one brass key'],
  ['gravel', 'earbud', 'one black earbud'],
  ['kitchen', 'marble', 'one blue marble'],
  ['kitchen', 'coin', 'one bright coin'],
  ['kitchen', 'button', 'one black button'],
  ['picnic', 'key', 'one brass key'],
  ['picnic', 'button', 'one bright green button'],
  ['picnic', 'earbud', 'one white earbud'],
  ['cobbles', 'marble', 'one red marble'],
  ['blanket', 'coin', 'one bright coin'],
  ['blanket', 'earbud', 'one cream earbud'],
];

const row = (ground, thing, level, lost, more = '') => ({ id: `${ground}-${thing}${more}`, ground, thing, level, lost, where: WHERE[ground] });

export const TABLE = [...ROWS.map((r) => row(...r)), ...EASY.map(([ground, thing, lost]) => row(ground, thing, 1, lost, '-easy'))];

export const PICTURES = TABLE.filter((p) => OUTLINES[p.id]).map((p) => ({ ...p, ...OUTLINES[p.id] }));
