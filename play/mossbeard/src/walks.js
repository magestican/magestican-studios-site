













export const FLOOR_LINE = 532;
const far = (x, y, k) => Object.freeze([x, y, k]);

export const WALKS = Object.freeze({
  burrow: {
    
    
    
    start: 'rug',
    pts: {
      
      
      left: far(110, 520, 1), front: far(215, 515, 0.98), rug: far(446, 519, 0.98), mid: far(470, 520, 0.98), right: far(650, 525, 1),
      yard: far(520, 448, 0.86), door: far(520, 396, 0.78), 
      
      
      
      candle: far(356, 412, 0.8), 
      post: far(640, 414, 0.8), 
      shelf: far(800, 486, 0.93), 
    },
    ways: [['left', 'front'], ['front', 'rug'], ['rug', 'mid'], ['mid', 'right'], ['mid', 'yard'], ['yard', 'door'], ['front', 'candle'], ['candle', 'yard'],
      ['yard', 'post'], ['right', 'post'], ['right', 'shelf']],
    spots: { candle: ['candle'], shelf: ['shelf'], oven: ['candle'], hook: ['post'], stool: ['post'] },
    exits: { garden: { at: 'door', into: 'yard' } },
    covers: [],
  },
  garden: {
    
    
    start: 'front',
    pts: {
      left: far(225, 525, 1), front: far(310, 515, 0.98), mid: far(470, 520, 0.98), right: far(650, 525, 1),
      bend: far(330, 458, 0.82), gate: far(262, 388, 0.6), dell: far(228, 338, 0.42), away: far(205, 292, 0.3),
      step1: far(432, 432, 0.76), step2: far(462, 405, 0.69), step3: far(505, 385, 0.63), top: far(548, 348, 0.56),
      yard: far(590, 320, 0.5), door: far(585, 296, 0.45),
      window: far(716, 318, 0.5), crock: far(840, 330, 0.53),
    },
    ways: [['left', 'front'], ['front', 'mid'], ['mid', 'right'], ['front', 'bend'], ['bend', 'gate'], ['gate', 'dell'], ['dell', 'away'],
      ['bend', 'step1'], ['step1', 'step2'], ['step2', 'step3'], ['step3', 'top'], ['top', 'yard'], ['yard', 'door'],
      ['yard', 'window'], ['window', 'crock']],
    spots: { mist: ['bend'], window: ['window'], crock: ['crock'] },
    exits: { hollow: { at: 'away', into: 'front' }, burrow: { at: 'door', into: 'yard' } },
    covers: [{ y: 400, poly: [[0, 0], [108, 0], [108, 150], [142, 190], [142, 228], [112, 248], [112, 266], [132, 300], [152, 348], [172, 388], [215, 406], [0, 420]] }],
  },
  hollow: {
    
    
    
    
    start: 'front',
    pts: {
      hut: far(22, 516, 0.95), west: far(300, 528, 1), front: far(440, 526, 1), quay: far(610, 526, 1),
      tip: far(750, 524, 0.98), out: far(360, 592, 1.08), ford: far(790, 592, 1.08),
      road: far(545, 500, 0.85), square: far(470, 468, 0.55), street: far(424, 440, 0.38), away: far(400, 414, 0.26),
      east: far(800, 508, 0.88), woods: far(985, 496, 0.84),
    },
    ways: [['hut', 'west'], ['west', 'front'], ['front', 'quay'], ['quay', 'tip'], ['west', 'out'], ['tip', 'ford'],
      ['front', 'road'], ['quay', 'road'], ['road', 'square'], ['square', 'street'], ['street', 'away'],
      ['tip', 'east'], ['east', 'woods']],
    spots: {
      burdock: ['west'], stall: ['east'], thistledown: ['east'], well: ['road'], signpost: ['front', 'road'], 'spire-view': ['front', 'street'],
      children: ['square'], emberwing: ['east'], pots: ['west'],
    },
    exits: {
      garden: { at: 'hut', into: 'west' }, wood: { at: 'woods', into: 'east' }, bridge: { at: 'out', into: 'west' },
      mire: { at: 'ford', into: 'tip' }, edge: { at: 'away', into: 'street' },
    },
    covers: [],
  },
  wood: {
    
    
    start: 'trail',
    pts: {
      
      
      
      
      west: far(468, 528, 1), path: far(598, 522, 0.98), trail: far(600, 505, 0.93), east: far(738, 530, 1), bank: far(850, 524, 0.99), out: far(560, 590, 1.06),
      guard: far(608, 494, 0.9), stump: far(558, 472, 0.81), hound: far(604, 468, 0.8), mist: far(612, 438, 0.5),
    },
    ways: [['west', 'path'], ['path', 'east'], ['east', 'bank'], ['path', 'out'], ['path', 'stump', { needs: 'fed-hound' }], ['path', 'trail'], ['trail', 'guard'],
      ['guard', 'hound'], ['hound', 'mist']],
    spots: { hound: ['hound'], stump: ['stump', '~guard'], leaves: ['east'], trees: ['west'] },
    
    
    exits: { hollow: { at: 'out', into: 'path' } },
    covers: [], 
  },
  bridge: {
    start: 'front', 
    
    
    
    pts: {
      south: far(470, 592, 1.08), front: far(470, 530, 1), west: far(370, 530, 1), rail: far(425, 500, 0.81),
      path: far(540, 500, 0.81), east: far(655, 520, 0.94), shield: far(522, 468, 0.6), 
      gate: far(530, 450, 0.5),
    },
    ways: [['south', 'front'], ['front', 'west'], ['front', 'path'], ['west', 'rail'], ['rail', 'path'], ['path', 'east'],
      ['path', 'shield'], ['shield', 'gate', { needs: 'note-iron' }]],
    spots: { grimbold: ['shield'], shield: ['shield'], gorge: ['rail'] },
    
    exits: { hollow: { at: 'south', into: 'front' } },
    covers: [],
  },
  mire: {
    start: 'front',
    pts: {
      
      
      top: far(300, 312, 0.42), out: far(320, 300, 0.4), stair: far(330, 362, 0.55), foot: far(372, 448, 0.76),
      front: far(300, 532, 1), bank: far(150, 522, 0.97), quay: far(440, 505, 0.95),
      ledge: far(455, 382, 0.6), east: far(510, 390, 0.62), raft: far(540, 505, 0.95), over: far(905, 485, 0.86), shore: far(950, 474, 0.83),
    },
    ways: [['out', 'top'], ['top', 'stair'], ['stair', 'foot'], ['foot', 'quay'], ['foot', 'front'], ['front', 'bank'], ['front', 'quay'],
      ['stair', 'ledge'], ['ledge', 'east'],
      ['quay', 'raft', { needs: 'ferry' }], ['raft', 'over', { needs: 'ferry', ride: true }], ['over', 'shore', { needs: 'ferry' }]], 
    spots: { lantern: ['top', 'stair'], gulp: ['east'], lumen: ['quay'], water: ['quay'] },
    exits: { hollow: { at: 'out', into: 'stair' }, hall: { at: 'over', into: 'quay' } },
    covers: [],
  },
  hall: {
    start: 'west', 
    
    
    
    pts: {
      out: far(70, 530, 1), west: far(220, 524, 0.97), front: far(380, 530, 1), foot: far(470, 506, 0.9), east: far(700, 526, 0.97),
      stair: far(415, 462, 0.62), porch: far(415, 426, 0.5),
    },
    ways: [['out', 'west'], ['west', 'front'], ['front', 'foot'], ['foot', 'east'], ['front', 'east'], ['foot', 'stair'], ['stair', 'porch']],
    spots: { queen: ['stair'], threads: ['stair'], 'note-night': ['east'] },
    
    exits: { mire: { at: 'out', into: 'west', again: 'front' } },
    covers: [],
  },
  edge: {
    start: 'mid', 
    
    
    pts: {
      out: far(115, 530, 1), gap: far(195, 530, 1), front: far(285, 528, 1), mid: far(380, 515, 0.97), ledge: far(460, 500, 0.93),
      brow: far(530, 488, 0.9), lip: far(600, 478, 0.88), rise: far(290, 458, 0.8), path: far(272, 425, 0.7), slab: far(250, 408, 0.65),
      bank: far(835, 408, 0.67), moss: far(960, 396, 0.63), slope: far(975, 330, 0.52), climb: far(975, 272, 0.42), away: far(972, 228, 0.34),
    },
    ways: [['out', 'gap'], ['gap', 'front'], ['front', 'mid'], ['mid', 'ledge'], ['ledge', 'brow'], ['brow', 'lip'], ['front', 'rise'],
      ['rise', 'path'], ['path', 'slab'],
      ['lip', 'bank', { needs: 'vine', leap: true }], ['bank', 'moss', { needs: 'vine' }], ['moss', 'slope', { needs: 'vine' }],
      ['slope', 'climb', { needs: 'vine' }], ['climb', 'away', { needs: 'vine' }]],
    spots: { stones: ['slab'], silverbough: ['lip', 'bank'], chasm: ['brow'], vine: ['lip'] },
    
    exits: { hollow: { at: 'out', into: 'mid' }, spire: { at: 'away', into: 'lip' } },
    covers: [],
  },
  spire: {
    start: 'front',
    pts: {
      
      west: far(120, 520, 0.98), front: far(300, 522, 0.98), mid: far(480, 528, 1), east: far(712, 524, 0.99),
      hush: far(524, 482, 0.87), bell: far(660, 498, 0.92), deep: far(250, 470, 0.84), fog: far(560, 452, 0.76),
      rim: far(704, 412, 0.48), 
      
      stairhead: far(150, 596, 1.08),
    },
    ways: [['west', 'front'], ['front', 'mid'], ['mid', 'east'], ['mid', 'hush'], ['hush', 'bell'], ['bell', 'east'], ['mid', 'bell'],
      ['west', 'deep'], ['front', 'deep'], ['hush', 'fog'], ['bell', 'fog'], ['bell', 'rim'],
      ['stairhead', 'front', { walkIn: true }]],
    spots: { bell: ['bell'], hush: ['hush'], book: ['east'] },
    exits: {},
    
    arrivals: { edge: { at: 'stairhead', into: 'front' } },
    
    covers: [{ y: 556, poly: [[757, 372], [822, 368], [826, 330], [838, 300], [836, 275], [856, 275], [854, 300], [866, 330], [870, 368], [935, 372], [935, 396],
      [915, 402], [915, 540], [935, 560], [765, 560], [782, 540], [782, 402], [757, 396]] }],
  },
});

const open = (way, flags) => !way[2]?.needs || flags.includes(way[2].needs);
const waysNow = (room, flags) => WALKS[room].ways.filter((w) => open(w, flags));
const mix = (a, b, t) => a + (b - a) * t;


export const atPoint = (id) => ({ a: id, b: id, t: 0 });


export function where(room, p) {
  const [A, B] = [WALKS[room].pts[p.a], WALKS[room].pts[p.b]];
  return { x: mix(A[0], B[0], p.t), y: mix(A[1], B[1], p.t), k: mix(A[2], B[2], p.t) };
}


const steps = (room, p, q) => {
  const [u, v] = [where(room, p), where(room, q)];
  return Math.hypot(v.x - u.x, v.y - u.y) / ((u.k + v.k) / 2);
};


export function nearest(room, x, y, flags = []) {
  let best = null;
  let bd = Infinity;
  for (const w of waysNow(room, flags)) {
    if (w[2]?.ride || w[2]?.leap || w[2]?.walkIn) continue;
    const [A, B] = [WALKS[room].pts[w[0]], WALKS[room].pts[w[1]]];
    const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
    const t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy);
    if (d < bd) { bd = d; best = { a: w[0], b: w[1], t }; }
  }
  return best;
}

const onWay = (p, w) => (p.a === w[0] && p.b === w[1] ? p.t : p.a === w[1] && p.b === w[0] ? 1 - p.t : null);


export function route(room, from, to, flags = []) {
  const ways = waysNow(room, flags);
  
  const ends = (p) => (p.a === p.b || p.t === 0 ? [p.a] : p.t === 1 ? [p.b] : [p.a, p.b]);
  const leg = (a, b, t0, t1) => {
    const more = ways.find((w) => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a))?.[2];
    return { a, b, t0, t1, ride: Boolean(more?.ride), leap: Boolean(more?.leap) };
  };
  const dist = {};
  const via = {};
  const todo = new Set();
  for (const e of ends(from)) {
    const t = e === from.a ? 0 : 1;
    dist[e] = from.a === from.b ? 0 : steps(room, from, { ...from, t });
    via[e] = null;
    todo.add(e);
  }
  while (todo.size) {
    const u = [...todo].sort((m, n) => dist[m] - dist[n])[0];
    todo.delete(u);
    for (const w of ways) {
      if (w[0] !== u && w[1] !== u) continue;
      const v = w[0] === u ? w[1] : w[0];
      const d = dist[u] + steps(room, atPoint(u), atPoint(v));
      if (d < (dist[v] ?? Infinity)) { dist[v] = d; via[v] = u; todo.add(v); }
    }
  }
  let last = null;
  let total = Infinity;
  for (const e of ends(to)) {
    if (dist[e] === undefined) continue;
    const d = dist[e] + (to.a === to.b ? 0 : steps(room, to, { ...to, t: e === to.a ? 0 : 1 }));
    if (d < total) { total = d; last = e; }
  }
  
  const t0 = from.a === from.b || to.a === to.b ? null : onWay(from, [to.a, to.b]);
  if (t0 !== null && steps(room, { ...to, t: t0 }, to) <= total) {
    return timed(room, [leg(to.a, to.b, t0, to.t)]);
  }
  if (last === null) return null;
  const ids = [];
  for (let n = last; n !== null; n = via[n]) ids.unshift(n);
  const legs = [];
  if (from.a !== from.b) legs.push(leg(from.a, from.b, from.t, ids[0] === from.a ? 0 : 1));
  for (let i = 1; i < ids.length; i += 1) legs.push(leg(ids[i - 1], ids[i], 0, 1));
  if (to.a !== to.b) legs.push(leg(to.a, to.b, last === to.a ? 0 : 1, to.t));
  return timed(room, legs);
}

export const SPEED = 190; 
const LEAP = 36; 
export const LONGEST = 4200; 



export const RIDE_SPEED = 65;

function timed(room, all) {
  const legs = all.filter((l) => l.t0 !== l.t1).map((l) => ({ ...l, n: steps(room, { a: l.a, b: l.b, t: l.t0 }, { a: l.a, b: l.b, t: l.t1 }) }));
  const n = legs.reduce((sum, l) => sum + l.n, 0);
  const walked = legs.filter((l) => !l.ride).reduce((sum, l) => sum + l.n, 0);
  const pace = walked && (walked / SPEED) * 1000 > LONGEST ? LONGEST / ((walked / SPEED) * 1000) : 1;
  for (const l of legs) l.ms = l.ride ? (l.n / RIDE_SPEED) * 1000 : (l.n / SPEED) * 1000 * pace;
  return { legs, steps: n, ms: legs.reduce((sum, l) => sum + l.ms, 0) };
}


export function along(room, r, ms) {
  if (!r.legs.length) return null;
  let left = Math.min(r.ms, Math.max(0, ms));
  let i = 0;
  let gone = 0;
  while (i < r.legs.length - 1 && left > r.legs[i].ms) { left -= r.legs[i].ms; gone += r.legs[i].n; i += 1; }
  const l = r.legs[i];
  const f = !r.ms ? 1 : l.ms ? Math.min(1, left / l.ms) : 1;
  gone += l.n * f;
  const place = { a: l.a, b: l.b, t: mix(l.t0, l.t1, f) };
  const [u, v] = [where(room, { ...place, t: l.t0 }), where(room, { ...place, t: l.t1 })];
  const dir = Math.abs(v.x - u.x) < 8 ? null : v.x < u.x ? 'left' : 'right';
  const at = where(room, place);
  if (l.leap) at.y -= LEAP * Math.sin(Math.PI * place.t);
  return { ...at, place, dir, ride: l.ride, gone };
}


export function raftAfter(room, r, gone) {
  let n = 0;
  let at = null;
  for (const l of r.legs) {
    n += l.n;
    if (n > gone + 1e-9) break;
    if (l.ride) at = { a: l.a, b: l.b, t: l.t1 };
  }
  return at;
}


export function spotFor(room, hotspot, from, flags = []) {
  let best = null;
  let bd = Infinity;
  const all = WALKS[room].spots[hotspot];
  
  for (const pass of [all.filter((i) => !i.startsWith('~')), all.filter((i) => i.startsWith('~')).map((i) => i.slice(1))]) {
    for (const id of pass) {
      const r = route(room, from, atPoint(id), flags);
      if (r && r.steps < bd) { bd = r.steps; best = atPoint(id); }
    }
    if (best) return best;
  }
  return best;
}


export function exitFor(room, to, flags = []) {
  const id = WALKS[room].exits[to].at;
  if (route(room, atPoint(WALKS[room].start), atPoint(id), flags)) return atPoint(id);
  const [x, y] = WALKS[room].pts[id];
  return nearest(room, x, y, flags);
}



export function entry(room, from, flags = [], again = false) {
  const e = WALKS[room].exits[from] ?? WALKS[room].arrivals?.[from];
  const start = atPoint(WALKS[room].start);
  if (!e) return { at: start, into: start };
  const [at, into] = [atPoint(e.at), atPoint(e.into)];
  if (again && e.again && route(room, at, atPoint(e.again), flags)) return { at, into: atPoint(e.again), again: true };
  return route(room, at, into, flags) ? { at, into } : { at: into, into };
}


export const coversAt = (room, y) => WALKS[room].covers.filter((c) => y < c.y);


export function coverClip(covers, stageW, stageH) {
  if (!covers.length) return 'none';
  const pt = ([x, y]) => `${+((x / stageW) * 100).toFixed(2)}% ${+((y / stageH) * 100).toFixed(2)}%`;
  const holes = covers.flatMap((c) => [...c.poly, c.poly[0]].map(pt).concat('0% 0%'));
  return `polygon(evenodd, ${['0% 0%', '100% 0%', '100% 100%', '0% 100%', '0% 0%', ...holes].join(', ')})`;
}
