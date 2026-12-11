








import { WAYS } from './world.js';
import { ROOMS_LAYOUT, ROOM_ART, STAGE_W, STAGE_H, exitDir } from './rooms.js';
import { CUES } from './exitCues.js';


export const ARROWS = Object.freeze({ west: 'left', east: 'right', north: 'up', 'north-left': 'up-left', 'north-right': 'up-right',
  south: 'down', up: 'up', down: 'down' });


export const TAG_BOX = Object.freeze({ w: 190, h: 30 });
const GAP = 8; 
const EDGE = 12; 


export function zoneOnSide(poly, side) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2 / STAGE_W;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2 / STAGE_H;
  const middle = cx > 0.2 && cx < 0.8;
  switch (side) {
    case 'west': return cx <= 0.2;
    case 'east': return cx >= 0.8;
    case 'south': return cy >= 0.82 && middle;
    case 'north': return cy <= 0.6 && middle;
    case 'north-left': return cy <= 0.6 && middle && cx < 0.5;
    case 'north-right': return cy <= 0.6 && middle && cx >= 0.5;
    case 'up': case 'down': return true; 
    default: return false;
  }
}

function mark(w) {
  const poly = ROOMS_LAYOUT[w.from].exits[w.to];
  const c = CUES[w.from][w.to];
  
  const y = c.under === null ? Math.min(Math.max(c.foot - c.h - GAP - TAG_BOX.h / 2, 24), STAGE_H - 24)
    : Math.min(c.foot + c.under + TAG_BOX.h / 2, STAGE_H - 24);
  
  
  const align = c.x < STAGE_W / 3 ? 'start' : c.x > (STAGE_W * 2) / 3 ? 'end' : 'mid';
  const x = align === 'start' ? Math.max(c.x - c.w / 2, EDGE) : align === 'end' ? Math.min(c.x + c.w / 2, STAGE_W - EDGE) : c.x;
  return Object.freeze({ to: w.to, side: w.side, kind: w.kind, dir: zoneOnSide(poly, w.side) ? ARROWS[w.side] : exitDir(poly), x, y, align });
}

const MARKS = Object.freeze(Object.fromEntries(WAYS.map((w) => [`${w.from}>${w.to}`, mark(w)])));


export const markOf = (room, to) => MARKS[`${room}>${to}`] ?? null;


export const marksOf = (room) => WAYS.filter((w) => w.from === room).map((w) => MARKS[`${w.from}>${w.to}`]);



export const tagW = (to) => (ROOM_ART[to].name.replace(/^The /, '').length * 7.5 + 41) / 1.248;



export function tagBox(m) {
  const w = tagW(m.to);
  const l = m.align === 'start' ? m.x : m.align === 'end' ? m.x - w : m.x - w / 2;
  return [l, m.y - TAG_BOX.h / 2, l + w, m.y + TAG_BOX.h / 2];
}










export function dodge(tags, him, clear, top = clear, bottom = STAGE_H - clear) {
  const [hl, ht, hr, hb] = him;
  const mid = (ht + hb) / 2;
  let up = ht - clear;
  let down = hb + clear;
  const ys = tags.map(([, t, , b]) => (t + b) / 2);
  const order = tags.map((_, i) => i).sort((i, j) => Math.abs(ys[i] - mid) - Math.abs(ys[j] - mid)).reverse();
  for (const i of order) {
    const [l, t, r, b] = tags[i];
    const h = b - t;
    if (l >= hr + clear || r <= hl - clear || t >= hb + clear || b <= ht - clear) continue;
    const fitsDown = down + h <= bottom;
    if ((ys[i] > mid && fitsDown) || up - h < top) {
      ys[i] = down + h / 2;
      down += h + clear;
    } else {
      ys[i] = up - h / 2;
      up -= h + clear;
    }
  }
  return ys;
}


export const figureBox = (x, y, k, height) => [x - (height * k * 0.65) / 2, y - height * k, x + (height * k * 0.65) / 2, y];


export function markHit(room, x, y) {
  for (const m of marksOf(room)) {
    const c = CUES[room][m.to];
    const pad = 10; 
    const onCue = x >= c.x - c.w / 2 - pad && x <= c.x + c.w / 2 + pad && y >= c.foot - c.h - pad && y <= c.foot + pad;
    const [l, t, r, b] = tagBox(m);
    if (onCue || (x >= l && x <= r && y >= t && y <= b)) return m.to;
  }
  return null;
}
