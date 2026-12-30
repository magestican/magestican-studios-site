
import { MINUTE, POSE, STREET } from './eye.js';
import { FLOOR, RED, box, clamp, ease, grey, mix } from './grey.js';
import { BEHIND, SMALL } from './folk.js';
import { land } from './lands.js';
import { CYAN, GOLD, GREEN, GREY, PALE, VIOLET, WARM } from './ink.js';

const { plate, FAR, NEAR, NIGHT, STEP } = land('eye');
const HIGH = 300, WOOD = '#6a5a44', BEAM = '#8b7960', LIT = '#8ba0a8', TAU = Math.PI * 2, nearest = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
export const BOX = { 'eye-street': box(STREET.end), 'eye-pose': box(POSE.end), 'eye-minute': box(MINUTE.end) };
export const PAINTED = { 'eye-minute': 'eye-minute.webp' };

const shadow = (p, col, x, y, m, arm) => {
  const s = l => p(col, l.map(([a, b]) => [x + a * m, y + b])); s(Array.from({ length: 20 }, (_, n) => [18 * Math.cos(TAU * n / 20), -190 + 21 * Math.sin(TAU * n / 20)])); s([[12, -198], [38, -186], [12, -180]]); s([[-22, -166], [22, -166], [34, -58], [20, 0], [-20, 0], [-34, -58]]); s([[10, 0], [44, 0], [40, -12], [10, -16]]);
  s(arm ? [[8, -160], [22, -148], [72, -236], [58, -244]] : [[14, -158], [28, -150], [36, -84], [24, -82]]);
};
export const PLATE = {
  'eye-street': plate(STREET.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; for (const [a, b] of STREET.walls) { r(NEAR, a, FLOOR - 330, b - a, 330); r(STEP, a - 8, FLOOR - 338, b - a + 16, 12); for (let x = a + 30, n = 0; x < b - 60; x += 80, n++) r(FAR, x, FLOOR - 270 + 30 * (n % 2), 44, 56); }
  }),
  'eye-pose': plate(POSE.end, undefined, (g, r, p, when) => {
    if (when === 'back') { for (let x = -300; x < POSE.end + 320; x += 200) { r(FAR, x, FLOOR - 400, 26, 400); r(FAR, x - 14, FLOOR - 414, 54, 16); } r(FAR, -320, FLOOR - 440, POSE.end + 640, 28); return; }
    for (const { x, face, arm, mirror } of POSE.stones) {
      const w = x + WALL; if (mirror) { r('#7d6a3a', w - 88, FLOOR - 318, 176, 318); r('#33546e', w - 76, FLOOR - 304, 152, 292); shadow(p, '#a9c6d8', w, FLOOR - 32, -face, arm); } else { r(LIT, w - 86, FLOOR - 310, 172, 310); shadow(p, NIGHT, w, FLOOR - 32, face, arm); }
      r(STEP, x - 74, FLOOR - 24, 148, 24); r('#8a9ca4', x - 84, FLOOR - 30, 168, 9);
    }
  }),
  'eye-minute': plate(MINUTE.end, undefined, (g, r, p, when) => {
    if (when !== 'back') return; for (let x = -280, n = 0; x < MINUTE.end + 300; x += 260, n++) { const h = 330 + 36 * (n % 3); r(n % 2 ? NEAR : FAR, x, FLOOR - h, 236, h); p(n % 2 ? FAR : NEAR, [[x - 10, FLOOR - h], [x + 118, FLOOR - h - 90], [x + 246, FLOOR - h]]); for (const o of [40, 150]) r(NIGHT, x + o, FLOOR - h + 40, 46, 60); }
  }),
};
const PAINTERS = [170, 1330, 3300, 5290], STATUES = POSE.stones.map(s => s.x - 190), CLOCK = FLOOR - 322, BESIDE = 78, WALL = 108, MECHS = MINUTE.parts.map(p => p.from + 120);


const eye = ({ show, glow, him, beat }, seen, k = .85, x = him.x + 70, mid = FLOOR - 372) => {
  const y = mid + 4 * beat(1); glow(x, y, 250 * k, 130 * k, seen ? RED : CYAN, .12 + .3 * seen); show('eyeball', x, y, { k }); const a = clamp((him.x - x) / 200, -1, 1); show('iris', x + 26 * a, y + 8, { k: k * (1 - .35 * seen) }, seen > .1 ? RED : CYAN); glow(x + 26 * a, y + 8, 40 * k, 40 * k, seen > .1 ? RED : PALE, .4 + .5 * seen);
};
export const LOOK = {
  'eye-street': grey({
    who: { PAINTER: ({ him }) => [nearest(PAINTERS, him.x), FLOOR - 184] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, seen = clamp(room.seen / STREET.sees); eye(k, seen);
      for (const f of room.fronts) {
        const u = ease(clamp(f.t / STREET.swing)), w = STREET.wide * mix(-f.side, f.side, u), x0 = Math.min(f.x, f.x + w), W = Math.abs(w), near = Math.abs(f.x - him.x) < 90; if (Math.abs(f.x - him.x) > 900) continue;
        rect(WOOD, x0, FLOOR - HIGH, W, HIGH, 1); for (let n = 0; n <= 4; n++) rect(BEAM, x0 + (W - 8) * n / 4, FLOOR - HIGH, 8, HIGH, 1); for (const y of [40, 150, 270]) rect(BEAM, x0, FLOOR - y, W, 9, 1); rect(BEAM, x0 - 4, FLOOR - HIGH - 12, W + 8, 14, 1);      
        for (const y of [104, 214]) for (const o of [.25, .75]) rect(NIGHT, x0 + W * o - 20 * W / STREET.wide, FLOOR - y - 40, 40 * W / STREET.wide, 50, 1);
        rect(GOLD, f.x - 6, FLOOR - HIGH - 22, 12, HIGH + 22, 1); show('wheel', f.x, FLOOR - 262, { k: .7, turn: 3 * u * f.side }, near ? GREEN : GOLD); glow(f.x, FLOOR - 262, 50, 50, near ? GREEN : GOLD, near ? .6 : .3 + .08 * k.beat(2));
      }
      const [a, b] = [3, 4].map(n => room.fronts[n].x); if (Math.abs(him.x - (a + b) / 2) < 900) { for (let n = 0; n < 40; n++) { const t = (n + .5) / 40; rect(GREEN, mix(a, b, t) - 7, FLOOR - HIGH - 22 + 26 * Math.sin(Math.PI * t) + 2 * k.beat(n), 13, 4, .9); } }      
      const hid = room.hides(him.x); glow(him.x, FLOOR + 4, 80, 16, hid ? GREEN : RED, hid ? .3 : .3 + .6 * seen);
      if (!hid && !room.held) for (let n = 0; n < 8; n++) { const t = n / 7, q = 4 * seen; glow(mix(him.x + 70, him.x, t) + 3 * q * Math.sin(time * 34 + n), mix(FLOOR - 390, FLOOR - 120, t), 16 + 34 * t, 30, RED, .16 + .3 * seen); }
      for (let n = 0; n < 6; n++) { const x = him.x - 700 + ((n * 251 - him.x) % 1500 + 1500) % 1500; rect(n % 2 ? CYAN : PALE, x, FLOOR - 352 + 8 * Math.sin(time * 1.2 + n), 26, 34, .16); }      
      const p = nearest(PAINTERS, him.x); k.stand('man', p, FLOOR, { turn: .015 * k.beat(3), who: 'painter', says: k.says('PAINTER') }, 'stand', CYAN); if (!k.folk.has('painter')) show('brush', ...k.by(p, FLOOR, p + 34, FLOOR - 96), { k: SMALL, turn: .3 * k.beat(5) }); glow(STREET.end - 30, FLOOR - 110, 130, 170, WARM, .34);
    },
  }),

  'eye-pose': grey({
    foot: (x, room) => FLOOR - (POSE.stones.some(s => Math.abs(s.x - x) < 80) ? 30 : 0),
    at: () => FLOOR - 160,
    who: { STATUE: ({ him }) => [nearest(STATUES, him.x), FLOOR - 200] },
    draw(k) {
      const { room, show, glow, rect, time, him } = k, now = room.now, on = room.on(him.x), foot = FLOOR - (on ? 30 : 0);
      for (const [i, x] of STATUES.entries()) { rect(STEP, x - 35, FLOOR - BEHIND - 18, 70, 18, 1); if (!k.folk.lay('statue', x, FLOOR - BEHIND - 17, { look: i % 2 ? 1 : -1, says: i % 3 === 1 })) show('posed', x, FLOOR - BEHIND - 18, { k: SMALL }, i % 2 ? 1 : -1, i % 3 === 1, GREY); }
      POSE.stones.forEach((s, i) => {
        if (Math.abs(s.x - him.x) > 900) return; const open = k.room['g' + i] = mix(k.room['g' + i] || 0, room.n > i ? 1 : 0, .05); show('gate', s.gate, FLOOR - 190 * open, { alpha: 1 - open });
        if (i === room.n) { glow(s.x, FLOOR - 26, 110, 20, on ? GREEN : GOLD, .4 + .1 * k.beat(1)); if (s.mirror) glow(s.x + WALL - 40 + 12 * k.beat(2), FLOOR - 210, 20, 110, PALE, .2); } else if (i < room.n) { show('posed', s.x, FLOOR - 30, { alpha: .35 }, s.face, s.arm, GOLD); }
      });
      if (now && Math.abs(now.x - him.x) < 330) {      
        const good = on && room.right(him.x), c = on ? (good ? GREEN : GOLD) : GREY; show('point', him.x + 50 * room.face, foot - 192, {}, room.face, c); glow(him.x + 50 * room.face, foot - 192, 26, 26, c, .4); show('lifted', him.x, foot, {}, room.face, room.arm, c);
      }
      const warden = (x, up, m = -1) => { k.stand('man', x, FLOOR, { id: 'warden', turn: .03 * Math.sin(time * 5), who: 'warden', look: m, says: up > .5 }, 'stand', VIOLET); if (!k.folk.has('warden')) show('helmet', ...k.by(x, FLOOR, x, FLOOR - 206), { k: .55 * SMALL }); const [lx, y] = k.by(x, FLOOR, x + 46 * m, FLOOR - 110 - 90 * up); show('lamp', lx, y, { k: SMALL }); glow(lx, y, 80 + 60 * up, 80 + 60 * up, GOLD, .5); glow(x + 130 * m, FLOOR - 90, 150, 120, WARM, .14 + .3 * up); };
      if (room.warden) warden(room.warden.x, clamp(room.warden.t / POSE.lifts)); for (const p of room.passed) { const t = room.age - p.at, x = p.x - 190 * t; if (x > him.x - 700) warden(x, Math.max(0, 1 - 2 * t)); }
      for (let n = 0; n < 5; n++) { const t = time * .3 + n * 1.3, x = him.x - 500 + 240 * n; show('puff', x + 20 * Math.sin(t), FLOOR - 410 + 8 * Math.cos(t * 1.7), { k: .35, alpha: .5 }); }      
      glow(POSE.end - 30, FLOOR - 110, 130, 170, WARM, now ? .08 : .4);
    },
  }),

  'eye-minute': grey({
    who: { MECHANO: ({ him }) => [nearest(MECHS, him.x), FLOOR - 178] },
    draw(k) {
      const { room, show, glow, rect, him } = k, t = room.t, flash = clamp(1 - (room.age - (room.turned ?? -9)) / .8), last = MINUTE.parts.at(-1);
      MINUTE.parts.forEach((p, i) => {
        const now = i === room.part, over = i < room.part, open = k.room['g' + i] = mix(k.room['g' + i] || 0, over ? 1 : 0, .05); if (Math.abs((p.from + p.gate) / 2 - him.x) > 1300) return; show('gate', p.gate, FLOOR - 190 * open, { alpha: 1 - open }); const did = n => over || now && room.did.has(n);
        for (const o of p.things) {
          const ripe = now && !did(o.name) && room.ripe(o), warn = now && !did(o.name) && t > o.a - 1.7 && t < o.a, X = o.x + BESIDE, u = clamp((t - o.a) / (o.b - o.a)), gone = t > o.b && !did(o.name);
          if (ripe) { glow(X, FLOOR - 110, 90, 90, GREEN, .5); show('halo', X, FLOOR - 110, { k: 1.25 - .5 * u }, GREEN); } else if (warn) { glow(X, FLOOR - 110, 80, 80, GOLD, .25 + .2 * Math.sin(t * 12)); show('halo', X, FLOOR - 110, { k: 1.7 - .45 * clamp((t - o.a + 1.7) / 1.7) }, GOLD); } if (!over) glow(o.x, FLOOR + 4, 70, 14, did(o.name) ? GREEN : ripe ? GREEN : GOLD, now ? .4 : .1);
          if (o.name === 'cup') { show('table', X, FLOOR); const slide = clamp((t - o.a + 1.7) / 1.7), y = did(o.name) ? FLOOR - 84 : gone ? FLOOR - 4 : FLOOR - 84 + 80 * u * u; if (gone) { for (const m of [-1, 0, 1]) rect(PALE, X + 60 + 16 * m, FLOOR - 7, 10, 6, .9); } else show('cup', X + (did(o.name) ? 0 : 46 * slide + 14 * u), y, { turn: did(o.name) ? 0 : .9 * u }); k.stand('man', X + 130, FLOOR, { turn: gone ? .25 + .06 * k.beat(6) : .02 * k.beat(2), who: 'waiter' }, 'stand', CYAN); }
          if (o.name === 'loaf') { show('pane', X, FLOOR - 316, { k: 1.1 }, WARM); if (!did(o.name)) show('loaf', X, gone ? FLOOR - 8 : mix(FLOOR - 280, FLOOR - 60, ease(u)), { turn: gone ? 0 : 2 * u }); }
          if (o.name === 'dog') { const up = did(o.name) || t > o.a - .4 && t < o.b + .4; show('dog', over ? X + 140 : X + 50, FLOOR, { turn: .015 * k.beat(1) }, up); if (did(o.name)) show('loaf', X + 20, FLOOR - 12); else if (!up) glow(X + 20, FLOOR - 60 - 10 * k.beat(1), 16, 16, PALE, .3); }
          if (o.name === 'key') { show('pane', X, FLOOR - 316, { k: 1.1 }, t > o.a - 1.7 && t < o.b ? WARM : GREY); if (!did(o.name) && t > o.a - .6) show('key', X, gone ? FLOOR - 8 : mix(FLOOR - 270, FLOOR - 60, ease(u)), { k: .9, turn: gone ? 0 : 3 * u }); }
          if (o.name === 'cart') { const roll = did(o.name) ? .35 : clamp((t - o.a + 1.7) / (o.b - o.a + 1.7)); show('cart', X - 130 + 290 * (gone ? 1 : roll), FLOOR); }
          if (o.name === 'lock') { const turned = did(o.name) || ripe || warn && t > o.a - .4; k.stand('man', X + 96, FLOOR, { look: turned ? 1 : -1, who: 'warden' }, 'stand', VIOLET); if (!k.folk.has('warden')) show('helmet', ...k.by(X + 96, FLOOR, X + 96, FLOOR - 206), { k: .55 * SMALL }); show('point', X + 96 + (turned ? 44 : -44), FLOOR - 180, {}, turned ? 1 : -1, turned ? GREEN : RED); show('pane', X, FLOOR - 100, { k: .7 }, GOLD); if (did(o.name)) show('key', X, FLOOR - 100, { k: .7 }); }
        }
      });
      const m = nearest(MECHS, him.x); glow(m, FLOOR - 200, 120, 100, CYAN, .22 + .05 * k.beat(0)); rect(STEP, m - 46, FLOOR - BEHIND - 40, 92, 40, 1); if (!k.folk.lay('mechano', ...k.by(m, FLOOR, m, FLOOR - 42), { id: 'square' })) show('mechano', ...k.by(m, FLOOR, m, FLOOR - 42), { k: SMALL });      
      if (room.now) {      
        const x = him.x + 170, R = 40, at = s => TAU * s / MINUTE.secs - Math.PI / 2, dot = (s, r) => [x + r * Math.cos(at(s)), CLOCK + r * Math.sin(at(s))]; show('dial', x, CLOCK); glow(x, CLOCK, 70, 70, PALE, .16 + .6 * flash);
        for (const o of room.now.things) { const did = room.did.has(o.name), c = did ? GREY : o === room.next ? GREEN : GOLD; for (let s = o.a; s <= o.b; s += .3) glow(...dot(s, R + 9), 7, 7, c, did ? .3 : .95); } for (let n = 0; n < 7; n++) glow(...dot(t, 6 * n), 6, 6, WARM, 1);
      }
      if (flash) rect(PALE, him.x - 1600, -600, 3200, 2400, .3 * flash); eye(k, 0, .42, him.x - 86, FLOOR - 344); glow(last.gate + 330, FLOOR - 110, 130, 170, WARM, room.now ? .08 : .4);
    },
  }),
};
