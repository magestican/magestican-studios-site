

import { rgb } from './gl.js';
import { BEHIND, SMALL } from './folk.js';
import * as I from './ink.js';
import { FOLD, PIT, SHIFT, WIND } from './wolf.js';
import { sign } from './rooms.stage.js';

const { GOLD, WARM, CYAN, PALE, GREY } = I, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const NIGHT = '#101726', FAR = '#1c2434', NEAR = '#2b3344', STEP = '#4a5264', LAMP = '#8e97aa', EMBER = '#ff8a3c';
export const FLOOR = 740, BENCH = 650, BEAM = 430, HANGS = 470, FRAME = 370, POST = 1108;      
export const BOX = { fold: [-320, -73, FOLD.end + 640, 1123], pit: [-320, -90, PIT.end + 640, 1164] };
export const PAINTED = { fold: 'wolf-fold.webp', pit: 'wolf-pit.webp' }, PEOPLE = { fold: 'wolf', pit: 'wolf' };

export const road = x => 690 + 22 * Math.sin(x / 420) + 10 * Math.sin(x / 173);

export const CRACKS = [[1010, 40], [2790, 55], [4080, 60], [5300, 120]];

export const PLATE = {
  fold(g, r, p) {
    const end = FOLD.end; r(NIGHT, -320, -73, end + 640, 1123); const hill = (col, base, a, b, k) => { const l = []; for (let x = -320; x <= end + 320; x += 20) l.push([x, base - a * Math.sin(x / b + k) - a * .4 * Math.sin(x / (b * .37) + k * 2)]); p(col, [...l, [end + 320, 1050], [-320, 1050]]); };
    hill('#151d2d', 420, 90, 760, 1); hill(FAR, 560, 50, 520, 2.6);
    for (const w of FOLD.walls) { const y = road(w.x); if (w.gate) { r(NEAR, w.x - 95, y - 176, 40, 176); r(NEAR, w.x + 55, y - 176, 40, 176); r(STEP, w.x - 95, y - 188, 40, 14); r(STEP, w.x + 55, y - 188, 40, 14); } else { p(NEAR, [[w.x - 52, y], [w.x - 38, y - 176], [w.x + 38, y - 176], [w.x + 52, y]]); r(STEP, w.x - 48, y - 190, 96, 16); } }
    const l = []; for (let x = -320; x <= end + 320; x += 10) l.push([x, road(x)]); p(STEP, [...l, [end + 320, 1050], [-320, 1050]]); p(NEAR, [...l.map(([x, y]) => [x, y + 26]), [end + 320, 1050], [-320, 1050]]);
    for (const [x, w] of CRACKS) { const y = road(x); p('#0a0d14', [[x - w, y], [x + w, y], [x + w * .3, y + 210], [x - w * .1, y + 330], [x - w * .4, y + 150]]); }
  },
  pit(g, r, p) {
    const { end, shaft, bell } = PIT; r(NIGHT, -320, -90, end + 640, 1164); p(FAR, [[-320, 740], [-320, 420], [100, 330], [600, 460], [1300, 380], [2000, 470], [2520, 340], [2520, 740]]);
    for (const m of [1, -1]) p(NEAR, [[shaft + m * 120, FLOOR], [shaft + m * 98, FLOOR], [shaft + m * 26, FRAME], [shaft + m * 44, FRAME]]); for (const y of [480, 590]) r(NEAR, shaft - 40 - (y - FRAME) * .2, y, 80 + (y - FRAME) * .4, 14); r(NEAR, shaft - 70, FRAME - 12, 140, 16);      
    r(STEP, -320, FLOOR, end + 640, 40); r(FAR, -320, 780, end + 640, 294); r('#070a11', shaft - 74, FLOOR - 4, 148, 264); r(STEP, shaft - 92, FLOOR - 30, 18, 30); r(STEP, shaft + 74, FLOOR - 30, 18, 30);
    r(STEP, 140, BENCH, 540, 16); for (const x of [160, 400, 646]) r(STEP, x, BENCH + 16, 14, 74); r(NEAR, bell - 8, 380, 16, 360); r(NEAR, bell - 60, 380, 68, 12);
    const a = PIT.hook - 60, b = PIT.hook + PIT.apart * (PIT.hooks - 1) + 60; for (const x of [a - 16, (a + b) / 2 - 8, b]) r(NEAR, x, BEAM - 60, 16, FLOOR - BEAM + 60); r(STEP, a - 40, BEAM - 26, b - a + 80, 26); p(NEAR, [[a - 80, BEAM - 60], [b + 80, BEAM - 60], [b + 20, BEAM - 130], [a - 20, BEAM - 130]]);
    for (let i = 0; i < PIT.hooks; i++) r(LAMP, PIT.hook + PIT.apart * i - 2, BEAM, 4, 24);
  },
};

const T = (r, n = 40, a = 0, b = TAU, x = 0, y = 0) => I.arc(x, y, r, a, b, n), egg = (x, y, rx, ry, a = 0, b = TAU) => Array.from({ length: 30 }, (_, i) => { const t = a + (b - a) * i / 29; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });

export const SIGNS = {
  bird: [[...egg(.05, .1, .62, .4, .3, 3.3)], I.bend([[-.56, .04], [-.62, -.42], [-.3, -.62], [-.08, -.3], [.4, -.1], [1, -.3]]), [[-.62, -.4], [-.95, -.28], [-.6, -.22]], [[0, .5], [-.05, .9]], [[.22, .48], [.22, .9]]],
  cart: [[[-.85, -.5], [.85, -.5], [.6, .3], [-.6, .3], [-.85, -.5]], T(.24, 20, 0, TAU, -.38, .56), T(.24, 20, 0, TAU, .38, .56)],
  candle: [[[-.24, -.1], [-.24, .8], [.24, .8], [.24, -.1], [-.24, -.1]], I.bend([[0, -.18], [-.22, -.45], [0, -.95], [.22, -.45], [0, -.18]]), [[-.6, .8], [.6, .8]]],
  shoe: [I.bend([[-.5, .85], [-.8, .1], [-.55, -.65], [0, -.9], [.55, -.65], [.8, .1], [.5, .85]]), I.bend([[-.2, .85], [-.42, .1], [-.28, -.38], [0, -.52], [.28, -.38], [.42, .1], [.2, .85]]), [[-.5, .85], [-.2, .85]], [[.2, .85], [.5, .85]]],
  clover: [T(.36, 24, 0, TAU, 0, -.5), T(.36, 24, 0, TAU, -.42, .08), T(.36, 24, 0, TAU, .42, .08), I.bend([[0, 0], [.04, .5], [.22, .95]])],
  jug: [[[-.5, .8], [.4, .8], [.5, 0], [.24, -.5], [.3, -.85], [-.4, -.85], [-.3, -.5], [-.6, 0], [-.5, .8]], I.bend([[.3, -.7], [.8, -.6], [.86, -.05], [.48, .2]])],
  spade: [[[0, -.9], [0, .1]], [[-.24, -.9], [.24, -.9]], I.bend([[-.42, .1], [-.4, .55], [0, .98], [.4, .55], [.42, .1]]), [[-.42, .1], [.42, .1]]],
  heart: [I.bend([[0, .85], [-.8, .05], [-.72, -.6], [-.3, -.7], [0, -.32], [.3, -.7], [.72, -.6], [.8, .05], [0, .85]])],
  mushroom: [egg(0, -.1, .82, .68, Math.PI, TAU), [[-.82, -.1], [.82, -.1]], I.bend([[-.2, -.1], [-.18, .5], [-.3, .85]]), I.bend([[.2, -.1], [.18, .5], [.3, .85]]), [[-.3, .85], [.3, .85]]],
  hat: [egg(0, .3, .6, .85, Math.PI, TAU), I.bend([[-1, .42], [-.5, .3], [.5, .3], [1, .42]]), T(.16, 16, 0, TAU, 0, -.18)],
};

const shape = (i, l, c, fill = 0, k = 1) => { i.path(l, c, 1.7, .85, 1.1 * k, .35, .85); if (fill) i.fill(l, fill, c, .5); };

const SHEPHERD = i => {
  shape(i, I.bend([[-4, -206], [-20, -194], [-24, -172], [-12, -158], [10, -158], [20, -172], [16, -192], [-4, -206]]), CYAN, 70); i.path(I.bend([[14, -190], [8, -176], [11, -162]]), PALE, 1.6, .8, 1, .3, .8);
  shape(i, I.bend([[-12, -158], [-34, -140], [-40, -80], [-48, -14], [-24, -8], [0, -14], [22, -8], [30, -60], [28, -130], [12, -158]]), CYAN, 260); for (const [a, b] of [[-14, -26], [2, -4], [14, 12]]) i.path(I.bend([[a, -132], [(a + b) / 2 - 2, -74], [b, -20]]), CYAN, 3, .7, .7, .5, .4);
  i.path(I.bend([[-24, -138], [2, -112], [40, -120]]), PALE, 1.7, .85, 1.1, .3, .9); i.path(I.bend([[20, -142], [30, -124], [42, -134]]), PALE, 1.7, .85, 1.1, .3, .9); i.path([[-14, -8], [-10, 0]], CYAN, 2, .7, .8, .3, .5); i.path([[12, -8], [18, 0]], CYAN, 2, .7, .8, .3, .5);
  i.path([[44, 0], [42, -192], ...I.arc(29, -194, 13, 0, -Math.PI * 1.15, 16)], GOLD, 1.7, .85, 1.2, .3, 1);
};

const FOREMAN = i => {
  shape(i, [...I.arc(-2, -192, 19, Math.PI, TAU, 20), [28, -190], [-24, -190]], WARM, 50); i.path([[-2, -211], [-2, -222]], PALE, 1.6, .8, 1.1, .2, 1); i.dot(-2, -227, rgb(WARM), 5, 1.6);
  i.path(I.bend([[-17, -188], [-19, -176], [-15, -168]]), GOLD, 1.7, .8, .9, .3, .7); i.path(I.bend([[14, -188], [16, -176], [13, -168]]), GOLD, 1.7, .8, .9, .3, .7); shape(i, I.bend([[-16, -172], [-17, -152], [-4, -134], [10, -150], [14, -172], [0, -166], [-16, -172]]), PALE, 90, .9);
  shape(i, I.bend([[-18, -158], [-42, -146], [-40, -104], [-32, -78], [30, -78], [38, -104], [38, -146], [14, -158]]), GOLD, 230); i.path([[-32, -86], [30, -86]], WARM, 1.6, .85, 1.1, .3, .9); for (const m of [-1, 1]) i.path(I.bend([[m * 20, -152], [m * 16, -118], [m * 14, -88]]), WARM, 2.2, .7, .8, .3, .6);
  i.path(I.bend([[-41, -142], [-60, -112], [-34, -88]]), GOLD, 1.7, .85, 1.1, .4, .85); i.path(I.bend([[38, -142], [54, -118], [58, -98]]), GOLD, 1.7, .85, 1.1, .4, .85); i.path([[58, -106], [62, 0]], GREY, 1.8, .85, 1, .3, .8);
  for (const m of [-1, 1]) { shape(i, [[m * 4, -78], [m * 30, -78], [m * 26, -12], [m * 9, -12], [m * 4, -70]], GOLD, 60, .8); i.path([[m * 8, -12], [m * 8, 0], [m * 34, 0], [m * 26, -12]], WARM, 1.7, .85, 1, .3, .8); }
};
const cloud = i => { for (let n = 0; n < 160; n++) i.dot(I.bell(20), I.bell(14), rgb(GREY), I.rand(.8, 2.2), I.rand(.1, .5)); }, mote = i => i.dot(0, 0, rgb(PALE), 3, .9), ember = i => i.dot(0, 0, rgb(EMBER), 3, 1.2);
export const LOOK = {
  fold({ room, him, gl, moving, folk, ink, put, rect, glow, beat }) {
    const sheep = ink(i => { const wool = Array.from({ length: 73 }, (_, n) => { const t = n / 72 * TAU, r = 1 + .11 * Math.abs(Math.sin(t * 5)); return [44 * r * Math.cos(t), -44 + 25 * r * Math.sin(t)]; }); i.path(wool, PALE, 1.8, .8, 1, .5, .8); i.fill(wool, 150, PALE, .45); i.path(I.bend([[-40, -62], [-50, -72], [-64, -68], [-80, -46], [-76, -39], [-62, -42], [-46, -38]]), CYAN, 1.4, .8, 1.2, .3, 1); i.path(I.bend([[-52, -70], [-44, -80], [-38, -70]]), CYAN, 1.4, .7, 1.1, .3, .9); i.dot(-64, -59, rgb(WARM), 2, 1.5); for (const x of [-26, -14, 16, 28]) i.path([[x, -20], [x + 1, 0]], CYAN, 1.8, .8, 1, .3, .8); }), crook = folk.of(SHEPHERD)
    const tuft = ink(i => { for (let n = 0; n < 8; n++) { const a = (n - 3.5) * .13, h = 34 + (n * 13) % 22; i.path(I.bend([[(n - 3.5) * 5, 0], [(n - 3.5) * 5 + a * h * .4, -h * .55], [(n - 3.5) * 5 + a * h * 1.4, -h]]), n % 3 ? CYAN : PALE, 2.6, .7, .8, .4, .5); } }), streak = ink(i => i.path(I.bend([[-90, 0], [-20, -7], [90, 3]]), PALE, 3, .7, .7, .8, .45)), hurdle = ink(i => { for (const y of [-150, -112, -74, -36]) i.path([[-56, y], [56, y + 3]], GOLD, 2, .9, 1.1, .5, .8); for (const x of [-54, 0, 54]) i.path([[x, -164], [x, -4]], GOLD, 2, .9, 1.1, .4, .8); i.path([[-54, -36], [54, -150]], WARM, 2.2, .8, 1, .4, .7); }), ajar = ink(i => { for (const y of [-150, -112, -74, -36]) i.path([[-9, y], [9, y + 6]], GOLD, 1.8, .9, 1, .4, .8); i.path([[-9, -164], [-9, -4]], GOLD, 1.8, .9, 1.1, .4, .8); i.path([[9, -158], [9, 4]], GOLD, 1.8, .9, 1.1, .4, .8); });
    const puff = ink(cloud), dot = ink(mote), hot = ink(ember), tufts = Array.from({ length: 96 }, (_, n) => [-280 + n * 64 + 22 * Math.sin(n * 7.3), .7 + .5 * Math.abs(Math.sin(n * 3.1))]).filter(([x]) => !CRACKS.some(([c, w]) => Math.abs(c - x) < w + 14)), flock = FOLD.walls.map(w => ({ w, at: room.dir(w.x), n: 2 })), STAND = [0, 2, 4, 6];
    const dust = Array.from({ length: 40 }, () => [Math.random(), Math.random()]); let bow = 0, woman = 438; const lean = tufts.map(() => 0), up = new Map(FOLD.walls.filter(w => w.gate).map(w => [w, room.open(w) ? 0 : 1])); const last = () => FOLD.crack + 90, herd = () => { const i = room.x > FOLD.crack - 200 ? 4 : room.x > 3640 ? 3 : room.x > 2400 ? 2 : room.x > 1200 ? 1 : 0; if (i === 4) return last(); const w = FOLD.walls[STAND[i]]; return w.x + (room.dir(w.x) < 0 ? -1 : 1) * 262; };
    return {
      foot: road, at: x => road(x) - 100, who: w => w === 'SHEPHERD' ? [woman, road(woman) - 184] : null,
      tick(dt) { const s = room.state, d = room.dir(him.x), to = s === 'calm' ? 0 : d * (s === 'warn' ? .9 * ease(clamp((room.t - WIND.calm) / .5)) : 1.15); bow = mix(bow, to, 1 - Math.exp(-dt * 9)); for (const [n, [x]] of tufts.entries()) lean[n] = mix(lean[n], room.behind(x) ? .1 * to : to, 1 - Math.exp(-dt * 9)); for (const [w, u] of up) up.set(w, clamp(u + (room.open(w) ? -4 : 4) * dt)); for (const f of flock) f.at = mix(f.at, room.dir(f.w.x), 1 - Math.exp(-dt * 2.6)); const h = herd(); woman += clamp(h - woman, -520 * dt, 520 * dt); },
      draw() {
        const time = gl.time, blow = room.state === 'blow', d = room.dir(him.x), hard = blow ? room.mild ? .5 : 1 : 0;
        for (let n = 0; n < 8; n++) glow(-100 + 780 * n + 240 * Math.sin(time * .05 + n * 2.1), 480 + 30 * beat(n * .6), 420, 100, CYAN, .05 + .012 * beat(n));      
        for (const [x, w] of CRACKS) { const y = road(x), a = .75 + .25 * beat(x * .01); glow(x, y + 60, w * 1.9, 170, EMBER, .3 * a); glow(x, y - 30, w * 2.6, 190, GOLD, .13 * a); for (let n = 0; n < 6; n++) { const t = (time * (.09 + .02 * (n % 3)) + n * .19 + x * .01) % 1; put(hot, x + (n - 2.5) * w * .25 + bow * 130 * t, y + 30 - 210 * t, { k: .5 + .3 * (n % 3), alpha: Math.sin(Math.PI * t) }); } for (let n = 0; n < 3; n++) { const t = (time * .1 + n / 3 + x * .02) % 1; put(puff, x + bow * 260 * t + 16 * beat(n), y - 40 - 260 * t, { k: .7 + 1.1 * t, alpha: .45 * (1 - t) }); } }
        for (const f of flock) if (!room.open(f.w)) for (let n = 0; n < f.n; n++) { const x = f.w.x + f.at * (40 + 108 * n), up = Math.abs(f.at) < .9 ? 6 * Math.abs(Math.sin(time * 9 + n)) : 0; const y = road(x) + 4 - up - BEHIND; if (!folk.lay('sheep', x, y, { id: `${f.w.x}-${n}`, look: -room.dir(f.w.x), k: 1.1 - .1 * n, says: room.state === 'warn' })) put(sheep, x, y, { k: (.84 - .1 * n) * SMALL, turn: .012 * beat(n + f.w.x) }); }
        for (const [w, u] of up) { const e = ease(u), x = w.x - 40 * (1 - e), at = [x, road(x) - 12 * (1 - e)], turn = -1.5 * (1 - e), o = e < .6; if (!folk.thing('hurdle', ...at, { turn, view: o ? 'right' : 'front' })) put(o ? ajar : hurdle, ...at, { turn }); }      
        folk.stand(crook, woman, road(woman), { id: 'she', turn: .02 * beat(1), who: 'shepherd', says: room.talk.now?.who === 'SHEPHERD' });
        for (const [n, [x, k]] of tufts.entries()) put(tuft, x, road(x) + 5, { k, turn: lean[n] + .05 * Math.sin(time * (hard ? 14 : 1.6) + n * 1.3) * (1 + hard) });      
        for (const [n, [a, b]] of dust.entries()) { const t = (time * (.016 + .005 * (n % 4)) + b) % 1; put(dot, -900 + 1800 * a + 1800 * Math.round((him.x + 900 - 1800 * a) / 1800) + 60 * t, 660 - 420 * t, { k: .4 + .5 * ((n * .29) % 1), alpha: .4 * Math.sin(Math.PI * t) }); }
        if (hard) for (let n = 0; n < 26; n++) { const t = ((moving() ? time * (1.1 + .12 * (n % 5)) : 0) + n * .377) % 1; put(streak, him.x + d * (-900 + 1800 * t), 210 + (n * 97) % 470, { k: .8 + .5 * ((n * .31) % 1), alpha: hard * .8 * Math.sin(Math.PI * t) }); }
        if (room.out) rect(NIGHT, him.x - 1600, -400, 3200, 1900, .78 * room.out);
      },
    };
  },

  pit({ v, room, him, gl, folk, ink, put, rect, glow, beat }) {
    const lamp = ink(i => { i.path(I.arc(0, -56, 10, Math.PI, TAU, 16), GREY, 1.6, .8, 1, .3, .8); i.path([[-15, -46], [15, -46], [11, -54], [-11, -54], [-15, -46]], GOLD, 1.5, .8, 1.1, .3, .9); i.path([[-12, -46], [-12, -14]], GREY, 2, .8, 1, .3, .8); i.path([[12, -46], [12, -14]], GREY, 2, .8, 1, .3, .8); i.path([[-16, -14], [16, -14], [16, 0], [-16, 0], [-16, -14]], GOLD, 1.5, .8, 1.1, .3, .9); }), flame = ink(i => i.path(I.bend([[0, -16], [-7, -25], [0, -42], [7, -25], [0, -16]]), WARM, 1.2, .9, 1.5, .4, 1.1)), tags = Object.fromEntries(Object.keys(SIGNS).map(n => [n, ink(i => sign(i, n, 17, PALE))])), big = Object.fromEntries(Object.keys(SIGNS).map(n => [n, ink(i => sign(i, n, 46, WARM))]));
    const wheel = ink(i => { i.path(T(64, 60), GOLD, 2, 1, 1.1, .5, .8); i.path(T(10), GOLD, 1.8, .9, 1.1, .3, .8); for (let n = 0; n < 6; n++) { const a = n * TAU / 6; i.path([[10 * Math.cos(a), 10 * Math.sin(a)], [64 * Math.cos(a), 64 * Math.sin(a)]], GOLD, 2.4, .8, .9, .4, .7); } }), rope = ink(i => i.path([[0, 0], [0, 390]], GREY, 4, .7, .7, .5, .5)), bell = ink(i => { i.path(I.bend([[-34, 62], [-22, 44], [-18, 14], [0, 2], [18, 14], [22, 44], [34, 62]]), GOLD, 1.6, .9, 1.2, .3, 1); i.path([[-34, 62], [34, 62]], GOLD, 1.6, .9, 1.1, .3, .9); i.path(I.arc(0, 70, 6), WARM, 1.4, .8, 1.2, .2, 1); }), man = folk.of(FOREMAN)
    const pick = ink(i => { i.path(I.bend([[-46, 18], [-20, 2], [0, 0], [20, 2], [46, 18]]), PALE, 1.5, .9, 1.4, .3, 1); i.path([[0, 0], [0, 118]], WARM, 1.8, .9, 1.1, .4, .9); }), dot = ink(mote), puff = ink(cloud), hot = ink(ember), was = {}, all = SHIFT.flatMap(s => s.bench); const light = (x, y) => folk.thing('lamp', x, y, { k: 1.1 }) || put(lamp, x, y, { k: 1.1 }); let spin = 0, swing = 0, seen = null;
    const seat = n => { const at = room.at[n], r = SHIFT.find(s => s.bench.includes(n)); return at === 'hook' ? [room.hook(room.hung.indexOf(n)), HANGS + 54] : at === 'hand' ? [him.x + him.face * (72 + 36 * room.takes.indexOf(n)), FLOOR - (room.takes.length > 1 ? 62 : 78)] : [PIT.bench + PIT.step * r.bench.indexOf(n), BENCH]; };
    return {
      foot: () => FLOOR, at: x => x < 700 ? 600 : x < 1080 ? 500 : HANGS + 20, who: w => w === 'FOREMAN' ? [POST, FLOOR - 184] : null,
      tick(dt) { if (room.rang !== seen) { seen = room.rang; if (seen !== null) swing = 1; } swing = Math.max(0, swing - dt * .5); spin += dt * (room.answering ? 1.6 : .12); },
      draw() {
        const lit = room.lit, { shaft } = PIT; glow(shaft, FLOOR + 90, 130, 190, EMBER, .2 + .05 * beat(0)); glow(PIT.end + 60, FLOOR - 40, 420, 260, EMBER, .16 + .04 * beat(1)); for (let n = 0; n < 7; n++) glow(-100 + 420 * n + 160 * Math.sin(gl.time * .05 + n * 2), 520 + 20 * beat(n), 340, 100, CYAN, .05);
        if (folk.has('wheel')) rect('#1b2632', shaft - 2.5, FRAME + 10, 5, 390, .95); else put(rope, shaft, FRAME + 10); if (!folk.thing('wheel', shaft, FRAME, { turn: spin })) put(wheel, shaft, FRAME, { turn: spin }); for (let n = 0; n < 4; n++) { const t = (gl.time * .08 + n / 4) % 1; put(puff, shaft + 20 * beat(n) + 60 * t, FLOOR - 20 - 420 * t, { k: .8 + 1.2 * t, alpha: .5 * (1 - t) }); } for (let n = 0; n < 14; n++) { const t = (gl.time * (.07 + .02 * (n % 3)) + n * .31) % 1; put(hot, shaft - 60 + (n * 47) % 120 + 20 * beat(n), FLOOR + 40 - 460 * t, { k: .4 + .4 * ((n * .37) % 1), alpha: .8 * Math.sin(Math.PI * t) }); }
        if (lit) { glow(shaft, FLOOR + 20, 150, 200, GOLD, .5); glow(shaft, 520, 150, 150, GOLD, .22); light(shaft, FLOOR + 40); put(flame, shaft, FLOOR + 40, { k: 1.5 }); put(big[lit], shaft, 520); }
        { const at = [PIT.bell - 50, 392, { turn: .5 * swing * Math.sin(gl.time * 9) }]; if (!folk.thing('bell', ...at)) put(bell, ...at); } folk.stand(man, POST, FLOOR, { turn: .012 * beat(1), who: 'foreman', says: room.talk.now?.who === 'FOREMAN' });
        { const far = Math.max(0, ...room.takes.filter(n => room.at[n] === 'hand').map(n => 72 + 36 * room.takes.indexOf(n))); if (far > 72 && !him.away) rect(PALE, him.face < 0 ? him.x - far - 22 : him.x, FLOOR - 134, far + 22, 4, .85); }      
        for (const n of all) {
          const s = SHIFT.findIndex(r => r.bench.includes(n)); if (!room.at[n] && s !== room.round) continue; const at = room.at[n] || 'bench'; if (him.away && at === 'hand') continue;
          const o = was[n] ||= { at, from: seat(n), t: -9, last: seat(n) }; if (o.at !== at) { o.at = at; o.from = o.last; o.t = v.age; } const e = ease(clamp((v.age - o.t) / .35)), [x, y] = seat(n); o.last = [mix(o.from[0], x, e), mix(o.from[1], y, e) - 80 * Math.sin(Math.PI * e)];
          const [a, b] = o.last, on = at === 'hook'; light(a, b); if (on || at === 'hand') { put(flame, a, b, { k: 1.1 + .08 * beat(a) }); glow(a, b - 30, 60, 70, GOLD, on ? .3 : .2); } put(tags[n], a, b + 26, { alpha: at === 'hand' ? .5 : 1 });
        }
        if (!room.now) { const x = room.hook(PIT.hooks - 1), near = clamp(1 - Math.abs(him.x - x) / 260); glow(x, HANGS + 30, 70, 110, WARM, .12 + .1 * beat(0)); const alpha = room.touched ? 1 : .25 + .35 * near; if (!folk.thing('pick', x, HANGS - 14, { alpha })) put(pick, x, HANGS - 14, { alpha }); }
        for (let n = 0; n < 26; n++) { const t = (gl.time * (.018 + .005 * (n % 4)) + n * .618) % 1; put(dot, -200 + (n * 211) % 2600, 700 - 460 * t, { k: .4 + .5 * ((n * .29) % 1), alpha: .4 * Math.sin(Math.PI * t) }); }
      },
    };
  },
};
