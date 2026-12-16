
















import { BLOT, EMPTY, PAINT, alive, linePoints, paintStroke } from '../../../web-engine/scribble/paint.js';
import { COLS_PER_PIECE, ROWS_PER_PIECE, MAX_PLAYERS } from '../../../web-engine/scribble/layout.js';
import { createMatch } from '../../../web-engine/scribble/match.js';

export const MSG = Object.freeze({
  HELLO: 'hi', 
  LOBBY: 'lobby', 
  FULL: 'full', 
  START: 'start', 
  STROKES: 's', 
  AIM: 'aim', 
  DONE: 'done', 
  TICK: 'tk', 
  GRIDS: 'grids', 
  END: 'end', 
  SCRUB: 'sc', 
});





export function readScrub(msg) {
  const out = [];
  if (!Array.isArray(msg?.l)) return out;
  for (const a of msg.l) {
    if (out.length >= 200) break;
    if (!Array.isArray(a) || !a.every(Number.isFinite)) continue;
    if (a.length === 2) out.push({ x: a[0], y: a[1] });
    else if (a.length === 4) out.push({ x0: a[0], y0: a[1], x1: a[2], y1: a[3] });
    
    else if (a.length === 6) out.push({ x0: a[0], y0: a[1], x1: a[2], y1: a[3], vx: a[4], vy: a[5] });
  }
  return out;
}


const r1 = (v) => Math.round(v * 10) / 10;







export function createSeats(max = MAX_PLAYERS) {
  const byPeer = new Map(); 
  return {
    
    take(peer) {
      if (byPeer.has(peer)) return byPeer.get(peer);
      const used = new Set(byPeer.values());
      for (let s = 1; s < max; s++) if (!used.has(s)) { byPeer.set(peer, s); return s; }
      return -1;
    },
    
    free(peer) {
      const s = byPeer.get(peer) ?? -1;
      byPeer.delete(peer);
      return s;
    },
    seatOf: (peer) => byPeer.get(peer) ?? -1,
    
    list: () => [...byPeer].map(([peer, seat]) => ({ peer, seat })).sort((a, b) => a.seat - b.seat),
    
    assign(map) { byPeer.clear(); for (const [p, s] of map) byPeer.set(p, s); },
    peerOf(seat) { for (const [p, s] of byPeer) if (s === seat) return p; return null; },
    
    humans: () => [0, ...[...byPeer.values()].sort((a, b) => a - b)],
    get count() { return byPeer.size + 1; },
  };
}





export function fairSize(humans, wanted) {
  return Math.min(MAX_PLAYERS, Math.max(2, humans, wanted));
}





export function packSeats(seats) {
  const out = new Map();
  let next = 1;
  for (const s of seats.humans()) {
    if (s === 0) continue;
    out.set(seats.peerOf(s), next++);
  }
  return out;
}




export function packEvent(e) {
  switch (e.type) {
    case 'stroke': return ['k', e.seat, r1(e.x0), r1(e.y0), r1(e.x1), r1(e.y1), e.r, e.shade];
    case 'rub': return ['r', e.seat, e.cells];
    case 'slurp': return ['p', e.hits.map((h) => [h.seat, h.cells]), e.seat];
    case 'gulp': return ['u', e.seat];
    case 'out': return ['o', e.seat, e.by ?? -1];
    case 'hiccup': return ['h', e.seat];
    case 'bell': return ['b', e.points || []];
    case 'slurp-start': return ['g'];
    case 'done': return ['d', e.winner, e.why];
    
    case 'blot': return ['x', e.seat, e.cells];
    
    case 'smpop': return e.fly
      ? ['q', e.seat, r1(e.x), r1(e.y), e.small ? 1 : 0, r1(e.fly.vx), r1(e.fly.vy), r1(e.fly.spin), r1(e.fly.size)]
      : ['q', e.seat, r1(e.x), r1(e.y), e.small ? 1 : 0];
    case 'spawn': return Number.isInteger(e.seat) ? ['n', e.seat] : null;
    default: return null;
  }
}


export function unpackEvent(a) {
  switch (a[0]) {
    case 'k': return { type: 'stroke', seat: a[1], x0: a[2], y0: a[3], x1: a[4], y1: a[5], r: a[6], shade: a[7] };
    case 'r': return { type: 'rub', seat: a[1], cells: a[2] };
    case 'p': {
      
      const e = { type: 'slurp', hits: a[1].map(([seat, cells]) => ({ seat, cells })), total: a[1].reduce((n, h) => n + h[1].length, 0) };
      if (Number.isInteger(a[2])) e.seat = a[2];
      return e;
    }
    case 'u': return { type: 'gulp', seat: a[1] };
    case 'o': return a[2] >= 0 ? { type: 'out', seat: a[1], by: a[2] } : { type: 'out', seat: a[1] };
    case 'h': return { type: 'hiccup', seat: a[1] };
    case 'b': return Array.isArray(a[1]) && a[1].length ? { type: 'bell', points: a[1] } : { type: 'bell' };
    case 'g': return { type: 'slurp-start' };
    case 'd': return { type: 'done', winner: a[1], why: a[2] };
    case 'x': return Array.isArray(a[2]) ? { type: 'blot', seat: a[1], cells: a[2] } : null;
    case 'q': {
      const e = { type: 'smpop', seat: a[1], x: a[2], y: a[3], small: a[4] === 1 };
      if (a.length >= 9 && a.slice(5, 9).every(Number.isFinite)) e.fly = { vx: a[5], vy: a[6], spin: a[7], size: a[8] };
      return e;
    }
    case 'n': return { type: 'spawn', seat: a[1] };
    default: return null;
  }
}


export function packSlurpies(list) {
  const out = [];
  for (const s of list) out.push(r1(s.x), r1(s.y), r1(s.tx), r1(s.ty), Math.round(s.tummy), s.hiccup > 0 ? 1 : 0, s.ghost ? 1 : 0);
  return out;
}





export function packSmudgies(bySeat) {
  const out = [];
  for (const [seat, list] of bySeat) {
    for (const s of list) out.push(seat, s.id, r1(s.x), r1(s.y), Math.round((s.size || 1) * 100), s.rub > 0 ? 1 : 0);
  }
  return out;
}


export function packGrid(g) {
  const out = [];
  let v = g[0];
  let n = 0;
  for (let i = 0; i < g.length; i++) {
    if (g[i] === v) n++;
    else { out.push(v, n); v = g[i]; n = 1; }
  }
  out.push(v, n);
  return out;
}

export function unpackGrid(runs) {
  const g = new Uint8Array(COLS_PER_PIECE * ROWS_PER_PIECE);
  let i = 0;
  for (let k = 0; k < runs.length; k += 2) {
    const v = runs[k];
    const end = Math.min(g.length, i + runs[k + 1]);
    for (; i < end; i++) g[i] = v;
  }
  return g;
}








export function createOutbox() {
  let ev = [];
  return {
    push(e) { const a = packEvent(e); if (a) ev.push(a); },
    
    take(match, smudgies = null) {
      const msg = { t: MSG.TICK, ph: match.phase, left: r1(match.left), ev };
      if (match.phase === 'slurp' || match.phase === 'done') msg.sl = packSlurpies(match.slurpies);
      if (match.phase === 'draw' && smudgies) msg.sm = packSmudgies(smudgies);
      ev = [];
      return msg;
    },
    get size() { return ev.length; },
  };
}


export function gridsMessage(match) {
  return { t: MSG.GRIDS, g: match.page.grids.map(packGrid) };
}




function dropCells(page, seat, cells) {
  const g = page.grids[seat];
  for (const i of cells) {
    if (g[i] === PAINT) page.counts[seat]--;
    g[i] = EMPTY;
  }
}






export function createMirror({ n, drawSec, me, shapes = [], twist = '' }) {
  
  const match = createMatch(n, { drawSec, shapes, twist }); 
  return {
    match,
    me,
    apply(msg) {
      const out = [];
      if (msg.t === MSG.TICK) {
        for (const a of msg.ev) {
          const e = unpackEvent(a);
          if (!e) continue;
          if (e.type === 'stroke') {
            if (e.seat === me) continue;
            
            paintCells(match, e);
          } else if (e.type === 'rub') {
            if (e.seat === me) continue;
            dropCells(match.page, e.seat, e.cells);
          } else if (e.type === 'slurp') {
            for (const h of e.hits) dropCells(match.page, h.seat, h.cells);
          } else if (e.type === 'out') {
            match.slurpies[e.seat].ghost = true;
          } else if (e.type === 'bell') {
            
            
            for (const s of match.slurpies) {
              match.points[s.seat] = e.points ? e.points[s.seat] | 0 : linePoints(match.page, s.seat);
              s.fuel = match.points[s.seat];
            }
          } else if (e.type === 'done') {
            match.winner = e.winner;
          } else if (e.type === 'blot') {
            
            const g = match.page.grids[e.seat];
            if (!g) continue;
            for (const i of e.cells) if (g[i] === PAINT) { g[i] = BLOT; match.page.counts[e.seat]--; }
          }
          out.push(e);
        }
        if (msg.ph) match.phase = msg.ph;
        
        const had = match.smudgies;
        match.smudgies = {};
        if (match.phase === 'draw' && Array.isArray(msg.sm)) {
          for (let k = 0; k + 5 < msg.sm.length; k += 6) {
            const [seat, id, x, y, size, rub] = msg.sm.slice(k, k + 6);
            const old = had?.[seat]?.find((s) => s.id === id);
            const s = old || { id, x, y };
            s.nx = x; s.ny = y; s.size = size / 100; s.rubbing = rub === 1;
            (match.smudgies[seat] ||= []).push(s);
          }
        }
        if (typeof msg.left === 'number') match.left = msg.left;
        if (msg.sl) {
          for (let s = 0; s < n && s * 7 + 6 < msg.sl.length; s++) {
            const sl = match.slurpies[s];
            const k = s * 7;
            sl.nx = msg.sl[k]; sl.ny = msg.sl[k + 1];
            if (sl.seen !== true) { sl.x = sl.nx; sl.y = sl.ny; sl.seen = true; }
            sl.tx = msg.sl[k + 2]; sl.ty = msg.sl[k + 3];
            sl.tummy = msg.sl[k + 4]; sl.hiccup = msg.sl[k + 5] ? 1 : 0; sl.ghost = !!msg.sl[k + 6];
          }
        }
      } else if (msg.t === MSG.GRIDS) {
        for (let s = 0; s < n && s < msg.g.length; s++) {
          const want = unpackGrid(msg.g[s]);
          const have = match.page.grids[s];
          const cleared = [];
          let count = 0;
          for (let i = 0; i < want.length; i++) {
            if (want[i] === PAINT) count++;
            else if (have[i] !== EMPTY) cleared.push(i);
          }
          have.set(want);
          match.page.counts[s] = count;
          out.push({ type: 'resync', seat: s, cleared });
        }
      }
      return out;
    },
    
    glide(dt) {
      const k = Math.min(1, dt * 14);
      for (const s of match.slurpies) {
        if (typeof s.nx !== 'number') continue;
        s.x += (s.nx - s.x) * k;
        s.y += (s.ny - s.y) * k;
      }
      for (const list of Object.values(match.smudgies || {})) {
        for (const s of list) { s.x += (s.nx - s.x) * k; s.y += (s.ny - s.y) * k; }
      }
    },
    alive: () => alive(match.page),
  };
}



function paintCells(match, e) {
  paintStroke(match.page, e.seat, e.x0, e.y0, e.x1, e.y1, e.r);
}
