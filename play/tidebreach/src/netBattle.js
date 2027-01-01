


import { createNetRunner } from '../../../web-engine/rts/net/runner.js';
import { step, order, fingerprint, saveBattle, loadBattle } from './sim/battle.js';
import { think } from './sim/brain.js';
import { SQUAD_SIZE, FIELD_W, FIELD_H } from './sim/data.js';

const TYPES = new Set(['go', 'move', 'focus', 'hold', 'back', 'skill']);
const whole = (n) => Number.isInteger(n) && Math.abs(n) < 1e9;


export function obey(b, { p, o }) {
  if (!b.commanders[p]?.isPlayer || !o || !TYPES.has(o.type) || !Array.isArray(o.ids)) return;
  const { x = 0, y = 0, target = 0 } = o;
  if (!whole(x) || !whole(y) || !whole(target)) return;
  if (o.type === 'focus' && !b.units.some((u) => u.id === target && u.side !== b.commanders[p].side)) return;
  const ids = [...new Set(o.ids.slice(0, 64))].filter((id) => whole(id) && b.units[id - 1]?.cmd === p).slice(0, SQUAD_SIZE);
  if (ids.length) order(b, p, { ids, type: o.type, x: Math.max(0, Math.min(FIELD_W, x)), y: Math.max(0, Math.min(FIELD_H, y)), target });
}

const TIDEBREACH = Object.freeze({
  version: 6, 
  tick: (b) => b.tick,
  over: (b) => b.over,
  step(b, orders) {
    for (const o of orders) obey(b, o);
    step(b, think);
    const { events } = b;
    b.events = [];
    return events;
  },
  checksum: fingerprint,
  save: saveBattle,
  restore: (b, blob) => Object.assign(b, loadBattle(blob)),
  handOver(b, seat) { b.commanders[seat].isPlayer = false; },
});


export const netBattle = ({ battle, ...opts }) => createNetRunner({ sim: TIDEBREACH, match: battle, botForDroppedSeat: () => true, ...opts });
