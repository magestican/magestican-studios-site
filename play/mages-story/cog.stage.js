
import { CHAIR, PIPES, SORT } from './cog.js';
import { FLOOR, box, clamp, grey, mix } from './grey.js';
import { behind } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, WARM } from './ink.js';

const { plate, FAR, NEAR, STEP, MASS, EDGE } = land('cog');
const UP = PIPES.storey, high = n => FLOOR - n * UP, TOP = PIPES.floors.length, RED = '#ff5a4a', LEATHER = '#3a2a20', BELT = FLOOR - 440, HATCH = FLOOR - 274, ARM = 18, SHOULDER = FLOOR - 126, WORN = .75, bare = x => behind(x - 14, FLOOR, x + ARM, SHOULDER);      
export const BOX = { 'cog-sort': box(SORT.end), 'cog-pipes': box(PIPES.end, high(TOP) - 500, 1623 + TOP * UP), 'cog-chair': box(CHAIR.end) };
export const PAINTED = { 'cog-chair': 'cog-chair.webp' };
const hall = (end, top = 60) => (g, r, p, when) => { if (when === 'back') for (let x = -300, n = 0; x < end + 320; x += 380, n++) { r(FAR, x, top, 46, FLOOR - top); r(NEAR, x - 14, top + 40, 74, 18); } };
export const PLATE = {
  'cog-sort': plate(SORT.end, undefined, hall(SORT.end)),
  'cog-pipes': plate(PIPES.end, undefined, (g, r, p, when) => {
    if (when === 'back') { for (const x of [10, 1340]) r(NEAR, x - 14, high(TOP) - 330, 28, TOP * UP + 340); for (const x of [330, 760, 1200]) r(FAR, x, high(TOP) - 330, 30, TOP * UP + 340);
      for (const [x, w, l] of [[130, 58, 1], [900, 74, 2], [1270, 58, 1]]) { r(EDGE, x - 4, high(TOP) - 330, w + 8, TOP * UP + 340); r(MASS, x, high(TOP) - 330, w, TOP * UP + 340); r(EDGE, x + 9, high(TOP) - 330, 5, TOP * UP + 340); for (let n = 0; n <= TOP; n++) { const y = high(n) - 214 - 30 * (l - 1); r(EDGE, x - 14, y, w + 28, 7); r(MASS, x - 14, y + 7, w + 28, 20); r(EDGE, x - 14, y + 27, w + 28, 4); } }      
      for (let n = 0; n < TOP; n++) { const y = high(n) - 268, a = n % 2 ? 158 : 930, z = n % 2 ? 930 : 1290; r(EDGE, a, y - 4, z - a, 42); r(MASS, a, y, z - a, 34); }
      r(EDGE, PIPES.end - 96, high(TOP) - 236, 132, 236); r(MASS, PIPES.end - 86, high(TOP) - 226, 112, 226); return;
    }
    for (let n = 1; n <= TOP; n++) { const hole = PIPES.floors[n - 1].plate, b = n === TOP ? PIPES.end + 100 : 1350; for (const [a, z] of [[-10, hole - 84], [hole + 84, b]]) { r(STEP, a, high(n), z - a, 9); r(NEAR, a, high(n) + 9, z - a, 12); } }
  }, { rise: TOP * UP }),
  'cog-chair': plate(CHAIR.end, undefined, hall(CHAIR.end)),
};

export const LOOK = {
  'cog-sort': grey({
    who: { SORTER: ({ him }) => [sorter(him.x), FLOOR - 184] },
    draw(k) {
      const { room, him, show, glow, rect, time } = k;
      for (let n = 0; n < 9; n++) { const x = n * 460 - 100; show('cog', x, FLOOR - 560, { turn: time * (n % 2 ? .4 : -.4), k: 1.1, alpha: .6 }); }
      SORT.rounds.forEach((r, i) => {
        const a = r.men[0].x - SORT.before, b = r.men.at(-1).x + SORT.after, now = i === room.round, open = k.room['g' + i] = mix(k.room['g' + i] || 0, room.round > i ? 1 : 0, .05);
        for (let x = a + 30; x < b; x += 90) show('cog', x, BELT + 9, { k: .17, turn: now ? time * 2 : 0 }); for (const y of [BELT - 7, BELT + 18]) { rect(EDGE, a, y, b - a, 7, 1); rect(LEATHER, a, y + 1.5, b - a, 5.5, 1); }
        for (let n = 0; n < (b - a) / 60; n++) rect(WARM, a + (n * 60 + (now ? time * SORT.speed : 0)) % (b - a), BELT - 5, 12, 2, .7);      
        show('gate', r.gate, FLOOR - 190 * open, { alpha: 1 - open });
        r.men.forEach((m, j) => {
          const whole = room.whole.has(m.x), up = now && room.up.has(j), t = k.room['t' + m.x] = mix(k.room['t' + m.x] || 0, up ? 1 : 0, .25); k.stand('man', m.x - 14, FLOOR, { turn: .012 * k.beat(m.x), who: `seller${'abc'[(i + j) % 3]}` }, 'stand', CYAN); show('shoulder', ...bare(m.x), { k: WORN }, m.edge); glow(...bare(m.x), 60, 50, whole ? GREEN : WARM, whole ? .3 : .22 + .06 * k.beat(j));
          show('flap', m.x - 70, HATCH, { turn: 1.25 * t }); show('flap', m.x + 70, HATCH, { turn: -1.25 * t, flip: true }); glow(m.x, HATCH, 100, 34, up ? GREEN : RED, up ? .55 : .2);
          if (whole && !room.falls.some(f => f.right && f.x === m.x && room.age - f.t < .6)) show('arm', ...bare(m.x), { k: WORN }, m.edge);
        });
      });
      for (const a of room.arms) if (a.x > room.belt[0] - 20) { show('hanger', a.x, BELT + 28); show('arm', a.x, BELT + 48, { turn: .06 * Math.sin(time * 2 + a.man) }, room.now.men[a.man].edge); glow(a.x, BELT + 90, 70, 90, GOLD, .3); }
      for (const f of room.falls) { const t = (room.age - f.t) / (f.right ? .6 : 1.1); if (t > 1) continue; show('arm', mix(f.x, bare(f.x)[0], Math.min(1, t * 1.2)), mix(BELT + 48, f.right ? bare(f.x)[1] : FLOOR - 30, t * t), { k: f.right ? mix(1, WORN, t) : 1, turn: f.right ? 0 : 2 * t, alpha: f.right ? 1 : 1 - t * t }, f.edge); }
      k.stand('man', sorter(him.x), FLOOR, { turn: .012 * k.beat(2), who: 'sorter', says: k.says('SORTER') }, 'stand', GOLD);
      for (let n = 0; n < 8; n++) { const t = (time * .1 + n * .37) % 1, x = him.x - 800 + (n * 233) % 1600; show('puff', x, FLOOR - 20 - 260 * t, { k: .4 + .9 * t, alpha: .22 * Math.sin(Math.PI * t) }); }
    },
  }),

  'cog-pipes': grey({
    foot: (x, room) => high(room.level),
    who: { STOKER: ({ room }) => [stoker(room), high(room.floor) - 184] },
    draw(k) {
      const { room, him, show, glow, rect } = k, soon = clamp((room.t / PIPES.beat - .55) / .45), since = room.age - (room.beaten ?? -9);
      PIPES.floors.forEach((f, n) => {
        if (Math.abs(n - room.level) > 1.8) return; const y = high(n), now = n === room.floor, share = now ? (since < .9 && room.trip ? room.high : room.share) : 0;
        for (const p of f.pipes) {
          const shut = now && room.shut.has(p), a = now ? k.room['w' + p] = mix(k.room['w' + p] || 0, shut ? 1 : 0, .2) : 0; show('pipe', p, y); const bare = p === f.broken && n >= room.floor && !(now && (k.room.mounted ||= shut)); if (bare) { show('stem', p, y - 56); glow(p, y - 56, 56, 56, room.wheel ? GREEN : RED, .4); } else show('wheel', p, y - 56, { turn: 1.6 * a }, shut ? CYAN : GOLD); if (shut) { show('lid', p, y); glow(p, y - 116, 58, 16, CYAN, .5); }
          if (now && !shut) { glow(p, y - 112, 44 + 30 * soon, 40 + 40 * soon, WARM, .15 + .4 * soon); if (since < 1) show('steam', p, y - 112, { k: (.35 + .75 * share) * Math.min(1, since * 5), alpha: 1 - since }); }
          const left = now ? room.left(p) : null; if (left !== null) for (let m = 0; m < PIPES.again; m++) glow(p - 44 + 22 * m, y - 152, 12, 12, m < left ? GREEN : RED, m < left ? .95 : .25);      
        }
        if (f.twin) for (const m of [-9, 9]) rect(n === room.floor && room.shut.has(f.twin[0]) ? CYAN : GOLD, f.twin[0], y - 56 + m, f.twin[1] - f.twin[0], 2, .6);      
        if (f.broken && n >= room.floor && !room.wheel) { const x = f.plate + 52, h = y - UP / 2 - 118; rect(PALE, x - 1, y - UP + 21, 2, UP / 2 - 160 + 90, .5); show('wheel', x, h, { turn: .12 * k.beat(1) }); glow(x, h, 66, 66, GOLD, .5 + .1 * k.beat(2)); for (let m = 0; m < 6; m++) rect(GOLD, x - 60 - 16 * m, y - UP / 2, 9, 3, .6); }      
        const lift = now && room.trip ? room.level - n : 0, py = y - lift * UP; if (n) show('pipe', f.plate, y + 86, { k: .4 }); show('plate', f.plate, py + 2); glow(f.plate, py + 4, 90, 30, now && !room.others ? GREEN : GOLD, now ? .3 + .35 * soon : .12);
        if (now && since < 1) show('steam', f.plate, py + 190 * share + 6, { k: (.35 + .75 * share) * Math.min(1, since * 5), alpha: .8 * (1 - since) });
      });
      if (room.wheel && !room.mounted && !him.away) { const y = high(room.level) - 128; show('wheel', him.x + 66, y, { turn: .1 * k.beat(4) }); glow(him.x + 66, y, 50, 50, GREEN, .5); }
      const b = Math.max(0, 1 - since * 1.6); glow(690, high(room.level) - 420, 170 + 90 * b, 150 + 80 * b, RED, .1 + .14 * soon + .3 * b);      
      k.stand('man', stoker(room), high(room.floor), { turn: .012 * k.beat(2), who: 'stoker', says: k.says('STOKER') }, 'stand', GOLD); glow(PIPES.end - 30, high(TOP) - 110, 130, 170, WARM, .34 + .05 * k.beat(3));
    },
  }),

  'cog-chair': grey({
    who: { DOCTOR: ({ room }) => [doctor(room), FLOOR - 184] },
    draw(k) {
      const { room, show, glow, time } = k, X = CHAIR.x, side = room.side; for (const [n, x] of [[0, 380], [1, 1420]]) show('cog', x, FLOOR - 470, { turn: time * (n ? .3 : -.3) });
      glow(X, FLOOR - 130, 190, 190, WARM, room.sat ? .14 : .26 + .06 * k.beat(0)); show('chair', X, FLOOR, { k: 1.3 });
      for (const m of [-1, 1]) {
        const from = m < 0 ? 'left' : 'right', comes = side === from || side === 'both', loose = !!side && (side === 'both' || !comes); if (room.sat) { show('strap', X + m * 112, FLOOR - 104, { flip: m < 0 }, loose); if (loose) glow(X + m * 112, FLOOR - 60, 60, 80, GREEN, .45); }
        const at = X + m * mix(330, side === 'both' ? 96 : 44, comes ? room.jar ** 1.3 : 0), y = FLOOR - 176 + 6 * k.beat(m); k.stand('man', at + m * 74, FLOOR, { id: m, turn: -.04 * m * (comes ? 1 : 0), who: 'doctor', says: comes, look: -m }, 'stand', CYAN); if (comes || !room.sat || room.over) show('jar', at, y); if (comes) glow(at, y, 80 + 40 * room.jar, 80 + 40 * room.jar, RED, .3 + .4 * room.jar);
      }
      show('tap', 1290, FLOOR - 210); const t = (time * .7) % 1; show('mote', 1300, FLOOR - 190 + 190 * t * t, { k: 1.8 }); glow(1300, FLOOR + 4, 60 * (1 - t), 10, CYAN, .4 * (1 - t)); glow(CHAIR.end - 40, FLOOR - 110, 130, 170, WARM, room.over ? .4 : .06); if (side) glow(X, FLOOR + 4, 60, 12, PALE, .2);
    },
  }),
};
const nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), sorter = x => nearest([330, 1180, 2060, 2290, 3300], x), stoker = room => [250, 400, 440, 520, 900][room.floor], doctor = room => CHAIR.x + (room.n % 2 ? 1 : -1) * 404;
