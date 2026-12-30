
import { BEDS, SHIFT, TALE } from './moon.js';
import { EMBER, FLOOR, box, clamp, grey, mix } from './grey.js';
import { BEHIND, SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, VIOLET, WARM } from './ink.js';

const { plate, FAR, NEAR, STEP } = land('moon');
const SEA = '#060c2c', WAVE = '#1d2f74', PLANK = '#6a5138', LOG = '#4a3828', MAST = '#7a5f42', WATER = FLOOR + 40, LAND = BEDS.first + BEDS.apart * BEDS.kinds.length - 100, PANE = FLOOR - 344, AIR = FLOOR - 262, ROW = FLOOR - 346, MASTAT = TALE.raft[0] + 330;
export const BOX = { 'moon-shift': box(SHIFT.end), 'moon-beds': box(BEDS.end), 'moon-story': box(TALE.end) };
export const PAINTED = { 'moon-story': 'moon-story.webp' };

const sea = (end, a, more, o) => plate(end, () => FLOOR + 30, (g, r, p, when) => { if (when === 'back') return; r(SEA, -320, FLOOR - 170, end + 640, 1100); for (let n = 0; n < 26; n++) r(WAVE, -300 + (n * 733) % (end + 500), FLOOR - 150 + 14 * n, 90 + 50 * (n % 3), 2); r(STEP, a, FLOOR, end + 400 - a, 26); r(NEAR, a, FLOOR + 26, end + 400 - a, 900); more?.(g, r, p); }, o);

const raft = (g, r, p) => {
  const [a, b] = [TALE.raft[0] - 70, TALE.raft[1] + 44], m = MASTAT; r(MAST, m - 9, FLOOR - 312, 18, 312); r(MAST, m - 118, FLOOR - 296, 236, 11); p('#7f8cc0', [[m - 110, FLOOR - 286], [m - 84, FLOOR - 262], [m - 50, FLOOR - 274], [m - 16, FLOOR - 258], [m + 20, FLOOR - 274], [m + 58, FLOOR - 260], [m + 110, FLOOR - 286]]); for (const x of [a + 6, b - 6]) p(MAST, [[x - 2, FLOOR], [x + 2, FLOOR], [m + 3, FLOOR - 306], [m - 3, FLOOR - 306]]);
  for (let x = a + 24; x < b; x += 58) { const l = Array.from({ length: 25 }, (_, i) => [x + 27 * Math.cos(i * Math.PI / 12), FLOOR + 38 + 23 * Math.sin(i * Math.PI / 12)]); p(LOG, l); p('#8a6c4a', l.map(([u, v]) => [x + (u - x) * .55, FLOOR + 38 + (v - FLOOR - 38) * .55])); } r(PLANK, a, FLOOR, b - a, 22); for (let x = a; x < b; x += 46) r(LOG, x, FLOOR, 4, 22); r('#8f7150', a, FLOOR, b - a, 4);
};
export const PLATE = {
  'moon-shift': plate(SHIFT.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; for (const x of HERS) { r(FAR, x - 66, FLOOR - 460, 132, 460); p(NEAR, [[x - 76, FLOOR - 460], [x, FLOOR - 530], [x + 76, FLOOR - 460]]); }
    for (const { doors, gate } of SHIFT.rounds) { doors.forEach((x, i) => { const h = 430 + 30 * (i % 3); r(i % 2 ? FAR : NEAR, x - 94, FLOOR - h, 188, h); p(i % 2 ? NEAR : FAR, [[x - 104, FLOOR - h], [x, FLOOR - h - 90], [x + 104, FLOOR - h]]); }); r(STEP, gate - 70, FLOOR - 300, 18, 300); r(STEP, gate + 52, FLOOR - 300, 18, 300); r(STEP, gate - 70, FLOOR - 318, 140, 18); }
  }),
  'moon-beds': sea(BEDS.end, LAND, null, { bare: true }), 'moon-story': sea(TALE.end, TALE.raft[1] + 60, raft),
};

const THING = { key: ['key', 1.1, 0], fir: ['fir', .3, 48], leaf: ['leaf', .95, 40], limb: ['arm', .75, -38, 'teeth'], coat: ['coat', .72, -42], wolf: ['wolfhead', .95, 0], gate: ['gate', .52, 42], crown: ['crown', 1, 0], ship: ['ship', 1, 0] };
const thing = (k, n, x, y, o = {}) => { const [shape, s, dy, ...a] = THING[n], q = (o.k || 1); k.show(shape, x, y + dy * q, { ...o, k: s * q }, ...a); };
const nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), HERS = [...SHIFT.rounds.map(r => r.doors[0] - 168), SHIFT.rounds.at(-1).gate + 130];

const water = ({ rect, time, him }) => { for (let n = 0; n < 26; n++) { const x = him.x - 900 + (((n * 271 + time * (6 + n % 5) - him.x) % 1800) + 1800) % 1800, y = FLOOR - 150 + (n * 37) % 300; rect(n % 3 ? CYAN : PALE, x, y, 30 + 24 * (n % 4), 2, .12 + .1 * Math.sin(time * .9 + n * 2)); } };

export const LOOK = {
  'moon-shift': grey({
    who: { NEIGHBOUR: ({ him }) => [nearest(HERS, him.x), PANE - 20] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k;
      SHIFT.rounds.forEach((r, i) => {
        const now = i === room.round, over = i < room.round, open = k.room['g' + i] = mix(k.room['g' + i] || 0, over ? 1 : 0, .05);
        for (const d of r.doors) {
          if (Math.abs(d - him.x) > 1100) continue; const warm = d === r.warm, shut = over ? !warm : now ? room.shut.has(d) : warm, a = k.room['d' + d] = mix(k.room['d' + d] || 0, shut ? 1 : 0, .25), f = .5 + .5 * Math.sin(time * 5 + d);
          show('furnace', d, FLOOR); if (a < .95) { show('fire', d, FLOOR, { k: .95 + .05 * f, alpha: 1 - a }); glow(d, FLOOR - 60, 110, 90, EMBER, (.42 + .08 * f) * (1 - a)); glow(d, FLOOR + 8, 130, 22, EMBER, .3 * (1 - a)); }
          if (a > .05) show('lidded', d, FLOOR - 60 * (1 - a), { alpha: a }); show('pane', d, PANE, { alpha: .35 + .65 * (1 - a) }, a < .5 ? GOLD : GREY); glow(d, PANE, 60, 66, WARM, .4 * (1 - a) + .02);
          if (warm) { const y = FLOOR - 206; show('loaf', d, y, { k: 1.7 }); glow(d, y, 90, 50, a < .5 ? GREEN : GOLD, .45 + .1 * k.beat(2)); if (a < .5) for (let n = 0; n < 4; n++) { const t = (time * .4 + n / 4) % 1; show('puff', d - 24 + 16 * n, y - 20 - 60 * t, { k: .4 + .5 * t, alpha: .7 * (1 - t) }); } rect(a < .5 ? GREEN : GOLD, d - 60, FLOOR + 6, 120, 5, now ? .85 : .2); }      
        }
        show('gate', r.gate, FLOOR - 190 * open, { alpha: 1 - open });
        const men = now ? room.men : over ? room.asleep.get(i).map(x => ({ x, down: true })) : r.men.map(([x, way]) => ({ x, way }));
        for (const [j, m] of men.entries()) { if (m.down) { if (!k.folk.lay('asleep', m.x - 10, FLOOR - 6, { id: `down${i}-${j}` })) show('man', m.x + 80, FLOOR - 12 - BEHIND, { k: SMALL, turn: -1.5 }, 'stand', GREY); const t = (time * .35) % 1; glow(m.x - 100, FLOOR - 50 - 50 * t, 16 + 20 * t, 16 + 20 * t, PALE, .3 * (1 - t)); continue; } const lamp = k.by(m.x, FLOOR, m.x + 44 * (m.way || 1), FLOOR - 84); k.stand('man', m.x, FLOOR, { id: `${i}-${j}`, look: m.way || 1, who: 'tired', turn: (.09 + .04 * Math.sin(time * 2)) * (m.way || 1) }, 'stand', CYAN); show('lamp', ...lamp, { k: .9 * SMALL }); glow(...lamp, 50, 50, GOLD, .4); if (m.at !== null && m.at !== undefined) glow(m.at, FLOOR - 60, 70, 60, EMBER, .5 * m.t / SHIFT.opens); }
      });
      const w = nearest(HERS, him.x); show('pane', w, PANE, { k: 1.25 }, WARM); glow(w, PANE, 80, 80, WARM, .2); if (!k.folk.lay('neighbour', w, PANE + 146, { id: 'pane', sill: PANE + 48, within: [w - 36, w + 36], k: .92 / SMALL, says: k.says('NEIGHBOUR') })) show('man', w, PANE + 48, { k: .8 }, 'bust', WARM);
      for (let n = 0; n < 7; n++) { const t = (time * .09 + n * .37) % 1, x = him.x - 700 + (n * 233) % 1400; show('puff', x + 30 * t, FLOOR - 300 - 260 * t, { k: .5 + t, alpha: .2 * Math.sin(Math.PI * t) }); }
    },
  }),

  'moon-beds': grey({
    foot: (x, room) => FLOOR + (room.kind ? 24 * clamp(room.sink) : 0),
    who: { SLEEPER: ({ room }) => [room.mid - 66, FLOOR - 14] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, sink = clamp(room.sink), last = BEDS.kinds.length; show('moon', him.x + 120, FLOOR - 372); glow(him.x + 120, FLOOR - 372, 150, 150, PALE, .16); water(k);
      const lie = (n, x, y, o = {}, c = n % 2 ? VIOLET : CYAN) => { const b = 5 * k.beat(n), t = .02 * k.beat(n + 2); show('bed', x, y + (o.firm ? 0 : b), { k: 1, turn: o.firm ? 0 : t, ...o }, c); };
      for (let n = 0; n < 7; n++) { const x = him.x - 800 + (((n * 277 + time * 7 - him.x) % 1600) + 1600) % 1600; lie(n, x, FLOOR - 118 + 14 * (n % 3), { k: .34, alpha: .5 }); }      
      for (let n = Math.max(0, room.on - 1); n <= Math.min(last, room.on + 2); n++) {
        const X = BEDS.first + BEDS.apart * n, d = room.drift; if (n === last) { lie(n, X, FLOOR, { firm: true }); continue; } if (n === room.on) { lie(n, X, FLOOR + 24 * sink, { firm: true }); show('bell', X + 84, FLOOR - 74 + 24 * sink, { turn: room.rung && room.t < .6 && !room.near ? .5 * Math.sin(time * 22) : .05 * k.beat(1) }); glow(X + 84, FLOOR - 70, 44, 44, GOLD, room.rung < room.needs ? .4 + .15 * k.beat(3) : .1); continue; }
        if (n !== room.on + 1) { lie(n, X + (n < room.on ? -70 : 220), FLOOR + (n < room.on ? 30 : -40), { alpha: .55, k: .85 }); continue; }
      }
      if (room.on < last && room.on + 1 <= last) { const X = BEDS.first + BEDS.apart * (room.on + 1), d = room.drift, pass = room.kind === 'pass', off = 1 - d; if (room.on + 1 < last || d) lie(room.on + 1, X + (pass ? 60 * off : 190 * Math.abs(off)), FLOOR + (pass ? -90 * off : -30 * Math.abs(off)), { k: 1 - .25 * Math.max(0, off), alpha: 1 - .5 * Math.abs(off) }); if (room.near) { glow(X - 124, FLOOR + 8, 90, 26, GREEN, .8); rect(GREEN, X - 142, FLOOR - 3, 40, 5, .9); glow(X, FLOOR + 6, 130, 24, GREEN, .35); } }
      for (let m = 0; m < room.needs && room.kind; m++) glow(room.mid + 72 + 24 * m, FLOOR - 116, 12, 12, m < room.rung ? GREEN : GOLD, m < room.rung ? .95 : .45);      
      if (sink) rect('#000814', him.x - 1600, -600, 3200, 2400, .55 * sink); glow(BEDS.end - 40, FLOOR - 110, 130, 170, WARM, room.kind ? .1 : .4);
    },
  }),

  'moon-story': grey({
    at: () => AIR,
    who: { SLEEPER: () => [TALE.raft[0] + 60, FLOOR - 20] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, [a, b] = TALE.raft, mid = (a + b) / 2; glow(him.x + 40, FLOOR - 470, 150, 150, PALE, .14); water(k);
      for (let n = 0; n < 9; n++) { const s = n % 2 ? 1 : -1, near = clamp(room.row.length / 7), x = mid + s * (330 + 90 * (n >> 1) - 60 * near) + 8 * k.beat(n); show('bed', x, FLOOR - 96 + 22 * (n % 4) + 4 * k.beat(n + 3), { k: .42, turn: .05 * k.beat(n), alpha: .7 }, n % 3 ? VIOLET : CYAN); }      
      show('bed', a + 14, FLOOR - 30, { k: .7 }, VIOLET); show('lamp', MASTAT + 100, FLOOR - 250, { k: 1.3, turn: .12 * k.beat(1) }); glow(MASTAT + 100, FLOOR - 250, 120, 110, GOLD, .34); glow(mid, FLOOR + 4, 260, 20, WARM, .22); for (let n = 0; n < 5; n++) rect(PALE, a - 90 + 130 * n + 10 * k.beat(n), FLOOR + 62 + 5 * (n % 2), 84, 3, .4);
      for (const d of room.drifts) { const edge = clamp((TALE.span / 2 - Math.abs(d.x - mid)) / 90), y = AIR + 7 * Math.sin(time * 1.4 + d.x * .01), hand = Math.abs(d.x - him.x) < 90; thing(k, d.name, d.x, y, { alpha: edge }); glow(d.x, y, 70, 62, hand ? GREEN : PALE, edge * (hand ? .34 : .16)); for (const o of [44, 62]) rect(PALE, d.x - d.m * o - 7, y + 40, 14, 2, .5 * edge); }
      const t = room.taken; if (t && room.age - t.t < .8) { const u = (room.age - t.t) / .8, i = room.row.length - 1; thing(k, t.name, mix(t.x, slot(him.x, i), u), mix(AIR, ROW, u), { k: 1 - .55 * u }); }
      for (let i = 0; i < 7; i++) { const x = slot(him.x, i), n = room.row[i], next = i === room.row.length; if (n && !(t && i === room.row.length - 1 && room.age - t.t < .8)) thing(k, n, x, ROW, { k: .45 }); glow(x, ROW, 24, 24, n ? GOLD : next ? GREEN : GREY, n ? .22 : next ? .4 + .15 * k.beat(0) : .12); rect(n ? GOLD : next ? GREEN : GREY, x - 18, ROW + 21, 36, 3, .7); }      
      show('ladder', TALE.end - 20, FLOOR); glow(TALE.end - 30, FLOOR - 110, 130, 170, WARM, room.now ? .08 : .4);
    },
  }),
};
const slot = (mid, i) => mid - 144 + 48 * i;
