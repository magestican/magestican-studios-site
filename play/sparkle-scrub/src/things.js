










export const DIRT = Object.freeze({
  mud: { passes: 2.4, base: '#7a5634', blotch: ['#6b4a2b', '#8a6440', '#5c3f24', '#94704a'], fleck: '#4e3520', bits: 'flecks' },
  dust: { passes: 1.3, base: '#a8a29a', blotch: ['#b9b3aa', '#9a948c', '#c4beb5', '#8e887f'], fleck: '#7d776f', bits: 'puffs' },
  sand: { passes: 1.8, base: '#d8bf8c', blotch: ['#e2cc9c', '#c9ae78', '#d1b683', '#bfa36c'], fleck: '#a88c58', bits: 'grains' },
  goo: { passes: 2.8, base: '#6f9a4a', blotch: ['#5f8a3c', '#7fae58', '#4f7a32', '#8bb866'], fleck: '#3f6a28', bits: 'blips' },
});



export const CRITTERS = Object.freeze({
  ladybird: { glyph: '\u{1F41E}', move: 'scuttle', name: 'Ladybird' },
  snail: { glyph: '\u{1F40C}', move: 'scuttle', name: 'Snail' },
  
  beetle: { glyph: '\u{1F41C}', move: 'scuttle', name: 'Ant' },
  worm: { glyph: '\u{1F994}', move: 'scuttle', name: 'Hedgehog' },
  frog: { glyph: '\u{1F438}', move: 'hop', name: 'Frog' },
  caterpillar: { glyph: '\u{1F41B}', move: 'scuttle', name: 'Caterpillar' },
  butterfly: { glyph: '\u{1F98B}', move: 'fly', name: 'Butterfly' },
  mouse: { glyph: '\u{1F42D}', move: 'scuttle', name: 'Mouse' },
  cricket: { glyph: '\u{1F997}', move: 'hop', name: 'Cricket' },
  crab: { glyph: '\u{1F980}', move: 'scuttle', name: 'Crab' },
  shrimp: { glyph: '\u{1F990}', move: 'hop', name: 'Shrimp' },
  chick: { glyph: '\u{1F425}', move: 'scuttle', name: 'Chick' },
  lizard: { glyph: '\u{1F98E}', move: 'scuttle', name: 'Newt' },
  fish: { glyph: '\u{1F41F}', move: 'hop', name: 'Fish' },
});





const T = (id, name, glyph, act, critters, extra = {}) => Object.freeze({ id, name, glyph, act, critters: Object.freeze(critters.map((c) => Object.freeze(c))), alive: act === 'shake', art: null, ...extra });

export const CARTS = Object.freeze([
  Object.freeze({
    id: 'garden', place: 'garden cart table', dirt: 'mud',
    sky: ['#bfe6ff', '#e9f7ff'], table: '#b98a5a',
    things: Object.freeze([
      T('toy-car', 'Toy car', '\u{1F697}', 'zoom', [{ kind: 'ladybird', at: [0.28, 0.42] }, { kind: 'worm', at: [0.72, 0.7] }]),
      T('piglet', 'Piglet', '\u{1F437}', 'shake', [{ kind: 'beetle', at: [0.3, 0.3] }, { kind: 'snail', at: [0.7, 0.72] }]),
      T('rocket', 'Rocket', '\u{1F680}', 'launch', [{ kind: 'caterpillar', at: [0.35, 0.65] }, { kind: 'ladybird', at: [0.62, 0.3] }]),
      T('dragon-egg', 'Dragon egg', '\u{1F95A}', 'hatch', [{ kind: 'frog', at: [0.5, 0.75] }, { kind: 'butterfly', at: [0.4, 0.3] }], { hatch: '\u{1F409}' }),
      T('robot', 'Robot', '\u{1F916}', 'wobble', [{ kind: 'worm', at: [0.25, 0.7] }, { kind: 'beetle', at: [0.7, 0.35] }, { kind: 'ladybird', at: [0.5, 0.55] }]),
      T('puppy', 'Puppy', '\u{1F436}', 'shake', [{ kind: 'frog', at: [0.3, 0.7] }, { kind: 'snail', at: [0.68, 0.32] }]),
    ]),
  }),
  Object.freeze({
    id: 'attic', place: 'attic cart table', dirt: 'dust',
    sky: ['#f3dcb8', '#fff4e2'], table: '#9c7350',
    things: Object.freeze([
      T('crown', 'Crown', '\u{1F451}', 'spin', [{ kind: 'mouse', at: [0.3, 0.68] }, { kind: 'cricket', at: [0.7, 0.4] }]),
      T('kitten', 'Kitten', '\u{1F431}', 'shake', [{ kind: 'butterfly', at: [0.3, 0.3] }, { kind: 'beetle', at: [0.7, 0.7] }]),
      T('teddy', 'Teddy bear', '\u{1F9F8}', 'wobble', [{ kind: 'mouse', at: [0.35, 0.72] }, { kind: 'cricket', at: [0.66, 0.3] }]),
      T('alarm-clock', 'Alarm clock', '\u{23F0}', 'ring', [{ kind: 'beetle', at: [0.3, 0.6] }, { kind: 'butterfly', at: [0.7, 0.3] }]),
      T('owl', 'Owl', '\u{1F989}', 'shake', [{ kind: 'mouse', at: [0.68, 0.72] }, { kind: 'cricket', at: [0.32, 0.35] }]),
      T('carousel-horse', 'Carousel horse', '\u{1F3A0}', 'spin', [{ kind: 'butterfly', at: [0.5, 0.3] }, { kind: 'mouse', at: [0.3, 0.75] }, { kind: 'beetle', at: [0.72, 0.62] }]),
    ]),
  }),
  Object.freeze({
    id: 'beach', place: 'beach cart table', dirt: 'sand',
    sky: ['#9fdcff', '#e8fbff'], table: '#c9a777',
    things: Object.freeze([
      T('sailboat', 'Sailboat', '\u{26F5}', 'sail', [{ kind: 'crab', at: [0.3, 0.72] }, { kind: 'shrimp', at: [0.66, 0.4] }]),
      T('turtle', 'Sea turtle', '\u{1F422}', 'shake', [{ kind: 'crab', at: [0.7, 0.65] }, { kind: 'chick', at: [0.3, 0.35] }]),
      T('diamond', 'Diamond', '\u{1F48E}', 'spin', [{ kind: 'shrimp', at: [0.35, 0.65] }, { kind: 'crab', at: [0.65, 0.3] }]),
      T('kite', 'Kite', '\u{1FA81}', 'fly', [{ kind: 'crab', at: [0.3, 0.3] }, { kind: 'shrimp', at: [0.7, 0.7] }]),
      T('penguin', 'Penguin', '\u{1F427}', 'shake', [{ kind: 'fish', at: [0.32, 0.68] }, { kind: 'crab', at: [0.7, 0.4] }]),
      T('trumpet', 'Trumpet', '\u{1F3BA}', 'ring', [{ kind: 'crab', at: [0.4, 0.7] }, { kind: 'shrimp', at: [0.62, 0.32] }, { kind: 'chick', at: [0.25, 0.4] }]),
    ]),
  }),
  Object.freeze({
    id: 'pond', place: 'pond cart table', dirt: 'goo',
    sky: ['#c8ecd2', '#f0fbf2'], table: '#8a9a7a',
    things: Object.freeze([
      T('train', 'Toy train', '\u{1F682}', 'zoom', [{ kind: 'frog', at: [0.3, 0.7] }, { kind: 'snail', at: [0.7, 0.35] }]),
      T('duck', 'Duck', '\u{1F986}', 'shake', [{ kind: 'fish', at: [0.65, 0.7] }, { kind: 'lizard', at: [0.3, 0.4] }]),
      T('ufo', 'Flying saucer', '\u{1F6F8}', 'launch', [{ kind: 'frog', at: [0.35, 0.62] }, { kind: 'lizard', at: [0.66, 0.4] }]),
      T('trophy', 'Trophy', '\u{1F3C6}', 'spin', [{ kind: 'snail', at: [0.32, 0.72] }, { kind: 'fish', at: [0.66, 0.3] }]),
      T('elephant', 'Baby elephant', '\u{1F418}', 'shake', [{ kind: 'frog', at: [0.7, 0.7] }, { kind: 'chick', at: [0.3, 0.32] }]),
      T('saxophone', 'Saxophone', '\u{1F3B7}', 'ring', [{ kind: 'lizard', at: [0.3, 0.65] }, { kind: 'snail', at: [0.68, 0.35] }, { kind: 'fish', at: [0.5, 0.8] }]),
    ]),
  }),
]);

export const ACTS = Object.freeze(['zoom', 'launch', 'hatch', 'fly', 'sail', 'ring', 'spin', 'wobble', 'shake']);

export const ALL_THINGS = Object.freeze(CARTS.flatMap((c) => c.things));

export function thingById(id) {
  return ALL_THINGS.find((t) => t.id === id) || null;
}

export function cartOf(id) {
  return CARTS.find((c) => c.things.some((t) => t.id === id)) || null;
}
