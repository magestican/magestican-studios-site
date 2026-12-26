



export const CAST = Object.freeze({
  rosie: { name: 'Rosie', arena: 'fair', special: 'Ring the Bell', columns: [2, 3, 2, 3, 1, 4, 2, 3, 1, 4] }, 
  marlo: { name: 'Marlo', arena: 'harbour', special: 'Full Steam', columns: [0, 5, 0, 5, 1, 4, 1, 4, 2, 3] }, 
  wick: { name: 'Wick', arena: 'grove', special: 'Lights Up', columns: [0, 2, 4, 0, 2, 4, 1, 3, 5] }, 
  juno: { name: 'Juno', arena: 'globe', special: 'Figure Eight', columns: [5, 4, 5, 3, 4, 5, 2, 3, 4, 1, 2, 0] }, 
  pip: { name: 'Pip', arena: 'cloud', special: 'Dandelion', columns: [1, 4, 2, 5, 0, 3] }, 
});
export const FIGHTER_IDS = Object.freeze(Object.keys(CAST));
export const fighterOf = (id) => CAST[id] ?? CAST.rosie;


export function rivalFor(arena, mine) {
  const home = FIGHTER_IDS.find((id) => CAST[id].arena === arena) ?? 'marlo';
  return home === mine ? FIGHTER_IDS[(FIGHTER_IDS.indexOf(home) + 1) % FIGHTER_IDS.length] : home;
}
