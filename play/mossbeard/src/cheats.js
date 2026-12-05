



import { ROOMS, ITEMS, SPELLS, MEMORIES, SPENDABLE, RULES } from './world.js';
import { newState } from './state.js';

const TEACH = { 'have-hat': 'glim', 'gave-spectacles': 'grow', 'knows-mend': 'mend' };
const list = (v) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);

export function parseCheat(search) {
  const q = new URLSearchParams(search || '');
  const c = q.get('cheat');
  if (c === null) return null;
  const s = newState();
  const m = /^room:([a-z-]+)$/.exec(c);
  if (m && ROOMS.includes(m[1])) s.room = m[1];
  
  s.seen = q.has('seen') ? [...new Set([s.room, ...list(q.get('seen')).filter((r) => ROOMS.includes(r))])] : [...ROOMS];
  s.inv = list(q.get('have')).filter((i) => ITEMS.includes(i));
  s.flags = list(q.get('flags')).filter((x) => /^[a-z-]+$/.test(x));
  s.spells = q.has('spells')
    ? list(q.get('spells')).filter((k) => SPELLS.includes(k))
    : Object.entries(TEACH).filter(([fl]) => s.flags.includes(fl)).map(([, k]) => k);
  
  const real = new Set(RULES.flatMap((r) => r.fx.note || []));
  s.notes = [...new Set(list(q.get('notes')).filter((k) => real.has(k)))];
  const n = Math.max(0, Math.min(SPENDABLE, Number.parseInt(q.get('spent') || '0', 10) || 0));
  s.spent = MEMORIES.slice(0, n);
  return s;
}

export const isDev = (search) => new URLSearchParams(search || '').get('dev') === '1';
