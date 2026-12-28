

import { addModule, catchUp, count, createColony, emptyColony, hasWaste, load, save, wantsModule } from './sim/colony.js';
import { openPlaces } from './sim/home.js';
import { LEAFCUTTER, LEAVES } from './sim/species.js';
import { DRY, promised } from './sim/water.js';
import { chilly } from './sim/warm.js';
import { waitsForQueen } from './sim/founding.js';

export const SAVE_KEY = 'antics.v1', SHELF_KEY = 'antics.v1.shelf'; 
const KINDS = Object.keys(LEAVES);



export function dishFor(given, size = 3, loves = null) {
  if (given === 0) return [KINDS[0]];
  const dish = Array.from({ length: size }, (_, i) => KINDS[(given + i) % KINDS.length]);
  if (loves && !dish.includes(loves)) dish[size - 1] = loves;
  return dish;
}

export const dishNow = (c, given) => (waitsForQueen(c) ? ['queen'] : c.founding && !c.ants.length ? [] : dishFor(given, 3, c.loves));

export function refill(dish, slot, given, size = 3, loves = null) {
  if (dish.length < size) return dishFor(given, size, loves);
  const next = dish.slice();
  const free = KINDS.filter((k) => !dish.includes(k));
  next[slot] = loves && !dish.some((k, i) => i !== slot && k === loves) ? loves : free[given % free.length];
  return next;
}



export function care(colony, was = {}) {
  return {
    mist: !colony.drops.length && promised(colony) < (was.mist ? 0.95 : DRY), 
    brush: hasWaste(colony) && colony.waste > (was.brush ? 0.5 : 7),
    warm: chilly(colony), 
    module: wantsModule(colony), 
  };
}

export const paleness = (colony) => Math.min(1, Math.max(0, (0.6 - colony.water) / 0.6));

export function keep(storage, colony, extra, now) {
  try { storage.setItem(SAVE_KEY, JSON.stringify({ at: now, ...extra, colony: save(colony) })); return true; } catch { return false; }
}

const begins = (colony) => ({ colony, fresh: true, given: 0, taught: [], found: [], news: null });

export function reopen(storage, now, seed) {
  let d = null;
  try { d = JSON.parse(storage.getItem(SAVE_KEY)); } catch {  }
  const colony = d && load(d.colony);
  if (!colony) return { ...begins(emptyColony(seed)), founded: false };
  const away = Math.max(0, (now - d.at) / 1000 || 0);
  return { colony, fresh: false, given: d.given || 0, taught: Array.isArray(d.taught) ? d.taught : [], found: Array.isArray(d.found) ? d.found : [], news: away > 60 ? catchUp(colony, away) : null, founded: !!d.founded };
}


export const MOST_HOMES = 4; 

const YOUNG = { minim: 4, media: 2, garden: 12, rooms: ['a', 'b'], brood: [[0.78, 70], [0.6, 130], [0.45, 200], [0.3, 280], [0.1, 380]] };
export function youngColony(seed, mother = null) {
  const c = createColony(seed, { ...LEAFCUTTER, start: YOUNG }), others = KINDS.filter((k) => LEAVES[k].like > 0 && k !== mother?.loves);
  c.species = LEAFCUTTER; c.loves = others[seed % others.length];
  return c;
}
function shelf(storage) {
  let list = null;
  try { list = JSON.parse(storage.getItem(SHELF_KEY)); } catch {  }
  return Array.isArray(list) ? list.filter((d) => d && load(d.colony)) : [];
}
export const homes = (storage) => 1 + shelf(storage).length;

function swap(storage, colony, extra, now, next, rest) {
  const was = [SHELF_KEY, SAVE_KEY].map((k) => [k, storage.getItem(k)]);
  try {
    storage.setItem(SHELF_KEY, JSON.stringify([...rest, { at: now, colony: save(colony) }]));
    storage.setItem(SAVE_KEY, JSON.stringify({ ...next, ...extra }));
    return true;
  } catch {
    for (const [k, v] of was) try { storage.setItem(k, v ?? '[]'); } catch {  }
    return false;
  }
}

export function nextHome(storage, colony, extra, now) {
  const [next, ...rest] = shelf(storage);
  return !!next && swap(storage, colony, extra, now, next, rest);
}

export function foundHome(storage, colony, extra, now, seed) {
  const rest = shelf(storage);
  return rest.length + 1 < MOST_HOMES && swap(storage, colony, extra, now, { at: now, colony: save(youngColony(seed, colony)), founded: true }, rest);
}


const CROWD = { ...LEAFCUTTER, family: { full: Infinity, more: 0 }, lay: { ...LEAFCUTTER.lay, slow: 300 } };
const FEW = 90; 


export const cheatHome = (q) => (q.ants !== null || q.dry || q.waste ? { ...begins(cheatColony(q)), fresh: false, given: 1 } : begins(q.ready ? createColony(q.seed || 7) : emptyColony(q.seed || 7)));


export function cheats(search) {
  const q = new URLSearchParams(search);
  const num = (k) => (q.has(k) ? Number(q.get(k)) || 0 : null);
  const out = { ants: num('ants'), dry: q.has('dry'), waste: q.has('waste'), tank: q.has('tank'), hour: num('hour'), fresh: q.has('fresh'), ready: q.has('ready'), speed: Math.min(20, num('speed') || 1), seed: num('seed') };
  out.any = out.ants !== null || out.dry || out.waste || out.fresh || out.ready;
  return out;
}
export function cheatColony({ ants, dry, waste, seed }) {
  const want = Math.min(600, Math.max(ants || 0, waste ? 40 : 0)), c = createColony(seed || 7, want > FEW ? CROWD : LEAFCUTTER);
  for (let i = 0; i < 9000 && c.ants.length < want; i++) {
    c.leaves = [{ id: 1, kind: 'rose', x: -9, y: 0, h: 0, left: 1e6 }];
    c.waste = Math.min(c.waste, 8); c.water = 1;
    if (wantsModule(c)) addModule(c, ...openPlaces(c.modules)[0]);
    catchUp(c, 1800, { more: true });
  }
  c.species = LEAFCUTTER;
  catchUp(c, 0);
  if (want) { 
    c.leaves = []; c.store = 0; c.t = 0; 
    c.bushIn = 1500;
    if (waste) while (!hasWaste(c)) catchUp(c, 60);
  }
  c.waste = waste ? 45 : Math.min(c.waste, 5);
  c.water = dry ? 0.05 : 1;
  return c;
}



export const WORDS = {
  scout: ['Looking for leaves', 'seek'], trail: ['Following the smell', 'trail'], fetch: ['Back to her leaf', 'leaf'], climb: ['Climbing her leaf', 'leaf'], cut: ['Cutting a leaf', 'leaf'],
  carry: ['Taking it home', 'leaf'], empty: ['Going home', 'hole'], post: ['Guarding the door', 'shield'], patrol: ['Guarding the trail', 'shield'], ride: ['Waiting to ride', 'shield'], rider: ['Guarding the leaf', 'shield'],
  baby: ['Carrying a baby', 'care'], lift: ['Fetching a baby', 'care'], drink: ['Having a drink', 'mist'], thirst: ['Looking for water', 'mist'], walk: ['Out in the dark', 'rest'], nap: ['Having a nap', 'rest'],
  look: ['Who knocked?', 'seek'], dig: ['Digging', 'earth'], earth: ['Carrying earth', 'earth'], back: ['Going to dig', 'earth'],
  greet: ['Saying hello', 'ant'], tells: ['Telling a sister', 'ant'], passDoes: ['Handing on a leaf', 'leaf'], passHas: ['Taking the leaf', 'leaf'], feelDoes: ['Checking who comes', 'shield'], feelHas: ['Being checked', 'shield'],
  groomDoes: ['Washing a sister', 'care'], groomHas: ['Being washed', 'care'], clean: ['Washing herself', 'care'], queen: ['Washing the queen', 'care'], pluck: ['Picking fungus', 'garden'], brood: ['Feeding a larva', 'care'],
  give: ['Bringing the leaf', 'leaf'], clip: ['Cutting it small', 'leaf'], plant: ['Planting leaf', 'garden'], waste: ['Taking out waste', 'broom'], rest: ['Having a rest', 'rest'],
  serve: ['Feeding the queen', 'care'], eat: ['Eating fungus', 'garden'], sip: ['Drinking leaf juice', 'leaf'], rinse: ['Licking a leaf', 'leaf'], weed: ['Pulling out a weed', 'garden'], sort: ['Tidying the trash', 'broom'], heave: ['Clearing the trail', 'shield'], free: ['Digging a way free', 'earth'], lost: ['Looking for home', 'seek'], sniff: ['Smelling the air', 'seek'],
  minim: ['Gardener', 'garden'], media: ['Leaf cutter', 'leaf'], minor: ['Trail guard', 'shield'], major: ['Soldier', 'shield'],
};
const HOLDS = { baby: 'baby', earth: 'earth', waste: 'waste', tuft: 'brood', bit: 'plant', pebble: 'heave' }, PLANS = { lift: 'lift', eat: 'eat', tell: 'tells', groom: 'groomDoes', queen: 'queen', brood: 'pluck', clip: 'clip', plant: 'plant', sip: 'sip', weed: 'weed', sort: 'sort', serve: 'serve', mould: 'weed', take: 'clip', stow: 'give' };
const OUT = { scout: 'scout', trail: 'trail', fetch: 'fetch', ride: 'ride', look: 'look', dig: 'back', clear: 'heave', drink: 'drink', thirst: 'thirst', walk: 'walk' };

export function reasonOf(a) {
  if (a.plan?.kind === 'stow' || (a.act?.heap && a.act.kind === 'dump')) return 'give'; 
  if (a.act) { const { kind, role } = a.act; return WORDS[kind] ? kind : kind === 'dump' ? (a.zone === 'arena' ? 'heave' : 'waste') : kind + (role === 'has' ? 'Has' : 'Does'); }
  if (a.lost) return 'lost';
  if (a.zone === 'leaf') return 'rider';
  if (a.state === 'bite') return 'dig';
  if (a.load === 'tuft' && a.plan?.kind === 'serve') return 'serve';
  if (a.plan?.kind === 'eat') return 'eat';
  if (HOLDS[a.load]) return HOLDS[a.load];
  if (a.carry) return 'carry';
  if (a.leaf) return a.state === 'cut' ? 'cut' : 'climb';
  if (a.state === 'post') return 'post';
  if (a.digs) return 'back';
  if (a.call) return 'look';
  if (a.zone === 'arena' && a.state === 'home') return 'empty';
  if (a.why === 'guard') return a.post ? 'post' : 'patrol';
  if (a.why) return OUT[a.why];
  if (a.nap) return 'nap';
  if (a.plan?.kind === 'pick') return a.plan.what === 'serve' ? 'serve' : 'pluck';
  if (a.plan) return PLANS[a.plan.kind] ?? a.caste;
  return a.state === 'rest' && !a.path ? 'rest' : a.caste;
}


export function starAnt(colony, notId = 0) {
  const score = (a) => (a.id === notId ? -1 : a.carry ? (a.rider ? 5 : 4) + (a.zone === 'arena' ? 1 : 0) : a.leaf ? 3 : a.zone === 'arena' ? 2 : a.goal ? 1 : 0);
  return colony.ants.reduce((b, a) => (score(a) > (b ? score(b) : -1) ? a : b), null);
}
export const summary = (colony) => ({ ants: colony.ants.length, cutters: count(colony, 'media'), rooms: colony.rooms.length });
