






import { DT, T, ATTACK, MACHINES, PLACES } from './data.js';

const RAD = Math.PI / 180;
export const IDLE = Object.freeze({ x: 0, y: 0, boost: false, attack: false, burst: false });
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const bearing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); 
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y); 
const MID = T.height / 2;
const topOf = w => (w.stage <= 0 ? 0 : w.stage === T.tower.stages - 1 ? w.top : w.top * T.tower.stump);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function rand(s) { 
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createBout({ seed = 1, machines = ['lancer', 'bulwark'], place = PLACES.crossroads, dials = [], teams = null, room = false } = {}) {
  const P = place || { id: 'open', radius: T.field.duel, towers: [] }, n = machines.length;
  const R = n > 2 ? P.radius * 0.7 : T.bout.apart / 2;
  const s = {
    t: 0, rng: seed | 0, room, radius: P.radius, over: null, events: [], shots: [], nextShot: 1,
    towers: P.towers.map(([x, z, h, top = T.tower.height], id) => ({ id, x, z, h, top, stage: T.tower.stages - 1, hp: T.tower.hp })),
    units: machines.map((m, id) => {
      const a = (id / n) * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R, k = dials[id] || {};
      return {
        id, machine: m, team: teams ? teams[id] : id, x: Math.abs(x) < 1e-9 ? 0 : x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: wrap(a + Math.PI), lock: -1,
        ap: T.ap, parts: { ...T.part }, broken: { gun: false, blade: false, back: false },
        gauge: 1, rest: 9, vent: 0, boosting: false, air: false, hang: 0, land: 0, surge: 0, burst: 0,
        act: null, cool: 0, held: 0, holdT: 0, want: 0, stagger: 0, steady: 0, freeze: 0, clash: 9,
        down: false, crashed: false, was: { boost: false, attack: false, burst: false },
        turnK: k.turn ?? 1, spread: k.spread ?? 0, cue: k.cue ?? 0,
      };
    }),
  };
  for (const u of s.units) u.lock = nearest(s, u);
  return s;
}

function nearest(s, u) {
  let best = u.lock, d = Infinity;
  for (const o of s.units) if (o !== u && !o.down && o.team !== u.team && dist(o, u) < d) { d = dist(o, u); best = o.id; }
  return best;
}

export function struckPart(u, fromX, fromZ) {
  const a = wrap(bearing(u, { x: fromX, z: fromZ }) - u.yaw) / RAD, w = Math.abs(a);
  return w <= T.side.chest ? 'chest' : w >= T.side.back ? 'back' : a > 0 ? 'blade' : 'gun';
}

function hurt(s, u, n, from, o = {}) {
  if (u.down || s.over) return;
  if (from.burst > 0) n = Math.round(n * T.surge.dmg);
  if (u.burst <= 0) u.surge = Math.min(1, u.surge + n / T.surge.taken);
  if (from.burst <= 0) from.surge = Math.min(1, from.surge + n / T.surge.dealt);
  const part = o.part || struckPart(u, o.x ?? from.x, o.z ?? from.z);
  u.ap = Math.max(0, u.ap - n);
  s.events.push({ k: 'hit', id: u.id, by: from.id, part, n, x: o.x ?? from.x, y: o.y ?? u.y + MID, z: o.z ?? from.z, how: o.how });
  let stop = !!o.stagger;
  if (part !== 'chest' && !u.broken[part]) {
    u.parts[part] = Math.max(0, u.parts[part] - n);
    if (u.parts[part] === 0) { u.broken[part] = true; stop = true; s.events.push({ k: 'break', id: u.id, by: from.id, part }); }
  }
  if (stop && u.steady <= 0) {
    u.stagger = T.stagger; u.steady = T.stagger + T.steady; u.act = null; u.holdT = 0;
    const b = bearing(from, u), push = o.push ?? 18; u.vx = Math.sin(b) * push; u.vz = Math.cos(b) * push;
  }
  if (o.stagger) { u.freeze = Math.max(u.freeze, T.freeze); from.freeze = Math.max(from.freeze || 0, T.freeze); }
  if (u.ap <= 0) { u.down = true; u.act = null; u.stagger = 0; s.events.push({ k: 'down', id: u.id, by: from.id }); }
}

function hurtTower(s, w, n) {
  if (w.stage <= 0) return;
  w.hp -= n; s.events.push({ k: 'tower', id: w.id, stage: w.stage });
  if (w.hp <= 0) { w.stage--; w.hp = T.tower.hp; s.events.push({ k: 'fall', id: w.id, stage: w.stage }); }
}

function begin(s, u, k, extra = {}) {
  u.act = { k, t: -u.cue * DT, n: 0, ...extra }; u.want = 0;
  if (k === 'rush') { u.gauge = Math.max(0, u.gauge - T.gauge.rush); u.rest = 0; }
  s.events.push({ k: 'act', id: u.id, act: k, cue: u.cue });
}

function chooseAttack(s, u, foe, I) {
  const d = gap(u, foe);
  if (u.clash >= T.clash.from && u.clash <= T.clash.until) { u.clash = 9; if (foe.clash < 9) foe.clash = 9; return begin(s, u, 'dash', { sure: true, t: 0 }); }
  if (u.boosting && I.y > 0.5 && I.y > Math.abs(I.x) && d > T.near) return begin(s, u, 'rush');
  if (d <= T.near) return begin(s, u, u.broken.blade ? 'charge' : 'cut');
  if (u.boosting && !u.broken.gun) return begin(s, u, 'dash');
  return begin(s, u, u.broken.gun ? 'chest' : 'gun');
}

function fire(s, u, foe, k) {
  const A = ATTACK[k], i = u.act.n - 1, d = dist(u, foe), lead = (A.lead || 0) * d / A.speed;
  
  let a = bearing(u, { x: foe.x + foe.vx * lead, z: foe.z + foe.vz * lead });
  a += (rand(s) - 0.5) * 2 * (A.spread + u.spread) * RAD;
  if (A.fan) a += (i - (A.at.length - 1) / 2) * (A.fan / (A.at.length - 1)) * RAD;
  const y = u.y + MID, up = foe.y + MID + foe.vy * lead * 0.5 - y; 
  s.shots.push({
    id: s.nextShot++, owner: u.id, foe: foe.id, k, x: u.x + Math.sin(a) * 6, y, z: u.z + Math.cos(a) * 6, a, e: up / Math.max(6, d - 6), v: A.speed, life: A.life, dmg: A.dmg,
    homing: A.homing || 0, sure: u.act.sure || false, i, age: 0,
  });
  s.events.push({ k: 'shot', id: u.id, act: k, i });
}

function cutLands(s, u, foe, A, rush) {
  if (gap(u, foe) > A.reach || foe.down) return;
  const o = foe.act;
  if (o && o.k === 'cut' && u.act.k === 'cut' && Math.abs(o.t - ATTACK.cut.hit) <= T.clash.window) {
    const b = bearing(u, foe), v = 62;
    for (const [m, sign] of [[u, -1], [foe, 1]]) { m.vx = Math.sin(b) * v * sign; m.vz = Math.cos(b) * v * sign; m.act = null; m.freeze = T.clash.hold; m.clash = 0; m.want = 0; m.cool = 0; m.holdT = 0; }
    s.events.push({ k: 'clash', id: u.id, by: foe.id, x: (u.x + foe.x) / 2, y: (u.y + foe.y) / 2 + MID, z: (u.z + foe.z) / 2 });
    return true;
  }
  hurt(s, foe, rush ? ATTACK.rush.dmg : A.dmg, u, { stagger: true, push: 34, how: u.act.k });
  return false;
}

function drive(s, u, I, dt) {
  const foe = s.units[u.lock], was = u.was;
  u.was = { boost: !!I.boost, attack: !!I.attack, burst: !!I.burst };
  if (u.down) { const k = u.air ? 0.99 : 0.9; u.vx *= k; u.vz *= k; u.vy = Math.max(-46, u.vy - 60 * dt); u.boosting = false; u.burst = 0; return; }
  u.land = Math.max(0, u.land - dt); u.burst = Math.max(0, u.burst - dt);
  if (I.burst && !was.burst && u.surge >= 1 && u.burst <= 0) { u.burst = T.surge.time; u.surge = 0; u.vent = 0; u.gauge = 1; s.events.push({ k: 'burst', id: u.id }); }
  u.cool = Math.max(0, u.cool - dt); u.held = Math.max(0, u.held - dt); u.want = Math.max(0, u.want - dt);
  u.steady = Math.max(0, u.steady - dt); u.clash = Math.min(9, u.clash + dt);
  const pressB = I.boost && !was.boost, pressA = I.attack && !was.attack, letA = !I.attack && was.attack;

  
  if (u.vent > 0) {
    const inTo = T.vent.time - u.vent;
    u.vent = Math.max(0, u.vent - dt);
    if (pressB && inTo >= T.vent.from && inTo <= T.vent.to) { u.vent = 0; u.gauge = T.vent.gives; u.rest = 9; s.events.push({ k: 'cleanVent', id: u.id }); }
  }
  const sliding = u.clash < T.clash.from, stopped = u.stagger > 0;
  u.stagger = Math.max(0, u.stagger - dt);
  const free = !stopped && !sliding && u.land <= 0;

  
  if (pressA) { u.want = T.buffer; u.holdT = 0; }
  if (I.attack) u.holdT += dt;
  const M = MACHINES[u.machine];
  u.charged = I.attack && u.holdT >= T.hold && u.held <= 0 && !u.broken[M.heldArm];
  if (free && u.vent <= 0 && foe && !foe.down) {
    if (letA && u.holdT >= T.hold && u.held <= 0 && !u.broken[M.heldArm] && !(u.act && u.act.k === 'rush')) { begin(s, u, M.held); u.held = T.heldReload; }
    else if (u.want > 0 && !u.act && u.cool <= 0) chooseAttack(s, u, foe, I);
  }
  if (letA) u.holdT = 0;

  
  const face = foe ? bearing(u, foe) : u.yaw, fx = Math.sin(face), fz = Math.cos(face); 
  let mx = -fz * I.x + fx * I.y, mz = fx * I.x + fz * I.y; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const light = (1 + T.lighter * ((u.broken.gun ? 1 : 0) + (u.broken.blade ? 1 : 0))) * (u.burst > 0 ? T.surge.speed : 1);
  const act = u.act, melee = act && (act.k === 'cut' || act.k === 'charge' || act.k === 'rush') && act.t >= 0;
  u.boosting = free && I.boost && u.vent <= 0 && u.gauge > 0 && !melee;
  let speed = (u.air ? T.fly.drift : T.walk) * light, settle = T.toWalk, vy = 0, hang = false;
  if (u.boosting) { vy = ml < 0.2 ? T.fly.rise : u.y < T.fly.cruise ? Math.min(T.fly.climb, (T.fly.cruise - u.y) * 5) : 0; if (ml < 0.2) { mx = 0; mz = 0; } else { const l = Math.hypot(mx, mz); mx /= l; mz /= l; } speed = T.boost * light; settle = T.toBoost; }
  let wx = mx * speed, wz = mz * speed;

  
  if (act) {
    act.t += dt;
    const A = ATTACK[act.k], d = foe ? gap(u, foe) : 99, chase = foe ? clamp((foe.y - u.y) * 7, -T.fly.chase, T.fly.chase) : 0; hang = true; 
    if (act.k === 'rush' && act.t >= 0) {
      if (act.a === undefined) act.a = face;
      act.a += clamp(wrap(face - act.a), -A.steer * RAD * dt, A.steer * RAD * dt);
      wx = Math.sin(act.a) * T.rush * light; wz = Math.cos(act.a) * T.rush * light; settle = 0.15; vy = chase;
      if (d < A.from || act.t > A.time) { u.act = { k: u.broken.blade ? 'charge' : 'cut', t: ATTACK.cut.hit - 0.1, n: 0, rush: true }; }
    } else if ((act.k === 'cut' || act.k === 'charge') && act.t >= 0) {
      const go = d > T.radius * 2 + 2 && act.t < A.hit ? A.lunge : 0; wx = fx * go; wz = fz * go; settle = 0.1; if (act.t < A.hit) vy = chase;
      if (!act.done && act.t >= A.hit) { act.done = true; if (foe && cutLands(s, u, foe, A, act.rush)) return; }
      if (act.t > A.time) { u.act = null; u.cool = A.rest; }
    } else if (A.at) {
      while (act.n < A.at.length && act.t >= A.at[act.n]) { act.n++; if (foe && !foe.down) fire(s, u, foe, act.k); }
      if (act.t > A.time) { u.act = null; u.cool = A.rest; }
    }
  }

  if (stopped || sliding) { wx = wz = 0; settle = sliding ? 1.05 : 0.5; }
  const k = 1 - Math.exp(-3 / settle * dt); u.vx += (wx - u.vx) * k; u.vz += (wz - u.vz) * k;
  
  if (u.boosting) u.hang = 0; else if (!hang) u.hang += dt;
  if (!u.boosting && vy === 0 && u.air) vy = hang || u.vent <= 0 && !stopped && u.hang < T.fly.hang ? -T.fly.sink : -T.fly.fall;
  u.vy += (vy - u.vy) * (1 - Math.exp(-3 / T.fly.settle * dt));

  
  if (u.boosting) {
    if (u.burst <= 0) u.gauge -= T.gauge.boost * (u.broken.back ? T.gauge.backBroken : 1) * dt; u.rest = 0;
    if (u.gauge <= 0) { u.gauge = 0; u.vent = T.vent.time; u.boosting = false; if (u.act && !melee) u.act = null; s.events.push({ k: 'vent', id: u.id }); }
  } else if (!u.air) { u.rest += dt; if (u.rest >= T.gauge.wait && u.vent <= 0) u.gauge = Math.min(1, u.gauge + T.gauge.refill * dt); }

  
  const moving = Math.hypot(u.vx, u.vz) > 2;
  const rate = (u.burst > 0 ? T.surge.turn : 1) * (u.vent > 0 || stopped || sliding ? 0 : u.land > 0 ? T.fly.turn : u.act ? T.turn.attack : u.boosting ? T.turn.boost : moving ? T.turn.walk : T.turn.stand);
  if (foe) u.yaw = wrap(u.yaw + clamp(wrap(face - u.yaw), -rate * u.turnK * RAD * dt, rate * u.turnK * RAD * dt));
}

function outOfTowers(s, u) {
  for (const w of s.towers) {
    if (w.stage <= 0 || u.y >= topOf(w) - 0.5) continue;
    const r = T.radius, dx = u.x - w.x, dz = u.z - w.z, px = clamp(dx, -w.h, w.h), pz = clamp(dz, -w.h, w.h), ex = dx - px, ez = dz - pz, e = Math.hypot(ex, ez);
    if (e >= r) continue;
    if (u.act && u.act.k === 'rush') { while (w.stage > 0) hurtTower(s, w, T.tower.hp); u.ap = Math.max(1, u.ap - T.tower.rush); s.events.push({ k: 'through', id: u.id, tower: w.id }); continue; }
    if (e > 1e-6) { u.x = w.x + px + ex / e * r; u.z = w.z + pz + ez / e * r; }
    else if (Math.abs(dx) > Math.abs(dz)) u.x = w.x + Math.sign(dx || 1) * (w.h + r); else u.z = w.z + Math.sign(dz || 1) * (w.h + r);
  }
}


function floorAt(s, u, y0) {
  let y = 0;
  for (const w of s.towers) { const top = topOf(w); if (top > y && y0 >= top - 0.5 && Math.hypot(Math.max(0, Math.abs(u.x - w.x) - w.h), Math.max(0, Math.abs(u.z - w.z) - w.h)) < T.radius) y = top; }
  return y;
}

function fly(s, u, dt) {
  const low = floorAt(s, u, u.y); u.y = Math.min(T.fly.ceiling, u.y + u.vy * dt);
  if (u.y > low) { u.air = true; return; }
  const v = -u.vy, fell = u.air; u.y = low; u.vy = 0; u.air = low > 0;
  if (low > 0) return;
  if (u.down) { if (!u.crashed) { u.crashed = true; s.events.push({ k: 'crash', id: u.id, v }); } return; }
  if (!fell) return;
  if (v > T.fly.hard) { u.land = T.fly.land; if (u.act && u.act.k !== 'rush' && u.act.k !== 'cut') u.act = null; }
  s.events.push({ k: 'land', id: u.id, v });
}

function apart(s) {
  for (let i = 0; i < s.units.length; i++) for (let j = i + 1; j < s.units.length; j++) {
    const a = s.units[i], b = s.units[j], min = T.radius * 2, d = dist(a, b); if (d >= min) continue;
    const nx = d < 1e-6 ? 1 : (b.x - a.x) / d, nz = d < 1e-6 ? 0 : (b.z - a.z) / d, p = (min - d) / 2 + 1e-4;
    a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p;
  }
}

function inField(s, u, bounce) {
  const r = Math.hypot(u.x, u.z), R = s.radius - T.radius; if (r <= R) return;
  u.x *= R / r; u.z *= R / r; if (!bounce) return;
  const out = (u.vx * u.x + u.vz * u.z) / R;
  if (out > 4) { const v = T.field.push * 3; u.vx = -u.x / R * v; u.vz = -u.z / R * v; if (out > 12) s.events.push({ k: 'curtain', id: u.id }); }
}

function settleBodies(s) {
  for (const u of s.units) { outOfTowers(s, u); inField(s, u, true); }
  
  for (let i = 0; i < 8; i++) { apart(s); for (const u of s.units) { outOfTowers(s, u); inField(s, u); } }
}

function moveShots(s, dt) {
  s.shots = s.shots.filter(q => {
    const from = s.units[q.owner], foe = s.units[q.foe]; q.life -= dt; q.age += dt;
    if (q.homing && q.age > 0.3 && !foe.down) q.a += clamp(wrap(bearing(q, foe) - q.a), -q.homing * RAD * dt, q.homing * RAD * dt);
    if (q.sure && !foe.down) q.a = bearing(q, foe);
    if (q.homing && !foe.down) q.e += clamp((foe.y + MID - q.y) / Math.max(8, dist(q, foe)) - q.e, -2.4 * dt, 2.4 * dt);
    if (q.sure && !foe.down) q.e = (foe.y + MID - q.y) / Math.max(6, dist(q, foe));
    const v = q.homing ? Math.min(110, q.v + 60 * q.age) : q.v, x0 = q.x, y0 = q.y, dy = q.e * v * dt, z0 = q.z, dx = Math.sin(q.a) * v * dt, dz = Math.cos(q.a) * v * dt, L = v * dt || 1;
    q.x += dx; q.y = Math.max(1, q.y + dy); q.z += dz;
    let first = null, when = 2;
    for (const u of s.units) {
      if (u.id === q.owner || u.down || (from.team === u.team)) continue;
      const k = clamp(((u.x - x0) * dx + (u.z - z0) * dz) / (L * L), 0, 1);
      if (Math.hypot(x0 + dx * k - u.x, z0 + dz * k - u.z) <= T.hitRadius && Math.abs(y0 + dy * k - u.y - MID) <= MID && k < when) { when = k; first = u; }
    }
    if (!q.sure && !(q.homing && q.age < 0.5)) for (const w of s.towers) {
      if (w.stage <= 0 || q.y > topOf(w)) continue;
      for (let i = 0; i <= 3; i++) { const k = i / 3; if (k < when && Math.abs(x0 + dx * k - w.x) <= w.h && Math.abs(z0 + dz * k - w.z) <= w.h) { when = k; first = w; } }
    }
    if (first) {
      const at = { x: x0 + dx * when, y: y0 + dy * when, z: z0 + dz * when };
      s.events.push({ k: 'spark', ...at, shot: q.id, act: q.k, tower: first.stage !== undefined });
      if (first.stage !== undefined) hurtTower(s, first, q.dmg);
      else {
        const side = !first.broken.gun ? 'gun' : !first.broken.blade ? 'blade' : 'back';
        hurt(s, first, q.dmg, from, { x: x0 - dx * 4, y: at.y, z: z0 - dz * 4, stagger: ATTACK[q.k].stagger, part: q.sure ? side : undefined, how: q.k });
      }
      return false;
    }
    if (q.life <= 0 || Math.hypot(q.x, q.z) > s.radius + 60) { s.events.push({ k: 'gone', shot: q.id }); return false; }
    return true;
  });
}

export function step(s, inputs, dt = DT) {
  s.events = []; s.t += dt;
  for (const u of s.units) {
    const I = inputs[u.id] || IDLE;
    if (!u.down && I.lock !== undefined && s.units[I.lock] && I.lock !== u.id && !s.units[I.lock].down) u.lock = I.lock;
    if (u.lock < 0 || s.units[u.lock].down) u.lock = nearest(s, u);
  }
  for (const u of s.units) {
    if (u.freeze > 0) { u.freeze = Math.max(0, u.freeze - dt); u.still = true; continue; }
    u.still = false; drive(s, u, s.over ? IDLE : inputs[u.id] || IDLE, dt);
  }
  for (const u of s.units) if (!u.still) { u.x += u.vx * dt; u.z += u.vz * dt; }
  settleBodies(s); for (const u of s.units) if (!u.still) fly(s, u, dt);
  moveShots(s, dt);
  if (!s.over) {
    const up = s.units.filter(u => !u.down), teams = new Set(up.map(u => u.team));
    if (s.units.length > 1 && teams.size <= 1) s.over = { winner: up.length ? up[0].team : -1, by: 'fall' };
    else if (!s.room && s.t >= T.bout.limit) { const best = [...up].sort((a, b) => b.ap - a.ap); s.over = { winner: best[0].ap === best[1].ap ? -1 : best[0].team, by: 'time' }; }
  }
  if (!s.over) for (const u of s.units) if (!u.down && s.units[u.lock].down) u.lock = nearest(s, u);
  return s;
}
