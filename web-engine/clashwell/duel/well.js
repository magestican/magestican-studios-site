







export const WIDTH = 6;
export const HEIGHT = 12;
export const FLAT = 9;
export const AWAKE = 4;


export const STEP_VALUES = Object.freeze([1, 2, 3, 5, 8, 12, 16]);
export const POINTS_PER_FLAT = 3;

export const emptyWell = () => Array.from({ length: WIDTH }, () => []);
export const topOf = (well) => Math.max(...well.map((c) => c.length));
export const toppedOut = (well) => well.some((c) => c.length > HEIGHT);


export const fits = (well, cells) => cells.every(([x, y]) => x >= 0 && x < WIDTH && y >= well[x].length);


export function dropCells(well, cells) {
  const next = well.map((c) => [...c]);
  for (const [x, , colour] of [...cells].sort((a, b) => a[1] - b[1])) next[x].push(colour);
  return next;
}

const KEY = 32;
const SIDES = Object.freeze([[1, 0], [-1, 0], [0, 1], [0, -1]]);


export function groupsOf(well) {
  
  const seen = new Uint8Array(WIDTH * KEY * 2);
  const groups = [];
  for (let x = 0; x < WIDTH; x += 1) {
    for (let y = 0; y < well[x].length; y += 1) {
      const colour = well[x][y];
      if (colour === FLAT || seen[x * KEY + y]) continue;
      const cells = [];
      const open = [[x, y]];
      seen[x * KEY + y] = 1;
      while (open.length) {
        const [a, b] = open.pop();
        cells.push([a, b]);
        for (const [dx, dy] of SIDES) {
          const i = a + dx;
          const j = b + dy;
          if (well[i]?.[j] !== colour || seen[i * KEY + j]) continue;
          seen[i * KEY + j] = 1;
          open.push([i, j]);
        }
      }
      groups.push({ colour, cells });
    }
  }
  return groups;
}

function fullRows(well) {
  const rows = [];
  for (let y = 0; well.every((c) => c.length > y); y += 1) if (well.every((c) => c[y] !== FLAT)) rows.push(y);
  return rows;
}





export function findStep(well, step) {
  const rows = fullRows(well);
  if (step === 1 && !rows.length) return null;
  const cells = [];
  for (const g of groupsOf(well)) {
    if ((step > 1 && g.cells.length >= AWAKE) || g.cells.some(([, y]) => rows.includes(y))) cells.push(...g.cells);
  }
  if (!cells.length) return null;
  const flats = new Map();
  for (const [x, y] of cells) {
    for (const [dx, dy] of SIDES) if (well[x + dx]?.[y + dy] === FLAT) flats.set((x + dx) * KEY + y + dy, [x + dx, y + dy]);
  }
  return { rows, cells, flats: [...flats.values()], points: cells.length * STEP_VALUES[Math.min(step, STEP_VALUES.length) - 1] };
}


export function popStep(well, { cells, flats }) {
  const gone = new Set([...cells, ...flats].map(([x, y]) => x * KEY + y));
  return well.map((c, x) => c.filter((_, y) => !gone.has(x * KEY + y)));
}


export function completesRow(well, cells) {
  const added = [0, 0, 0, 0, 0, 0];
  for (const [x] of cells) added[x] += 1;
  for (const [x] of cells) {
    for (let y = well[x].length; y < well[x].length + added[x]; y += 1) {
      let full = true;
      for (let i = 0; i < WIDTH && full; i += 1) full = well[i].length + added[i] > y && well[i][y] !== FLAT;
      if (full) return true;
    }
  }
  return false;
}


export function settleAll(start) {
  let well = start;
  let points = 0;
  let steps = 0;
  for (let found = findStep(well, 1); found; found = findStep(well, steps + 1)) {
    points += found.points;
    steps += 1;
    well = popStep(well, found);
  }
  return { well, points, steps };
}


export function dropFlats(well, count, columns) {
  const next = well.map((c) => [...c]);
  for (let i = 0; i < count; i += 1) next[columns[i % columns.length]].push(FLAT);
  return next;
}
