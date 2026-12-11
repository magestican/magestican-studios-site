



import { ARENAS, arenaOf, nextArena, arenaBefore } from '../../../web-engine/clashwell/mega.js';
import { arenaUrl, megaUrl, twistArt } from './art.js';







export function titleArena(lastArena, words) {
  const id = nextArena(lastArena);
  const sign = twistArt(arenaOf(id).twist);
  return {
    id,
    picture: arenaUrl(id),
    sign: sign ? megaUrl(sign) : '',
    name: words.nextArena.replace('{name}', words.arenas[id]),
    stops: ARENAS.map((a) => ({ id: a.id, picture: arenaUrl(a.id), next: a.id === id })),
  };
}






export const arenaPicks = (words) => ARENAS.map((a) => ({
  id: a.id, name: words.arenas[a.id], picture: arenaUrl(a.id), save: arenaBefore(a.id),
}));


export const MEGA_RULE_ART = Object.freeze({ 'mega-pal-pic': 'pal_red', 'mega-star-pic': 'star', 'mega-twist-pic': 'sign_wheel' });
export const megaRulePictures = () => Object.entries(MEGA_RULE_ART).map(([id, name]) => [id, megaUrl(name)]);
