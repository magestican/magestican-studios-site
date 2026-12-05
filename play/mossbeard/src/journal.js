




const f = (s, x) => s.flags.includes(x);
const h = (s, x) => s.inv.includes(x);
const notes = ['root', 'iron', 'night'];

export const GOALS = Object.freeze([
  { id: 'hat', meet: [], rooms: ['burrow'], open: (s) => !f(s, 'have-hat') },
  { id: 'door', meet: [], rooms: ['burrow'], open: (s) => f(s, 'have-hat') && !f(s, 'door-open') },
  { id: 'burdock', meet: [], rooms: ['hollow'], open: (s) => f(s, 'door-open') && !f(s, 'met-burdock') },
  { id: 'spectacles', meet: [], rooms: ['burrow', 'hollow'], open: (s) => f(s, 'door-open') && !f(s, 'gave-spectacles') },
  { id: 'glowcap', meet: ['wood'], rooms: ['wood', 'hollow'], open: (s) => f(s, 'met-burdock') && !f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'grow-well', meet: ['hollow'], rooms: ['hollow'], open: (s) => f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'oil', meet: ['bridge'], rooms: ['hollow', 'bridge'], lies: (s) => (f(s, 'got-spur') ? [] : ['wood']), open: (s) => f(s, 'met-burdock') && !f(s, 'oiled') },
  { id: 'mend', meet: ['bridge'], rooms: ['bridge'], open: (s) => f(s, 'oiled') && !f(s, 'note-iron') },
  { id: 'ferry', meet: ['mire'], rooms: ['mire'], open: (s) => f(s, 'met-burdock') && !f(s, 'ferry') },
  { id: 'threads', meet: ['hall'], rooms: ['hall'], open: (s) => f(s, 'ferry') && !f(s, 'note-night') },
  { id: 'stones', meet: ['edge'], rooms: ['edge'], open: (s) => notes.some((n) => h(s, n)) },
  { id: 'vine', meet: ['edge'], rooms: ['edge'], open: (s) => ['stone-root', 'stone-iron', 'stone-night'].every((x) => f(s, x)) && !f(s, 'vine') },
  { id: 'hush', meet: ['spire'], rooms: ['spire'], open: (s) => f(s, 'vine') && !f(s, 'heard-hush') },
  { id: 'restore', meet: ['spire'], rooms: ['spire'], open: (s) => f(s, 'heard-hush') && !f(s, 'restored') },
  { id: 'name', meet: ['spire'], rooms: ['spire'], open: (s) => f(s, 'restored') && !f(s, 'bell-rung') },
]);

export function openGoals(s) {
  return GOALS.filter((g) => g.open(s)).map((g) => g.id);
}









const seenBy = (s) => s.seen || [s.room];
export function journalPages(s) {
  const been = seenBy(s);
  const open = GOALS.filter((g) => g.open(s));
  const met = open.filter((g) => g.meet.every((r) => been.includes(r)));
  const unseen = [...new Set(open.filter((g) => !met.includes(g)).flatMap((g) => g.meet.filter((r) => !been.includes(r))))];
  const at = (g) => g.rooms.includes(s.room) || (g.lies?.(s) ?? []).includes(s.room);
  return { here: met.filter(at).map((g) => g.id), other: met.filter((g) => !at(g)).map((g) => g.id), unseen };
}

export const hintId = (goal, tier) => `hint-${goal}-${tier}`;




export const STALE = Object.freeze({
  'hat-2': ['stool-moved'],
  'glowcap-2': ['fed-hound'],
  'glowcap-3': ['got-glowcap'],
  'grow-well-2': ['gave-spectacles'],
  'oil-2': ['got-spur'],
  'mend-2': ['knows-mend'],
  'threads-2': ['got-scissors'],
  'vine-2': ['stone-root', 'stone-iron', 'stone-night'],
});


export const liveTiers = (s, goal) => [1, 2, 3].filter((t) => !(STALE[`${goal}-${t}`] ?? [null]).every((x) => x !== null && f(s, x)));
