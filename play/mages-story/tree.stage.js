
import { ACRE, ASK, SAW } from './tree.js';
import { FLOOR, box, clamp, grey, mix } from './grey.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, PALE, WARM } from './ink.js';

const { plate, NEAR, STEP, MASS, EDGE, NIGHT } = land('tree');
const HALF = Math.PI / 2, [DITCH, BANK] = SAW.ditch;
export const BOX = { 'tree-road': box(SAW.end), 'tree-acre': box(ACRE.end), 'tree-ask': box(ASK.end) };
export const PAINTED = { 'tree-road': 'tree-road.webp', 'tree-ask': 'tree-ask.webp' };
const stumps = (end, step, y = FLOOR) => (g, r, p, when) => { if (when === 'back') for (let x = -280, n = 0; x < end + 300; x += step + (n * 37) % 90, n++) { r(NEAR, x, y - 52 - (n * 13) % 26, 34, 90); r(STEP, x - 2, y - 56 - (n * 13) % 26, 38, 6); } };
export const PLATE = {
  'tree-road': plate(SAW.end, undefined, (g, r, p, when) => { stumps(SAW.end, 170)(g, r, p, when); if (when === 'front') p(NIGHT, [[DITCH, FLOOR - 2], [BANK, FLOOR - 2], [BANK - 40, 1600], [DITCH + 40, 1600]]); }),
  'tree-acre': plate(ACRE.end, undefined, (g, r, p, when) => { if (when !== 'back') return; for (const { lee = [] } of ACRE.trips) for (const x of lee) { p(EDGE, [[x - 128, FLOOR + 8], [x - 76, FLOOR - 60], [x - 66, -200], [x + 66, -200], [x + 76, FLOOR - 60], [x + 128, FLOOR + 8]]); p(MASS, [[x - 118, FLOOR + 8], [x - 68, FLOOR - 62], [x - 59, -200], [x + 59, -200], [x + 68, FLOOR - 62], [x + 118, FLOOR + 8]]); for (const o of [-34, -6, 26]) r(EDGE, x + o, 180 + 40 * Math.abs(o % 7), 4, 420); } }),
  'tree-ask': plate(ASK.end, undefined, stumps(ASK.end, 210)),
};


const sawn = (k, x, m, s, mark = m) => {
  k.show('stump', x, FLOOR); const t = m * HALF * s, y = FLOOR - 30; k.show('trunk', x, y + 30 * (1 - s) + 12 * s, { turn: t });
  if (mark) { const r = 246 , a = x + r * Math.sin(t), b = y - r * Math.cos(t); k.show('serpent', a, b, { turn: t }, m); k.glow(a, b, 80, 60, '#ff5a4a', .22 + .05 * k.beat(x)); }
};
export const LOOK = {
  'tree-road': grey({
    who: { SAWYER: ({ him }) => [at(him.x), FLOOR - 184] },
    draw(k) {
      const { room, show, glow, time } = k;
      for (const t of SAW.trees) { const s = room.at.get(t.x), sway = s === undefined ? .008 * k.beat(t.x) : s < SAW.lean ? .012 * Math.sin(time * 34) : 0; sawn(k, t.x, t.falls || 1, room.lean(t) + sway, t.falls); if (room.falling(t)) { const [a, b] = room.zone(t); glow((a + b) / 2, FLOOR + 4, (b - a) / 2, 26, WARM, .3 * clamp(s * 3)); } }
      sawn(k, SAW.last, 1, room.down(room.his), room.his !== null); if (room.his === null) glow(SAW.last, FLOOR - 150, 70, 80, GOLD, .12 + .08 * k.beat(0));
      k.stand('man', at(k.him.x), FLOOR, { turn: .012 * k.beat(1), who: 'sawyer', says: k.says('SAWYER') });
      for (let n = 0; n < 16; n++) { const t = (time * .06 + n * .31) % 1, x = k.him.x - 800 + (n * 233) % 1600; show('puff', x + 60 * t, FLOOR - 20 - 120 * t, { k: .3 + .5 * t, alpha: .25 * Math.sin(Math.PI * t) }); }      
    },
  }),

  'tree-acre': grey({
    who: { GARDENER: ({ room }) => [gardener(room), FLOOR - 184] },
    draw(k) {
      const { room, him, show, glow, rect, time } = k, windy = ACRE.trips.find(t => t.lee), from = windy.spring - 260;
      if (him.x > from - 700) for (let n = 0; n < 34; n++) { const x = him.x - 800 + (((n * 193 - time * (420 + 60 * (n % 4)) - him.x) % 1600) + 1600) % 1600, y = FLOOR - 40 - (n * 71) % 330; if (x > from && x < windy.tree - 60 && ![windy.spring, ...windy.lee].some(l => Math.abs(x + 45 - l) < ACRE.behind + 45)) { rect(n % 3 ? PALE : GREEN, x, y, 90, 2, .34); if (n % 4 === 0) show('mote', x, y - 5 * Math.sin(time * 9 + n), { k: 2.2, alpha: .9 }); } }      
      ACRE.trips.forEach(({ spring, tree, roots, leak, lee = [] }, n) => {
        const fed = n < room.round; show('spring', spring, FLOOR); glow(spring, FLOOR - 44, 90, 60, WARM, n === room.round ? .3 + .08 * k.beat(n) : .08); for (const r of roots) { show('root', r, FLOOR + 4, { k: 1.9 }); glow(r, FLOOR + 2, 80, 20, GREEN, .16 + .08 * Math.sin(time * 1.4 - r * .01)); }
        for (const l of [spring, ...lee]) if (lee.length && Math.abs(l - him.x) < 900) { const here = Math.abs(him.x - l) < ACRE.behind; rect(here ? GREEN : GOLD, l - ACRE.behind, FLOOR + 5, 2 * ACRE.behind, 5, n === room.round ? .85 : .2); glow(l, FLOOR - 90, 90, 130, here ? GREEN : GOLD, n === room.round ? .16 : .04); }      
        show('beech', tree, FLOOR, { turn: .012 * k.beat(n) }, fed); if (fed) glow(tree, FLOOR - 230, 190, 130, GREEN, .22); if (leak && n === room.round && room.cup && !him.away) show('mote', him.x + 60 * him.face, FLOOR - 100 + 90 * ((time * 1.4) % 1), { k: 1.2 });
      });
      k.stand('man', gardener(room), FLOOR, { turn: .012 * k.beat(2), who: 'gardener', says: k.says('GARDENER') }, 'stand', GREEN);
      if (room.cup && !him.away) { const x = him.x + 40 * him.face, y = FLOOR - 92, a = room.swing * .62 * Math.sin(time * 7); show('cup', x, y); show('drop', x + 24 * a, y - 14 - 12 * room.cup, { turn: a, k: .5 + .5 * room.cup }); glow(x, y - 26, 60 + 60 * room.swing, 50 + 50 * room.swing, room.swing > .55 ? WARM : GOLD, .25 + .3 * room.swing); }
      if (room.spilt && room.age - room.spilt.t < 1.6) { const t = (room.age - room.spilt.t) / 1.6; glow(room.spilt.x + 60, FLOOR + 4, 50 + 120 * t, 18, WARM, .6 * (1 - t)); for (let n = 0; n < 8; n++) show('mote', room.spilt.x + 60 + (n - 3.5) * 26 * t, FLOOR - 90 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - n * .08), { alpha: 1 - t }); }
    },
  }),

  'tree-ask': grey({
    who: { BIOH: [ASK.bioh + 190, FLOOR - 170] },
    draw(k) {
      const { room, show, glow } = k, grown = k.room.grown ||= ASK.stumps.map(() => 0);
      ASK.stumps.forEach((x, i) => {
        const back = room.lit?.i === i && room.age - room.lit.t < 1.4, name = back ? room.lit.tree : room.trees[i]; grown[i] = mix(grown[i], room.shown(i) ? 1 : 0, .09); if (back || name) show('stump', x, FLOOR);
        if (name && grown[i] > .02) { show(name, x, FLOOR - 28, { k: .2 + .42 * grown[i], alpha: grown[i], turn: .015 * k.beat(i) }); glow(x, FLOOR - 130, 90, 120, GREEN, .16 * grown[i]); }
      });
      const b = ASK.bioh + 190; glow(b, FLOOR - 120, 210, 190, GREEN, .12 + .03 * k.beat(0)); if (!k.folk.lay('bioh', b, FLOOR, { k: 1.05, says: k.says('BIOH') })) show('bioh', b, FLOOR, { k: 1.05 + .012 * k.beat(0) });
      if (room.asked && !k.him.away) { const x = k.him.x, leaf = room.asked === 'leaf'; show(room.asked, x, FLOOR - (leaf ? 262 : 250) + 4 * k.beat(1), { k: leaf ? .9 : .34 }); glow(x, FLOOR - 300, 90, 80, WARM, .24); }
      if (room.q?.ask === 'leaf' || room.over) { show('leaf', ASK.bioh, FLOOR, { turn: .06 * k.beat(3), k: .8 }); glow(ASK.bioh, FLOOR - 36, 70, 60, CYAN, .3); }
      if (room.stood > .1) glow(k.him.x, FLOOR + 4, 60 + 60 * room.stood, 20, GOLD, .5);
    },
  }),
};

const SEATS = [250, 1130, 2480, 3650, 4960], at = x => SEATS.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
const gardener = room => [180, 1290, 2590, 4190, 5850][room.round];
