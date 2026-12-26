


export const COLOURS = 4;


const CELLS = {
  pair: [[0, 0], [0, 1]],
  three: [[0, -1], [0, 0], [0, 1]],
  ell: [[1, 0], [0, 0], [0, 1]],
};
export const SHAPES = Object.freeze(Object.keys(CELLS));


export function draw(state) {
  const s = (state + 0x6D2B79F5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [s, (t ^ (t >>> 14)) >>> 0];
}


export function nextPiece(start) {
  let state = start;
  let v;
  const roll = (n) => { [state, v] = draw(state); return v % n; };
  const shape = SHAPES[roll(SHAPES.length)];
  const a = 1 + roll(COLOURS);
  const b = 1 + roll(COLOURS);
  const n = CELLS[shape].length;
  const cut = 1 + roll(n - 1);
  return [state, { shape, colours: Array.from({ length: n }, (_, i) => (i < cut ? a : b)), rot: 0, x: 0, y: 0 }];
}

const TURNS = [([x, y]) => [x, y], ([x, y]) => [y, -x], ([x, y]) => [-x, -y], ([x, y]) => [-y, x]];


export const cellsOf = (piece) => CELLS[piece.shape].map((cell, i) => {
  const [dx, dy] = TURNS[piece.rot & 3](cell);
  return [piece.x + dx, piece.y + dy, piece.colours[i]];
});

export const rotated = (piece, dir) => ({ ...piece, rot: (piece.rot + dir + 4) & 3 });
