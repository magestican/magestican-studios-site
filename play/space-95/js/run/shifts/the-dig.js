

import { RUN_SPEED } from '../../sim/constants.js';
import { smooth } from '../road.js';
import { caves } from './the-dig-caves.js';
import { digFront } from './the-dig-front.js';
import { digBoard } from './the-dig-paint.js';
import { buried, digShapes } from './the-dig-things.js';



const song = { id: 'the-dig', bpm: 108, bars: 68, phase: 0.43 };

const OUT = 62;

const open = (x) => smooth(0, 14, x - RUN_SPEED * (song.phase + (OUT * 240) / song.bpm) - 3);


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
    { slot: 4, id: 'L04-intel-1', secret: 'cache' },
    { slot: 4, id: 'L04-intel-2', secret: 'deed' },
    { slot: 4, id: 'L04-aphid-5', specimen: true },
  ],
  met: ['L04-boss-1'], 
  song,
  hours: [5, 13],
  strikes: 4,
  show: [2.2, 5], 
  road: {
    back: 3,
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
  board: digBoard,
  tiles: { beds: true },
  front: digFront,
  crew: ['#e8564e', '#2fae92', '#f6f0de', '#4a78c0'],
  places: [
    {
      id: 'roots',
      bar: 0,
      phrases: ['rest', 'rest', 'march', 'march', 'hop', 'march', 'hop', 'hops'],
      ground: { a: '#8a5a34', b: '#5e3820', path: '#b88450', wall: '#7c4c2c', flora: ['#ffd070'] },
      grows: [],
    },
    {
      id: 'soft',
      bar: 8,
      phrases: ['launch', 'dip', 'march', 'dip', 'march', 'dip', 'dip', 'march'],
      ground: { a: '#5c5a30', b: '#36401f', path: '#8a8a4a', wall: '#4a4a28', flora: ['#a8f0a0'] },
      grows: [],
    },
    {
      id: 'change',
      bar: 16,
      phrases: ['kick', 'roll', 'march', 'gap', 'hops', 'dip', 'kick', 'roll'],
      stone: 'd_pebble',
      ground: { a: '#a06c2c', b: '#6c4418', path: '#d8a24c', wall: '#8a5a22', flora: ['#ffe08a'] },
      grows: [],
    },
    {
      id: 'marbles',
      bar: 24,
      phrases: ['rest', 'under', 'under', 'march', 'tunnel', 'tunnelOut', 'under', 'march'],
      block: 'd_gate',
      ground: { a: '#2c6470', b: '#1a3c50', path: '#5ca4a4', wall: '#285464', flora: ['#8af0f0'] },
      grows: [],
    },
    {
      id: 'seam',
      bar: 32,
      phrases: ['launch', 'dolphin', 'dolphinOn', 'dolphinOut', 'march', 'dolphin', 'dolphinOut', 'under'],
      block: 'd_gate',
      ground: { a: '#3c3460', b: '#221c40', path: '#6a60a0', wall: '#302850', flora: ['#c8b8ff'] },
      grows: [],
    },
    {
      id: 'tea',
      bar: 40,
      phrases: ['march', 'chain', 'drum', 'glide', 'march', 'drum'],
      ground: { a: '#b05a3c', b: '#7c3424', path: '#e09468', wall: '#984830', flora: ['#ffe6b0'] },
      grows: [],
    },
    {
      id: 'shafts',
      bar: 46,
      phrases: ['launch', 'leapOut', 'leapOut', 'dip', 'filled', 'dolphin', 'dolphinOut', 'filled'],
      ground: { a: '#b8843c', b: '#7c5424', path: '#f0c878', wall: '#a06c30', flora: ['#fff0b0'] },
      grows: [],
    },
    {
      id: 'foreman',
      bar: 54,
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
      phrases: ['launch', 'march', 'hops', 'launch', 'drum', 'finish'],
      ground: { a: '#70af3c', b: '#286f2d', path: '#d8cf9a', wall: '#8a5a34', flora: ['#ffffff', '#fff08a', '#a8dcf8', '#ffa89a'] },
      grows: [
        ['note', 60, 12, -20, 0.9, 1.7],
        ['note', 20, -20, -48, 1.8, 3.6],
        ['fern', 4, -8, -30, 3, 6],
      ],
    },
  ],
  hints: [
    { from: 8.2, to: 9.6, press: 9.25, words: 'Tap in the air to dive' },
    { from: 27, to: 28.9, press: 28.25, words: 'Hold to stay under' },
  ],
  
  light: [
    
    ...[
      dark(0, {}),
      dark(9, { low: '#1c2410', glow: '#a8d860', sky: '#94a868', sun: '#e0f0a0', top: '#0e140a', mid: '#182010', earth: '#28301a' }),
      dark(17, { low: '#4a2c0c', glow: '#ffc24c', sky: '#dca860', sun: '#ffdc90', power: 2.1 }),
      dark(25, { low: '#0c2c3a', glow: '#5ce0e8', sky: '#78c0cc', sun: '#c0f4f0', top: '#06161e', mid: '#0c2430', earth: '#16343c' }),
      dark(33, { low: '#17123a', glow: '#b49cff', sky: '#9088d0', sun: '#d8ccff', top: '#0a0820', mid: '#120e2c', earth: '#241e48' }),
      dark(41, { low: '#5a2416', glow: '#ffb46c', sky: '#e09c78', sun: '#ffd8a8', power: 2.1, earth: '#5a2c20' }),
      dark(47, { low: '#6a4418', glow: '#fff0b0', sky: '#ecc88c', sun: '#fff0c8', power: 2.6, fill: 1.5, earth: '#5c3c1c' }),
      dark(55, { low: '#300c10', glow: '#ff7c48', sky: '#c87868', sun: '#ffb890', top: '#14060a', mid: '#200a0e', earth: '#401820' }),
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
    ['clock', song.bars - 1, 7, -4.2, 10, 0, '#ffffff'],
  ],
  giants: [],
  fliers: [],
  shots: [
    [0, 1, -0.12],
    [8, 1.05, 0.04],
    [16, 1.1, -0.14],
    [24, 1.05, 0.06],
    [32, 1.2, 0],
    [40, 1.2, -0.1],
    [46, 1.15, -0.16],
    [54, 1.1, 0.06],
    [OUT, 1.35, -0.06],
    [song.bars - 1, 1.05, -0.05],
  ],
  days: [
    { what: caves, from: 0 },
    { what: buried, from: 0 },
  ],
};
