








export const ROOMS = Object.freeze([
  'burrow', 'hollow', 'wood', 'bridge', 'mire', 'hall', 'edge', 'spire',
]);

export const START_ROOM = 'burrow';



export const MEMORIES = Object.freeze(['pie', 'snow', 'hat', 'lullaby', 'laugh', 'name']);

export const SPENDABLE = MEMORIES.length - 1;

export const SPELLS = Object.freeze(['glim', 'grow', 'mend']);


export const EXITS = Object.freeze([
  { from: 'burrow', to: 'hollow', needs: 'door-open', sfx: null },
  { from: 'hollow', to: 'burrow', needs: null, sfx: null },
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



export const HOTSPOTS = Object.freeze({
  burrow: ['hook', 'stool', 'shelf', 'oven', 'candle', 'door'],
  hollow: ['burdock', 'stall', 'thistledown', 'well', 'spire-view', 'children', 'emberwing'],
  wood: ['hound', 'stump', 'leaves', 'trees'],
  bridge: ['grimbold', 'shield', 'gorge'],
  mire: ['lantern', 'gulp', 'lumen', 'water'],
  hall: ['queen', 'threads', 'note-night'],
  edge: ['stones', 'silverbough', 'chasm', 'vine'],
  spire: ['bell', 'hush', 'book'],
});




export const HAND = Object.freeze({
  burrow: { hook: 'take', stool: 'push', shelf: 'take', oven: 'take', candle: 'light', door: 'open' },
  hollow: { burdock: 'talkTo', stall: 'poke', thistledown: 'talkTo', well: 'dropPebble', 'spire-view': 'climb', children: 'talkTo', emberwing: 'reachFor' },
  wood: { hound: 'pat', stump: 'take', leaves: 'take', trees: 'hug' },
  bridge: { grimbold: 'talkTo', shield: 'pull', gorge: 'jump' },
  mire: { lantern: 'tap', gulp: 'talkTo', lumen: 'bowTo', water: 'touch' },
  hall: { queen: 'talkTo', threads: 'pull', 'note-night': 'take' },
  edge: { stones: 'touch', silverbough: 'stroke', chasm: 'touch', vine: 'pull' },
  spire: { bell: 'knockOn', hush: 'talkTo', book: 'read' },
});








const ON_TOUCH = (sound) => Object.freeze({ look: sound, use: sound, talk: sound });
export const TOUCH_SFX = Object.freeze({
  'burrow:door': ON_TOUCH('door_creak'),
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
  { room: 'burrow', verb: 'cast', target: 'candle', spell: 'glim', cond: { not: ['door-open'] }, fx: { spend: true, set: ['door-open'], line: 'glim-candle', sfx: 'candle_catch' } },

  
  { room: 'hollow', verb: 'talk', target: 'burdock', cond: { not: ['met-burdock'] }, fx: { set: ['met-burdock'], line: 'burdock-bell' } },
  { room: 'hollow', verb: 'give', target: 'burdock', item: 'spectacles', cond: {}, fx: { take: ['spectacles'], set: ['gave-spectacles', 'met-burdock'], learn: ['grow'], line: 'burdock-grow' } },
  { room: 'hollow', verb: 'talk', target: 'thistledown', cond: { not: ['knows-mend'] }, fx: { set: ['knows-mend'], learn: ['mend'], line: 'thistle-mend' } },
  { room: 'hollow', verb: 'talk', target: 'thistledown', cond: { flags: ['knows-mend'], not: ['got-scissors'] }, fx: { set: ['got-scissors'], give: ['scissors'], line: 'thistle-scissors' } },
  { room: 'hollow', verb: 'give', target: 'thistledown', item: 'spur', cond: {}, fx: { take: ['spur'], give: ['oil'], line: 'thistle-oil' } },
  { room: 'hollow', verb: 'use', target: 'well', item: 'glowcap', cond: {}, fx: { take: ['glowcap'], set: ['well-fed'], line: 'well-glowcap' } },
  { room: 'hollow', verb: 'cast', target: 'well', spell: 'grow', cond: { flags: ['well-fed'], not: ['note-root'] }, fx: { spend: true, set: ['note-root'], give: ['root'], line: 'grow-well' } },
  { room: 'hollow', verb: 'cast', target: 'well', spell: 'grow', cond: { not: ['well-fed'] }, fx: { line: 'grow-well-dry' } },

  
  { room: 'wood', verb: 'take', target: 'leaves', cond: { not: ['got-spur'] }, fx: { set: ['got-spur'], give: ['spur'], line: 'take-spur' } },
  { room: 'wood', verb: 'give', target: 'hound', item: 'pie', cond: {}, fx: { take: ['pie'], set: ['fed-hound'], line: 'hound-pie' } },
  { room: 'wood', verb: 'take', target: 'stump', cond: { not: ['fed-hound'] }, fx: { line: 'hound-growl' } },
  { room: 'wood', verb: 'take', target: 'stump', cond: { flags: ['fed-hound'], not: ['got-glowcap'] }, fx: { set: ['got-glowcap'], give: ['glowcap'], line: 'take-glowcap' } },

  
  { room: 'bridge', verb: 'use', target: 'grimbold', item: 'oil', cond: {}, fx: { take: ['oil'], set: ['oiled'], line: 'oil-knight', sfx: 'oil_squirt' } },
  { room: 'bridge', verb: 'cast', target: 'shield', spell: 'mend', cond: { flags: ['oiled'], not: ['note-iron'] }, fx: { spend: true, set: ['note-iron'], give: ['iron'], line: 'mend-shield', sfx: 'armour_creak' } },
  { room: 'bridge', verb: 'cast', target: 'shield', spell: 'mend', cond: { not: ['oiled'] }, fx: { line: 'mend-shield-stiff' } },

  
  { room: 'mire', verb: 'cast', target: 'lantern', spell: 'glim', cond: { not: ['ferry'] }, fx: { spend: true, set: ['ferry'], line: 'glim-lantern' } },
  { room: 'hall', verb: 'use', target: 'threads', item: 'scissors', cond: {}, fx: { take: ['scissors'], set: ['queen-free'], line: 'cut-threads', sfx: 'scissors_snip' } },
  { room: 'hall', verb: 'take', target: 'note-night', cond: { flags: ['queen-free'], not: ['note-night'] }, fx: { set: ['note-night'], give: ['night'], line: 'take-night' } },

  
  { room: 'edge', verb: 'use', target: 'stones', item: 'root', cond: {}, fx: { take: ['root'], set: ['stone-root'], line: 'stone-root', sfx: 'stone_root' } },
  { room: 'edge', verb: 'use', target: 'stones', item: 'iron', cond: {}, fx: { take: ['iron'], set: ['stone-iron'], line: 'stone-iron', sfx: 'stone_iron' } },
  { room: 'edge', verb: 'use', target: 'stones', item: 'night', cond: {}, fx: { take: ['night'], set: ['stone-night'], line: 'stone-night', sfx: 'stone_night' } },
  { room: 'edge', verb: 'cast', target: 'vine', spell: 'grow', cond: { flags: ['stone-root', 'stone-iron', 'stone-night'], not: ['vine'] }, fx: { spend: true, set: ['vine'], line: 'grow-vine' } },
  { room: 'edge', verb: 'cast', target: 'vine', spell: 'grow', cond: { not: ['vine'], notAll: ['stone-root', 'stone-iron', 'stone-night'] }, fx: { line: 'grow-vine-hush' } },

  
  
  { room: 'spire', verb: 'talk', target: 'hush', cond: { not: ['heard-hush'] }, fx: { set: ['heard-hush'], line: 'hush-speaks' } },
  { room: 'spire', verb: 'give', target: 'bell', item: 'name', cond: { flags: ['restored'] }, fx: { take: ['name'], set: ['bell-rung'], line: 'bell-rings', sfx: 'bell_ring' } },
]);


export const ITEMS = Object.freeze(['spectacles', 'pie', 'spur', 'oil', 'glowcap', 'scissors', 'root', 'iron', 'night', 'name']);
