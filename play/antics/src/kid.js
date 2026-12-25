




export const REACH = 44;
const CALM = 500; 
const LOST = 12; 
const HOMEWARD = 30; 


export function oneCare(need, was = {}) {
  const order = ['mist', 'brush', 'module'], one = order.find((k) => was[k] && need[k]) ?? order.find((k) => need[k]);
  return Object.fromEntries(order.map((k) => [k, k === one]));
}


export const signs = ({ given, delivered, asked = false }) => ({ menu: given > 0, watch: given > 0 && delivered > 0, album: given > 0 && !!asked });
export const lost = (away, quiet) => away && quiet > LOST;

export const turnedAway = (yaw) => Math.abs(Math.sin(yaw / 2)) > 0.15;


export const homeward = ({ far, yaw, quiet, asked }) => far && turnedAway(yaw) && !!asked && quiet > HOMEWARD;


export const leftAlone = ({ far, quiet, asked }) => !far && !!asked && quiet > HOMEWARD;


export function roomAt(home, rooms, at) {
  if (at?.zone !== 'nest') return null;
  return rooms.map((id) => home.room(id)).find((r) => Math.abs(at.x - r.x) < r.hw + 1 && at.y > r.y - 1.5 && at.y < r.y + r.h + 1) ?? null;
}



export function tapMeans({ given, care, room, ant, elsewhere, drumming, inRoom }) {
  if (!given) return 'leaf';
  if (care.mist && room?.kind === 'garden') return 'mist';
  if (care.brush && room?.kind === 'waste') return 'brush';
  if (drumming) return 'knock';
  if (elsewhere) return 'tank';
  if (ant) return 'ride';
  return room && !inRoom ? 'room' : 'knock';
}

export const drums = (flew, now) => now - flew < CALM;

export const astray = ({ given, mode, far, yaw }) => given > 0 && (mode === 'ride' || mode === 'join' || (mode === 'home' && (!far || turnedAway(yaw))));
