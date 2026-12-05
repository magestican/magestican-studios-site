











export const FLOOR_LINE = 532;
const far = (x, y, k) => Object.freeze([x, y, k]);

export const WALKS = Object.freeze({
  burrow: {
    start: 'front',
    pts: {
      left: far(225, 525, 1), front: far(310, 515, 0.98), mid: far(470, 520, 0.98), right: far(650, 525, 1),
      bend: far(330, 458, 0.82), gate: far(262, 388, 0.6), dell: far(228, 338, 0.42), away: far(205, 292, 0.3), 
      step1: far(432, 432, 0.76), step2: far(462, 405, 0.69), step3: far(505, 385, 0.63), top: far(548, 348, 0.56),
      yard: far(590, 320, 0.5), door: far(585, 296, 0.45),
      candle: far(480, 316, 0.5), oven: far(716, 318, 0.5), post: far(768, 324, 0.52), shelf: far(664, 318, 0.5),
    },
    ways: [['left', 'front'], ['front', 'mid'], ['mid', 'right'], ['front', 'bend'], ['bend', 'gate'], ['gate', 'dell'], ['dell', 'away'],
      ['bend', 'step1'], ['step1', 'step2'], ['step2', 'step3'], ['step3', 'top'], ['top', 'yard'], ['yard', 'door'],
      ['yard', 'candle'], ['yard', 'shelf'], ['shelf', 'oven'], ['oven', 'post']],
    spots: { candle: ['candle'], door: ['door'], shelf: ['shelf'], oven: ['oven'], hook: ['post'], stool: ['post'] },
    exits: { hollow: { at: 'away', into: 'front' } },
    covers: [{ y: 400, poly: [[0, 0], [108, 0], [108, 150], [142, 190], [142, 228], [112, 248], [112, 266], [132, 300], [152, 348], [172, 388], [215, 406], [0, 420]] }],
  },
  hollow: {
    start: 'front',
    pts: {
      hut: far(38, 482, 0.86), lane: far(70, 530, 1), west: far(328, 532, 1), front: far(390, 530, 1), quay: far(560, 528, 1),
      tip: far(630, 532, 1.04), ford: far(700, 592, 1.1), ford2: far(850, 590, 1.1), foot: far(905, 532, 1.02), out: far(912, 575, 1.06),
      step1: far(886, 510, 0.96), step2: far(866, 478, 0.9), road: far(850, 448, 0.84), lanes: far(935, 432, 0.8), woods: far(985, 420, 0.74),
      
      
      
      square: far(705, 416, 0.58), back: far(610, 404, 0.52), street: far(560, 388, 0.42), away: far(536, 374, 0.3),
      behind: far(730, 404, 0.54),
    },
    ways: [['hut', 'lane'], ['lane', 'west'], ['west', 'front'], ['front', 'quay'], ['quay', 'tip'], ['tip', 'ford'], ['ford', 'ford2'],
      ['ford2', 'out'], ['out', 'foot'], ['foot', 'step1'], ['step1', 'step2'], ['step2', 'road'], ['road', 'lanes'], ['lanes', 'woods'],
      ['road', 'behind'], ['behind', 'square'], ['square', 'back'], ['back', 'street'], ['street', 'away']],
    spots: {
      burdock: ['west'], stall: ['road'], thistledown: ['road', 'square'], well: ['square'], 'spire-view': ['front', 'street'],
      children: ['back'], emberwing: ['square'], pots: ['west'],
    },
    exits: {
      burrow: { at: 'hut', into: 'west' }, wood: { at: 'woods', into: 'road' }, bridge: { at: 'out', into: 'step2' },
      mire: { at: 'ford', into: 'quay' }, edge: { at: 'away', into: 'square' },
    },
    covers: [{ y: 495, poly: [[55, 424], [72, 418], [118, 418], [134, 426], [124, 494], [64, 494]] }],
  },
  wood: {
    start: 'path',
    pts: {
      west: far(330, 532, 1), front: far(500, 528, 1), east: far(700, 530, 1), path: far(850, 522, 0.98), out: far(770, 590, 1.06),
      leaves: far(560, 492, 0.92), stump: far(822, 480, 0.88), guard: far(872, 506, 0.94), rise: far(400, 490, 0.9), hound: far(338, 462, 0.8), glade: far(338, 418, 0.58),
      mist: far(318, 392, 0.4),
    },
    ways: [['west', 'front'], ['front', 'east'], ['east', 'path'], ['path', 'out'], ['path', 'stump', { needs: 'fed-hound' }], ['path', 'guard'], ['front', 'leaves'], ['front', 'rise'],
      ['rise', 'hound'], ['hound', 'glade'], ['glade', 'mist']],
    spots: { hound: ['hound', 'stump', '~guard'], stump: ['stump', '~guard'], leaves: ['east', 'west'], trees: ['mist'] },
    
    
    exits: { hollow: { at: 'out', into: 'path' } },
    covers: [{ y: 470, poly: [[60, 470], [100, 448], [145, 432], [190, 424], [225, 430], [248, 448], [270, 464], [300, 478], [300, 520], [60, 520]] }],
  },
  bridge: {
    start: 'east',
    pts: {
      out: far(38, 432, 0.72), ledge: far(100, 446, 0.77), steps: far(190, 466, 0.84), cave: far(150, 426, 0.58), behind: far(330, 472, 0.86),
      down: far(258, 500, 0.92), west: far(290, 532, 1.02), front: far(560, 532, 1.02), path: far(680, 520, 0.98), shield: far(745, 492, 0.93),
      east: far(775, 532, 1.02), south: far(650, 592, 1.08), wall: far(700, 466, 0.82), arch: far(668, 432, 0.58), through: far(664, 406, 0.42),
    },
    ways: [['path', 'wall'], ['wall', 'arch', { needs: 'note-iron' }], ['arch', 'through', { needs: 'note-iron' }], ['out', 'ledge'], ['ledge', 'steps'], ['ledge', 'cave'], ['steps', 'behind'], ['steps', 'down'], ['down', 'west'], ['west', 'front'],
      ['front', 'path'], ['path', 'shield'], ['path', 'east'], ['path', 'south']],
    spots: { grimbold: ['behind', 'shield'], shield: ['shield'], gorge: ['behind'] },
    
    exits: { hollow: { at: 'south', into: 'east' } },
    covers: [
      { y: 500, poly: [[298, 500], [306, 480], [322, 468], [342, 464], [362, 468], [376, 480], [386, 498], [380, 514], [300, 514]] },
      { y: 536, poly: [[382, 498], [400, 472], [420, 460], [448, 457], [478, 464], [500, 480], [514, 500], [506, 540], [402, 540]] },
    ],
  },
  mire: {
    start: 'front',
    pts: {
      out: far(30, 352, 0.5), hump: far(72, 392, 0.64), slope: far(95, 452, 0.82), bank: far(85, 515, 0.96), front: far(300, 532, 1),
      quay: far(470, 532, 1.02), east: far(566, 532, 1.03), raft: far(532, 492, 0.94), over: far(905, 492, 0.92),
      land: far(470, 408, 0.66), grass: far(520, 378, 0.56), stair: far(570, 350, 0.48), hut: far(562, 318, 0.42), wide: far(400, 378, 0.56),
    },
    ways: [['out', 'hump'], ['hump', 'slope'], ['slope', 'bank'], ['bank', 'front'], ['front', 'quay'], ['quay', 'east'],
      ['quay', 'raft', { needs: 'ferry' }], ['raft', 'over', { needs: 'ferry', ride: true }], ['raft', 'land', { needs: 'ferry', ride: true }],
      ['land', 'grass', { needs: 'ferry' }], ['grass', 'stair', { needs: 'ferry' }], ['stair', 'hut', { needs: 'ferry' }],
      ['grass', 'wide', { needs: 'ferry' }]],
    spots: { lantern: ['stair', 'quay'], gulp: ['east'], lumen: ['front'], water: ['quay'] },
    exits: { hollow: { at: 'out', into: 'front' }, hall: { at: 'over', into: 'quay' } },
    covers: [],
  },
  hall: {
    start: 'root',
    pts: {
      out: far(62, 402, 0.56), moss: far(120, 440, 0.7), west: far(170, 484, 0.86), root: far(310, 498, 0.9), turn: far(500, 478, 0.87),
      stairfoot: far(545, 515, 0.97), front: far(570, 532, 1.02), east: far(720, 528, 1), stair: far(452, 446, 0.74), porch: far(428, 406, 0.58),
      path: far(800, 486, 0.86), arch: far(856, 446, 0.64), light: far(850, 428, 0.5),
    },
    ways: [['out', 'moss'], ['moss', 'west'], ['west', 'root'], ['root', 'turn'], ['turn', 'stairfoot'], ['stairfoot', 'front'], ['front', 'east'],
      ['turn', 'stair'], ['stair', 'porch'], ['east', 'path'], ['path', 'arch'], ['arch', 'light']],
    spots: { queen: ['stair', 'arch'], threads: ['stair', 'arch'], 'note-night': ['arch'] },
    exits: { mire: { at: 'out', into: 'root' } },
    covers: [
      { y: 540, poly: [[248, 562], [300, 528], [340, 508], [390, 486], [430, 470], [470, 464], [486, 474], [484, 486], [440, 494], [400, 508], [360, 535], [330, 562]] },
      { y: 520, poly: [[0, 440], [40, 436], [95, 446], [128, 466], [148, 490], [158, 520], [150, 562], [0, 562]] },
    ],
  },
  edge: {
    start: 'front',
    pts: {
      out: far(42, 500, 0.9), gap: far(120, 512, 0.94), front: far(230, 520, 1), mid: far(340, 532, 1.02), ledge: far(430, 532, 1.02), brow: far(520, 528, 0.97),
      lip: far(602, 516, 0.95), foot: far(220, 458, 0.84), step1: far(203, 428, 0.74), step2: far(196, 396, 0.65), step3: far(188, 366, 0.56),
      top: far(222, 340, 0.49), door: far(242, 318, 0.42), slab: far(268, 358, 0.53),
      bank: far(716, 510, 0.92), moss: far(770, 500, 0.86), slope: far(850, 440, 0.66), climb: far(905, 360, 0.46), away: far(965, 240, 0.28),
    },
    ways: [['out', 'gap'], ['gap', 'front'], ['front', 'mid'], ['mid', 'ledge'], ['ledge', 'brow'], ['brow', 'lip'], ['front', 'foot'],
      ['foot', 'step1'], ['step1', 'step2'], ['step2', 'step3'], ['step3', 'top'], ['top', 'door'], ['top', 'slab'],
      ['lip', 'bank', { needs: 'vine', leap: true }], ['bank', 'moss', { needs: 'vine' }], ['moss', 'slope', { needs: 'vine' }],
      ['slope', 'climb', { needs: 'vine' }], ['climb', 'away', { needs: 'vine' }]],
    spots: { stones: ['slab'], silverbough: ['lip', 'bank'], chasm: ['brow'], vine: ['lip'] },
    
    exits: { hollow: { at: 'out', into: 'mid' }, spire: { at: 'away', into: 'lip' } },
    covers: [{ y: 516, poly: [[0, 410], [28, 420], [52, 440], [66, 466], [92, 480], [112, 498], [124, 514], [116, 526], [0, 540]] }],
  },
  spire: {
    start: 'front',
    pts: {
      west: far(160, 512, 0.98), bell: far(215, 500, 0.96), front: far(330, 512, 0.98), mid: far(470, 528, 1), east: far(600, 528, 1), right: far(860, 512, 0.98),
      path: far(390, 478, 0.86), bend: far(352, 446, 0.72), turn: far(385, 412, 0.55), far: far(410, 394, 0.42), door: far(500, 398, 0.44),
      hush: far(630, 490, 0.9), hush2: far(892, 490, 0.9), mist: far(372, 382, 0.3),
    },
    ways: [['west', 'bell'], ['bell', 'front'], ['front', 'mid'], ['mid', 'east'], ['east', 'right'], ['east', 'hush'], ['right', 'hush2'],
      ['front', 'path'], ['path', 'bend'], ['bend', 'turn'], ['turn', 'far'], ['far', 'door'], ['far', 'mist']],
    spots: { bell: ['bell'], hush: ['hush', 'hush2'], book: ['east'] },
    exits: {},
    covers: [{ y: 545, poly: [[416, 538], [432, 518], [456, 511], [480, 516], [492, 524], [505, 520], [520, 534], [512, 548], [420, 548]] }],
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
    if (w[2]?.ride || w[2]?.leap) continue;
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

function timed(room, all) {
  const legs = all.filter((l) => l.t0 !== l.t1).map((l) => ({ ...l, n: steps(room, { a: l.a, b: l.b, t: l.t0 }, { a: l.a, b: l.b, t: l.t1 }) }));
  const n = legs.reduce((sum, l) => sum + l.n, 0);
  return { legs, steps: n, ms: Math.min(LONGEST, (n / SPEED) * 1000) };
}


export function along(room, r, ms) {
  if (!r.legs.length) return null;
  const gone = r.steps * Math.min(1, Math.max(0, r.ms ? ms / r.ms : 1));
  let left = gone;
  let i = 0;
  while (i < r.legs.length - 1 && left > r.legs[i].n) { left -= r.legs[i].n; i += 1; }
  const l = r.legs[i];
  const place = { a: l.a, b: l.b, t: mix(l.t0, l.t1, Math.min(1, left / l.n)) };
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


export function entry(room, from, flags = []) {
  const e = WALKS[room].exits[from];
  const start = atPoint(WALKS[room].start);
  if (!e) return { at: start, into: start };
  const [at, into] = [atPoint(e.at), atPoint(e.into)];
  return route(room, at, into, flags) ? { at, into } : { at: into, into };
}


export const coversAt = (room, y) => WALKS[room].covers.filter((c) => y < c.y);


export function coverClip(covers, stageW, stageH) {
  if (!covers.length) return 'none';
  const pt = ([x, y]) => `${+((x / stageW) * 100).toFixed(2)}% ${+((y / stageH) * 100).toFixed(2)}%`;
  const holes = covers.flatMap((c) => [...c.poly, c.poly[0]].map(pt).concat('0% 0%'));
  return `polygon(evenodd, ${['0% 0%', '100% 0%', '100% 100%', '0% 100%', '0% 0%', ...holes].join(', ')})`;
}
