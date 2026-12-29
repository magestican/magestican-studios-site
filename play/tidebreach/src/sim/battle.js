




import { Rng } from '../../../../web-engine/rts/rng.js';
import { isqrt, clamp } from '../../../../web-engine/rts/fixed.js';
import { placeDeep, chart, inDeep, dryPlace, openWay, route, cellOf } from './ground.js';
import {
  FIELD_W, FIELD_H, BATTLE_TICKS, LANDING_CLOSES, LANDING_R, FORWARD_DROP, BACK_PERCENT, DAMAGE_PERCENT, RUN_PERCENT, REDROP_AFTER_RETREAT, REDROP_AFTER_LOSS,
  BEACON_R, BEACON_FULL, BEACON_RATE, BEACON_RATE_MAX, COMMANDERS_PER_SIDE, SQUAD_SIZE, SUPPRESSED, PINNED,
  CHASSIS, WEAPONS, FITTED, COVER_REACH, COVER_PERCENT, FRONT_PERCENT, REAR_PERCENT, START_SQUAD, ALLY_SQUADS,
} from './data.js';

export const dist = (ax, ay, bx, by) => isqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
const near = (ax, ay, bx, by, r) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= r * r;


function placeRocks(rng, beacons, deep) {
  const rocks = [];
  const free = (x, y, r) => y > 90000 && y < FIELD_H - 90000
    && beacons.every((b) => !near(x, y, b.x, b.y, r + 9000))
    && !inDeep(deep, x, y, r + 11000)
    && rocks.every((k) => !near(x, y, k.x, k.y, r + k.r + 13000));
  for (let tries = 0; tries < 900 && rocks.length < 58; tries += 1) {
    const r = rng.range(4000, 9500);
    const x = rng.range(14000, FIELD_W - 14000);
    const y = rng.range(90000, FIELD_H / 2);
    const mx = FIELD_W - x;
    const my = FIELD_H - y;
    if (free(x, y, r) && free(mx, my, r) && !near(x, y, mx, my, 2 * r + 13000)) rocks.push({ x, y, r }, { x: mx, y: my, r });
  }
  
  for (const b of beacons) {
    for (const [dx, dy] of [[-19000, -9000], [19000, 9000], [-7000, 20000], [7000, -20000]]) {
      const x = b.x + dx;
      const y = b.y + dy;
      if (rocks.every((k) => !near(x, y, k.x, k.y, k.r + 16000))) rocks.push({ x, y, r: 4200 });
    }
  }
  return rocks;
}


export function createBattle({ seed = 1, squad = START_SQUAD, squads = [squad], playerSide = 0 } = {}) {
  const rng = new Rng(seed);
  const beacons = [
    { x: 210000, y: 520000, side: 0 }, { x: 90000, y: 350000, side: -1 }, { x: 210000, y: 320000, side: -1 },
    { x: 330000, y: 290000, side: -1 }, { x: 210000, y: 120000, side: 1 },
  ].map((b, id) => ({ id, ...b, hold: b.side < 0 ? 0 : BEACON_FULL, taker: b.side, contested: false }));
  const landing = [{ x: 210000, y: 602000 }, { x: 210000, y: 38000 }];
  const deep = placeDeep(rng, beacons, landing);
  const rocks = placeRocks(rng, beacons, deep);
  const b = {
    tick: 0, rng, beacons, rocks, deep, nav: chart(deep, rocks, beacons[0]), units: [], commanders: [], events: [], over: null, playerSide, nextId: 1,
    landing,
  };
  for (let side = 0; side < 2; side += 1) {
    for (let n = 0; n < COMMANDERS_PER_SIDE; n += 1) {
      const isPlayer = side === playerSide && n < squads.length;
      const list = isPlayer ? squads[n] : ALLY_SQUADS[(n + ALLY_SQUADS.length - 1) % ALLY_SQUADS.length];
      const cmd = { id: b.commanders.length, side, n, isPlayer, goal: -1, rally: null, thinkAt: 10 + n * 7 + side * 3 };
      b.commanders.push(cmd);
      list.slice(0, SQUAD_SIZE).forEach((entry, slot) => {
        const spec = typeof entry === 'string' ? { chassis: entry } : entry;
        const c = CHASSIS[spec.chassis];
        const u = {
          id: b.nextId, side, cmd: cmd.id, slot, chassis: spec.chassis, weapon: spec.weapon || FITTED[spec.chassis],
          maxHp: c.hp + (spec.plate || 0), kills: 0, dealt: 0, held: 0, lost: 0, state: 'field',
        };
        b.nextId += 1;
        b.units.push(u);
        land(b, u, true);
      });
    }
  }
  return b;
}


function land(b, u, first) {
  const cmd = b.commanders[u.cmd];
  const zone = b.landing[u.side];
  const up = u.side === 0 ? -1 : 1;
  
  const column = [2, 1, 3, 0, 4][cmd.n];
  u.x = zone.x + (column - 2) * 66000 + ((u.slot % 4) - 1.5) * 13000;
  u.y = zone.y + up * ((u.slot < 4 ? 14000 : 0) + (first ? FORWARD_DROP : 0));
  if (!CHASSIS[u.chassis].flies) Object.assign(u, dryPlace(b.nav, u.x, u.y));
  Object.assign(u, {
    hp: u.maxHp, sup: 0, cool: 10, state: 'field', order: 'hold', gx: u.x, gy: u.y, focus: 0, target: 0, fx: 0, fy: up * 1000, returnAt: 0, way: null, busy: false, aside: 0,
  });
  
  if (cmd.rally) order(b, cmd.id, { ids: [u.id], type: 'go', ...cmd.rally });
  b.events.push({ kind: 'land', id: u.id, x: u.x, y: u.y, side: u.side });
}

export const alive = (u) => u.state === 'field';
export const unitById = (b, id) => b.units[id - 1];





export function order(b, cmdId, { ids, type, x = 0, y = 0, target = 0 }) {
  let mine = ids.map((id) => unitById(b, id)).filter((u) => u && u.cmd === cmdId && alive(u));
  
  if (mine.length > 1 && type !== 'back') { const going = mine.filter((u) => u.order !== 'back'); if (going.length) mine = going; }
  if (!mine.length) return 0;
  const zone = b.landing[mine[0].side];
  const up = mine[0].side === 0 ? -1 : 1;
  const taken = [];
  if (type === 'go') b.commanders[cmdId].rally = { x, y };
  
  const rank = { mauler: 0, bastion: 0, trooper: 1, prowler: 1, kestrel: 2, longbow: 3 };
  const sorted = [...mine].sort((p, q) => rank[p.chassis] - rank[q.chassis] || p.id - q.id);
  sorted.forEach((u, i) => {
    u.order = type;
    u.focus = type === 'focus' ? target : 0;
    u.way = null;
    if (type === 'hold') { u.gx = u.x; u.gy = u.y; return; }
    if (type === 'back') { u.gx = zone.x + ((i % 4) - 1.5) * 12000; u.gy = zone.y; return; }
    const cols = Math.min(4, mine.length);
    let gx = x + ((i % cols) - (cols - 1) / 2) * 13000;
    let gy = y - up * (Math.floor(i / cols) - 0.5) * 13000;
    if (u.chassis === 'longbow') gy -= up * 34000;
    if (CHASSIS[u.chassis].usesCover) {
      const spot = coverSpot(b, u, gx, gy, taken);
      if (spot) { gx = spot.x; gy = spot.y; taken.push(spot); }
    }
    for (const k of b.rocks) { 
      const gap = k.r + CHASSIS[u.chassis].r;
      if (CHASSIS[u.chassis].flies || CHASSIS[u.chassis].usesCover || !near(gx, gy, k.x, k.y, gap)) continue;
      const d = isqrt(Math.round((gx - k.x) * (gx - k.x) + (gy - k.y) * (gy - k.y))) || 1;
      gx = k.x + Math.trunc(((gx - k.x) * gap) / d);
      gy = d === 1 ? k.y + up * -gap : k.y + Math.trunc(((gy - k.y) * gap) / d);
      break;
    }
    u.gx = clamp(Math.round(gx), 6000, FIELD_W - 6000);
    u.gy = clamp(Math.round(gy), 6000, FIELD_H - 6000);
    if (!CHASSIS[u.chassis].flies) { const dry = dryPlace(b.nav, u.gx, u.gy); u.gx = dry.x; u.gy = dry.y; }
  });
  return mine.length;
}


function coverSpot(b, u, gx, gy, taken) {
  const back = u.side === 0 ? 1 : -1;
  let best = null;
  let bestD = 21000 * 21000;
  for (const k of b.rocks) {
    for (const lean of [0, -5200, 5200]) {
      const s = { x: k.x + lean, y: k.y + back * (k.r + 4200) };
      const d = (s.x - gx) * (s.x - gx) + (s.y - gy) * (s.y - gy);
      if (d < bestD && !inDeep(b.deep, s.x, s.y, 4000) && taken.every((t) => !near(t.x, t.y, s.x, s.y, 6000))) { best = s; bestD = d; }
    }
  }
  return best;
}


export function inCover(b, u, fromX, fromY) {
  if (!CHASSIS[u.chassis].usesCover) return false;
  const dx = fromX - u.x;
  const dy = fromY - u.y;
  const d = isqrt(dx * dx + dy * dy) || 1;
  for (const k of b.rocks) {
    const kx = k.x - u.x;
    const ky = k.y - u.y;
    const reach = k.r + COVER_REACH;
    if (kx * kx + ky * ky > reach * reach) continue;
    const kd = isqrt(kx * kx + ky * ky) || 1;
    if ((kx * dx + ky * dy) * 10 > kd * d * 6 && d > kd) return true;
  }
  return false;
}


export function facingPercent(u, fromX, fromY) {
  if (CHASSIS[u.chassis].cls !== 'hull') return 100;
  const dx = fromX - u.x;
  const dy = fromY - u.y;
  const d = isqrt(dx * dx + dy * dy) || 1;
  const dot = Math.trunc((dx * u.fx + dy * u.fy) / d); 
  if (dot > 500) return FRONT_PERCENT;
  if (dot < -400) return REAR_PERCENT;
  return 100;
}

export function damageTo(b, from, u, percent = 100) {
  const w = WEAPONS[from.weapon];
  let d = w.dmg * w.vs[CHASSIS[u.chassis].cls];
  d = Math.trunc((d * facingPercent(u, from.x, from.y)) / 100);
  if (inCover(b, u, from.x, from.y)) d = Math.trunc((d * COVER_PERCENT) / 100);
  if (u.order === 'back') d = Math.trunc((d * BACK_PERCENT) / 100); 
  return Math.trunc((Math.trunc((d * DAMAGE_PERCENT) / 100) * percent) / 10000);
}

function hurt(b, from, u, percent) {
  const d = damageTo(b, from, u, percent);
  if (d <= 0) return;
  const w = WEAPONS[from.weapon];
  if (CHASSIS[u.chassis].cls === 'frame' && u.chassis !== 'mauler') {
    const s = inCover(b, u, from.x, from.y) ? Math.trunc(w.suppress / 2) : w.suppress;
    u.sup = Math.min(1000, u.sup + Math.trunc((s * percent) / 100));
  }
  from.dealt += Math.min(d, u.hp);
  u.hp -= d;
  if (u.hp > 0) return;
  u.state = 'lost';
  u.lost += 1;
  u.returnAt = b.tick + REDROP_AFTER_LOSS;
  from.kills += 1;
  b.events.push({ kind: 'down', id: u.id, by: from.id, x: u.x, y: u.y, side: u.side, chassis: u.chassis });
}

function pickTarget(b, u) {
  const w = WEAPONS[u.weapon];
  if (u.focus) {
    const f = unitById(b, u.focus);
    if (f && alive(f)) { u.target = f.id; return; }
    u.focus = 0;
    u.order = 'hold';
    u.gx = u.x;
    u.gy = u.y;
  }
  let best = 0;
  let bestScore = -1;
  const reach = u.chassis === 'mauler' ? 62000 : w.range;
  for (const e of b.units) {
    if (e.side === u.side || !alive(e)) continue;
    const good = w.vs[CHASSIS[e.chassis].cls];
    if (!good) continue;
    const dx = e.x - u.x;
    const dy = e.y - u.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > reach * reach || (w.minRange && d2 < w.minRange * w.minRange)) continue;
    
    const score = good * 4 + Math.trunc(((reach - isqrt(d2)) * 300) / reach) + (e.hp * 3 < e.maxHp ? 120 : 0) + (e.id === u.target ? 90 : 0);
    if (score > bestScore) { bestScore = score; best = e.id; }
  }
  u.target = best;
}

function fire(b, u) {
  if (u.cool > 0) { u.cool -= 1; return; }
  if (!u.target || u.order === 'back') return;
  const t = unitById(b, u.target);
  const w = WEAPONS[u.weapon];
  if (!t || !alive(t)) { u.target = 0; return; }
  if (!near(u.x, u.y, t.x, t.y, w.range + CHASSIS[t.chassis].r) || (w.minRange && near(u.x, u.y, t.x, t.y, w.minRange))) return;
  u.cool = w.every + b.rng.below(1 + (w.every >> 2));
  if (u.sup >= SUPPRESSED) u.cool *= 2;
  b.events.push({ kind: 'shot', id: u.id, to: t.id, weapon: u.weapon, x: u.x, y: u.y, tx: t.x, ty: t.y, air: !!CHASSIS[t.chassis].flies });
  hurt(b, u, t, 100);
  if (!w.splash) return;
  for (const e of b.units) {
    if (e === t || e.side === u.side || !alive(e) || CHASSIS[e.chassis].flies) continue;
    if (near(e.x, e.y, t.x, t.y, w.splash)) hurt(b, u, e, 50);
  }
}

function walk(b, u) {
  const c = CHASSIS[u.chassis];
  u.busy = false;
  let gx = u.gx;
  let gy = u.gy;
  const t = u.target ? unitById(b, u.target) : null;
  const w = WEAPONS[u.weapon];
  if (t && alive(t) && u.order !== 'back' && u.order !== 'move') {
    const d = dist(u.x, u.y, t.x, t.y);
    
    const inRange = d <= Math.trunc(((w.range + (u.chassis === 'mauler' ? CHASSIS[t.chassis].r : 0)) * 9) / 10);
    const atGoal = near(u.x, u.y, u.gx, u.gy, 9000);
    if (u.focus || (u.chassis === 'mauler' && u.order === 'go')) {
      if (!inRange) { gx = t.x; gy = t.y; } else { gx = u.x; gy = u.y; }
    } else if (inRange && u.order === 'go' && !atGoal && c.usesCover !== true) { gx = u.x; gy = u.y; }
    
    if (gx === u.x && gy === u.y) turn(u, t.x - u.x, t.y - u.y);
  }
  if (!c.flies && !(gx === u.x && gy === u.y)) { const p = corner(b, u, gx, gy); gx = p.x; gy = p.y; }
  const dx = gx - u.x;
  const dy = gy - u.y;
  const d = isqrt(dx * dx + dy * dy);
  if (d < 900 || (u.aside > b.tick && near(u.x, u.y, u.gx, u.gy, 14000))) return;
  let step = c.speed;
  if (u.order === 'back') step = Math.trunc((step * RUN_PERCENT) / 100);
  else if (u.sup >= PINNED) return;
  else if (u.sup >= SUPPRESSED) step = Math.trunc(step / 2);
  step = Math.min(step, d);
  let vx = Math.trunc((dx * 1000) / d);
  let vy = Math.trunc((dy * 1000) / d);
  if (!c.flies) {
    
    for (const k of b.rocks) {
      const kx = k.x - u.x;
      const ky = k.y - u.y;
      const reach = k.r + Math.trunc(c.r / 2) + 1000;
      if (kx * kx + ky * ky > reach * reach) continue;
      if (kx * vx + ky * vy <= 0 || near(gx, gy, k.x, k.y, reach) ) continue;
      const kd = isqrt(kx * kx + ky * ky) || 1;
      const s = vx * ky - vy * kx > 0 ? 1 : -1;
      vx = Math.trunc((s * ky * 1000) / kd);
      vy = Math.trunc((-s * kx * 1000) / kd);
      break;
    }
  }
  u.busy = true;
  u.x = clamp(u.x + Math.trunc((vx * step) / 1000), 4000, FIELD_W - 4000);
  u.y = clamp(u.y + Math.trunc((vy * step) / 1000), 4000, FIELD_H - 4000);
  turn(u, vx, vy);
}


function corner(b, u, gx, gy) {
  const goal = dryPlace(b.nav, gx, gy);
  const g = cellOf(goal.x, goal.y);
  const look = (b.tick + u.id) % 5 === 0;
  const check = u.way?.length > 1 ? look : (b.tick + u.id) % 40 === 0;
  if (!u.way || u.wayTo !== g || (check && !openWay(b.nav, u.x, u.y, u.way[0].x, u.way[0].y))) {
    u.way = route(b.nav, u.x, u.y, goal.x, goal.y);
    u.wayTo = g;
  }
  while (u.way.length > 1 && (near(u.x, u.y, u.way[0].x, u.way[0].y, 5000)
    || (look && openWay(b.nav, u.x, u.y, u.way[1].x, u.way[1].y)))) u.way.shift();
  return u.way.length > 1 ? u.way[0] : goal;
}

function turn(u, dx, dy) {
  const d = isqrt(dx * dx + dy * dy);
  if (!d) return;
  const rate = CHASSIS[u.chassis].cls === 'hull' ? 6 : 3;
  let fx = u.fx * (rate - 1) + Math.trunc((dx * 1000) / d);
  let fy = u.fy * (rate - 1) + Math.trunc((dy * 1000) / d);
  let f = isqrt(fx * fx + fy * fy);
  if (f < 300) { fx = -u.fy; fy = u.fx; f = isqrt(fx * fx + fy * fy) || 1; } 
  u.fx = Math.trunc((fx * 1000) / f);
  u.fy = Math.trunc((fy * 1000) / f);
}


function separate(b, field) {
  for (let i = 0; i < field.length; i += 1) {
    const u = field[i];
    const uc = CHASSIS[u.chassis];
    for (let j = i + 1; j < field.length; j += 1) {
      const v = field[j];
      const vc = CHASSIS[v.chassis];
      if (!!uc.flies !== !!vc.flies) continue;
      const gap = uc.r + vc.r;
      let dx = u.x - v.x;
      const dy = u.y - v.y;
      if (dx > gap || dx < -gap || dy > gap || dy < -gap) continue;
      const d2 = dx * dx + dy * dy;
      if (d2 >= gap * gap) continue;
      const d = isqrt(d2) || 1;
      if (d2 === 0) dx = 1;
      const push = Math.min(1100, (gap - d + 1) >> 1); 
      const px = Math.trunc((dx * push) / d);
      const py = Math.trunc((dy * push) / d);
      if (u.side === v.side && u.busy !== v.busy) {
        
        const parked = u.busy ? v : u;
        const s = parked === u ? 1 : -1;
        const ease = Math.min(400, (gap - d) >> 2); const [ex, ey] = [Math.trunc((dx * ease) / d), Math.trunc((dy * ease) / d)]; 
        parked.x += s * 2 * ex - ey; parked.y += s * 2 * ey + ex;
        parked.aside = b.tick + 40;
        continue;
      }
      u.x += px; u.y += py; v.x -= px; v.y -= py;
    }
    if (uc.flies) continue;
    for (const k of b.rocks) {
      const dx = u.x - k.x;
      const dy = u.y - k.y;
      const gap = k.r + Math.trunc(uc.r / 2);
      const d2 = dx * dx + dy * dy;
      if (d2 >= gap * gap) continue;
      const d = isqrt(d2) || 1;
      u.x = k.x + Math.trunc((dx * gap) / d);
      u.y = k.y + Math.trunc((dy * gap) / d);
    }
  }
}


function keepDry(b, u) {
  if (CHASSIS[u.chassis].flies || b.nav.cost[cellOf(u.x, u.y)] === 1 || !inDeep(b.deep, u.x, u.y, 2000)) return;
  if (!inDeep(b.deep, u.x, u.wasY, 2000)) u.y = u.wasY;
  else if (!inDeep(b.deep, u.wasX, u.y, 2000)) u.x = u.wasX;
  else { u.x = u.wasX; u.y = u.wasY; }
}

function takeBeacons(b, field) {
  for (const k of b.beacons) {
    const on = [[], []];
    for (const u of field) if (!CHASSIS[u.chassis].flies && near(u.x, u.y, k.x, k.y, BEACON_R)) on[u.side].push(u);
    k.contested = on[0].length > 0 && on[1].length > 0;
    if (k.contested || (!on[0].length && !on[1].length)) continue;
    const side = on[0].length ? 0 : 1;
    const rate = Math.min(BEACON_RATE_MAX, BEACON_RATE + on[side].length - 1);
    if (k.taker === side) {
      if (k.hold >= BEACON_FULL) continue;
      k.hold = Math.min(BEACON_FULL, k.hold + rate);
      if (k.hold < BEACON_FULL || k.side === side) continue;
      k.side = side;
      for (const u of on[side]) u.held += 1;
      b.events.push({ kind: 'beacon', id: k.id, side, x: k.x, y: k.y });
    } else {
      k.hold -= rate * 2; 
      if (k.hold > 0) continue;
      k.hold = 0;
      k.taker = side;
      if (k.side >= 0) b.events.push({ kind: 'beacon', id: k.id, side: -1, x: k.x, y: k.y });
      k.side = -1;
    }
  }
}

export const beaconsOf = (b, side) => b.beacons.filter((k) => k.side === side).length;

function judge(b, field) {
  const held = [beaconsOf(b, 0), beaconsOf(b, 1)];
  for (const side of [0, 1]) if (held[side] === b.beacons.length) b.over = { side, why: 'beacons', held };
  if (!b.over && b.tick >= LANDING_CLOSES) {
    const left = [0, 1].map((s) => field.some((u) => u.side === s));
    if (left[0] !== left[1]) b.over = { side: left[0] ? 0 : 1, why: 'rout', held };
  }
  if (!b.over && b.tick >= BATTLE_TICKS) b.over = { side: held[0] === held[1] ? -1 : Number(held[1] > held[0]), why: 'time', held };
  if (b.over) b.events.push({ kind: 'over', ...b.over });
}


export function step(b, think) {
  if (b.over) return;
  b.tick += 1;
  if (think) for (const c of b.commanders) if (!c.isPlayer && b.tick >= c.thinkAt) think(b, c);
  if (b.tick === LANDING_CLOSES) b.events.push({ kind: 'closed' });
  for (const u of b.units) {
    if (alive(u)) continue;
    if (b.tick >= u.returnAt && b.tick < LANDING_CLOSES) land(b, u);
  }
  const field = b.units.filter(alive);
  for (const u of field) { u.wasX = u.x; u.wasY = u.y; }
  for (const u of field) {
    if (u.sup > 0) u.sup = Math.max(0, u.sup - 9);
    if ((b.tick + u.id) % 6 === 0) pickTarget(b, u);
    walk(b, u);
    const home = b.landing[u.side];
    if (u.order === 'back' && near(u.x, u.y, home.x, home.y, LANDING_R)) {
      if (b.tick < LANDING_CLOSES) {
        u.state = 'aboard';
        u.returnAt = b.tick + REDROP_AFTER_RETREAT;
        b.events.push({ kind: 'aboard', id: u.id, x: u.x, y: u.y, side: u.side });
      } else { u.order = 'hold'; u.gx = u.x; u.gy = u.y; }
    }
  }
  for (const u of field) if (alive(u)) fire(b, u);
  const left = field.filter(alive);
  separate(b, left); separate(b, left); 
  for (const u of left) keepDry(b, u);
  takeBeacons(b, left);
  judge(b, left);
}


export function fingerprint(b) {
  let h = (b.tick ^ b.rng.state) | 0;
  const mix = (n) => { h = (Math.imul(h ^ (h >>> 15), 0x9e3779b1) + n) | 0; };
  for (const u of b.units) for (const n of [u.x, u.y, u.hp, u.kills, u.gx, u.gy, u.cool, u.sup, u.target, u.returnAt, u.order.length]) mix(n);
  for (const c of b.commanders) { mix(c.isPlayer ? 1 : 0); mix(c.thinkAt); }
  for (const k of b.beacons) { mix(k.hold); mix(k.side); }
  return h;
}


export function saveBattle(b) {
  const { tick, beacons, rocks, deep, units, commanders, over, playerSide, nextId, landing } = b;
  return structuredClone({ v: 1, rng: b.rng.state, tick, beacons, rocks, deep, units, commanders, over, playerSide, nextId, landing });
}

export function loadBattle(blob) {
  if (blob?.v !== 1 || !blob.units?.length || blob.beacons?.length !== 5) throw new Error('not a saved battle');
  const { v, rng: state, ...rest } = structuredClone(blob);
  const rng = new Rng(1);
  rng.state = state;
  return { ...rest, rng, nav: chart(rest.deep, rest.rocks, rest.beacons[0]), events: [] };
}
