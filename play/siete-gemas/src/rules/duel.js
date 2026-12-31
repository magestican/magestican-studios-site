


import { CARDS, GOAL, HAND, MAX_SWAP, MAX_GEMS, GEMS_A_TURN, ROOM, deckProblems } from './cards.js';

const other = p => 1 - p;
export const clone = s => structuredClone(s);

function random(s) { 
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(s, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function newDuel({ seed = 1, decks, first = 0, boss = null }) {
  for (const d of decks) { const bad = deckProblems(d); if (bad.length) throw new Error(bad.join('; ')); }
  const s = {
    rng: seed | 0, next: 1, turn: 0, active: first, first, boss, bossTurns: 0, phase: 'swap', toSwap: [first, other(first)], winner: null,
    players: [0, 1].map(() => ({ score: 0, gems: 0, ready: 0, deck: [], hand: [], trash: [], scored: [false, false], moved: false })),
    units: [], shrines: [{ owner: null }, { owner: null }], fight: null, events: [],
  };
  s.players.forEach((p, i) => {
    p.deck = shuffle(s, decks[i].map(c => ({ id: s.next++, card: c.card, gold: !!c.gold })));
    p.hand = p.deck.splice(0, HAND + (i === first ? 0 : 1)); 
  });
  return s;
}

const say = (s, type, more = {}) => s.events.push({ type, ...more });
export const might = u => Math.max(0, CARDS[u.card].might + u.plus + u.temp);
export const unit = (s, id) => s.units.find(u => u.id === id);
export const at = (s, place, owner) => s.units.filter(u => u.at === place && (owner === undefined || u.owner === owner));

export const costOf = (s, who, c) => Math.max(0, CARDS[c.card].cost - (c.less || 0) + s.units.filter(u => u.card === 'sphinx' && u.owner !== who && u.at !== 'base').length);
const hushed = (s, who, place) => place !== 'base' && at(s, place, other(who)).some(u => u.card === 'sphinx' && u.gold);
const isGuard = u => !!CARDS[u.card].guard || (u.card === 'giant' && u.gold && (u.tired || u.asleep));
export const canPay = (s, who, c) => s.players[who].ready >= costOf(s, who, c) && s.players[who].gems >= (CARDS[c.card].break || 0);

function draw(s, who) {
  const p = s.players[who];
  if (!p.deck.length) { 
    p.deck = shuffle(s, p.trash.splice(0).map(({ id, card, gold }) => ({ id, card, gold })));
    say(s, 'reshuffle', { who });
    light(s, other(who), 'reshuffle');
    if (s.winner !== null) return;
  }
  const c = p.deck.shift();
  if (c) { p.hand.push(c); say(s, 'draw', { who, id: c.id, card: c.card, gold: c.gold }); }
}
function light(s, who, why, shrine = null) {
  const p = s.players[who];
  p.score++;
  say(s, 'gem', { who, why, shrine, score: p.score });
  if (p.score >= GOAL) { s.winner = who; s.phase = 'over'; say(s, 'win', { who }); }
}

function score(s, who, shrine, how) {
  const p = s.players[who];
  if (p.scored[shrine]) return;
  p.scored[shrine] = true;
  if (p.score === GOAL - 1 && how === 'take' && !(p.scored[0] && p.scored[1])) { say(s, 'notyet', { who, shrine }); draw(s, who); return; }
  light(s, who, how, shrine);
}
function settle(s) { 
  s.shrines.forEach((h, i) => { if (h.owner !== null && !at(s, i, h.owner).length) h.owner = null; });
}
function take(s, who, i) {
  if (s.winner !== null || s.shrines[i].owner === who) return;
  s.shrines[i].owner = who;
  say(s, 'take', { who, shrine: i });
  score(s, who, i, 'take');
  for (const u of at(s, i, who).filter(u => u.card === 'pawn' && !u.crowned)) {
    u.crowned = true; u.plus += u.gold ? 4 : 3;
    say(s, 'rule', { id: u.id, card: 'pawn', gold: u.gold });
  }
  for (const b of at(s, i, who).filter(u => u.card === 'bell')) {
    if (s.winner !== null) return;
    say(s, 'rule', { id: b.id, card: 'bell', gold: b.gold });
    draw(s, who);
    if (b.gold && s.winner === null) { draw(s, who); if (s.winner === null) s.lay = { who, back: s.phase === 'choose' ? s.lay.back : 'main' }; }
  }
}
function addUnit(s, who, c, place, ready) {
  const u = { id: c.id, card: c.card, gold: !!c.gold, owner: who, at: place, ready, damage: 0, plus: 0, temp: 0, ash: !!c.ash };
  s.units.push(u);
  return u;
}

function fall(s, dead, stone = false) {
  for (const u of dead) {
    s.units.splice(s.units.indexOf(u), 1);
    say(s, 'fall', { id: u.id, card: u.card, gold: u.gold, at: u.at, ...(stone && { stone, who: u.owner }) });
    const p = s.players[u.owner];
    if (stone) {  }
    else if (u.card === 'moth' && !u.ash) {
      say(s, 'rule', { id: u.id, card: 'moth', gold: u.gold });
      if (u.gold) addUnit(s, u.owner, { ...u, ash: true }, 'base', false);
      else p.hand.push({ id: u.id, card: 'moth', gold: false, less: 2, ash: true });
    } else if (!CARDS[u.card].token) p.trash.push({ id: u.id, card: u.card, gold: u.gold });
    if (u.card === 'jelly' && !stone) {
      say(s, 'rule', { id: u.id, card: 'jelly', gold: u.gold });
      for (let i = 0; i < 2; i++) { const b = addUnit(s, u.owner, { id: s.next++, card: 'bud' }, 'base', u.gold); say(s, 'arrive', { id: b.id, card: 'bud', who: u.owner, at: 'base' }); }
    }
    if (s.boss === 'hollow' && u.at !== 'base') for (const q of at(s, u.at, 1)) if (!dead.includes(q)) { q.plus++; say(s, 'boss', { boss: 'hollow', id: q.id }); }
  }
}
const lethal = s => s.units.filter(u => u.damage > 0 && u.damage >= might(u));
function goHome(s, u, why) { u.at = 'base'; say(s, 'home', { id: u.id, why }); }


function startTurn(s) {
  const who = s.active, p = s.players[who];
  s.turn++; s.phase = 'main'; p.scored = [false, false];
  say(s, 'turn', { who, turn: s.turn });
  for (const u of s.units.filter(u => u.owner === who)) {
    if (u.stunned) u.stunned = false; else u.ready = true;
    u.asleep = !!u.tired; u.tired = false; u.rooted = false;
    if (u.kept) { u.plus -= u.kept; u.kept = 0; }
  }
  p.ready = p.gems;
  if (s.boss && who === 1) bossTrick(s, ++s.bossTurns);
  for (const i of [0, 1]) {
    if (s.shrines[i].owner !== who) continue;
    for (const u of at(s, i, who).filter(u => u.card === 'stag')) {
      u.plus++; say(s, 'rule', { id: u.id, card: 'stag', gold: u.gold });
      const mate = u.gold && !u.shared && at(s, i, who).find(m => m !== u);
      if (mate) { mate.plus++; u.shared = true; say(s, 'grow', { id: mate.id }); }
    }
    score(s, who, i, 'hold');
    if (s.winner !== null) return;
  }
  const n = GEMS_A_TURN + (s.turn === 2 ? 1 : 0), before = p.gems;
  p.gems = Math.min(MAX_GEMS, p.gems + n); p.ready += p.gems - before;
  say(s, 'set', { who, n: p.gems - before });
  draw(s, who);
}
function bossTrick(s, n) {
  if (n % 3) return;
  if (s.boss === 'tide') {
    say(s, 'boss', { boss: 'tide' });
    for (const i of [0, 1]) {
      const all = at(s, i).filter(u => !u.rooted).sort((a, b) => might(a) - might(b) || a.id - b.id);
      if (all.length) goHome(s, all[0], 'tide');
    }
    settle(s);
  } else if (s.boss === 'clock') {
    for (const u of s.units) if (u.at !== 'base') u.at = 1 - u.at;
    s.shrines.reverse();
    say(s, 'boss', { boss: 'clock' });
  }
}
function heal(s) { for (const u of s.units) { u.damage = 0; u.temp = 0; } }

const strongest = l => l.sort((a, b) => might(b) - might(a) || a.id - b.id)[0];


function openFight(s, i, who, movers) {
  s.phase = 'showdown';
  s.fight = { shrine: i, attacker: who, turn: who, passes: 0 };
  say(s, 'showdown', { shrine: i, attacker: who, movers });
  for (const k of at(s, i, other(who)).filter(u => u.card === 'knight')) {
    const foe = strongest(at(s, i, who));
    const n = foe ? Math.min(2, might(foe)) : 0;
    if (!n) continue;
    foe.temp -= n;
    if (k.gold) { k.plus += n; k.kept = (k.kept || 0) + n; }
    say(s, 'rule', { id: k.id, card: 'knight', gold: k.gold, target: foe.id, n });
  }
}

export function layDamage(n, units) {
  let best = null;
  const walk = (left, rest, done, worth) => {
    if (!best || worth > best.worth) best = { worth, done };
    const guards = rest.filter(isGuard), may = guards.length ? guards : rest;
    for (const u of may) {
      const need = Math.max(1, might(u) - u.damage), d = Math.min(left, need);
      if (d <= 0) continue;
      walk(left - d, rest.filter(x => x !== u), [...done, [u.id, d]], worth + (d === need ? 1 + CARDS[u.card].cost + might(u) : d * .01));
    }
  };
  walk(n, units, [], 0);
  return best.done;
}
function endFight(s) {
  const { shrine: i, attacker: a } = s.fight, d = other(a), A = at(s, i, a), D = at(s, i, d);
  s.fight = null; s.phase = 'main';
  if (A.length && D.length) {
    const sum = l => l.reduce((n, u) => n + might(u), 0);
    const hits = [...layDamage(sum(A), D), ...layDamage(sum(D), A)];
    for (const [id, n] of hits) unit(s, id).damage += n;
    say(s, 'strike', { shrine: i, hits });
    for (const g of [...A, ...D]) if (g.card === 'giant') g.tired = true;
    fall(s, lethal(s));
    for (const b of [...A, ...D].filter(u => u.card === 'basilisk')) { 
      const foe = strongest(at(s, i, other(b.owner)));
      if (!foe) continue;
      say(s, 'rule', { id: b.id, card: 'basilisk', gold: b.gold, target: foe.id });
      fall(s, [foe], b.gold);
    }
  }
  finishFight(s, i, a);
}
function finishFight(s, i, a) {
  const D = at(s, i, other(a)), A = at(s, i, a);
  if (D.length) for (const u of A) goHome(s, u, 'beaten');
  heal(s); settle(s);
  if (!D.length && A.length) take(s, a, i);
  if (s.lay && s.phase !== 'over') s.phase = 'choose';
}


const fail = m => { throw new Error(m); };
function pay(s, who, c) {
  const p = s.players[who], b = CARDS[c.card].break || 0;
  if (!canPay(s, who, c)) fail(`${c.card} cannot be paid`);
  p.ready -= costOf(s, who, c); p.gems -= b; p.ready = Math.min(p.ready, p.gems);
  if (b) say(s, 'break', { who, n: b });
  p.hand.splice(p.hand.indexOf(c), 1);
}
export function targets(s, who, card) {
  if (CARDS[card].type === 'quick' && s.fight && hushed(s, who, s.fight.shrine)) return [];
  switch (CARDS[card].target) {
    case 'enemyAtShrine': { const t = s.units.filter(u => u.owner !== who && u.at !== 'base' && !u.rooted).map(u => u.id); return t.length ? t : [null]; }
    case 'unit': return s.units.filter(u => !hushed(s, who, u.at)).map(u => u.id);
    case 'own': return s.units.filter(u => u.owner === who).map(u => u.id);
    case 'ownFighter': return s.fight ? at(s, s.fight.shrine, who).filter(u => !u.rooted).map(u => u.id) : [];
    case 'ownDefender': return s.fight && s.fight.attacker !== who ? at(s, s.fight.shrine, who).map(u => u.id) : [];
    case 'shrine': return [0, 1];
    default: return [null];
  }
}
export function placesFor(s, who) { return ['base', ...[0, 1].filter(i => s.shrines[i].owner === who && at(s, i, who).length < ROOM)]; }
export const canMove = u => u.ready && !u.asleep && !u.rooted;

function play(s, who, { card: id, to = 'base', target = null }) {
  const c = s.players[who].hand.find(c => c.id === id) || fail('that card is not in the hand'), def = CARDS[c.card];
  const quick = def.type === 'quick';
  if (s.phase !== 'main' && !(quick && s.phase === 'showdown')) fail(`${c.card} cannot be played now`);
  if (!targets(s, who, c.card).includes(target)) fail(`${c.card} cannot choose that`);
  if (def.type === 'unit' && !placesFor(s, who).includes(to)) fail('no room there');
  const cost = costOf(s, who, c); pay(s, who, c);
  say(s, 'play', { who, id, card: c.card, gold: c.gold, to, target, cost });
  if (def.type === 'unit') {
    addUnit(s, who, c, to, !!def.ready);
    say(s, 'arrive', { id, card: c.card, who, at: to });
    if (c.card === 'queen' && target !== null) {
      const u = unit(s, target);
      say(s, 'rule', { id, card: 'queen', gold: c.gold, target });
      goHome(s, u, 'queen');
      if (c.gold) { u.ready = false; u.stunned = true; }
      settle(s);
    } else if (c.card === 'ferry') {
      const p = s.players[who], i = p.trash.findLastIndex(t => CARDS[t.card].type === 'unit'), back = i < 0 ? null : p.trash.splice(i, 1)[0];
      if (back) p.hand.push(back);
      if (c.gold) p.ready = Math.min(p.gems, p.ready + 2);
      if (back || c.gold) say(s, 'rule', { id, card: 'ferry', gold: c.gold, back: back?.id ?? null });
    }
    return;
  }
  const again = c.card === 'thread' && c.gold && !c.back;
  if (again) s.players[who].hand.push({ ...c, back: true }); else s.players[who].trash.push({ id: c.id, card: c.card, gold: c.gold });
  say(s, 'rule', { id, card: c.card, gold: c.gold, target });
  if (c.card === 'bolt') {
    const hit = (u, n) => { u.damage += n; say(s, 'hit', { id: u.id, n }); const down = lethal(s).includes(u); if (down) fall(s, [u]); return down; };
    const u = unit(s, target), place = u.at, foe = u.owner;
    if (hit(u, 3)) { const n = at(s, place, foe).filter(x => x.id !== target).sort((a, b) => (might(a) - a.damage) - (might(b) - b.damage))[0]; if (n) hit(n, c.gold ? 3 : 1); }
    if (s.phase !== 'showdown') settle(s);
  } else if (c.card === 'root') {
    const u = unit(s, target); u.temp += 3; if (c.gold) u.rooted = true;
  } else if (c.card === 'thread') {
    goHome(s, unit(s, target), 'thread');
  } else if (c.card === 'rose') {
    const p = s.players[who], n = Math.min(MAX_GEMS - p.gems, CARDS.rose.gives[+!!c.gold]);
    fall(s, [unit(s, target)]); settle(s);
    p.gems += n; p.ready += n; say(s, 'set', { who, n });
  } else if (c.card === 'eclipse') {
    const mine = at(s, target, who).sort((a, b) => might(a) - might(b));
    fall(s, at(s, target).filter(u => !(c.gold && u === mine[0])));
    settle(s);
  }
  if (s.phase === 'showdown') { s.fight.passes = 0; s.fight.turn = other(who); afterQuick(s); }
}

function afterQuick(s) {
  const { shrine, attacker } = s.fight;
  if (at(s, shrine, 0).length && at(s, shrine, 1).length) return;
  s.fight = null; s.phase = 'main'; finishFight(s, shrine, attacker);
}
function move(s, who, { units, to, swap = null }) {
  if (s.phase !== 'main') fail('no moving now');
  const U = units.map(id => unit(s, id));
  if (!U.length || new Set(units).size !== units.length || U.some(u => !u || u.owner !== who || !canMove(u))) fail('that unit cannot move');
  if (U.some(u => (u.at === 'base') === (to === 'base'))) fail('units move between the base and a shrine');
  if (to !== 'base' && to !== 0 && to !== 1) fail('no such place');
  let friend = null;
  if (swap !== null) {
    friend = unit(s, swap);
    if (!U.some(u => u.card === 'weaver') || !friend || friend.owner !== who || friend.at !== to || friend.rooted) fail('nobody to trade places with');
  }
  if (to !== 'base' && at(s, to, who).length - (friend ? 1 : 0) + U.length > ROOM) fail('no room there');
  const from = friend && U.find(u => u.card === 'weaver').at;
  for (const u of U) { u.at = to; u.ready = false; }
  say(s, 'move', { who, units, to });
  if (friend) { const w = U.find(u => u.card === 'weaver'); friend.at = from; if (w.gold) friend.ready = true; say(s, 'rule', { id: w.id, card: 'weaver', gold: w.gold, target: friend.id }); }
  if (to !== 'base') {
    for (const w of U.filter(u => u.card === 'wolf' && u.gold && !u.leapt)) {
      w.leapt = true;
      const foes = at(s, to, other(who));
      if (foes.length) { say(s, 'rule', { id: w.id, card: 'wolf', gold: true }); for (const f of foes) { f.damage++; say(s, 'hit', { id: f.id, n: 1 }); } fall(s, lethal(s)); }
    }
    if (at(s, to, other(who)).length) openFight(s, to, who, units);
    else { heal(s); settle(s); take(s, who, to); if (s.lay && s.phase !== 'over') s.phase = 'choose'; }
  } else settle(s);
}


export const toAct = s => s.phase === 'over' ? null : s.phase === 'swap' ? s.toSwap[0] : s.phase === 'showdown' ? s.fight.turn : s.phase === 'choose' ? s.lay.who : s.active;

export function act(s, a) {
  s.events = [];
  const who = toAct(s);
  if (who === null) fail('the duel is over');
  if (a.type === 'swap') {
    if (s.phase !== 'swap') fail('no swapping now');
    const p = s.players[who], back = [...new Set(a.cards || [])].map(id => p.hand.find(c => c.id === id) || fail('that card is not in the hand'));
    if (back.length > MAX_SWAP) fail(`${MAX_SWAP} cards at most`);
    p.hand = p.hand.filter(c => !back.includes(c)); p.deck.push(...back);
    for (const _ of back) draw(s, who);
    s.toSwap.shift();
    if (!s.toSwap.length) startTurn(s);
  } else if (a.type === 'lay') {
    if (s.phase !== 'choose') fail('nothing to lay down');
    const p = s.players[who], c = p.hand.find(c => c.id === a.card) || fail('that card is not in the hand');
    p.hand.splice(p.hand.indexOf(c), 1); p.deck.push(c); s.lay = null; s.phase = 'main';
    say(s, 'laid', { who });
  } else if (a.type === 'play') play(s, who, a);
  else if (a.type === 'move') move(s, who, a);
  else if (a.type === 'pass') {
    if (s.phase !== 'showdown') fail('nothing to pass');
    s.fight.passes++; s.fight.turn = other(who);
    if (s.fight.passes === 2) endFight(s);
  } else if (a.type === 'end') {
    if (s.phase !== 'main') fail('the turn cannot end now');
    heal(s); s.active = other(s.active); startTurn(s);
  } else fail(`no such action: ${a.type}`);
  return s.events;
}


export function legal(s) {
  const who = toAct(s), out = [];
  if (who === null) return out;
  const p = s.players[who];
  if (s.phase === 'swap') { out.push({ type: 'swap', cards: [] }); p.hand.forEach((c, i) => { out.push({ type: 'swap', cards: [c.id] }); for (const d of p.hand.slice(i + 1)) out.push({ type: 'swap', cards: [c.id, d.id] }); }); return out; }
  if (s.phase === 'choose') return p.hand.map(c => ({ type: 'lay', card: c.id }));
  for (const c of p.hand) {
    const d = CARDS[c.card];
    if (!canPay(s, who, c) || (s.phase === 'showdown' && d.type !== 'quick')) continue;
    for (const target of targets(s, who, c.card)) for (const to of d.type === 'unit' ? placesFor(s, who) : ['base']) out.push({ type: 'play', card: c.id, to, target });
  }
  if (s.phase === 'showdown') { out.push({ type: 'pass' }); return out; }
  const free = s.units.filter(u => u.owner === who && canMove(u)), home = free.filter(u => u.at === 'base');
  const groups = home.flatMap((a, i) => [[a], ...home.slice(i + 1).flatMap((b, j) => [[a, b], ...home.slice(i + j + 2).map(c => [a, b, c])])]);
  const add = (g, to) => {
    const there = at(s, to, who), units = g.map(u => u.id);
    if (to === 'base' || there.length + g.length <= ROOM) out.push({ type: 'move', units, to });
    if (g.some(u => u.card === 'weaver') && (to === 'base' || there.length - 1 + g.length <= ROOM)) for (const f of there) if (!f.rooted) out.push({ type: 'move', units, to, swap: f.id });
  };
  for (const g of groups) { add(g, 0); add(g, 1); }
  for (const u of free) if (u.at !== 'base') add([u], 'base');
  out.push({ type: 'end' });
  return out;
}
