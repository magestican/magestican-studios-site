
import { ARENA_IDS, arenaBefore } from '../../../web-engine/clashwell/tour.js';






export const arenaPicks = (words) => ARENA_IDS.map((id) => ({ id, name: words.arenas[id], save: arenaBefore(id) }));
