





import { WIDTH, HEIGHT, fits, dropCells, completesRow, settleAll, topOf, toppedOut } from './well.js';
import { cellsOf, draw, rotated } from './pieces.js';
import { trayOf } from './match.js';

export const LEVELS = Object.freeze({ easy: 0.15, medium: 0.5, hard: 0.95 });
const ADAPTIVE_START = 0.25;
const STEP_UP = 0.06;
const STEP_DOWN = 0.1;

const GENTLE_TICKS = 25 * 60;
const GENTLE_WAIT = 90;

const lerp = (a, b, t) => a + (b - a) * t;

export function createCpu({ level = 'adaptive', skill, seed = 1 } = {}) {
  const adaptive = level === 'adaptive' && skill === undefined;
  return {
    adaptive,
    gentle: skill === undefined && (adaptive || level === 'easy'),
    skill: skill ?? (adaptive ? ADAPTIVE_START : LEVELS[level]),
    rng: seed | 0,
    dealt: -1,
    round: -1,
    plan: null,
    wait: 0,
    tries: 0,
  };
}


export function afterRound(cpu, humanWon) {
  if (cpu.adaptive) cpu.skill = Math.min(1, Math.max(0, cpu.skill + (humanWon ? STEP_UP : -STEP_DOWN)));
}

function random(cpu) {
  let v;
  [cpu.rng, v] = draw(cpu.rng);
  return v / 4294967296;
}


function drops(well, piece, hits = false) {
  const out = [];
  let turned = { ...piece, rot: 0, y: HEIGHT + 3 };
  for (let rot = 0; rot < 4; rot += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const cells = cellsOf({ ...turned, x });
      if (!fits(well, cells) || (hits && !completesRow(well, cells))) continue;
      const after = settleAll(dropCells(well, cells));
      if (!toppedOut(after.well)) out.push({ rot, x, ...after });
    }
    turned = rotated(turned, 1);
  }
  return out;
}

const weight = (well) => well.reduce((n, c) => n + c.length ** 2, 0);

function choose(cpu, match, seat) {
  const me = match.players[seat];
  const all = drops(me.well, me.piece);
  if (!all.length) return null;
  
  const sees = Math.max(3, Math.round(lerp(3, all.length, cpu.skill)));
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random(cpu) * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  
  const plans = Math.min(1, Math.max(0, (cpu.skill - 0.1) / 0.4));
  const coming = trayOf(match, seat);
  let best = null;
  for (const d of all.slice(0, sees)) {
    
    const top = Math.max(topOf(d.well), d.well[2].length + 2, d.well[3].length + 2);
    let score = d.points - weight(d.well) / 3;
    if (plans > 0) {
      let next = 0;
      for (const n of drops(d.well, me.next[0], true)) next = Math.max(next, n.points);
      const planned = d.points * (coming ? 1.5 : 1) + next * (top > 8 || coming ? 0.4 : 1.1) - Math.max(0, top - 6) ** 3 - weight(d.well) * 0.02;
      score = lerp(score, planned, plans);
    }
    if (!best || score > best.score) best = { rot: d.rot, x: d.x, score };
  }
  return best;
}


export function cpuKeys(cpu, match, seat) {
  const me = match.players[seat];
  if (!me.piece || match.phase !== 'play') return [];
  if (me.dealt !== cpu.dealt || match.round !== cpu.round) {
    cpu.dealt = me.dealt;
    cpu.round = match.round;
    cpu.plan = choose(cpu, match, seat);
    cpu.tries = 0;
    cpu.wait = Math.round(lerp(160, 16, cpu.skill));
    if (cpu.gentle && match.round === 0 && match.roundTick < GENTLE_TICKS) cpu.wait += GENTLE_WAIT;
  }
  if (cpu.wait > 0) {
    cpu.wait -= 1;
    return [];
  }
  cpu.wait = Math.round(lerp(24, 5, cpu.skill));
  cpu.tries += 1;
  if (!cpu.plan || cpu.tries > 14) return ['hard']; 
  if (me.piece.rot !== cpu.plan.rot) return [(cpu.plan.rot - me.piece.rot + 4) % 4 === 3 ? 'ccw' : 'cw'];
  if (me.piece.x !== cpu.plan.x) return [me.piece.x > cpu.plan.x ? 'left' : 'right'];
  return ['hard'];
}
