








export const ROOMS = Object.freeze([
  'burrow', 'garden', 'hollow', 'wood', 'bridge', 'mire', 'hall', 'edge', 'spire',
]);

export const START_ROOM = 'burrow';



export const MEMORIES = Object.freeze(['pie', 'snow', 'hat', 'lullaby', 'laugh', 'name']);

export const SPENDABLE = MEMORIES.length - 1;

export const SPELLS = Object.freeze(['glim', 'grow', 'mend']);


export const EXITS = Object.freeze([
  
  
  { from: 'burrow', to: 'garden', needs: 'have-hat', sfx: 'door_creak' }, 
  { from: 'garden', to: 'burrow', needs: null, sfx: 'door_creak' },
  { from: 'garden', to: 'hollow', needs: 'path-lit' }, 
  { from: 'hollow', to: 'garden', needs: null, sfx: null },
  { from: 'hollow', to: 'wood', needs: null },
  { from: 'wood', to: 'hollow', needs: null },
  { from: 'hollow', to: 'bridge', needs: null },
  { from: 'bridge', to: 'hollow', needs: null },
  { from: 'hollow', to: 'mire', needs: null },
  { from: 'mire', to: 'hollow', needs: null },
  { from: 'mire', to: 'hall', needs: 'ferry', sfx: 'raft_water' },
  { from: 'hall', to: 'mire', needs: null, sfx: 'raft_water' },
  { from: 'hollow', to: 'edge', needs: 'met-burdock' },
  { from: 'edge', to: 'hollow', needs: null },
  { from: 'edge', to: 'spire', needs: 'vine' },
]);







export const SIDES = Object.freeze(['west', 'east', 'north', 'north-left', 'north-right', 'south', 'up', 'down']);
export const WAY_KINDS = Object.freeze(['door', 'road', 'path', 'lane', 'steps', 'raft', 'landing', 'vine', 'stair']);
const OPPOSITE = Object.freeze({ west: 'east', east: 'west', north: 'south', south: 'north', up: 'down', down: 'up' });

export const oppositeSide = (side) => OPPOSITE[side.replace(/-(left|right)$/, '')];

export const WAYS = Object.freeze([
  
  { from: 'burrow', to: 'garden', side: 'up', kind: 'door' },
  { from: 'garden', to: 'burrow', side: 'down', kind: 'door' },
  { from: 'garden', to: 'hollow', side: 'east', kind: 'path' },
  { from: 'hollow', to: 'garden', side: 'west', kind: 'path' },
  { from: 'hollow', to: 'wood', side: 'north-left', kind: 'path' },
  { from: 'wood', to: 'hollow', side: 'south', kind: 'path' },
  { from: 'hollow', to: 'bridge', side: 'north-right', kind: 'lane' },
  { from: 'bridge', to: 'hollow', side: 'south', kind: 'lane' },
  { from: 'hollow', to: 'mire', side: 'south', kind: 'steps' },
  { from: 'mire', to: 'hollow', side: 'north', kind: 'steps' },
  { from: 'mire', to: 'hall', side: 'east', kind: 'raft' },
  { from: 'hall', to: 'mire', side: 'west', kind: 'landing' },
  { from: 'hollow', to: 'edge', side: 'east', kind: 'road' },
  { from: 'edge', to: 'hollow', side: 'west', kind: 'road' },
  { from: 'edge', to: 'spire', side: 'up', kind: 'vine' },
]);



export const HOTSPOTS = Object.freeze({
  burrow: ['hook', 'stool', 'shelf', 'oven', 'candle'], 
  garden: ['mist', 'window', 'crock'], 
  hollow: ['burdock', 'stall', 'thistledown', 'well', 'signpost', 'spire-view', 'children', 'emberwing', 'pots'],
  wood: ['hound', 'stump', 'leaves', 'trees'],
  bridge: ['grimbold', 'shield', 'gorge'],
  mire: ['lantern', 'gulp', 'lumen', 'water'],
  hall: ['queen', 'threads', 'note-night'],
  edge: ['stones', 'silverbough', 'chasm', 'vine'],
  spire: ['bell', 'hush', 'book'],
});




export const HAND = Object.freeze({
  burrow: { hook: 'take', stool: 'push', shelf: 'take', oven: 'take', candle: 'warmHands' },
  garden: { mist: 'touch', window: 'peekIn', crock: 'open' },
  hollow: { burdock: 'talkTo', stall: 'poke', thistledown: 'talkTo', well: 'dropPebble', signpost: 'pat', 'spire-view': 'climb', children: 'talkTo', emberwing: 'reachFor', pots: 'take' },
  wood: { hound: 'pat', stump: 'take', leaves: 'take', trees: 'hug' },
  bridge: { grimbold: 'talkTo', shield: 'pull', gorge: 'jump' },
  mire: { lantern: 'tap', gulp: 'talkTo', lumen: 'bowTo', water: 'touch' },
  hall: { queen: 'talkTo', threads: 'pull', 'note-night': 'take' },
  edge: { stones: 'touch', silverbough: 'stroke', chasm: 'touch', vine: 'pull' },
  spire: { bell: 'knockOn', hush: 'talkTo', book: 'read' },
});








const ON_TOUCH = (sound) => Object.freeze({ look: sound, use: sound, talk: sound });
export const TOUCH_SFX = Object.freeze({
  'bridge:grimbold': ON_TOUCH('armour_creak'),
  'spire:bell': ON_TOUCH('bell_cracked'),
  'edge:stones': Object.freeze({ look: 'stone_hum' }),
  'hollow:emberwing': Object.freeze({ look: 'firebird_wings' }),
  'mire:lumen': Object.freeze({ look: 'swan_ripple' }),
  'edge:silverbough': Object.freeze({ look: 'hind_breath' }),
  'spire:book': Object.freeze({ look: 'page_flutter' }),
});



export const WORLD_SFX = Object.freeze([
  ['flame', 'torch_flare'], ['smoke', 'chimney_puff'], ['hang', 'moss_swish'], ['sway', 'leaves_rustle'], ['water', 'water_ring'],
]);

export const RULES = Object.freeze([
  
  { room: 'burrow', verb: 'use', target: 'stool', cond: { not: ['stool-moved'] }, fx: { set: ['stool-moved'], line: 'stool-push', sfx: 'stool_scrape' } },
  { room: 'burrow', verb: 'take', target: 'hook', cond: { not: ['stool-moved'] }, fx: { line: 'hook-too-high' } },
  { room: 'burrow', verb: 'take', target: 'hook', cond: { flags: ['stool-moved'], not: ['have-hat'] }, fx: { set: ['have-hat'], learn: ['glim'], line: 'hat-on' } },
  { room: 'burrow', verb: 'take', target: 'shelf', cond: { notHas: ['spectacles'], not: ['gave-spectacles'] }, fx: { give: ['spectacles'], line: 'take-spectacles' } },
  { room: 'burrow', verb: 'take', target: 'oven', cond: { notHas: ['pie'], not: ['fed-hound'] }, fx: { give: ['pie'], line: 'take-pie' } },
  
  
  
  { room: 'burrow', verb: 'cast', target: 'candle', spell: 'glim', cond: {}, fx: { line: 'glim-candle-lit' } },
  { room: 'garden', verb: 'cast', target: 'mist', spell: 'glim', cond: { not: ['path-lit'] }, fx: { spend: true, set: ['path-lit'], line: 'glim-mist', sfx: 'candle_catch' } },
  { room: 'garden', verb: 'cast', target: 'mist', spell: 'glim', cond: { flags: ['path-lit'] }, fx: { line: 'glim-mist-again' } },

  
  { room: 'hollow', verb: 'talk', target: 'burdock', cond: { not: ['met-burdock'] }, fx: { set: ['met-burdock'], line: 'burdock-bell' } },
  { room: 'hollow', verb: 'give', target: 'burdock', item: 'spectacles', lock: 'burdock', cond: {}, fx: { take: ['spectacles'], set: ['gave-spectacles', 'met-burdock'], learn: ['grow'], line: 'burdock-grow' } },
  { room: 'hollow', verb: 'talk', target: 'thistledown', cond: { not: ['knows-mend'] }, fx: { set: ['knows-mend'], learn: ['mend'], line: 'thistle-mend' } },
  { room: 'hollow', verb: 'talk', target: 'thistledown', cond: { flags: ['knows-mend'], not: ['got-scissors'] }, fx: { set: ['got-scissors'], give: ['scissors'], line: 'thistle-scissors' } },
  
  
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'spur', lock: 'oil-trade', cond: { not: ['oil-paid'] }, fx: { take: ['spur'], give: ['oil'], set: ['oil-paid'], note: ['paid-with-spur'], line: 'thistle-oil' } },
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'button', lock: 'oil-trade', cond: { not: ['oil-paid'] }, fx: { take: ['button'], give: ['oil'], set: ['oil-paid'], note: ['paid-with-button'], line: 'thistle-oil-button' } },
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'scissors', lock: 'oil-trade', cond: { not: ['oil-paid'] }, fx: { take: ['scissors'], give: ['oil'], set: ['oil-paid'], note: ['paid-with-scissors'], line: 'thistle-oil-scissors' } },
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'spectacles', cond: {}, fx: { line: 'thistle-spectacles-no' } },
  
  
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'spur', cond: { flags: ['oil-paid'] }, fx: { take: ['spur'], note: ['extra-spur'], line: 'thistle-extra-spur' } },
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'button', cond: { flags: ['oil-paid'] }, fx: { take: ['button'], note: ['extra-button'], line: 'thistle-extra-button' } },
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'scissors', cond: { flags: ['oil-paid'] }, fx: { take: ['scissors'], note: ['extra-scissors'], line: 'thistle-extra-scissors' } },
  
  { room: 'hollow', verb: 'take', target: 'pots', cond: { not: ['got-button'] }, fx: { set: ['got-button'], give: ['button'], line: 'take-button' } },
  
  { room: 'hollow', verb: 'give', target: 'children', item: 'pie', cond: {}, fx: { note: ['shared-pie'], line: 'pie-children' } },
  { room: 'hollow', verb: 'use', target: 'stall', item: 'oil', cond: {}, fx: { note: ['sign-oiled'], line: 'oil-stall', sfx: 'oil_squirt' } },
  { room: 'hollow', verb: 'use', target: 'well', item: 'button', cond: {}, fx: { take: ['button'], note: ['wished'], line: 'button-well' } },
  { room: 'bridge', verb: 'use', target: 'shield', item: 'spectacles', cond: {}, fx: { note: ['read-motto'], line: 'spectacles-shield' } },
  { room: 'bridge', verb: 'give', target: 'grimbold', item: 'spur', cond: { flags: ['oiled'] }, fx: { take: ['spur'], note: ['spur-returned'], line: 'spur-grimbold' } },
  { room: 'mire', verb: 'use', target: 'water', item: 'glowcap', cond: {}, fx: { note: ['glowcap-water'], line: 'glowcap-water' } },
  { room: 'wood', verb: 'use', target: 'hound', item: 'scissors', cond: { flags: ['fed-hound'] }, fx: { note: ['trimmed-hound'], line: 'scissors-hound' } },
  { room: 'wood', verb: 'use', target: 'hound', item: 'scissors', cond: { not: ['fed-hound'] }, fx: { line: 'scissors-hound-growl' } },
  { room: 'hollow', verb: 'use', target: 'well', item: 'glowcap', lock: 'well', cond: {}, fx: { take: ['glowcap'], set: ['well-fed'], line: 'well-glowcap' } },
  { room: 'hollow', verb: 'cast', target: 'well', spell: 'grow', cond: { flags: ['well-fed'], not: ['note-root'] }, fx: { spend: true, set: ['note-root'], give: ['root'], line: 'grow-well' } },
  { room: 'hollow', verb: 'cast', target: 'well', spell: 'grow', cond: { not: ['well-fed'] }, fx: { line: 'grow-well-dry' } },

  
  { room: 'wood', verb: 'take', target: 'leaves', cond: { not: ['got-spur'] }, fx: { set: ['got-spur'], give: ['spur'], line: 'take-spur' } },
  { room: 'wood', verb: 'give', target: 'hound', item: 'pie', lock: 'hound', cond: {}, fx: { take: ['pie'], set: ['fed-hound'], line: 'hound-pie' } },
  { room: 'wood', verb: 'take', target: 'stump', cond: { not: ['fed-hound'] }, fx: { line: 'hound-growl' } },
  { room: 'wood', verb: 'take', target: 'stump', cond: { flags: ['fed-hound'], not: ['got-glowcap'] }, fx: { set: ['got-glowcap'], give: ['glowcap'], line: 'take-glowcap' } },

  
  { room: 'bridge', verb: 'use', target: 'grimbold', item: 'oil', lock: 'knight', cond: { not: ['oiled'] }, fx: { take: ['oil'], set: ['oiled'], line: 'oil-knight', sfx: 'oil_squirt' } },
  { room: 'bridge', verb: 'cast', target: 'shield', spell: 'mend', cond: { flags: ['oiled'], not: ['note-iron'] }, fx: { spend: true, set: ['note-iron'], give: ['iron'], line: 'mend-shield', sfx: 'armour_creak' } },
  { room: 'bridge', verb: 'cast', target: 'shield', spell: 'mend', cond: { not: ['oiled'] }, fx: { line: 'mend-shield-stiff' } },

  
  { room: 'mire', verb: 'cast', target: 'lantern', spell: 'glim', cond: { not: ['ferry'] }, fx: { spend: true, set: ['ferry'], line: 'glim-lantern' } },
  
  { room: 'hall', verb: 'use', target: 'threads', item: 'scissors', lock: 'threads', cond: { not: ['queen-free'] }, fx: { set: ['queen-free'], note: ['cut-with-scissors'], line: 'cut-threads', sfx: 'scissors_snip' } },
  { room: 'hall', verb: 'use', target: 'threads', item: 'spur', lock: 'threads', cond: { not: ['queen-free'] }, fx: { take: ['spur'], set: ['queen-free'], note: ['cut-with-spur'], line: 'cut-threads-spur', sfx: 'scissors_snip' } },
  { room: 'hall', verb: 'take', target: 'note-night', cond: { flags: ['queen-free'], not: ['note-night'] }, fx: { set: ['note-night'], give: ['night'], line: 'take-night' } },

  
  { room: 'edge', verb: 'use', target: 'stones', item: 'root', cond: {}, fx: { take: ['root'], set: ['stone-root'], line: 'stone-root', sfx: 'stone_root' } },
  { room: 'edge', verb: 'use', target: 'stones', item: 'iron', cond: {}, fx: { take: ['iron'], set: ['stone-iron'], line: 'stone-iron', sfx: 'stone_iron' } },
  { room: 'edge', verb: 'use', target: 'stones', item: 'night', cond: {}, fx: { take: ['night'], set: ['stone-night'], line: 'stone-night', sfx: 'stone_night' } },
  { room: 'edge', verb: 'cast', target: 'vine', spell: 'grow', cond: { flags: ['stone-root', 'stone-iron', 'stone-night'], not: ['vine'] }, fx: { spend: true, set: ['vine'], line: 'grow-vine' } },
  { room: 'edge', verb: 'cast', target: 'vine', spell: 'grow', cond: { not: ['vine'], notAll: ['stone-root', 'stone-iron', 'stone-night'] }, fx: { line: 'grow-vine-hush' } },

  
  
  { room: 'spire', verb: 'talk', target: 'hush', cond: { not: ['heard-hush'] }, fx: { set: ['heard-hush'], line: 'hush-speaks' } },
  { room: 'spire', verb: 'give', target: 'bell', item: 'name', cond: { flags: ['restored'] }, fx: { take: ['name'], set: ['bell-rung'], line: 'bell-rings', sfx: 'bell_ring' } },
]);


export const ITEMS = Object.freeze(['spectacles', 'pie', 'spur', 'oil', 'glowcap', 'scissors', 'button', 'root', 'iron', 'night', 'name']);





export const QUALITIES = Object.freeze({
  spectacles: ['shiny', 'old'],
  pie: ['sweet', 'warm'],
  spur: ['shiny', 'sharp'],
  oil: ['old', 'heavy'],
  glowcap: ['bright', 'green'],
  scissors: ['shiny', 'sharp'],
  button: ['shiny'],
});

export const STORY_KEYS = Object.freeze(['root', 'iron', 'night', 'name']);




export const LOCKS = Object.freeze({
  'oil-trade': { wants: 'shiny', done: 'oil-paid', required: true },
  threads: { wants: 'sharp', done: 'queen-free', required: true },
  burdock: { item: 'spectacles', done: 'gave-spectacles', required: true },
  hound: { item: 'pie', done: 'fed-hound', required: true },
  knight: { item: 'oil', done: 'oiled', required: true },
  well: { item: 'glowcap', done: 'well-fed', required: true },
});
export const answersOf = (lockId) => RULES.filter((r) => r.lock === lockId).map((r) => r.item);
