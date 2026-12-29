
import { STAIR, WISH, foot } from './sun.js';
import { EMBER, FLOOR, box, clamp, grey, mix } from './grey.js';
import { BEHIND, SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, VIOLET, WARM } from './ink.js';

const { plate, NEAR, NIGHT, STEP, MASS, EDGE } = land('sun');
const RISE = FLOOR - foot(STAIR.end), nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), LIT = ['#5d7a72', '#7a7488', '#80675a'], TOP = FLOOR - 432, BASE = FLOOR - 236;
export const BOX = { 'sun-stair': box(STAIR.end, -73 - RISE, 1123 + RISE), 'sun-wishes': box(WISH.end) };
export const PAINTED = { 'sun-stair': 'sun-stair.webp' };
export const PLATE = {
  'sun-stair': plate(STAIR.end, foot, (g, r, p, when) => {
    if (when === 'back') return;
    for (let n = 0; n <= STAIR.end / STAIR.step; n++) { const x = (n + 1) * STAIR.step; r('#c2ab70', x - 22, foot(x + 1), 5, STAIR.rise + 6); r('#5a4a28', x - 20, foot(x + 1) + 30, 3, 500); }
  }),
  'sun-wishes': plate(WISH.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; r(NEAR, -320, FLOOR - 1200, WISH.end + 640, 1200); for (const q of WISH.rows) { r(MASS, q.from + 20, TOP - 14, q.gate - q.from - 40, 432 + 14); r(LIT[q.wish], q.from + 40, TOP, q.gate - q.from - 80, BASE - TOP + 14); r(EDGE, q.from + 20, BASE + 14, q.gate - q.from - 40, 10); r(STEP, q.gate - 14, FLOOR - 470, 34, 470); }      
  }),
};


const MANLIKE = [['e', 0, 164, 13, 14], ['r', -17, 60, 34, 90], ['r', -14, 0, 11, 62], ['r', 4, 0, 11, 62]], SHADE = {
  oak: [['r', -8, 0, 16, 80], ['e', 0, 118, 60, 54]], fir: [['r', -5, 0, 10, 30], ['t', 0, 28, 46, 74], ['t', 0, 80, 34, 96]], birch: [['r', -4, 0, 8, 150], ['e', 20, 96, 20, 9], ['e', -20, 122, 20, 9], ['e', 0, 154, 26, 22]], willow: [['r', -6, 0, 12, 130], ['e', 0, 140, 56, 30], ['r', -56, 36, 9, 100], ['r', -34, 26, 9, 110], ['r', 26, 26, 9, 110], ['r', 47, 36, 9, 100]],
  bioh: [['e', 0, 52, 72, 56], ['e', 0, 112, 42, 46], ['r', -86, 0, 20, 54], ['r', 66, 0, 20, 54]], giant: [['e', 0, 84, 50, 78], ['e', 0, 146, 28, 28], ['r', -58, 30, 14, 76], ['r', 44, 30, 14, 76]], goblin: [['e', 0, 92, 17, 15], ['r', -46, 94, 92, 7], ['r', -17, 26, 34, 52], ['r', -11, 0, 8, 28], ['r', 4, 0, 8, 28]],
  posed: MANLIKE, mechano: [...MANLIKE, ['r', -40, 86, 12, 60], ['r', 28, 86, 12, 60], ['e', 0, 180, 20, 9]], fighter: [...MANLIKE, ['r', 14, 124, 32, 9], ['r', 42, 70, 6, 120]],
  dancer: [['e', 2, 162, 13, 14], ['r', -14, 76, 28, 76], ['e', 0, 78, 32, 13], ['r', -8, 0, 9, 72], ['l', 8, 70, 52, 44], ['l', -12, 142, -50, 188], ['l', 14, 142, 54, 184]], walker: [['e', 6, 162, 13, 14], ['r', -15, 64, 32, 88], ['l', 6, 66, 34, 0], ['l', -8, 66, -34, 0], ['e', -36, 118, 25, 28]],
};

const shade = (rect, name, x, y, alpha = .92) => { for (const [kind, a, b, c, d] of SHADE[name]) {
  if (kind === 'r') rect(NIGHT, x + a, y - b - d, c, d, alpha); else if (kind === 'e') for (let v = -d; v < d; v += 5) { const w = c * Math.sqrt(Math.max(0, 1 - ((v + 2.5) / d) ** 2)); rect(NIGHT, x + a - w, y - b - v - 5, 2 * w, 5, alpha); }
  else if (kind === 't') for (let v = 0; v < d; v += 6) { const w = c * (1 - v / d); rect(NIGHT, x + a - w, y - b - v - 6, 2 * w, 6, alpha); } else for (let n = 0; n <= 9; n++) rect(NIGHT, x + mix(a, c, n / 9) - 5, y - mix(b, d, n / 9) - 5, 10, 10, alpha);
} };
const MASONS = [170, 1110, 2290], GUIDE = WISH.rows.map(r => r.from + 110), SIZE = { oak: .5, fir: .5, birch: .55, willow: .58, giant: .78, goblin: 1, posed: .84, mechano: .84, fighter: .84, lamp: 1.6, bioh: .72, dancer: .86, walker: .86 };

export const LOOK = {
  'sun-stair': grey({
    foot, who: { ASKER: ({ him }) => { const x = nearest(MASONS, him.x); return [x, foot(x) - 184]; } },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, m = nearest(MASONS, him.x); glow(m, foot(m) - 100, 70, 90, WARM, .2); k.stand('man', m, foot(m), { turn: .015 * k.beat(3), who: 'asker', says: k.says('ASKER') }, 'stand', PALE);
      for (let n = 0; n < 10; n++) { const x = him.x - 700 + (((n * 211 - him.x) % 1400) + 1400) % 1400; if (x > 0 && x < STAIR.end) show('letter', x, foot(x) - 9, { k: .5, turn: .25 * Math.sin(time * 2.4 + n * 2) - .1, alpha: .5 }); }      
      STAIR.parts.forEach((p, n) => {
        const here = n === room.part; if (n >= room.part) { const y = foot(p.gate); rect(GOLD, p.gate - 3, y - 230, 6, 230, .6); show('slab', p.gate, y, { k: .9 }); }
        for (const f of p.faces) { if (Math.abs(f - him.x) > 700) continue; const ok = room.read.has(f), y = foot(f) - BEHIND, X = f + 96; show('godface', X, y, { k: .98 * SMALL }, ok); if (ok) { glow(X, y - 110, 110, 130, GOLD, .4); show('letter', X, y - 40, { k: .7 }); } else if (here) { const near = Math.abs(him.x - f) < 90; glow(X, y - 4, 90, 18, near ? GREEN : GREY, near ? .7 : .25); } }
        const left = p.letters.length - (here ? room.n + (room.hands.length > 0) : n < room.part ? p.letters.length : 0), y = foot(p.pile); if (Math.abs(p.pile - him.x) < 700) { rect('#6a5a48', p.pile + 20, y - 34, 84, 34, .9); for (let j = 0; j < left * p.letters[0].length; j++) show('letter', p.pile + 62 + 6 * (j % 2), y - 48 - 13 * j, { turn: .08 * (j % 3 - 1) }); if (left) glow(p.pile + 62, y - 60, 70, 60, GOLD, here && !room.hands.length ? .5 + .1 * k.beat(1) : .15); }
      });
      room.hands.forEach((own, i) => {
        const b = room.bright(own, him.x), two = room.hands.length > 1 || room.part === 2, c = two && STAIR.parts[2].letters.some(l => l[1] === own) ? CYAN : GOLD, x = him.x + (two ? (c === CYAN ? 58 : -58) : 0), y = foot(him.x) - 290 + 6 * k.beat(i), lean = room.part === 0 ? .35 * Math.sign(own - him.x) * clamp(Math.abs(own - him.x) / 60) : 0;
        glow(x, y, 40 + 110 * b, 36 + 90 * b, c, .12 + .85 * b); glow(x, y, 30 + 26 * b, 26 + 22 * b, PALE, .7 * b); show('letter', x + 14 * lean, y, { k: 1 + .5 * b, turn: lean + .16 * b * Math.sin(time * (3 + 14 * b)), alpha: .55 + .45 * b }, c);
        for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4 + time * .3, r0 = 44 + 10 * b, r1 = r0 + 58 * b; if (b > .15) for (let s = 0; s < 4; s++) glow(x + mix(r0, r1, s / 3) * Math.cos(a), y + mix(r0, r1, s / 3) * Math.sin(a), 6, 6, c, .8 * b); }      
      });
      const l = room.last; if (l && room.age - l.at < 1) { const t = room.age - l.at; for (let n = 0; n < 12; n++) show('ember', l.x + 96 + 120 * t * Math.cos(n * .52), foot(l.x) - 110 - 120 * t * Math.sin(n * .52), { k: 2, alpha: 1 - t }); }
      const E = STAIR.end - 30; glow(E, foot(E) - 160, 200, 240, GOLD, room.now ? .1 : .5);
    },
  }),

  'sun-wishes': grey({
    who: { ASKER: ({ him }) => [nearest(GUIDE, him.x), FLOOR - 184] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, g = nearest(GUIDE, him.x); k.stand('man', g, FLOOR, { turn: .015 * k.beat(3), who: 'asker', says: k.says('ASKER') }, 'stand', PALE);
      WISH.rows.forEach((q, n) => {
        if (him.x < q.from - 700 || him.x > q.gate + 700) return; const here = n === room.n; if (n >= room.n) { rect(NIGHT, q.gate - 14, FLOOR - 230, 34, 230, .7); rect(GOLD, q.gate, FLOOR - 230, 5, 230, .6); } else glow(q.gate, FLOOR - 110, 60, 140, GREEN, .3);
        q.things.forEach((t, i) => {
          const x = room.at(i, q), w = q.wish, on = here && Math.abs(him.x - x) < 90, sway = w === 1 ? 0 : 3 * k.beat(i + n); if (t.name !== 'lamp') shade(rect, t.name, x + sway, BASE); if (on) rect(PALE, x - 60, BASE + 18, 120, 5, .8);
          if (t.alone) { if (here) return; const f = room.found.find(f => f.name === t.name && Math.abs(f.x - t.x) < 60), u = f ? clamp((room.age - f.at) / 1.2) : 0; if (f) { show(t.name, x, FLOOR - BEHIND, { k: SIZE[t.name] * SMALL, alpha: .9 * u, turn: t.name === 'dancer' ? .12 * Math.sin(time * 4) : 0 }); glow(x, FLOOR - 80, 90, 100, GREEN, .45); } return; }
          if (t.name === 'lamp') { show('lamp', x, FLOOR - 40, { k: 1.6 }); glow(x, FLOOR - 40, 60, 60, GOLD, .4 + .06 * k.beat(i)); return; } show(t.name, x, FLOOR - BEHIND - (w === 2 ? 5 * Math.abs(Math.sin(time * 5 + i)) : 0), { k: SIZE[t.name] * SMALL, turn: w === 1 ? 0 : .02 * k.beat(i) }, ...(t.name === 'fighter' ? [i % 2 ? CYAN : EMBER] : [])); glow(x, FLOOR + 4, 60, 12, [GREEN, VIOLET, EMBER][w], .4);
        });
        if (q.wish === 1) { const x = (q.from + q.gate) / 2; show('flag', x - 200, FLOOR - 236, { k: .7 }, GOLD); show('flag', x + 300, FLOOR - 236, { k: .7 }, GOLD); }
      });
      const w = room.now?.wish ?? WISH.rows.reduce((a, q) => him.x > q.from ? q.wish : a, 0); for (let n = 0; n < 24; n++) { const x = him.x - 600 + (((n * 197 + (w === 2 ? 40 : 8) * time - him.x) % 1200) + 1200) % 1200, t = (time * [.5, .04, .16][w] + n * .618) % 1; if (w === 0) rect(CYAN, x, FLOOR - 640 + 640 * t, 2, 20, .35); else show(w === 1 ? 'mote' : 'ember', x, FLOOR - (w === 2 ? 1 - t : t) * 560, { k: 1.1, alpha: .6 * Math.sin(Math.PI * t) }); }      
      glow(WISH.end - 30, FLOOR - 160, 180, 220, GOLD, room.now ? .1 : .5);
    },
  }),
};
