






import { RULES, EXITS, HOTSPOTS, MEMORIES, SPENDABLE, START_ROOM, TOUCH_SFX, QUALITIES, LOCKS, answersOf } from './world.js';

export function newState() {
  return { room: START_ROOM, inv: [], flags: [], spells: [], spent: [], restored: 0, seen: [START_ROOM], notes: [] };
}

const has = (s, item) => s.inv.includes(item);
const flag = (s, f) => s.flags.includes(f);

function canon(verb, item) {
  if (verb === 'look' || verb === 'cast') return verb;
  return 'use';
}

function condHolds(s, c = {}) {
  if (c.has && !c.has.every((i) => has(s, i))) return false;
  if (c.notHas && c.notHas.some((i) => has(s, i))) return false;
  if (c.flags && !c.flags.every((f) => flag(s, f))) return false;
  if (c.not && c.not.some((f) => flag(s, f))) return false;
  if (c.notAll && c.notAll.every((f) => flag(s, f))) return false;
  if (c.knows && !c.knows.every((k) => s.spells.includes(k))) return false;
  return true;
}

function clone(s) {
  return { room: s.room, inv: [...s.inv], flags: [...s.flags], spells: [...s.spells], spent: [...s.spent], restored: s.restored, seen: [...(s.seen || [s.room])], notes: [...(s.notes || [])] };
}

function apply(s, fx) {
  const n = clone(s);
  for (const i of fx.take || []) {
    n.inv = n.inv.filter((x) => x !== i);
    
    if (QUALITIES[i] && !n.flags.includes(`gone-${i}`)) n.flags.push(`gone-${i}`);
  }
  for (const i of fx.give || []) if (!n.inv.includes(i)) n.inv.push(i);
  for (const f of fx.set || []) if (!n.flags.includes(f)) n.flags.push(f);
  for (const k of fx.learn || []) if (!n.spells.includes(k)) n.spells.push(k);
  
  
  for (const k of fx.note || []) if (!n.notes.includes(k)) n.notes.push(k);
  let spentMemory = null;
  if (fx.spend) {
    spentMemory = MEMORIES[n.spent.length];
    n.spent.push(spentMemory);
  }
  return { state: n, spentMemory };
}

export function exitsFrom(s) {
  return EXITS.filter((e) => e.from === s.room).map((e) => ({ to: e.to, open: e.needs === null || flag(s, e.needs), needs: e.needs }));
}





export function act(s, a) {
  const r = decide(s, a);
  if (r.sfx === undefined && a.verb !== 'go') {
    const t = TOUCH_SFX[`${s.room}:${a.target}`]?.[a.verb];
    if (t) r.sfx = t;
  }
  if (r.sfx === undefined) delete r.sfx;
  return r;
}

function decide(s, a) {
  if (a.verb === 'go') {
    const e = exitsFrom(s).find((x) => x.to === a.to);
    if (!e) return { state: s, line: 'no-way', ok: false };
    if (!e.open) return { state: s, line: `blocked-${s.room}-${a.to}`, ok: false };
    const n = clone(s);
    n.room = a.to;
    if (!n.seen.includes(a.to)) n.seen.push(a.to); 
    return { state: n, line: null, ok: true, sfx: EXITS.find((x) => x.from === s.room && x.to === a.to)?.sfx };
  }
  if (a.verb === 'restore') return restore(s, a.memory);
  if (!HOTSPOTS[s.room].includes(a.target)) return { state: s, line: 'no-such-thing', ok: false };
  if (a.verb === 'look') return { state: s, line: `look-${s.room}-${a.target}`, ok: false };
  if (a.verb === 'cast') {
    if (!flag(s, 'have-hat')) return { state: s, line: 'no-hat', ok: false };
    if (!s.spells.includes(a.spell)) return { state: s, line: 'unknown-spell', ok: false };
  }
  if (a.item && !has(s, a.item)) return { state: s, line: 'not-holding', ok: false };
  const v = canon(a.verb, a.item);
  const rule = RULES.find((r) => r.room === s.room && r.target === a.target && canon(r.verb, r.item) === v
    && (r.item || null) === (a.item || null) && (r.spell || null) === (a.spell || null) && condHolds(s, r.cond));
  if (!rule) {
    if (a.verb === 'cast') return { state: s, line: `cast-${a.spell}-nothing`, ok: false };
    if (a.item) return { state: s, line: `use-${a.item}-nothing`, ok: false };
    return { state: s, line: `use-${s.room}-${a.target}`, ok: false };
  }
  if (rule.fx.spend && s.spent.length >= SPENDABLE) return { state: s, line: 'no-memories', ok: false };
  if (strands(s, rule)) return { state: s, line: 'keep-it', ok: false };
  const changed = rule.fx.give || rule.fx.take || rule.fx.set || rule.fx.learn || rule.fx.spend || rule.fx.note;
  const { state, spentMemory } = apply(s, rule.fx);
  return { state, line: rule.fx.line, ok: Boolean(changed), spentMemory, ended: flag(state, 'bell-rung'), sfx: rule.fx.sfx };
}





function strands(s, rule) {
  for (const x of rule.fx.take || []) {
    for (const [id, lock] of Object.entries(LOCKS)) {
      if (!lock.required || flag(s, lock.done) || id === rule.lock) continue;
      const answers = answersOf(id);
      if (answers.includes(x) && answers.every((a) => a === x || flag(s, `gone-${a}`))) return true;
    }
  }
  return false;
}


function restore(s, memory) {
  if (s.room !== 'spire' || !flag(s, 'heard-hush') || flag(s, 'restored')) return { state: s, line: 'restore-not-now', ok: false };
  if (s.spent[s.restored] !== memory) return { state: s, line: 'restore-wrong', ok: false };
  const n = clone(s);
  n.restored += 1;
  if (n.restored === n.spent.length) {
    n.flags.push('restored');
    n.inv.push('name');
    return { state: n, line: 'restore-done', ok: true };
  }
  return { state: n, line: `restore-${memory}`, ok: true };
}



export function candidateActions(s) {
  const out = [];
  for (const e of exitsFrom(s)) out.push({ verb: 'go', to: e.to });
  for (const t of HOTSPOTS[s.room]) {
    out.push({ verb: 'use', target: t });
    for (const item of s.inv) out.push({ verb: 'use', target: t, item });
    for (const spell of s.spells) out.push({ verb: 'cast', target: t, spell });
  }
  if (s.room === 'spire') for (const m of MEMORIES) out.push({ verb: 'restore', memory: m });
  return out;
}

export function key(s) {
  return JSON.stringify([s.room, [...s.inv].sort(), [...s.flags].sort(), [...s.spells].sort(), s.spent, s.restored]);
}

export function serialize(s) { return JSON.stringify(s); }

export function deserialize(text) {
  try {
    const o = JSON.parse(text);
    if (!o || typeof o.room !== 'string' || !Array.isArray(o.inv)) return null;
    const flags = o.flags || [];
    const add = (f) => { if (!flags.includes(f)) flags.push(f); };
    
    
    if ((o.inv.includes('oil') || flags.includes('oiled')) && !flags.includes('oil-paid')) { add('oil-paid'); add('gone-spur'); }
    if (flags.includes('queen-free') && !o.inv.includes('scissors') && !Array.isArray(o.notes)) add('gone-scissors');
    
    
    if (flags.includes('door-open')) { flags.splice(flags.indexOf('door-open'), 1); add('path-lit'); }
    return { room: o.room, inv: o.inv, flags, spells: o.spells || [], spent: o.spent || [], restored: o.restored || 0,
      seen: Array.isArray(o.seen) ? o.seen : [...new Set([START_ROOM, o.room])], 
      notes: Array.isArray(o.notes) ? o.notes : [] };
  } catch { return null; }
}
