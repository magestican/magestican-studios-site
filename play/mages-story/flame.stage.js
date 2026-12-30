
import { FLUE, LEAF, YARD } from './flame.js';
import { EMBER, FLOOR, RED, box, clamp, grey, mix } from './grey.js';
import { SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, WARM } from './ink.js';

const { plate, NEAR, NIGHT, STEP } = land('flame');
const UP = FLUE.storey, high = n => FLOOR - n * UP, TOP = FLUE.holes.length, IRON = '#5b6172', SOOT = '#141019', BRICK = '#3a2a2c', nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
const ASIDE = 96, HEAPS = [...new Set(YARD.runs.map(r => r.breaks))], NICHES = YARD.runs.filter(r => r.niche).map(r => r.niche);
export const BOX = { 'flame-yard': box(YARD.end), 'flame-flue': box(FLUE.end, high(TOP) - 500, 1623 + TOP * UP), 'flame-leaf': box(LEAF.end) };
export const PAINTED = { 'flame-leaf': 'flame-leaf.webp' };
export const PLATE = {
  'flame-yard': plate(YARD.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; for (const x of NICHES) { r(BRICK, x - 96, FLOOR - 420, 192, 420); r('#553c3c', x - 108, FLOOR - 430, 216, 18); for (let y = 30, n = 0; y < 410; y += 30, n++) r('#4a3436', x - 96, FLOOR - y, 192, 3); p(SOOT, [[x - 62, FLOOR], [x - 62, FLOOR - 190], [x - 36, FLOOR - 236], [x + 36, FLOOR - 236], [x + 62, FLOOR - 190], [x + 62, FLOOR]]); }
  }),
  'flame-flue': plate(FLUE.end, undefined, (g, r, p) => {
    const y1 = high(TOP), L = FLUE.a - 60, R = FLUE.b + 60; r(SOOT, -320, y1 - 600, FLUE.end + 640, TOP * UP + 2400); r(BRICK, -320, y1, L + 320, TOP * UP + 1400); r(BRICK, R, y1, FLUE.end + 320 - R, TOP * UP + 1400);
    for (let y = y1 + 30, n = 0; y < FLOOR + 400; y += 38, n++) { r('#4a3436', -320, y, L + 320, 3); r('#4a3436', R, y, FLUE.end + 320 - R, 3); for (let x = -300 + 40 * (n % 2); x < FLUE.end + 300; x += 80) if (x < L - 6 || x > R + 6) r('#4a3436', x, y, 3, 38); }
    r(STEP, L, FLOOR, R - L, 26); r(NEAR, L, FLOOR + 26, R - L, 900); FLUE.holes.forEach((h, i) => { const y = high(i + 1), w = FLUE.wide + 26; r(IRON, L, y, h.x - w - L, 22); r(IRON, h.x + w, y, R - h.x - w, 22); for (const m of [-1, 1]) r(STEP, h.x + m * w - 5, y - 8, 10, 36); }); r(STEP, R, y1, FLUE.end + 320 - R, 26);
  }),
  'flame-leaf': plate(LEAF.end, undefined, (g, r, p, when) => { if (when === 'front') p('#7a6660', [[LEAF.leaf - 330, FLOOR + 1], [LEAF.leaf - 180, FLOOR - 8], [LEAF.leaf, FLOOR - 14], [LEAF.leaf + 180, FLOOR - 8], [LEAF.leaf + 330, FLOOR + 1]]); }),
};

const embers = ({ show, glow, time, him }, n = 26, a = .7) => { for (let i = 0; i < n; i++) { const t = (time * (.05 + .015 * (i % 4)) + i * .618) % 1, x = him.x - 700 + (((i * 197 + 60 * t - him.x) % 1400) + 1400) % 1400; show('ember', x, FLOOR - 20 - 480 * t, { k: .7, alpha: a * Math.sin(Math.PI * t) }); } for (let i = 0; i < 7; i++) { const x = him.x - 800 + (((i * 233 - him.x) % 1600) + 1600) % 1600; glow(x, FLOOR + 14, 60, 8, EMBER, .4 + .2 * Math.sin(time * .9 + i * 2)); } };
const OLD = [230, 1330, 2560, 4860], CLERKS = [0, 3, 6, 9].map(n => high(n));

export const LOOK = {
  'flame-yard': grey({
    who: { BURNER: ({ him }) => [nearest(OLD, him.x), FLOOR - 184] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, { b, now } = room, lit = b.state === 'scrape' || b.state === 'run'; embers(k);
      for (const x of NICHES) { const mine = now?.niche === x, safe = Math.abs(him.x - x) < 70; glow(x, FLOOR - 110, 70, 120, safe ? GREEN : GOLD, mine ? .3 + .08 * k.beat(1) : .08); if (mine) rect(safe ? GREEN : GOLD, x - 62, FLOOR + 5, 124, 5, .9); }
      for (const x of HEAPS) {
        if (Math.abs(x - him.x) > 900) continue; const down = room.broken.has(x), t = room.broke?.x === x && down ? room.age - room.broke.at : 9; if (!down) { show('heap', x + ASIDE, FLOOR, { k: 1.15 }); glow(x + ASIDE, FLOOR - 40, 90, 60, EMBER, .16 + .04 * k.beat(x)); } else show('rubble', x + ASIDE, FLOOR);
        if (t < 1.2) for (let n = 0; n < 16; n++) { const a = n * 2.4, d = 260 * t; show('ember', x + ASIDE + d * Math.cos(a), FLOOR - 50 - d * Math.abs(Math.sin(a)) + 200 * t * t, { k: 2.2, alpha: 1 - t / 1.2 }); }
      }
      if (now) { const x = now.bait + ASIDE, y = FLOOR - 128; if (lit) for (let n = 0; n < 8; n++) { const a = time * 1.7 + n * .8; glow(x + 40 * Math.cos(a), y + 22 * Math.sin(a * 1.3), 15, 15, GREEN, .95); } glow(x, y, 90, 70, lit ? GREEN : GOLD, lit ? .5 : b.state === 'stand' ? .3 + .1 * k.beat(2) : .1); }
      const m = b.state === 'back' || b.state === 'walk' && now && b.x < now.home ? 1 : -1, scrape = b.state === 'scrape', shake = scrape ? 7 * Math.sin(time * 26) : 0, hop = room.runs ? 16 * Math.abs(Math.sin(time * 11)) : 0, u = scrape ? clamp(b.t / YARD.scrape) : room.runs ? 1 : 0;
      glow(b.x, FLOOR - 110, 140, 130, u ? RED : GREEN, .16 + .4 * u); if (k.folk.lay(b.state === 'sit' ? 'bioh' : 'giant', b.x + (b.state === 'sit' ? 60 : shake), FLOOR - hop, { id: b.state === 'sit' ? 'sits' : 'runs', k: 1 / SMALL, says: u > .4, ...(b.state === 'sit' ? {} : { look: m }) })); else if (b.state === 'sit') show('bioh', b.x + 60, FLOOR, { k: .82 }); else show('giant', b.x + shake, FLOOR - hop, { turn: m * (room.runs ? .34 : .16 * u), k: .95 }); for (const o of [-14, 14]) if (b.state !== 'sit') glow(b.x + o + m * 60 * (room.runs ? 1 : u), FLOOR - 156 - hop, 13, 13, u ? RED : WARM, .9);
      if (scrape) for (let n = 0; n < 6; n++) { const t = (time * 2.4 + n / 6) % 1; show('puff', b.x + 60 + 120 * t, FLOOR - 14 - 40 * t, { k: .5 + t, alpha: 1 - t }); }
      if ((scrape || room.runs) && now) { const s = now.to ? now.to : now.breaks; for (let x = s, n = 0; x < now.home; x += 56, n++) if (Math.abs(x - him.x) < 500) rect(RED, x, FLOOR + 20, 30, 5, .3 + .5 * u * (.5 + .5 * Math.sin(time * 10 - n * m))); }      
      const o = nearest(OLD, him.x); k.stand('man', o, FLOOR, { turn: .015 * k.beat(3), who: 'burner', says: k.says('BURNER') }, 'stand', EMBER); if (Math.abs(YARD.book - him.x) < 900) { show('tome', YARD.book - 170, FLOOR - 8, { k: 1.2 }); glow(YARD.book - 170, FLOOR - 30, 90, 50, GOLD, .3); } glow(YARD.end - 30, FLOOR - 110, 130, 170, WARM, now ? .08 : .4);
    },
  }),

  'flame-flue': grey({
    foot: (x, room) => high(room.level),
    who: { BURNER: ({ room }) => [FLUE.b + 20, nearest(CLERKS, high(room.level)) - 150] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, y = high(room.level), n0 = Math.round(room.level), rising = room.now && !room.trip;
      glow(him.x, y + 260, 420, 260, EMBER, .3 + .05 * k.beat(0)); if (room.level < .02 && room.now) glow(FLUE.start, FLOOR, 200, 40, EMBER, .6);
      FLUE.holes.forEach((h, i) => {
        const n = i + 1, Y = high(n); if (Math.abs(n - room.level) > 1.7) return; const next = n === room.n, shut = room.shut(n), c = shut ? RED : next ? GREEN : GREY, w = FLUE.wide + 20;
        if (h.chain) { const pulled = room.opened.has(n), X = h.chain; rect(pulled ? GREEN : GOLD, X - 2, Y + 20, 4, 66 + 26 * pulled, .9); show('halo', X, Y + 110 + 26 * pulled, { k: .42, turn: .1 * k.beat(1) }, pulled ? GREEN : GOLD); glow(X, Y + 106, 50, 60, pulled ? GREEN : GOLD, next ? .55 : .15); if (shut) { rect('#a05046', h.x - w, Y + 2, 2 * w, 18, 1); for (let m = -2; m <= 2; m++) rect(PALE, h.x + m * 30 - 3, Y + 8, 6, 6, .8); } else { rect('#a05046', h.x - w - 4, Y + 20, 16, 80, 1); } }
        rect(c, h.x - w, Y + 24, 2 * w, 4, next ? .95 : .3); if (next) { glow(h.x, Y + 10, w, 60, c, .4 + .1 * k.beat(2)); if (!shut) glow(h.x, Y - 90, 60, 130, WARM, .25); }
        if (next) for (let m = 0; m < 22; m++) { const t = (time * .55 + m * .618) % 1, a = FLUE.a + (m * 97) % (FLUE.b - FLUE.a), x = mix(a, shut ? a : h.x, t * t); show(m % 3 ? 'mote' : 'ember', x, Y + 330 * (1 - t), { k: 1.3, alpha: Math.sin(Math.PI * t) }); }      
      });
      if (rising) for (let m = 0; m < 9; m++) { const t = (time * 1.1 + m / 9) % 1; rect(EMBER, him.x - 44 + 11 * m, y + 110 - 130 * t, 3, 34, .55 * Math.sin(Math.PI * t)); } if (room.trip) for (let m = 0; m < 6; m++) show('puff', him.x - 40 + 16 * m, y - 190 - 30 * room.gone, { k: .8, alpha: 1 - room.gone });
      const o = nearest(CLERKS, y); rect(NIGHT, FLUE.b - 22, o - 190, 84, 176, 1); glow(FLUE.b + 20, o - 110, 70, 90, EMBER, .3); if (!k.folk.lay('burner', FLUE.b + 20, o + 30, { id: 'hatch', sill: o - 14, within: [FLUE.b - 22, FLUE.b + 62], k: 1 / SMALL, look: -1, says: k.says('BURNER') })) show('man', FLUE.b + 20, o - 42, { k: .95 }, 'bust', EMBER);      
      if (n0 === TOP) glow(FLUE.end - 30, high(TOP) - 110, 130, 170, WARM, room.now ? .1 : .4);
    },
  }),

  'flame-leaf': grey({
    who: { BIOH: () => [LEAF.leaf - 250, FLOOR - 160] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, X = LEAF.leaf, size = .42 + .5 * room.grown, hurt = clamp(1 - (room.age - (room.burnt ?? -9)) / 1.5), next = [...room.embers].sort((a, b) => a.secs - a.t - b.secs + b.t)[0]; embers(k, 14, .35);
      glow(X - 250, FLOOR - 100, 140, 120, GREEN, .12); if (!k.folk.lay('bioh', X - 250, FLOOR, { says: k.says('BIOH') })) show('bioh', X - 250, FLOOR, { k: .85, turn: .01 * k.beat(1) });
      show('leaf', X, FLOOR - 8, { k: size, turn: .08 * k.beat(2) }, hurt ? EMBER : GREEN); if (room.grown > .45) show('leaf', X + 9, FLOOR - 6, { k: size * .6, turn: .7 + .06 * k.beat(3) }); glow(X, FLOOR - 40 * size, 60 + 50 * room.grown, 60 + 50 * room.grown, hurt ? RED : GREEN, .4 + .08 * k.beat(2)); for (let n = 0; n < 5 * room.grown; n++) rect(GREEN, X - 14 * n - 6, FLOOR + 8 + 7 * n, 28 * n + 12, 2, .5);      
      for (const e of room.embers) {
        const u = clamp(e.t / e.secs), y = mix(FLOOR - 640, FLOOR - 6, u ** 1.3), first = e === next, under = Math.abs(him.x - e.to) < LEAF.catches, c = under ? GREEN : first ? RED : GOLD, r = 1.5 - .95 * u;
        show('ellipse', e.x, FLOOR + 5, { k: r }, c); glow(e.x, FLOOR + 5, 80 * r, 18, c, first ? .5 : .28); show('cinder', e.x, y, { k: 1 + .4 * u, turn: time * 3 }); glow(e.x, y, 46, 46, EMBER, .8); for (let n = 1; n < 7; n++) glow(e.x - Math.sign(e.wind) * 7 * n, y - 24 * n, 14 - n, 16, EMBER, .5 - .07 * n);
        if (e.wind) for (let n = 1; n < 4; n++) rect(PALE, e.x + Math.sign(e.wind) * (60 + 22 * n) - 7, FLOOR + 3, 14, 4, .8 - .18 * n); const d = e.x - him.x; if (first && Math.abs(d) > 110) for (let n = 0; n < 3; n++) show('point', him.x + Math.sign(d) * (56 + 20 * n), FLOOR - 236, { k: .8, alpha: .4 + .6 * ((time * 2 - n / 3) % 1) }, Math.sign(d), c);      
      }
      const l = room.last; if (l && room.age - l.at < .7) { const t = (room.age - l.at) / .7; for (let n = 0; n < 9; n++) show('ember', l.x + 90 * t * Math.cos(n * .7), FLOOR - 200 - 60 * t * Math.abs(Math.sin(n * .7)), { k: 2, alpha: 1 - t }); show('puff', l.x, FLOOR - 220 - 50 * t, { alpha: 1 - t }); }
      if (room.now === LEAF.rounds[2]) for (let n = 0; n < 12; n++) { const x = him.x - 500 + (((n * 173 + time * 260) % 1000) + 1000) % 1000; rect(GREY, x, FLOOR - 60 - 34 * n, 50, 2, .3); }
      glow(LEAF.end - 30, FLOOR - 110, 130, 170, WARM, room.now ? .08 : .4);
    },
  }),
};
