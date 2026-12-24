


const hash = (id, k) => { let x = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b); x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const two = (v) => Math.round(v * 1000) / 1000;

const LIKES = { 
  minim: ['garden', 'brood', 'queen', 'ride'],
  media: ['fetch', 'fetch', 'scout', 'dig', 'clean'],
  minor: ['guard', 'guard', 'dig', 'clean'],
  major: ['guard'],
};
export const character = (id, caste) => ({
  pace: two(0.86 + 0.28 * hash(id, 0)), patience: two(0.6 + 0.9 * hash(id, 1)), bold: two(hash(id, 2)),
  likes: LIKES[caste][Math.floor(hash(id, 3) * LIKES[caste].length)], side: hash(id, 4) < 0.5 ? -1 : 1,
});



export function special(a) {
  const { pace, patience, bold, likes } = a.who, out = [];
  const say = (id, much) => { if (much > 0.45) out.push([id, much]); };
  say('sheFast', (pace - 1) / 0.14); say('sheSlow', (1 - pace) / 0.14);
  say('sheRests', (patience - 1.05) / 0.45); say('sheBusy', (1.05 - patience) / 0.45);
  if (a.caste === 'media') say('sheBold', (bold - 0.5) / 0.5);
  out.push([{ garden: 'sheGarden', brood: 'sheBrood', queen: 'sheQueen', ride: 'sheRide', fetch: 'sheFetch', scout: 'sheScout', dig: 'sheDig', clean: 'sheClean', guard: 'sheGuard' }[likes], 0.7]);
  return out.sort((p, q) => q[1] - p[1]).map(([id]) => id);
}

export const pack = ({ pace, patience, bold, likes, side }) => [pace, patience, bold, likes, side];

export function unpack(saved, id, caste) {
  const own = character(id, caste);
  if (!Array.isArray(saved)) return own;
  const [pace, patience, bold, likes, side] = saved, num = (v, a, b, d) => (Number.isFinite(v) && v >= a && v <= b ? v : d);
  return { pace: num(pace, 0.8, 1.2, own.pace), patience: num(patience, 0.5, 1.6, own.patience), bold: num(bold, 0, 1, own.bold), likes: LIKES[caste].includes(likes) ? likes : own.likes, side: side === 1 || side === -1 ? side : own.side };
}
