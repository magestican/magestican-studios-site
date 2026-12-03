




const f = (s, x) => s.flags.includes(x);
const h = (s, x) => s.inv.includes(x);
const notes = ['root', 'iron', 'night'];

export const GOALS = Object.freeze([
  { id: 'hat', open: (s) => !f(s, 'have-hat') },
  { id: 'door', open: (s) => f(s, 'have-hat') && !f(s, 'door-open') },
  { id: 'burdock', open: (s) => f(s, 'door-open') && !f(s, 'met-burdock') },
  { id: 'spectacles', open: (s) => f(s, 'door-open') && !f(s, 'gave-spectacles') },
  { id: 'glowcap', open: (s) => f(s, 'met-burdock') && !f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'grow-well', open: (s) => f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'oil', open: (s) => f(s, 'met-burdock') && !f(s, 'oiled') },
  { id: 'mend', open: (s) => f(s, 'oiled') && !f(s, 'note-iron') },
  { id: 'ferry', open: (s) => f(s, 'met-burdock') && !f(s, 'ferry') },
  { id: 'threads', open: (s) => f(s, 'ferry') && !f(s, 'note-night') },
  { id: 'stones', open: (s) => notes.some((n) => h(s, n)) },
  { id: 'vine', open: (s) => ['stone-root', 'stone-iron', 'stone-night'].every((x) => f(s, x)) && !f(s, 'vine') },
  { id: 'hush', open: (s) => f(s, 'vine') && !f(s, 'heard-hush') },
  { id: 'restore', open: (s) => f(s, 'heard-hush') && !f(s, 'restored') },
  { id: 'name', open: (s) => f(s, 'restored') && !f(s, 'bell-rung') },
]);

export function openGoals(s) {
  return GOALS.filter((g) => g.open(s)).map((g) => g.id);
}

export const hintId = (goal, tier) => `hint-${goal}-${tier}`;
