




const f = (s, x) => s.flags.includes(x);
const h = (s, x) => s.inv.includes(x);
const notes = ['root', 'iron', 'night'];

export const GOALS = Object.freeze([
  { id: 'hat', rooms: ['burrow'], open: (s) => !f(s, 'have-hat') },
  { id: 'door', rooms: ['burrow'], open: (s) => f(s, 'have-hat') && !f(s, 'door-open') },
  { id: 'burdock', rooms: ['hollow'], open: (s) => f(s, 'door-open') && !f(s, 'met-burdock') },
  { id: 'spectacles', rooms: ['burrow', 'hollow'], open: (s) => f(s, 'door-open') && !f(s, 'gave-spectacles') },
  { id: 'glowcap', rooms: ['wood', 'hollow'], open: (s) => f(s, 'met-burdock') && !f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'grow-well', rooms: ['hollow'], open: (s) => f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'oil', rooms: ['hollow', 'bridge'], open: (s) => f(s, 'met-burdock') && !f(s, 'oiled') },
  { id: 'mend', rooms: ['bridge'], open: (s) => f(s, 'oiled') && !f(s, 'note-iron') },
  { id: 'ferry', rooms: ['mire'], open: (s) => f(s, 'met-burdock') && !f(s, 'ferry') },
  { id: 'threads', rooms: ['hall'], open: (s) => f(s, 'ferry') && !f(s, 'note-night') },
  { id: 'stones', rooms: ['edge'], open: (s) => notes.some((n) => h(s, n)) },
  { id: 'vine', rooms: ['edge'], open: (s) => ['stone-root', 'stone-iron', 'stone-night'].every((x) => f(s, x)) && !f(s, 'vine') },
  { id: 'hush', rooms: ['spire'], open: (s) => f(s, 'vine') && !f(s, 'heard-hush') },
  { id: 'restore', rooms: ['spire'], open: (s) => f(s, 'heard-hush') && !f(s, 'restored') },
  { id: 'name', rooms: ['spire'], open: (s) => f(s, 'restored') && !f(s, 'bell-rung') },
]);

export function openGoals(s) {
  return GOALS.filter((g) => g.open(s)).map((g) => g.id);
}




export function journalPages(s) {
  const open = GOALS.filter((g) => g.open(s));
  return { here: open.filter((g) => g.rooms.includes(s.room)).map((g) => g.id), other: open.filter((g) => !g.rooms.includes(s.room)).map((g) => g.id) };
}

export const hintId = (goal, tier) => `hint-${goal}-${tier}`;
