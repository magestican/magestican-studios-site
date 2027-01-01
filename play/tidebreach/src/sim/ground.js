




import { isqrt, clamp } from '../../../../web-engine/rts/fixed.js';
import { FIELD_W, FIELD_H, FORWARD_DROP } from './data.js';

const CELL = 5000;
const COLS = FIELD_W / CELL;
const ROWS = FIELD_H / CELL;
const SHORE = 7000; 
const ROCK = 5000; 
const OPEN = 1;
const near = (ax, ay, bx, by, r) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= r * r;

export const cellOf = (x, y) => clamp(Math.trunc(y / CELL), 0, ROWS - 1) * COLS + clamp(Math.trunc(x / CELL), 0, COLS - 1);
const midX = (c) => (c % COLS) * CELL + CELL / 2;
const midY = (c) => Math.trunc(c / COLS) * CELL + CELL / 2;


export function placeDeep(rng, beacons, landing, most = 3) {
  const groups = [];
  
  const drop = landing[1].y + FORWARD_DROP;
  const clearOf = (x, y, r) => Math.abs(y - drop) > r + 20000 && Math.abs(FIELD_H - y - drop) > r + 20000 && beacons.every((b) => !near(x, y, b.x, b.y, r + 36000)) && landing.every((l) => !near(x, y, l.x, l.y, r + 110000));
  for (let tries = 0; tries < 60 && groups.length < most; tries += 1) {
    const cx = rng.range(0, FIELD_W);
    const cy = rng.range(215000, FIELD_H / 2);
    const group = [];
    for (let i = 0; i < 6; i += 1) {
      const p = { x: cx + rng.range(-30000, 30000), y: cy + rng.range(-19000, 19000), r: rng.range(8000, 19000) };
      const q = { x: FIELD_W - p.x, y: FIELD_H - p.y, r: p.r };
      if (clearOf(p.x, p.y, p.r) && clearOf(q.x, q.y, q.r)) group.push(p, q);
    }
    if (group.length >= 6) groups.push(group);
  }
  
  const kept = [];
  for (const g of groups) {
    const all = [...kept.flat(), ...g];
    const nav = chart(all, [], beacons[0]);
    if ([...beacons, ...landing].every((p) => nav.cost[cellOf(p.x, p.y)] === OPEN)) kept.push(g);
  }
  return kept.flat();
}

export const inDeep = (deep, x, y, more = 0) => deep.some((p) => near(x, y, p.x, p.y, p.r + more));


export function chart(deep, rocks, from) {
  const cost = new Uint8Array(COLS * ROWS).fill(OPEN);
  for (let c = 0; c < cost.length; c += 1) {
    const x = midX(c);
    const y = midY(c);
    if (inDeep(deep, x, y, 2500)) cost[c] = 0;
    else if (inDeep(deep, x, y, SHORE)) cost[c] = 8;
  }
  
  const seen = new Uint8Array(cost.length);
  const queue = [cellOf(from.x, from.y)];
  seen[queue[0]] = 1;
  for (let i = 0; i < queue.length; i += 1) around(queue[i], (n, straight) => { if (straight && !seen[n] && cost[n] === OPEN) { seen[n] = 1; queue.push(n); } });
  const dry = new Int32Array(cost.length).fill(-1);
  for (const c of queue) dry[c] = c;
  const shore = [...queue];
  for (let i = 0; i < shore.length; i += 1) around(shore[i], (n, straight) => { if (straight && dry[n] < 0) { dry[n] = dry[shore[i]]; shore.push(n); } });
  for (let c = 0; c < cost.length; c += 1) if (cost[c] === OPEN && !seen[c]) cost[c] = 8;
  for (const k of rocks) {
    for (let c = 0; c < cost.length; c += 1) if (cost[c] === OPEN && near(midX(c), midY(c), k.x, k.y, k.r + ROCK)) cost[c] = 3;
  }
  return { cost, dry };
}

function around(c, visit) {
  const col = c % COLS;
  const row = Math.trunc(c / COLS);
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if ((!dx && !dy) || col + dx < 0 || col + dx >= COLS || row + dy < 0 || row + dy >= ROWS) continue;
      visit(c + dy * COLS + dx, !dx || !dy);
    }
  }
}


export function dryPlace(nav, x, y) {
  const c = cellOf(x, y);
  const d = nav.dry[c];
  return d === c || d < 0 ? { x, y } : { x: midX(d), y: midY(d) };
}


export function openWay(nav, ax, ay, bx, by) {
  const n = Math.trunc(isqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)) / 2000) + 1;
  for (let i = 0; i <= n; i += 1) {
    const v = nav.cost[cellOf(ax + Math.trunc(((bx - ax) * i) / n), ay + Math.trunc(((by - ay) * i) / n))];
    if (v === OPEN) continue;
    if (v !== 3 || (i * 2000 > 12000 && (n - i) * 2000 > 12000)) return false;
  }
  return true;
}


const best = new Int32Array(COLS * ROWS);
const came = new Int32Array(COLS * ROWS);


export function route(nav, ax, ay, bx, by) {
  const end = { x: bx, y: by };
  if (openWay(nav, ax, ay, bx, by)) return [end];
  const start = cellOf(ax, ay);
  const goal = cellOf(bx, by);
  best.fill(0x7fffffff);
  const guess = (c) => {
    const dx = Math.abs((c % COLS) - (goal % COLS));
    const dy = Math.abs(Math.trunc(c / COLS) - Math.trunc(goal / COLS));
    return 10 * Math.max(dx, dy) + 4 * Math.min(dx, dy);
  };
  
  const heap = [];
  const push = (v) => {
    let i = heap.push(v) - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p] <= heap[i]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
  };
  const pop = () => {
    const top = heap[0];
    const tail = heap.pop();
    if (heap.length) {
      heap[0] = tail;
      for (let i = 0; ;) {
        let m = i;
        for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k] < heap[m]) m = k;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const SIZE = COLS * ROWS;
  best[start] = 0;
  came[start] = -1;
  push(guess(start) * SIZE + start);
  while (heap.length) {
    const top = pop();
    const c = top % SIZE;
    if (c === goal) break;
    if (Math.trunc(top / SIZE) > best[c] + guess(c)) continue; 
    around(c, (n, straight) => {
      if (!nav.cost[n]) return;
      const g = best[c] + (straight ? 10 : 14) * nav.cost[n];
      if (g < best[n]) { best[n] = g; came[n] = c; push((g + guess(n)) * SIZE + n); }
    });
  }
  if (best[goal] === 0x7fffffff) return [end];
  const cells = [];
  for (let c = goal; c !== start && c >= 0; c = came[c]) cells.push(c);
  cells.reverse();
  
  const way = [];
  let x = ax;
  let y = ay;
  let i = 0;
  while (i < cells.length - 1) {
    let j = cells.length - 1;
    while (j > i && !openWay(nav, x, y, midX(cells[j]), midY(cells[j]))) j -= 1;
    if (j >= cells.length - 1) break;
    x = midX(cells[j]);
    y = midY(cells[j]);
    way.push({ x, y });
    i = j + 1;
  }
  way.push(end);
  return way;
}
