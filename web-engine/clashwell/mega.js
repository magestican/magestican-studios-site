












import { WIDTH, HEIGHT, STONE, STAR, isStar, baseColour } from './well.js';

export const TICKS = 60;
export const PAL_EVERY = 12;
export const STAR_EVERY = 5;
export const JAR_FULL = 5;
export const TWIST_SIGN_TICKS = 3 * TICKS;
export const TWIST_ON_TICKS = 10 * TICKS;
export const FIRST_TWIST_TICKS = 60 * TICKS;
export const TWIST_GAP_TICKS = 40 * TICKS;
export const PARTY_TWIST_GAP_TICKS = 20 * TICKS;
export const TIDE_PIECES = 3;
export const FIREFLIES = 3;


export const ARENAS = Object.freeze([
  Object.freeze({ id: 'cloud', twist: 'breeze' }),
  Object.freeze({ id: 'harbour', twist: 'tide' }),
  Object.freeze({ id: 'grove', twist: 'firefly' }),
  Object.freeze({ id: 'globe', twist: 'shake' }),
  Object.freeze({ id: 'fair', twist: 'wheel' }),
]);
export const ARENA_IDS = Object.freeze(ARENAS.map((a) => a.id));
export const arenaOf = (id) => ARENAS.find((a) => a.id === id) ?? ARENAS[0];

export const nextArena = (lastId) => ARENAS[(ARENA_IDS.indexOf(lastId) + 1) % ARENAS.length].id;




export const arenaBefore = (id) => {
  const i = ARENA_IDS.indexOf(id);
  return ARENAS[((i < 0 ? 0 : i) - 1 + ARENAS.length) % ARENAS.length].id;
};
export const WHEEL_GIFTS = Object.freeze(['pal', 'star', 'rows']);





export function megaPiece(piece, made) {
  if (made % PAL_EVERY === 0) {
    const c = piece.colours[0];
    return { ...piece, shape: 'O', colours: [c, c, c, c], pal: true };
  }
  if (made % STAR_EVERY === 2) {
    const colours = [...piece.colours];
    const i = made % colours.length;
    colours[i] += STAR;
    return { ...piece, colours };
  }
  return piece;
}


export const asPal = (piece) => {
  const c = baseColour(piece.colours[0]);
  return { ...piece, shape: 'O', colours: [c, c, c, c], pal: true };
};


export const asTide = (piece, colour) => ({
  ...piece, pal: false, colours: piece.colours.map((c) => (isStar(c) ? colour + STAR : colour)),
});


export const isParty = (match) => match.round === 2 && match.wins[0] === 1 && match.wins[1] === 1;

export function firstTwistAt(round) {
  return round === 0 ? FIRST_TWIST_TICKS : TWIST_GAP_TICKS;
}


export function luck(match, n) {
  match.luck = (Math.imul(match.luck, 1664525) + 1013904223) | 0;
  return ((match.luck >>> 8) & 0xffff) % n;
}


export const dropBottomRow = (well) => [...well.slice(1).map((r) => [...r]), new Array(WIDTH).fill(0)];


export function stonesToGems(well) {
  let turned = 0;
  const next = well.map((row, y) => row.map((c, x) => {
    if (c !== STONE) return c;
    turned += 1;
    return ((x + y) % 4) + 1;
  }));
  return { well: next, turned };
}


export function lightFireflies(match, well) {
  const next = well.map((r) => [...r]);
  const lit = [];
  for (let i = 0; i < FIREFLIES; i += 1) {
    const plain = [];
    for (let y = 0; y < HEIGHT; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) {
        const c = next[y][x];
        if (c >= 1 && c <= 4) plain.push([x, y]);
      }
    }
    if (!plain.length) break;
    const [x, y] = plain[luck(match, plain.length)];
    next[y][x] += STAR;
    lit.push([x, y]);
  }
  return { well: next, lit };
}


export const starsIn = (steps) => steps.reduce((n, s) => n + (s.stars ?? 0), 0);
