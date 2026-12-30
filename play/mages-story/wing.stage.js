
import { BLINK, DRAWER, JARS, YARD, lit, period } from './wing.js';
import { FLOOR, RED, box, clamp, ease, grey, mix } from './grey.js';
import { SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, VIOLET, WARM } from './ink.js';

const { plate, NIGHT, STEP } = land('wing');
const WALL = '#1c4548', BOARD = '#275558', WOOD = '#3d3532', nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
const HOUSE = YARD.gates.at(-1), ROOMS3 = DRAWER.parts;
export const BOX = { 'wing-yard': box(YARD.end), 'wing-drawer': box(DRAWER.end), 'wing-jars': box(JARS.end) };
export const PAINTED = { 'wing-yard': 'wing-yard.webp' };
export const PLATE = {
  'wing-yard': plate(YARD.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; r(WOOD, -320, FLOOR - 128, HOUSE + 320, 128); for (let x = -320; x < HOUSE; x += 34) r('#322b2a', x, FLOOR - 128, 3, 128); r('#50463f', -320, FLOOR - 134, HOUSE + 320, 8);      
    r(WALL, HOUSE - 20, FLOOR - 470, YARD.end + 340 - HOUSE, 470); p('#3a2f33', [[HOUSE - 60, FLOOR - 466], [HOUSE + 280, FLOOR - 640], [YARD.end + 340, FLOOR - 640], [YARD.end + 340, FLOOR - 466]]); r('#4a4233', HOUSE + 190, FLOOR - 340, 80, 100);      
  }),
  'wing-drawer': plate(DRAWER.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; r(WALL, -320, FLOOR - 470, DRAWER.end + 640, 470); r(BOARD, -320, FLOOR - 120, DRAWER.end + 640, 120); r('#5a9490', -320, FLOOR - 126, DRAWER.end + 640, 7); r(NIGHT, -320, FLOOR - 1200, DRAWER.end + 640, 730); r('#3a7472', -320, FLOOR - 478, DRAWER.end + 640, 12);
    for (let x = -280; x < DRAWER.end + 300; x += 70) r('#235154', x, FLOOR - 466, 3, 340); for (const q of ROOMS3) { r(STEP, q.gate - 10, FLOOR - 470, 22, 470); q.gaps.forEach((x, i) => { r(BOARD, x - 58, FLOOR - 330, 116, 220); r('#5a9490', x - 58, FLOOR - 330, 116, 6); r(NIGHT, x - 34, FLOOR - 306, 68, 96); }); }      
  }),
  'wing-jars': plate(JARS.end, undefined, (g, r, p, when) => { if (when === 'back') { r('#0d484e', -320, FLOOR - 170, JARS.end + 640, 170); r('#4fa09c', -320, FLOOR - 172, JARS.end + 640, 4); for (let x = -300, n = 0; x < JARS.end + 300; x += 90, n++) r('#1c6a68', x, FLOOR - 150 + 37 * (n % 4), 60, 3); } }),
};
const FENCE = [250, 900, 1500, 2560, 3180], WINDOW = [250, 1320, 2690], BANK = [230, 1420, 2440];
const neighbour = ({ show, glow, him, beat, folk, says }, spots, y) => { const x = nearest(spots, him.x); glow(x, y - 70, 70, 70, WARM, .3); if (!folk.lay('fence', x, y + 88, { id: 'fence', sill: y - 6, k: 1.05 / SMALL, says: says('NEIGHBOUR') })) show('man', x, y, { k: 1.05, turn: .02 * beat(4) }, 'bust', VIOLET); };

export const LOOK = {
  'wing-yard': grey({
    who: { NEIGHBOUR: ({ him }) => [nearest(FENCE, him.x), FLOOR - 270] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, blow = Math.max(0, Math.sin(time * 1.1)), t = clamp((room.age - (room.swung ?? -9)) / .4), fed = room.bucket === 'done', busy = room.bucket === 'hand';
      neighbour(k, FENCE, FLOOR - 128);
      for (let x = 160, n = 0; x < HOUSE - 200; x += 520, n++) if (Math.abs(x - him.x) < 900) { rect(GREY, x, FLOOR - 398, 380, 2, .6); for (let m = 0; m < 3; m++) show('coat', x + 70 + 120 * m, FLOOR - 390, { k: .62, turn: -.08 - .3 * blow + .05 * k.beat(n + m) }, [CYAN, PALE, VIOLET][(n + m) % 3]); }      
      YARD.gates.forEach((g, i) => {
        if (Math.abs(g - him.x) > 700) return; const open = room.tied(i), was = open ? t : 1 - t, u = room.swung === undefined ? 0 : ease(was), w = Math.round(120 * Math.max(.2, 1 - (open || t < 1 ? u : 0) * .8) / 24) * 24, m = i === 3 ? -1 : 1, on = room.string === i, me = Math.abs(him.x - g) < 90;
        const rattle = open ? 0 : 3 * blow * Math.sin(time * 23); show('post', g, FLOOR); if (i === 4 && !open) rect(NIGHT, g - 14, FLOOR - 214, 90, 214, .8); show('leafgate', g + (m < 0 ? -w : 0) + rattle, FLOOR, {}, w, open ? GREEN : i === 4 ? GOLD : WARM);
        const y = FLOOR - 252; if (on) { show('bow', g, y, { k: 1.1, turn: .1 * k.beat(2) }); glow(g, y, 54, 54, GREEN, .6); } else if (!open) { show('halo', g, y, { k: .4 }, GOLD); glow(g, y, 44, 44, GOLD, me && room.string === 'hand' && !busy ? .7 : .2); if (blow > .7) show('puff', g - 30, FLOOR - 60, { alpha: .6 }); }
      });
      if (Math.abs(YARD.mid - him.x) < 700) { const on = room.string === 'mid', y = FLOOR - 252, [, , a, b] = YARD.gates; if (on) { for (const [x0, x1] of [[a + 20, YARD.mid], [YARD.mid, b - 20]]) rect(GREEN, x0, y - 1, x1 - x0, 3, .8); show('bow', YARD.mid, y, { k: 1.3 }); glow(YARD.mid, y, 70, 60, GREEN, .6); } else if (!fed) { show('halo', YARD.mid, y, { k: .5 }, GOLD); for (const m of [-1, 1]) show('point', YARD.mid + 60 * m, y, { k: .8, alpha: .5 + .3 * k.beat(2) }, m); glow(YARD.mid, y, 50, 50, GOLD, .4); } }
      const x = YARD.tap; if (Math.abs(x - him.x) < 800) { show('tap', x + 30, FLOOR - 96); rect(GREY, x + 52, FLOOR - 90, 5, 90, .7); const d = (time * .9) % 1; show('mote', x + 40, FLOOR - 76 + 60 * d * d, { k: 2, alpha: .9 }); if (room.bucket === 'tap') { show('pail', x + 40, FLOOR); glow(x + 40, FLOOR - 30, 50, 46, CYAN, .4 + .08 * k.beat(1)); } }
      if (busy) { show('pail', him.x + 74, FLOOR - 40, { turn: .06 * k.beat(5) }); glow(him.x + 74, FLOOR - 66, 40, 36, CYAN, .5); }
      if (room.long && room.string !== 'hand' && !him.away) { const at = room.string === 'mid' ? YARD.mid : YARD.gates[room.string], a = Math.max(him.x - 700, Math.min(at, him.x)), b = Math.min(him.x + 700, Math.max(at, him.x)); rect(GREEN, a, FLOOR - 112, b - a, 3, .85); }      
      if (room.string === 'hand') { show('bow', him.x + 74, FLOOR - 112, { k: .7 }); glow(him.x + 74, FLOOR - 112, 30, 30, GREEN, .5); }
      show('trough', YARD.trough, FLOOR); if (fed) rect(CYAN, YARD.trough - 58, FLOOR - 33, 116, 6, .9); glow(YARD.trough, FLOOR - 40, 90, 40, CYAN, fed ? .5 : busy ? .4 : .1);
      const go = fed ? ease(clamp((room.age - room.fed) / 1.6)) : 0; for (let n = 0; n < 5; n++) { const x0 = YARD.hens - 40 + 46 * n, x1 = YARD.trough - 100 + 46 * n, peck = Math.max(0, Math.sin(time * 2.2 + n * 1.9)); show('hen', mix(x0, x1, go) + 5 * k.beat(n), FLOOR - 14 * Math.abs(Math.sin(go * 20)) * (go < 1), { turn: .3 * peck, k: .95 }); }
      for (let n = 0; n < 9; n++) { const u = (time * .5 + n * .37) % 1; rect(PALE, him.x + 500 - 1000 * u, FLOOR - 60 - 38 * n, 60, 2, .25 * blow); } glow(YARD.end - 30, FLOOR - 110, 130, 170, WARM, room.tied(4) ? .4 : .08);
    },
  }),

  'wing-drawer': grey({
    who: { NEIGHBOUR: ({ him }) => [nearest(WINDOW, him.x), FLOOR - 300], GENTLEMAN: ({ room, him }) => [room.got?.x ?? him.x, FLOOR - 330] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, y = FLOOR - 210;
      for (const x of WINDOW) if (Math.abs(x - him.x) < 800) { rect('#4d6a8c', x - 56, FLOOR - 340, 112, 150, .8); for (const m of [-1, 1]) rect(VIOLET, x + m * 62 - 14 + 4 * k.beat(x + m), FLOOR - 350, 28, 180, .5); } const w = nearest(WINDOW, him.x); glow(w, FLOOR - 270, 70, 70, WARM, .3); if (!k.folk.lay('fence', w, FLOOR - 100, { id: 'window', sill: FLOOR - 190, within: [w - 50, w + 50], k: 1 / SMALL, says: k.says('NEIGHBOUR') })) show('man', w, FLOOR - 190, { turn: .02 * k.beat(4) }, 'bust', VIOLET);      
      ROOMS3.forEach((p, n) => {
        const here = n === room.part, gone = room.part > n; if (gone) glow(p.gate, FLOOR - 110, 60, 160, GREEN, .25); else rect(WOOD, p.gate - 30, FLOOR - 330, 60, 330, 1);
        p.gaps.forEach((x, i) => {
          if (Math.abs(x - him.x) > 700) return; const shut = gone ? true : here && room.shut.has(i), him1 = here && room.at === i && !room.slipping, me = here && Math.abs(him.x - x) < 90; show('slot', x, y, {}, shut);
          if (!shut) glow(x, y - 48, 60, 70, him1 ? PALE : GOLD, me ? .5 : .16); if (him1) { const s = 5 * Math.sin(time * 9) * (Math.sin(time * 1.3) > .2); show('corner', x + 18, y - 36 + s * .4, { turn: .03 * s, k: 1.15 }); glow(x + 44, y - 46, 50, 50, PALE, .6); show('mote', x + 40, y - 80 - 16 * ((time * .8) % 1), { k: 2 }); }
        });
      });
      if (room.slipping && room.at >= 0) { const u = (room.age - room.was.t) / DRAWER.slips, g = room.now.gaps, a = g[room.was.i], b = g[room.at]; for (let n = 0; n < 5; n++) { const v = clamp(u - n * .06); show('corner', mix(a, b, v), y - 50 - 90 * Math.sin(Math.PI * v), { turn: 6 * v, alpha: 1 - .18 * n }); } }
      const g = room.got, held = g && room.talk.now && ['drawer-who', 'drawer-out'].includes(room.talk.now.key); if (g && (held || room.age - g.at < 1.2)) { const u = clamp((room.age - g.at) / .4), side = him.x > g.x + 30 ? -80 : 100; glow(g.x + side, FLOOR - 120, 80, 140, PALE, .35); if (!k.folk.lay('gentleman', g.x + side + 4 * Math.sin(time * 5), FLOOR, { id: 'found', k: (.4 + .6 * u) / SMALL, look: 0, says: k.says('GENTLEMAN') })) show('gentleman', g.x + side, FLOOR, { k: .4 + .6 * u, turn: .05 * Math.sin(time * 5) }); }
      if (room.rides) {      
        const u = clamp((room.age - room.jumped) / .35), m = -room.face, a = room.now.gate - 60 - DRAWER.wall, b = room.now.gate - 30, c = room.backed ? GREEN : GOLD; glow(him.x + m * 52, FLOOR - 140, 80, 120, PALE, .3); if (!k.folk.lay('gentleman', him.x + m * mix(110, 46, u) + 5 * Math.sin(time * 6), FLOOR - 26, { id: 'clings', k: mix(.5, .98, u) / SMALL, look: 0, says: true })) show('gentleman', him.x + m * mix(110, 46, u), FLOOR - 26, { k: mix(.5, .98, u), turn: m * (.1 + .04 * Math.sin(time * 6)) });
        rect(c, a, FLOOR + 6, b - a, 5, .9); glow(b - 20, FLOOR - 130, 60, 170, c, .35 + .12 * k.beat(2)); for (const y of [90, 150, 210]) show('point', b - 46 + 8 * Math.sin(time * 4), FLOOR - y, { k: 1.1 }, 1, c);
      }
      const kettle = nearest([880, 2240, 3380], him.x); for (let n = 0; n < 5; n++) { const t = (time * .4 + n / 5) % 1; show('puff', kettle + 14 * k.beat(n), FLOOR - 130 - 130 * t, { k: .5 + t, alpha: .6 * (1 - t) }); } show('pail', kettle, FLOOR - 120, { k: .8 }); glow(DRAWER.end - 30, FLOOR - 110, 130, 170, WARM, room.now ? .08 : .4);
    },
  }),

  'wing-jars': grey({
    who: { NEIGHBOUR: ({ him }) => [nearest(BANK, him.x), FLOOR - 190] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, on = beat => lit(beat, room.age), a = nearest(BANK, him.x); glow(a, FLOOR - 160, 80, 90, WARM, .2); k.stand('man', a, FLOOR - 44, { turn: .015 * k.beat(3), who: 'fence', says: k.says('NEIGHBOUR') }, 'stand', VIOLET);
      for (let n = 0; n < 12; n++) { const x = him.x - 700 + (((n * 173 - him.x) % 1400) + 1400) % 1400, t = (time * .3 + n * .23) % 1; show('ellipse', x, FLOOR - 40 - 9 * (n % 9), { k: .3 + .8 * t, alpha: .35 * (1 - t) }, CYAN); if (n % 3 === 0) show('reed', x, FLOOR - 120, { k: .5, alpha: .4, turn: .03 * k.beat(n) }, GREY); }
      
      const marks = (beat, x, y, c) => { const L = [...beat].map(c => c === 's' ? 14 : 48), all = L.reduce((s, w) => s + w + 10, -10); let t = room.age % period(beat), at = x - all / 2; [...beat].forEach((s, i) => { const u = t / BLINK[s]; rect(c, at, y, L[i], 13, .35); if (u > 0) rect(PALE, at, y, L[i] * clamp(u), 13, u < 1 ? 1 : .55); t -= BLINK[s] + BLINK.gap; at += L[i] + 10; }); };
      JARS.rounds.forEach((q, n) => {
        if (n >= room.round) rect(WARM, q.gate - 4, FLOOR - 190, 8, 190, .7); q.reeds.forEach(({ x, beat }, i) => {
          if (Math.abs(x - him.x) > 700) return; const over = q.sits && n < room.round, home = room.home.has(x) || over, here = n === room.round, l = on(beat), y = FLOOR - 4; show('reed', x + 74, y, { turn: home ? .02 * k.beat(1) : l ? .2 : -.04, k: 1.12 }, home ? GREEN : l ? GOLD : GREY); if (home) { show('fly', x + 74, y - 330, { k: .8, turn: -.4 }); glow(x + 74, y - 330, 60, 50, GREEN, .5); return; }
          if (l) { glow(x + 90, y - 270, 60, 80, GOLD, .7); show('ellipse', x + 74, FLOOR + 4, { k: .9 }, GOLD); } if (here) marks(beat, x + 74, y - 350, GOLD); const sits = q.sits && room.on[i]; if (sits) { const f = on(sits); show('fly', x + 74, y - 306, { k: 1.05, turn: -.3 + .05 * k.beat(i) }, f ? GREEN : GREY); if (f) { glow(x + 74, y - 306, 80, 64, GREEN, .8); glow(x + 74, y - 306, 34, 34, PALE, .7); } if (here) marks(sits, x + 74, y - 376, GREEN); } if (here && Math.abs(him.x - x) < 90) glow(x + 74, FLOOR, 90, 20, GREEN, .7);
        });
      });
      if (room.beat && him.x > room.now.from - 100) { const l = on(room.beat), x = him.x - 40, y = FLOOR - 290 + 7 * k.beat(2); show('fly', x, y, { k: 1.1, turn: -.1 }, l ? GREEN : GREY); if (l) { glow(x, y, 90, 80, GREEN, .9); glow(x, y, 40, 40, PALE, .8); } marks(room.beat, x, FLOOR - 412, GREEN); }
      const s = room.sat; if (s && room.age - s.at < .9) { const t = (room.age - s.at) / .9; for (let n = 0; n < 10; n++) show('ember', s.x + 74 + 80 * t * Math.cos(n * .63), FLOOR - 300 - 80 * t * Math.sin(n * .63), { k: 2, alpha: 1 - t }); } glow(JARS.end - 30, FLOOR - 160, 170, 210, GREEN, room.now ? .08 : .45);
    },
  }),
};
