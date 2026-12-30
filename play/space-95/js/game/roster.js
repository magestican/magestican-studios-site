



import { SHIFT_NAMES } from '../level/shiftList.js';

const LAST = 20;


export const RUNS = {
  1: { id: 'first-day', name: 'First Day', load: () => import('../run/shifts/first-day.js').then((m) => m.firstDay) },
  2: { id: 'the-dig', name: 'The Dig', load: () => import('../run/shifts/the-dig.js').then((m) => m.theDig) },
};

const TAKEN = 2 * Object.keys(RUNS).length;


export const SHIFTS = [...Object.keys(RUNS).map(Number), ...Array.from({ length: LAST - TAKEN }, (_, i) => TAKEN + 1 + i)];


export const slotsOf = (key) => (RUNS[key] ? [2 * key - 1, 2 * key] : [key]);

export const numberOf = (key) => SHIFTS.indexOf(key) + 1;

export const shiftName = (key) => RUNS[key]?.name ??  (SHIFT_NAMES)[key];

export const shiftTitle = (id, name) => (id > TAKEN ? `Shift ${numberOf(id)}: ${name}` : name);


export const nextOf = (key) => (RUNS[key] ? SHIFTS[SHIFTS.indexOf(key) + 1] : SHIFTS.find((k) => k > Math.max(key, TAKEN))) ?? null;





export const isFiled = (save, key) => slotsOf(key).some((n) => save.cleared[n - 1]);




export function isWorked(save, key) {
  const run = RUNS[key];
  if (!run || key === 1) return isFiled(save, key);
  const [a, b] = slotsOf(key).map((n) => save.bestTimes[n - 1]);
  return Object.hasOwn(save.runs, run.id) || (a !== null && a === b);
}

export const nextShift = (save) => SHIFTS.find((k) => !isWorked(save, k)) ?? LAST;
