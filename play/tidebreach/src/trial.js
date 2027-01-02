


import { CHASSIS, FIELD_W, TICKS, WEAPONS } from './sim/data.js';
import { createBattle, enlist, place, step, order, alive, ready, using, PLANTED_REACH, NEVER } from './sim/battle.js';
import { chart } from './sim/ground.js';
import { PLATE_HP } from './campaign.js';


export const SPOT = { x: FIELD_W / 2, y: 560000 };
const LANE = 100000; 
const MOST = 600 * TICKS; 
const MENDS = 20 * TICKS;


const PART = {
  engine: { kind: 'run' }, barrel: { kind: 'reach' }, loader: { kind: 'hit' }, welder: { kind: 'mend' }, cells: { kind: 'again' }, guard: { kind: 'stand', behind: true },
  claws: { kind: 'hit' }, hide: { kind: 'stand' },
};
const WAY = {
  trooper: [{ kind: 'lasts' }, { kind: 'hit', skill: true }], prowler: [{ kind: 'run' }, { kind: 'hit', skill: true }], bastion: [{ kind: 'lasts' }, { kind: 'hit', skill: true }],
  longbow: [{ kind: 'sets' }, { kind: 'reach', skill: true }], kestrel: [{ kind: 'again' }, { kind: 'hit' }], mauler: [{ kind: 'lasts' }, { kind: 'hit', skill: true }],
};
const FRAME = { trooper: { kind: 'hit', foe: 'kestrel' }, prowler: { kind: 'run' }, bastion: { kind: 'stand' }, longbow: { kind: 'reach' }, kestrel: { kind: 'run' }, mauler: { kind: 'hit', foe: 'trooper' } };
const KIND = { frame: 'trooper', hull: 'prowler', beast: 'mauler', air: 'kestrel' };

const MORE = new Set(['reach', 'mend', 'lasts', 'stand']);

const power = (w, cls) => (WEAPONS[w].dmg * WEAPONS[w].vs[cls]) / WEAPONS[w].every;

function bestAt(gun, other = null) {
  const score = (c) => (other ? (power(gun, c) + 0.01) / (power(other, c) + 0.5) : power(gun, c));
  return KIND[Object.keys(KIND).reduce((a, b) => (score(b) > score(a) ? b : a))];
}


export function planOf(was, now, look) {
  if (!look || 'paint' in look) return null;
  if (look.frame || 'spare' in look) return was.chassis === now.chassis ? null : { ...FRAME[now.chassis] };
  if (look.gun) return was.weapon === now.weapon ? null : { kind: 'hit', foe: bestAt(now.weapon, was.weapon) };
  const plan = look.way ? WAY[now.chassis][look.way - 1] : PART[look.part];
  return { ...plan, ...(plan.kind === 'hit' ? { foe: bestAt(now.weapon) } : {}) };
}

function add(b, side, entry, dx, dy) { const u = enlist(b, b.commanders.find((c) => c.side === side), entry, 0); place(b, u, SPOT.x + dx, SPOT.y + dy); return u; }

function ground(m) {
  const b = createBattle({ seed: 5, squad: ['trooper'] });
  Object.assign(b, { units: [], rocks: [], deep: [], nav: chart([], [], b.landing[0]), nextId: 1, events: [], danger: null, ends: NEVER, closes: NEVER });
  for (const k of b.beacons) Object.assign(k, { x: 12000, y: 12000, hx: 12000, hy: 12000, side: -1, hold: 0, taker: -1, seen: false });
  return { b, u: add(b, 0, { chassis: m.chassis, weapon: m.weapon, plate: m.plate * PLATE_HP, way: m.way, parts: m.parts, paint: m.paint }, 0, 0) };
}
const idle = (u) => { u.cool = NEVER; return u; };
const gunReach = (u) => Math.trunc((WEAPONS[u.weapon].range * u.reach) / 100);


const TRY = {
  run({ b, u }) {
    order(b, u.cmd, { ids: [u.id], type: 'move', x: SPOT.x, y: SPOT.y - LANE - 40000 }); const gone = () => SPOT.y - u.y;
    return { done: () => gone() >= LANE, part: () => gone() / LANE };
  },
  hit({ b, m, plan, use }) {
    const w = WEAPONS[m.weapon]; const far = m.weapon === 'claws' ? CHASSIS[plan.foe].r + 8500 : Math.max((w.minRange || 0) + 9000, Math.trunc(w.range * 0.62));
    const foe = idle(add(b, 1, plan.foe, 0, -far));
    return { foe, done: () => !alive(foe), part: () => 1 - Math.max(0, foe.hp) / foe.maxHp, at: plan.skill ? 12 : -1, go: use };
  },
  stand({ b, u, m, plan }) {
    const from = CHASSIS[m.chassis].flies ? { chassis: 'prowler', weapon: 'lance' } : 'bastion'; const way = plan.behind ? 1 : -1;
    const foes = [0, -20000, 20000].map((dx, i) => { const e = add(b, 1, from, dx, way * 64000); e.cool = 8 + i * 13; return e; }); idle(u);
    return { foe: foes[0], done: () => !alive(u), part: () => 1 - Math.max(0, u.hp) / u.maxHp };
  },
  reach({ b, m, other, plan, use }) {
    const far = (x) => { const o = ground(x).u; return plan.skill ? PLANTED_REACH(o) : gunReach(o); }; const mine = far(m); const theirs = far(other);
    const foe = idle(add(b, 1, 'bastion', 0, -Math.trunc((mine + theirs) / 2))); foe.maxHp *= 40; foe.hp = foe.maxHp;
    return { foe, done: () => b.tick >= 9 * TICKS, read: () => mine / 1000, part: () => mine / Math.max(mine, theirs), at: plan.skill ? 1 : -1, go: use };
  },
  mend({ b, u }) {
    u.hp = Math.trunc(u.maxHp * 0.4); const from = u.hp; idle(u); const back = () => (u.hp - from) / u.maxHp;
    return { done: () => b.tick >= MENDS, read: () => Math.round(back() * 100), part: back };
  },
  
  again({ b, u, use }) {
    idle(u); let foe = null;
    if (u.chassis === 'prowler') foe = idle(add(b, 1, 'bastion', 0, -60000)); if (u.chassis === 'kestrel') { const f = idle(add(b, 0, 'trooper', 9000, -6000)); f.hp = Math.trunc(f.maxHp / 5); }
    use(); const to = u.ready; return { foe, done: () => b.tick >= to, part: () => b.tick / to };
  },
  lasts({ b, u, use }) { idle(u); use(); const to = u.until; return { done: () => !using(b, u), part: () => b.tick / to }; },
  sets({ b, u, use }) { idle(u); use(); const to = u.until; return { done: () => b.tick >= to, part: () => b.tick / to }; },
};


export function begin(m, plan, other = m) {
  const { b, u } = ground(m); const use = () => { if (ready(b, u)) order(b, u.cmd, { ids: [u.id], type: 'skill' }); };
  const { foe = null, done, part, read = () => b.tick / TICKS, at = -1, go } = TRY[plan.kind]({ b, u, m, plan, other, use });
  const away = () => { if (plan.behind) { u.fx = 0; u.fy = -1000; u.target = 0; } }; 
  const run = {
    b, u, foe, plan, done: false, value: Infinity, share: 0,
    step() {
      if (run.done) return;
      if (b.tick === at) go();
      away(); step(b); away();
      run.share = Math.max(0, Math.min(1, part())); if (done()) { run.done = true; run.value = read(); } else if (b.tick >= MOST) run.done = true;
    },
  };
  return run;
}


export function compare(was, now, plan) {
  const both = [[was, now], [now, was]].map(([m, o]) => { const r = begin(m, plan, o); while (!r.done) { r.step(); r.b.events.length = 0; } return r; });
  const [a, c] = both.map((r) => r.value);
  return { plan, values: [a, c], ticks: both.map((r) => r.b.tick), better: a === c ? 0 : (c > a) === MORE.has(plan.kind) ? 1 : -1 };
}
