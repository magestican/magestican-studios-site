
import { BOY, TENTS, TRENCH, WHO } from './rib.js';
import { FLOOR, box, clamp, grey, mix } from './grey.js';
import { BEHIND, SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, VIOLET, WARM } from './ink.js';

const { plate, FAR, NEAR, NIGHT, STEP } = land('rib');
const RED = '#ff5a4a', HIS = FLOOR - 374, MINE = FLOOR - 252, SIDE = 262, HUNG = { drum: .95, helmet: .85, lamp: 1.3, map: .95, bugle: .9, sword: .85, barrel: .9, order: .92 };
export const BOX = { 'rib-trench': box(TRENCH.end), 'rib-tents': box(TENTS.end), 'rib-boy': box(BOY.end) };
export const PAINTED = { 'rib-boy': 'rib-boy.webp' };
const middle = t => (t[0].x + t.at(-1).x) / 2;

const tent = (r, p, m, foot, edge, top, half, [cloth, light, dark]) => {
  const up = half - 30, n = 12, w = 2 * up / n; p(cloth, [[m - half, foot], [m - up, edge], [m + up, edge], [m + half, foot]]); p(dark, [[m - half + 34, foot], [m - up + 14, edge], [m + up - 14, edge], [m + half - 34, foot]]);
  p(cloth, [[m - up - 14, edge + 2], [m - 26, top], [m + 26, top], [m + up + 14, edge + 2]]); for (let i = 0; i < n; i++) { const x = m - up + w * i, q = i % 2 ? light : cloth; p(q, [[x, edge], [x + w, edge], [x + w / 2, edge + 22]]); if (i % 2) p(light, [[x, edge], [x + w, edge], [mix(x + w, m, (edge - top) / 190 * .5), top], [mix(x, m, (edge - top) / 190 * .5), top]]); }
};
export const PLATE = {
  'rib-trench': plate(TRENCH.end, undefined, (g, r, p, when) => { if (when !== 'back') return; const e = TRENCH.end + 320; r(FAR, -320, FLOOR - 330, e + 320, 340); for (let x = -300, n = 0; x < e; x += 64, n++) r(n % 2 ? NEAR : FAR, x, FLOOR - 318 + 10 * (n % 3), 58, 330); for (const y of [90, 230]) r(STEP, -320, FLOOR - y, e + 320, 10); for (let x = -260; x < e; x += 420) r(STEP, x, FLOOR - 340, 22, 340); }),
  'rib-tents': plate(TENTS.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; for (const { things: t } of TENTS.parts) {
      const m = middle(t); r(STEP, m - 5, FLOOR - 580, 10, 120); p('#d0506a', [[m + 5, FLOOR - 578], [m + 84, FLOOR - 556], [m + 5, FLOOR - 532]]); tent(r, p, m, FLOOR - 320, HIS - 44, FLOOR - 500, SIDE - 34, ['#7a4a86', '#a06cae', '#2a1734']);      
      p(STEP, [[m - 420, FLOOR], [m - 330, FLOOR - 200], [m - 250, FLOOR - 322], [m + 250, FLOOR - 322], [m + 330, FLOOR - 200], [m + 420, FLOOR]]); p(FAR, [[m - 408, FLOOR], [m - 322, FLOOR - 196], [m - 246, FLOOR - 312], [m + 246, FLOOR - 312], [m + 322, FLOOR - 196], [m + 408, FLOOR]]);
      tent(r, p, m, FLOOR, MINE - 40, FLOOR - 318, SIDE, ['#8a6a2c', '#c49a48', '#33240f']);
    }
  }),
  'rib-boy': plate(BOY.end, undefined, (g, r, p, when) => { if (when !== 'back') return; for (let x = -200, n = 0; x < BOY.end + 300; x += 170, n++) { r(STEP, x, FLOOR - 40 - 12 * (n % 3), 5, 60); r(STEP, x - 14, FLOOR - 44 - 12 * (n % 3), 33, 14); } }),
};
const nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), officer = x => nearest(TENTS.parts.flatMap(p => [p.cart ? p.cart - 70 : p.things[0].x - 170, p.gate + 90]), x);
const BODY = { lift: 'bioh', hold: 'mechano', crouch: 'goblin' }, SHAPE = { lift: 'giant', hold: 'mechano', crouch: 'goblin' }, NAME = { BIOH: 'lift', MECHANO: 'hold', GOBLIN: 'crouch' }, HEAD = { lift: 160, hold: 178, crouch: 108 };

export const LOOK = {
  'rib-trench': grey({
    who: Object.fromEntries(Object.entries(NAME).map(([n, w]) => [n, ({ room }) => [room.at[w], FLOOR - HEAD[w]]])),
    draw(k) {
      const { room, show, glow, rect, time, him } = k;
      for (let n = 0; n < 11; n++) { const x = n * 430 - 60; if (Math.abs(x - him.x) < 1100) show('flag', x, FLOOR - 330, { k: .6, turn: .07 * k.beat(n) }, n % 2 ? RED : CYAN); }
      TRENCH.parts.forEach((p, i) => {
        for (const j of p.jobs) {
          const done = i < room.part || i === room.part && room.works(j.who), a = k.room['j' + j.x] = mix(k.room['j' + j.x] || 0, done ? 1 : 0, .08), X = j.x; if (Math.abs(X - him.x) > 1100) continue;
          if (j.who === 'lift') show('beam', X + 60 * (1 - a), mix(FLOOR - 66, FLOOR - 252, a), { turn: -.42 * (1 - a) }); else if (j.who === 'hold') { const drop = done ? 0 : Math.abs(((time * .5) % 1) - .5) * 2; rect(STEP, X - 66, FLOOR - 330, 12, 330, 1); rect(STEP, X + 54, FLOOR - 330, 12, 330, 1); show('slab', X, FLOOR - mix(6 + 54 * drop ** 3, 234, a)); } else show('holed', X + 60, FLOOR - 300 * a, { alpha: 1 - a });
          glow(X, FLOOR + 4, 80, 14, done ? GREEN : GOLD, i === room.part ? (done ? .5 : .35 + .1 * k.beat(1)) : .1);
          if (!done && i === room.part) { const w = SHAPE[j.who]; show(w, X - 6, FLOOR, { alpha: .2 + .06 * k.beat(2), k: j.who === 'lift' ? .85 : 1 }, true); }      
        }
      });
      for (const w of WHO) { const x = room.at[w], work = room.works(w) && Math.abs(room.to[w] - x) < 6, mine = room.with === w; if (mine) { glow(x, FLOOR + 4, 80, 16, GREEN, .5); for (let n = 1; n < 5; n++) glow(mix(him.x, x, n / 5), FLOOR - 92 + 10 * Math.sin(Math.PI * n / 5), 10, 10, GREEN, .8); } glow(x, FLOOR - 90, 90, 100, { lift: GREEN, hold: GOLD, crouch: VIOLET }[w], .1); if (!k.folk.lay(BODY[w], x, FLOOR, { id: w, k: 1 / SMALL, says: work })) show(SHAPE[w], x, FLOOR, { k: w === 'lift' ? .85 : 1, turn: .012 * k.beat(HEAD[w]) }, work || !mine && w !== 'lift' && Math.sin(time * .8 + HEAD[w]) > .55); }
      for (let n = 0; n < 40; n++) { const t = (time * 1.1 + n * .618) % 1, x = him.x - 700 + (n * 173) % 1400; rect(CYAN, x - 14 * t, FLOOR - 620 + 620 * t, 1.6, 26, .22); }      
      glow(TRENCH.end - 30, FLOOR - 110, 130, 170, WARM, room.now ? .08 : .4);
    },
  }),

  'rib-tents': grey({
    at: () => MINE + 40,
    who: { OFFICER: ({ him }) => [officer(him.x), FLOOR - 184] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k;
      TENTS.parts.forEach((p, i) => {
        const now = i === room.part, m = middle(p.things), up = SIDE - 78, burns = !now || room.burns; if (Math.abs(m - him.x) > 1100) return; for (const [y, c, w] of [[HIS - 38, VIOLET, up], [MINE - 36, GOLD, up + 34]]) rect(c, m - w, y, 2 * w, 3, burns || c === GOLD ? .7 : .2);
        if (p.kind === 'dark') { const x = m - up - 2, y = HIS - 6, left = TENTS.lit - room.age % TENTS.every, low = burns && left < .7 ? .5 + .5 * Math.sin(time * 30) : 1; show('lamp', x, y, { k: 1.2, alpha: burns ? 1 : .35 }); if (burns) { glow(x, y, 80, 80, GOLD, .6 * low); glow(m, HIS, up + 40, 60, WARM, .2 * low); } else rect(NIGHT, m - up - 34, HIS - 40, 2 * up + 68, 92, .72); }      
        for (const t of p.things) {
          if (Math.abs(t.x - him.x) > 900) continue; const found = room.found.get(t.x), u = found === undefined ? 0 : clamp((room.age - found) / .6), sway = .05 * Math.sin(time * 1.1 + t.x), under = now && Math.abs(t.x - him.x) < 90;
          for (const [y, there, c] of [[HIS, t.up, VIOLET], [MINE, t.low, GOLD]]) { rect(c, t.x - 1, y - 38, 3, 10, .9); const his = y === HIS, seen = his && !burns ? .1 : 1; show(t.name, t.x, y + 2, { k: HUNG[t.name] * (his ? .86 : 1), turn: sway + (his && t.turned ? Math.PI * (1 - u) : 0), alpha: (there ? 1 : u) * seen }); if (!there && u) glow(t.x, y, 60, 46, GREEN, .5 * u); else glow(t.x, y, 56, 42, under ? PALE : c, under ? .26 : .1); if (there && u) glow(t.x, y, 60, 46, GREEN, .4 * u); }
          if (under) rect(PALE, t.x - 60, FLOOR + 6, 120, 3, .5);
        }
        if (p.cart) { const X = p.cart + 92, left = p.brings.filter(n => now ? n !== room.holds && room.asked.some(t => t.name === n) : i > room.part); show('cart', X, FLOOR); left.forEach((n, j) => { show(n, X - 44 + 44 * j, FLOOR - 122, { k: .62 }); if (now && !room.holds && n === room.brings) glow(X - 44 + 44 * j, FLOOR - 122, 44, 40, GREEN, .6 + .1 * k.beat(1)); }); if (now) rect(room.holds ? GREY : GREEN, p.cart - 40, FLOOR + 6, 80, 4, .7); }      
        const open = k.room['g' + i] = mix(k.room['g' + i] || 0, room.part > i ? 1 : 0, .05); show('gate', p.gate, FLOOR - 190 * open, { alpha: 1 - open });
      });
      if (room.holds && !him.away) { show(room.holds, him.x + 72, FLOOR - 128, { k: .8, turn: .05 * k.beat(3) }); glow(him.x + 72, FLOOR - 128, 56, 50, GREEN, .5); }
      const o = officer(him.x); k.stand('man', o, FLOOR, { turn: .012 * k.beat(2), who: 'officer', says: k.says('OFFICER') }, 'stand', CYAN); if (!k.folk.has('officer')) show('helmet', ...k.by(o, FLOOR, o, FLOOR - 206), { k: .62 * SMALL });
      for (let n = 0; n < 6; n++) glow(him.x - 700 + 280 * n + 30 * k.beat(n), FLOOR - 560, 160, 50, VIOLET, .07); glow(TENTS.end - 30, FLOOR - 110, 130, 170, WARM, room.now ? .08 : .4);
    },
  }),

  'rib-boy': grey({
    who: { GOBLIN: ({ room }) => [room.goblin, FLOOR - 108], BOY: ({ room }) => room.has ? [room.goblin + 40, FLOOR - 70] : [BOY.boy + 70, FLOOR - 20] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, R = room.home ? 700 : room.reach, X = him.x, lit = room.lit || room.home, dark = room.has ? .82 : .66, y = FLOOR - 120 - 130 * room.arm;
      for (let n = 0; n < 10; n++) { const x = 180 + n * 370; if (Math.abs(x - X) < 1000) show('flag', x, FLOOR, { k: .8, turn: .3 * (n % 2 ? 1 : -1) + .03 * k.beat(n), alpha: .8 }, n % 2 ? RED : CYAN); }
      if (!room.has) { if (!k.folk.lay('boy', BOY.boy + 80, FLOOR - BEHIND, { look: 0 })) show('boy', BOY.boy + 110, FLOOR - BEHIND, { k: SMALL }); glow(BOY.boy + 110, FLOOR - 14 - BEHIND, 90, 40, GREEN, .3 + .08 * k.beat(0)); }
      for (const m of [-1, 1]) { rect(NIGHT, m < 0 ? X - 2200 : X + R + 70, -600, 2130 - R, 2400, dark); rect(NIGHT, m < 0 ? X - R - 70 : X + R + 35, -600, 35, 2400, dark * .66); rect(NIGHT, m < 0 ? X - R - 35 : X + R, -600, 35, 2400, dark * .33); if (room.has && !room.home) for (let n = 0; n < 5; n++) glow(X + m * (R + 90 + 26 * Math.sin(time * .7 + n * 2)), FLOOR - 40 - 90 * n, 70, 60, '#5a2430', .5); }
      glow(X, FLOOR - 90, R, 190, WARM, .13 + .13 * room.arm); glow(X, FLOOR + 4, R, 16, WARM, .5); glow(X, y, 46, 46, GOLD, .3 + .5 * room.arm);
      if (room.goblin > BOY.tires && !room.home) for (let n = 0; n < 5; n++) glow(X - 44 + 22 * n, FLOOR + 40, 11, 11, n < Math.ceil(room.arm * 5) ? GOLD : RED, n < Math.ceil(room.arm * 5) ? .95 : .3);      
      const g = room.goblin, going = lit && !(g >= BOY.boy && !room.has); glow(g, FLOOR - 70, 60, 70, GREEN, lit ? .16 : .3); if (!k.folk.lay('goblin', g, FLOOR - BEHIND + (going ? 3 * Math.abs(Math.sin(time * 6)) : 0), { id: 'goblin', look: going ? 1 : g >= BOY.boy && !room.has ? 1 : undefined, says: !lit || g >= BOY.boy && !room.has })) show('goblin', g, FLOOR - BEHIND + (going ? 3 * Math.abs(Math.sin(time * 6)) : 0), { turn: going ? .05 * Math.sin(time * 6) : 0, k: 1.05 * SMALL }, !lit || g >= BOY.boy && !room.has); if (room.has) { const jar = k.by(g, FLOOR, g + 42, FLOOR - 66); show('jar', ...jar, { k: .5 * SMALL }); glow(...jar, 46, 46, GREEN, .6 + .15 * k.beat(4)); }
      for (let n = 0; n < 36; n++) { const t = (time * (.05 + .01 * (n % 4)) + n * .618) % 1, x = X - 700 + (((n * 197 + 40 * Math.sin(time * .4 + n) - X) % 1400) + 1400) % 1400; show('mote', x, FLOOR - 560 + 560 * t, { k: .7, alpha: .5 * Math.sin(Math.PI * t) }); }      
      glow(BOY.end - 30, FLOOR - 110, 130, 170, WARM, room.home ? .45 : .12);
    },
  }),
};
