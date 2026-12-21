











export const T = Object.freeze({
  
  title: 'Sparkle Scrub',
  sub: 'What is under the mud?',
  shelf: 'Shine Shelf',
  cartDone: 'Cart all clean!',
  critterBook: 'Critters you met',
  bubbles: 'Bubble colours',

  
  play: 'Scrub!',
  shelfOpen: 'Shine Shelf',
  keepGoing: 'Keep scrubbing!',
  nextCart: 'Next cart!',
  home: 'Home',

  
  stage: 'The thing to scrub',
  notFound: 'Not found yet',
  notMet: 'Not met yet',
  sound: 'Sound',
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
    turtle: 'Sea turtle',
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
    beetle: 'Ant',
    worm: 'Hedgehog',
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
