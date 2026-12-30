





import { HURRY_START_TICKS, PHASE, SPECIAL, blowOf } from '../../../../web-engine/clashwell/duel/match.js';
import { AWAKE, groupsOf, topOf } from '../../../../web-engine/clashwell/duel/well.js';
import { CAP_TICKS, FLIGHT_TICKS, SWEAT_AT, WOBBLE_AT } from './director.js';


export const AFTER = Object.freeze({ blow: 0.06, answer: 0.45 });

export const ARENA_SOUND = Object.freeze({ cloud: 'garden', harbour: 'harbour', grove: 'grove', globe: 'square', fair: 'fair' });

const BLOWS = ['jab', 'cross', 'kick', 'launcher'];
const SIDE = 0.4;

const SKATE = [-0.7, 0.7, -0.7];
const TRAY_NEAR_TICKS = 60;


const HAND_REST_TICKS = 24;
const SNORE_AFTER_TICKS = 360;

const SETTLED = 2;


const sideOf = (seat, mine) => (seat === (mine ?? 0) ? -SIDE : SIDE);
const answer = (match, name, when) => (when && ARENA_SOUND[match.arena] === name ? [{ id: `answer-${name}`, after: AFTER.answer }] : []);

function popCues(e, mine, match) {
  const blow = blowOf(e.step, e.cells.length);
  const special = blow === SPECIAL;
  const who = match.fighters[e.player];
  const answers = [...answer(match, 'square', blow === 4), ...answer(match, 'fair', special)];
  
  if (mine !== null && e.player !== mine) {
    const taken = { id: `taken-${Math.min(blow, BLOWS.length)}`, after: AFTER.blow };
    return special ? [{ id: `special-${who}`, pan: who === 'juno' ? SKATE : SIDE }, taken, ...answers] : [taken, ...answers];
  }
  const pan = mine === null ? sideOf(e.player, mine) : 0;
  const hit = special ? { id: `special-${who}`, after: AFTER.blow, pan: who === 'juno' ? SKATE : pan } : { id: BLOWS[blow - 1], after: AFTER.blow, pan };
  return [{ id: special ? 'pop-5' : `pop-${e.step}`, pan }, hit, ...answers];
}


export function cuesFor(e, mine, match) {
  switch (e.type) {
    case 'lock': return e.player === mine ? [{ id: 'land' }] : [];
    case 'light':
      if (mine === null) return [{ id: 'fuse', pan: sideOf(e.player, mine) }];
      return e.player === mine ? [{ id: 'fuse' }] : [];
    case 'pop': return popCues(e, mine, match);
    case 'fire': return answer(match, 'harbour', e.steps >= 2);
    case 'block': return [{ id: 'block', pan: sideOf(e.player, mine) }];
    case 'clash': return [{ id: 'clash' }, ...answer(match, 'garden', true)];
    case 'land': return [{ id: 'flats', pan: sideOf(e.to, mine) }];
    case 'round': return e.winner === null ? [] : [{ id: 'ko' }];
    case 'start': return [{ id: 'ready' }];
    default: return []; 
  }
}


export function createEar() {
  const fresh = () => ({ piece: null, awake: null, soft: false, idle: 0, roundTick: 0, rest: HAND_REST_TICKS, high: 0, clash: null, landed: new WeakSet(), sat: false });
  let was = fresh();

  function hands(player, keys, view) {
    const list = [];
    const { piece } = player;
    const turned = piece && was.piece && piece.rot !== was.piece.rot;
    const moved = piece && was.piece && piece.x !== was.piece.x;
    if ((turned || moved) && was.rest >= HAND_REST_TICKS) list.push({ id: turned ? 'turn' : 'move' });
    was.rest = turned || moved ? 0 : was.rest + 1;
    const soft = keys.includes('soft');
    if (soft && !was.soft && piece) list.push({ id: 'drop' });
    was.idle = keys.length || view.phase !== PHASE.PLAY ? 0 : was.idle + 1;
    if (was.idle === SNORE_AFTER_TICKS) list.push({ id: 'snore' });
    Object.assign(was, { piece, soft });
    return list;
  }

  function well(player, view, mine) {
    if (view.phase !== PHASE.PLAY) return [];
    const list = [];
    const awake = groupsOf(player.well).filter((g) => g.cells.length >= AWAKE).length;
    if (was.awake !== null && awake > was.awake) list.push({ id: 'awake' });
    was.awake = awake;
    
    const top = topOf(player.well);
    const lines = [SWEAT_AT, WOBBLE_AT];
    const over = lines.filter((n) => top > n).length;
    if (over > was.high) list.push({ id: over === 2 ? 'wobble' : 'sweat' });
    was.high = Math.max(over, lines.filter((n, i) => i < was.high && top > n - SETTLED).length);
    if (view.attacks.some((a) => a.from !== mine && a.left === TRAY_NEAR_TICKS - 1)) list.push({ id: 'tray-near' });
    return list;
  }

  function picture(view, mine, { flights, clash, ko, bodies }) {
    const list = [];
    for (const f of flights) {
      if (f.t < FLIGHT_TICKS - 1 || was.landed.has(f)) continue;
      was.landed.add(f);
      list.push({ id: 'tray', pan: sideOf(1 - f.from, mine) }); 
    }
    
    if (was.clash && !clash && !ko && was.clash.winner !== null) list.push({ id: 'clash-won', pan: sideOf(1 - was.clash.winner, mine) }, ...answer(view, 'grove', true));
    was.clash = clash;
    if (!ko) was.sat = false;
    else if (ko.winner !== null) {
      if (!was.sat && bodies[1 - ko.winner].shown === 'sit') { was.sat = true; list.push({ id: 'dizzy', pan: sideOf(1 - ko.winner, mine) }); }
      if (ko.t === CAP_TICKS) list.push({ id: 'cap-won', pan: sideOf(ko.winner, mine) });
    }
    return list;
  }

  return {
    reset() { was = fresh(); },
    
    tick({ view, keys, mine, stage }) {
      
      if (view.roundTick < was.roundTick) Object.assign(was, { piece: null, awake: null, high: 0 });
      const hurry = was.roundTick < HURRY_START_TICKS && view.roundTick >= HURRY_START_TICKS;
      was.roundTick = view.roundTick;
      const list = picture(view, mine, stage);
      if (hurry) list.push({ id: 'hurry' });
      if (mine !== null) list.push(...hands(view.players[mine], keys, view), ...well(view.players[mine], view, mine));
      return list;
    },
  };
}

const BACK_IDS = new Set(['select-back', 'leave-room', 'quit', 'to-title']);

export function menuCue(button) {
  if (button.dataset.cue) return button.dataset.cue;
  if (/^(pad|ring)-/.test(button.id)) return null;
  return BACK_IDS.has(button.id) ? 'back' : 'press';
}


export function tallyEvents(e) {
  if (e.type === 'fire') {
    return [
      { type: 'fire', from: e.from, kind: e.steps > 1 ? 'heavy' : 'light', stones: e.stones },
      { type: 'lock', player: e.from, steps: Array.from({ length: e.steps }, () => ({ popped: 1 })) },
    ];
  }
  return e.type === 'clash' || e.type === 'round' ? [e] : [];
}
