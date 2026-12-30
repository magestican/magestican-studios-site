

import { RUN_SPEED } from '../../sim/constants.js';
import { clockOf } from '../beatmap.js';
import { smooth } from '../road.js';
import { caves } from './the-dig-caves.js';
import { digFront } from './the-dig-front.js';
import { digBoard } from './the-dig-paint.js';
import { buried, digShapes } from './the-dig-things.js';






const song = { id: 'down-below', bpm: 122, bars: 81, phase: 0.443 };

const OUT = 64;
const out = clockOf(song).at(OUT, 0);

const open = (x) => smooth(0, 14, x - RUN_SPEED * out - 3);


const dark = (bar, o) => ({
  bar,
  top: '#1c100c',
  mid: '#2c1a10',
  low: '#38200f',
  glow: '#e89a48',
  sun: '#ffc890',
  sky: '#c08c60',
  earth: '#3a2216',
  power: 1.7,
  fill: 1.35,
  el: 40,
  density: 0.005, 
  rim: 0.45,
  lamp: 1,
  rain: 0,
  ...o,
});


export const theDig = {
  id: 'the-dig',
  slots: [3, 4],
  intel: [
    { slot: 3, id: 'L03-intel-1', secret: 'cache' },
    { slot: 3, id: 'L03-intel-2', secret: 'deed' },
    { slot: 3, id: 'L03-ladybot-6', specimen: true },
    { slot: 4, id: 'L04-intel-1', secret: 'cache', find: { bar: 32, press: 'J-D-----', things: '.....ooo' } },
    { slot: 4, id: 'L04-intel-2', secret: 'deed', find: { bar: 50, bars: 4 } },
    { slot: 4, id: 'L04-aphid-5', specimen: true, find: { bar: 40, press: 'J--.....', things: '...b....' } },
  ],
  met: ['L04-boss-1'], 
  song,
  hours: [5, 13],
  strikes: 4,
  show: [2.2, 5], 
  road: {
    back: (x) => (x < RUN_SPEED * out ? 3 : undefined), 
    hills: (x) => 1.1 * Math.sin(x * 0.05) + 0.5 * Math.sin(x * 0.113 + 1),
    
    across: (x, z, road) => {
      const k = open(x);
      const cut = z > 0 ? road - 14 * smooth(1.15, 1.75, z) : road - 3 * smooth(4.2, 7, -z);
      const hills = 1.5 * Math.sin(x * 0.05 + z * 0.06) + 0.05 * Math.min(60, -z);
      const free = z > 0 ? road - 0.016 * z * z : road + (hills - road) * smooth(3, 17, -z);
      return cut + (free - cut) * k;
    },
  },
  shapes: digShapes,
  samples: ['d_shell', 'd_trilobite'],
  board: digBoard,
  tiles: { growth: 'run-dig/growth', cliff: 'run-dig/earth', beds: true },
  front: digFront,
  crew: ['#e8564e', '#2fae92', '#f6f0de', '#4a78c0'],
  places: [
    {
      id: 'roots',
      bar: 0,
      phrases: ['rest', 'rest', 'march', 'hop', 'march', 'hop', 'march', 'hops', 'march'],
      ground: { a: '#8a5a34', b: '#5e3820', path: '#b88450', wall: '#7c4c2c', flora: ['#ffd070'] },
      grows: [],
    },
    {
      id: 'soft',
      bar: 9,
      phrases: ['launch', 'dip', 'march', 'dip', 'march', 'dip', 'dip', 'march'],
      ground: { a: '#5c5a30', b: '#36401f', path: '#8a8a4a', wall: '#4a4a28', flora: ['#a8f0a0'] },
      grows: [],
    },
    {
      id: 'change',
      bar: 17,
      phrases: ['kick', 'roll', 'march', 'gap', 'hops', 'dip', 'kick', 'roll', 'march'],
      stone: 'd_pebble',
      ground: { a: '#a06c2c', b: '#6c4418', path: '#d8a24c', wall: '#8a5a22', flora: ['#ffe08a'] },
      grows: [],
    },
    {
      id: 'marbles',
      bar: 26,
      phrases: ['launch', 'under', 'under', 'march', 'tunnel', 'tunnelOut', 'under', 'march', 'tunnel', 'tunnelOut'],
      block: 'd_gate',
      ground: { a: '#2c6470', b: '#1a3c50', path: '#5ca4a4', wall: '#285464', flora: ['#8af0f0'] },
      grows: [],
    },
    {
      id: 'tea',
      bar: 36,
      phrases: ['march', 'chain', 'drum', 'glide', 'march', 'drum'],
      ground: { a: '#b05a3c', b: '#7c3424', path: '#e09468', wall: '#984830', flora: ['#ffe6b0'] },
      grows: [],
    },
    {
      id: 'seam',
      bar: 42,
      phrases: ['launch', 'dolphin', 'dolphinOn', 'dolphinOut', 'march', 'dolphin', 'dolphinOut', 'under'],
      block: 'd_gate',
      ground: { a: '#3c3460', b: '#221c40', path: '#6a60a0', wall: '#302850', flora: ['#c8b8ff'] },
      grows: [],
    },
    {
      id: 'shafts',
      bar: 50,
      phrases: ['leapOut', 'leapOut', 'dip', 'filled', 'dolphin', 'dolphinOut'],
      ground: { a: '#b8843c', b: '#7c5424', path: '#f0c878', wall: '#a06c30', flora: ['#fff0b0'] },
      grows: [],
    },
    {
      id: 'foreman',
      bar: 56,
      phrases: ['drum', 'under', 'march', 'under', 'tunnel', 'tunnelOut', 'kick', 'bowl'],
      block: 'd_foreman',
      stone: 'd_marble',
      charge: 7,
      ground: { a: '#7c2c2c', b: '#481820', path: '#b8604c', wall: '#642428', flora: ['#ffb060'] },
      grows: [],
    },
    {
      id: 'noon',
      bar: OUT,
      phrases: [
        'launch',
        'march',
        'hops',
        'launch',
        'drum',
        'chain',
        'chainOn',
        'launch',
        'hops',
        'bridge',
        'bridge',
        'bridgeGap',
        'drum',
        'gaps',
        'launch',
        'march',
        'finish',
      ],
      ground: { a: '#70af3c', b: '#286f2d', path: '#d8cf9a', wall: '#8a5a34', flora: ['#ffffff', '#fff08a', '#a8dcf8', '#ffa89a'] },
      grows: [
        ['note', 130, 12, -20, 0.9, 1.7],
        ['note', 44, -20, -48, 1.8, 3.6],
        ['fern', 9, -8, -30, 3, 6],
      ],
    },
  ],
  hints: [
    { from: 9.1, to: 10.6, press: 10.25, words: 'Tap in the air to dive' },
    { from: 28.9, to: 30.9, press: 30.25, words: 'Hold to stay under' },
  ],
  
  light: [
    
    ...[
      dark(0, {}),
      dark(10, { low: '#1c2410', glow: '#a8d860', sky: '#94a868', sun: '#e0f0a0', top: '#0e140a', mid: '#182010', earth: '#28301a' }),
      dark(18, { low: '#4a2c0c', glow: '#ffc24c', sky: '#dca860', sun: '#ffdc90', power: 2.1 }),
      dark(27, { low: '#0c2c3a', glow: '#5ce0e8', sky: '#78c0cc', sun: '#c0f4f0', top: '#06161e', mid: '#0c2430', earth: '#16343c' }),
      dark(37, { low: '#5a2416', glow: '#ffb46c', sky: '#e09c78', sun: '#ffd8a8', power: 2.1, earth: '#5a2c20' }),
      dark(43, { low: '#17123a', glow: '#b49cff', sky: '#9088d0', sun: '#d8ccff', top: '#0a0820', mid: '#120e2c', earth: '#241e48' }),
      dark(51, { low: '#6a4418', glow: '#fff0b0', sky: '#ecc88c', sun: '#fff0c8', power: 2.6, fill: 1.5, earth: '#5c3c1c' }),
      dark(57, { low: '#300c10', glow: '#ff7c48', sky: '#c87868', sun: '#ffb890', top: '#14060a', mid: '#200a0e', earth: '#401820' }),
      dark(OUT, { low: '#4a1c14', glow: '#ffb070', sky: '#d89078', sun: '#ffd0a0', earth: '#401820' }),
    ].flatMap((k, i, all) => (i < all.length - 1 ? [k, { ...k, bar: Math.min(OUT, all[i + 1].bar - 1) - 1.4 }] : [k])),
    ...[OUT + 0.45, song.bars].map((bar) => ({
      bar,
      top: '#2a93d8',
      mid: '#66c6f6',
      low: '#d2f0fa',
      glow: '#fffbe4',
      sun: '#fffaea',
      sky: '#a0d8fa',
      earth: '#74845c',
      power: 3.8,
      fill: 1.1,
      el: 48,
      density: 0.0096,
      rim: 0.6,
      lamp: 0,
      rain: 0,
    })),
  ],
  tints: { fern: 'ground' },
  feet: ['fern', 'curl'],
  
  marks: [
    ['stamp', OUT + 1, 6, -12, 11, 0.06, '#e8564e'],
    ['pencil', OUT + 2, 5, -20, 24, -0.3, '#ffffff'],
    ['mug', OUT + 3, 6, -26, 15, 0.08, '#fff6e8'],
    ['stapler_green', OUT + 4, 2, -10, 6, 0.03, '#ffffff'],
    
    ['apple', OUT + 5, 5, -15, 11, 0.1, '#ff5040'],
    ['core', OUT + 7, 1, -7, 5.5, -0.15, '#ffffff'],
    ['apple', OUT + 8, 1, -34, 14, -0.12, '#a8d84a'],
    ['binder', OUT + 9, 3, -14, 11, 0.06, '#4a78c0'],
    ['pushpin', OUT + 10, 5, -11, 13, 0.12, '#e8564e'],
    ['pencil', OUT + 11, 5, -24, 25, 0.25, '#ffffff'],
    ['mug', OUT + 12, 6, -20, 14, -0.1, '#bfe4ff'],
    ['clip', OUT + 14, 0, -9, 12, -0.35, '#ffffff'],
    ['stamp', OUT + 14, 6, -18, 16, -0.06, '#2fae92'],
    ['clock', song.bars - 1, 7, -4.2, 10, 0, '#ffffff'],
  ],
  giants: [
    ['snail', OUT + 2, OUT + 8, -34, 18, 3, '#8ad0a0'],
    ['bugright', OUT + 10, song.bars - 1, -13, 5.5, 5, '#e8564e'],
  ],
  fliers: [
    [OUT + 1, OUT + 9, -10, 7, 2.8, '#8ecdf0'],
    [OUT + 12, song.bars - 1, -18, 10, 3.4, '#a8e4c8'],
  ],
  shots: [
    [0, 1, -0.12],
    [9, 1.05, 0.04],
    [17, 1.1, -0.14],
    [26, 1.05, 0.06],
    [36, 1.2, -0.1],
    [42, 1.2, 0],
    [50, 1.15, -0.16],
    [56, 1.1, 0.06],
    [OUT, 1.35, -0.06],
    [OUT + 8, 1.15, -0.2],
    [OUT + 13, 1.3, 0.04],
    [song.bars - 1, 1.05, -0.05],
  ],
  days: [
    { what: caves, from: 0 },
    { what: buried, from: 0 },
  ],
};
