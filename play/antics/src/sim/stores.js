










import { heapAt, larderAt, roomId } from './home.js';
import { clamp } from './moves.js';
import { gardenRooms } from './places.js';

export const MOST = { leaf: 40, waste: 60, earth: 20, brood: 16 };
export const LARDER = roomId(0, 0, 'b'); 


export const stores = (c) => ({
  leaf: { has: c.store, most: MOST.leaf },
  garden: { has: c.garden, most: gardenRooms(c).reduce((n, r) => n + r.cap, 0) },
  waste: { has: c.waste, most: MOST.waste },
  earth: { has: Math.max(0, ...Object.values(c.heaps)), most: MOST.earth },
  brood: { has: c.brood.length, most: MOST.brood },
});


export const heapIn = (c, r) => (r.kind === 'waste' ? c.waste > 1 && heapAt(r) : r.id === LARDER && c.store > 1 && larderAt(r)) || null;


export function stack(c, kind = 'bramble') {
  const n = Math.ceil(c.store - 1e-9);
  while (c.larder.length < n) c.larder.push(kind);
  c.larder.length = n;
}

export function stow(c, kind, worth) { c.store = Math.min(MOST.leaf, c.store + worth); stack(c, kind); }

const HALF = 6; 
export const haste = (c) => (c.store + 0.5) / (c.store + HALF);


export function fit(c) {
  c.store = clamp(c.store, 0, MOST.leaf); c.waste = clamp(c.waste, 0, MOST.waste);
  for (const id of Object.keys(c.heaps)) c.heaps[id] = Math.min(MOST.earth, c.heaps[id]);
  stack(c);
}
