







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


export const TABLE = [
  ['leaves', 'button', 1, 'one blue button'],
  ['leaves', 'key', 2, 'one brass key'],
  ['leaves', 'coin', 3, 'one copper coin'],
  ['pebbles', 'key', 1, 'one brass key'],
  ['pebbles', 'marble', 3, 'one green marble'],
  ['pebbles', 'button', 2, 'one grey button'],
  ['gravel', 'earbud', 1, 'one black earbud'],
  ['gravel', 'paperclip', 2, 'one paperclip'],
  ['gravel', 'ring', 3, 'one gold ring'],
  ['kitchen', 'marble', 1, 'one blue marble'],
  ['kitchen', 'coin', 1, 'one copper coin'],
  ['kitchen', 'button', 1, 'one black button'],
  ['picnic', 'key', 1, 'one brass key'],
  ['picnic', 'button', 1, 'one green button'],
  ['picnic', 'earbud', 1, 'one white earbud'],
  ['cobbles', 'marble', 1, 'one red marble'],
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
  ['blanket', 'coin', 1, 'one copper coin'],
  ['blanket', 'button', 2, 'one green button'],
  ['blanket', 'earbud', 1, 'one cream earbud'],
].map(([ground, thing, level, lost]) => ({ id: `${ground}-${thing}`, ground, thing, level, lost, where: WHERE[ground] }));

export const PICTURES = TABLE.filter((p) => OUTLINES[p.id]).map((p) => ({ ...p, ...OUTLINES[p.id] }));
