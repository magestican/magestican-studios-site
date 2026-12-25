










export const T = Object.freeze({
  
  title: 'Sparkle Scrub',
  sub: 'What is under the mud?',
  shelf: 'Shine Shelf',
  cartDone: 'Cart all clean!',
  critterBook: 'Critters you met',
  bubbles: 'Bubble colours',

  
  
  fact: Object.freeze({
    ladybird: Object.freeze({ 1: 'It has six legs, like every insect.', 2: 'Its bright colours tell birds it tastes yucky.' }),
    snail: Object.freeze({ 1: 'It has thousands of tiny teeth.', 2: 'It can hide right inside its shell.' }),
    beetle: Object.freeze({ 1: 'Its wings hide under a hard case.', 2: 'It has six legs, so it\'s an insect!' }),
    worm: Object.freeze({ 1: 'It has no legs at all.', 2: 'It breathes through its skin.' }),
    frog: Object.freeze({ 1: 'It began life as a tadpole.', 2: 'It catches bugs with its sticky tongue.' }),
    caterpillar: Object.freeze({ 1: 'One day it will grow wings and fly.', 2: 'It eats and eats, mostly leaves.' }),
    butterfly: Object.freeze({ 1: 'It tastes with its feet!', 2: 'It drinks from flowers with a curly tongue.' }),
    mouse: Object.freeze({ 1: 'Its front teeth never stop growing.', 2: 'It feels its way with its whiskers.' }),
    cricket: Object.freeze({ 1: 'Its ears are on its front legs.', 2: 'It sings by rubbing its wings together.' }),
    crab: Object.freeze({ 1: 'It runs sideways!', 2: 'It has ten legs, counting its claws.' }),
    shrimp: Object.freeze({ 1: 'It shoots backwards to get away.', 2: 'It has ten legs, just like a crab.' }),
    chick: Object.freeze({ 1: 'It breaks out with a special egg tooth.', 2: 'It can walk soon after it hatches.' }),
    lizard: Object.freeze({ 1: 'It can grow a lost leg back.', 2: 'It lives in water and on land.' }),
    fish: Object.freeze({ 1: 'It breathes with gills.', 2: 'It feels ripples with its sides.' }),
  }),

  
  play: 'Scrub!',
  shelfOpen: 'Shine Shelf',
  keepGoing: 'Keep scrubbing!',
  nextCart: 'Next cart!',
  home: 'Home',

  
  stage: 'The thing to scrub',
  notFound: 'Not found yet',
  notMet: 'Not met yet',
  sound: 'Sound',
  voice: 'Voice',
  bubbleShut: 'More gems open this',

  
  bubble: Object.freeze({
    clear: 'Clear bubbles',
    pink: 'Pink bubbles',
    mint: 'Mint bubbles',
    lemon: 'Lemon bubbles',
    rainbow: 'Rainbow bubbles',
  }),
  thing: Object.freeze({
    'toy-car': 'Toy car',
    piglet: 'Piglet',
    rocket: 'Rocket',
    'dragon-egg': 'Dragon egg',
    robot: 'Robot',
    puppy: 'Puppy',
    crown: 'Crown',
    kitten: 'Kitten',
    teddy: 'Teddy bear',
    'alarm-clock': 'Alarm clock',
    owl: 'Owl',
    'carousel-horse': 'Carousel horse',
    sailboat: 'Sailboat',
    turtle: 'Turtle',
    diamond: 'Diamond',
    kite: 'Kite',
    penguin: 'Penguin',
    trumpet: 'Trumpet',
    train: 'Toy train',
    duck: 'Duck',
    ufo: 'Flying saucer',
    trophy: 'Trophy',
    elephant: 'Baby elephant',
    saxophone: 'Saxophone',
  }),
  critter: Object.freeze({
    ladybird: 'Ladybird',
    snail: 'Snail',
    beetle: 'Beetle',
    worm: 'Worm',
    frog: 'Frog',
    caterpillar: 'Caterpillar',
    butterfly: 'Butterfly',
    mouse: 'Mouse',
    cricket: 'Cricket',
    crab: 'Crab',
    shrimp: 'Shrimp',
    chick: 'Chick',
    lizard: 'Newt',
    fish: 'Fish',
  }),
});



export function thingName(id) {
  const name = T.thing[id];
  if (!name) throw new Error(`no checked name for thing ${id}: add it to docs/writer/strings.md first`);
  return name;
}

export function critterName(kind) {
  const name = T.critter[kind];
  if (!name) throw new Error(`no checked name for critter ${kind}: add it to docs/writer/strings.md first`);
  return name;
}
