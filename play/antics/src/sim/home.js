





export const MODULE = { w: 36, h: 27, d: 10, air: 9.5 }; 
export const WALK_Z = 4; 
export const TUNNEL = 1.3; 
export const FLOOR_PER_ANT = 6.5; 
const FLOOR = 0.92; 

const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));




const ROOMS = {
  a: { kind: 'garden', x: -8, y: -11, hw: 8, h: 6.6 },
  b: { kind: 'garden', x: 9, y: -21, hw: 7.5, h: 6.6 },
  c: { kind: 'garden', x: -9.2, y: -22, hw: 6.8, h: 5.8 },
  w: { kind: 'waste', x: 12, y: -8.5, hw: 4, h: 4.2 },
};

const TUNNELS = [
  ['mouth', 'a', [[5.6, 0], [4.8, -0.25], [4.5, -1.4], [4.3, -3.4], [3, -6.6], [0.6, -9.6], [-2.6, -11]]],
  ['a', 'b', [[-1.2, -11], [0.2, -11.5], [0.5, -13], [0.5, -17.5], [1, -20.2], [2.8, -21]]],
  ['b', 'c', [[4, -21], [2.8, -21], [0.5, -21.4], [-1.8, -22], [-3.4, -22]]],
  ['a', 'w', [[-1.2, -11], [0.2, -11.5], [0.9, -13.2], [3, -13.9], [6, -12.4], [8.4, -9.7], [9.8, -8.6], [11, -8.5]]],
];
const JOINTS = {
  b: [[15, -21], [18, -21.4], [21, -21]], 
  a: [[15, -11], [18, -11.4], [21, -11]], 
  down: [[11, -21], [12.2, -21.05], [13.3, -21.6], [13.6, -23], [13.6, -34], [13.8, -36.9], [14.4, -37.85], [15.4, -38]], 
};
export const HOLE = { x: 3.2, r: 1.4 }; 


export const holeAt = (mouth) => mouth.hole.x + (mouth.away ? -0.3 : 0.3);


const inWay = (mouth, x, z) => (Math.abs(x - holeAt(mouth)) / 2.05) ** 3 + (Math.abs(z) / 2.15) ** 3 - 1;


const ROUNDER = 2.3, uneven = (x, z) => { const a = Math.atan2(z, x); return 1.03 + 0.03 * Math.sin(3 * a + 1) + 0.02 * Math.sin(7 * a + 2); };
export const inHole = (mouth, x, z) => { const u = x - holeAt(mouth), k = uneven(u, z); return (Math.abs(u) / 2.2 / k) ** ROUNDER + (Math.abs(z) / 2.3 / k) ** ROUNDER - 1; };


export function besideHole(home, x, z, drawn = false) {
  for (const m of home.mouths) { const f = (drawn ? inHole : inWay)(m, x, z); if (f < 0) { const c = holeAt(m), k = Math.max(0.001, 1 + f) ** (-1 / (drawn ? ROUNDER : 3)) ; return [c + (x - c) * k, z * k]; } }
  return [x, z];
}

export const mirrored = (col, row) => ((col + row) & 1) !== 0;


export const lowPlants = (col) => [[1, -5, 'rose', 2.6], [2, 8, 'mint', 2], [3, 16, 'bramble', 1.8]].map(([k, x, kind, h]) => ({ x: col * MODULE.w + (x + (hash(col, k) - 0.5) * 1.6) * (mirrored(col, 0) ? -1 : 1), y: hash(col, k + 9) > 0.4 ? -4.1 : 4.1, kind, h }));
export const roomId = (col, row, k) => `${col}.${row}${k}`;
export const mouthId = (col) => `mouth${col}`;


export function footLine(points, ox, oy, m) {
  const p = points.map(([x, y]) => [ox + x * m, oy + y]);
  let out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.4));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      out.push({ x: f(0), y: f(1) });
    }
  }
  out = evenly(out, 0.4);
  const last = out.length - 1, flip = Math.sign(out[last].x - out[last - 1].x) || 1; 
  out.forEach((s, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(last, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    s.nx = (-(b.y - a.y) / l) * flip; s.ny = ((b.x - a.x) / l) * flip;
  });
  return out;
}
function evenly(pts, gap) {
  const len = lengthOf(pts), n = Math.max(2, Math.round(len / gap)), out = [pts[0]];
  let i = 0, s = 0;
  for (let k = 1; k < n; k++) {
    const to = (len * k) / n;
    for (;;) {
      const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      if (s + l >= to || i === pts.length - 2) { const q = (to - s) / (l || 1); out.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * q, y: pts[i].y + (pts[i + 1].y - pts[i].y) * q }); break; }
      s += l; i++;
    }
  }
  return [...out, pts[pts.length - 1]];
}
export const lengthOf = (pts) => pts.reduce((n, p, i) => n + (i ? Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);


export function buildHome(modules, ways = []) {
  const has = (c, r) => modules.some(([a, b]) => a === c && b === r);
  const rooms = [], edges = [], mouths = [], stones = [];
  const edge = (a, b, pts) => edges.push({ id: `${a}>${b}`, a, b, pts, len: lengthOf(pts) });
  modules.forEach(([col, row], i) => {
    const ox = col * MODULE.w, oy = -row * MODULE.h, m = mirrored(col, row) ? -1 : 1, id = (k) => roomId(col, row, k);
    for (const [k, r] of Object.entries(ROOMS)) {
      if (k === 'w' && i % 3) continue; 
      const h = r.h * (0.93 + 0.12 * hash(col, row, k.charCodeAt(0)));
      const floor = 2 * r.hw * FLOOR * 2 * WALK_Z;
      rooms.push({ id: id(k), kind: r.kind, module: i, m, x: ox + r.x * m, y: oy + r.y, hw: r.hw, h, floor, cap: r.kind === 'garden' ? 60 : 0, ants: r.kind === 'garden' ? Math.floor(floor / FLOOR_PER_ANT) : 0 });
    }
    for (const [a, b, pts] of TUNNELS) {
      if (a === 'mouth' && row) continue;
      if (b === 'w' && i % 3) continue;
      edge(a === 'mouth' ? mouthId(col) : id(a), id(b), footLine(pts, ox, oy, m));
    }
    const side = m > 0 ? 'b' : 'a'; 
    if (has(col + 1, row)) edge(id(side), roomId(col + 1, row, side), footLine(JOINTS[side], ox, oy, 1));
    if (has(col, row + 1)) edge(id('b'), roomId(col, row + 1, 'a'), footLine(JOINTS.down, ox, oy, m));
    if (!row) {
      mouths.push({ id: mouthId(col), col, x: ox + 5.6 * m, away: m > 0 ? 0 : Math.PI, hole: { x: ox + HOLE.x * m, y: 0, r: HOLE.r } });
      stones.push({ x: ox + (-11 + 3 * hash(col, 1)) * m, y: -2.9, r: 1.3 + 0.5 * hash(col, 2) }, { x: ox + (12 + 3 * hash(col, 3)) * m, y: hash(col, 4) > 0.5 ? 3.2 : -3, r: 1 + 0.4 * hash(col, 5) });
    }
  });
  const cols = modules.filter(([, r]) => !r).map(([c]) => c);
  const x0 = (Math.min(...cols) - 0.5) * MODULE.w, x1 = (Math.max(...cols) + 0.5) * MODULE.w;
  const byId = new Map(rooms.map((r) => [r.id, r])), at = new Map();
  for (const e of edges) for (const n of [e.a, e.b]) at.set(n, [...(at.get(n) ?? []), e]);
  const home = { modules, rooms, edges, mouths, stones, x0, x1, ways: [], bottom: -(Math.max(...modules.map(([, r]) => r)) + 1) * MODULE.h, room: (id) => byId.get(id), edgesAt: (id) => at.get(id) ?? [], paths: new Map(), byId, at };
  for (const w of ways) addWay(home, w);
  return home;
}
export const DEN = { hw: 2.4, h: 2.7 }; 


export function addWay(home, way) {
  const pts = footLine(way.pts, 0, 0, 1), last = pts[pts.length - 1];
  if (!way.to) {
    const r = { id: way.id, kind: 'den', way, module: way.module, m: way.m, x: last.x, y: last.y, hw: DEN.hw, h: DEN.h, floor: 2 * DEN.hw * FLOOR * 2 * WALK_Z, cap: 0, ants: 0 };
    home.rooms.push(r); home.byId.set(r.id, r);
  }
  const e = { id: `${way.from}>${way.id}`, way, a: way.from, b: way.to ?? way.id, pts, len: lengthOf(pts) };
  home.edges.push(e); home.ways.push(way);
  for (const n of [e.a, e.b]) home.at.set(n, [...(home.at.get(n) ?? []), e]);
  home.paths.clear();
}
export function dropWay(home, way) {
  for (const k of ['rooms', 'edges']) home[k] = home[k].filter((o) => o.way !== way);
  home.ways = home.ways.filter((w) => w !== way);
  home.byId.delete(way.id);
  for (const [n, list] of home.at) home.at.set(n, list.filter((e) => e.way !== way));
  home.paths.clear();
}

export function reserved(home, col, row) {
  const has = (c, r) => home.modules.some(([a, b]) => a === c && b === r), out = [];
  for (const c of [col - 1, col]) if (!has(c, row) || !has(c + 1, row)) out.push(footLine(JOINTS[mirrored(c, row) ? 'a' : 'b'], c * MODULE.w, -row * MODULE.h, 1));
  if (!has(col, row + 1)) out.push(footLine(JOINTS.down, col * MODULE.w, -row * MODULE.h, mirrored(col, row) ? -1 : 1));
  return out;
}

export const isOpen = (home, id, dug) => id.startsWith('mouth') || dug.includes(id) || !!home.room(id)?.way?.open;

export function moundOf(room) {
  const first = room.id === '0.0a';
  return { x: room.x + (first ? 0.9 : room.id.endsWith('b') ? -0.8 : 0) * room.m, hw: 4.4, hz: 4.8, h: 3 };
}



export function gardenPlan(room, fill) {
  const m = moundOf(room), k = Math.sqrt(clamp(fill, 0, 1)), hw = m.hw * (0.62 + 0.38 * k), round = 2.2 + 3.8 * k * k;
  return { hz: m.hz * (0.68 + 0.32 * k), round, high: m.h * (0.42 + 0.58 * k), half: (q) => hw * Math.max(0, 1 - Math.abs(q) ** round) ** (1 / round) };
}

export function gardenAt(room, x, z, fill) {
  if (!(fill > 0)) return 0;
  const p = gardenPlan(room, fill), qz = Math.abs(z / p.hz), qx = qz < 1 ? Math.abs(x - moundOf(room).x) / p.half(qz) : 1;
  return qx < 1 ? p.high * (1 - qx ** 2.6) * Math.sqrt(1 - qz ** p.round) : 0;
}

export const whiteOf = (r) => ({ x: moundOf(r).x, y: r.y + 1.2, z: 2, size: 2.4 });

export const queenAt = (c) => { const r = c.home.rooms[0]; return { x: r.x - 5.2 * r.m, y: r.y, z: -2.5, m: r.m }; };

export const heapAt = (r) => ({ x: r.x + r.m * (r.hw * 0.62 - 1), z: -1.7, rx: 1.9, rz: 1.6 });

export const larderAt = (r) => ({ x: r.x + r.m * (r.hw * 0.92 - 1.75), z: -1.8, rx: 1.6, rz: 1.7 });
export const babyRoom = (b) => b.room || '0.0a'; 

export function broodAt(home, b) {
  const p = lieOf(b.place ?? b.id);
  return { x: moundOf(home.room?.(babyRoom(b)) ?? home.rooms[0]).x + p.x, z: 1 + p.z, h: Math.sin(b.id * 5.3) * 0.5 };
}
const PLACES = 34;
function lieOf(n) {
  const ang = n * 2.4, d = 1.2 * (((n + 9) % PLACES) + 0.4) ** 0.3; 
  return { x: Math.cos(ang) * d * 1.15, z: Math.sin(ang) * d * 0.8 };
}



export function freePlace(brood, id, shuns = () => false) {
  const lie = brood.filter((o) => o.id !== id).map((o) => lieOf(o.place ?? o.id));
  let best = null;
  for (let n = id; n < id + PLACES; n++) {
    const p = lieOf(n), room = shuns(n) ? -1 : Math.min(1, ...lie.map((o) => Math.hypot((o.x - p.x) / 1.5, (o.z - p.z) / 0.85))); 
    if (!best || room > best.room) best = { n, room };
    if (room === 1) break;
  }
  return best.n;
}



export function besideCradle(home, cradle, brood, there = [], fill = 0, alone = false) {
  const r = home.room?.(babyRoom(cradle)) ?? home.rooms[0], steep = (x, z) => 2 * Math.abs(gardenAt(r, x + 0.25, z, fill) - gardenAt(r, x - 0.25, z, fill)); 
  const lies = brood.map((b) => broodAt(home, b)), before = (o, x, z, wide) => Math.abs(o.x - x) < wide && o.z > z - 0.9;
  let best = null;
  for (let z = -WALK_Z; z <= WALK_Z - 0.3; z += 0.4) for (let x = cradle.x - 2.5; x <= cradle.x + 2.5; x += 0.5) {
    const cost = 24 * Math.max(0, steep(x, z) - 0.55)  + Math.hypot(x - cradle.x, z - cradle.z) + 20 * lies.filter((o) => before(o, x, z, 1.5)).length + 4 * there.filter((o) => before(o, x, z, 1.8)).length
      + (alone ? 20 * lies.filter((o) => Math.abs(o.x - x) < 1.2 && o.z <= z && o.z > z - 2).length : 0);
    if (!best || cost < best.cost) best = { x, z, cost };
  }
  return { x: best.x, z: best.z };
}


export function besideGrub(home, b, brood, gap, from, there = []) {
  const own = broodAt(home, b), lies = brood.filter((o) => o !== b && babyRoom(o) === babyRoom(b)).map((o) => broodAt(home, o));
  let best = null;
  for (let k = 0; k < 24; k++) {
    const t = (k * Math.PI) / 12, x = own.x + Math.cos(t) * gap, z = clamp(own.z + Math.sin(t) * gap, -WALK_Z, WALK_Z);
    const cost = Math.hypot(x - from.x, z - from.z) * 0.1 + 2 * Math.abs(Math.sin(t)) + (z < own.z - 0.1 ? 6 : 0)  + 5 * lies.filter((o) => Math.abs(o.x - x) < 0.95 && o.z > z && o.z - z < 1.8).length + 2 * lies.filter((o) => Math.hypot(o.x - x, o.z - z) < 0.5).length + 3 * there.filter((o) => Math.hypot(o.x - x, o.z - z) < 1).length;
    if (!best || cost < best.cost) best = { x, z, cost };
  }
  return best;
}



export function inView(home, brood, x, z, s) {
  const q = queenAt({ home }), dx = Math.abs(x - q.x), dz = z - q.z; 
  if (dx < 1.2 + 0.62 * s && dz > -0.6 && dz < 1.9) return false;
  return !brood.some((b) => { if (babyRoom(b) !== '0.0a') return false; const o = broodAt(home, b); return Math.abs(o.x - x) < 0.6 && o.z - z > 0.25 && o.z - z < 1.6; });
}


export function openPlaces(modules) {
  const key = (c, r) => `${c},${r}`, has = new Set(modules.map(([c, r]) => key(c, r))), out = new Map();
  for (const [c, r] of modules) for (const [a, b] of [[c, r + 1], [c + 1, r], [c - 1, r]]) {
    if (!has.has(key(a, b)) && (b === 0 || has.has(key(a, b - 1)))) out.set(key(a, b), [a, b]);
  }
  
  return [...out.values()].sort((p, q) => Math.abs(p[0]) + p[1] - (Math.abs(q[0]) + q[1]) || p[1] - q[1] || q[0] - p[0]);
}

export const onFloor = (room, x) => clamp(x, room.x - room.hw * FLOOR, room.x + room.hw * FLOOR);



export function pathBetween(home, from, to, dug) {
  const key = `${from}|${to}|${dug.length}`;
  if (home.paths.has(key)) return home.paths.get(key);
  const open = (n) => isOpen(home, n, dug);
  const best = new Map([[from, { d: 0 }]]), todo = [from];
  while (todo.length) {
    todo.sort((a, b) => best.get(b).d - best.get(a).d);
    const n = todo.pop();
    if (n === to) break;
    if (n !== from && n.startsWith('mouth')) continue; 
    for (const e of home.edgesAt(n)) {
      if (e.way && !e.way.open) continue;
      const o = e.a === n ? e.b : e.a, d = best.get(n).d + e.len + 6;
      if (open(o) && !(best.get(o)?.d <= d)) { best.set(o, { d, e, prev: n }); if (!todo.includes(o)) todo.push(o); }
    }
  }
  let out = null;
  if (best.has(to)) {
    const legs = [];
    for (let n = to; n !== from; n = best.get(n).prev) legs.unshift({ e: best.get(n).e, way: best.get(n).e.b === n ? 1 : -1 });
    const pts = [];
    for (const { e, way } of legs) {
      const run = way > 0 ? e.pts : e.pts.slice().reverse(), z = pts[pts.length - 1];
      if (z) { const n = Math.ceil(Math.abs(run[0].x - z.x) / 0.4); for (let i = 1; i < n; i++) pts.push({ x: z.x + ((run[0].x - z.x) * i) / n, y: z.y, nx: 0, ny: 1, way: z.way }); } 
      for (const p of run) pts.push({ ...p, way });
    }
    out = measured(pts);
  }
  home.paths.set(key, out);
  return out;
}

function measured(pts) {
  let s = 0;
  pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); p.s = s; });
  return { pts, len: s };
}

export const reversed = (path) => measured(path.pts.map((p) => ({ ...p, way: -p.way })).reverse());


export function along(path, s, hint = 0) {
  const p = path.pts;
  let i = clamp(hint, 0, p.length - 2);
  while (i > 0 && p[i].s > s) i--;
  while (i < p.length - 2 && p[i + 1].s < s) i++;
  const a = p[i], b = p[i + 1], l = b.s - a.s || 1, k = clamp((s - a.s) / l, 0, 1);
  const nx = a.nx + (b.nx - a.nx) * k, ny = a.ny + (b.ny - a.ny) * k, n = Math.hypot(nx, ny) || 1;
  return { i, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, nx: nx / n, ny: ny / n, tx: (b.x - a.x) / l, ty: (b.y - a.y) / l, way: b.way };
}



const ROUND = 2.6; 



export function openness(x, y, parts, worn = true) {
  let d = Infinity, gx = 0, gy = 0;
  const all = []; 
  const put = (v, ux, uy, l) => { if (v > d + ROUND) return; l ||= 1; ux /= l; uy /= l; all.push(v, ux, uy); if (v < d) { d = v; gx = ux; gy = uy; } };
  for (const { r, k, x: cx = r.x } of parts.rooms) {
    const hw = r.hw * k, h = r.h * k, dx = Math.abs((x - cx) / hw), dy = Math.max(0, (y - r.y) / h);
    const q = (dx ** 2.4 + dy ** 2.4) ** (1 / 2.4), roof = (q - 1) * Math.min(hw, h), floor = r.y - y, v = Math.max(roof, floor);
    if (floor > roof) put(v, 0, -1, 1);
    else { const ux = (Math.sign(x - cx) * dx ** 1.4) / hw, uy = dy ** 1.4 / h; put(v, ux, uy, Math.sqrt(ux * ux + uy * uy)); }
  }
  for (const { pts, from, to } of parts.tunnels) {
    let best = Infinity, at = null;
    for (let i = from; i < to; i++) { const p = pts[i], a = x - p.x - p.nx * TUNNEL, b = y - p.y - p.ny * TUNNEL, q = a * a + b * b; if (q < best) { best = q; at = p; } }
    if (at) { const l = Math.sqrt(best); put(l - TUNNEL, x - at.x - at.nx * TUNNEL, y - at.y - at.ny * TUNNEL, l); }
  }
  if (!worn || Math.abs(d) > ROUND) return d;
  let off = 0; 
  for (let i = 0; i < all.length; i += 3) { const near = ROUND - (all[i] - d); if (near > 0) off = Math.max(off, near * near * Math.min(1, 1 - (gx * all[i + 1] + gy * all[i + 2]))); }
  return off > 1e-6 ? d - (off / (4 * ROUND)) * clamp((footAt(x, y, parts) - 0.6) / 1.4, 0, 1) : d;
}

export function footAt(x, y, parts) {
  let q = Infinity;
  for (const { r, k, x: cx = r.x } of parts.rooms) { const a = Math.max(0, Math.abs(x - cx) - r.hw * k), b = y - r.y; q = Math.min(q, a * a + b * b); }
  for (const { pts, from, to } of parts.tunnels) for (let i = from; i < to; i++) { const a = x - pts[i].x, b = y - pts[i].y; q = Math.min(q, a * a + b * b); }
  return Math.sqrt(q);
}
const REACH = 0.45, END = 0.88; 
const roomK = (done) => clamp((done - 0.35) / 0.6, 0, 1), denK = (w) => (0.5 + 0.5 * w.wide) * clamp((w.done - END) / (1 - END), 0, 1);
const tipOf = (n, share) => Math.round(n * clamp(share, 0, 1));
const endAt = (e, id) => (e.a === id ? e.pts[0] : e.pts[e.pts.length - 1]);


export function dugParts(home, dug, dig) {
  const amount = (id) => (dug.includes(id) || id.startsWith('mouth') ? 1 : dig?.id === id ? clamp(dig.done ?? 0, 0, 1) : 0);
  const rooms = [], tunnels = [], first = dig && !home.room(dig.id)?.way && linkTo(home, dig.id, dug);
  for (const r of home.rooms) {
    if (r.way) { const k = denK(r.way); if (k > 0) rooms.push({ r, k }); continue; }
    const k = amount(r.id) < 1 ? roomK(amount(r.id)) : 1;
    if (k <= 0) continue;
    const entry = k < 1 && first ? endAt(first, r.id).x : r.x;
    rooms.push({ r, k, x: entry + (r.x - entry) * k });
  }
  for (const e of home.edges) {
    const n = e.pts.length;
    if (e.way) { const to = tipOf(n, e.way.done / (e.way.to ? 1 : END)); if (to) tunnels.push({ e, pts: e.pts, from: 0, to }); continue; }
    const a = amount(e.a), b = amount(e.b);
    if (a === 1 && b === 1) tunnels.push({ e, pts: e.pts, from: 0, to: n });
    else if (a > 0 && b > 0 && (a === 1 || b === 1)) {
      const m = tipOf(n, e === first ? Math.min(a, b) / REACH : (Math.min(a, b) - 0.8) / 0.2);
      const fromA = (e === first) === (a === 1); 
      if (m) tunnels.push({ e, pts: e.pts, from: fromA ? 0 : n - m, to: fromA ? m : n });
    }
  }
  return { rooms, tunnels };
}

export function facePath(home, dug, dig) {
  const r = home.room(dig.id), way = home.ways.find((w) => w.id === dig.id);
  const e = way ? home.edges.find((q) => q.way === way) : linkTo(home, dig.id, dug), from = way ? way.from : e.a === dig.id ? e.b : e.a;
  const n = e.pts.length, run = e.a === from ? e.pts : e.pts.slice().reverse();
  const tip = tipOf(n, way ? way.done / (way.to ? 1 : END) : dig.done / REACH), to = Math.max(3, tip - 2);
  const pts = run.slice(0, to).map((p) => ({ ...p, way: 1 })), k = way ? (way.to ? 0 : denK(way)) : roomK(dig.done);
  if (k > 0 && tip === n) { 
    const p = pts[pts.length - 1], q = run[n - 1], dir = Math.sign(q.x - p.x) || 1, cx = way ? r.x : q.x + (r.x - q.x) * k;
    const far = cx + dir * Math.max(0, r.hw * k * 0.9 - 0.9), m = Math.ceil(Math.abs(far - p.x) / 0.4);
    if ((far - p.x) * dir > 0) for (let i = 1; i <= m; i++) pts.push({ x: p.x + ((far - p.x) * i) / m, y: i / m > 0.2 ? r.y : p.y + ((r.y - p.y) * i) / m / 0.2, nx: 0, ny: 1, way: 1 });
  }
  return { from, path: measured(pts) };
}

export const linkTo = (home, id, dug) => home.edgesAt(id).find((e) => !e.way && dug.includes(e.a === id ? e.b : e.a));




export function roots(parts) {
  const out = [];
  for (const { pts, from, to } of parts.tunnels) {
    let run = [];
    for (let i = from; i < to; i++) {
      const p = pts[i], bare = p.y < -0.6 && openness(p.x - p.nx * 0.3, p.y - p.ny * 0.3, parts) < -0.02;
      if (bare) run.push(p);
      if ((!bare || i === to - 1) && run.length) { if (run.length > 1 && run.some((q) => openness(q.x - q.nx * 0.45, q.y - q.ny * 0.45, parts) < -0.12)) out.push(run); run = []; }
    }
  }
  return out;
}
