






























export const DECK = Object.freeze({
  width: 3.2,          
  
  
  
  
  
  
  
  height: 2.95,
  
  
  longRun: [15, 22],
  
  
  crossRun: [7, 12],
  
  
  legs: 5,
  roomW: 6.4,          
  roomD: 6.4,
  doorW: 1.6,
});




function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}











export const seededRng = rng;

const lerp = (a, b, t) => a + (b - a) * t;







export function buildLevel(seed = 1, opt = {}) {
  const cfg = { ...DECK, ...opt };
  const r = rng(seed);
  const runs = [];
  const rooms = [];

  let x = 0; let z = 0;
  
  
  for (let leg = 0; leg < cfg.legs; leg += 1) {
    const len = leg === 0
      ? cfg.longRun[1]
      : lerp(cfg.longRun[0], cfg.longRun[1], r());
    runs.push({ axis: 'z', x0: x, z0: z, x1: x, z1: z + len, w: cfg.width });
    z += len;

    if (leg === cfg.legs - 1) break;      

    
    
    const dir = r() < 0.5 ? 1 : -1;
    const cross = lerp(cfg.crossRun[0], cfg.crossRun[1], r());
    runs.push({ axis: 'x', x0: x, z0: z, x1: x + dir * cross, z1: z, w: cfg.width });
    x += dir * cross;
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const BAY = { w: 3.0, d: 3.4, car: 3.1 };
  
  
  
  
  
  r();
  const head = runs[0];
  
  
  
  
  
  
  const mouthZ = head.z0 - cfg.width / 2;
  const bays = [
    {
      kind: 'arrival',
      x0: head.x0 - BAY.w / 2,
      x1: head.x0 + BAY.w / 2,
      z0: mouthZ - BAY.d,
      z1: mouthZ,
      
      
      side: 0,
      
      
      
      
      car: { x: head.x0, z: mouthZ - BAY.d + BAY.car / 2, face: { x: 0, z: 1 } },
    },
    {
      kind: 'departure',
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      x0: x - BAY.w / 2,
      x1: x + BAY.w / 2,
      z0: z + cfg.width / 2,
      z1: z + cfg.width / 2 + BAY.d,
      side: 0,
      car: { x, z: z + cfg.width / 2 + BAY.d - BAY.car / 2, face: { x: 0, z: -1 } },
    },
  ];
  
  
  const exit = { x, z: z + cfg.width / 2 - 0.5 };
  
  
  
  
  
  
  
  
  
  const start = { x: head.x0, z: mouthZ + 1.5 };

  
  
  
  
  
  
  const forward = runs.filter((q) => q.axis === 'z');
  const safeOn = forward[Math.max(1, Math.floor(forward.length / 2))];
  rooms.push(makeRoom(safeOn, 'safe', r() < 0.5 ? 1 : -1, 0.55, cfg));

  
  
  
  
  
  
  const candidates = forward.filter((q) => q !== safeOn && q !== forward[0]);
  const count = candidates.length > 1 && r() < 0.7 ? 2 : 1;
  for (let i = 0; i < count && i < candidates.length; i += 1) {
    const on = candidates[Math.floor(r() * candidates.length * 0.999)] || candidates[i];
    if (rooms.some((m) => m.on === on)) continue;
    const roll = r();
    rooms.push({
      ...makeRoom(on, 'back', r() < 0.5 ? 1 : -1, lerp(0.3, 0.75, r()), cfg),
      
      
      
      
      
      
      
      
      
      
      
      contents: i === 0 ? 'item' : (roll < 0.5 ? 'enemy' : 'empty'),
    });
  }

  const plan = { runs, rooms, bays };
  const halls = cfg.halls === false ? [] : planHalls(plan, seed, cfg);

  return {
    seed, runs, rooms, start, exit, bays, halls,
    width: cfg.width,
    height: cfg.height,
    length: runs.reduce((n, q) => n + Math.hypot(q.x1 - q.x0, q.z1 - q.z0), 0),
  };
}




























export const HALL = Object.freeze({
  depth: 6.4,        
  segs: 3,           
  seg: 3.2,          
  endClear: 0.6,     
  margin: 0.5,       
  salt: 7_771,
  chanceSecond: 0.5,
});


export function wallGrid(plan, i, width = DECK.width) {
  const run = plan.runs[i];
  const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0);
  const half = width / 2;
  const t0 = i === 0 ? -half : half;
  const t1 = i === plan.runs.length - 1 ? len + half : len - half;
  const span = t1 - t0;
  const count = Math.max(1, Math.round(span / HALL.seg));
  return { t0, t1, span, count, seg: span / count, len };
}

const overlaps = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;

function planHalls(plan, seed, cfg) {
  const r = rng(seed + HALL.salt);
  const half = cfg.width / 2;
  const forward = plan.runs.map((q, i) => ({ q, i })).filter((o) => o.q.axis === 'z');
  const options = [];
  for (const { q, i } of forward.slice(1)) {
    const g = wallGrid(plan, i, cfg.width);
    for (let a = 0; a + HALL.segs <= g.count; a += 1) {
      const ta = g.t0 + a * g.seg; const tb = ta + HALL.segs * g.seg;
      if (ta < half + HALL.endClear || tb > g.len - half - HALL.endClear) continue;
      for (const side of [-1, 1]) {
        const edge = q.x0 + side * half;
        const z0 = q.z0 + ta; const z1 = q.z0 + tb;
        const hall = {
          kind: 'hall', run: i, on: q, side,
          x0: side > 0 ? edge : edge - HALL.depth,
          x1: side > 0 ? edge + HALL.depth : edge,
          z0, z1,
          open: { x: edge, z0, z1 },
        };
        options.push(hall);
      }
    }
  }
  const clear = (h, taken) => {
    if (plan.rooms.some((m) => overlaps(h, m, HALL.margin))) return false;
    if ((plan.bays || []).some((b) => overlaps(h, b, HALL.margin))) return false;
    if (plan.runs.some((q, j) => j !== h.run && overlaps(h, runRect(q), HALL.margin))) return false;
    if (taken.some((t) => overlaps(h, t, HALL.margin) || t.run === h.run)) return false;
    return true;
  };
  const want = 1 + (r() < HALL.chanceSecond ? 1 : 0);
  const out = [];
  for (let n = 0; n < want; n += 1) {
    const ok = options.filter((h) => clear(h, out));
    if (!ok.length) break;
    out.push(ok[Math.floor(r() * ok.length * 0.999)]);
  }
  return out;
}







export function hallMouthAt(level, x, z, slack = 0.35) {
  for (const h of level.halls || []) {
    if (Math.abs(x - h.open.x) <= slack && z >= h.open.z0 - slack && z <= h.open.z1 + slack) return h;
  }
  return null;
}

function makeRoom(on, kind, side, t, cfg) {
  
  const z = lerp(on.z0, on.z1, t);
  const doorX = on.x0 + side * (cfg.width / 2);
  return {
    kind,
    on,
    side,
    
    x0: side > 0 ? doorX : doorX - cfg.roomW,
    x1: side > 0 ? doorX + cfg.roomW : doorX,
    z0: z - cfg.roomD / 2,
    z1: z + cfg.roomD / 2,
    door: { x: doorX, z, w: cfg.doorW },
  };
}



















export function runRect(run) {
  const h = run.w / 2;
  return run.axis === 'z'
    ? {
      x0: run.x0 - h,
      x1: run.x0 + h,
      z0: Math.min(run.z0, run.z1) - h,
      z1: Math.max(run.z0, run.z1) + h,
    }
    : {
      x0: Math.min(run.x0, run.x1) - h,
      x1: Math.max(run.x0, run.x1) + h,
      z0: run.z0 - h,
      z1: run.z0 + h,
    };
}

const inRect = (r, x, z, pad) => x >= r.x0 + pad && x <= r.x1 - pad
  && z >= r.z0 + pad && z <= r.z1 - pad;















const BAY_MOUTH = Object.freeze({ reach: 1.6 });





export function innerCorner(runs, i, first, last, nx, nz) {
  const way = (r) => { const m = Math.hypot(r.x1 - r.x0, r.z1 - r.z0) || 1; return { x: (r.x1 - r.x0) / m, z: (r.z1 - r.z0) / m }; };
  const from = first && i > 0 ? way(runs[i - 1]) : null; const to = last && i < runs.length - 1 ? way(runs[i + 1]) : null;
  return !!(from && -(from.x * nx + from.z * nz) > 0.5) || !!(to && to.x * nx + to.z * nz > 0.5);
}

export function insideLevel(level, x, z, pad = 0.4) {
  for (const run of level.runs) if (inRect(runRect(run), x, z, pad)) return true;
  
  
  
  
  
  
  if (level.bays) {
    for (const b of level.bays) {
      if (inRect(b, x, z, pad)) return true;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const f = b.car.face;
      const R = BAY_MOUTH.reach + 1.2;
      const ox = b.car.x + f.x * R; const oz = b.car.z + f.z * R;
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      const p = Math.min(pad, 0.25);
      const bridged = f.x !== 0
        ? (x >= Math.min(b.car.x, ox) + p && x <= Math.max(b.car.x, ox) - p
          && z >= b.z0 + pad && z <= b.z1 - pad)
        : (z >= Math.min(b.car.z, oz) + p && z <= Math.max(b.car.z, oz) - p
          && x >= b.x0 + pad && x <= b.x1 - pad);
      if (bridged) return true;
    }
  }
  
  
  
  
  for (const h of level.halls || []) {
    if (inRect(h, x, z, pad)) return true;
    const p = Math.min(pad, 0.25);
    if (x >= h.open.x - 0.8 + p && x <= h.open.x + 0.8 - p
      && z >= h.open.z0 + pad && z <= h.open.z1 - pad) return true;
  }
  for (const m of level.rooms) {
    if (inRect(m, x, z, pad)) return true;
    
    
    
    const d = m.door;
    const dr = m.side > 0
      ? { x0: d.x - 0.7, x1: d.x + 0.7, z0: d.z - d.w / 2, z1: d.z + d.w / 2 }
      : { x0: d.x - 0.7, x1: d.x + 0.7, z0: d.z - d.w / 2, z1: d.z + d.w / 2 };
    if (inRect(dr, x, z, Math.min(pad, 0.25))) return true;
  }
  return false;
}






export function insideTest(level, pad = 0.4) {
  const p = Math.min(pad, 0.25);
  const list = [];
  const add = (r, px, pz) => list.push(r.x0 + px, r.x1 - px, r.z0 + pz, r.z1 - pz);
  for (const run of level.runs) add(runRect(run), pad, pad);
  for (const b of level.bays || []) {
    add(b, pad, pad);
    const f = b.car.face; const R = BAY_MOUTH.reach + 1.2;
    const ox = b.car.x + f.x * R; const oz = b.car.z + f.z * R;
    if (f.x !== 0) add({ x0: Math.min(b.car.x, ox), x1: Math.max(b.car.x, ox), z0: b.z0, z1: b.z1 }, p, pad);
    else add({ x0: b.x0, x1: b.x1, z0: Math.min(b.car.z, oz), z1: Math.max(b.car.z, oz) }, pad, p);
  }
  for (const h of level.halls || []) {
    add(h, pad, pad);
    add({ x0: h.open.x - 0.8, x1: h.open.x + 0.8, z0: h.open.z0, z1: h.open.z1 }, p, pad);
  }
  for (const m of level.rooms) {
    add(m, pad, pad);
    const d = m.door;
    add({ x0: d.x - 0.7, x1: d.x + 0.7, z0: d.z - d.w / 2, z1: d.z + d.w / 2 }, p, p);
  }
  const R4 = Float64Array.from(list); const n = R4.length;
  let hit = 0;   
  return (x, z) => {
    if (n && x >= R4[hit] && x <= R4[hit + 1] && z >= R4[hit + 2] && z <= R4[hit + 3]) return true;
    for (let i = 0; i < n; i += 4) {
      if (x >= R4[i] && x <= R4[i + 1] && z >= R4[i + 2] && z <= R4[i + 3]) { hit = i; return true; }
    }
    return false;
  };
}









const NO_PROPS = Object.freeze([]);


export const PROP_SLACK = 1e-4;



















export function clearOfProps(obstacles, x, z) {
  for (let i = 0; i < obstacles.length; i += 1) {
    const o = obstacles[i];
    if (o.halfLen !== undefined) {
      if (rectDistance(o, x, z) < o.r) return false;
      continue;
    }
    const dx = x - o.x; const dz = z - o.z;
    if (dx * dx + dz * dz < o.r * o.r) return false;
  }
  return true;
}






















export function rectDistance(o, x, z) {
  const dx = x - o.x; const dz = z - o.z;
  const a = dx * o.ax + dz * o.az;
  const f = dx * o.fx + dz * o.fz;
  const qa = Math.max(0, Math.abs(a) - o.halfLen);
  const qf = Math.max(0, Math.abs(f) - o.halfThick);
  return Math.hypot(qa, qf);
}













export function nearestOnRect(o, x, z) {
  const dx = x - o.x; const dz = z - o.z;
  const a = Math.max(-o.halfLen, Math.min(dx * o.ax + dz * o.az, o.halfLen));
  const f = Math.max(-o.halfThick, Math.min(dx * o.fx + dz * o.fz, o.halfThick));
  return { x: o.x + o.ax * a + o.fx * f, z: o.z + o.az * a + o.fz * f };
}


export function firstBlocking(obstacles, x, z) {
  for (let i = 0; i < obstacles.length; i += 1) {
    const o = obstacles[i];
    if (o.halfLen !== undefined) {
      if (rectDistance(o, x, z) < o.r) return o;
      continue;
    }
    const dx = x - o.x; const dz = z - o.z;
    if (dx * dx + dz * dz < o.r * o.r) return o;
  }
  return null;
}

export function pushOutOfProps(obstacles, x, z, slack = 0) {
  
  
  
  
  
  
  
  
  let px = x; let pz = z;
  for (let i = 0; i < obstacles.length; i += 1) {
    const o = obstacles[i];
    if (o.halfLen !== undefined) {
      
      
      
      
      
      const d = rectDistance(o, px, pz);
      if (d >= o.r) continue;
      const dx = px - o.x; const dz = pz - o.z;
      const a = dx * o.ax + dz * o.az;
      const f = dx * o.fx + dz * o.fz;
      if (d < 1e-6) {
        const s = f >= 0 ? 1 : -1;
        px = o.x + a * o.ax + s * (o.halfThick + o.r) * o.fx;
        pz = o.z + a * o.az + s * (o.halfThick + o.r) * o.fz;
        continue;
      }
      
      
      const ca = Math.max(-o.halfLen, Math.min(o.halfLen, a));
      const cf = Math.max(-o.halfThick, Math.min(o.halfThick, f));
      const sx = o.x + ca * o.ax + cf * o.fx; const sz = o.z + ca * o.az + cf * o.fz;
      const nx = (px - sx) / d; const nz = (pz - sz) / d;
      px = sx + nx * (o.r + slack); pz = sz + nz * (o.r + slack);
      continue;
    }
    const dx = px - o.x; const dz = pz - o.z;
    const d = Math.hypot(dx, dz);
    if (d >= o.r) continue;
    
    
    
    if (d < 1e-6) { px = o.x + o.r + slack; pz = o.z; continue; }
    px = o.x + (dx / d) * (o.r + slack);
    pz = o.z + (dz / d) * (o.r + slack);
  }
  return { x: px, z: pz };
}















export function moveInLevel(level, from, dx, dz, pad = 0.4, obstacles = NO_PROPS) {
  const ok = (x, z) => insideLevel(level, x, z, pad)
    && (obstacles.length === 0 || clearOfProps(obstacles, x, z));
  const both = { x: from.x + dx, z: from.z + dz };
  if (ok(both.x, both.z)) return both;
  
  
  
  
  
  
  
  
  
  
  
  
  const slides = [];
  const slideX = { x: from.x + dx, z: from.z };
  const slideZ = { x: from.x, z: from.z + dz };
  if (ok(slideX.x, slideX.z)) slides.push(slideX);
  if (ok(slideZ.x, slideZ.z)) slides.push(slideZ);
  if (obstacles.length) {
    
    
    for (const p of [both, slideX, slideZ]) {
      const out = pushOutOfProps(obstacles, p.x, p.z, PROP_SLACK);
      if ((out.x !== p.x || out.z !== p.z) && ok(out.x, out.z)) slides.push(out);
    }
  }
  let best = null; let gain = 1e-9;
  for (const p of slides) {
    const g = (p.x - from.x) * dx + (p.z - from.z) * dz;
    if (g > gain) { gain = g; best = p; }
  }
  if (best) return best;
  
  
  
  if (obstacles.length && !clearOfProps(obstacles, from.x, from.z)) {
    const out = pushOutOfProps(obstacles, from.x, from.z, PROP_SLACK);
    if (insideLevel(level, out.x, out.z, pad)) return out;
  }
  return { x: from.x, z: from.z };
}









export function runAt(level, x, z) {
  let best = 0; let bestD = Infinity;
  for (let i = 0; i < level.runs.length; i += 1) {
    const r = runRect(level.runs[i]);
    const cx = Math.max(r.x0, Math.min(x, r.x1));
    const cz = Math.max(r.z0, Math.min(z, r.z1));
    const d = (x - cx) ** 2 + (z - cz) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}


export function progressAt(level, x, z) {
  const i = runAt(level, x, z);
  let done = 0;
  for (let k = 0; k < i; k += 1) {
    const q = level.runs[k];
    done += Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
  }
  const q = level.runs[i];
  const along = q.axis === 'z'
    ? (z - q.z0) * Math.sign(q.z1 - q.z0 || 1)
    : (x - q.x0) * Math.sign(q.x1 - q.x0 || 1);
  return done + Math.max(0, along);
}








export function pointBehind(level, x, z, back) {
  let want = progressAt(level, x, z) - back;
  if (want < 0) want = 0;
  let done = 0;
  for (const q of level.runs) {
    const len = Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
    if (done + len >= want) {
      const t = len > 0 ? (want - done) / len : 0;
      return { x: lerp(q.x0, q.x1, t), z: lerp(q.z0, q.z1, t) };
    }
    done += len;
  }
  return { x: level.exit.x, z: level.exit.z };
}




















export function chaseWaypoint(level, from, to, lookahead = 3) {
  const pf = progressAt(level, from.x, from.z);
  const pt = progressAt(level, to.x, to.z);
  const delta = pt - pf;
  
  if (Math.abs(delta) <= lookahead) return { x: to.x, z: to.z };
  
  
  return pointBehind(level, from.x, from.z, -Math.sign(delta) * lookahead);
}



























export function routeLength(level) {
  return level.runs.reduce((n, q) => n + Math.hypot(q.x1 - q.x0, q.z1 - q.z0), 0);
}






export function routePointAt(level, progress) {
  const want = Math.max(0, progress);
  let done = 0;
  for (let i = 0; i < level.runs.length; i += 1) {
    const q = level.runs[i];
    const len = Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
    const last = i === level.runs.length - 1;
    if (done + len >= want || last) {
      const t = len > 0 ? Math.min(1, Math.max(0, (want - done) / len)) : 0;
      return {
        x: lerp(q.x0, q.x1, t),
        z: lerp(q.z0, q.z1, t),
        run: i,
        t,
        dir: { x: len > 0 ? (q.x1 - q.x0) / len : 0, z: len > 0 ? (q.z1 - q.z0) / len : 1 },
      };
    }
    done += len;
  }
  
  
  return { x: 0, z: 0, run: 0, t: 0, dir: { x: 0, z: 1 } };
}







export function wallPointAt(level, progress, side = 1) {
  const p = routePointAt(level, progress);
  const q = level.runs[p.run];
  const h = q.w / 2;
  const s = side >= 0 ? 1 : -1;
  return q.axis === 'z'
    ? { x: p.x + s * h, z: p.z, nx: -s, nz: 0, run: p.run, t: p.t, side: s }
    : { x: p.x, z: p.z + s * h, nx: 0, nz: -s, run: p.run, t: p.t, side: s };
}







export function corners(level) {
  const out = [];
  let done = 0;
  for (let i = 0; i < level.runs.length - 1; i += 1) {
    const q = level.runs[i];
    done += Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
    out.push({ index: i + 1, x: q.x1, z: q.z1, progress: done, runBefore: i, runAfter: i + 1 });
  }
  return out;
}
