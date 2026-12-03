





import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { CHALK, LIMESTONE, FLINT, SLATE, SHALE, SANDSTONE, REDROCK, OPAL, ICE } from './structure.js';


export const TAKES = Object.freeze({
  dig_chalk: 3, dig_limestone: 3, dig_flint: 3, dig_slate: 3,
  chip: 4, clack: 4, knock: 4, snap: 4, crack: 3, creak: 3,
  collapse: 2, freed: 2, stamp: 2, drawer: 3,
  fuse: 3, blast: 2, snuff: 2, coin: 3,
  dig_shale: 3, sheet: 3, dig_sandstone: 3, pour: 3, dig_redrock: 3, opal: 3, dig_ice: 3, drip: 3, thaw: 3,
  
  leaves: 1, sash: 2, moth: 2, bamboo: 2, frog: 3, rigging: 2, dune: 1, windpump: 2, tinroof: 2, floe: 2, hutbeam: 2, clock: 1, purse: 2, chair: 2, harbour: 1, embers: 1, ember_log: 2,
});

const DIG = Object.freeze({ [CHALK]: 'dig_chalk', [LIMESTONE]: 'dig_limestone', [FLINT]: 'dig_flint', [SLATE]: 'dig_slate', [SHALE]: 'dig_shale', [SANDSTONE]: 'dig_sandstone', [REDROCK]: 'dig_redrock', [OPAL]: 'dig_redrock', [ICE]: 'dig_ice' });



export const TOUCH_FROM = 0.12;





export const MIN_GAP_MS = Object.freeze({ clack: 70, knock: 70, snap: 60, chip: 40, creak: 1400, fuse: 680, pour: 320 });


export function soundFor(e) {
  switch (e.type) {
    case 'dig': return DIG[e.mat] ?? 'dig_limestone';
    case 'clack': case 'knock': return e.strength >= TOUCH_FROM ? e.type : null;
    case 'burst': return 'knock';
    case 'chip': case 'snap': case 'crack': case 'creak': case 'collapse': case 'freed':
    case 'sheet': case 'pour': case 'opal': case 'thaw': case 'fuse': case 'blast': case 'snuff': return e.type;
    case 'melt': return 'drip';
    case 'trickle': return 'pour'; 
    default: return null;
  }
}


export function createBenchSound(
  sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), Object.keys(TAKES), TAKES),
  now = () => performance.now(),
) {
  const last = new Map();
  const play = (name) => {
    const gap = MIN_GAP_MS[name] ?? 0;
    const t = now();
    if (gap && last.has(name) && t - last.get(name) < gap) return false;
    last.set(name, t);
    sfx.play(name);
    return true;
  };
  return {
    play,
    
    events(list) {
      for (const e of list) { const name = soundFor(e); if (name) play(name); }
    },
  };
}
