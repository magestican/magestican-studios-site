

export const ARENA_IDS = Object.freeze(['cloud', 'harbour', 'grove', 'globe', 'fair']);


export const nextArena = (lastId) => ARENA_IDS[(ARENA_IDS.indexOf(lastId) + 1) % ARENA_IDS.length];





export const arenaBefore = (id) => ARENA_IDS[(Math.max(0, ARENA_IDS.indexOf(id)) - 1 + ARENA_IDS.length) % ARENA_IDS.length];
