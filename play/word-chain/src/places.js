









export const PLACE_IDS = Object.freeze(['seungbu', 'jeongdongjin', 'bukcheon']);
export const HOME_PLACE = 'jeongdongjin';


export function placeFor({ lang, day, stops = 0 }) {
  return lang === 'ko' ? PLACE_IDS[(day - 1 + stops) % PLACE_IDS.length] : HOME_PLACE;
}

export const pictureOf = (id, wide = false) => `./assets/places/${id}${wide ? '-wide' : ''}.webp`;
