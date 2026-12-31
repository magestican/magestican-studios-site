













export const HOME_PLACE = 'jeongdongjin';
const SEASONS = [
  { months: [12, 1, 2], places: ['seungbu', HOME_PLACE, 'chujeon'] }, 
  { months: [3], places: [HOME_PLACE, 'wondong'] }, 
  { months: [4], places: [HOME_PLACE, 'gyeonghwa'] }, 
  { months: [5, 6, 7, 8], places: [HOME_PLACE, 'hwabon'] }, 
  { months: [9, 10], places: [HOME_PLACE, 'bukcheon'] }, 
  { months: [11], places: [HOME_PLACE, 'wonchang'] }, 
];
export const placesIn = (month) => SEASONS.find((s) => s.months.includes(month))?.places ?? [HOME_PLACE];
export const PLACE_IDS = Object.freeze([...new Set(SEASONS.flatMap((s) => s.places))]);


export function placeFor({ lang, day, month, stops = 0 }) {
  if (lang !== 'ko') return HOME_PLACE;
  const places = placesIn(month);
  return places[(day - 1 + stops) % places.length];
}

export const pictureOf = (id, wide = false) => `./assets/places/${id}${wide ? '-wide' : ''}.webp`;

export const layersOf = (id) => ({ near: `./assets/places/${id}-near.webp`, far: `./assets/places/${id}-far.webp` });
