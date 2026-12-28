
import * as wave from './rooms.js';
import * as wolf from './wolf.js';
import * as tree from './tree.js';
import * as web from './web.js';
import * as cog from './cog.js';
import * as moon from './moon.js';
import * as rib from './rib.js';
import * as eye from './eye.js';
import * as flame from './flame.js';
import * as wing from './wing.js';
import * as sun from './sun.js';

export const WAYS = { wolf: wolf.ORDER, wave: wave.ORDER, tree: tree.ORDER, web: web.ORDER, cog: cog.ORDER, moon: moon.ORDER, rib: rib.ORDER, eye: eye.ORDER, flame: flame.ORDER, wing: wing.ORDER, sun: sun.ORDER };

export const READY = ['wolf', 'wave'];
export const ROOMS = { ...wave.ROOMS, fold: wolf.Fold, pit: wolf.Pit, ...tree.ROOMS, ...web.ROOMS, ...cog.ROOMS, ...moon.ROOMS, ...rib.ROOMS, ...eye.ROOMS, ...flame.ROOMS, ...wing.ROOMS, ...sun.ROOMS };
