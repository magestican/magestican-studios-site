






import { LIFT } from '../../../web-engine/horror/lift.js';


const SHUT = new Set(['idle', 'clear', 'held']);

const ON_ITS_WAY = new Set(['held', 'riding', 'settling', 'arriving']);

export const LOST_FOR = 2.5;





export function rideTold(ride, level, phase, toLevel) {
  const goes = phase === 'riding' || phase === 'arriving';
  const other = !!toLevel && toLevel !== level;
  if (goes && other) return { level: toLevel - 1, ride: { ...ride, phase: 'held', t: LIFT.settle, door: 0, sealed: true } };
  
  if (goes || other) return null;
  
  
  
  if ((phase !== 'boarding' && phase !== 'opening') || !SHUT.has(ride.phase)) return null;
  return { level, ride: { ...ride, phase: 'opening', t: 0, door: 0, rise: 0, sealed: false, outFor: 0 } };
}


export const toldToShut = (hostPhase) => hostPhase === 'closing' || hostPhase === 'held';


export function deckDue(c, level, ridePhase, lostFor, first) {
  if (!c || c.phase !== 'deck' || !c.level || c.level === level || ON_ITS_WAY.has(ridePhase)) return false;
  return first || lostFor >= LOST_FOR;
}
