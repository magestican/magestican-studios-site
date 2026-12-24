








export const TURN_M = 1;

export const HELD_M = 8;

const COMMITTED = new Set(['windup', 'strike']);

const HUNTING = new Set(['stalk', 'windup', 'strike']);

const gap = (b, m) => Math.hypot(m.x - b.x, m.z - b.z);






export function preyOf(b, men) {
  if (b.latched) return (men || []).find((m) => m.id === b.latchTo) || null;   
  const state = b.anim?.state;
  let best = null; let bestAt = Infinity; let mine = null; let mineAt = Infinity;
  for (const m of men || []) {
    if (m.out || (m.hidden && !(HUNTING.has(state) && b.quarry === m.id))) continue;
    const at = gap(b, m) + (m.held ? HELD_M : 0);
    if (at < bestAt) { best = m; bestAt = at; }
    if (m.id === b.quarry) { mine = m; mineAt = at; }
  }
  if (mine && ((COMMITTED.has(state) && !mine.held) || mineAt <= bestAt + TURN_M)) return mine;
  return best;
}


export function heldNear(b, men) {
  let best = null;
  for (const m of men || []) if (m.held && !m.out && (!best || gap(b, m) < gap(b, best))) best = m;
  return best;
}
