




const f = (s, x) => s.flags.includes(x);
const h = (s, x) => s.inv.includes(x);
const notes = ['root', 'iron', 'night'];

export const GOALS = Object.freeze([
  { id: 'hat', meet: [], rooms: ['burrow'], open: (s) => !f(s, 'have-hat') },
  { id: 'door', meet: [], rooms: ['burrow', 'garden'], open: (s) => f(s, 'have-hat') && !f(s, 'path-lit') },
  { id: 'burdock', meet: [], rooms: ['hollow'], open: (s) => f(s, 'path-lit') && !f(s, 'met-burdock') },
  { id: 'spectacles', meet: [], rooms: ['burrow', 'hollow'], open: (s) => f(s, 'path-lit') && !f(s, 'gave-spectacles') },
  { id: 'glowcap', meet: ['wood'], rooms: ['wood', 'hollow'], open: (s) => f(s, 'met-burdock') && !f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'grow-well', meet: ['hollow'], rooms: ['hollow'], open: (s) => f(s, 'well-fed') && !f(s, 'note-root') },
  { id: 'oil', meet: ['bridge'], rooms: ['hollow', 'bridge'], lies: (s) => (f(s, 'got-spur') || f(s, 'oil-paid') ? [] : ['wood']), open: (s) => f(s, 'met-burdock') && !f(s, 'oiled') },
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




export const deedKey = (note) => `deed${note.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase())}`;
export const deeds = (s) => (s.notes || []).map(deedKey);

export const hintId =(goal, tier) => `hint-${goal}-${tier}`;




export const STALE = Object.freeze({
  'hat-2': ['stool-moved'],
  'hat-4': ['stool-moved'],
  'glowcap-2': ['fed-hound'],
  'glowcap-3': ['got-glowcap'],
  'glowcap-4': ['fed-hound'],
  'grow-well-2': ['gave-spectacles'],
  'grow-well-4': ['gave-spectacles'],
  'oil-2': ['got-spur'],
  'oil-4': ['got-spur'],
  'mend-2': ['knows-mend'],
  'mend-4': ['knows-mend'],
  'threads-2': ['got-scissors'],
  'threads-4': ['got-scissors'],
  'vine-2': ['stone-root', 'stone-iron', 'stone-night'],
});





export const FULL_TIER = 4;


export const liveTiers = (s, goal, full = false) => [1, 2, 3, ...(full ? [FULL_TIER] : [])]
  .filter((t) => !(STALE[`${goal}-${t}`] ?? [null]).every((x) => x !== null && f(s, x)));



export function goalRoom(s, goal) {
  switch (goal) {
    case 'hat': return 'burrow';
    case 'door': return 'garden'; 
    case 'burdock': return 'hollow';
    case 'spectacles': return h(s, 'spectacles') ? 'hollow' : 'burrow';
    case 'glowcap': return h(s, 'glowcap') ? 'hollow' : f(s, 'fed-hound') || h(s, 'pie') ? 'wood' : 'burrow';
    case 'grow-well': return f(s, 'gave-spectacles') || h(s, 'spectacles') ? 'hollow' : 'burrow';
    
    
    case 'oil': return h(s, 'oil') ? 'bridge' : h(s, 'spur') || h(s, 'button') || h(s, 'scissors') || f(s, 'got-spur') ? 'hollow' : 'wood';
    case 'mend': return f(s, 'knows-mend') ? 'bridge' : 'hollow';
    case 'ferry': return 'mire';
    
    case 'threads': return h(s, 'scissors') || h(s, 'spur') || f(s, 'queen-free') ? 'hall' : f(s, 'gone-scissors') ? 'wood' : 'hollow';
    case 'stones': case 'vine': return 'edge';
    default: return 'spire';
  }
}


export function wayTo(from, to, layout) {
  if (from === to) return null;
  const back = { [from]: null };
  const q = [from];
  while (q.length) {
    const r = q.shift();
    for (const n of Object.keys(layout[r]?.exits ?? {})) {
      if (n in back) continue;
      back[n] = r;
      if (n === to) {
        let step = n;
        while (back[step] !== from) step = back[step];
        return step;
      }
      q.push(n);
    }
  }
  return null;
}
