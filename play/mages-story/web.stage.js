
import { LIFT, LURE, ROAD } from './web.js';
import { FLOOR, box, clamp, grey, mix } from './grey.js';
import { SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, PALE, VIOLET, WARM } from './ink.js';

const { plate, FAR, NEAR, STEP, MASS, EDGE } = land('web');
const UP = LIFT.storey, TOP = 7, high = n => FLOOR - n * UP, DECKS = Object.values(LIFT.decks), HANG = FLOOR - 238, lane = l => FLOOR + 13 + 26 * l;
export const BOX = { 'web-road': box(ROAD.end), 'web-lift': box(LIFT.end, high(TOP) - 500, 1623 + TOP * UP), 'web-lure': box(LURE.end) };
export const PAINTED = { 'web-lure': 'web-lure.webp' };
export const PLATE = {
  'web-road': plate(ROAD.end, undefined, (g, r, p, when) => { if (when === 'back') for (let x = -260, n = 0; x < ROAD.end + 300; x += 330 + (n * 53) % 120, n++) { const w = 210, h = 250 + (n * 37) % 90; r(FAR, x, FLOOR - h, w, h); p(FAR, [[x - 20, FLOOR - h], [x + w / 2, FLOOR - h - 90], [x + w + 20, FLOOR - h]]); r(NEAR, x + 70, FLOOR - 150, 62, 150); } }),
  'web-lift': plate(LIFT.end, undefined, (g, r, p, when) => {
    if (when === 'back') { for (const [a, b, n] of [[20, 1100, 4], [1300, 2280, 6], [2340, 3340, TOP]]) for (const x of [a, b]) r(NEAR, x - 14, high(n) - 330, 28, n * UP + 340);
      for (const { n, a, b } of DECKS) for (let x = a + 110, i = n; x < b - 60; x += 410, i++) { const y = high(n), w = 54 + 14 * (i % 3), h = 150 + 34 * (i * 2 % 3); r(MASS, x - w - 16, y - 16, 2 * w + 32, 16); r(MASS, x - w - 16, y - h - 16, 2 * w + 32, 16); r(MASS, x - 9, y - h - 44, 18, 30); p(MASS, [[x - w * .7, y - 14], [x - w, y - h / 2], [x - w * .7, y - h], [x + w * .7, y - h], [x + w, y - h / 2], [x + w * .7, y - 14]]); for (let q = 0; q < 6; q++) r(EDGE, x - w * .74, y - 34 - q * (h - 50) / 5, w * 1.48, 3); }      
      r(EDGE, LIFT.end - 96, high(TOP) - 236, 132, 236); r(MASS, LIFT.end - 86, high(TOP) - 226, 112, 226); return;
    }
    for (const { n, a, b } of DECKS) if (n) { r(STEP, a - 44, high(n), b - a + 88, 9); r(NEAR, a - 44, high(n) + 9, b - a + 88, 12); }
  }, { rise: TOP * UP }),
  'web-lure': plate(LURE.end),
};


const steps = ({ foot, path }) => {
  const o = [], gap = foot === 'hop' ? 74 : 46; let left = 20, m = 1;
  for (let i = 1; i < path.length; i++) { const [ax, al] = path[i - 1], [bx, bl] = path[i], a = [ax, lane(al)], b = [bx, lane(bl)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(a[1] - b[1], a[0] - b[0]); for (; left < l; left += gap, m = -m) { const k = left / l, side = foot === 'hop' ? 0 : 7 * m; o.push([mix(a[0], b[0], k) - side * Math.sin(t), mix(a[1], b[1], k) + side * Math.cos(t), t]); } left -= l; }
  return o;
};
const nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), LADDERS = [210, 1290, 1720, 2900, 3290, 4720, 4960, 6400], ladder = x => nearest(LADDERS, x);
const LAMPS = Array.from({ length: Math.ceil((ROAD.end + 400) / 230) }, (_, n) => -200 + 230 * n + (n * 47) % 60);
export const LOOK = {
  'web-road': grey({
    who: { MOTHER: ({ him }) => [ladder(him.x), FLOOR - 270] },
    draw(k) {
      const { room, him, show, glow, rect, time } = k, all = k.room.prints ||= ROAD.rounds.map(r => r.trails.map(steps));
      for (const [n, x] of LAMPS.entries()) { const y = FLOOR - 372 + 26 * Math.sin(n * 1.7), a = .05 * k.beat(n); rect(PALE, x - .8, y - 700, 1.6, 674, .22); show('lamp', x, y, { turn: a }); glow(x, y, 130, 110, GOLD, .16 + .03 * k.beat(n)); for (let m = 0; m < 2; m++) { const t = time * (1.1 + .3 * m) + n * 2 + m * 3; show('mote', x + 34 * Math.cos(t), y + 20 * Math.sin(t * 1.7), { k: .9 }); } }
      rect(PALE, him.x - 900, HANG - 21, 1800, 2.2, .4);      
      ROAD.rounds.forEach((r, i) => {
        const open = k.room['g' + i] = mix(k.room['g' + i] || 0, room.round > i ? 1 : 0, .05); show('gate', r.gate, FLOOR - 190 * open, { alpha: 1 - open });
        for (const x of r.coats) { const named = room.named.includes(x); show('coat', x, HANG, { turn: .03 * k.beat(x) }, named ? WARM : CYAN); if (named) { show('tag', x + 6, HANG + 46, { k: .8 }); glow(x, HANG + 60, 80, 90, GOLD, .22); } }
        r.trails.forEach((t, j) => { for (const [x, y, turn] of all[i][j]) { const a = clamp((ROAD.sees - Math.abs(x - him.x)) / 70); if (a > 0) show(t.then && x > r.traded ? t.then : t.foot, x, y, { turn, alpha: a, k: .85 }); } });
        if (r.traded && Math.abs(r.traded - him.x) < 700) { const X = r.traded, y = lane(1.3); show('beam', X, FLOOR - 16, { k: .62 }); glow(X, y, 90, 30, WARM, .3 + .06 * k.beat(1)); for (const m of [-1, 1]) for (const [f, o] of [['shoe', -1], ['bare', 1]]) show(f, X + 40 * o + 11 * m, y - 4, { turn: 1.57, k: .8 }); for (const m of [-1, 1]) show('point', X + 9 * m, y - 2, { k: .5 }, m, PALE); }      
        if (i === room.round) for (const j of room.loose) { if (room.tag && j === room.which) continue; const [x, l] = r.trails[j].path[0], y = lane(l); show('tag', x, y, { k: 1.3 }); glow(x, y, 70, 34, PALE, (room.tag ? .2 : .4) + .12 * k.beat(j)); }
      });
      if (room.flown && room.age - room.flown.t < 1.1) { const { from, to, t } = room.flown, u = clamp((room.age - t) / 1.1), x = mix(from, to, u), y = mix(FLOOR, HANG + 46, u) - 120 * Math.sin(Math.PI * u); show('tag', x, y, { k: 1.1, turn: 4 * u }); glow(x, y, 60, 50, WARM, .5); }      
      if (room.tag && !him.away) { const y = FLOOR - 262 + 3 * k.beat(1); show('tag', him.x - 26, y, { k: 1.1 }); const t = room.now.trails[room.which]; show(t.then && him.x > room.now.traded ? t.then : t.foot, him.x + 22, y, {}); glow(him.x, y, 76, 34, WARM, .25); }      
      const m = ladder(him.x); if (!k.folk.thing('ladder', ...k.by(m, FLOOR), { k: SMALL })) show('ladder', ...k.by(m, FLOOR), { k: SMALL }); k.stand('man', m, FLOOR - 67, { ground: false, turn: .015 * k.beat(2), who: 'mother', says: k.says('MOTHER') }, 'stand', CYAN);
    },
  }),

  'web-lift': grey({
    foot: (x, room) => high(room.level),
    who: { TAILOR: ({ room }) => tailor(room) },
    draw(k) {
      const { room, him, show, glow, rect, time } = k, trip = room.trip && room.cut;
      for (const [id, d] of Object.entries(LIFT.decks)) {
        const y = high(d.n), here = id === room.at; if (Math.abs(d.n - room.level) > 2.6) continue;
        for (const l of d.loops) {
          const down = trip === l, dy = down && l.coats ? room.gone ** 2 * UP * Math.max(1.4, room.coats(l, id)) : 0, n = room.coats(l, id), near = Math.abs(l.x - him.x) < 80 && here && !room.held;
          if (l.coats) { rect(PALE, l.x - 1, y - UP, 2, 70 + dy, .4); show('bundle', l.x, y - 322 + dy, { turn: .035 * k.beat(l.x) }, n); glow(l.x, y - 270 + dy, 60 + 26 * n, 60, near ? WARM : VIOLET, near ? .4 : .2); }
          else { rect(GREEN, l.x - 1, y - UP + 9, 2, UP * 2 - 20, .3); show('noose', l.x, y, { turn: .02 * k.beat(l.x) }); glow(l.x, y - 90, 60, 60, GREEN, near ? .4 : .2); }
        }
        for (const x of d.pegs || []) { rect(PALE, x - .8, y - UP + 21, 1.6, UP - 280, .4); rect(PALE, x - 16, y - 260, 32, 4, .8); if (room.off.has(id + x)) continue; const mine = here && Math.abs(x - him.x) < 80; show('coat', x, y - 240, { k: .86, turn: .05 * k.beat(x) }, WARM); glow(x, y - 190, 60, 80, mine && !room.coat ? GREEN : WARM, mine ? .5 : .28); }      
        if (d.lamps && here) for (const l of d.loops) rect(PALE, l.x + 121.2, y - UP + 21, 1.6, UP - 81, .3);      
        if (d.lamps && here) for (const l of d.loops) for (let n = 0; n < d.lamps; n++) { const x = l.x + 122, a = y - 60 - 54 * n; show('lamp', x, a, { k: .8, turn: .06 * k.beat(n + l.x) }); glow(x, a, 46, 40, GOLD, .3 + .05 * k.beat(n)); }
      }
      for (const [x, n] of [[640, 1], [1960, 3], [LIFT.end - 40, TOP]]) if (n !== 1) glow(x, high(n) - 110, 130, 170, WARM, n === TOP ? .34 + .05 * k.beat(3) : .1);
      if (!him.away) for (let n = 0; n < room.coat; n++) { const y = high(room.level) - 158, x = him.x + (36 + 44 * n) * (him.face || 1); if (!n && room.coat > 1) { const l = 44 * room.coat + 4; rect(PALE, him.face < 0 ? him.x - l : him.x, y - 2, l, 4, .85); } show('coat', x, y, { k: .62, turn: .08 * k.beat(5) }, WARM); glow(x, y + 40, 46, 56, GREEN, .3); }
      if (trip) rect(PALE, trip.x - 1, high(room.level) - 1500, 2, 1310, .55);      
      const [tx, ty] = tailor(room); if (!k.folk.lay('tailor', ...k.by(tx, ty + 184), { id: 'tailor', says: k.says('TAILOR') })) show('man', ...k.by(tx, ty + 184), { k: SMALL, turn: .015 * k.beat(2) }, 'sit', CYAN);
      for (let n = 0; n < 9; n++) { const x = him.x - 700 + (n * 173) % 1400, t = time * .5 + n; rect(VIOLET, x + 14 * Math.sin(t), high(room.level) - 1100, 1.5, 1800, .16); }
    },
  }),

  'web-lure': grey({
    who: { GIRL: () => null },                                                
    draw(k) {
      const { room, him, show, glow, rect, time } = k, aim = room.spiders.some(s => Math.abs(s.x - him.x) < 700) ? room.target(him.x) : null;
      for (const y of [-60, 130]) { rect(PALE, -320, y + 6 * k.beat(y), LURE.end + 640, 1.6, .3); for (let n = 0; n < 9; n++) { const x = him.x - 800 + ((n * 197 + time * 30) % 1600); show('mote', x, y + 6, { k: .9 }); } }      
      for (const t of LURE.threads) {
        const rings = room.rung?.x === t.x ? Math.max(0, 1 - (room.age - room.rung.t) / 4) : 0, x = t.x + 9 * rings * Math.sin(time * 40), on = aim === t; rect(on ? GOLD : PALE, x - 1.5, -400, 3, FLOOR + 400, on ? .8 : .4); if (on || rings) glow(t.x, FLOOR - 180, 60 + 60 * rings, 260, GOLD, .16 + .3 * rings);
        if (rings > .1) for (let n = 0; n < 5; n++) show('mote', t.x + 26 * Math.cos(time * 5 + n * 1.3), FLOOR - 170 + 40 * Math.sin(time * 6 + n), { k: 2 });
      }
      if (aim && !him.away) for (let n = 0; n < 7; n++) { const t = (time * .8 + n / 7) % 1; show('mote', him.x + room.face * (40 + 230 * t), FLOOR - 150 - 30 * Math.sin(Math.PI * t), { k: 1.6, alpha: Math.sin(Math.PI * t) }); }      
      const since = room.rung ? room.age - room.rung.t : 9; if (since < .8) for (let n = 0; n < 6; n++) show('mote', mix(room.rung.from, room.rung.x, clamp(since / .7 - n * .03)), FLOOR - 150 - 60 * Math.sin(Math.PI * clamp(since / .7)) + 9 * n, { k: 2.4 });
      for (const [n, s] of room.spiders.entries()) {
        if (Math.abs(s.x - him.x) > 1300) continue; const moves = s.to === null ? Math.abs(s.x - s.home) > 2 : Math.abs(s.x - s.to) > 2, y = FLOOR - 262 + (moves ? 9 * Math.sin(time * 16) : 4 * k.beat(n)), a = clamp(s.seen / LURE.sees), to = s.seen > 0 ? Math.sign(him.x - s.x) : s.to !== null ? Math.sign(s.to - s.x) : 0; s.look = mix(s.look || 0, to, .12);
        for (let m = -5; m <= 5; m++) rect(a > 0 ? WARM : VIOLET, s.x + m * 50 - 14, FLOOR + 4 + 2 * (m % 2), 32, 3, .5 + .4 * a); glow(s.x, FLOOR + 6, LURE.near, 34, a > 0 ? '#ff5a4a' : VIOLET, .3 + .4 * a);      
        if (!spider(k, s.x, y, moves)) show('spider', s.x, y); show('face', s.x + 44 * s.look, y + 16 + 20 * Math.abs(s.look), { turn: -.35 * s.look, k: 1 + .25 * a }, a > .02 ? '#ff5a4a' : CYAN); if (a > 0) glow(s.x + 44 * s.look, y + 30, 70 + 60 * a, 60 + 50 * a, '#ff5a4a', .25 + .5 * a);
      }
      show('coat', LURE.coat, FLOOR - 214, { k: 1.55, turn: .02 * k.beat(1) }, '#c8703a'); rect(PALE, LURE.coat - 1, -400, 2, FLOOR + 180, .4); glow(LURE.coat, FLOOR - 120, 110, 140, '#c8703a', .3 + .05 * k.beat(2)); glow(LURE.end - 40, FLOOR - 110, 130, 170, WARM, room.touched ? .4 : .08);
    },
  }),
};

const spider = ({ folk, time, beat }, x, y, moves) => {
  if (!folk.has('spiderbody')) return false;
  for (const m of [-1, 1]) for (let n = 3; n >= 0; n--) folk.thing(`leg${'abcd'[n]}`, x + 30 * m, y - 10, { flip: m < 0, turn: moves ? .07 * Math.sin(time * 16 + Math.PI * (n + (m > 0))) : .008 * beat(n + 3 * m) });
  return folk.thing('spiderbody', x, y, { k: 1 + .008 * beat(x) });
};

const tailor = room => { const d = room.deck, x = room.at === 'ground' ? 330 : d.n === 3 ? (room.x > 1200 ? 1960 : 1010) : room.at === 'one' ? 130 : room.at === 'top' ? 1760 : d.a < 1000 ? 860 : room.at === 'cellar' ? 3080 : room.at === 'out' ? 2820 : d.a > 2300 ? 3180 : 2170; return [x, high(d.n) - 184]; };
