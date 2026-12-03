


import { TRANSLATIONS } from './translations.js';

export const T = Object.freeze({
  title: 'Fossick',
  titleSub: 'or, the careful hand',
  cabinet: 'The dig',
  labelWon: '{name}, freed by your own hand',
  labelCollapse: 'The block gave way and took the treasure',
  labelBroken: 'Three cracks, and the treasure came apart',
  complete: 'Every treasure is free',

  titleBlurb: 'A little treasure waits in every block of rock. Tap it free a cube at a time, and turn the block gently, because its weight shifts as you dig.',
  imprint: 'Made for careful hands.',
  drawerNotes: {
    opal: 'Opal the pick takes whole is a chip. Heavier tools break it.',
    boulder: 'Hard knots in the red rock, and opal between them.',
    ice: 'Turn a face square to the sun and its ice melts.',
    moraine: 'Stones in the ice never melt, and they shade what is under them.',
    chalk: 'Soft rock. Tap, turn and mind the weight.',
    limestone: 'Harder beds, and a mallet for those in a hurry.',
    slate: 'Brittle seams and long overhangs.',
    survey: 'No colour to guide you. Each face counts what lies behind it.',
    shale: 'Strike a sheet flat on, and it lifts whole.',
    deep: 'Lift sheets to go deep. Flint guards the dragon.',
    sand: 'Rock with nothing under it pours away. Dig from the top.',
    tomb: 'Limestone courses hold up the sand above them.',
  },

  open: 'Start digging',
  back: 'Back',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  again: 'Try it again',
  next: 'Dig the next block',
  toCabinet: 'Back to the dig',
  layers: 'Choose a layer',
  resume: 'Back to the block',
  toTitle: 'Go to the title page',
  menuHead: 'The block is held',
  hintAim: 'Move the chisel mark with I, J, K and L, and Space strikes the cube under it.',

  cabinetSub: 'Choose a layer. Free a treasure to open the next.',
  hintStart: 'Drag to turn the block. Tap a cube to strike it.',
  hintKeys: 'Turn with the arrows or WASD, and roll with Q and E. Shift steadies, Space strikes and R levels out.',
  hintStrain: 'Turn slowly or dig elsewhere first, because red hatching means that rock is tiring.',

  hintTreasure: 'That is the treasure. Three cracks break it.',
  hintCreak: 'That creak is a warning. Stop and look.',

  home: 'Magestican Studios',
  locked: 'Not yet',
  unsolved: 'Not freed',
  plate: 'Block {n}',
  rockLeft: ['{n} rock cube left', '{n} rock cubes left'],
  toolPick: 'Pick',
  toolMallet: 'Mallet',
  toolPickNote: 'One cube at a time',
  toolMalletNote: 'Takes neighbours and jars the block',
  steady: 'Steady',
  steadyNote: 'Quarter speed',
  seismoNote: 'Strain',
  sealsLabel: '{n} of 3 cracks',
  grades: { mint: 'Mint', fine: 'Fine', worn: 'Worn' },
  fallen: 'Fallen',
  broken: 'Broken',
  statBlows: ['{n} blow', '{n} blows'],
  statCracks: ['{n} crack', '{n} cracks'],
  statFell: ['Largest fall {n} cube', 'Largest fall {n} cubes'],

  
  roomTitle: 'Your room',
  roomInvite: 'Send this link to up to 14 friends, then start when you are ready.',
  roomWait: 'The host starts the dig. Stay on this screen.',
  roomFull: 'That room is full. Fifteen can dig at once.',
  roomFailed: 'That room did not answer. Check the code, or open your own.',
  roomBadCode: 'That is not a Fossick code.',
  roomClosed: 'The host has gone. Your dig carries on.',
  roomNextWait: 'The host picks the next block. Stay here.',
  roomOpening: 'Opening your room',
  roomJoining: 'Finding the room',
  roomOpen: 'Dig with friends',
  roomJoinStart: 'Join the dig',
  roomShare: 'Share the link',
  roomJoin: 'Join',
  roomLeave: 'Leave',
  roomCopied: 'Link copied',
  roomCode: 'Room code',
  roomYou: 'You dig as: {name}',
  roomHave: "A friend's code",
  roomBox: 'Players in this room',
  roomHostGone: 'Host gone',
  rowDig: '{name}, {n} percent cleared',
  rowFreed: '{name}, freed, {grade}',
  rowFallen: '{name}, fallen',
  rowWait: '{name}, not started',
  rowMine: 'You, {row}',

  
  goalNext: 'Next to free: {name}',
  goalMint: 'For a Mint stamp, dig {name} again',
  goalDone: 'Every treasure is Mint',
  tally: '{n} of {total} freed, {m} Mint',
  prizesH: 'Prizes',
  prizeNew: '{prize} is yours',
  tipFallen: 'Turn slowly, and hold Steady when red hatching shows.',
  tipBroken: 'Use the pick beside the treasure, because falling rock and the mallet crack it.',
  mintHow: 'Mint means no cracks and no fall bigger than six cubes.',
  prizes: {
    first: 'First find', mint: 'Mint condition', chalk: 'Soft rock cleared', limestone: 'Hard rock cleared',
    slate: 'Brittle rock cleared', survey: 'Hidden treasure cleared', favourites: 'Every favourite',
    fossils: 'Every fossil', allMint: 'A Mint cabinet', china: 'Every find in China', egypt: 'Every find in Egypt', australia: 'Every find in Australia', antarctica: 'Every find in Antarctica',
  },

  
  shop: {
    title: 'The dealer', finds: 'Your finds', shelf: 'Tools',
    sub: 'Every treasure you free is yours to keep or sell.', none: 'Nothing to sell yet. Free a treasure and it comes here.',
    sell: 'Sell for {n}', buy: 'Buy for {n}', held: ['{n} kept', '{n} kept'], coins: ['{n} coin', '{n} coins'],
    owned: 'Yours', left: '{n} of {total}', sure: 'Press again to sell your only one.',
    full: 'You can carry no more sticks.', hintStick: 'Tap again to blast the marked cubes.',
    hintFuse: 'Press Dynamite to put the fuse out.', kept: '{name} joins your finds',
    hintNear: 'Too close to the treasure for a stick. Use the pick.',
  },
  tools: { chisel: 'Wide chisel', saw: 'Stone saw', drill: 'Core drill', hammer: 'Quarry hammer', dynamite: 'Dynamite' },
  toolNotes: {
    chisel: 'Four cubes in a square', saw: 'Five cubes in a line', drill: 'Four deep, stops at treasure',
    hammer: 'Nine cubes, jars the block', dynamite: 'Clears rock deep inside',
  },

  
  travel: {
    title: 'Travel', sub: 'Every place has its own rock and its own treasures.',
    buy: 'Ticket for {n}', go: 'Go there', here: 'You are here',
    places: { home: 'England', china: 'China', egypt: 'Egypt', australia: 'Australia', antarctica: 'Antarctica' },
    thaw: 'The bare treasure is in the sun. Turn it away before it cracks.',
    chips: ['{n} opal chip sold for {m} coins', '{n} opal chips sold for {m} coins'],
    placeNotes: { home: 'Chalk, limestone and slate, where every digger starts.', china: 'Paper shale that lifts in whole sheets.', egypt: 'Dry sandstone that pours away with nothing under it.', australia: 'Red rock with veins of opal you can sell.', antarctica: 'Hard ice that the low sun melts for you.' },
  },

  collections: { favourites: 'Favourites', fossils: 'Fossils', china: 'China', egypt: 'Egypt', australia: 'Australia', antarctica: 'Antarctica' },
  drawers: { chalk: 'Soft rock', limestone: 'Hard rock', slate: 'Brittle rock', survey: 'Hidden treasure', shale: 'Paper shale', deep: 'Deep shale', sand: 'Dry sandstone', tomb: 'Tomb courses', opal: 'Opal field', boulder: 'Boulder opal', ice: 'Blue ice', moraine: 'Stony ice' },
  names: {
    heart: 'Heart', duck: 'Rubber duck', icecream: 'Ice cream',
    cat: 'Cat', cupcake: 'Cupcake', teddy: 'Teddy bear',
    butterfly: 'Butterfly', flower: 'Flower', bunny: 'Bunny',
    star: 'Star', puppy: 'Puppy', panda: 'Panda',
    cockle: 'Cockle', ammonite: 'Ammonite', tooth: "Shark's tooth",
    trilobite: 'Trilobite', seahorse: 'Sea horse', wishbone: 'Wishbone',
    fern: 'Fern', dragonfly: 'Dragonfly', crab: 'Crab',
    starfish: 'Starfish', whelk: 'Whelk', serpent: 'Serpent',
    carp: 'Carp', lotus: 'Lotus', earlybird: 'Early bird',
    longneck: 'Long-necked lizard', plumed: 'Feathered dinosaur', dragon: 'Jade dragon',
    ankh: 'Ankh', scarab: 'Scarab', walkingwhale: 'Walking whale',
    seacow: 'Sea cow', sphinx: 'Sphinx cat', crocodile: 'Crocodile',
    koala: 'Koala', kangaroo: 'Kangaroo', sealizard: 'Opal sea lizard',
    platypus: 'Platypus', thornylizard: 'Thorny lizard', wombat: 'Wombat',
    seal: 'Seal', penguin: 'Penguin', snowflake: 'Snowflake',
    tongueleaf: 'Frozen tongue leaf', newt: 'Giant newt', combdino: 'Comb-browed dinosaur',
  },
});

export const STRINGS = Object.freeze({ en: T, ...TRANSLATIONS });


export const stringsFor = (lang) => STRINGS[lang] ?? T;


export const fill = (line, values = {}) => String(line).replace(/\{(\w+)\}/g, (all, k) => (k in values ? values[k] : all));


export const count = (pair, n) => fill(pair[n === 1 ? 0 : 1], { n });
