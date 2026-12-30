







import { roomFill } from './sim/colony.js';
import { babyRoom, broodAt, gardenAt, heapAt, larderAt, moundOf, queenAt, whiteOf } from './sim/home.js';
import { wasteRooms } from './sim/places.js';
import { LARDER, stores } from './sim/stores.js';
import { atFace } from './sim/chores.js';
import { waitsForQueen } from './sim/founding.js';
import { size as sizeOf } from './sim/social.js';
import { special } from './sim/who.js';
import { dotOf, mineOf } from './sim/mine.js';
import { nightOf } from './sim/hours.js';
import { lies, SIPS } from './sim/water.js';
import { gathered } from './sim/warm.js';
import { leafy } from './sim/species.js';
import { foggy, fogSpot, oldLeaves } from './sim/clean.js';
import { wornSpot } from './view/leafWear.js';
import { VOICE_SECONDS } from './voiceLength.js';

export const HOLD = 7; 
export const LINGER = 16; 
export const QUIET = 20; 
export const AFTER = 34; 
export const FACT = 50; 
export const CHAT = 120; 
const SILENT = 25; 
const RIDING = 10; 
export const PAUSE = 1.5; 
const ASK = 14; 
const LATER = 120; 
const TIP = 160; 
const AGAIN = 300; 
export const NEWS = 14; 
export const BETWEEN = 4; 
const SAID = 4; 
export const HANDS_OFF = 3; 


const act = (kind, from = 0) => (c, a, early) => a.act?.kind === kind && a.act.role !== 'has' && (early ? a.act.span > 2 && a.act.t > a.act.span * 0.6 : a.act.t > a.act.span * from);
const either = (...tests) => (c, a, early) => tests.some((t) => t(c, a, early));
const room = (kind) => ({ colony: c }) => { const id = c.rooms.find((r) => c.home.room(r).kind === kind); return id ? { room: id } : null; };
const mouth = ({ colony: c }) => (c.home.mouths.length ? { mouth: 0 } : null);
const first = ({ colony: c }) => ({ room: c.rooms[0] });
const ill = (kind) => (s) => s.given > 0 && !!s.troubled && s.colony.trouble?.kind === kind;

const calm = (s) => s.given > 0 && !Object.values(s.care ?? {}).some(Boolean);
const BY_HER = 1.8, HOLE = 7; 



export function plainest(c, list, most = Infinity) {
  if (!list.length || (list.length < 2 && most === Infinity)) return list[0];
  const at = (a) => [a.x, a.zone === 'arena' ? -a.y * 0.35 : a.y - (a.z || 0) * 0.35]; 
  const all = c.ants.map((o) => ({ o, p: at(o) })), rank = (a) => {
    const [x, y] = at(a), by = all.filter(({ o, p }) => o !== a && o.zone === a.zone && o.id !== a.act?.with && Math.hypot(p[0] - x, p[1] - y) < BY_HER).length;
    return Math.min(by, 4) + (!(a.path && a.onPath) && Math.abs(Math.sin(a.h)) > 0.8 ? 1.5 : 0) + (a.zone === 'arena' && c.home?.mouths.some((m) => Math.abs(m.x - a.x) < HOLE) ? 1 : 0);
  };
  const best = list.map((a) => ({ a, n: rank(a) })).reduce((p, q) => (q.n < p.n ? q : p));
  return best.n <= most ? best.a : undefined;
}
const cutting = (c) => c.ants.some((a) => a.state === 'cut');

const withLeaf = (c) => c.ants.find((a) => a.carry && (a.leaf || a.zone === 'arena')) ?? c.ants.find((a) => a.leaf) ?? c.ants.find((a) => a.carry);

const ofLeaf = (list, id) => leafy(list?.find((o) => o.id === id)?.kind);

const cuts = (kind) => (c, a) => a.state === 'cut' && c.leaves.find((l) => l.id === a.leaf)?.kind === kind;
const clips = (kind) => (c, a, early) => act('clip', 0.4)(c, a, early) && c.scraps.find((o) => o.id === a.act.scrap)?.kind === kind;

const OTHER = { petal: 'Petal', orange: 'Orange' };
const wordsFor = (sight, kind) => sight + (OTHER[kind] ?? '');
const sightOf = (id) => id.replace(/^(cut|share)(Petal|Orange)$/, '$1');
const giftLies = (s, leaf) => s.colony.leaves.length > 0 && leafy(s.colony.leaves[0].kind) === leaf && !s.colony.rain;
const found = (s) => s.colony.delivered > 0 || cutting(s.colony);
const firstGift = ({ colony: c }) => (c.leaves[0] ? { leaf: c.leaves[0].id } : null);
const working = (c, a) => a.state === 'cut' || a.state === 'bite';


export const LINES = {
  
  
  mould: { kind: 'need', text: 'Rub the mould away! It is yucky.', again: true, trouble: true, when: ill('mould') },
  cave: { kind: 'need', text: 'Tap the earth! The tunnel fell in.', again: true, trouble: true, when: ill('cave') },
  lost: { kind: 'need', text: 'Tap her! She cannot find her home.', again: true, trouble: true, when: ill('lost') },
  mist: { kind: 'need', text: 'Tap the bottle. The ants are thirsty.', again: true, when: (s) => s.care.mist, control: 'mist' },
  brush: { kind: 'need', text: 'Rub the trash away! Or tap the brush.', again: true, when: (s) => s.care.brush, control: 'brush' },
  warm: { kind: 'need', text: 'Tap the lamp. Warm the babies up!', again: true, when: (s) => s.care.warm, control: 'warm' },
  module: { kind: 'need', text: 'Tap here. The ants need more room.', when: (s) => s.care.module, done: (s) => s.mode === 'join', control: 'module' },
  fog: { kind: 'need', text: 'Rub the foggy glass! Make it clear.', again: true, when: (s) => calm(s) && !!s.colony.fog && !s.colony.fog.helped,
    goes: ({ colony: c }) => { const f = c.fog, at = fogSpot(c); return { find: () => (c.fog === f && !f.helped ? { at } : null), go: { ...at, z: 0, wide: 37, holds: () => c.fog === f } }; } },
  old: { kind: 'need', text: 'Tap the old leaf! Nobody wants it.', again: true, when: (s) => calm(s) && oldLeaves(s.colony).length > 0,
    goes: ({ colony: c }) => { const l = oldLeaves(c)[0]; return { find: () => (c.leaves.includes(l) ? { at: wornSpot(l) } : null), go: { ...wornSpot(l), size: 3 } }; } },
  leaf: { kind: 'need', text: 'Tap the leaf! Give it to the ants.', again: true, stays: (s) => s.given === 0,
    when: (s) => s.given === 0 || (s.whole === true && !s.colony.rain && !s.colony.leaves.length && !s.colony.ants.some((a) => a.carry)), 
    done: (s) => s.given > 0, control: 'dish' },
  wait: { kind: 'need', text: 'Watch. The ants will find your leaf.', when: (s) => giftLies(s, true), done: found, find: firstGift },
  waitGift: { kind: 'need', text: 'Watch. The ants will find your gift.', when: (s) => giftLies(s, false), done: found, find: firstGift }, 
  whole: { kind: 'need', text: 'Tap here. See the whole tank.', again: true, when: (s) => !!s.lost, control: 'home' }, 
  place: { kind: 'need', text: 'Tap a glowing box.', stays: true, mode: 'join', when: () => true, find: () => null },
  branch: { kind: 'need', text: 'Tap the branch! It is for tonight.', tip: true, again: true, when: (s) => !!s.branch && s.whole !== false && calm(s) && !s.troubled && !s.colony.fog, control: 'branch' }, 
  torch: { kind: 'need', text: "Tap the red light. Let's look for ants!", tip: true, again: true, when: (s) => !!s.walk && s.whole !== false && calm(s) && !s.troubled && !s.colony.fog, control: 'lamp' }, 
  ride: { kind: 'need', text: 'Tap an ant. Walk beside her.', tip: true, when: (s) => s.colony.delivered > 0, done: (s) => s.mode === 'ride', loose: true, 
    find: (s) => { const seen = s.colony.ants.filter((o) => inReach(s, { ant: o.id }) && !misted(s, { find: () => ({ ant: o.id }) })), out = seen.filter((o) => o.zone === 'arena' && !soonGone(s.colony, o)), a = plainest(s.colony, out.filter((o) => o.carry)) ?? plainest(s.colony, out) ?? seen.find((o) => o.zone === 'nest' && !o.path) ?? seen[0]; return a ? { ant: a.id } : null; } },
  turn: { kind: 'need', text: 'Slide a finger. The tank turns.', tip: true, when: (s) => s.colony.delivered > 0 && s.whole !== false, done: (s) => s.turned, find: () => null },
  zoom: { kind: 'need', text: 'Tap here. Look closer!', tip: true, when: (s) => s.colony.delivered > 0 && s.whole !== false, done: (s) => s.near, find: first },
  blind: { kind: 'need', text: 'Pull the blind. Make it night!', tip: true, when: (s) => !!s.blind, done: (s) => !!s.blinded, control: 'blind' },
  homes: { kind: 'need', text: 'Tap here. See your other home!', tip: true, when: (s) => s.homes > 1 && s.whole !== false, done: (s) => !!s.moved, control: 'homes' },

  help: { kind: 'need', text: 'Tap her. Help her along!', mode: 'ride', when: (s) => s.helpable, done: (s) => s.helped, find: (s) => ({ ant: s.ride }) },
  
  dot: { kind: 'need', text: 'Give her a dot! Then she is yours.', mode: 'ride', when: (s) => s.paints && !s.mine, done: (s) => !!s.mine, control: 'dot' },
  visit: { kind: 'need', text: 'Tap here. Visit your ant!', tip: true, when: (s) => !!s.mine && s.whole !== false, done: (s) => !!s.visited, control: 'mine' },
  flies: { kind: 'need', text: 'Tap the flies. Shoo!', when: (s) => s.flies > 0, done: () => false, find: (s) => (s.flies ? { flies: true } : null) }, 

  
  findQueen: { kind: 'find', seek: 'queen', text: 'Find the queen!' },
  findLeaf: { kind: 'find', seek: 'leaf', text: 'Find an ant with a leaf!' },
  findGarden: { kind: 'find', seek: 'garden', text: 'Find the fluffy garden!' },
  findDigger: { kind: 'find', seek: 'digger', text: 'Find an ant who digs!' },
  findGuard: { kind: 'find', seek: 'guard', text: 'Find a tiny guard on a leaf!' },
  findWash: { kind: 'find', seek: 'wash', text: 'Find an ant in the bath!' },
  findSoldier: { kind: 'find', seek: 'soldier', text: 'Find a big soldier!' },
  findWalker: { kind: 'find', seek: 'walker', text: 'Find a night walker!' },
  findNap: { kind: 'find', seek: 'nap', text: 'Find an ant who naps!' },
  findMine: { kind: 'find', seek: 'mine', text: 'Shine the light on your ant!' }, 
  feast: { kind: 'praise', text: 'So many leaves! Watch who comes out.' }, 
  goodNight: { kind: 'praise', text: 'You found the queen! Good night, ants.' },
  foundHer: { kind: 'praise', text: 'You found her!' },
  foundIt: { kind: 'praise', text: 'You found it!' },
  shooed: { kind: 'praise', text: 'All gone! The ants are safe.' },
  mouldOff: { kind: 'praise', text: 'The ants pull the mould out!' },
  dugFree: { kind: 'praise', text: 'The ants dig the tunnel free!' },
  clear: { kind: 'praise', text: 'All clear! Now you see the ants.' },
  lifted: { kind: 'praise', text: 'Out it goes! Nice and tidy.' },
  mine: { kind: 'praise', text: 'Now she is your ant!' },
  smells: { kind: 'praise', text: 'She smells the way home!' },

  
  introHello: { kind: 'intro', text: 'Hello! I am Doctor Twig.' },
  introHome: { kind: 'intro', text: 'This is your own ant hill.' },
  introPut: { kind: 'intro', text: 'Tap the queen! She needs a home.' }, 
  introEgg: { kind: 'intro', text: 'Look! The queen lays her first egg.' },
  introBorn: { kind: 'intro', text: 'Your first ant! Hello, little one.' },
  introQueen: { kind: 'intro', text: "The queen is every ant's mother." },
  introFood: { kind: 'intro', text: 'Real leafcutter ants grow this food!' },
  introCare: { kind: 'intro', text: 'Ants need leaves, water and you!' },

  
  mineBack: { kind: 'morning', text: 'There is your ant! Hello again.' }, 
  bare: { kind: 'morning', text: 'Look! They took every leaf home.' }, 
  newRoom: { kind: 'morning', text: 'Look! The ants dug a new room.' },
  newAnts: { kind: 'morning', text: 'New sisters! Hello, little ones.' },

  
  rain: { kind: 'live', text: 'Rain! The ants hurry home.', news: 'rain', find: mouth },
  shut: { kind: 'live', text: 'Ants close the hole. Tap to help!', news: 'shutting', find: mouth },
  open: { kind: 'live', text: 'No more rain! The hole opens.', news: 'rainover', find: mouth },
  
  winged: { kind: 'live', text: 'Look! Sisters with wings!', news: 'sisters', find: mouth },
  pick: { kind: 'live', text: 'Tap one! She will fly first.', news: 'wings', find: mouth },
  bye: { kind: 'live', text: 'Bye, sisters! Fly well!', news: 'away', find: mouth },
  founded: { kind: 'morning', text: 'She is a queen now! New home!' },
  tuft: { kind: 'morning', text: 'She took a bit of garden along.' },

  love: { kind: 'live', text: 'Hearts! They love this one.', news: 'love', find: ({ colony: c }) => { const l = c.leaves.find((o) => o.loved && o.kind === c.loves); return l ? { leaf: l.id } : null; } },
  cut: { kind: 'live', text: 'Snip! Her jaws cut the leaf.', ant: (c, a) => a.state === 'cut' && ofLeaf(c.leaves, a.leaf) },
  cutPetal: { kind: 'live', text: 'Snip! Her jaws cut the petal.', ant: cuts('petal') },
  cutOrange: { kind: 'live', text: 'Snip! Her jaws cut the orange.', ant: cuts('orange') },
  carry: { kind: 'live', plain: true, text: 'Here comes a leaf! Follow her.', ant: (c, a) => a.carry && leafy(a.carry) && a.zone === 'arena' },
  guard: { kind: 'live', plain: true, text: 'A tiny guard rides on top!', ant: (c, a) => a.carry && a.rider },
  greet: { kind: 'live', text: 'Feelers touch. Hello, sister!', ant: either(act('greet'), act('feel')) },
  share: { kind: 'live', text: 'Small ants cut the leaf up.', ant: (c, a, early) => act('clip', 0.4)(c, a, early) && ofLeaf(c.scraps, a.act.scrap) },
  sharePetal: { kind: 'live', text: 'Small ants cut the petal up.', ant: clips('petal') },
  shareOrange: { kind: 'live', text: 'Small ants cut the orange up.', ant: clips('orange') },
  wash: { kind: 'live', text: 'Bath time! Sisters wash each other.', ant: act('groom', 0.5) },
  queen: { kind: 'live', text: 'The queen gets her bath!', queen: true, ant: act('queen', 0.5) },
  feeds: { kind: 'live', text: 'A sister feeds the queen!', queen: true, ant: act('serve') },
  baby: { kind: 'live', text: 'Look! She carries a baby ant.', ant: (c, a) => a.load === 'baby' },
  larva: { kind: 'live', text: 'Dinner time! She feeds a baby ant.', ant: either(act('brood', 0.4), (c, a) => a.load === 'tuft' && a.plan?.kind === 'brood') },
  dig: { kind: 'live', plain: true, text: 'New tunnel! See the crumbs?', ant: either((c, a) => a.state === 'bite', (c, a) => a.load === 'earth') },
  waste: { kind: 'live', plain: true, text: 'Out goes the trash!', ant: (c, a) => a.load === 'waste' },
  drink: { kind: 'live', text: 'Look, she drinks!', ant: (c, a) => a.state === 'drink' },
  march: { kind: 'live', text: 'Look! The ants go out at night.', ant: (c, a) => a.why === 'walk' && a.zone === 'arena' && nightOf(c) > 0.5 },
  
  leafHeap: { kind: 'heap', text: 'The ants save leaf for later.' },
  wasteHeap: { kind: 'heap', text: 'Trash goes on its own heap.' },
  earthHeap: { kind: 'heap', text: 'Crumb by crumb, the hill grows.' },
  leafFull: { kind: 'heap', text: 'So much leaf! The cutters can rest.' },
  gardenFull: { kind: 'heap', text: 'The garden is full! Lots of food.' },
  earthFull: { kind: 'heap', text: 'The hill is full! Crumbs roll down.' },
  egg: { kind: 'live', text: 'The queen laid an egg!', news: 'egg', find: ({ colony: c }) => { const ring = eggRing(c); return ring && { at: ring() }; } },
  hatch: { kind: 'live', text: 'A new ant! Hello, little sister.', news: 'hatch', find: ({ colony: c }, T) => { const { id } = T.told.hatch ?? {}; return antOf(c, id) ? { ant: id } : first({ colony: c }); } },
  refused: { kind: 'live', text: 'No thanks! They like another leaf more.', news: 'refused', find: ({ colony: c }) => { const l = c.leaves.find((o) => c.refused?.includes(o.kind)); return l ? { leaf: l.id } : first({ colony: c }); } },

  farm: { kind: 'fact', text: "Ants don't eat the leaves. They farm!", find: room('garden') },
  food: { kind: 'fact', text: 'The white fluff is their food.', find: room('garden') },
  smell: { kind: 'fact', text: 'Ants smell with their feelers.', find: ({ colony: c }) => { const a = plainest(c, c.ants.filter((o) => o.zone === 'arena' && !o.leaf)) ?? c.ants[0]; return a ? { ant: a.id } : null; }, loose: true },
  trail: { kind: 'fact', text: 'They follow a trail of smell.', find: mouth },
  sisters: { kind: 'fact', text: 'Every worker here is a sister.', find: first },
  lays: { kind: 'fact', text: 'Only the queen lays eggs.', find: () => ({ queen: true }) },
  jaws: { kind: 'fact', text: 'Jaws cut, carry and dig.', find: ({ colony: c }) => { const a = plainest(c, c.ants.filter((o) => o.leaf || o.carry || o.load)); return a ? { ant: a.id } : null; }, loose: true },
  hill: { kind: 'fact', text: 'Ants carried that whole hill out.', find: mouth },
  trash: { kind: 'fact', text: 'Ants have a room just for trash.', when: room('waste'), find: room('waste') },
  warmth: { kind: 'fact', text: 'Ants carry babies where it is warm.', when: (s) => !!s.colony.warm, find: ({ colony: c }) => c.warm && { room: c.warm.room } },
  water: { kind: 'fact', text: 'Small ants fetch water for the nest.', find: mouth },
  taste: { kind: 'fact', text: 'Which leaf do they love? Try one!', find: () => ({ control: 'dish' }) },
  night: { kind: 'fact', text: 'At night even more ants go out.', when: (s) => nightOf(s.colony) > 0.5, find: mouth },
  red: { kind: 'fact', text: 'Ants cannot see red light. We can!', when: (s) => !!s.red, find: mouth },

  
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

  
  mineNaps: { kind: 'ride', text: 'Shh! Your ant takes a nap.', own: true, ant: (c, a) => !!a.nap || (a.state === 'rest' && !a.act && !a.path) },
  mineLeaf: { kind: 'ride', text: 'Your ant carries a leaf home!', own: true, ant: (c, a) => !!a.carry && leafy(a.carry) },
  mineDigs: { kind: 'ride', text: 'Your ant digs a tunnel!', own: true, ant: (c, a) => a.load === 'earth' || a.state === 'bite' },
  mineNight: { kind: 'ride', text: 'Your ant walks in the night!', own: true, ant: (c, a) => a.zone === 'arena' && nightOf(c) > 0.5 },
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






const LEAF_FIRST = 120; 
const SOON = 50; 
const NEW = 600, HURRY = 300, FEW = 32; 
const cradle = (c, x, z) => { const r = c.home.rooms[0]; return { x, y: r.y + 1.9, z, size: 1.8 }; }; 
const born = (c, r, x, z) => { return { x, y: r.y + gardenAt(r, x, z, roomFill(c, r.id)) + 0.3, z, size: 0.6, near: 1.9 }; }; 

export function morningOf(c, news, founded = false) {
  if (founded) { const q = queenAt(c), m = moundOf(c.home.rooms[0]); return [{ id: 'founded', go: { x: q.x, y: q.y + 1.2, z: q.z, size: 2.6 } }, { id: 'tuft', go: { x: m.x, y: c.home.rooms[0].y + 1.2, z: 1, size: 2.4 } }]; }
  const out = [], r = news?.room && c.home.room(news.room), [own] = mineOf(c);
  if (own) out.push({ id: 'mineBack', ant: own.id });
  if (news?.bare && c.branch) out.push({ id: 'bare', go: { x: c.branch.x, y: 1, z: c.branch.y, size: 6.6, wide: 24 } }); 
  if (r) out.push({ id: 'newRoom', go: { x: r.x, y: r.y + r.h * 0.45, z: 0, size: Math.max(2.2, r.h * 0.6), wide: 2 * r.hw + 8 } }); 
  if (news?.ants > 0) out.push({ id: 'newAnts', go: cradle(c, moundOf(c.home.rooms[0]).x, 1) });
  return out;
}


const feedsBaby = (a) => a.act?.kind === 'brood' || (a.zone === 'nest' && !a.path && a.plan?.kind === (a.plan?.what === 'brood' && !a.load && !a.act ? 'pick' : 'brood'));
const FRESH = 0.9; 

function untilFed() {
  let id, from = 0, fed = false; 
  return (c, age) => {
    const a = age > 2 && !fed && (c.ants.find((o) => o.id === id && o.act?.kind === 'brood') ?? c.ants.find((o) => o.act?.kind === 'brood'));
    if (a?.id !== id) { id = a?.id; from = age; }
    fed ||= !!a && age - from >= 2;
    return !fed;
  };
}

const cutAt = (c, leaf, fresh = 0) => c.ants.some((a) => (a.act?.kind === 'clip' ? a.act.scrap === leaf.id && a.act.t > Math.max(0.2, a.act.span * fresh) : a.plan?.kind === 'clip' && a.plan.scrap === leaf.id && !a.path && Math.hypot(a.x - leaf.x, a.z - leaf.z) < 3));
const JUST = 0.75; 

const comers = (c, leaf) => c.ants.filter((a) => (a.act?.kind === 'clip' ? a.act.scrap : a.plan?.kind === 'clip' && a.plan.scrap) === leaf.id).length;

function ringAt(c, leaf) {
  let on = leaf, at = null;
  return () => {
    if (!c.scraps.includes(on)) on = c.scraps.find((o) => o.room === leaf.room && cutAt(c, o)) ?? on;
    const r = c.home.room(on.room), up = (x, z) => gardenAt(r, x, z, roomFill(c, r.id)); 
    return (at = c.scraps.includes(on) || !at ? { x: on.x, y: r.y + (up(on.x, on.z) + up(on.x + Math.sign(moundOf(r).x - on.x), on.z / 2)) / 2 + 0.5, z: on.z, size: 1.55 } : at);
  };
}

function eggRing(c) {
  const egg = c.brood.reduce((a, b) => (a && a.age <= b.age ? a : b), null), r = egg && (c.home.room?.(babyRoom(egg)) ?? c.home.rooms?.[0]);
  if (!egg || !r) return null;
  const { x, z } = broodAt(c.home, egg);
  return () => ({ x, y: r.y + gardenAt(r, x, z, roomFill(c, r.id)) + 0.3, z, size: 1.2 });
}

function eggSight(c, alone = false) {
  const ring = eggRing(c);
  if (!ring) return null;
  const q = queenAt(c), at = ring(), both = Math.abs(at.x - q.x) < PHONE;
  if (!both) return alone ? { ...at, y: at.y + 0.6, near: 1.5, ring } : null;
  const ends = [q.x - q.m * TAIL, q.x + q.m * 1.9, at.x - at.size, at.x + at.size], lo = Math.min(...ends), hi = Math.max(...ends); 
  return { ...at, x: (lo + hi) / 2, y: at.y + 0.6, near: 1.1, wide: hi - lo + 0.6, ring };
}
const CUTTING = 1.5; 
const ASIDE = 0.7; 
const TAIL = 2.8; 
const PHONE = 5.5; 
const heard = (T, type, now) => (now - (T.news[type] ?? -Infinity) < NEWS ? T.told[type] : null);

const farmAt = (c, leaf) => whiteOf(c.home.room(leaf.room));

const SIGHTS = {
  cut: (c) => { 
    const a = c.ants.find((o) => o.state === 'cut'), leaf = a && c.leaves.find((l) => l.id === a.leaf);
    if (!leaf) return null;
    const at = { x: leaf.x, y: 2.2, z: leaf.y, size: 2, says: wordsFor('cut', leaf.kind) };
    let on = a.id;
    return { ...at, find: () => { const o = c.ants.find((b) => b.id === on && b.leaf === leaf.id) ?? c.ants.find((b) => b.leaf === leaf.id && b.state === 'cut'); if (!o) return { at }; on = o.id; return { ant: on }; } };
  },
  farm: (c, T) => (T.taught.has('saw:share') && T.place ? { ...T.place, says: 'farm', x: T.place.farm?.x ?? T.place.x } : null), 
  hatch: (c, T, now) => { const e = heard(T, 'hatch', now), a = e && c.ants.find((o) => o.id === e.id); return a?.zone === 'nest' && !a.path && c.home.room(a.room) ? { ...born(c, c.home.room(a.room), a.x, a.z), who: a.id } : null; }, 
  share: (c) => { 
    const leaf = c.scraps.find((o) => cutAt(c, o, JUST) && comers(c, o) > 1 && o.licked && o.left > 2), r = leaf && c.home.room(leaf.room);
    return leaf ? { x: leaf.x + Math.max(-ASIDE, Math.min(ASIDE, ((moundOf(r).x - leaf.x) * 2) / 3)), y: r.y + 1.1, z: 1, size: 1.5, near: CUTTING, says: wordsFor('share', leaf.kind), ring: ringAt(c, leaf), farm: { ...farmAt(c, leaf), size: 1.7 } } : null;
  },
  larva: (c) => {
    const { egg, larva } = c.species.stages, grubs = c.brood.filter((b) => !b.by && babyRoom(b) === '0.0a' && b.age >= egg && b.age < egg + larva).map((b) => broodAt(c.home, b));
    const mid = (k) => grubs.reduce((n, p) => n + p[k], 0) / grubs.length;
    if (!grubs.length || !c.ants.some((a) => feedsBaby(a) && !(a.act?.kind === 'brood' && a.act.t < a.act.span * FRESH))) return null;
    const at = cradle(c, mid('x'), mid('z'));
    return { ...at, holds: untilFed(), ring: () => ({ ...at, y: at.y + 1, size: 2.1 }) }; 
  },
  feeds: (c, T) => { 
    if ((!T.taught.has('saw:farm') || !T.taught.has('saw:larva')) && c.t < LEAF_FIRST) return null; 
    const q = queenAt(c), near = (a) => { const f = atFace(c, sizeOf(c, a)); const d = Math.hypot(f.x - a.x, f.z - a.z); return d < 3.4 && d > 2.3; }; 
    const a = c.ants.find((o) => o.zone === 'nest' && !o.path && o.plan?.kind === 'serve' && near(o));
    if (!a) return null;
    const f = atFace(c, sizeOf(c, a)), at = { x: f.x - q.m * 0.4 * sizeOf(c, a), y: q.y + 0.7, z: f.z, size: 1.5 }; 
    return { x: (f.x + q.x) / 2, y: q.y + 1.1, z: q.z, near: 1.1, ring: () => at };
  },
  egg: (c, T, now) => (heard(T, 'egg', now) ? eggSight(c) : null),
};
const left = (T, id) => !!SIGHTS[id] && !T.taught.has(`saw:${id}`);
const newHome = (s, id) => s.mode === 'home' && s.colony.t < NEW && (s.colony.delivered > 0 || id === 'cut' || (id === 'larva' && s.colony.t > SOON)) && s.colony.ants.length <= FEW;

const showing = (T, s) => newHome(s) && !s.own && s.colony.t < HURRY && Object.keys(SIGHTS).some((id) => id !== 'egg' && id !== 'cut' && left(T, id));


const dull = (T, s, quiet) => quiet >= SILENT + 10 || (quiet >= SILENT && !(left(T, 'share') && s.colony.scraps?.some((o) => o.left > 2 && comers(s.colony, o) > 0)));

function sight(T, now, s) {
  if (s.own || s.quiet < HANDS_OFF || s.flies) return null;
  for (const id of Object.keys(SIGHTS)) {
    const at = newHome(s, id) && left(T, id) && now - T.ended >= (id === 'farm' || id === 'hatch' || id === 'cut' ? PAUSE : BETWEEN) && SIGHTS[id](s.colony, T, now);
    if (at) return { id: at.says ?? id, find: at.find ?? (() => ({ at: (id === 'farm' ? at.farm : at.ring?.()) ?? at })), go: at };
  }
  return null;
}


const soonGone = (c, a) => c.home.mouths.some((m) => Math.abs(a.x - m.x) < (a.carry || a.sip || a.state === 'home' || (m.x - a.x) * Math.cos(a.h) > 0 ? 16 : 6));






const HALF = 5, UP = 2.3, SEEN = [2, 4, 6, 8]; 



function goingOut(c, few) {
  if (nightOf(c) <= 0.5) return null;
  const doors = c.home.mouths, all = c.ants.filter((a) => a.why === 'walk' && (a.zone === 'arena' || a.path)), leaf = (a) => c.leaves.find((l) => l.id === a.walks);
  const xAt = (a, t) => { 
    if (a.zone === 'arena') return a.x + (a.vx ?? 0) * t;
    const m = doors.find((o) => o.id === a.goal), out = m && t - (a.path.len - a.s) / UP; 
    return !m || out < -3 ? null : m.x + (leaf(a) ? Math.sign(leaf(a).x - m.x) * UP * Math.max(0, out) : 0);
  };
  const there = (x, t) => all.filter((a) => { const at = xAt(a, t); return at !== null && Math.abs(at - x) < HALF; }).length, many = (x) => (there(x, SEEN[0]) < 2 ? 0 : SEEN.reduce((n, t) => n + there(x, t), 0) / SEEN.length);
  const best = doors.flatMap((m) => [m.x, m.x - 2, m.x + 2]).map((x) => ({ x, n: many(x) })).reduce((p, q) => (q.n > p.n ? q : p), { x: 0, n: 0 });
  return best.n < few ? null : { x: best.x, y: 0.2, z: 0, size: 2.6, wide: 12, clear: true }; 
}


const RISES = 4.5, EDGE = 0.8, STAYS = 5; 
function ringOnHer(c, at) {
  let on = null;
  const seen = (a) => a && Math.abs(a.x - at.x) < HALF - EDGE && (a.zone === 'arena' || (a.path && a.onPath && a.why === 'walk' && a.y > -RISES));
  const lasts = (a) => { if (a.zone !== 'arena') return STAYS; const v = a.vx || 0, ends = Math.abs(v) < 0.1 ? STAYS : (HALF - EDGE - Math.sign(v) * (a.x - at.x)) / Math.abs(v); return Math.min(STAYS, ends, soonGone(c, a) && a.why !== 'walk' ? 1.5 : STAYS); };
  return () => {
    const her = antOf(c, on), tiny = (a) => a.caste === 'minim';
    if (!seen(her) || (tiny(her) && c.ants.some((a) => !tiny(a) && seen(a)))) on = c.ants.filter(seen).map((a) => ({ id: a.id, n: sizeOf(c, a) ** 2 * (1 + lasts(a)) })).reduce((p, q) => (q.n > (p?.n ?? 0) ? q : p), null)?.id ?? on; 
    return antOf(c, on) ? { ant: on } : null;
  };
}

export const nightOpens = (T, now) => T.taught.has('saw:march') || (T.began !== undefined && now - T.began > 180);
const WAITS = 30; 

function dusk(T, now, s) {
  const n = T.taught.has('saw:march') ? 0 : nightOf(s.colony);
  T.duskAt = n > 0 ? T.duskAt ?? now : null; T.darkAt = n > 0.5 ? T.darkAt ?? now : null;
  return s.mode === 'home' && !s.own && s.colony.delivered > 0 && [T.duskAt, T.darkAt].some((t) => t !== null && now - t < WAITS);
}

function march(T, now, s) {
  if (T.taught.has('saw:march') || s.mode !== 'home' || s.own || s.quiet < HANDS_OFF || !s.colony.delivered || s.flies || showing(T, s) || now - T.ended < BETWEEN) return null;
  const at = goingOut(s.colony, now - (T.darkAt ?? now) < WAITS * 0.6 ? 3.5 : 2); 
  return at && { id: 'march', find: ringOnHer(s.colony, at), go: at };
}




const HEAPS_APART = 40; 
const SETTLED = 60; 
const heapSpot = (h, r, full) => ({ x: h.x, y: r.y + 1.3, z: -1, size: 2.3, ring: full ? null : { x: h.x, y: r.y + 0.7, z: h.z, size: h.rx } }); 
const hillOf = (c) => c.home.mouths.reduce((p, q) => ((q.heap ?? 0) > (p?.heap ?? 0) ? q : p), null); 
const onHill = (c) => ({ x: hillOf(c).hole.x, y: 0.9, z: 0, size: 3.4, wide: 15 });
const nearFull = ({ has, most }) => most > 0 && has >= most * 0.95;

const HEAPS = {
  leafHeap: (c, full = false) => (c.store >= 3 ? heapSpot(larderAt(c.home.room(LARDER)), c.home.room(LARDER), full) : null),
  wasteHeap: (c) => { const r = c.waste >= 4 && c.home.room(wasteRooms(c)[0]); return r ? heapSpot(heapAt(r), r) : null; },
  earthHeap: (c) => (hillOf(c)?.heap >= 5 ? onHill(c) : null),
  leafFull: (c) => (nearFull(stores(c).leaf) ? HEAPS.leafHeap(c, true) : null),
  gardenFull: (c) => { const r = nearFull(stores(c).garden) && c.home.room(LARDER); return r ? { x: moundOf(r).x, y: r.y + 1.9, z: 0, size: 3 } : null; },
  earthFull: (c) => (nearFull(stores(c).earth) ? onHill(c) : null),
};

function heaps(T, now, s) {
  if (s.mode !== 'home' || s.own || s.quiet < HANDS_OFF || !s.colony.delivered || s.flies || showing(T, s) || dusk(T, now, s) || now - T.began < SETTLED || now - T.ended < rest(T) || now - (T.heapAt ?? -Infinity) < HEAPS_APART) return null; 
  for (const id of Object.keys(HEAPS).reverse()) {
    const at = !T.taught.has(`saw:${id}`) && !T.taught.has(`saw:${id.replace('Heap', 'Full')}`) && HEAPS[id](s.colony);
    if (at) return { id, find: () => ({ at: at.ring ?? at }), go: at };
  }
  return null;
}



function sip(T, now, s) {
  const { colony: c } = s, d = T.told.water && T.told.water.id !== T.sipped && c.drops.find((o) => o.id === T.told.water.id);
  if (!d || s.mode !== 'home' || s.own || s.quiet < HANDS_OFF || s.flies || !c.ants.some((a) => a.state === 'drink' && a.drop === d.id)) return null;
  T.sipped = d.id;
  const at = { x: d.x, y: 1.2, z: d.y, size: 2 }; let her = null; 
  const drinks = (a) => a.state === 'drink' && a.drop === d.id, ring = () => { her = c.ants.find((a) => a.id === her && drinks(a))?.id ?? c.ants.find((a) => drinks(a) && a.caste !== 'minim')?.id ?? c.ants.find(drinks)?.id ?? null; const a = antOf(c, her); return { x: a ? (a.x + d.x) / 2 : d.x, y: 0.5, z: a ? (a.y + d.y) / 2 : d.y, size: 1.6 }; };
  return { id: 'drink', find: () => ({ at: ring() }), go: { ...at, holds: () => c.drops.includes(d) && lies(d) > SIPS / 4 } };
}



const ROAD = 60; 
const onTheRoad = (T, now, s) => !!T.told.warm && T.told.warm !== T.snug && now - T.news.warm < ROAD && s.mode === 'home' && !s.own && !s.ask?.now && !gathered(s.colony);
function snug(T, now, s) {
  const { colony: c } = s, w = T.told.warm;
  if (!w || w === T.snug || s.mode !== 'home' || s.own || s.quiet < HANDS_OFF || s.flies || !gathered(c)) return null;
  T.snug = w;
  return { id: 'warmth', find: () => c.warm && { room: c.warm.room }, go: whiteOf(c.home.room(c.warm.room)) };
}

const MORNING = 40; 

function morning(T, now, s) {
  if (s.own || s.mode !== 'home' || now - T.began > MORNING) T.morning = [];
  const m = T.morning[0];
  return m && s.quiet >= HANDS_OFF && now - T.began >= PAUSE && now - T.ended >= BETWEEN ? (m.ant ? along(s, { id: m.id, find: follow(s, m.ant) }) : { ...m, find: () => ({ at: m.go }) }) : null;
}





const SETTLE = 0.8; 
const READ = 3.6, BREATH = 0.8, SLOW = 11; 

export function introOf(c) {
  const q = queenAt(c), r = c.home.rooms[0], white = { x: moundOf(r).x, y: r.y + 1.9, z: 0, size: 2.2 };
  const all = c.rooms.map((id) => c.home.room(id)), ends = [Math.min(...all.map((o) => o.x - o.hw)), Math.max(...all.map((o) => o.x + o.hw))], deep = Math.min(...all.map((o) => o.y));
  const nest = { x: (ends[0] + ends[1]) / 2, y: deep / 2, z: 0, size: Math.max(ends[1] - ends[0], -deep) / 2 }; 
  const hello = [{ id: 'introHello', go: null, find: () => null }, { id: 'introHome', go: null, find: () => ({ at: nest }) }];
  if (c.founding) return [...hello, ...foundingOf({ ...white, intro: true }, r.id)];
  return [
    ...hello,
    { id: 'introQueen', go: { x: q.x, y: q.y + 1.1, z: q.z, near: 1.1, intro: true }, find: () => ({ queen: true }) },
    { id: 'introFood', go: { ...white, intro: true }, find: () => ({ room: r.id }) },
    { id: 'introCare', go: null, find: () => ({ control: 'dish' }) },
  ];
}


function foundingOf(white, garden) {
  const queen = () => ({ queen: true }), one = (c) => () => (c.ants[0] ? { ant: c.ants[0].id } : null);
  return [
    { id: 'introPut', when: waitsForQueen, go: null, find: () => ({ control: 'dish' }) },
    { id: 'introQueen', when: (c) => !waitsForQueen(c), go: { follow: queen, near: 1.1, intro: true, clear: true }, find: queen },
    { id: 'introEgg', when: (c) => !c.founding || c.founding.laid > 0, at: (c) => { const o = eggSight(c, true); return o ? { go: { ...o, intro: true }, find: () => ({ at: o.ring() }) } : { go: null, find: queen }; } },
    { id: 'introFood', when: (c) => !waitsForQueen(c), go: white, find: () => ({ room: garden }) },
    { id: 'introBorn', when: (c) => c.ants.length > 0, at: (c) => ({ go: { follow: one(c), near: 1.6, intro: true }, find: one(c) }) },
    { id: 'introCare', when: (c) => c.ants.length > 0, go: null, find: () => ({ control: 'dish' }) },
  ];
}

export function tellAgain(T, c) { T.intro = introOf(c); T.introAt = null; T.founds = null; T.putAt = null; }
const LET_GO = 5; 
const REMIND = 14; 

function founds(T, now, s) {
  const { colony: c } = s, steps = T.intro, waits = waitsForQueen(c), put = steps.findIndex((o) => o.id === 'introPut'), ready = (o) => o.when?.(c) ?? true;
  if (now - T.introAt < SETTLE) { T.touch = s.touch; return null; }
  if (s.mode !== 'home') { if (T.line) hush(T, now); return null; }
  if (put >= 0 && !waits) { steps.splice(0, put + 1); T.putAt = now; if (T.line) hush(T, now); } 
  if (now - (T.putAt ?? -Infinity) < SETTLE) T.touch = s.touch; 
  if (s.touch !== T.touch) {
    T.touch = s.touch;
    if (waits) steps.splice(0, put); else while (steps.length && ready(steps[0])) steps.shift();
    if (T.line && !(waits && T.line.id === 'introPut')) hush(T, now);
  }
  const { line } = T, age = now - T.since;
  if (line?.id === 'introPut') { if (age > REMIND && !s.down) again(T, now); return line; }
  if (line && (age < Math.max(READ, (VOICE_SECONDS[line.id] ?? 0) + BREATH) || (age < SLOW && (s.speech === 'on' || s.speech === 'loading')))) return line;
  if (!steps.length) { T.intro = null; T.taught.add('intro').add('saw:egg'); if (line) hush(T, now); return undefined; }
  if (!ready(steps[0])) return line;
  const o = { ...steps[0], ...steps[0].at?.(c) };
  if (o.id !== 'introPut') steps.shift(); 
  if (o.go && s.near && s.own && s.quiet >= LET_GO) o.go = { ...o.go, takes: true }; 
  else if (s.own || (s.quiet < HANDS_OFF && o.id !== 'introQueen')) o.go = null; 
  say(T, now, o, s);
  return T.line;
}

function intro(T, now, s) {
  T.introAt ??= now;
  if (T.founds ??= T.intro.some((o) => o.when)) return founds(T, now, s);
  const settles = now - T.introAt < SETTLE;
  if (settles) T.touch = s.touch;
  const mine = T.line?.kind === 'intro', touched = s.touch !== T.touch, age = now - T.since; 
  if (s.mode === 'home' && !touched) {
    if (settles) return null;
    if (mine && (age < Math.max(READ, (VOICE_SECONDS[T.line.id] ?? 0) + BREATH) || (age < SLOW && (s.speech === 'on' || s.speech === 'loading')))) return T.line;
    if (T.intro.length) { say(T, now, T.intro.shift(), s); return T.line; }
  }
  T.intro = null; T.taught.add('intro');
  if (mine) hush(T, now);
  return undefined;
}

export function createTeacher({ taught = [], morning = [], intro: tells = null } = {}) {
  const T = { taught: new Set(taught), intro: tells && !taught.includes('intro') ? tells : null, introAt: null, morning, line: null, since: 0, ended: -Infinity, n: 0, last: {}, met: new Set(), wanted: {}, news: {}, told: {}, place: null, shown: null, far: false, looked: -Infinity };
  T.offers = (now, s) => [...live(T, now, s).map((o) => o.id)];
  return T;
}
export const taughtList = (T) => [...T.taught];

export function tell(T, e, now) { T.news[e.type] = now; T.told[e.type] = e; }



const antOf = (c, id) => c.ants.find((a) => a.id === id);
const sees = (s, at) => !s.sees || s.sees(at);





const inReach = (s, at) => !!s.afar || sees(s, at); 

export function misted(s, o) {
  const { colony: c } = s, at = c.fog && o?.find(); if (!at) return false;
  const p = at.ant ? antOf(c, at.ant) : at.queen ? queenAt(c) : at.room ? c.home.room(at.room) : at.at; if (!p || p.zone === 'arena' || p.zone === 'leaf') return false;
  return foggy(c, p.x, p.y);
}
const clear = (s, o) => (o && !misted(s, o) ? o : null);
const free = (s) => !s.afar || (!s.own && !(s.quiet < HANDS_OFF) && !s.flies);

export function nearOf(c, found) { return found?.ant ? (antOf(c, found.ant)?.caste === 'minim' ? 1.6 : 1.25) : found?.at ? 1.5 : 1; }
const along = (s, o) => (s.afar ? { ...o, go: LINES[o.id].queen ? { follow: withQueen(s.colony, o.find), near: 1.1 } : { follow: o.find, near: nearOf(s.colony, o.find()) } } : o);

const withQueen = (c, find) => () => {
  const a = antOf(c, find()?.ant), q = queenAt(c);
  return a && { at: { x: a.zone === 'nest' && Math.abs(a.x - q.x) < PHONE ? (a.x + q.x) / 2 : q.x, y: q.y + 1.1, z: q.z } };
};
const rest = (T, opening = false) => (T.far ? AFTER : QUIET) / (opening ? 2 : 1); 


const follow = (s, id) => () => (antOf(s.colony, id) ? { ant: id } : null);

export function live(T, now, s) {
  const out = [];
  if (!free(s)) return out;
  for (const id of LIVE) {
    const l = LINES[id];
    if (id === 'egg' && s.afar) { 
      const at = now - (T.news.egg ?? -Infinity) < NEWS && eggSight(s.colony);
      if (at) out.push({ id, find: () => ({ at: at.ring() }), go: at });
      continue;
    }
    if (l.news) {
      const at = now - (T.news[l.news] ?? -Infinity) < NEWS && l.find(s, T); 
      if (at) out.push(along(s, { id, find: at.ant ? follow(s, at.ant) : at.at ? () => at : () => l.find(s, T) }));
      continue;
    }
    const a = plainest(s.colony, s.colony.ants.filter((o) => l.ant(s.colony, o, s.afar) && inReach(s, { ant: o.id })), l.plain && s.afar ? 1 : Infinity);
    if (a) out.push(along(s, { id, find: follow(s, a.id) }));
  }
  return out;
}
function facts(T, now, s) {
  if (!free(s)) return [];
  return FACTS.filter((id) => !LINES[id].when || LINES[id].when(s)).map((id) => {
    const l = LINES[id], at = l.loose && l.find(s); 
    return along(s, { id, find: at ? follow(s, at.ant) : () => l.find(s) });
  });
}
function riding(T, now, s) {
  const a = antOf(s.colony, s.ride);
  if (!a) return [];
  const find = follow(s, a.id), hers = !T.met.has(a.id) && dotOf(s.colony, a.id) && RIDE.find((id) => LINES[id].own && LINES[id].ant(s.colony, a));
  if (hers) return [{ id: hers, find, own: true }];
  if (a.who && !T.met.has(a.id)) { 
    const own = special(a).filter((id) => id !== 'sheRests' || (a.state === 'rest' && !a.act)).slice(0, 2), age = (id) => T.last[id] ?? -Infinity;
    return [{ id: own[1] && age(own[1]) < age(own[0]) ? own[1] : own[0], find, own: true }];
  }
  return RIDE.filter((id) => !LINES[id].own && LINES[id].ant(s.colony, a)).map((id) => ({ id, find }));
}

function pick(T, now, list, soon = false) {
  const age = (o) => T.last[o.id] ?? -Infinity;
  const best = list.reduce((a, b) => (a && age(a) <= age(b) ? a : b), null);
  return best && (soon || best.own || now - age(best) >= AGAIN) ? best : null;
}

const invited = (T, s) => (s.mode === 'home' && T.shown === 'cut' && withLeaf(s.colony)) || null;
const stays = (l, s) => (typeof l.stays === 'function' ? l.stays(s) : l.stays);
function need(T, now, s) {
  for (const id of [...NEEDS].sort((a, b) => !!LINES[a].tip - !!LINES[b].tip || (LINES[a].tip ? (T.last[a] ?? 0) - (T.last[b] ?? 0) : 0))) { 
    const l = LINES[id];
    if (s.flies && s.mode === 'home' && id !== 'flies') continue; 
    const turn = id === 'ride' && invited(T, s);
    if ((T.taught.has(id) && !l.again) || (l.mode ?? 'home') !== s.mode || !(turn || l.when(s))) continue;
    if (now - (T.last[id] ?? -Infinity) < (stays(l, s) ? 0 : ASK + LATER)) continue;
    if (l.tip && !turn && (showing(T, s) || dusk(T, now, s) || now - T.ended < rest(T) || now - (T.tipped ?? -Infinity) < TIP)) continue;
    if (l.trouble || l.goes) { 
      const o = l.goes ? l.goes(s) : s.trouble?.();
      if (!o?.find() || (s.afar ? !free(s) : !sees(s, o.find()))) continue;
      return { id, find: o.find, go: s.afar ? o.go : null };
    }
    const at = turn ? { ant: turn.id } : l.loose && l.find(s); 
    if (l.loose && (!at || !free(s))) continue;
    if (l.loose) return along(s, { id, find: follow(s, at.ant) });
    return { id, find: l.control ? () => ({ control: l.control }) : l.mode === 'ride' ? follow(s, s.ride) : () => l.find(s) };
  }
  return null;
}



function learn(T, s) {
  for (const id of NEEDS) {
    const l = LINES[id];
    if (l.again && !l.done) continue;
    if (l.done) { if (l.done(s)) T.taught.add(id); continue; }
    if (id === 'place') { if (T.mode === 'join' && s.mode === 'home') T.taught.add(id); continue; }
    if (l.when(s)) T.wanted[id] = true; else if (T.wanted[id]) { T.wanted[id] = false; T.taught.add(id); } 
  }
  T.mode = s.mode;
}



function say(T, now, o, s) {
  const l = LINES[o.id];
  if (o.own) T.met.add(s.ride);
  T.line = { id: o.id, kind: l.kind, text: l.text, seek: l.seek, close: !!l.close, go: o.go ?? null, find: o.find, said: ++T.n, mode: s.mode, ride: s.ride };
  T.since = now; T.last[o.id] = now; if (l.kind === 'live' || l.kind === 'fact') T.chatted = now; if (l.tip) T.tipped = now;
  if (l.kind === 'morning') T.morning.shift();
  const seen = sightOf(o.id);
  T.shown = o.go && !o.go.follow && SIGHTS[seen] ? seen : null;
  if (T.shown) { T.taught.add(`saw:${seen}`); T.place = o.go; }
  if (o.id === 'march' && o.go && !o.go.follow) T.taught.add('saw:march');
  if (HEAPS[o.id]) { T.taught.add(`saw:${o.id}`); T.heapAt = now; }
}

export function again(T, now) { if (T.line) { T.line.said = ++T.n; T.since = now; } }
function hush(T, now) { T.far = !!T.line?.go?.follow; T.line = null; T.ended = now; }




export function look(T, now, s) {
  if (s.mode === 'title' || s.mode === 'watch' || s.mode === 'pause' || s.mode === 'album') { if (T.line) hush(T, now); T.mode = s.mode; return null; }
  if (s.mode === 'home') for (const { id } of mineOf(s.colony)) T.met.delete(id); 
  learn(T, s); T.began ??= now;
  if (T.line && (T.line.mode !== s.mode || T.line.ride !== s.ride)) { 
    if (s.mode === 'ride' && T.line.id !== 'ride' && T.line.find()?.ant === s.ride) Object.assign(T.line, { mode: s.mode, ride: s.ride });
    else { hush(T, now); T.far = false; T.ended = now - (s.mode === 'ride' ? RIDING : QUIET) + 1.5; }
  }
  
  
  if (T.line && (T.line.go || s.quiet < now - T.since) && (LINES[T.line.id].kind === 'live' || T.line.id === 'ride') && s.mode === 'home' && s.led === false && !s.down && now > T.since && !(s.near && sees(s, T.line.find()))) hush(T, now);
  if (T.intro) { const line = intro(T, now, s); if (line !== undefined) return line; }
  const { ask } = s, sought = ask && s.mode === 'home' && (!s.hole || ask.now) ? FIND[ask.id] : null; 
  if (T.line && sought && ask.now && !ask.spoken && T.line.id !== sought) hush(T, -Infinity); 
  const on = T.line && LINES[T.line.id];
  if (on?.kind === 'find') {
    if (T.line.id === sought && (!s.flies || ask.now)) return T.line; 
    hush(T, now);
  } else if (on) {
    const age = now - T.since, open = on.kind === 'need' && (on.again ? on.when(s) : !T.taught.has(T.line.id)) && (on.mode ?? 'home') === s.mode;
    if ((on.control || on.mode === 'ride') && !open && !s.down) { hush(T, now); return null; } 
    if ((T.line.id === 'wait' || T.line.id === 'waitGift') && age >= 4 && !s.down && cutting(s.colony)) { hush(T, now); return null; } 
    if ((on.kind === 'live' || on.kind === 'fact') && !T.shown && age >= SAID && !s.down && showing(T, s) && sight(T, now, s)) { hush(T, now); T.ended = now - BETWEEN; return look(T, now, s); } 
    const holds = T.line.go?.holds?.(s.colony, age); 
    if (age < HOLD || s.down || (holds && age < LINGER)) return T.line;
    if (open && (stays(on, s) || age < ASK)) return T.line;
    hush(T, now);
  }
  if (s.down || now - T.looked < 0.25) return T.line; 
  T.looked = now;
  const quiet = now - T.ended;
  if (quiet < PAUSE) return T.line;
  
  const next = (sought && ask.now && !ask.spoken ? finding(sought, s) : null)
    ?? (T.morning.length ? morning(T, now, s) : null)
    ?? (T.morning.length ? null : any(T, now, s, sought, ask, quiet));
  if (next) say(T, now, next, s);
  return T.line;
}

function any(T, now, s, sought, ask, quiet) {
  const waits = newHome(s, 'cut') && !s.own && s.colony.delivered === 0 && s.colony.leaves.length > 0 && left(T, 'cut'); 
  const fromAfar = (o) => !waits && !((newHome(s, sightOf(o.id)) && left(T, sightOf(o.id))) || (o.id === 'march' && !T.taught.has('saw:march'))); 
  if (!waits && onTheRoad(T, now, s)) return null;
  return (waits ? null : sip(T, now, s) ?? clear(s, snug(T, now, s)))
    ?? need(T, now, s)
    ?? (sought && ask.spoken && (!s.flies || ask.now) ? finding(sought, s) : null)
    ?? clear(s, sight(T, now, s))
    ?? march(T, now, s)
    ?? (dusk(T, now, s) ? null : sought && (!s.colony.fog || ask.now) && quiet >= rest(T) && !s.flies && !showing(T, s) ? finding(sought, s) : null)
    ?? clear(s, heaps(T, now, s)) 
    ?? (s.mode === 'ride' ? (quiet >= RIDING || (quiet >= 1.5 && !T.met.has(s.ride))) && pick(T, now, riding(T, now, s)) : null)
    ?? (s.mode === 'home' && !s.flies && !dusk(T, now, s) && (showing(T, s) || now - (T.chatted ?? -Infinity) >= CHAT) ? (quiet >= rest(T, showing(T, s)) && (dull(T, s, quiet) || !((left(T, 'larva') || left(T, 'feeds')) && showing(T, s)))  && pick(T, now, live(T, now, s).filter((o) => fromAfar(o) && !misted(s, o)))) || ((showing(T, s) ? dull(T, s, quiet) : quiet >= FACT) && pick(T, now, facts(T, now, s).filter((o) => !misted(s, o)))) : null);
}

const finding = (id, s) => ({ id, find: () => s.ask.find?.() ?? null });

export function cheer(T, now, id, s, find = () => null, go = null) { say(T, now, { id, find, go }, s); return T.line; }


export function more(T, now, was) {
  const s = { ...was, quiet: 99, own: false }; 
  const here = T.line?.id, not = (o) => o.id !== here;
  const next = need(T, now, s) ?? (s.mode === 'ride' ? pick(T, now, riding(T, now, s).filter(not), true) : pick(T, now, [...live(T, now, s), ...facts(T, now, s)].filter(not), true));
  if (next?.go) next.go.sure = true;
  if (next) say(T, now, next, s);
  return T.line;
}
