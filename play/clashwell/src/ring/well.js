








import { WIDTH, HEIGHT, FLAT, AWAKE } from '../../../../web-engine/clashwell/duel/well.js';
import { cellsOf } from '../../../../web-engine/clashwell/duel/pieces.js';
import { landing } from '../../../../web-engine/clashwell/duel/match.js';
import { down, kept, lit, mix, shade, sheen } from './light.js';

const INK = '#1d1533';
const TAU = Math.PI * 2;
export const COLOUR = Object.freeze({
  1: ['#ff4d6d', '#ffb3c1', '#c9254a'], 2: ['#2f9bff', '#b5dcff', '#1468c4'], 3: ['#2ecc71', '#bdf5d2', '#178a48'], 4: ['#ffc928', '#fff0b0', '#d18f00'],
  [FLAT]: ['#8d86a5', '#b9b3cc', '#5f5878'],
});
const FALL_PER_TICK = 0.028;

const DROP_PER_TICK = 0.12;


export function cellsThatFell(before, now) {
  if (before.well === now.well) return null;
  const from = new Map();
  
  if (before.piece && now.well.some((c, x) => c.length > before.well[x].length)) {
    const placed = cellsOf(before.piece).sort((a, b) => a[1] - b[1]);
    const height = before.well.map((c) => c.length);
    for (const [x, y] of placed) { if (y > height[x]) from.set(`${x},${height[x]}`, y - height[x]); height[x] += 1; }
    return from.size ? from : null;
  }
  
  if (before.lit) {
    const gone = new Set([...before.lit.cells, ...before.lit.flats].map(([x, y]) => `${x},${y}`));
    before.well.forEach((column, x) => {
      let y = 0;
      column.forEach((_, was) => {
        if (gone.has(`${x},${was}`)) return;
        if (was !== y) from.set(`${x},${y}`, was - y);
        y += 1;
      });
    });
    return from.size ? from : null;
  }
  
  now.well.forEach((column, x) => {
    for (let y = before.well[x].length; y < column.length; y += 1) from.set(`${x},${y}`, HEIGHT + 1 - before.well[x].length);
  });
  return from.size ? from : null;
}


export function createWatch({ reduced = false } = {}) {
  let before = null;
  const seen = { falling: null, age: 0, rate: FALL_PER_TICK, piece: null };
  return {
    seen,
    reset() { before = null; Object.assign(seen, { falling: null, age: 0, piece: null }); },
    tick(player) {
      if (before && !reduced) {
        
        const fell = player.dealt >= before.dealt ? cellsThatFell(before, player) : null;
        if (before.well !== player.well) Object.assign(seen, { falling: fell, age: 0, rate: before.piece ? DROP_PER_TICK : FALL_PER_TICK });
      }
      if (seen.falling) {
        seen.age += 1;
        const most = Math.max(...seen.falling.values());
        if (seen.rate * seen.age ** 2 >= most) seen.falling = null;
      }
      if (!player.piece) seen.piece = null;
      else {
        const cells = cellsOf(player.piece);
        const fresh = !seen.piece || seen.piece.dealt !== player.dealt || reduced;
        seen.piece = {
          dealt: player.dealt,
          cells: cells.map(([x, y, v], i) => (fresh ? [x, y, v] : [seen.piece.cells[i][0] + (x - seen.piece.cells[i][0]) * 0.42, seen.piece.cells[i][1] + (y - seen.piece.cells[i][1]) * 0.3, v])),
        };
      }
      before = { well: player.well, piece: player.piece, lit: player.lit, dealt: player.dealt };
    },
    
    lift(x, y) {
      const h = seen.falling?.get(`${x},${y}`);
      return h ? Math.max(0, h - seen.rate * seen.age ** 2) : 0;
    },
  };
}


function bodies(well, lift) {
  const seen = new Set();
  const out = [];
  well.forEach((column, x) => column.forEach((v, y) => {
    if (seen.has(x * 32 + y)) return;
    const h = lift(x, y);
    const cells = [];
    const open = [[x, y]];
    seen.add(x * 32 + y);
    while (open.length) {
      const [a, b] = open.pop();
      cells.push([a, b]);
      if (v === FLAT) continue;
      for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
        if (well[i]?.[j] !== v || seen.has(i * 32 + j) || Math.abs(lift(i, j) - h) > 0.01) continue;
        seen.add(i * 32 + j);
        open.push([i, j]);
      }
    }
    out.push({ v, cells, h });
  }));
  return out;
}

function face(g, X, Y, c, awake) {
  g.fillStyle = INK;
  for (const e of [-1, 1]) {
    g.beginPath();
    if (awake) g.ellipse(X + e * c * 0.24, Y, c * 0.105, c * 0.16, 0, 0, TAU); else g.ellipse(X + e * c * 0.17, Y, c * 0.1, c * 0.03, 0, 0, TAU);
    g.fill();
  }
  if (!awake) return;
  g.fillStyle = '#fff';
  for (const e of [-1, 1]) { g.beginPath(); g.arc(X + e * c * 0.24 + c * 0.03, Y - c * 0.06, c * 0.04, 0, TAU); g.fill(); }
  g.lineWidth = c * 0.06; g.strokeStyle = INK; g.beginPath(); g.arc(X, Y + c * 0.12, c * 0.12, 0.2, 2.9); g.stroke();
}



const GLASS = Object.fromEntries(Object.entries(COLOUR).map(([v, [main, , dark]]) => [v, Number(v) === FLAT
  ? [[0, lit(main, 0.2)], [0.5, main], [1, shade(main, 0.3)]]
  : [[0, lit(main, 0.4)], [0.3, main], [0.74, mix(main, dark, 0.8)], [0.9, main], [1, lit(main, 0.45)]]]));
const RIM = Object.fromEntries(Object.entries(COLOUR).map(([v, [main]]) => [v, Number(v) === FLAT
  ? [[0, lit(main, 0.45)], [1, shade(main, 0.35)]] : [[0, lit(main, 0.85)], [0.45, lit(main, 0.2)], [0.8, shade(main, 0.4)], [1, lit(main, 0.6)]]]));


function shapeOf(cells, at, px, py, c, pad, round) {
  const shape = new Path2D();
  for (const [a, b] of cells) {
    shape.roundRect(px(a) + pad, py(b) + pad, c - pad * 2, c - pad * 2, round);
    if (at(a + 1, b)) shape.rect(px(a) + c * 0.5, py(b) + pad, c, c - pad * 2);
    if (at(a, b + 1)) shape.rect(px(a) + pad, py(b) - c * 0.5, c - pad * 2, c);
    if (at(a + 1, b) && at(a, b + 1) && at(a + 1, b + 1)) shape.rect(px(a) + c / 2, py(b) - c / 2, c, c);
  }
  return shape;
}


function drawBody(g, { v, cells, h }, { x, y, c }) {
  const [main, , dark] = COLOUR[v];
  const has = new Set(cells.map(([a, b]) => a * 32 + b));
  const at = (a, b) => has.has(a * 32 + b);
  const px = (a) => x + a * c;
  const py = (b) => y + (HEIGHT - 1 - b - h) * c;
  const shape = shapeOf(cells, at, px, py, c, c * 0.05, c * 0.36);
  const awake = v !== FLAT && cells.length >= AWAKE;
  const rows = cells.map((k) => k[1]);
  const top = py(Math.max(...rows)); const foot = py(Math.min(...rows)) + c;
  g.lineJoin = 'round';
  if (awake && c > 16) for (const [w, alpha] of [[0.56, 0.3], [0.36, 0.55]]) { g.globalAlpha = alpha; g.lineWidth = c * w; g.strokeStyle = lit(main, 0.2); g.stroke(shape); g.globalAlpha = 1; }
  g.lineWidth = Math.max(1.5, c * 0.16); g.strokeStyle = INK; g.stroke(shape);
  if (c <= 16) { g.fillStyle = down(g, top, foot, GLASS[v]); g.fill(shape); return null; }
  g.fillStyle = down(g, top, foot, RIM[v]); g.fill(shape);
  g.fillStyle = down(g, top, foot, GLASS[v]); g.fill(shapeOf(cells, at, px, py, c, c * 0.105, c * 0.31));
  
  for (const [a, b] of cells) {
    if (at(a, b + 1) || (at(a - 1, b) && !at(a - 1, b + 1))) continue;
    let n = 1;
    while (at(a + n, b) && !at(a + n, b + 1)) n += 1;
    sheen(g, px(a) + c * 0.17, py(b) + c * 0.12, c * (n - 0.34), c * 0.27, v === FLAT ? 0.28 : 0.95);
    if (v !== FLAT) { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(px(a + n - 1) + c * 0.78, py(b) + c * 0.47, c * 0.045, 0, TAU); g.fill(); }
  }
  if (v === FLAT) { g.lineWidth = c * 0.05; g.strokeStyle = dark; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(px(cells[0][0]) + c * (0.5 + e * 0.1), py(cells[0][1]) + c * 0.55); g.lineTo(px(cells[0][0]) + c * (0.5 + e * 0.27), py(cells[0][1]) + c * 0.55); g.stroke(); } return null; }
  const mx = cells.reduce((n, k) => n + k[0], 0) / cells.length;
  const my = cells.reduce((n, k) => n + k[1], 0) / cells.length;
  const [a, b] = cells.reduce((m, k) => (Math.hypot(k[0] - mx, k[1] - my) < Math.hypot(m[0] - mx, m[1] - my) ? k : m));
  face(g, px(a) + c / 2, py(b) + c * 0.58, c, awake);
  const xs = cells.map((k) => k[0]);
  return awake ? { shape, top, foot, left: px(Math.min(...xs)), right: px(Math.max(...xs)) + c } : null;
}

const GLINT_EVERY = 260;
const GLINT_TICKS = 70;

function glint(g, awake, c, t) {
  if (!awake?.length) return;
  const q = (t % GLINT_EVERY) / GLINT_TICKS;
  if (q >= 1) return;
  const b = awake[Math.floor(t / GLINT_EVERY) % awake.length];
  const w = c * 0.7;
  const slant = (b.foot - b.top) * 0.35;
  g.save(); g.clip(b.shape);
  g.transform(1, 0, -0.35, 1, b.left - w + (b.right - b.left + w + slant) * q, b.top);
  const l = g.createLinearGradient(0, 0, w, 0);
  l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,.5)'); l.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = l; g.fillRect(0, 0, w, b.foot - b.top);
  g.restore();
}


function frame(g, b, edge, ground) {
  const [X, Y, W, H] = [b.x - 5, b.y - 5, b.w + 10, b.h + 10];
  const line = b.cell >= 20 ? 4 : 3;
  g.fillStyle = ground; g.beginPath(); g.roundRect(X, Y, W, H, 10); g.fill();
  g.save(); g.clip();
  g.fillStyle = down(g, Y, Y + H, [[0, 'rgba(150,130,255,.2)'], [0.3, 'rgba(120,100,230,.05)'], [1, 'rgba(6,2,24,.35)']]); g.fillRect(X, Y, W, H);
  
  g.fillStyle = 'rgba(255,255,255,.035)';
  for (const [from, wide] of [[0.32, 0.34], [0.8, 0.1]]) { g.beginPath(); g.moveTo(X + W * from, Y); g.lineTo(X + W * (from + wide), Y); g.lineTo(X, Y + W * (from + wide) * 1.6); g.lineTo(X, Y + W * from * 1.6); g.closePath(); g.fill(); }
  g.restore();
  g.beginPath(); g.roundRect(X, Y, W, H, 10); g.lineWidth = line + 2.5; g.strokeStyle = INK; g.stroke();
  g.lineWidth = line; g.strokeStyle = down(g, Y, Y + H, [[0, lit(edge, 0.75)], [0.18, edge], [0.8, shade(edge, 0.35)], [1, lit(edge, 0.25)]]); g.stroke();
}


export function drawCells(g, cells, { x, y, c, ghost = false }) {
  const X = (a) => x + (a + 0.5) * c;
  const Y = (b) => y + (HEIGHT - 0.5 - b) * c;
  const parts = [...new Set(cells.map((k) => k[2]))].map((v) => ({ v, cells: cells.filter((k) => k[2] === v) }));
  g.lineCap = g.lineJoin = 'round';
  const trace = (list) => { g.beginPath(); for (const [a, b] of list) { g.moveTo(X(a), Y(b)); g.lineTo(X(a) + 0.01, Y(b)); } for (let i = 1; i < list.length; i += 1) { g.moveTo(X(list[i - 1][0]), Y(list[i - 1][1])); g.lineTo(X(list[i][0]), Y(list[i][1])); } g.stroke(); };
  if (ghost) {
    for (const [a, b, v] of cells) { g.globalAlpha = 0.8; g.lineWidth = c * 0.09; g.strokeStyle = COLOUR[v][0]; g.beginPath(); g.roundRect(X(a) - c * 0.38, Y(b) - c * 0.38, c * 0.76, c * 0.76, c * 0.3); g.stroke(); g.globalAlpha = 0.14; g.fillStyle = COLOUR[v][0]; g.fill(); g.globalAlpha = 1; }
    return;
  }
  for (const [w, colour] of [[1.18, '#ffffff'], [1.04, INK]]) for (const p of parts) { g.lineWidth = c * w; g.strokeStyle = colour; trace(p.cells); }
  for (const p of parts) {
    const bs = p.cells.map((k) => k[1]);
    const top = Y(Math.max(...bs)) - c * 0.45; const foot = Y(Math.min(...bs)) + c * 0.45;
    g.lineWidth = c * 0.9; g.strokeStyle = down(g, top, foot, RIM[p.v]); trace(p.cells);
    g.lineWidth = c * 0.79; g.strokeStyle = down(g, top, foot, GLASS[p.v]); trace(p.cells);
    
    const tops = p.cells.filter(([a, b]) => !p.cells.some(([i, j]) => j > b + 0.5 && Math.abs(i - a) < 0.5)).sort((m, n) => m[0] - n[0]);
    let run = null;
    for (const [a, b] of [...tops, [Infinity, 0]]) {
      if (run && Math.abs(b - run.b) < 0.3 && a - run.to < 1.3) { run.to = a; continue; }
      if (run) sheen(g, X(run.from) - c * 0.33, Y(run.b) - c * 0.37, c * (run.to - run.from + 0.66), c * 0.27, 0.95);
      run = { from: a, to: a, b };
    }
    if (c > 16) for (const [a, b] of p.cells) face(g, X(a), Y(b) + c * 0.08, c * 0.9, false);
  }
}


export function drawWell(g, player, box, { watch, edge, ground, keep, ratio = 1, mine = false, t = null, chain = null, lost = false, word }) {
  const { x, y, cell: c } = box;
  const flat = () => 0;
  
  const well = lost ? player.well.map((column) => column.map(() => FLAT)) : player.well;
  if (watch.seen.falling) {
    frame(g, box, edge, ground);
    g.save(); g.beginPath(); g.rect(x - 3, y - 3, box.w + 6, box.h + 6); g.clip();
    for (const b of bodies(well, watch.lift)) drawBody(g, b, { x, y, c });
    g.restore();
  } else {
    const m = 12;
    const canvas = kept(keep, `${c}|${edge}|${ground}|${ratio}|${JSON.stringify(well)}`, box.w + m * 2, box.h + m * 2, ratio, (k) => {
      frame(k, { ...box, x: m, y: m }, edge, ground);
      k.beginPath(); k.rect(m - 4, m - 4, box.w + 8, box.h + 8); k.clip();
      keep.awake = bodies(well, flat).map((b) => drawBody(k, b, { x: m, y: m, c })).filter(Boolean);
    });
    g.drawImage(canvas, x - m, y - m, canvas.width / ratio, canvas.height / ratio);
    if (t !== null && !player.lit) { g.save(); g.translate(x - m, y - m); glint(g, keep.awake, c, t); g.restore(); }
  }
  if (player.lit) {
    
    const q = 1 - player.wait / 24;
    g.save();
    for (const [a, b] of player.lit.cells) {
      const inRow = player.lit.rows.includes(b);
      g.globalAlpha = Math.max(0, Math.min(0.92, inRow ? q * 3 : (q - 0.35) * 1.5));
      g.fillStyle = '#fffbe6'; g.beginPath(); g.roundRect(x + a * c + 1, y + (HEIGHT - 1 - b) * c + 1, c - 2, c - 2, c * 0.36); g.fill();
    }
    g.restore();
  }
  if (watch.seen.piece) {
    g.save(); g.beginPath(); g.rect(x - 4, y - 4, box.w + 8, box.h + 8); g.clip();
    if (mine && player.piece) drawCells(g, landing(player.well, player.piece), { x, y, c, ghost: true });
    drawCells(g, watch.seen.piece.cells, { x, y, c });
    g.restore();
  }
  if (chain && chain.n > 1 && c > 16) {
    const q = Math.min(1, chain.t / 8);
    word(g, `${chain.n}!`, x + c * 3, y + c * 3.2, c * (1.1 + Math.min(4, chain.n) * 0.12) * (0.6 + q * 0.4), '#ffd93b', chain.t > 40 ? (56 - chain.t) / 16 : 1);
  }
}


export function drawNext(g, box, next, edge, ground, keep, ratio = 1) {
  const m = 6;
  const canvas = kept(keep, `${box.w}|${box.h}|${ratio}|${JSON.stringify(next)}`, box.w + m * 2, box.h + m * 2, ratio, (k) => {
    frame(k, { x: m + 5, y: m + 5, w: box.w - 10, h: box.h - 10 }, edge, ground);
    next.forEach((piece, i) => {
      const cells = cellsOf({ ...piece, x: 0, y: 0, rot: 0 });
      const c = Math.min(box.w * 0.34, box.h * 0.155) * (i ? 0.78 : 1);
      const xs = cells.map((q) => q[0]); const ys = cells.map((q) => q[1]);
      const w = (Math.max(...xs) + Math.min(...xs) + 1) / 2; const h = (Math.max(...ys) + Math.min(...ys) + 1) / 2;
      drawCells(k, cells, { x: m + box.w / 2 - w * c, y: m + box.h * (i ? 0.76 : 0.29) - (HEIGHT - h) * c, c });
    });
  });
  g.drawImage(canvas, box.x - m, box.y - m, canvas.width / ratio, canvas.height / ratio);
}
