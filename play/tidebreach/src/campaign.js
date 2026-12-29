

import { Rng } from '../../../web-engine/rts/rng.js';
import { CHASSIS, WEAPONS, FITTED, START_SQUAD, SQUAD_SIZE } from './sim/data.js';

export const SAVE_KEY = 'tidebreach-save-v1';
const ROWS = [3, 4, 5, 4, 3];
const NAMES = ['Sunreef', 'Whitewake', 'Tern Rocks', 'Low Lantern', 'Amber Shelf', 'The Fans', 'Kelp Stair', 'Brightwater', 'Long Shoal', 'Glass Mile',
  'Anchor Down', 'Saltmarch', 'High Coral', 'Drift Gate', 'Pale Ridge', 'Gullhome', 'Red Shallows', 'Far Lantern', 'Last Ledge'];
const CALLSIGNS = ['Anvil', 'Rook', 'Fathom', 'Harrow', 'Vigil', 'Iron Bell', 'Sabre', 'Warden', 'Talon', 'Breaker', 'Onyx', 'Cinder', 'Halberd', 'Storm Crow', 'Bulwark', 'Last Light'];


export const PROVINCES = ROWS.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ row, x: i - (n - 1) / 2, y: row * 0.87 })))
  .map((p, id) => ({ id, name: NAMES[id], ...p }));
export const neighbours = (id) => PROVINCES.filter((q) => q.id !== id && Math.hypot(q.x - PROVINCES[id].x, q.y - PROVINCES[id].y) < 1.1).map((q) => q.id);
export const GATES = [17, 1]; 

export const xpForLevel = (level) => 60 * (level - 1) * level; 
export const levelOf = (xp) => { let l = 1; while (l < 20 && xp >= xpForLevel(l + 1)) l += 1; return l; };

export const levelPart = (xp) => { const l = levelOf(xp); return l >= 20 ? 1 : (xp - xpForLevel(l)) / (xpForLevel(l + 1) - xpForLevel(l)); };

const machine = (chassis, name) => ({ chassis, weapon: FITTED[chassis], plate: 0, name, xp: 0, kills: 0, battles: 0 });


function callsign(seed, n) {
  const round = Math.floor(n / CALLSIGNS.length);
  return new Rng(seed).shuffle([...CALLSIGNS])[n % CALLSIGNS.length] + (round ? ` ${round + 1}` : '');
}


export function newCampaign(seed = 1) {
  return {
    v: 1, seed, battles: 0, wins: 0, xp: 0, salvage: 0, reserve: [], guns: {}, hired: 0,
    squad: START_SQUAD.map((c, i) => machine(c, callsign(seed, i))),
    map: PROVINCES.map((p) => (p.row >= 3 ? 0 : p.row <= 1 ? 1 : p.id % 2)),
  };
}


export const front = (c) => PROVINCES.filter((p) => c.map[p.id] === 1 && neighbours(p.id).some((n) => c.map[n] === 0)).map((p) => p.id);


export const tally = (map) => [0, 1].map((h) => map.filter((o) => o === h).length);

export function stake(c, id) {
  const now = front(c); const then = front({ map: c.map.map((h, i) => (i === id ? 0 : h)) });
  return { gate: id === GATES[1], opens: then.filter((q) => !now.includes(q)), shields: neighbours(id).filter((q) => c.map[q] === 0) };
}


export const carry = (m) => CHASSIS[m.chassis].carry + (levelOf(m.xp) - 1) * 6;
export const PLATE_STEP = 10; 
export const PLATE_HP = 60;
export const load = (m) => WEAPONS[m.weapon].weight + m.plate * PLATE_STEP;


export const MOUNTS = {
  trooper: ['carbine', 'repeater', 'lance'], prowler: ['repeater', 'carbine', 'lance'], bastion: ['cannon', 'repeater', 'lance'],
  longbow: ['mortar', 'lance'], kestrel: ['lance', 'repeater'], mauler: ['claws'],
};
export const FIRST_GUN = FITTED; 
export const OPENS = { trooper: 1, prowler: 1, bastion: 1, longbow: 1, kestrel: 1, mauler: 2 };
export const PRICE = { trooper: 40, prowler: 60, bastion: 110, longbow: 100, kestrel: 110, mauler: 90 };
export const PLATE_PRICE = 15;
export const GUN_PRICE = { carbine: 20, repeater: 30, lance: 45, cannon: 50, mortar: 50, claws: 0 };
export const RESERVE = 8;
const half = (price) => Math.floor(price / 2);






const best = (list) => Math.max(...list);
const MOST = {
  armour: CHASSIS.bastion.hp + 5 * PLATE_HP, speed: best(Object.values(CHASSIS).map((c) => c.speed)), reach: best(Object.values(WEAPONS).map((w) => w.range)),
  hit: best(Object.values(WEAPONS).filter((w) => w.range > 20000).flatMap((w) => Object.values(w.vs).map((v) => (w.dmg * v) / w.every))),
};
export function facts({ chassis, weapon, plate }) {
  const c = CHASSIS[chassis]; const w = WEAPONS[weapon];
  return {
    armour: Math.min(1, (c.hp + plate * PLATE_HP) / MOST.armour), speed: c.speed / MOST.speed, reach: w.range / MOST.reach,
    vs: Object.fromEntries(Object.entries(w.vs).map(([k, v]) => [k, Math.min(1, (w.dmg * v) / w.every / MOST.hit)])),
  };
}


export function fitWeapon(c, slot, weapon) {
  const m = c.squad[slot];
  if (!MOUNTS[m.chassis].includes(weapon)) return 'This frame has no mount for it.';
  if (m.weapon === weapon) return '';
  if (WEAPONS[weapon].weight + m.plate * PLATE_STEP > carry(m)) return `Too heavy. ${m.name} carries ${carry(m)}.`;
  if (c.guns[weapon]) c.guns[weapon] -= 1;
  else if (c.salvage < GUN_PRICE[weapon]) return `${GUN_PRICE[weapon] - c.salvage} salvage short.`;
  else c.salvage -= GUN_PRICE[weapon];
  c.guns[m.weapon] = (c.guns[m.weapon] || 0) + 1;
  m.weapon = weapon;
  return '';
}
export function sellGun(c, weapon) {
  if (!c.guns[weapon]) return 'None of these in the store.';
  c.guns[weapon] -= 1;
  c.salvage += half(GUN_PRICE[weapon]);
  return '';
}
export function addPlate(c, slot, n) {
  const m = c.squad[slot];
  if (n < 0) { if (!m.plate) return 'No plate to take off.'; m.plate -= 1; c.salvage += PLATE_PRICE; return ''; }
  if (load(m) + PLATE_STEP > carry(m)) return `Too heavy. ${m.name} carries ${carry(m)}.`;
  if (c.salvage < PLATE_PRICE) return `${PLATE_PRICE - c.salvage} salvage short.`;
  c.salvage -= PLATE_PRICE;
  m.plate += 1;
  return '';
}

export function locked(c, chassis) {
  if (levelOf(c.xp) < OPENS[chassis]) return `Opens at commander level ${OPENS[chassis]}.`;
  if (c.salvage < PRICE[chassis]) return `${PRICE[chassis] - c.salvage} salvage short.`;
  return c.reserve.length >= RESERVE ? 'The reserve is full. Sell a machine first.' : '';
}

export function buyMachine(c, slot, chassis) {
  const no = locked(c, chassis);
  if (no) return no;
  c.salvage -= PRICE[chassis];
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
  c.salvage += worth(m);
  if (m.weapon !== FITTED[m.chassis]) c.guns[m.weapon] = (c.guns[m.weapon] || 0) + 1;
}


export const muster = (c) => c.squad.slice(0, SQUAD_SIZE).map((m) => ({ chassis: m.chassis, weapon: m.weapon, plate: m.plate * PLATE_HP }));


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
    return { name: m.name, chassis: u.chassis, kills: u.kills, held: u.held, lost: u.lost, gained, level: levelOf(m.xp), up: levelOf(m.xp) > before, from: levelOf(m.xp) > before ? 0 : part, to: levelPart(m.xp) };
  });
  const best = rows.reduce((b, r, i) => ((r.kills - rows[b].kills || r.gained - rows[b].gained) > 0 ? i : b), 0);
  const before = levelOf(c.xp);
  const salvage = BASE_PAY + mine.reduce((s, u) => s + u.kills * 2 + u.held * 8, 0) + (won ? 40 : 0);
  c.xp += Math.round(rows.reduce((s, r) => s + r.gained, 0) / 4);
  c.salvage += salvage;
  const moves = [];
  const own = province >= 0;
  if (won && own) { c.map[province] = 0; moves.push({ id: province, to: 0 }); }
  
  const rng = new Rng(c.seed * 7919 + c.battles);
  const open = PROVINCES.filter((p) => c.map[p.id] === 0 && p.id !== province && p.id !== GATES[0] && neighbours(p.id).some((n) => c.map[n] === 1)).map((p) => p.id);
  if (own && open.length && rng.chance(won ? 30 : 60)) { const id = open[rng.below(open.length)]; c.map[id] = 1; moves.push({ id, to: 1 }); }
  const ended = c.map[GATES[1]] === 0;
  if (ended) c.map = newCampaign(c.seed).map; 
  return { won, draw: over.side < 0, rows, best, before: map, salvage, moves, ended, level: levelOf(c.xp), up: levelOf(c.xp) > before };
}

const whole = (m) => MOUNTS[m?.chassis]?.includes(m.weapon);
export function load1(text) {
  try {
    const c = JSON.parse(text);
    if (!c || c.v !== 1 || c.squad.length !== SQUAD_SIZE || c.map.length !== PROVINCES.length) return null;
    c.reserve ??= []; c.guns ??= {}; c.hired ??= 0; 
    return [...c.squad, ...c.reserve].every(whole) ? c : null;
  } catch { return null; }
}
