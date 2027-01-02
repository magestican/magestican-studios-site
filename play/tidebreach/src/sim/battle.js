




import { Rng } from '../../../../web-engine/rts/rng.js';
import { isqrt, clamp } from '../../../../web-engine/rts/fixed.js';
import { placeDeep, chart, inDeep, dryPlace, openWay, route, cellOf } from './ground.js';
import {
  FIELD_W, FIELD_H, BATTLE_TICKS, LANDING_CLOSES, LANDING_R, FORWARD_DROP, BACK_PERCENT, DAMAGE_PERCENT, RUN_PERCENT, REDROP_AFTER_RETREAT, REDROP_AFTER_LOSS,
  BEACON_R, BEACON_FULL, BEACON_RATE, BEACON_RATE_MAX, COMMANDERS_PER_SIDE, SQUAD_SIZE, SUPPRESSED, PINNED,
  PULL_BACK_AT, CHASSIS, WEAPONS, FITTED, PLAIN, SKILLS, build, skillOf, TICKS, FAST, COVER_REACH, COVER_PERCENT, FRONT_PERCENT, REAR_PERCENT, START_SQUAD, ALLY_SQUADS,
} from './data.js';
import { missionOf, openMission, runMission, spared } from './missions.js';
import { fieldOf, openField, runField, sightOf } from './fields.js';
import { bedOf, runBeasts } from './beasts.js';
import { openSetup, runSetup, putDown, callReady } from './setup.js';

export const NEVER = 0x3fffffff; 
const GATE_GAIN = 40000; 
const LANDS_ASIDE = 45000; 
export const dist = (ax, ay, bx, by) => isqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
const near = (ax, ay, bx, by, r) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= r * r;


function placeRocks(rng, beacons, deep, most = 58) {
  const rocks = [];
  const free = (x, y, r) => y > 90000 && y < FIELD_H - 90000
    && beacons.every((b) => !near(x, y, b.x, b.y, r + 9000))
    && !inDeep(deep, x, y, r + 11000)
    && rocks.every((k) => !near(x, y, k.x, k.y, r + k.r + 13000));
  for (let tries = 0; tries < 900 && rocks.length < most; tries += 1) {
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








export function createBattle({ seed = 1, squad = START_SQUAD, squads = [squad], playerSide = 0, foe = 100, mission = '', field = '', from = null, setup = false, foeSquads = null } = {}) {
  const rng = new Rng(seed);
  const plan = mission ? missionOf(mission) : null;
  const spot = plan ? null : fieldOf(field);
  const beacons = (plan ? plan.beacons : spot ? spot.beacons : [
    { x: 210000, y: 520000, side: 0 }, { x: 90000, y: 350000, side: -1 }, { x: 210000, y: 320000, side: -1 },
    { x: 330000, y: 290000, side: -1 }, { x: 210000, y: 120000, side: 1 },
  ]).map((b) => (!from || plan || b.side >= 0 || b.x === FIELD_W / 2 ? b : gateOf(b.x < FIELD_W / 2 ? from.west : from.east, b)))
    .map((b, id) => ({ id, ...b, ...bedOf(b), hold: b.side < 0 ? 0 : BEACON_FULL, taker: b.side, contested: false }));
  const landing = [602000, 38000].map((y, side) => ({ x: FIELD_W / 2 + (plan || !from ? 0 : from.lands[side] * LANDS_ASIDE), y }));
  const clear = [...beacons, ...(plan?.clear || [])];
  const deep = placeDeep(rng, clear, landing, spot?.water);
  const rocks = placeRocks(rng, clear, deep, spot?.cover);
  const b = {
    tick: 0, rng, beacons, rocks, deep, nav: chart(deep, rocks, beacons[0] || landing[0]), units: [], commanders: [], events: [], over: null, playerSide, nextId: 1,
    landing, ends: BATTLE_TICKS, closes: LANDING_CLOSES, mission: null, place: spot, danger: null, stood: 0, setup: setup ? openSetup(setup === true ? undefined : setup) : null,
  };
  if (plan) { openMission(b, plan, squad, foe); return b; }
  if (spot) b.danger = openField(b, spot);
  for (let side = 0; side < 2; side += 1) {
    for (let n = 0; n < COMMANDERS_PER_SIDE; n += 1) {
      const isPlayer = side === playerSide && n < squads.length;
      const list = isPlayer ? squads[n] : foeSquads && side !== playerSide ? foeSquads[n % foeSquads.length] : ALLY_SQUADS[(n + ALLY_SQUADS.length - 1) % ALLY_SQUADS.length];
      const cmd = { id: b.commanders.length, side, n, isPlayer, goal: -1, rally: null, thinkAt: 10 + n * 7 + side * 3 };
      b.commanders.push(cmd);
      list.slice(0, SQUAD_SIZE).forEach((entry, slot) => land(b, enlist(b, cmd, entry, slot, side === playerSide ? 100 : foe), true));
    }
  }
  for (const k of beacons) if (k.gate >= 0) garrison(b, k, k.gate === playerSide ? 100 : foe);
  return b;
}


export function enlist(b, cmd, entry, slot, percent = 100) {
  const spec = typeof entry === 'string' ? { chassis: entry } : entry;
  const u = {
    id: b.nextId, side: cmd.side, cmd: cmd.id, slot, chassis: spec.chassis, weapon: spec.weapon || FITTED[spec.chassis],
    ...build(spec), parts: spec.parts || [], paint: spec.paint || 0, kills: 0, dealt: 0, held: 0, lost: 0, state: 'field',
  };
  u.maxHp = Math.trunc((u.maxHp * percent) / 100); u.power = Math.trunc((u.power * percent) / 100);
  b.nextId += 1;
  b.units.push(u);
  return u;
}


export function place(b, u, x, y) {
  u.x = x; u.y = y;
  if (!CHASSIS[u.chassis].flies) Object.assign(u, dryFor(b, u, u.x, u.y));
  Object.assign(u, {
    hp: u.maxHp, crumb: 0, sup: 0, cool: 10, state: 'field', order: 'hold', gx: u.x, gy: u.y, focus: 0, target: 0, fx: 0, fy: u.side === 0 ? -1000 : 1000, returnAt: 0, way: null, busy: false, aside: 0, ready: 0, until: 0, mark: 0, marked: 0, dodge: 0, stepX: 0, stepY: 0, hid: false,
  });
}


const gateOf = (side, k) => (side < 0 ? k : { ...k, side, gate: side });

const GARRISON = ['trooper', 'trooper', 'trooper', 'bastion'];
function garrison(b, k, percent) {
  const up = k.gate === 0 ? -1 : 1;
  const cmd = { id: b.commanders.length, side: k.gate, n: 0, isPlayer: false, goal: -1, rally: null, thinkAt: 12, post: k.id, mind: { kind: 'beacon', i: k.id } };
  b.commanders.push(cmd);
  GARRISON.forEach((chassis, slot) => { const u = enlist(b, cmd, chassis, slot, percent); u.spot = { x: k.x + up * ((slot % 4) - 1.5) * 13000, y: k.y - up * (slot < 4 ? 14000 : 28000) }; land(b, u, true); });
}

const atPost = (b, u) => { const { post } = b.commanders[u.cmd]; return post === undefined || b.beacons[post].side === u.side; };


function gateFor(b, u) {
  const { rally } = b.commanders[u.cmd]; if (!rally) return null;
  let best = null; let least = dist(rally.x, rally.y, b.landing[u.side].x, b.landing[u.side].y) - GATE_GAIN;
  for (const k of b.beacons) {
    if (k.gate !== u.side || k.side !== u.side || k.contested) continue;
    const d = dist(rally.x, rally.y, k.x, k.y); if (d < least) { best = k; least = d; }
  }
  return best;
}


export function land(b, u, first) {
  const cmd = b.commanders[u.cmd];
  const zone = b.landing[u.side];
  const up = u.side === 0 ? -1 : 1;
  
  const column = [2, 1, 3, 0, 4][cmd.n];
  
  const own = cmd.at && (first || !cmd.isPlayer) ? cmd.at : null;
  
  
  const turned = opposite(b, u.side) ? -1 : 1;
  const gate = first || own || u.spot ? null : gateFor(b, u);
  if (u.spot) place(b, u, u.spot.x, u.spot.y);
  else if (gate) place(b, u, gate.x + turned * ((u.slot % 4) - 1.5) * 13000, gate.y - up * (u.slot < 4 ? 14000 : 28000));
  else place(b, u, (own ? own.x : zone.x + turned * (column - 2) * 66000) + turned * ((u.slot % 4) - 1.5) * 13000, own ? own.y + up * (u.slot < 4 ? 14000 : 0) : zone.y + up * ((u.slot < 4 ? 14000 : 0) + (first ? FORWARD_DROP : 0)));
  
  if (cmd.rally) order(b, cmd.id, { ids: [u.id], type: 'go', ...cmd.rally });
  b.events.push({ kind: 'land', id: u.id, x: u.x, y: u.y, side: u.side });
}

export const alive = (u) => u.state === 'field';
export const unitById = (b, id) => b.units[id - 1];





export const using = (b, u) => (u.chassis === 'longbow' ? u.until > 0 : u.until > b.tick);
const bracing = (b, u) => u.chassis === 'trooper' && using(b, u);
const planted = (b, u) => u.chassis === 'longbow' && using(b, u);
export const rooted = (b, u) => bracing(b, u) || planted(b, u);
const gunReach = (u) => Math.trunc((WEAPONS[u.weapon].range * u.reach) / 100);
export const PLANTED_REACH = (u) => Math.trunc((gunReach(u) * skillOf(u).range) / 100);
const waitOf = (u) => Math.trunc((skillOf(u).wait * u.calm) / 100);

const reachOf = (b, u) => (u.chassis === 'mauler' ? gunReach(u) : Math.trunc(((planted(b, u) ? PLANTED_REACH(u) : gunReach(u)) * sightOf(b)) / 100)); 

export function unseen(b, u) {
  if (u.hid) return true;
  if (u.chassis !== 'mauler' || !using(b, u) || u.mark > b.tick) return false;
  return !b.units.some((e) => e.side !== u.side && alive(e) && near(e.x, e.y, u.x, u.y, skillOf(u).seenAt));
}
export const ready = (b, u) => alive(u) && u.chassis in SKILLS && u.order !== 'back' && b.tick >= u.ready && !planted(b, u);
const closest = (u, list) => list.reduce((best, e) => (!best || dist(u.x, u.y, e.x, e.y) < dist(u.x, u.y, best.x, best.y) ? e : best), null);

function toMark(b, u) {
  const free = (e) => e && alive(e) && e.mark <= b.tick && near(u.x, u.y, e.x, e.y, skillOf(u).reach) && !unseen(b, e);
  const shot = unitById(b, u.focus || u.target);
  return free(shot) ? shot : closest(u, b.units.filter((e) => e.side !== u.side && free(e)));
}

function toLift(b, u) {
  if (b.tick >= b.closes) return null;
  return closest(u, b.units.filter((o) => o.cmd === u.cmd && alive(o) && !CHASSIS[o.chassis].flies && o.hp * 100 < o.maxHp * PULL_BACK_AT && near(o.x, o.y, u.x, u.y, skillOf(u).reach)));
}

export const meant = (b, u) => (u.chassis === 'prowler' ? toMark(b, u) : u.chassis === 'kestrel' ? toLift(b, u) : null);

export const able = (b, u) => ready(b, u) && (u.chassis === 'prowler' ? !!toMark(b, u) : u.chassis === 'kestrel' ? !!toLift(b, u) : true);

export function suits(b, u) {
  if (!able(b, u)) return false;
  if (u.chassis === 'kestrel') return true;
  const there = near(u.x, u.y, u.gx, u.gy, 9000);
  if (u.chassis === 'longbow') return there && b.units.some((e) => e.side !== u.side && alive(e) && !unseen(b, e) && near(u.x, u.y, e.x, e.y, PLANTED_REACH(u)));
  const t = u.target ? unitById(b, u.target) : null;
  if (!t || !alive(t)) return false;
  if (u.chassis === 'prowler') return true;
  if (u.chassis === 'mauler') return !near(u.x, u.y, t.x, t.y, skillOf(u).seenAt + 4000);
  if (u.chassis === 'bastion') return b.units.filter((o) => o !== u && o.side === u.side && alive(o) && near(o.x, o.y, u.x, u.y, skillOf(u).reach)).length > 1;
  return there && (u.sup > 0 || u.hp * 10 < u.maxHp * 8 || b.beacons.some((k) => near(u.x, u.y, k.x, k.y, BEACON_R) && (k.side !== u.side || k.hold < BEACON_FULL)));
}
function doSkill(b, u) {
  if (!able(b, u)) return false;
  const k = skillOf(u);
  const e = u.chassis === 'prowler' ? toMark(b, u) : u.chassis === 'kestrel' ? toLift(b, u) : null;
  u.until = b.tick + k.lasts;
  u.ready = b.tick + waitOf(u);
  if (u.chassis === 'trooper') u.sup = 0;
  if (u.chassis === 'prowler') { e.mark = b.tick + k.lasts; e.marked = k.percent; }
  b.events.push({ kind: 'skill', id: u.id, to: e ? e.id : 0, x: u.x, y: u.y, side: u.side });
  if (u.chassis === 'kestrel') goAboard(b, e, k.away);
  return true;
}
function goAboard(b, u, away) {
  u.state = 'aboard';
  u.returnAt = b.tick + away;
  b.events.push({ kind: 'aboard', id: u.id, x: u.x, y: u.y, side: u.side });
}

function uproot(b, u) {
  if (planted(b, u)) u.ready = b.tick + waitOf(u);
  if (rooted(b, u)) u.until = 0;
}







export function order(b, cmdId, { ids, type, x = 0, y = 0, target = 0, path = null }) {
  if (type === 'place') return putDown(b, cmdId, { ids, x, y });
  if (type === 'ready') return callReady(b, cmdId);
  if (b.setup) return 0; 
  let mine = ids.map((id) => unitById(b, id)).filter((u) => u && u.cmd === cmdId && alive(u));
  
  if (mine.length > 1 && type !== 'back') { const going = mine.filter((u) => u.order !== 'back'); if (going.length) mine = going; }
  if (!mine.length) return 0;
  if (type === 'skill') {
    const mixed = mine.some((u) => u.chassis !== mine[0].chassis);
    return mine.filter((u) => alive(u) && (!mixed || suits(b, u)) && doSkill(b, u)).length;
  }
  const foe = type === 'focus' ? unitById(b, target) : null;
  const zone = b.landing[mine[0].side];
  const up = mine[0].side === 0 ? -1 : 1;
  const taken = [];
  if (type === 'go') b.commanders[cmdId].rally = { x, y };
  
  const rank = { mauler: 0, bastion: 0, trooper: 1, prowler: 1, kestrel: 2, longbow: 3 };
  const sorted = [...mine].sort((p, q) => rank[p.chassis] - rank[q.chassis] || p.id - q.id);
  sorted.forEach((u, i) => {
    if (type !== 'hold' && !(foe && near(u.x, u.y, foe.x, foe.y, reachOf(b, u)))) uproot(b, u);
    u.order = type;
    u.focus = type === 'focus' ? target : 0;
    u.way = null; u.path = null; u.rest = 0; u.round = false; 
    if (type === 'hold') { u.gx = u.x; u.gy = u.y; return; }
    if (type === 'back') { u.gx = zone.x + (opposite(b, u.side) ? -1 : 1) * ((i % 4) - 1.5) * 12000; u.gy = zone.y; return; }
    const cols = Math.min(4, mine.length);
    let gx = x + (opposite(b, u.side) ? -1 : 1) * ((i % cols) - (cols - 1) / 2) * 13000;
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
    if (!CHASSIS[u.chassis].flies) { const dry = dryFor(b, u, u.gx, u.gy); u.gx = dry.x; u.gy = dry.y; }
    if (type === 'go' && path?.length) u.path = path.map(([px, py]) => { 
      const p = { x: clamp(px + Math.trunc((u.gx - x) / 2), 6000, FIELD_W - 6000), y: clamp(py + Math.trunc((u.gy - y) / 2), 6000, FIELD_H - 6000) };
      if (CHASSIS[u.chassis].flies) return p;
      const dry = dryFor(b, u, p.x, p.y); return { x: dry.x, y: dry.y };
    });
  });
  return mine.length;
}


function coverSpot(b, u, gx, gy, taken) {
  const back = u.side === 0 ? 1 : -1;
  let best = null;
  let bestD = 21000 * 21000;
  for (const k of b.rocks) {
    for (const lean of opposite(b, u.side) ? [0, 5200, -5200] : [0, -5200, 5200]) {
      const s = { x: k.x + lean, y: k.y + back * (k.r + 4200) };
      const d = (s.x - gx) * (s.x - gx) + (s.y - gy) * (s.y - gy);
      if (d < bestD && !inDeep(b.deep, s.x, s.y, 4000) && taken.every((t) => !near(t.x, t.y, s.x, s.y, 6000))) { best = s; bestD = d; }
    }
  }
  return best;
}


export function inCover(b, u, fromX, fromY) {
  if (!CHASSIS[u.chassis].usesCover) return false;
  if (bracing(b, u)) return true;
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
  if (dot < -400) return u.guard ? 100 : REAR_PERCENT;
  return 100;
}


export const onTheRun = (u) => !!u.busy && paceOf(u) >= FAST;


function struck(b, from, u, percent) {
  const w = WEAPONS[from.weapon];
  let d = Math.trunc((w.dmg * w.vs[CHASSIS[u.chassis].cls] * from.power) / 100);
  d = Math.trunc((d * facingPercent(u, from.x, from.y)) / 100);
  if (w.runs && onTheRun(u)) d = Math.trunc((d * w.runs) / 100);
  if (inCover(b, u, from.x, from.y)) d = Math.trunc((d * COVER_PERCENT) / 100);
  if (u.mark > b.tick) d = Math.trunc((d * u.marked) / 100);
  if (planted(b, u) && skillOf(u).taken) d = Math.trunc((d * skillOf(u).taken) / 100);
  if (u.order === 'back') d = Math.trunc((d * BACK_PERCENT) / 100); 
  return Math.trunc((Math.trunc((d * DAMAGE_PERCENT) / 100) * percent) / 100);
}

export function damageTo(b, from, u, percent = 100) {
  const all = struck(b, from, u, percent);
  return Math.trunc(all / 100) || (all > 0 && u.order !== 'back' ? 1 : 0);
}




function wear(b, from, u, hundredths) {
  const sum = hundredths + (u.crumb || 0);
  u.crumb = sum % 100;
  if (sum >= 100) take(b, from, u, Math.trunc(sum / 100));
}


function wallFor(b, u) {
  if (u.chassis === 'bastion' && using(b, u)) return null;
  return b.units.find((o) => o.chassis === 'bastion' && o.side === u.side && using(b, o) && alive(o) && near(o.x, o.y, u.x, u.y, skillOf(o).reach)) || null;
}

function hurt(b, from, u, percent) {
  const wall = wallFor(b, u);
  const all = u.order === 'back' ? damageTo(b, from, u, percent) * 100 : struck(b, from, u, percent);
  if (all <= 0) return;
  const w = WEAPONS[from.weapon];
  if (CHASSIS[u.chassis].cls === 'frame' && !bracing(b, u)) {
    const s = inCover(b, u, from.x, from.y) ? Math.trunc(w.suppress / 2) : w.suppress;
    u.sup = Math.min(1000, u.sup + Math.trunc((s * percent) / 100));
  }
  if (wall) wear(b, from, wall, Math.trunc((all * skillOf(wall).taken) / 100));
  wear(b, from, u, wall ? Math.trunc((all * skillOf(wall).through) / 100) : all);
}

function take(b, from, u, d) {
  from.dealt += Math.min(d, u.hp);
  u.hp -= d;
  if (u.hp > 0) return;
  u.state = 'lost';
  u.lost += 1;
  u.returnAt = b.commanders[u.cmd].once ? NEVER : b.tick + REDROP_AFTER_LOSS;
  from.kills += 1;
  b.events.push({ kind: 'down', id: u.id, by: from.id, x: u.x, y: u.y, side: u.side, chassis: u.chassis });
}


export function harm(b, u, percent, sup) {
  const part = u.order === 'back' ? Math.trunc((percent * BACK_PERCENT) / 100) : percent;
  if (CHASSIS[u.chassis].cls === 'frame' && !bracing(b, u)) u.sup = Math.min(1000, u.sup + sup);
  take(b, { dealt: 0, kills: 0, id: 0 }, u, Math.trunc((u.maxHp * part) / 100));
}

function pickTarget(b, u) {
  const w = WEAPONS[u.weapon];
  if (u.focus) {
    const f = unitById(b, u.focus);
    if (f && alive(f) && !unseen(b, f)) { u.target = f.id; return; }
    u.focus = 0;
    u.order = 'hold';
    u.gx = u.x;
    u.gy = u.y;
  }
  let best = 0;
  let bestScore = -1;
  const reach = u.chassis === 'mauler' ? 62000 : reachOf(b, u);
  for (const e of b.units) {
    if (e.side === u.side || !alive(e) || e.chassis === 'wall') continue; 
    const good = w.vs[CHASSIS[e.chassis].cls];
    if (!good) continue;
    const dx = e.x - u.x;
    const dy = e.y - u.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > reach * reach || (w.minRange && d2 < w.minRange * w.minRange)) continue;
    if (unseen(b, e) || spared(b, e)) continue;
    
    const score = good * 4 + Math.trunc(((reach - isqrt(d2)) * 300) / reach) + (e.hp * 3 < e.maxHp ? 120 : 0) + (e.id === u.target ? 90 : 0);
    if (score > bestScore) { bestScore = score; best = e.id; }
  }
  u.target = best;
}

function fire(b, u) {
  if (u.cool > 0) { u.cool -= 1; return; }
  if (!u.target || u.order === 'back' || b.commanders[u.cmd].left || (planted(b, u) && u.until > b.tick)) return;
  const t = unitById(b, u.target);
  const w = WEAPONS[u.weapon];
  if (!t || !alive(t)) { u.target = 0; return; }
  if (!near(u.x, u.y, t.x, t.y, reachOf(b, u) + CHASSIS[t.chassis].r) || (w.minRange && near(u.x, u.y, t.x, t.y, w.minRange))) return;
  u.cool = w.every + b.rng.below(1 + (w.every >> 2));
  if (u.sup >= SUPPRESSED) u.cool *= 2;
  u.cool = Math.trunc((u.cool * u.pace) / 100);
  if (using(b, u) && skillOf(u).every) u.cool = Math.trunc((u.cool * skillOf(u).every) / 100);
  const pounce = u.chassis === 'mauler' && using(b, u);
  if (pounce) u.until = 0;
  b.events.push({ kind: 'shot', id: u.id, to: t.id, weapon: u.weapon, x: u.x, y: u.y, tx: t.x, ty: t.y, air: !!CHASSIS[t.chassis].flies, pounce });
  hurt(b, u, t, pounce ? skillOf(u).percent : 100);
  if (!w.splash) return;
  for (const e of b.units) {
    if (e === t || e.side === u.side || !alive(e) || CHASSIS[e.chassis].flies) continue;
    if (near(e.x, e.y, t.x, t.y, w.splash)) hurt(b, u, e, 50);
  }
}







function stalls(b, u) {
  if (u.rest > b.tick && u.dodge <= b.tick) return true;
  if (u.order === 'back' || u.dodge > b.tick || !CHASSIS[u.chassis].speed) { u.seenAt = 0; return false; }
  const to = u.gx * 7 + u.gy;
  if (!u.seenAt || b.tick - u.seenAt > 25 || u.seenTo !== to) { u.seenAt = b.tick; u.seenTo = to; u.seenX = u.x; u.seenY = u.y; u.tried = 0; return false; }
  if (u.wasBusy) u.tried += 1;
  if (b.tick - u.seenAt < 20) return false;
  const hoped = paceOf(u) * u.tried;
  const stuck = u.tried >= 8 && u.sup < SUPPRESSED && near(u.x, u.y, u.seenX, u.seenY, Math.trunc(hoped / 3));
  u.seenAt = b.tick; u.seenX = u.x; u.seenY = u.y; u.tried = 0;
  if (!stuck) return false;
  if (!u.path?.length && near(u.x, u.y, u.gx, u.gy, SETTLES)) { u.aside = b.tick + 400; return false; }
  u.way = null; u.rest = b.tick + 8 + (u.id * 7) % 13; return true;
}
const LOOKS = 7000; 
const FAN = [[1000, 0], [966, 259], [966, -259], [866, 500], [866, -500], [707, 707], [707, -707], [500, 866], [500, -866], [259, 966], [259, -966], [0, 1000], [0, -1000], [-259, 966], [-259, -966]];
const paceOf = (u) => Math.trunc((CHASSIS[u.chassis].speed * u.speed) / 100);






function steer(b, u, vx, vy, gx, gy, d, rocksOnly) {
  const c = CHASSIS[u.chassis]; const pace = paceOf(u); const by = []; const last = (u.way?.length || 0) < 2;
  const look = (o, gap, soft) => {
    const wx = o.x - u.x; const wy = o.y - u.y; const far = gap + LOOKS;
    if (wx > far || wx < -far || wy > far || wy < -far) return 0;
    const q = isqrt(wx * wx + wy * wy); if (q < far) by.push({ wx, wy, q, edge: Math.min(gap, Math.trunc((q * 94) / 100)) * 1000, free: soft && q * 10 > gap * 8 ? Math.max(1000, q - gap) : q - gap }); 
    return q;
  };
  for (const k of b.rocks) { const gap = k.r + Math.trunc(c.r / 2) + 300; if (!near(gx, gy, k.x, k.y, gap + 700)) look(k, gap); }
  if (!rocksOnly) for (const v of b.units) {
    const vc = CHASSIS[v.chassis]; if (v === u || !alive(v) || vc.flies) continue;
    if (v.busy && (v.headX || 0) * vx + (v.headY || 0) * vy > 900000 && paceOf(v) * 10 >= pace * 9) continue; 
    const gap = c.r + vc.r + 200;
    const yields = v.side === u.side && !v.busy && vc.speed > 0 && !rooted(b, v); 
    if (!last || (yields && d > SETTLES) || !near(gx, gy, v.x, v.y, gap)) look(v, gap, yields);
    else if (near(u.x, u.y, v.x, v.y, gap + 300)) return null; 
  }
  if (!by.length) return { vx, vy };
  let best = null; let most = -Infinity;
  for (const [cos, sin] of FAN) {
    const x = Math.trunc((vx * cos - vy * sin) / 1000); const y = Math.trunc((vx * sin + vy * cos) / 1000);
    let free = LOOKS;
    for (const k of by) { const along = k.wx * x + k.wy * y; if (along > 0 && along <= d * 1000 && Math.abs(x * k.wy - y * k.wx) < k.edge) free = Math.min(free, k.free); }
    if (free < 400) continue;
    const worth = 2 * cos + (u.wasBusy ? Math.trunc(((u.headX || 0) * x + (u.headY || 0) * y) / 1000) : 0) - Math.trunc(((LOOKS - free) * 1500) / LOOKS);
    if (worth > most) { most = worth; best = { vx: x, vy: y, slow: free <= 1000 }; }
  }
  return best;
}
const SETTLES = 14000; 

const PASSED = 15000; 
function walk(b, u) {
  const c = CHASSIS[u.chassis];
  u.busy = false;
  if (stalls(b, u)) return;
  if (!c.speed) { const e = u.target ? unitById(b, u.target) : null; if (e && alive(e)) turn(u, e.x - u.x, e.y - u.y); return; } 
  const flees = u.dodge > b.tick && u.order !== 'back'; 
  while (u.path?.length && near(u.x, u.y, u.path[0].x, u.path[0].y, PASSED)) u.path.shift();
  const on = u.path?.length ? u.path[0] : null;
  let gx = flees ? u.stepX : on ? on.x : u.gx;
  let gy = flees ? u.stepY : on ? on.y : u.gy;
  const t = u.target ? unitById(b, u.target) : null;
  const w = WEAPONS[u.weapon];
  if (!flees && !on && t && alive(t) && u.order !== 'back' && u.order !== 'move') {
    if (rooted(b, u)) { turn(u, t.x - u.x, t.y - u.y); return; }
    const d = dist(u.x, u.y, t.x, t.y);
    
    const inRange = d <= Math.trunc(((reachOf(b, u) + (u.chassis === 'mauler' ? CHASSIS[t.chassis].r : 0)) * 9) / 10);
    const atGoal = near(u.x, u.y, u.gx, u.gy, 9000);
    if (u.focus || (u.chassis === 'mauler' && u.order === 'go')) {
      if (!inRange) { gx = t.x; gy = t.y; } else { gx = u.x; gy = u.y; }
    } else if (inRange && u.order === 'go' && !atGoal && c.usesCover !== true) { gx = u.x; gy = u.y; }
    
    if (gx === u.x && gy === u.y) turn(u, t.x - u.x, t.y - u.y);
  }
  if (rooted(b, u)) return;
  if (!c.flies && !(gx === u.x && gy === u.y)) { const p = corner(b, u, gx, gy); gx = p.x; gy = p.y; }
  const dx = gx - u.x;
  const dy = gy - u.y;
  const d = isqrt(dx * dx + dy * dy);
  if (d < 900 || (!flees && u.aside > b.tick && near(u.x, u.y, u.gx, u.gy, SETTLES))) return;
  let step = paceOf(u);
  if (u.order === 'back') step = Math.trunc((step * RUN_PERCENT) / 100);
  else if (u.sup >= PINNED) return;
  else if (u.sup >= SUPPRESSED) step = Math.trunc(step / 2);
  step = Math.min(step, d);
  let vx = Math.trunc((dx * 1000) / d);
  let vy = Math.trunc((dy * 1000) / d);
  if (!c.flies) {
    const way = steer(b, u, vx, vy, gx, gy, d, flees);
    const round = !!way && (way.vx !== vx || way.vy !== vy);
    
    if (!way || ((round || u.round) && u.wasBusy && way.vx * (u.headX || 0) + way.vy * (u.headY || 0) < 0)) { u.rest = b.tick + 10 + (u.id * 5) % 9; u.round = false; return; }
    u.round = round; ({ vx, vy } = way); if (way.slow) step = (step + 1) >> 1; 
  }
  u.busy = true; u.headX = vx; u.headY = vy;
  u.x = clamp(u.x + Math.trunc((vx * step) / 1000), 4000, FIELD_W - 4000);
  u.y = clamp(u.y + Math.trunc((vy * step) / 1000), 4000, FIELD_H - 4000);
  turn(u, vx, vy);
}






const opposite = (b, side) => !!b.place && side === 1;
const across = (p) => ({ x: FIELD_W - p.x, y: FIELD_H - p.y });
export const dryFor = (b, u, x, y) => (opposite(b, u.side) ? across(dryPlace(b.nav, FIELD_W - x, FIELD_H - y)) : dryPlace(b.nav, x, y));


function corner(b, u, gx, gy) {
  const goal = dryFor(b, u, gx, gy);
  const g = cellOf(goal.x, goal.y);
  const look = (b.tick + u.id) % 5 === 0;
  const check = u.way?.length > 1 ? look : (b.tick + u.id) % 40 === 0;
  if (!u.way || u.wayTo !== g || (check && !openWay(b.nav, u.x, u.y, u.way[0].x, u.way[0].y))) {
    u.way = opposite(b, u.side) ? route(b.nav, FIELD_W - u.x, FIELD_H - u.y, FIELD_W - goal.x, FIELD_H - goal.y).map(across) : route(b.nav, u.x, u.y, goal.x, goal.y);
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
        parked.aside = Math.max(parked.aside || 0, b.tick + 40);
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
  if (!CHASSIS[u.chassis].speed) { u.x = u.wasX; u.y = u.wasY; return; } 
  if (CHASSIS[u.chassis].flies || b.nav.cost[cellOf(u.x, u.y)] === 1 || !inDeep(b.deep, u.x, u.y, 2000)) return;
  if (!inDeep(b.deep, u.x, u.wasY, 2000)) u.y = u.wasY;
  else if (!inDeep(b.deep, u.wasX, u.y, 2000)) u.x = u.wasX;
  else { u.x = u.wasX; u.y = u.wasY; }
}

function takeBeacons(b, field) {
  for (const k of b.beacons) {
    if (k.lock) continue; 
    const on = [[], []];
    for (const u of field) if (!CHASSIS[u.chassis].flies && u.weapon !== 'none' && near(u.x, u.y, k.x, k.y, BEACON_R)) on[u.side].push(u);
    k.contested = on[0].length > 0 && on[1].length > 0;
    if (k.contested || (!on[0].length && !on[1].length)) continue;
    const side = on[0].length ? 0 : 1;
    const count = on[side].reduce((n, u) => n + (bracing(b, u) ? skillOf(u).holds : 1), 0);
    const pull = Math.min(BEACON_RATE_MAX, BEACON_RATE + count - 1);
    const rate = side === 1 && k.slow ? Math.max(1, Math.trunc(pull / k.slow)) : pull; 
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
  if (b.mission) { runMission(b, field); if (b.over) b.events.push({ kind: 'over', ...b.over }); return; }
  const held = [beaconsOf(b, 0), beaconsOf(b, 1)];
  for (const side of [0, 1]) if (held[side] === b.beacons.length) b.over = { side, why: 'beacons', held };
  if (!b.over && b.tick >= b.closes) {
    const left = [0, 1].map((s) => field.some((u) => u.side === s));
    if (left[0] !== left[1]) b.over = { side: left[0] ? 0 : 1, why: 'rout', held };
  }
  if (!b.over && b.tick >= b.ends) b.over = { side: held[0] === held[1] ? -1 : Number(held[1] > held[0]), why: 'time', held };
  if (b.over) b.events.push({ kind: 'over', ...b.over });
}


export function step(b, think) {
  if (b.over) return;
  if (b.setup) { const all = b.units.filter(alive); runSetup(b, () => { for (const u of all) { u.wasX = u.x; u.wasY = u.y; u.wasBusy = u.busy; } separate(b, all); separate(b, all); for (const u of all) keepDry(b, u); }); return; }
  b.tick += 1;
  if (think) for (const c of b.commanders) if (!c.isPlayer && b.tick >= c.thinkAt) think(b, c);
  if (b.tick === b.closes) b.events.push({ kind: 'closed' });
  for (const u of b.units) {
    if (alive(u)) continue;
    if (b.tick >= u.returnAt && atPost(b, u) && (b.tick < b.closes || b.commanders[u.cmd].comes)) land(b, u);
  }
  const field = b.units.filter(alive);
  for (const u of field) { u.wasX = u.x; u.wasY = u.y; u.wasBusy = u.busy; }
  for (const u of field) {
    if (u.sup > 0) u.sup = Math.max(0, u.sup - 9);
    if (u.mend && (b.tick + u.id) % TICKS === 0) u.hp = Math.min(u.maxHp, u.hp + Math.trunc((u.maxHp * u.mend) / 100));
    if ((b.tick + u.id) % 6 === 0) pickTarget(b, u);
    walk(b, u);
    const home = b.landing[u.side];
    if (u.order === 'back' && near(u.x, u.y, home.x, home.y, LANDING_R)) {
      if (b.tick < b.closes) goAboard(b, u, REDROP_AFTER_RETREAT);
      else { u.order = 'hold'; u.gx = u.x; u.gy = u.y; }
    }
  }
  for (const u of field) if (alive(u)) fire(b, u);
  runField(b, field.filter(alive));
  const left = field.filter(alive);
  separate(b, left); separate(b, left); 
  for (const u of left) keepDry(b, u);
  takeBeacons(b, left);
  runBeasts(b, left);
  judge(b, left);
}


export function fingerprint(b) {
  let h = (b.tick ^ b.rng.state ^ (b.stood << 16) ^ ((b.setup?.left || 0) << 8)) | 0;
  const mix = (n) => { h = (Math.imul(h ^ (h >>> 15), 0x9e3779b1) + n) | 0; };
  for (const u of b.units) for (const n of [u.x, u.y, u.hp, u.crumb || 0, u.kills, u.gx, u.gy, u.cool, u.sup, u.target, u.returnAt, u.order.length, u.ready, u.until, u.mark, u.marked, u.maxHp, u.branch, u.speed, u.reach, u.power, u.pace, u.calm, u.mend, u.guard, u.path?.length || 0]) mix(n);
  for (const c of b.commanders) { mix(c.isPlayer ? 1 : 0); mix(c.thinkAt); }
  for (const k of b.beacons) for (const n of [k.hold, k.side, k.x, k.y, k.next, k.grip?.id || 0]) mix(n);
  if (b.mission) for (const n of [b.mission.step, b.mission.count, b.mission.since, b.mission.done, b.closes]) mix(n);
  if (b.danger) for (const n of [b.danger.next, b.danger.turn, b.danger.strikes.length, b.danger.until]) mix(n);
  return h;
}


export function saveBattle(b) {
  const { tick, beacons, rocks, deep, units, commanders, over, playerSide, nextId, landing, ends, closes, mission, place: spot, danger, stood, setup } = b;
  return structuredClone({ v: 1, rng: b.rng.state, tick, beacons, rocks, deep, units, commanders, over, playerSide, nextId, landing, ends, closes, mission, field: spot?.id || '', danger, stood, setup });
}

export function loadBattle(blob) {
  if (blob?.v !== 1 || !blob.units?.length || !Array.isArray(blob.beacons) || (blob.mission ? !missionOf(blob.mission.id) : blob.beacons.length !== 5)) throw new Error('not a saved battle');
  const { v, rng: state, field = '', danger = null, ...rest } = structuredClone(blob);
  const spot = danger ? fieldOf(field) : null;
  if (danger && !spot) throw new Error('not a saved battle');
  rest.units = rest.units.map((u) => ({ ...PLAIN, ready: 0, until: 0, mark: 0, marked: 120, parts: [], paint: 0, dodge: 0, stepX: 0, stepY: 0, hid: false, ...u })); 
  rest.beacons = rest.beacons.map((k) => ({ ...bedOf(k), ...k })); 
  const rng = new Rng(1);
  rng.state = state;
  return { ends: BATTLE_TICKS, closes: LANDING_CLOSES, mission: null, stood: 0, setup: null, ...rest, place: spot, danger, rng, nav: chart(rest.deep, rest.rocks, rest.beacons[0] || rest.landing[0]), events: [] };
}
