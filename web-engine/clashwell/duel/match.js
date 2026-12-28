








import { WIDTH, HEIGHT, POINTS_PER_FLAT, emptyWell, fits, dropCells, dropFlats, findStep, popStep, toppedOut } from './well.js';
import { nextPiece, cellsOf, rotated } from './pieces.js';
import { FIGHTER_IDS, fighterOf } from './cast.js';

export const TICKS_PER_SECOND = 60;
export const PHASE = Object.freeze({ PLAY: 'play', BREATHER: 'breather', OVER: 'over' });

export const GRAVITY_START_TICKS = 60;
export const GRAVITY_MIN_TICKS = 24;
const SPEEDUP_EVERY_TICKS = 20 * TICKS_PER_SECOND;
const SPEEDUP_BY = 4;
const SOFT_DROP_TICKS = 3;
const LOCK_DELAY_TICKS = 40;

export const MIN_PIECE_TICKS = 110;
const MAX_LOCK_RESETS = 10;
export const SETTLE_TICKS = 10;

export const LIGHT_TICKS = 24;
export const FALL_TICKS = 20;
export const FLATS_TICKS = 26;
export const BREATHER_TICKS = 5 * TICKS_PER_SECOND;


export const TRAY_MIN_TICKS = 150;
export const TRAY_MAX_TICKS = 240;
const TRAY_TICKS_PER_FLAT = 6;




export const CLASH_FLATS = 3;

export const MAX_FALL = WIDTH * 2;





export const SPECIAL = 5;
const BIG_POPS = Object.freeze([8, 10, 12, 15]);
export const blowOf = (step, count) => Math.min(SPECIAL, step + BIG_POPS.filter((n) => count >= n).length);


export const HURRY_START_TICKS = 45 * TICKS_PER_SECOND;
const HURRY_PER_SECOND = 0.035;
const WINS_NEEDED = 2;
const SHOWN_NEXT = 2;

export const gravityTicksAt = (roundTick) => Math.max(
  GRAVITY_MIN_TICKS, GRAVITY_START_TICKS - SPEEDUP_BY * Math.floor(roundTick / SPEEDUP_EVERY_TICKS),
);
export const strengthAt = (roundTick) => 1 + (Math.max(0, roundTick - HURRY_START_TICKS) / TICKS_PER_SECOND) * HURRY_PER_SECOND;


export const trayOf = (match, seat) => match.attacks.reduce((n, a) => (a.from === seat ? n : n + a.stones), 0);

const SPAWN_X = 2;
function deal(player) {
  let made;
  [player.stream, made] = nextPiece(player.stream);
  player.next.push(made);
  const piece = { ...player.next.shift(), x: SPAWN_X, y: HEIGHT - 2 };
  while (!fits(player.well, cellsOf(piece))) piece.y += 1; 
  player.piece = piece;
  player.dealt += 1;
  player.gravity = 0;
  player.lockDelay = 0;
  player.lockResets = 0;
  player.age = 0;
}

function newPlayer(seed) {
  const player = {
    well: emptyWell(), stream: seed, piece: null, next: [], dealt: 0, age: 0, gravity: 0, lockDelay: 0, lockResets: 0,
    stage: null, wait: 0, lit: null, steps: 0, points: 0, dead: false,
  };
  for (let i = 0; i < SHOWN_NEXT; i += 1) {
    let made;
    [player.stream, made] = nextPiece(player.stream);
    player.next.push(made);
  }
  deal(player);
  return player;
}

function startRound(match) {
  const seed = (match.seed + Math.imul(match.round + 1, 0x9E3779B1)) | 0;
  match.players = [newPlayer(seed), newPlayer(seed)];
  match.attacks = [];
  match.roundTick = 0;
  match.phase = PHASE.PLAY;
}

export function createMatch({ seed = 1, arena = 'fair', fighters = ['rosie', 'marlo'] } = {}) {
  const match = {
    seed: seed | 0, tick: 0, round: 0, roundTick: 0, wins: [0, 0], winner: null, phase: PHASE.PLAY, breather: 0,
    players: [], attacks: [], arena, fighters: fighters.map((id) => (FIGHTER_IDS.includes(id) ? id : FIGHTER_IDS[0])),
  };
  startRound(match);
  return match;
}


export function fire(match, from, { points, steps }) {
  const to = 1 - from;
  const stones = Math.floor((points * strengthAt(match.roundTick)) / POINTS_PER_FLAT);
  const events = [{ type: 'fire', from, stones, steps }];
  const coming = trayOf(match, from);
  let left = stones;
  if (coming && stones) {
    for (const a of match.attacks) {
      if (a.from !== to) continue;
      const eaten = Math.min(left, a.stones);
      a.stones -= eaten;
      left -= eaten;
    }
    match.attacks = match.attacks.filter((a) => a.stones > 0);
    const eaten = stones - left;
    if (Math.min(stones, coming) >= CLASH_FLATS * strengthAt(match.roundTick)) {
      const winner = stones === coming ? null : (stones > coming ? from : to);
      const both = from === 0 ? [stones, coming] : [coming, stones];
      events.push({ type: 'clash', from, winner, eaten, leftover: Math.abs(stones - coming), stones: both });
    } else events.push({ type: 'block', player: from, eaten, left: coming - eaten });
  }
  if (left) {
    match.attacks.push({ from, stones: left, left: Math.min(TRAY_MAX_TICKS, TRAY_MIN_TICKS + left * TRAY_TICKS_PER_FLAT) });
    events.push({ type: 'send', from, to, stones: left });
  }
  return events;
}

function tryPlace(player, piece) {
  if (!fits(player.well, cellsOf(piece))) return false;
  player.piece = piece;
  
  if (player.lockDelay > 0 && player.lockResets < MAX_LOCK_RESETS) {
    player.lockDelay = 0;
    player.lockResets += 1;
  }
  return true;
}
const tryMove = (player, dx, dy) => tryPlace(player, { ...player.piece, x: player.piece.x + dx, y: player.piece.y + dy });


const KICKS = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, 2]];
function tryTurn(player, dir) {
  const turned = rotated(player.piece, dir);
  return KICKS.some(([dx, dy]) => tryPlace(player, { ...turned, x: turned.x + dx, y: turned.y + dy }));
}


export function landing(well, piece) {
  return dropCells(well, cellsOf(piece)).flatMap((c, x) => c.slice(well[x].length).map((v, i) => [x, well[x].length + i, v]));
}

function lock(match, seat, events) {
  const player = match.players[seat];
  events.push({ type: 'lock', player: seat, placed: cellsOf(player.piece) });
  player.well = dropCells(player.well, cellsOf(player.piece));
  player.piece = null;
  player.stage = 'look';
  player.wait = SETTLE_TICKS;
  player.steps = 0;
  player.points = 0;
}


function flatsLand(match, seat, events) {
  const player = match.players[seat];
  const from = 1 - seat;
  let room = MAX_FALL;
  for (const a of match.attacks) {
    if (a.from !== from || a.left > 0) continue;
    const n = Math.min(room, a.stones);
    a.stones -= n;
    room -= n;
  }
  const count = MAX_FALL - room;
  if (!count) return false;
  match.attacks = match.attacks.filter((a) => a.stones > 0);
  const before = player.well.map((c) => c.length);
  player.well = dropFlats(player.well, count, fighterOf(match.fighters[from]).columns);
  events.push({ type: 'land', from, to: seat, stones: count, before });
  return true;
}

function rest(player) {
  player.stage = null;
  if (toppedOut(player.well)) player.dead = true;
  else deal(player);
}

function resolve(match, seat, events) {
  const player = match.players[seat];
  player.wait -= 1;
  if (player.wait > 0) return;
  if (player.stage === 'flats') {
    rest(player);
    return;
  }
  if (player.stage === 'pop') {
    const { lit } = player;
    player.lit = null;
    const cells = lit.cells.map(([x, y]) => [x, y, player.well[x][y]]);
    events.push({ type: 'pop', player: seat, step: player.steps, cells, flats: lit.flats, rows: lit.rows });
    player.well = popStep(player.well, lit);
    player.stage = 'look';
    player.wait = FALL_TICKS;
    return;
  }
  const found = findStep(player.well, player.steps + 1);
  if (found) {
    player.steps += 1;
    player.points += found.points;
    player.lit = found;
    player.stage = 'pop';
    player.wait = LIGHT_TICKS;
    events.push({ type: 'light', player: seat, step: player.steps, rows: found.rows, count: found.cells.length });
  } else if (player.steps) {
    events.push(...fire(match, seat, player));
    rest(player);
  } else if (flatsLand(match, seat, events)) {
    player.stage = 'flats';
    player.wait = FLATS_TICKS;
  } else rest(player);
}

function stepPlayer(match, seat, keys, events) {
  const player = match.players[seat];
  if (player.dead) return;
  if (!player.piece) {
    resolve(match, seat, events);
    return;
  }
  player.age += 1;
  let soft = false;
  for (const key of keys) {
    if (key === 'left') tryMove(player, -1, 0);
    else if (key === 'right') tryMove(player, 1, 0);
    else if (key === 'cw') tryTurn(player, 1);
    else if (key === 'ccw') tryTurn(player, -1);
    else if (key === 'soft') soft = true;
    else if (key === 'hard') {
      lock(match, seat, events);
      return;
    }
  }
  player.gravity += 1;
  const gravity = gravityTicksAt(match.roundTick);
  if (player.gravity >= (soft ? Math.min(SOFT_DROP_TICKS, gravity) : gravity)) {
    player.gravity = 0;
    const lower = { ...player.piece, y: player.piece.y - 1 };
    if (fits(player.well, cellsOf(lower))) player.piece = lower;
  }
  if (!fits(player.well, cellsOf({ ...player.piece, y: player.piece.y - 1 }))) {
    player.lockDelay += 1;
    if (player.lockDelay >= LOCK_DELAY_TICKS && (soft || player.age >= MIN_PIECE_TICKS)) lock(match, seat, events);
  }
}

function endRoundIfOver(match, events) {
  const [a, b] = match.players.map((p) => p.dead);
  if (!a && !b) return;
  
  const winner = a && b ? null : (a ? 1 : 0);
  if (winner !== null) match.wins[winner] += 1;
  events.push({ type: 'round', winner, wins: [...match.wins] });
  if (winner !== null && match.wins[winner] >= WINS_NEEDED) {
    match.phase = PHASE.OVER;
    match.winner = winner;
    events.push({ type: 'over', winner });
    return;
  }
  match.phase = PHASE.BREATHER;
  match.breather = BREATHER_TICKS;
  match.round += 1;
}


export function step(match, inputs) {
  const events = [];
  match.tick += 1;
  if (match.phase === PHASE.OVER) return events;
  if (match.phase === PHASE.BREATHER) {
    match.breather -= 1;
    if (match.breather <= 0) {
      startRound(match);
      events.push({ type: 'start', round: match.round });
    }
    return events;
  }
  match.roundTick += 1;
  for (const a of match.attacks) if (a.left > 0) a.left -= 1;
  stepPlayer(match, 0, inputs[0] || [], events);
  stepPlayer(match, 1, inputs[1] || [], events);
  endRoundIfOver(match, events);
  return events;
}


export function hashMatch(match) {
  const text = JSON.stringify(match);
  let h = 0x811C9DC5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
