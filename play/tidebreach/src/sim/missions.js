




import { sec, CHASSIS, SQUAD_SIZE, LANDING_R, BEACON_FULL } from './data.js';
import { NEVER, alive, enlist, place, land, order } from './battle.js';

const M = 1000;
const near = (a, b, r) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) <= r * r;
const point = ([x, y]) => ({ x: x * M, y: y * M });
const lamp = (x, y, side, more) => ({ x: x * M, y: y * M, side, ...more });
const T = 'trooper'; const P = 'prowler'; const B = 'bastion'; const L = 'longbow'; const K = 'kestrel'; const G = 'mauler';


const wave = (start, at, list, mind) => ({ start, at, list, mind, once: true });
const lampAt = (i) => ({ kind: 'beacon', i });










const TABLE = [
  {
    id: 'gullhome', name: 'Gullhome', province: 15, foe: 85, at: [210, 425],
    beacons: [lamp(210, 400, 0, { slow: 4 }), lamp(85, 440, 0), lamp(335, 440, 0), lamp(110, 230, 1), lamp(310, 230, 1)],
    steps: [{ goal: 'hold', beacon: 0, for: sec(300) }],
    squads: [
      { side: 0, start: 0, at: [100, 480], list: [T, T, T, P], mind: lampAt(1) },
      wave(20, [210, 170], [T, T, T, T], lampAt(0)), wave(60, [120, 190], [T, T, T, P, P], lampAt(0)), wave(110, [300, 190], [T, T, T, T, B], lampAt(0)),
      wave(160, [210, 170], [P, P, P, T, T, T], lampAt(0)), wave(205, [110, 200], [B, B, T, T, T, T], lampAt(0)), wave(245, [310, 200], [T, T, T, T, P, P, B, K], lampAt(0)),
    ],
    events: [{ when: { at: 100 }, do: { radio: 'middle' } }, { when: { at: 247 }, do: { last: true } }],
  },
  {
    id: 'brightwater', name: 'Brightwater', province: 7, foe: 90, at: [210, 510], ends: 660,
    beacons: [[75, 430], [345, 395], [195, 300], [85, 160], [330, 135]].map(([x, y]) => lamp(x, y, -1, { seen: false })),
    steps: [{ goal: 'light' }],
    squads: [
      { start: 0, once: true, at: [195, 270], list: [T, T, T, T, P, P], mind: { kind: 'guard', at: [195, 300], r: 110 } },
      { start: 0, once: true, at: [90, 130], list: [B, T, T, T, P, L], mind: { kind: 'guard', at: [85, 160], r: 120 } },
      { start: 0, once: true, at: [330, 110], list: [B, B, T, T, K, P], mind: { kind: 'guard', at: [330, 135], r: 120 } },
    ],
    events: [{ when: { n: 3 }, do: { radio: 'middle' } }],
  },
  {
    id: 'saltmarch', name: 'Saltmarch', province: 11, foe: 95, at: [210, 480], ends: 600, beacons: [], clear: [[120, 170], [210, 480]],
    steps: [{ goal: 'fetch', at: [120, 170], n: 6 }], spare: K,
    squads: [
      { start: 0, once: true, at: [120, 120], list: [T, T, T, T, P, B], mind: { kind: 'guard', at: [120, 150], r: 90 } },
      { start: 0, once: true, at: [300, 250], list: [T, T, T, P, P, P], mind: { kind: 'guard', at: [280, 260], r: 90 } },
      { key: 'grant', at: [330, 90], list: [K, P, P, T, T], mind: { kind: 'prey' } },
      { key: 'grant', once: true, at: [60, 80], list: [K, P, P], mind: { kind: 'prey' } },
    ],
    events: [{ when: { carried: 1 }, do: { radio: 'middle' } }, { when: { carried: 1, after: 14 }, do: { hunt: true, send: 'grant' } }],
  },
  {
    id: 'glassmile', name: 'Glass Mile', province: 9, foe: 100, at: [120, 500], ends: 780, beacons: [],
    clear: [[210, 420], [130, 380], [290, 380], [210, 310], [110, 270], [310, 270], [210, 200], [140, 140], [280, 140]],
    steps: [{ goal: 'break', tag: 'gun', n: 9 }],
    squads: [
      { start: 0, tag: 'gun', once: true, spots: [[210, 420], [130, 380], [290, 380], [210, 310], [110, 270], [310, 270], [210, 200], [140, 140], [280, 140]], list: Array(9).fill('nest'), mind: { kind: 'none' } },
      { side: 0, start: 0, at: [300, 510], list: [L, T, T], mind: { kind: 'tag', tag: 'gun' } },
      { start: 0, once: true, at: [210, 260], list: [T, T, T, T, P, P], mind: { kind: 'prey' } },
      { start: 90, once: true, at: [210, 100], list: [T, T, B, P, P, K], mind: { kind: 'prey' } },
    ],
    events: [{ when: { n: 4 }, do: { radio: 'middle' } }],
  },
  {
    id: 'ambershelf', name: 'Amber Shelf', province: 4, foe: 100, at: [170, 400], beacons: [], clear: [[80, 120], [110, 200], [150, 290], [180, 380], [200, 470], [210, 560], [330, 210], [340, 330]],
    steps: [{ goal: 'escort', tag: 'cart', n: 5, to: [210, 590], r: 40 }],
    squads: [
      { side: 0, start: 0, tag: 'cart', once: true, at: [80, 130], list: Array(8).fill('cart'), house: 1, mind: { kind: 'path', by: [[110, 200], [150, 290], [180, 380], [200, 470], [210, 592]] } },
      { side: 0, start: 0, at: [130, 190], list: [T, T, P, B], house: 1, mind: { kind: 'tag', tag: 'cart' } },
      { start: 0, once: true, spots: [[330, 210], [340, 330]], list: ['nest', 'nest'], mind: { kind: 'none' } },
      wave(10, [330, 150], [T, T, T, P, P], { kind: 'tag', tag: 'cart' }), wave(50, [370, 270], [T, T, T, B, P], { kind: 'tag', tag: 'cart' }), wave(90, [60, 60], [P, P, P, G, G], { kind: 'tag', tag: 'cart' }),
      wave(130, [380, 380], [T, T, T, T, B, L], { kind: 'tag', tag: 'cart' }), wave(170, [40, 300], [G, G, P, P, P], { kind: 'tag', tag: 'cart' }), wave(205, [380, 460], [K, K, T, T, T, B], { kind: 'tag', tag: 'cart' }),
    ],
    events: [{ when: { at: 95 }, do: { radio: 'middle' } }],
  },
  {
    id: 'kelpstair', name: 'Kelp Stair', province: 6, foe: 100, size: 4, at: [80, 560], closes: 0, ends: 600, dark: true, beacons: [], clear: [[320, 180], [200, 400]],
    steps: [{ goal: 'meet', tag: 'reyes', r: 32 }, { goal: 'out', tag: 'reyes', to: [210, 602], r: 42 }],
    squads: [
      { side: 0, start: 0, tag: 'reyes', once: true, at: [320, 180], list: [P], tough: 320, house: 1, mind: { kind: 'follow' } },
      { start: 0, once: true, at: [250, 330], list: [G, G], mind: { kind: 'guard', at: [250, 330], r: 75 } }, { start: 0, once: true, at: [110, 300], list: [G, G], mind: { kind: 'guard', at: [110, 300], r: 75 } },
      { key: 'scent', once: true, at: [330, 60], list: [G, G, G], mind: { kind: 'tag', tag: 'reyes' } }, { key: 'scent', once: true, at: [60, 200], list: [G, G], mind: { kind: 'tag', tag: 'reyes' } },
      { key: 'last', once: true, at: [390, 420], list: [G, G, G], mind: { kind: 'tag', tag: 'reyes' } },
    ],
    events: [{ when: { step: 1 }, do: { radio: 'middle' } }, { when: { step: 1, after: 6 }, do: { send: 'scent' } }, { when: { step: 1, after: 30 }, do: { send: 'last' } }],
  },
  {
    id: 'farlantern', name: 'Far Lantern', province: 17, foe: 88, at: [210, 500], beacons: [lamp(210, 450, 0, { slow: 7 }), lamp(95, 400, 0), lamp(325, 400, 0)], clear: [[210, 340]],
    steps: [{ goal: 'hold', beacon: 0, for: sec(600) }],
    squads: [
      { side: 0, start: 0, tag: 'wall', once: true, spots: [36, 94, 152, 210, 268, 326, 384].map((x) => [x, 330]), list: Array(7).fill('wall'), mind: { kind: 'none' } },
      { side: 0, start: 0, key: 'guard', at: [95, 440], list: [T, T, T, B, L], mind: lampAt(1) }, { side: 0, start: 0, at: [325, 440], list: [T, T, T, B, P], mind: lampAt(2) },
      ...[[8, 0, [T, T, T, T, P]], [60, 1, [T, T, T, P, P, B]], [115, 2, [T, T, T, T, B, B]], [165, 0, [G, G, G, P, P, T]], [215, 1, [T, T, T, B, B, L]], [270, 2, [K, K, P, P, T]],
        [345, 0, [T, T, T, B]], [400, 1, [G, G, G]], [450, 2, [T, T, T, B]], [505, 0, [K, K, P, P]], [555, 1, [B, B, T, T, T]],
      ].map(([s, i, list]) => wave(s, [[210, 130], [90, 150], [330, 150]][i], list, lampAt(0))),
      { key: 'wall', once: true, at: [60, 240], list: [B, T, T, P], mind: lampAt(1) }, { key: 'wall', once: true, at: [360, 240], list: [T, T, P, P], mind: lampAt(2) },
    ],
    events: [{ when: { n: sec(300) }, do: { wall: true, radio: 'middle', send: 'wall', leave: 'guard' } }, { when: { at: 557 }, do: { last: true } }],
  },
  {
    id: 'sunreef', name: 'Sunreef', province: 0, foe: 105, at: [210, 470], beacons: [], clear: [100, 160, 220, 280, 340, 400, 460, 520].map((y) => [210, y]),
    steps: [{ goal: 'topple', tag: 'leg', n: 4, near: 60 }],
    squads: [
      { start: 0, tag: 'leg', once: true, spots: [[192, 108], [228, 108], [192, 144], [228, 144]], list: Array(4).fill('leg'), mind: { kind: 'none' }, pace: 42, rate: 180 },
      { side: 0, start: 0, at: [100, 480], list: [T, T, P, P, B, L], house: 1, mind: { kind: 'tag', tag: 'leg' } },
      { side: 0, start: 0, at: [320, 480], list: [T, T, B, P], mind: { kind: 'tag', tag: 'leg' } },
      { start: 0, at: [110, 190], list: [T, T, T, T, P, P, B, L], spare: true, mind: { kind: 'guard', at: [130, 260], r: 120 } }, { start: 0, at: [310, 190], list: [T, T, T, T, P, P, B, K], spare: true, mind: { kind: 'guard', at: [290, 260], r: 120 } },
      { start: 30, at: [210, 60], list: [G, G, B, P, T, T], mind: { kind: 'prey' } },
    ],
    events: [{ when: { n: 2 }, do: { radio: 'middle', leave: 'spare' } }],
  },
  {
    id: 'whitewake', name: 'Whitewake', province: 1, foe: 100, at: [210, 470], beacons: [lamp(210, 200, 1, { slow: 4 }), lamp(95, 330, 1), lamp(325, 330, -1)],
    steps: [{ goal: 'take', beacon: 0 }, { goal: 'hold', beacon: 0, for: sec(150) }],
    squads: [
      { side: 0, start: 0, at: [95, 480], list: [T, T, T, P, P, B, B, K], house: 1, mind: lampAt(0) }, { side: 0, start: 0, at: [325, 480], list: [T, T, T, B, B, L, P, P], mind: lampAt(0) },
      { side: 0, key: 'keys', once: true, spots: [[210, 206]], list: [P], tough: 320, house: 1, mind: { kind: 'none' } },
      { key: 'first', start: 0, at: [210, 170], list: [T, T, T, T, B, B, L, P], mind: { kind: 'guard', at: [210, 200], r: 100 } }, { key: 'first', start: 0, at: [100, 280], list: [T, T, T, P, P, B], mind: lampAt(1) },
      ...[[10, 0, [T, T, T, P]], [36, 1, [G, G, P, P]], [64, 2, [T, T, T, B]], [92, 0, [K, K, P, P]], [118, 1, [T, T, B, B, L]]].map(([after, i, list]) => ({ key: `w${after}`, once: true, at: [[210, 45], [40, 90], [380, 90]][i], list, mind: lampAt(0) })),
    ],
    events: [{ when: { step: 1 }, do: { close: true, radio: 'middle', send: 'keys', hold: 'first' } }, ...[10, 36, 64, 92, 118].map((after) => ({ when: { step: 1, after }, do: { send: `w${after}` } }))],
  },
];
export const MISSIONS = TABLE.map((m) => ({ ...m, clear: (m.clear || []).map(point), size: m.size || SQUAD_SIZE }));
export const missionOf = (id) => MISSIONS.find((m) => m.id === id);


export function openMission(b, plan, squad, foe = 100) {
  b.ends = plan.ends ? sec(plan.ends) : NEVER;
  b.closes = plan.closes === undefined ? NEVER : sec(plan.closes);
  b.mission = { id: plan.id, step: 0, since: 0, count: 0, done: 0, carried: 0, crew: [], swept: SWEEP.map(() => 0), spare: plan.spare || '' };
  const crew = plan.steps.find((s) => s.goal === 'fetch');
  if (crew) b.mission.crew = Array.from({ length: crew.n }, (_, i) => ({ x: (crew.at[0] + ((i % 3) - 1) * 4) * M, y: (crew.at[1] + (i < 3 ? -2 : 3)) * M, by: 0, home: false }));
  const me = { id: 0, side: 0, n: 0, isPlayer: true, goal: -1, rally: null, thinkAt: 10, at: point(plan.at), mind: { kind: 'goal' } };
  b.commanders.push(me);
  squad.slice(0, plan.size).forEach((entry, slot) => land(b, enlist(b, me, entry, slot), true));
  plan.squads.forEach((s, i) => {
    const side = s.side ?? 1;
    const cmd = { id: b.commanders.length, side, n: 0, isPlayer: false, goal: -1, rally: null, thinkAt: 12 + i * 5, at: point(s.at || s.spots[0]), once: !!s.once, comes: side === 1, spare: !!s.spare, key: s.key || '', mind: s.mind, pace: s.pace || 0 };
    b.commanders.push(cmd);
    s.list.forEach((entry, slot) => {
      const u = enlist(b, cmd, entry, slot, side === 1 ? Math.trunc((plan.foe * foe) / 100) : 100);
      if (s.tough) u.maxHp = Math.trunc((u.maxHp * s.tough) / 100);
      if (s.rate) u.pace = s.rate;
      if (s.tag) u.tag = s.tag;
      if (s.house !== undefined) u.house = s.house;
      if (s.spots) u.spot = point(s.spots[slot]);
      if (s.start === 0) { land(b, u, true); return; }
      place(b, u, cmd.at.x, cmd.at.y);
      u.state = 'aboard';
      u.returnAt = s.start ? sec(s.start) : NEVER;
    });
  });
}


const tagged = (b, tag) => b.units.filter((u) => u.tag === tag);
const fallen = (b, tag) => tagged(b, tag).filter((u) => u.state === 'lost').length;
const TAKES = 22 * M; 
const TAKE_EVERY = sec(2);
const room = (u) => (u.chassis === 'kestrel' ? 2 : 1);
export const aboard = (b, u) => (b.mission?.crew.length ? b.mission.crew.filter((c) => c.by === u.id).length : 0);

const SWEEP = [[105, 430], [315, 400], [200, 320], [315, 250], [105, 190], [315, 150]].map(point);


const GOALS = {
  hold: {
    work(b, s) { if (b.beacons[s.beacon].side === 0) b.mission.count += 1; },
    at: (b, s) => [b.beacons[s.beacon]],
    tell: (b, s) => ({ n: b.mission.count, of: s.for, left: Math.max(0, s.for - b.mission.count) }),
    lost: (b, s) => b.beacons[s.beacon].side === 1,
  },
  take: { at: (b, s) => [b.beacons[s.beacon]], tell: (b, s) => ({ n: Number(b.beacons[s.beacon].side === 0), of: 1 }) },
  light: {
    work(b, s, field) {
      const eyes = field.filter((u) => u.side === 0);
      for (const k of b.beacons) {
        if (!k.seen) k.seen = eyes.some((u) => near(u, k, CHASSIS[u.chassis].sight));
        if (k.side === 0 && !k.lock) { k.lock = true; k.hold = BEACON_FULL; }
      }
      if (b.tick % 10 === 0) SWEEP.forEach((p, i) => { if (!b.mission.swept[i] && eyes.some((u) => near(u, p, 60 * M))) b.mission.swept[i] = 1; });
    },
    at(b) { const known = b.beacons.filter((k) => k.seen && !k.lock); return known.length ? known : SWEEP.filter((_, i) => !b.mission.swept[i]); },
    tell: (b) => ({ n: b.beacons.filter((k) => k.lock).length, of: b.beacons.length }),
  },
  fetch: {
    work(b, s, field) {
      const m = b.mission; const home = b.landing[0];
      for (const c of m.crew) {
        if (!c.by) continue;
        const u = b.units[c.by - 1];
        if (u.state === 'aboard' || (alive(u) && near(u, home, LANDING_R))) { c.by = 0; c.home = true; } else { c.x = u.x; c.y = u.y; if (!alive(u)) c.by = 0; }
      }
      if (b.tick % TAKE_EVERY) return;
      for (const u of field) {
        if (u.cmd !== 0 || aboard(b, u) >= room(u)) continue;
        const c = m.crew.find((o) => !o.by && !o.home && near(o, u, TAKES));
        if (c) { c.by = u.id; m.carried += 1; b.events.push({ kind: 'crew', id: u.id, x: u.x, y: u.y }); }
      }
    },
    at(b) { const lie = b.mission.crew.filter((c) => !c.by && !c.home); return lie.length ? lie.filter((c, i) => lie.findIndex((o) => near(o, c, 15 * M)) === i) : [b.landing[0]]; },
    tell: (b, s) => ({ n: b.mission.crew.filter((c) => c.home).length, of: s.n }),
  },
  break: { at: (b, s) => tagged(b, s.tag).filter(alive), tell: (b, s) => ({ n: fallen(b, s.tag), of: s.n }) },
  topple: { at: (b, s) => tagged(b, s.tag).filter(alive), tell: (b, s) => ({ n: fallen(b, s.tag), of: s.n }), lost: (b, s) => tagged(b, s.tag).some((u) => alive(u) && u.y > b.landing[0].y - s.near * M) },
  escort: {
    work(b, s) { for (const u of tagged(b, s.tag)) if (alive(u) && near(u, point(s.to), s.r * M)) { u.state = 'aboard'; u.returnAt = NEVER; u.safe = 1; } },
    at: (b, s) => tagged(b, s.tag).filter(alive).slice(0, 1),
    tell: (b, s) => ({ n: tagged(b, s.tag).filter((u) => u.safe).length, of: tagged(b, s.tag).length, need: s.n }),
    won: (b, s) => !tagged(b, s.tag).some(alive),
    lost: (b, s) => tagged(b, s.tag).length - fallen(b, s.tag) < s.n,
  },
  meet: { at: (b, s) => tagged(b, s.tag), tell: (b, s) => ({ n: Number(tagged(b, s.tag).some((v) => b.units.some((u) => u.cmd === 0 && alive(u) && near(u, v, s.r * M)))), of: 1 }), lost: (b, s) => fallen(b, s.tag) > 0 },
  out: { at: (b, s) => [point(s.to)], tell: (b, s) => ({ n: Number(tagged(b, s.tag).some((v) => near(v, point(s.to), s.r * M))), of: 1 }), lost: (b, s) => fallen(b, s.tag) > 0 },
};
const stepOf = (b) => missionOf(b.mission.id).steps[b.mission.step];

export function tell(b) { const s = stepOf(b); const t = GOALS[s.goal].tell(b, s); return { goal: s.goal, ...t, left: t.left ?? (b.ends < NEVER ? Math.max(0, b.ends - b.tick) : 0) }; }

export const spots = (b) => { const s = stepOf(b); return GOALS[s.goal].at(b, s); };

export function useful(b, u) {
  if (aboard(b, u)) return { ...b.landing[0], home: true };
  return spots(b).reduce((best, p) => (!best || (p.x - u.x) ** 2 + (p.y - u.y) ** 2 < (best.x - u.x) ** 2 + (best.y - u.y) ** 2 ? p : best), null);
}

export function spared(b, e) { return !!b.mission && ((b.mission.spare === e.chassis && e.side === 0) || !!b.commanders[e.cmd].left); }

const DO = {
  radio(b, part) { b.events.push({ kind: 'radio', part }); },
  
  last(b) { b.events.push({ kind: 'last' }); },
  send(b, key) { for (const u of b.units) if (b.commanders[u.cmd].key === key) u.returnAt = b.tick + 1; },
  
  hold(b, key) { for (const c of b.commanders) if (c.key === key) c.once = true; for (const u of b.units) if (b.commanders[u.cmd].key === key && !alive(u)) u.returnAt = NEVER; },
  close(b) { b.closes = b.tick + 1; },
  hunt(b) { b.mission.spare = ''; },
  wall(b) { for (const u of tagged(b, 'wall')) if (alive(u)) { u.state = 'lost'; u.returnAt = NEVER; b.events.push({ kind: 'down', id: u.id, by: 0, x: u.x, y: u.y, side: u.side, chassis: u.chassis }); } },
  
  leave(b, who) {
    for (const c of b.commanders) {
      const list = b.units.filter((u) => u.cmd === c.id);
      if (who === 'spare' ? !c.spare || list.filter((u) => u.lost).length * 2 > list.length : c.key !== who) continue;
      c.left = true; c.once = true; c.mind = { kind: 'leave' };
      for (const u of list) if (!alive(u)) u.returnAt = NEVER; else { u.target = 0; u.focus = 0; }
    }
  },
};
function due(b, w) {
  const m = b.mission;
  if (w.at !== undefined) return b.tick >= sec(w.at);
  if (w.step !== undefined) return m.step >= w.step && b.tick >= m.since + sec(w.after || 0);
  if (w.carried !== undefined) { if (m.carried < w.carried) return false; m.since = m.since || b.tick; return b.tick >= m.since + sec(w.after || 0); }
  return tell(b).n >= w.n;
}


export function runMission(b, field) {
  const m = b.mission; const plan = missionOf(m.id); const s = stepOf(b); const g = GOALS[s.goal];
  g.work?.(b, s, field);
  const t = tell(b); const held = [0, 1].map((side) => b.beacons.filter((k) => k.side === side).length);
  const done = g.won ? g.won(b, s) : t.n >= t.of;
  const rout = b.tick >= b.closes && !b.units.some((u) => u.cmd === 0 && alive(u));
  if (g.lost?.(b, s)) b.over = { side: 1, why: 'goal', held };
  else if (done && m.step === plan.steps.length - 1) b.over = { side: 0, why: 'goal', held };
  else if (rout) b.over = { side: 1, why: 'rout', held };
  else if (b.tick >= b.ends) b.over = { side: 1, why: 'time', held };
  if (b.over) return;
  if (done) { m.step += 1; m.count = 0; m.since = b.tick; }
  plan.events.forEach((e, i) => { if (!(m.done & (1 << i)) && due(b, e.when)) { m.done |= 1 << i; for (const [k, v] of Object.entries(e.do)) DO[k](b, v); } });
  
  for (const c of b.commanders) if (c.pace) { const legs = field.filter((u) => u.cmd === c.id && alive(u)); for (const u of legs) { u.y = u.wasY + Math.trunc((c.pace * (4 + legs.length)) / 8); u.gy = u.y; } }
  
  for (const u of field) if (b.commanders[u.cmd].left && alive(u) && (u.side ? u.y < 22 * M : u.y > 618 * M)) { u.state = 'aboard'; u.returnAt = NEVER; }
}


const FOE = (b, side) => b.units.filter((u) => u.side !== side && alive(u) && u.chassis !== 'wall' && !spared(b, u));
const nearest = (at, list) => list.reduce((best, u) => (!best || (u.x - at.x) ** 2 + (u.y - at.y) ** 2 < (best.x - at.x) ** 2 + (best.y - at.y) ** 2 ? u : best), null);
const MINDS = {
  beacon: (b, cmd, at) => b.beacons[cmd.mind.i],
  tag: (b, cmd, at) => nearest(at, tagged(b, cmd.mind.tag).filter(alive)) || nearest(at, FOE(b, cmd.side)),
  prey: (b, cmd, at) => nearest(at, FOE(b, cmd.side)),
  guard(b, cmd) { const home = point(cmd.mind.at); return nearest(home, FOE(b, cmd.side).filter((u) => near(u, home, cmd.mind.r * M))) || home; },
};

function follow(b, squad) {
  if (!b.mission.step) return null;
  const with1 = nearest(squad[0], b.units.filter((u) => u.cmd === 0 && alive(u)));
  return with1 && near(with1, squad[0], 50 * M) ? spots(b)[0] : with1;
}

export function lead(b, cmd, squad) {
  const { kind } = cmd.mind; const give = (list, type, p, slack) => { const ids = list.filter((u) => u.order !== type || !near({ x: u.gx, y: u.gy }, p, slack)).map((u) => u.id); if (ids.length) order(b, cmd.id, { ids, type, x: p.x, y: p.y }); };
  if (kind === 'none') return;
  if (kind === 'goal') { 
    const to = new Map();
    for (const u of squad) { const p = useful(b, u); if (!p) continue; const key = `${p.x} ${p.y}`; if (!to.has(key)) to.set(key, [p, []]); to.get(key)[1].push(u); }
    for (const [p, list] of to.values()) if (p.home) give(list, 'move', p, 30 * M); else give(list, 'go', p, 45 * M);
    return;
  }
  if (kind === 'leave') { for (const u of squad) if (u.order !== 'move') order(b, cmd.id, { ids: [u.id], type: 'move', x: u.x, y: (cmd.side ? 14 : 626) * M }); return; }
  if (kind === 'path') {
    const stops = cmd.mind.by.map(point); const lead1 = Math.max(...squad.map((u) => u.y));
    give(squad, 'move', stops.find((p) => p.y > lead1 + 12 * M) || stops[stops.length - 1], 40 * M);
    return;
  }
  const at = { x: Math.trunc(squad.reduce((s, u) => s + u.x, 0) / squad.length), y: Math.trunc(squad.reduce((s, u) => s + u.y, 0) / squad.length) };
  const p = kind === 'follow' ? follow(b, squad) : MINDS[kind](b, cmd, at);
  if (p) give(squad, kind === 'follow' ? 'move' : 'go', p, 45 * M);
}
