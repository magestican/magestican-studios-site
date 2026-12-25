







import { special } from './sim/who.js';

export const HOLD = 7; 
export const QUIET = 10; 
export const FACT = 25; 
export const PAUSE = 1.5; 
const ASK = 14; 
const LATER = 60; 
const TIP = 80; 
const AGAIN = 300; 
const NEWS = 14; 

const act = (kind, from = 0) => (c, a) => a.act?.kind === kind && a.act.role !== 'has' && a.act.t > a.act.span * from;
const either = (...tests) => (c, a) => tests.some((t) => t(c, a));
const room = (kind) => ({ colony: c }) => { const id = c.rooms.find((r) => c.home.room(r).kind === kind); return id ? { room: id } : null; };
const mouth = ({ colony: c }) => (c.home.mouths.length ? { mouth: 0 } : null);
const first = ({ colony: c }) => ({ room: c.rooms[0] });
const working = (c, a) => a.state === 'cut' || a.state === 'bite';


export const LINES = {
  leaf: { kind: 'need', text: 'Drag a leaf onto the sand.', stays: true, when: (s) => s.given === 0, done: (s) => s.given > 0, control: 'dish' },
  wait: { kind: 'need', text: 'Watch. The ants will find your leaf.', when: (s) => s.colony.leaves.length > 0, done: (s) => s.colony.delivered > 0, find: ({ colony: c }) => (c.leaves[0] ? { leaf: c.leaves[0].id } : null) },
  mist: { kind: 'need', text: 'Tap the bottle. The garden is dry.', when: (s) => s.care.mist, control: 'mist' },
  brush: { kind: 'need', text: 'Tap the brush. Sweep the trash out.', when: (s) => s.care.brush, control: 'brush' },
  module: { kind: 'need', text: 'Tap here. The ants need more room.', when: (s) => s.care.module, done: (s) => s.mode === 'join', control: 'module' },
  place: { kind: 'need', text: 'Tap a glowing box.', stays: true, mode: 'join', when: () => true, find: () => null },
  ride: { kind: 'need', text: 'Tap an ant. Walk beside her.', tip: true, when: (s) => s.colony.delivered > 0, done: (s) => s.mode === 'ride', find: ({ colony: c }) => { const a = c.ants.find((o) => o.carry); return a ? { ant: a.id } : null; } },
  turn: { kind: 'need', text: 'Slide a finger. The tank turns.', tip: true, when: (s) => s.colony.delivered > 0, done: (s) => s.turned, find: () => null },
  zoom: { kind: 'need', text: 'Tap twice to look closer.', tip: true, when: (s) => s.colony.delivered > 0, done: (s) => s.zoom > 1.4, find: first },

  help: { kind: 'need', text: 'Tap her. Help her along!', mode: 'ride', when: (s) => s.helpable, done: (s) => s.helped, find: (s) => ({ ant: s.ride }) },
  flies: { kind: 'need', text: 'Tap the flies. Shoo!', when: (s) => s.flies > 0, done: () => false, find: (s) => (s.flies ? { flies: true } : null) }, 

  
  findQueen: { kind: 'find', seek: 'queen', text: 'Find the queen!' },
  findLeaf: { kind: 'find', seek: 'leaf', text: 'Find an ant with a leaf!' },
  findGarden: { kind: 'find', seek: 'garden', text: 'Find the fluffy garden!' },
  findDigger: { kind: 'find', seek: 'digger', text: 'Find an ant who digs!' },
  findGuard: { kind: 'find', seek: 'guard', text: 'Find a tiny guard on a leaf!' },
  findWash: { kind: 'find', seek: 'wash', text: 'Find an ant in the bath!' },
  findSoldier: { kind: 'find', seek: 'soldier', text: 'Find a big soldier!' },
  foundHer: { kind: 'praise', text: 'You found her!' },
  foundIt: { kind: 'praise', text: 'You found it!' },
  shooed: { kind: 'praise', text: 'All gone! The ants are safe.' },

  cut: { kind: 'live', text: 'Snip! Her jaws cut the leaf.', ant: (c, a) => a.state === 'cut' },
  carry: { kind: 'live', text: 'Here comes a leaf! Follow her.', ant: (c, a) => a.carry && a.zone === 'arena' },
  guard: { kind: 'live', text: 'A tiny guard rides on top!', ant: (c, a) => a.carry && a.rider },
  greet: { kind: 'live', text: 'Feelers touch. Hello, sister!', ant: either(act('greet'), act('feel')) },
  share: { kind: 'live', text: 'Small ants cut the leaf up.', ant: act('clip', 0.4) },
  wash: { kind: 'live', text: 'Bath time! Sisters wash each other.', ant: act('groom', 0.5) },
  queen: { kind: 'live', text: 'The queen gets her bath!', ant: act('queen', 0.5) },
  feeds: { kind: 'live', text: 'A sister feeds the queen!', ant: act('serve') },
  larva: { kind: 'live', text: 'Dinner time! She feeds a baby ant.', ant: either(act('brood', 0.4), (c, a) => a.load === 'tuft' && a.plan?.kind === 'brood') },
  dig: { kind: 'live', text: 'New tunnel! See the crumbs?', ant: either((c, a) => a.state === 'bite', (c, a) => a.load === 'earth') },
  waste: { kind: 'live', text: 'Out goes the trash!', ant: (c, a) => a.load === 'waste' },
  egg: { kind: 'live', text: 'The queen laid an egg!', news: 'egg', find: first },
  hatch: { kind: 'live', text: 'A new ant! Hello, little sister.', news: 'hatch', find: first },
  refused: { kind: 'live', text: 'No thanks! That leaf hurts the garden.', news: 'refused', find: ({ colony: c }) => { const l = c.leaves.find((o) => c.refused?.includes(o.kind)); return l ? { leaf: l.id } : first({ colony: c }); } },

  farm: { kind: 'fact', text: "Ants don't eat the leaves. They farm!", find: room('garden') },
  food: { kind: 'fact', text: 'The white fluff is their food.', find: room('garden') },
  smell: { kind: 'fact', text: 'Ants smell with their feelers.', find: ({ colony: c }) => { const a = c.ants.find((o) => o.zone === 'arena' && !o.leaf) ?? c.ants[0]; return a ? { ant: a.id } : null; }, loose: true },
  trail: { kind: 'fact', text: 'They follow a trail of smell.', find: mouth },
  sisters: { kind: 'fact', text: 'Every worker here is a sister.', find: first },
  lays: { kind: 'fact', text: 'Only the queen lays eggs.', find: first },
  jaws: { kind: 'fact', text: 'Jaws cut, carry and dig.', find: ({ colony: c }) => { const a = c.ants.find((o) => o.leaf || o.carry || o.load); return a ? { ant: a.id } : null; }, loose: true },
  hill: { kind: 'fact', text: 'Ants carried that whole hill out.', find: mouth },
  trash: { kind: 'fact', text: 'Ants have a room just for trash.', when: room('waste'), find: room('waste') },

  
  sheFast: { kind: 'she', text: 'This one is speedy!' },
  sheSlow: { kind: 'she', text: 'This one takes her time.' },
  sheRests: { kind: 'she', text: 'This one loves a long rest.' },
  sheBusy: { kind: 'she', text: 'This one hardly ever rests.' },
  sheBold: { kind: 'she', text: 'This one is brave. Off she goes!' },
  sheGarden: { kind: 'she', text: 'This one loves the garden.' },
  sheBrood: { kind: 'she', text: 'This one loves feeding the babies.' },
  sheQueen: { kind: 'she', text: 'This one loves washing the queen.' },
  sheRide: { kind: 'she', text: 'This one loves riding on leaves.' },
  sheFetch: { kind: 'she', text: 'This one loves carrying leaves.' },
  sheScout: { kind: 'she', text: 'This one loves finding new leaves.' },
  sheDig: { kind: 'she', text: 'This one loves digging.' },
  sheClean: { kind: 'she', text: 'This one likes a tidy nest.' },
  sheGuard: { kind: 'she', text: 'This one keeps her sisters safe.' },

  rideJaws: { kind: 'ride', text: 'Look at her jaws go!', ant: working, close: true },
  rideCarry: { kind: 'ride', text: 'She takes it home to the garden.', ant: (c, a) => a.carry },
  rideGuard: { kind: 'ride', text: 'The little guard keeps flies away.', ant: (c, a) => a.carry && a.rider || a.zone === 'leaf' },
  rideCrumb: { kind: 'ride', text: 'One mouthful of earth at a time.', ant: (c, a) => a.load === 'earth' || a.state === 'bite' },
  rideFeel: { kind: 'ride', text: 'Her feelers smell the way.', ant: () => true },
  rideLegs: { kind: 'ride', text: 'Can you count her legs?', ant: () => true },
  rideHold: { kind: 'ride', text: 'Her jaws hold on tight.', ant: (c, a) => a.carry || a.load, close: true },
  rideCutter: { kind: 'ride', text: 'She cuts leaves and carries them home.', ant: (c, a) => a.caste === 'media' && !a.digs },
  rideMinim: { kind: 'ride', text: 'Small ants look after the garden.', ant: (c, a) => a.caste === 'minim' && a.zone === 'nest' },
  rideGuarding: { kind: 'ride', text: 'She keeps watch along the trail.', ant: (c, a) => a.caste === 'minor' && !a.digs },
  rideMajor: { kind: 'ride', text: 'The biggest ants guard the nest.', ant: (c, a) => a.caste === 'major' && !a.digs },
};
const OF = (kind) => Object.keys(LINES).filter((id) => LINES[id].kind === kind);
const NEEDS = OF('need'), LIVE = OF('live'), FACTS = OF('fact'), RIDE = OF('ride'), FIND = Object.fromEntries(OF('find').map((id) => [LINES[id].seek, id]));

export function createTeacher({ taught = [] } = {}) {
  const T = { taught: new Set(taught), line: null, since: 0, ended: -Infinity, n: 0, last: {}, met: new Set(), wanted: {}, news: {}, looked: -Infinity };
  T.offers = (now, s) => [...live(T, now, s).map((o) => o.id)];
  return T;
}
export const taughtList = (T) => [...T.taught];

export function tell(T, e, now) { T.news[e.type] = now; }



const antOf = (c, id) => c.ants.find((a) => a.id === id);
const sees = (s, at) => !s.sees || s.sees(at);

const follow = (s, id) => () => (antOf(s.colony, id) ? { ant: id } : null);

function live(T, now, s) {
  const out = [];
  for (const id of LIVE) {
    const l = LINES[id];
    if (l.news) { if (now - (T.news[l.news] ?? -Infinity) < NEWS) out.push({ id, find: () => l.find(s) }); continue; }
    const a = s.colony.ants.find((o) => l.ant(s.colony, o) && sees(s, { ant: o.id }));
    if (a) out.push({ id, find: follow(s, a.id) });
  }
  return out;
}
function facts(T, now, s) {
  return FACTS.filter((id) => !LINES[id].when || LINES[id].when(s)).map((id) => {
    const l = LINES[id], at = l.loose && l.find(s); 
    return { id, find: at ? follow(s, at.ant) : () => l.find(s) };
  });
}
function riding(T, now, s) {
  const a = antOf(s.colony, s.ride);
  if (!a) return [];
  const find = follow(s, a.id);
  if (a.who && !T.met.has(a.id)) { 
    const own = special(a).filter((id) => id !== 'sheRests' || (a.state === 'rest' && !a.act)).slice(0, 2), age = (id) => T.last[id] ?? -Infinity;
    return [{ id: own[1] && age(own[1]) < age(own[0]) ? own[1] : own[0], find, own: true }];
  }
  return RIDE.filter((id) => LINES[id].ant(s.colony, a)).map((id) => ({ id, find }));
}

function pick(T, now, list, soon = false) {
  const age = (o) => T.last[o.id] ?? -Infinity;
  const best = list.reduce((a, b) => (a && age(a) <= age(b) ? a : b), null);
  return best && (soon || best.own || now - age(best) >= AGAIN) ? best : null;
}
function need(T, now, s) {
  for (const id of [...NEEDS].sort((a, b) => !!LINES[a].tip - !!LINES[b].tip || (LINES[a].tip ? (T.last[a] ?? 0) - (T.last[b] ?? 0) : 0))) { 
    const l = LINES[id];
    if (T.taught.has(id) || (l.mode ?? 'home') !== s.mode || !l.when(s)) continue;
    if (now - (T.last[id] ?? -Infinity) < (l.stays ? 0 : ASK + LATER)) continue;
    if (l.tip && (now - T.ended < QUIET || now - (T.tipped ?? -Infinity) < TIP)) continue;
    return { id, find: l.control ? () => ({ control: l.control }) : l.mode === 'ride' ? follow(s, s.ride) : () => l.find(s) };
  }
  return null;
}



function learn(T, s) {
  for (const id of NEEDS) {
    const l = LINES[id];
    if (l.done) { if (l.done(s)) T.taught.add(id); continue; }
    if (id === 'place') { if (T.mode === 'join' && s.mode === 'home') T.taught.add(id); continue; }
    if (l.when(s)) T.wanted[id] = true; else if (T.wanted[id]) { T.wanted[id] = false; T.taught.add(id); } 
  }
  T.mode = s.mode;
}



function say(T, now, o, s) {
  const l = LINES[o.id];
  if (o.own) T.met.add(s.ride);
  T.line = { id: o.id, kind: l.kind, text: l.text, seek: l.seek, close: !!l.close, find: o.find, said: ++T.n, mode: s.mode, ride: s.ride };
  T.since = now; T.last[o.id] = now; if (l.tip) T.tipped = now;
}
function hush(T, now) { T.line = null; T.ended = now; }



export function look(T, now, s) {
  if (s.mode === 'title' || s.mode === 'watch' || s.mode === 'pause' || s.mode === 'album') { if (T.line) hush(T, now); T.mode = s.mode; return null; }
  learn(T, s);
  if (T.line && (T.line.mode !== s.mode || T.line.ride !== s.ride)) { 
    if (s.mode === 'ride' && T.line.id !== 'ride' && T.line.find()?.ant === s.ride) Object.assign(T.line, { mode: s.mode, ride: s.ride });
    else { hush(T, now); T.ended = now - QUIET + 1.5; }
  }
  const { ask } = s, sought = ask && s.mode === 'home' ? FIND[ask.id] : null;
  if (T.line && sought && ask.now && !ask.spoken && T.line.id !== sought) hush(T, -Infinity); 
  const on = T.line && LINES[T.line.id];
  if (on?.kind === 'find') {
    if (T.line.id === sought) return T.line; 
    hush(T, now);
  } else if (on) {
    const age = now - T.since, open = on.kind === 'need' && !T.taught.has(T.line.id) && (on.mode ?? 'home') === s.mode;
    if ((on.control || on.mode === 'ride') && !open && !s.down) { hush(T, now); return null; } 
    if (age < HOLD || s.down) return T.line;
    if (open && (on.stays || age < ASK)) return T.line;
    hush(T, now);
  }
  if (s.down || now - T.looked < 0.25) return T.line; 
  T.looked = now;
  const quiet = now - T.ended;
  if (quiet < PAUSE) return T.line;
  const next = (sought && ask.now && !ask.spoken ? finding(sought, s) : null)
    ?? need(T, now, s)
    ?? (sought && (ask.spoken || quiet >= QUIET) ? finding(sought, s) : null)
    ?? (s.mode === 'ride' ? (quiet >= QUIET || (quiet >= 1.5 && !T.met.has(s.ride))) && pick(T, now, riding(T, now, s)) : null)
    ?? (s.mode === 'home' ? (quiet >= QUIET && pick(T, now, live(T, now, s))) || (quiet >= FACT && pick(T, now, facts(T, now, s))) : null);
  if (next) say(T, now, next, s);
  return T.line;
}

const finding = (id, s) => ({ id, find: () => s.ask.find?.() ?? null });

export function cheer(T, now, id, s, find = () => null) { say(T, now, { id, find }, s); return T.line; }


export function more(T, now, s) {
  const here = T.line?.id, not = (o) => o.id !== here;
  const next = need(T, now, s) ?? (s.mode === 'ride' ? pick(T, now, riding(T, now, s).filter(not), true) : pick(T, now, [...live(T, now, s), ...facts(T, now, s)].filter(not), true));
  if (next) say(T, now, next, s);
  return T.line;
}
