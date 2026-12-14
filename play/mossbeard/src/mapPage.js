





import { ROOMS, WAYS, EXITS, START_ROOM } from './world.js';
import { journalPages } from './journal.js';
import { ROOM_ART } from './rooms.js';



export const STEP = Object.freeze({
  west: [-1, 0], east: [1, 0], north: [0, -1], 'north-left': [-0.5, -1], 'north-right': [0.5, -1], south: [0, 1], up: [0, -2], down: [0, 2],
});




const MAP_W = 358;
export const MEDAL_R = 30; 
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



const LETTER = (c) => (c === ' ' ? 4 : c === "'" ? 4 : c === c.toUpperCase() && c !== c.toLowerCase() ? 11 : 8.4);
const widthOf = (line) => [...line].reduce((w, c) => w + LETTER(c), 0) + 4;
const LINE = 16;

const CLEAR = MEDAL_R + 6; 


const ROADS = Object.freeze(WAYS.filter((w) => !WAYS.some((v) => v.from === w.to && v.to === w.from && ROOMS.indexOf(v.from) < ROOMS.indexOf(w.from)))
  .map((w) => Object.freeze({ a: w.from, b: w.to, side: w.side, kind: w.kind })));







const BAND = MEDAL_R + 14;
const OWN = 1.15; 
const SAMPLE = 4;
function direction(dx, dy) {
  const a = (Math.atan2(dy, dx) * 180) / Math.PI; 
  const off = (deg) => Math.abs((((a - deg) % 360) + 540) % 360 - 180);
  const spots = [['below', 90, 0], ['above', -90, 1], ['right', 0, 2], ['left', 180, 2]];
  const [spot, , cost] = spots.reduce((b, s) => (off(s[1]) < off(b[1]) ? s : b));
  const lean = Math.min(...spots.map((s) => off(s[1]))); 
  return { spot, cost: cost + lean / 30 };
}

const near = (b, x, y) => Math.hypot(Math.max(b.x0, Math.min(x, b.x1)) - x, Math.max(b.y0, Math.min(y, b.y1)) - y);
function crosses(a, b, box, pad) {
  let t0 = 0;
  let t1 = 1;
  const dx = b.px - a.px;
  const dy = b.py - a.py;
  for (const [p, q] of [[-dx, a.px - box.x0 + pad], [dx, box.x1 + pad - a.px], [-dy, a.py - box.y0 + pad], [dy, box.y1 + pad - a.py]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
    if (t0 > t1) return false;
  }
  return [t0, t1]; 
}




const PLATE_SHOW = 8;
function onlyOwnRoad(id, box) {
  let under = null;
  for (const r of ROADS) {
    const hit = crosses(PLACES[r.a], PLACES[r.b], box, 3);
    if (!hit) continue;
    if (under || (r.a !== id && r.b !== id)) return null;
    const len = Math.hypot(PLACES[r.b].px - PLACES[r.a].px, PLACES[r.b].py - PLACES[r.a].py);
    if (hit[0] * len - MEDAL_R < PLATE_SHOW || (1 - hit[1]) * len - MEDAL_R < PLATE_SHOW) return null;
    under = `${r.a}-${r.b}`;
  }
  return under;
}


export const mid = (box, c) => Math.hypot((box.x0 + box.x1) / 2 - c.px, (box.y0 + box.y1) / 2 - c.py);

export const underIt = (box, c) => box.y0 >= c.py + MEDAL_R && Math.abs((box.x0 + box.x1) / 2 - c.px) <= 6;

function candidates(id, plate = false) {
  const p = PLACES[id];
  const name = ROOM_ART[id].name;
  const shapes = [[twoLines(name), 0]];
  if (shapes[0][0].length > 1) shapes.push([[name], 0.5]);
  const out = [];
  for (const [lines, extra] of shapes) {
    const w = Math.max(...lines.map(widthOf));
    const h = lines.length * LINE + 2;
    for (let x0 = Math.max(0, Math.ceil(p.px - BAND - w)); x0 + w <= Math.min(MAP_W, p.px + BAND + w); x0 += SAMPLE) {
      for (let y0 = Math.max(0, Math.ceil(p.py - BAND - h)); y0 <= p.py + BAND; y0 += SAMPLE) {
        const box = Object.freeze({ x0, y0, x1: x0 + w, y1: y0 + h });
        const d = near(box, p.px, p.py);
        if (d < CLEAR || d > BAND) continue;
        const onRoad = ROADS.some((r) => crosses(PLACES[r.a], PLACES[r.b], box, 3));
        if (onRoad !== plate) continue;
        const under = plate ? onlyOwnRoad(id, box) : null;
        if (plate && !under) continue;
        if (ROOMS.some((q) => near(box, PLACES[q].px, PLACES[q].py) < CLEAR)) continue;
        
        
        
        if (!underIt(box, p) && ROOMS.some((q) => q !== id && mid(box, PLACES[q]) < mid(box, p) * OWN)) continue;
        
        if (ROOMS.some((q) => { const c = PLACES[q]; return box.x1 > c.px + MEDAL_R - 14 && box.x0 < c.px + MEDAL_R + 2 && box.y1 > c.py - MEDAL_R - 6 && box.y0 < c.py - MEDAL_R + 14; })) continue;
        const { spot, cost } = direction((x0 + box.x1) / 2 - p.px, (y0 + box.y1) / 2 - p.py);
        const anchor = spot === 'left' ? 'end' : spot === 'right' ? 'start' : 'middle';
        const x = anchor === 'end' ? box.x1 - 2 : anchor === 'start' ? x0 + 2 : (x0 + box.x1) / 2;
        out.push({ cost: cost + extra + (d - CLEAR) / 40, label: Object.freeze({ lines: Object.freeze(lines), spot, anchor, x, y: y0 + 13, box, under }) });
      }
    }
  }
  
  const kept = [];
  for (const c of out.sort((a, b) => a.cost - b.cost)) {
    if (kept.length === 12) break;
    if (!kept.some((k) => Math.abs(k.label.box.x0 - c.label.box.x0) + Math.abs(k.label.box.y0 - c.label.box.y0) <= 6 && k.label.lines.length === c.label.lines.length)) kept.push(c);
  }
  return kept;
}

const apart = (a, b) => a.x1 + 4 <= b.x0 || b.x1 + 4 <= a.x0 || a.y1 + 4 <= b.y0 || b.y1 + 4 <= a.y0;

function placeLabels() {
  const options = Object.fromEntries(ROOMS.map((id) => { const clear = candidates(id); return [id, clear.length ? clear : candidates(id, true)]; }));
  const order = [...ROOMS].sort((a, b) => options[a].length - options[b].length); 
  
  const floor = order.map((id, i) => order.slice(i).reduce((s, o) => s + (options[o][0]?.cost ?? Infinity), 0));
  let best = null;
  let bestCost = Infinity;
  const chosen = [];
  (function search(i, cost) {
    if (cost + (floor[i] ?? 0) >= bestCost) return;
    if (i === order.length) { bestCost = cost; best = [...chosen]; return; }
    for (const c of options[order[i]]) {
      if (chosen.some((o) => !apart(o.label.box, c.label.box))) continue;
      chosen.push(c);
      search(i + 1, cost + c.cost);
      chosen.pop();
    }
  })(0, 0);
  if (!best) throw new Error('mapPage: no way to set every name clear of the roads');
  return Object.freeze(Object.fromEntries(order.map((id, i) => [id, best[i].label])));
}


let placed = null;

export function mapLabels() { return (placed ??= placeLabels()); }


export function mapBox() {
  return Object.freeze({ w: MAP_W, h: Math.max(...Object.values(mapLabels()).map((l) => l.box.y1), ...Object.values(PLACES).map((p) => p.py + MEDAL_R)) + 10 });
}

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
