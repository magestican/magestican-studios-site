

import { Rng } from '../../../web-engine/rts/rng.js';
import { CHASSIS, WEAPONS, FITTED, WAYS, PARTS, FITS, PART_SLOTS, build, START_SQUAD, SQUAD_SIZE } from './sim/data.js';
import { LEANS } from './sim/force.js';
import { MISSIONS } from './sim/missions.js';
import { stillMet } from './radio.js';

export const SAVE_KEY = 'tidebreach-save-v1';
const ROWS = [3, 4, 5, 4, 3];
const NAMES = ['Sunreef', 'Whitewake', 'Tern Rocks', 'Low Lantern', 'Amber Shelf', 'The Fans', 'Kelp Stair', 'Brightwater', 'Long Shoal', 'Glass Mile',
  'Anchor Down', 'Saltmarch', 'High Coral', 'Drift Gate', 'Pale Ridge', 'Gullhome', 'Red Shallows', 'Far Lantern', 'Last Ledge'];
const CALLSIGNS = ['Anvil', 'Falcon', 'Fathom', 'Harrow', 'Vigil', 'Iron Bell', 'Sabre', 'Warden', 'Talon', 'Breaker', 'Onyx', 'Comet', 'Halberd', 'Storm Crow', 'Bulwark', 'Last Light'];


const GROUND = ['salt', 'avenue', 'storm', 'hulls', 'avenue', 'storm', 'kelp', 'hulls', 'hulls', 'vents', 'hulls', 'salt', 'storm', 'avenue', 'salt', 'avenue', 'vents', 'avenue', 'kelp'];


export const PROVINCES = ROWS.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ row, x: i - (n - 1) / 2, y: row * 0.87 })))
  .map((p, id) => ({ id, name: NAMES[id], field: GROUND[id], ...p }));
const firstHolder = (p) => (p.row >= 3 ? 0 : p.row <= 1 ? 1 : p.id % 2);
export const neighbours = (id) => PROVINCES.filter((q) => q.id !== id && Math.hypot(q.x - PROVINCES[id].x, q.y - PROVINCES[id].y) < 1.1).map((q) => q.id);
export const GATES = [17, 1]; 

export const GATE_SIDES = GATES.map((g) => PROVINCES.filter((p) => p.row === PROVINCES[g].row && p.id !== g).map((p) => p.id));
const bare = (map, gate, house) => GATE_SIDES[gate].every((id) => map[id] === house);

export const xpForLevel = (level) => 60 * (level - 1) * level; 
export const levelOf = (xp) => { let l = 1; while (l < 20 && xp >= xpForLevel(l + 1)) l += 1; return l; };

export const provinceOf = (mission) => PROVINCES.findIndex((p) => p.name === MISSIONS.find((m) => m.id === mission)?.name);

export function storyMap(at) { const map = PROVINCES.map(firstHolder); for (const m of MISSIONS.slice(0, at)) map[provinceOf(m.id)] = 0; return map; }

export const levelPart = (xp) => { const l = levelOf(xp); return l >= 20 ? 1 : (xp - xpForLevel(l)) / (xpForLevel(l + 1) - xpForLevel(l)); };

const machine = (chassis, name) => ({ chassis, weapon: FITTED[chassis], plate: 0, way: 0, parts: [], paint: 0, name, xp: 0, kills: 0, battles: 0 });


function callsign(seed, n) {
  const round = Math.floor(n / CALLSIGNS.length);
  return new Rng(seed).shuffle([...CALLSIGNS])[n % CALLSIGNS.length] + (round ? ` ${round + 1}` : '');
}




export function newCampaign(seed = 1) {
  return {
    v: 1, seed, battles: 0, wins: 0, xp: 0, credits: 0, reserve: [], guns: {}, parts: {}, paints: [], hired: 0, story: 0, wars: 0, met: [],
    squad: START_SQUAD.map((c, i) => machine(c, callsign(seed, i))),
    map: PROVINCES.map(firstHolder),
  };
}


export const front = (c) => PROVINCES.filter((p) => c.map[p.id] === 1 && (p.id !== GATES[1] || bare(c.map, 1, 0)) && neighbours(p.id).some((n) => c.map[n] === 0)).map((p) => p.id);


export const tally = (map) => [0, 1].map((h) => map.filter((o) => o === h).length);

export function stake(c, id) {
  const now = front(c); const then = front({ map: c.map.map((h, i) => (i === id ? 0 : h)) });
  return { gate: id === GATES[1], opens: then.filter((q) => !now.includes(q)), shields: neighbours(id).filter((q) => c.map[q] === 0) };
}



export function approach(map, id) {
  const round = neighbours(id).map((q) => ({ dx: PROVINCES[q].x - PROVINCES[id].x, h: map[q] }));
  const more = (l) => { const n = l.filter((q) => q.h === 0).length * 2 - l.length; return n > 0 ? 0 : n < 0 ? 1 : -1; };
  const lands = [0, 1].map((h) => { const l = round.filter((q) => q.h === h); const m = l.reduce((s, q) => s + q.dx, 0) / (l.length || 1); return Math.abs(m) < 0.25 ? 0 : Math.sign(m); });
  return { west: more(round.filter((q) => q.dx < 0)), east: more(round.filter((q) => q.dx > 0)), lands };
}


export const groundOf = ({ west, east }) => (west === east ? ['groundTwo', 'foeTwo'][west] || '' : west >= 0 && east >= 0 ? 'groundEach' : west === 0 || east === 0 ? 'groundOne' : 'foeOne');

export function bestFront(c) {
  const worth = (id) => { const { west, east } = approach(c.map, id); return (id === GATES[1] ? 10 : 0) + [west, east].reduce((n, s) => n + (s === 0 ? 1 : s === 1 ? -1 : 0), 0); };
  return front(c).reduce((best, id) => (best < 0 || worth(id) > worth(best) ? id : best), -1);
}

export const FOE_MOST = 160;


export const foe = (c, id) => Math.min(FOE_MOST, 116 - (id < 0 ? 2 : PROVINCES[id].row) * 8 + (id === GATES[1] ? 6 : 0) + c.wars * 10);

export const frontOn = (c, field, wish = -1) => { const on = front(c).filter((id) => PROVINCES[id].field === field); return on.includes(wish) ? wish : on[0] ?? -1; };

const FIRST_MAP = { map: PROVINCES.map(firstHolder) };
const START_AT = bestFront(FIRST_MAP);

const DEAL = [START_AT, ...front(FIRST_MAP).filter((id) => id !== START_AT)]; DEAL.push(...PROVINCES.map((p) => p.id).filter((id) => !DEAL.includes(id)));


export function force(c, id) {
  if (id < 0) return '';
  const rng = new Rng(c.seed * 131 + c.wars * 977 + 17); const dealt = c.wars ? [] : ['', ...rng.shuffle(Object.keys(LEANS))];
  while (dealt.length < DEAL.length) dealt.push(...rng.shuffle([...Object.keys(LEANS), '']));
  return dealt[DEAL.indexOf(id)];
}


export const nextMission = (c) => MISSIONS[c.story] || null;
export const canPlay = (c, i) => i <= c.story;

export const missionPay = (i) => (i === MISSIONS.length - 1 ? 1500 : 60 + i * 15);


export const carry = (m) => CHASSIS[m.chassis].carry + (levelOf(m.xp) - 1) * 6;
export const PLATE_STEP = 10; 
export const PLATE_HP = 60;
export const load = (m) => WEAPONS[m.weapon].weight + m.plate * PLATE_STEP + m.parts.reduce((s, p) => s + PARTS[p].weight, 0);


export const MOUNTS = {
  trooper: ['carbine', 'repeater', 'lance'], prowler: ['repeater', 'carbine', 'lance'], bastion: ['cannon', 'repeater', 'lance'],
  longbow: ['mortar', 'lance'], kestrel: ['lance', 'repeater'], mauler: ['claws'],
};
export const FIRST_GUN = FITTED; 
export const OPENS = { trooper: 1, prowler: 1, bastion: 1, longbow: 1, kestrel: 1, mauler: 2 };
export const PRICE = { trooper: 40, prowler: 60, bastion: 110, longbow: 100, kestrel: 110, mauler: 90 };
export const PLATE_PRICE = 15;
export const GUN_PRICE = { carbine: 20, repeater: 30, lance: 45, cannon: 50, mortar: 50, claws: 0 };
export const PART_PRICE = { engine: 60, barrel: 70, loader: 80, welder: 70, cells: 60, guard: 50, claws: 80, hide: 60 };
export const WAY_LEVEL = 2; 
export const WAY_AGAIN = 80;
export const SECOND_MOUNT = 3; 
export const slots = (m) => (levelOf(m.xp) >= SECOND_MOUNT ? PART_SLOTS : 1);

export const PAINTS = [{ name: 'Bone', price: 0 }, { name: 'Verdigris', price: 40 }, { name: 'Deep green', price: 40 }, { name: 'Harbour bands', price: 60 }, { name: 'Beacon white', price: 0, won: true }];
export const WAR_PAY = 500; 
export const RESERVE = 8;
const half = (price) => Math.floor(price / 2);






const best = (list) => Math.max(...list);
const MOST = {
  armour: CHASSIS.bastion.hp + 5 * PLATE_HP, speed: 1.15 * best(Object.values(CHASSIS).map((c) => c.speed)), reach: 1.12 * best(Object.values(WEAPONS).map((w) => w.range)),
  hit: 1.14 * best(Object.values(WEAPONS).filter((w) => w.range > 20000).flatMap((w) => Object.values(w.vs).map((v) => (w.dmg * v) / w.every))),
};
export function facts({ chassis, weapon, plate, way = 0, parts = [] }) {
  const c = CHASSIS[chassis]; const w = WEAPONS[weapon]; const u = build({ chassis, plate: plate * PLATE_HP, way, parts });
  return {
    armour: Math.min(1, u.maxHp / MOST.armour), speed: Math.min(1, (c.speed * u.speed) / 100 / MOST.speed), reach: Math.min(1, (w.range * u.reach) / 100 / MOST.reach),
    vs: Object.fromEntries(Object.entries(w.vs).map(([k, v]) => [k, Math.min(1, ((w.dmg * v) / w.every) * (u.power / u.pace) / MOST.hit)])),
  };
}


export function fitWeapon(c, slot, weapon) {
  const m = c.squad[slot];
  if (!MOUNTS[m.chassis].includes(weapon)) return 'This frame has no mount for it.';
  if (m.weapon === weapon) return '';
  if (load({ ...m, weapon }) > carry(m)) return `Too heavy. ${m.name} carries ${carry(m)}.`;
  if (c.guns[weapon]) c.guns[weapon] -= 1;
  else if (c.credits < GUN_PRICE[weapon]) return `${GUN_PRICE[weapon] - c.credits} credits short.`;
  else c.credits -= GUN_PRICE[weapon];
  c.guns[m.weapon] = (c.guns[m.weapon] || 0) + 1;
  m.weapon = weapon;
  return '';
}
export function sellGun(c, weapon) {
  if (!c.guns[weapon]) return 'None of these in the store.';
  c.guns[weapon] -= 1;
  c.credits += half(GUN_PRICE[weapon]);
  return '';
}
export function addPlate(c, slot, n) {
  const m = c.squad[slot];
  if (n < 0) { if (!m.plate) return 'No plate to take off.'; m.plate -= 1; c.credits += PLATE_PRICE; return ''; }
  if (load(m) + PLATE_STEP > carry(m)) return `Too heavy. ${m.name} carries ${carry(m)}.`;
  if (c.credits < PLATE_PRICE) return `${PLATE_PRICE - c.credits} credits short.`;
  c.credits -= PLATE_PRICE;
  m.plate += 1;
  return '';
}

export const waiting = (m) => !m.way && levelOf(m.xp) >= WAY_LEVEL;

export function chooseWay(c, slot, way) {
  const m = c.squad[slot];
  if (!WAYS[m.chassis][way - 1]) return 'There is no such way.';
  if (m.way === way) return '';
  if (levelOf(m.xp) < WAY_LEVEL) return `Opens when ${m.name} reaches level ${WAY_LEVEL}.`;
  if (m.way) { if (c.credits < WAY_AGAIN) return `${WAY_AGAIN - c.credits} credits short.`; c.credits -= WAY_AGAIN; }
  m.way = way;
  return '';
}

export function unfit(c, slot, part) {
  const m = c.squad[slot];
  if (!FITS[m.chassis].includes(part)) return 'This frame has no mount for it.';
  if (m.parts.includes(part)) return '';
  if (m.parts.length >= slots(m)) return m.parts.length < PART_SLOTS ? `A second mount opens at level ${SECOND_MOUNT}.` : 'Both mounts are full. Take a part off first.';
  if (load(m) + PARTS[part].weight > carry(m)) return `Too heavy. ${m.name} carries ${carry(m)}.`;
  return c.parts[part] || c.credits >= PART_PRICE[part] ? '' : `${PART_PRICE[part] - c.credits} credits short.`;
}

export function fitPart(c, slot, part) {
  const m = c.squad[slot]; const no = unfit(c, slot, part);
  if (no || m.parts.includes(part)) return no;
  if (c.parts[part]) c.parts[part] -= 1; else c.credits -= PART_PRICE[part];
  m.parts.push(part);
  return '';
}

export function dropPart(c, slot, part) {
  const m = c.squad[slot];
  if (!m.parts.includes(part)) return 'It is not fitted.';
  m.parts = m.parts.filter((p) => p !== part);
  c.parts[part] = (c.parts[part] || 0) + 1;
  return '';
}
export const hasPaint = (c, i) => i === 0 || c.paints.includes(i);

export function paint(c, slot, i) {
  if (!hasPaint(c, i)) {
    if (PAINTS[i].won) return 'Won by taking the far gate.';
    if (c.credits < PAINTS[i].price) return `${PAINTS[i].price - c.credits} credits short.`;
    c.credits -= PAINTS[i].price; c.paints.push(i);
  }
  c.squad[slot].paint = i;
  return '';
}

export function locked(c, chassis) {
  if (levelOf(c.xp) < OPENS[chassis]) return `Opens at commander level ${OPENS[chassis]}.`;
  if (c.credits < PRICE[chassis]) return `${PRICE[chassis] - c.credits} credits short.`;
  return c.reserve.length >= RESERVE ? 'The reserve is full. Sell a machine first.' : '';
}

export function buyMachine(c, slot, chassis) {
  const no = locked(c, chassis);
  if (no) return no;
  c.credits -= PRICE[chassis];
  c.reserve.push(c.squad[slot]);
  c.squad[slot] = machine(chassis, callsign(c.seed, SQUAD_SIZE + c.hired));
  c.hired += 1;
  return '';
}

export function field(c, slot, at) {
  [c.squad[slot], c.reserve[at]] = [c.reserve[at], c.squad[slot]];
}

export const worth = (m) => half(PRICE[m.chassis]) + m.plate * PLATE_PRICE;
export const gunWorth = (weapon) => half(GUN_PRICE[weapon]);
export function sellMachine(c, at) {
  const [m] = c.reserve.splice(at, 1);
  c.credits += worth(m);
  if (m.weapon !== FITTED[m.chassis]) c.guns[m.weapon] = (c.guns[m.weapon] || 0) + 1;
  for (const p of m.parts) c.parts[p] = (c.parts[p] || 0) + 1;
}


export const muster = (c) => c.squad.slice(0, SQUAD_SIZE).map((m) => ({ chassis: m.chassis, weapon: m.weapon, plate: m.plate * PLATE_HP, way: m.way, parts: [...m.parts], paint: m.paint }));


const BASE_PAY = 50;






export function finishBattle(c, battle, province, me = 0, crew = c.squad.map((m) => m.name)) {
  const { over } = battle; const map = [...c.map];
  const won = over.side === battle.commanders[me].side;
  const mine = battle.units.filter((u) => u.cmd === me);
  c.battles += 1;
  if (won) c.wins += 1;
  const rows = mine.map((u, i) => {
    const m = [...c.squad, ...c.reserve].find((o) => o.name === crew[i]) || machine(u.chassis, crew[i]);
    const before = levelOf(m.xp); const part = levelPart(m.xp);
    const gained = Math.round(u.dealt / 60) + u.kills * 6 + u.held * 20 + (won ? 20 : 8);
    m.xp += gained; m.kills += u.kills; m.battles += 1;
    return { name: m.name, chassis: u.chassis, way: u.branch, parts: u.parts, paint: u.paint, choice: waiting(m), kills: u.kills, held: u.held, lost: u.lost, gained, level: levelOf(m.xp), up: levelOf(m.xp) > before, from: levelOf(m.xp) > before ? 0 : part, to: levelPart(m.xp) };
  });
  const best = rows.reduce((b, r, i) => ((r.kills - rows[b].kills || r.gained - rows[b].gained) > 0 ? i : b), 0);
  const before = levelOf(c.xp);
  const own = province >= 0; const ended = won && province === GATES[1];
  const credits = (ended ? WAR_PAY : 0) + BASE_PAY + mine.reduce((s, u) => s + u.kills * 2 + u.held * 8, 0) + (won ? 40 : 0);
  c.xp += Math.round(rows.reduce((s, r) => s + r.gained, 0) / 4);
  c.credits += credits;
  const moves = [];
  if (won && own) { c.map[province] = 0; moves.push({ id: province, to: 0 }); }
  
  const rng = new Rng(c.seed * 7919 + c.battles);
  const open = PROVINCES.filter((p) => c.map[p.id] === 0 && p.id !== province && (p.id !== GATES[0] || bare(c.map, 0, 1)) && neighbours(p.id).some((n) => c.map[n] === 1)).map((p) => p.id);
  if (own && open.length && rng.chance(won ? 30 : 60)) { const id = open[rng.below(open.length)]; c.map[id] = 1; moves.push({ id, to: 1 }); }
  if (ended) { 
    c.map = newCampaign(c.seed).map;
    c.wars += 1;
    PAINTS.forEach((p, i) => { if (p.won && !hasPaint(c, i)) c.paints.push(i); });
  }
  const fallen = !ended && c.map[GATES[0]] === 1; 
  if (fallen) c.map = newCampaign(c.seed).map;
  return { won, draw: over.side < 0, rows, best, before: map, credits, moves, ended, fallen, level: levelOf(c.xp), up: levelOf(c.xp) > before };
}


export function finishMission(c, battle, crew) {
  const at = MISSIONS.findIndex((m) => m.id === battle.mission.id);
  const r = finishBattle(c, battle, -1, 0, crew);
  const first = r.won && at === c.story;
  if (first) { c.story += 1; c.credits += missionPay(at); r.credits += missionPay(at); }
  return { ...r, at, first, end: r.won && at === MISSIONS.length - 1 };
}

const whole = (m) => MOUNTS[m?.chassis]?.includes(m.weapon);

function renew(m) {
  m.way = WAYS[m.chassis][m.way - 1] ? m.way : 0;
  m.parts = Array.isArray(m.parts) ? FITS[m.chassis].filter((p) => m.parts.includes(p)).slice(0, PART_SLOTS) : [];
  m.paint = PAINTS[m.paint] ? m.paint : 0;
}




export function keptOrNew(storage, seed) {
  try { const old = load1(storage().getItem(SAVE_KEY) || ''); if (old) return old; } catch {  }
  const c = newCampaign(seed);
  try { storage().setItem(SAVE_KEY, JSON.stringify(c)); } catch {  }
  return c;
}
export function load1(text) {
  try {
    const c = JSON.parse(text);
    if (!c || c.v !== 1 || c.squad.length !== SQUAD_SIZE || c.map.length !== PROVINCES.length) return null;
    c.reserve ??= []; c.guns ??= {}; c.hired ??= 0; 
    c.credits ??= c.salvage ?? 0; delete c.salvage; c.parts ??= {}; c.paints ??= []; 
    c.story = Number.isInteger(c.story) ? Math.max(0, Math.min(MISSIONS.length, c.story)) : 0; 
    c.met = stillMet(Array.isArray(c.met) ? c.met : [], c.story); 
    c.wars ??= Number(c.paints.some((i) => PAINTS[i]?.won)); 
    const all = [...c.squad, ...c.reserve];
    if (!all.every(whole)) return null;
    all.forEach(renew);
    return c;
  } catch { return null; }
}
