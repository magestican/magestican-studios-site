




export const LEAFCUTTER = {
  id: 'atta-cephalotes',
  castes: {
    minim: { scale: 0.42, speed: 1.7 }, 
    media: { scale: 1.0, speed: 2.8 }, 
    minor: { scale: 0.68, speed: 3.0 }, 
    major: { scale: 1.7, speed: 1.9 }, 
  },
  
  hatch: [
    { from: 0, minim: 0.5, media: 0.5, minor: 0, major: 0 },
    { from: 30, minim: 0.45, media: 0.4, minor: 0.15, major: 0 },
    { from: 50, minim: 0.44, media: 0.4, minor: 0.12, major: 0.04 },
  ],
  
  
  
  
  
  start: { minim: 9, media: 15, garden: 26, rooms: ['a', 'b'], brood: [[0.78, 95], [0.66, 170], [0.58, 260], [0.5, 330], [0.42, 420], [0.36, 500], [0.2, 700], [0.05, 900]] },
  
  
  family: { full: 4, more: 8 },
  laden: 0.5, 
  ladenDown: 0.75, 
  
  
  
  lay: { first: 40, from: 24, double: 3, slow: 28 * 3600 },
  hurry: 0.02, 
  broodSpan: { min: 240, waits: 6, max: 10 * 86400 }, 
  stages: { egg: 0.33, larva: 0.42, pupa: 0.25 }, 
  larvaCost: 2, 
  upkeep: 0.6 / 86400, 
  gardenPerGardener: 0.012, 
  young: { garden: 60, times: 3 }, 
  tripSeconds: 80, 
  wastePerPiece: 0.12,
};

export const DIG = {
  first: 240, max: 7200, crowded: 0.8, garden: 0.6,
  way: { first: 420, max: 8 * 3600, rest: 30 }, 
  most: 5, bite: 4, trip: 35, 
  heap: 2, 
}; 
export const WASTE_ROOM_AT = 32; 
export const BUSH = { x: -15, y: -3.2, first: 900, every: 3 * 3600 }; 
export const MOST_LEAVES = 400; 



export const LEAVES = {
  bramble: { pieces: 24, like: 1, size: 3.0 },
  rose: { pieces: 20, like: 1, size: 2.6 },
  oak: { pieces: 30, like: 0.8, size: 3.4 },
  petal: { pieces: 16, like: 1.2, size: 2.6 },
  mint: { pieces: 18, like: 0, size: 2.4 },
  orange: { pieces: 18, like: 1.2, size: 2.4 }, 
};

export const leafy = (kind) => kind !== 'petal' && kind !== 'orange';
