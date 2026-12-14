





import { ROOMS, WAYS, EXITS, START_ROOM } from './world.js';
import { journalPages } from './journal.js';



export const STEP = Object.freeze({
  west: [-1, 0], east: [1, 0], north: [0, -1], 'north-left': [-0.5, -1], 'north-right': [0.5, -1], south: [0, 1], up: [0, -2], down: [0, 2],
});




const MAP_W = 358;
export const MEDAL_R = 30; 
export const LABEL_BOX = Object.freeze({ w: 112, h: 36 }); 
const PITCH = Object.freeze({ x: 117, y: 104 });

function layout() {
  const grid = { [START_ROOM]: [0, 0] };
  const q = [START_ROOM];
  while (q.length) {
    const r = q.shift();
    for (const w of WAYS.filter((v) => v.from === r && !(v.to in grid))) {
      const [sx, sy] = STEP[w.side];
      grid[w.to] = [grid[r][0] + sx, grid[r][1] + sy];
      q.push(w.to);
    }
  }
  const minX = Math.min(...Object.values(grid).map((g) => g[0]));
  const minY = Math.min(...Object.values(grid).map((g) => g[1]));
  const maxX = Math.max(...Object.values(grid).map((g) => g[0]));
  const left = (MAP_W - (maxX - minX) * PITCH.x) / 2; 
  const top = MEDAL_R + 10;
  return Object.freeze(Object.fromEntries(ROOMS.filter((r) => r in grid).map((r) => [r, Object.freeze({
    x: grid[r][0], y: grid[r][1], px: left + (grid[r][0] - minX) * PITCH.x, py: top + (grid[r][1] - minY) * PITCH.y,
  })])));
}


export const PLACES = layout();

export const MAP_BOX = Object.freeze({ w: MAP_W, h: Math.max(...Object.values(PLACES).map((p) => p.py)) + MEDAL_R + LABEL_BOX.h + 10 });


const ROADS = Object.freeze(WAYS.filter((w) => !WAYS.some((v) => v.from === w.to && v.to === w.from && ROOMS.indexOf(v.from) < ROOMS.indexOf(w.from)))
  .map((w) => Object.freeze({ a: w.from, b: w.to, side: w.side, kind: w.kind })));

const locks = (a, b) => EXITS.filter((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a)).map((e) => e.needs).filter(Boolean);


export function mapOf(s) {
  const been = s.seen || [s.room];
  
  const todo = (room) => been.includes(room) && journalPages({ ...s, room }).here.length > 0;
  return {
    places: ROOMS.map((id) => ({ id, ...PLACES[id], here: id === s.room, been: been.includes(id), todo: todo(id) })),
    roads: ROADS.map((r) => ({ ...r, open: locks(r.a, r.b).every((n) => s.flags.includes(n)) })),
  };
}


export function twoLines(name) {
  if (name.length <= 12 || !name.includes(' ')) return [name];
  const cuts = [...name].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0);
  const cut = cuts.reduce((best, i) => (Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best));
  return [name.slice(0, cut), name.slice(cut + 1)];
}
