

import { rgb } from './gl.js';
import { FLOOR } from './lands.js';
import * as I from './ink.js';
import { MAN } from './rooms.stage.js';
import { behind, mirror, twin } from './folk.js';

const { GREEN, GOLD, WARM, CYAN, PALE, GREY, VIOLET } = I, TAU = Math.PI * 2;
export { FLOOR };
export const NIGHT = '#101726', RED = '#ff5a4a', EMBER = '#ff8a3c';
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

export const box = (end, top = -73, high = 1123) => [-320, top, end + 640, high];

const egg = (x, y, rx, ry, a = 0, b = TAU) => Array.from({ length: 30 }, (_, i) => { const t = a + (b - a) * i / 29; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const line = (i, l, c, gain = 1) => i.path(l, c, 1.9, .85, 1.1 * gain, .4, .8), body = (i, l, c, fill = 120) => { line(i, l, c); i.fill(l, fill, c, .5); };
const crown = (i, l, c, n) => { i.path(l, c, 2.4, .9, .9, 1.4, .5); i.fill(l, n, c, .6); };

const EDGE = { teeth: [[-28, 0], [-18, -16], [-9, 6], [0, -16], [9, 6], [18, -16], [28, 0]], round: [[-28, 0], ...egg(0, 0, 20, 20, Math.PI, TAU), [28, 0]], step: [[-28, -18], [-2, -18], [-2, 6], [28, 6]], point: [[-28, 4], [0, -24], [28, 4]] };
const broken = (i, edge) => { line(i, EDGE[edge], WARM, 1.5); i.path(EDGE[edge], PALE, 1.4, 1.1, 1.3, .3, 1); };

export const SHAPES = {
  man: (i, pose = 'stand', c = GOLD) => MAN[pose](i, c),
  
  oak: (i, c = GREEN) => { line(i, [[-12, 0], [-9, -130]], WARM); line(i, [[12, 0], [9, -130]], WARM); crown(i, egg(0, -215, 104, 92), c, 420); },
  fir: (i, c = GREEN) => { line(i, [[0, 0], [0, -60]], WARM); for (const [y, w] of [[-60, 78], [-150, 58], [-235, 38]]) crown(i, [[-w, y], [0, y - 110], [w, y], [-w, y]], c, 130); },
  willow: (i, c = GREEN) => { line(i, I.bend([[0, 0], [-6, -140], [4, -250]]), WARM); for (let n = -5; n <= 5; n++) i.path(I.bend([[4, -250], [n * 17, -282 + Math.abs(n) * 5], [n * 24, -170], [n * 25, -60 - 14 * (n % 2)]]), c, 3, .9, .9, 1, .5); },
  birch: (i, c = GREEN) => { for (const x of [-7, 7]) line(i, [[x, 0], [x * .5, -300]], PALE); for (let n = 0; n < 8; n++) i.path([[-6, -30 - 33 * n], [6, -34 - 33 * n]], GREY, 1.6, .9, 1, .3, .8); for (let n = 0; n < 4; n++) crown(i, egg(n % 2 ? 34 : -34, -180 - 38 * n, 30, 15), c, 60); },
  apple: (i, c = GREEN) => { line(i, [[-9, 0], [-7, -90]], WARM); line(i, [[9, 0], [7, -90]], WARM); crown(i, egg(0, -140, 78, 58), c, 240); for (const [x, y] of [[-40, -150], [-8, -112], [22, -166], [48, -128], [-20, -176]]) body(i, I.arc(x, y, 9), RED, 26); },
  leaf: (i, c = GREEN) => { body(i, I.bend([[0, -14], [-20, -40], [0, -86], [20, -40], [0, -14]]), c, 90); line(i, [[0, 0], [0, -70]], PALE); },
  
  trunk: (i, long = 320) => { body(i, [[-21, -34], [-17, -long], [17, -long], [21, -34], [-21, -34]], WARM, 260); for (const [y, m] of [[-150, 1], [-215, -1], [-270, 1]]) line(i, [[m * 16, y], [m * 54, y - 26]], WARM); },
  stump: (i, c = CYAN) => { line(i, [[-25, 0], [-22, -34], [22, -34], [25, 0]], c); i.path(egg(0, -34, 22, 6), PALE, 1.8, .9, 1.1, .3, .9); i.path(egg(0, -34, 11, 3), PALE, 2, .8, .9, .3, .7); },
  
  serpent: (i, m = 1) => { const back = I.bend([[-84, 8], [-60, -16], [-32, 14], [-6, -14], [22, 0]].map(([x, y]) => [x * m, y])); for (const y of [-5, 0, 5]) i.path(back.map(([a, b]) => [a, b + y]), RED, 1.5, 1, 1.4, .6, 1); body(i, [[18 * m, -24], [34 * m, -26], [84 * m, 0], [34 * m, 26], [18 * m, 24], [18 * m, -24]], RED, 240); i.dot(44 * m, -7, rgb(PALE), 4, 1.7); for (const y of [-7, 7]) line(i, [[84 * m, 0], [100 * m, y]], PALE); },
  beech: (i, up = false) => { line(i, [[-12, 0], [-9, -170]], WARM); line(i, [[12, 0], [9, -170]], WARM); for (let n = -4; n <= 4; n++) if (n) { const l = I.bend(up ? [[0, -160], [n * 16, -240], [n * 34, -300 + 12 * Math.abs(n)]] : [[0, -170], [n * 26, -190], [n * 38, -120], [n * 40, -40]]); i.path(l, GREEN, 2.4, .9, 1, 1.2, .6); for (const [x, y] of l.filter((_, k) => k % 6 === 5)) i.fill(egg(x, y, 13, 8), 26, GREEN, .8); } },
  root: i => { for (const m of [-1, 1]) line(i, I.bend([[-34, 2], [-16, -16 - 3 * m], [6, -20 + 2 * m], [34, 2]]), WARM); },
  spring: i => { body(i, [[-46, 0], [-38, -40], [38, -40], [46, 0], [-46, 0]], GREY, 110); i.path(egg(0, -40, 38, 8), CYAN, 1.5, .9, 1.3, .4, 1); i.fill(egg(0, -40, 36, 7), 70, PALE, .9); },
  cup: i => { line(i, I.bend([[-20, -30], [-16, -8], [0, 0], [16, -8], [20, -30]]), GOLD, 1.2); },
  drop: i => { i.fill(egg(0, 0, 17, 8), 90, PALE, 1.2); i.path(egg(0, 0, 17, 5), WARM, 1.4, .9, 1.3, .3, 1); },
  
  bioh: i => { i.path(I.bend([[-120, 0], [-118, -110], [-60, -210], [0, -236], [60, -210], [118, -110], [120, 0]]), GREEN, 2, .9, 1, 1, .7); for (let n = -7; n <= 7; n++) i.path(I.bend([[n * 7, -230 + Math.abs(n) * 5], [n * 13, -120], [n * 16, -4]]), n % 3 ? GREEN : CYAN, 3.4, .8, .7, 1.2, .4); for (const m of [-1, 1]) { i.dot(m * 17, -168, rgb(WARM), 4, 1.6); line(i, I.bend([[m * 96, -90], [m * 128, -44], [m * 116, 0], [m * 88, -4]]), PALE); } },
  
  tag: i => { body(i, [[-16, -9], [8, -9], [18, 0], [8, 9], [-16, 9], [-16, -9]], PALE, 60); i.path(egg(8, 0, 2.6, 2.6), GOLD, 1, .8, 1.3, .2, 1); line(i, [[-11, -3], [2, -3]], WARM); line(i, [[-11, 3], [-2, 3]], WARM); },
  
  shoe: i => { i.fill(egg(7, 0, 14, 7), 60, CYAN, 1); i.path(egg(7, 0, 14, 7), CYAN, 1.5, .8, 1.1, .3, .9); i.fill(egg(-16, 0, 6, 6), 26, CYAN, 1); i.path(egg(-16, 0, 6, 6), CYAN, 1.5, .8, 1.1, .3, .9); },
  bare: i => { i.fill(egg(-3, 0, 15, 6), 66, GOLD, 1); i.path(egg(-3, 0, 15, 6), GOLD, 1.5, .8, 1.1, .3, .9); for (let n = 0; n < 5; n++) i.path(egg(18 - Math.abs(n - 1.5) * 1.6, -8 + 4 * n, 3, 2), GOLD, .9, .9, 1.4, .2, 1); },
  hop: i => { for (const y of [-8, 8]) { i.fill(egg(0, y, 15, 5.5), 60, GREEN, 1); i.path(egg(0, y, 15, 5.5), GREEN, 1.4, .8, 1.1, .3, .9); line(i, [[-4, y - 5], [-4, y + 5]], PALE); } },
  
  coat: (i, c = CYAN) => { line(i, [[-24, 4], [0, -8], [24, 4]], GREY); body(i, [[-10, 2], [-26, 10], [-44, 58], [-32, 64], [-24, 40], [-32, 116], [32, 116], [24, 40], [32, 64], [44, 58], [26, 10], [10, 2], [-10, 2]], c, 200); line(i, [[0, 8], [0, 114]], PALE); for (const y of [30, 56, 82]) i.dot(5, y, rgb(WARM), 3, 1.4); },
  gate: i => { for (let n = 0; n < 5; n++) { const x = -48 + 24 * n; body(i, [[x - 8, 0], [x - 8, -150], [x, -166], [x + 8, -150], [x + 8, 0], [x - 8, 0]], WARM, 60); } for (const y of [-40, -120]) line(i, [[-58, y], [58, y]], GOLD); },
  lamp: i => { line(i, [[0, -30], [0, -16]], GREY); body(i, [[-10, -16], [10, -16], [14, 12], [-14, 12], [-10, -16]], GOLD, 80); i.dot(0, 0, rgb(PALE), 7, 1.6); },
  ladder: i => { for (const x of [-16, 16]) line(i, [[x * 1.3, 0], [x, -150]], WARM); for (let y = -20; y > -150; y -= 24) line(i, [[-18, y], [18, y]], WARM); },
  
  bundle: (i, n = 1) => { line(i, [[0, -14], [0, 4]], PALE); for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 46; line(i, [[0, 0], [x, 14]], GREY); body(i, [[-6, 14], [-18, 20], [-21, 40], [-15, 42], [-17, 88], [17, 88], [15, 42], [21, 40], [18, 20], [6, 14], [-6, 14]].map(([a, b]) => [x + a, b]), k % 2 ? VIOLET : CYAN, 120); for (const y of [34, 60]) line(i, [[x - 17, y], [x + 17, y + 6]], PALE); } },
  
  noose: i => { i.path(egg(0, -96, 20, 26), GREEN, 1.4, 1, 1.3, .4, 1); for (const y of [-52, -34, -16]) line(i, [[-10, y - 8], [0, y], [10, y - 8]], GREEN); },
  
  spider: i => { body(i, egg(0, -50, 118, 84), VIOLET, 1100); body(i, egg(0, 26, 62, 40), VIOLET, 320); for (const m of [-1, 1]) for (const [n, [kx, ky, fx]] of [[104, -60, 96], [150, -78, 140], [190, -64, 190], [222, -30, 238]].entries()) line(i, I.bend([[m * 30, -10], [m * kx, ky], [m * (fx + 12), 110], [m * fx, 262]]), n % 2 ? CYAN : VIOLET); for (const y of [-104, -76, -48]) i.path(egg(0, y, 46, 10), PALE, 2, .8, .8, .4, .5); },
  
  face: (i, c = CYAN) => { body(i, egg(0, 0, 40, 32), VIOLET, 200); for (const [x, y, r] of [[-15, 4, 8], [15, 4, 8], [-28, -8, 5], [28, -8, 5], [-9, -14, 4], [9, -14, 4]]) { i.path(egg(x, y, r, r), c, 1.1, 1, 1.5, .2, 1); i.dot(x, y, rgb(c), r * .8, 1.6); } for (const m of [-1, 1]) line(i, I.bend([[m * 12, 26], [m * 18, 44], [m * 6, 54]]), PALE); },
  
  
  arm: (i, edge) => { broken(i, edge); body(i, [...EDGE[edge], [26, 40], [20, 92], [-14, 92], [-24, 40], EDGE[edge][0]], GOLD, 180); for (let n = 0; n < 4; n++) line(i, [[-11 + 9 * n, 92], [-12 + 10 * n, 116]], GOLD); },
  shoulder: (i, edge) => { broken(i, edge); body(i, [...EDGE[edge], [24, -44], [-34, -52], EDGE[edge][0]], CYAN, 110); },
  flap: i => { line(i, [[0, 0], [62, 0]], GOLD, 1.3); line(i, [[0, 5], [62, 5]], WARM); i.path(egg(0, 2, 5, 5), PALE, 1.2, .9, 1.2, .2, 1); },
  hanger: i => { line(i, [[0, -34], [0, -6]], GREY); line(i, I.bend([[-12, 4], [0, -8], [12, 4]]), GREY); },
  cog: i => { const l = []; for (let n = 0; n <= 48; n++) { const r = n % 4 < 2 ? 66 : 54, t = TAU * n / 48; l.push([r * Math.cos(t), r * Math.sin(t)]); } i.path(l, GOLD, 2, .8, .8, .4, .5); i.path(egg(0, 0, 20, 20), WARM, 2, .8, .8, .4, .5); for (let n = 0; n < 4; n++) { const t = TAU * n / 4; i.path([[20 * Math.cos(t), 20 * Math.sin(t)], [54 * Math.cos(t), 54 * Math.sin(t)]], GOLD, 2.4, .8, .7, .4, .4); } },
  pipe: i => body(i, [[-22, 0], [-22, -96], [-30, -96], [-30, -110], [30, -110], [30, -96], [22, -96], [22, 0], [-22, 0]], GREY, 200),
  
  wheel: (i, c = GOLD) => { i.path(egg(0, 0, 30, 30), c, 1.5, 1, 1.3, .3, 1); for (let n = 0; n < 4; n++) { const t = TAU * n / 8; line(i, [[-30 * Math.cos(t), -30 * Math.sin(t)], [30 * Math.cos(t), 30 * Math.sin(t)]], c); } i.dot(0, 0, rgb(PALE), 6, 1.4); },
  
  stem: i => { i.path(egg(0, 0, 12, 12), GREY, 1.4, 1, 1.2, .3, 1); body(i, [[-5, 0], [0, -5], [5, 0], [0, 5], [-5, 0]], GOLD, 20); },
  lid: i => { line(i, [[-34, -112], [34, -112]], CYAN, 1.5); line(i, [[-34, -118], [34, -118]], PALE, 1.3); },
  plate: i => { body(i, [[-74, 0], [74, 0], [62, 14], [-62, 14], [-74, 0]], GOLD, 200); line(i, [[0, 14], [0, 40]], WARM); },
  steam: i => { for (let n = 0; n < 420; n++) { const y = -Math.random() * 200; i.dot(I.bell(12 + -y * .16), y, rgb(PALE), I.rand(.8, 2.4), I.rand(.2, .8)); } },
  
  
  chair: i => { body(i, [[-64, -92], [-56, -236], [-78, -240], [-70, -292], [70, -292], [78, -240], [56, -236], [64, -92], [-64, -92]], WARM, 300); for (const x of [-34, 0, 34]) line(i, [[x, -100], [x * .9, -232]], GREY); body(i, [[-112, -92], [112, -92], [104, -66], [-104, -66], [-112, -92]], GOLD, 160); for (const m of [-1, 1]) { line(i, [[m * 100, -92], [m * 100, -138]], GOLD); body(i, [[m * 72, -138], [m * 128, -138], [m * 128, -156], [m * 72, -156], [m * 72, -138]], GOLD, 70); line(i, [[m * 92, -66], [m * 112, 0]], GOLD); line(i, [[m * 74, -66], [m * 86, 0]], GOLD); } line(i, [[-104, -20], [104, -20]], GREY); },
  
  strap: (i, loose = false) => { const l = loose ? I.bend([[0, 0], [10, 34], [-6, 66], [12, 96]]) : I.bend([[0, 0], [-34, 8], [-62, 4]]); for (const y of [-4, 4]) i.path(l.map(([a, b]) => [a, b + y]), loose ? GREEN : RED, 1.5, 1, 1.3, .4, 1); i.path(egg(...l.at(-1), 7, 7), PALE, 1.2, 1, 1.3, .2, 1); },
  jar: i => { body(i, [[-26, 40], [-30, -20], [-18, -36], [18, -36], [30, -20], [26, 40], [-26, 40]], CYAN, 90); line(i, [[-20, -42], [20, -42]], PALE, 1.4); body(i, [[-16, 0], [16, 0], [16, 22], [-16, 22], [-16, 0]], PALE, 60); for (const m of [-1, 0, 1]) i.dot(m * 9, -14, rgb(RED), 3, 1.5); },
  tap: i => { line(i, [[-40, 0], [10, 0], [10, 18]], GREY, 1.3); line(i, [[-12, 0], [-12, -16]], GREY); line(i, [[-24, -16], [0, -16]], GOLD); },
  
  
  furnace: i => { body(i, [[-62, 0], [-62, -150], [-44, -172], [44, -172], [62, -150], [62, 0], [-62, 0]], GREY, 300); i.path(I.bend([[-36, -22], [-38, -80], [0, -116], [38, -80], [36, -22]]), WARM, 1.6, .9, 1.2, .3, .9); line(i, [[-40, -22], [40, -22]], WARM); line(i, [[-14, -172], [-14, -290]], GREY); line(i, [[14, -172], [14, -290]], GREY); },
  fire: i => { for (let n = 0; n < 300; n++) { const y = -84 * Math.random() ** 1.4; i.dot(I.bell(15 * (1 + y / 130)), -24 + y, rgb(n % 3 ? EMBER : WARM), I.rand(1, 2.8), I.rand(.5, 1.3)); } },
  lidded: i => { body(i, [[-40, -20], [-40, -84], [0, -120], [40, -84], [40, -20], [-40, -20]], CYAN, 260); line(i, [[-30, -64], [30, -64]], PALE, 1.5); i.path(egg(22, -52, 6, 6), PALE, 1.2, 1, 1.3, .2, 1); },
  pane: (i, c = GOLD) => { body(i, [[-30, -40], [30, -40], [30, 40], [-30, 40], [-30, -40]], c, 40); line(i, [[0, -40], [0, 40]], c); line(i, [[-30, 0], [30, 0]], c); },
  
  bed: (i, c = VIOLET) => { body(i, [[-108, 0], [108, 0], [108, 28], [-108, 28], [-108, 0]], c, 240); for (const [x, y] of [[-108, -76], [108, -46]]) { line(i, [[x, 44], [x, y]], GOLD, 1.3); i.path(egg(x, y - 7, 7, 7), GOLD, 1.3, 1, 1.3, .2, 1); } line(i, [[-108, -56], [-86, -56], [-86, 0]], GOLD); body(i, egg(-66, -13, 13, 13), PALE, 60); i.path(I.bend([[-52, -2], [-30, -25], [20, -20], [70, -14], [100, -2]]), PALE, 1.8, .9, 1, .5, .7); for (let n = 0; n < 5; n++) line(i, I.bend([[-80 + 38 * n, 28], [-84 + 38 * n, 42], [-76 + 38 * n, 54]]), c); },
  bell: i => { body(i, I.bend([[-18, 12], [-12, -10], [0, -20], [12, -10], [18, 12]]), GOLD, 70); line(i, [[-20, 12], [20, 12]], PALE); i.dot(0, 18, rgb(PALE), 5, 1.5); },
  moon: i => { i.path(egg(0, 0, 74, 74), PALE, 1.5, .9, 1.1, .5, .8); i.fill(egg(0, 0, 72, 72), 520, PALE, .6); },
  key: i => { i.path(egg(-24, 0, 17, 17), GOLD, 1.3, 1, 1.4, .3, 1); i.path(egg(-24, 0, 8, 8), GOLD, 1.3, 1, 1.2, .3, 1); for (const y of [-3, 3]) line(i, [[-7, y], [44, y]], GOLD); for (const x of [24, 34, 44]) line(i, [[x, 3], [x, 17]], GOLD); },
  crown: i => { body(i, [[-34, 20], [-38, -20], [-18, 0], [0, -30], [18, 0], [38, -20], [34, 20], [-34, 20]], GOLD, 120); for (const [x, y] of [[-38, -24], [0, -35], [38, -24]]) i.dot(x, y, rgb(RED), 5, 1.5); },
  ship: i => { body(i, [[-46, 10], [46, 10], [30, 32], [-30, 32], [-46, 10]], WARM, 100); line(i, [[0, 10], [0, -42]], WARM); body(i, [[4, -40], [4, 2], [36, 2], [4, -40]], CYAN, 80); body(i, [[-4, -30], [-4, 2], [-26, 2], [-4, -30]], CYAN, 50); },
  
  wolfhead: i => { body(i, [[-40, 30], [-34, -14], [-22, -50], [-8, -24], [6, -48], [14, -18], [52, 2], [48, 14], [16, 18], [2, 34], [-40, 30]], VIOLET, 230); i.dot(12, -8, rgb(GOLD), 6, 1.8); i.dot(51, 6, rgb(PALE), 5, 1.4); line(i, [[18, 14], [44, 10]], PALE); },
  
  
  giant: (i, up = false) => { for (let n = -6; n <= 6; n++) i.path(I.bend([[n * 6, -206 + Math.abs(n) * 5], [n * 12, -110], [n * 13, -4]]), n % 3 ? GREEN : CYAN, 3, .8, .8, 1.2, .5); i.path(I.bend([[-84, 0], [-86, -110], [-44, -196], [0, -214], [44, -196], [86, -110], [84, 0]]), GREEN, 1.9, .9, 1.1, .8, .8); for (const m of [-1, 1]) { i.dot(m * 14, -160, rgb(WARM), 4, 1.7); for (const o of [0, 9]) i.path(I.bend(up ? [[m * (70 + o), -130], [m * (100 + o), -190], [m * (74 + o), -250]] : [[m * (74 + o), -120], [m * (108 + o), -80], [m * (100 + o), -30]]), GREEN, 2, .9, 1.1, .6, .7); } },
  
  mechano: (i, out = false) => { body(i, egg(0, -178, 17, 20), WARM, 90); for (let n = -4; n <= 4; n++) line(i, I.bend([[n * 3, -196], [n * 5 - 4, -208], [n * 6 - 10, -200]]), WARM); body(i, [[-26, -152], [26, -152], [30, -70], [-30, -70], [-26, -152]], GOLD, 220); for (const m of [-1, 1]) { line(i, [[m * 12, -70], [m * 13, 0]], GOLD, 1.3); const a = out ? [[m * 28, -146], [m * 48, -176], [m * 40, -232]] : [[m * 28, -146], [m * 50, -112], [m * 36, -74]]; for (const o of [-5, 5]) line(i, a.map(([x, y]) => [x + o, y]), CYAN, 1.4); for (const [x, y] of a) i.path(egg(x, y, 9, 9), PALE, 1.4, 1, 1.2, .2, 1); } },
  
  goblin: (i, low = false) => { const [hx, hy] = low ? [38, -46] : [0, -112]; body(i, egg(hx, hy, 19, 17), GREEN, 100); for (const m of [-1, 1]) line(i, [[hx + m * 16, hy - 6], [hx + m * 50, hy - 22], [hx + m * 17, hy + 6]], GREEN, 1.3); for (const m of [-1, 1]) i.dot(hx + m * 7, hy - 2, rgb(GOLD), 4, 1.7); if (low) { body(i, I.bend([[24, -34], [-10, -56], [-44, -40], [-46, -14]]), VIOLET, 60); for (const x of [26, -40]) line(i, [[x, -34], [x + 6, 0]], GREEN, 1.3); } else { body(i, [[-18, -92], [18, -92], [24, -34], [-24, -34], [-18, -92]], VIOLET, 140); for (const m of [-1, 1]) { line(i, [[m * 10, -34], [m * 12, 0]], GREEN, 1.3); line(i, I.bend([[m * 19, -86], [m * 34, -60], [m * 28, -38]]), GREEN, 1.3); } } for (const m of [-1, 0, 1]) i.dot((low ? -20 : 0) + m * 12, -38, rgb(CYAN), 5, 1.4); },
  
  beam: i => { body(i, [[-105, -17], [105, -17], [105, 17], [-105, 17], [-105, -17]], WARM, 420); for (const y of [-6, 6]) line(i, I.bend([[-100, y], [-30, y + 4], [40, y - 4], [100, y]]), GREY); },
  
  slab: i => { body(i, [[-52, 0], [-52, -210], [52, -210], [52, 0], [-52, 0]], CYAN, 460); for (const y of [-60, -110, -160]) line(i, [[-52, y], [52, y]], PALE); for (const x of [-38, 0, 38]) i.dot(x, -14, rgb(PALE), 5, 1.4); },
  
  holed: i => { for (const [x, y] of [[-60, 0], [-36, -58], [-12, -72], [12, -72], [36, -58], [60, 0]]) body(i, [[x - 11, y], [x - 11, -270], [x + 11, -262], [x + 11, y], [x - 11, y]], WARM, 100); i.path(I.bend([[-50, 0], [-40, -50], [0, -70], [40, -50], [50, 0]]), GREEN, 1.4, 1, 1.3, .3, 1); for (const y of [-110, -220]) line(i, [[-72, y], [72, y]], GREY, 1.3); },
  flag: (i, c = RED) => { line(i, [[0, 0], [0, -190]], WARM); body(i, I.bend([[2, -188], [34, -178], [66, -190], [70, -150], [50, -140], [60, -124], [30, -132], [2, -126]]), c, 130); },
  drum: i => { i.path(egg(0, -18, 30, 9), PALE, 1.4, 1, 1.3, .3, 1); body(i, [[-30, -18], [-30, 20], [30, 20], [30, -18]], RED, 110); i.path(egg(0, 20, 30, 9, 0, Math.PI), GOLD, 1.4, .9, 1.2, .3, 1); for (let n = -2; n < 2; n++) line(i, [[n * 15, -14], [n * 15 + 8, 22], [n * 15 + 15, -14]], GOLD); for (const m of [-1, 1]) line(i, [[m * 6, -22], [m * 30, -42]], WARM); },
  helmet: i => { body(i, I.bend([[-34, 14], [-30, -14], [0, -34], [30, -14], [34, 14]]), CYAN, 150); line(i, [[-44, 14], [44, 14]], PALE, 1.4); line(i, [[0, -34], [0, -46]], GOLD, 1.4); },
  map: i => { body(i, [[-38, -28], [-12, -22], [12, -30], [38, -24], [38, 26], [12, 20], [-12, 28], [-38, 22], [-38, -28]], PALE, 130); i.path(I.bend([[-28, 10], [-8, -10], [8, 8], [28, -12]]), GREEN, 1.5, .9, 1.2, .3, 1); for (const m of [-1, 1]) line(i, [[18 + m * 6, 2], [18 - m * 6, 14]], RED); },
  bugle: i => { for (const y of [-4, 4]) line(i, [[-42, y], [20, y]], GOLD, 1.3); body(i, [[20, -5], [44, -22], [44, 22], [20, 5]], GOLD, 60); i.path(egg(-8, 12, 22, 11), GOLD, 1.4, .9, 1.2, .3, 1); },
  sword: i => { body(i, [[-3, 16], [-6, -34], [0, -46], [6, -34], [3, 16]], CYAN, 60); line(i, [[-20, 16], [20, 16]], GOLD, 1.4); line(i, [[0, 16], [0, 36]], WARM, 1.5); i.dot(0, 38, rgb(RED), 5, 1.5); },
  barrel: i => { body(i, [[-24, -34], [-32, 0], [-24, 34], [24, 34], [32, 0], [24, -34], [-24, -34]], WARM, 160); for (const y of [-16, 16]) line(i, [[-29, y], [29, y]], GREY, 1.4); },
  order: i => { body(i, [[-26, -38], [26, -38], [26, 38], [-26, 38], [-26, -38]], PALE, 90); for (let n = 0; n < 5; n++) i.path(I.bend([[-18, -26 + 11 * n], [-6, -30 + 11 * n], [6, -23 + 11 * n], [18 - 5 * (n % 2), -27 + 11 * n]]), GOLD, 1.4, .8, 1.2, .3, 1); i.path(egg(14, 30, 7, 7), RED, 1.2, 1, 1.4, .3, 1); },
  
  boy: i => { body(i, egg(-40, -13, 14, 12), GREEN, 70); line(i, [[-46, -24], [-62, -44], [-34, -24]], GREEN, 1.3); body(i, I.bend([[-26, -4], [-20, -24], [14, -20], [22, -3]]), VIOLET, 70); line(i, [[20, -10], [50, -4]], GREEN, 1.3); body(i, I.bend([[60, 0], [58, -26], [76, -44], [96, -24], [94, 0]]), WARM, 90); },
  
  
  eyeball: i => { const lid = m => I.bend([[-150, 0], [-80, -46 * m], [0, -66 * m], [80, -46 * m], [150, 0]]); for (const m of [1, -1]) i.path(lid(m), PALE, 1.5, 1, 1.3, .6, 1); i.fill([...lid(1), ...lid(-1).reverse()], 260, PALE, .4); for (let n = -3; n <= 3; n++) line(i, [[n * 38, -62 + 5 * n * n], [n * 47, -88 + 6 * n * n]], GREY); },
  iris: (i, c = CYAN) => { i.path(egg(0, 0, 42, 42), c, 1.4, 1, 1.4, .4, 1); i.fill(egg(0, 0, 40, 40), 260, c, .7); i.path(egg(0, 0, 16, 16), PALE, 1.2, 1, 1.5, .3, 1); },
  brush: i => { line(i, [[0, 0], [0, -40]], WARM, 1.3); body(i, [[-8, -40], [8, -40], [5, -60], [-5, -60], [-8, -40]], CYAN, 40); },
  
  posed: (i, m = 1, arm = false, c = GREY) => { const s = l => l.map(([x, y]) => [x * m, y]); body(i, egg(0, -190, 18, 21), c, 110); line(i, s([[14, -196], [36, -186], [14, -180]]), PALE, 1.4); body(i, s([[-22, -166], [22, -166], [34, -58], [20, 0], [-20, 0], [-34, -58], [-22, -166]]), c, 420); for (const o of [0, 9]) line(i, s(arm ? [[12 + o, -158], [58 + o, -240]] : [[20 + o, -156], [30 + o, -84]]), c, 1.4); },
  point: (i, m = 1, c = GOLD) => body(i, [[-10 * m, -14], [14 * m, 0], [-10 * m, 14], [-10 * m, -14]], c, 60),
  
  lifted: (i, m = 1, arm = false, c = GOLD) => { for (const o of [-3, 3]) line(i, arm ? [[16 * m + o, -150], [58 * m + o, -236]] : [[24 * m + o, -146], [34 * m + o, -84]], c, 1.6); const [x, y] = arm ? [60, -244] : [35, -76]; i.path(egg(x * m, y, 9, 9), PALE, 1.3, 1, 1.4, .3, 1); },
  halo: (i, c = GREEN) => { i.path(egg(0, 0, 62, 62), c, 1.4, 1, 1.4, .5, 1); i.path(egg(0, 0, 56, 56), c, 2.2, .8, .9, .4, .6); },
  dial: i => { i.path(egg(0, 0, 58, 58), PALE, 1.4, 1, 1.3, .4, 1); for (let n = 0; n < 12; n++) { const t = TAU * n / 12; line(i, [[34 * Math.cos(t), 34 * Math.sin(t)], [40 * Math.cos(t), 40 * Math.sin(t)]], GREY); } },
  table: i => { body(i, [[-60, -84], [60, -84], [60, -74], [-60, -74], [-60, -84]], WARM, 130); for (const m of [-1, 1]) line(i, [[m * 48, -74], [m * 54, 0]], WARM, 1.3); },
  loaf: i => { body(i, I.bend([[-30, 8], [-26, -10], [0, -16], [26, -10], [30, 8]]), GOLD, 100); line(i, [[-30, 8], [30, 8]], WARM); for (const x of [-12, 2, 16]) line(i, [[x - 4, -12], [x + 4, -2]], PALE); },
  
  dog: (i, up = false) => { if (!up) { body(i, I.bend([[-62, 0], [-56, -28], [-10, -44], [44, -36], [60, 0]]), VIOLET, 220); body(i, egg(-46, -14, 24, 14), VIOLET, 80); line(i, [[-60, -12], [-50, -12]], PALE); return; } body(i, [[-44, -86], [40, -80], [48, -44], [-38, -44], [-44, -86]], VIOLET, 230); body(i, [[-40, -80], [-52, -122], [-66, -108], [-94, -98], [-92, -84], [-60, -78], [-40, -80]], VIOLET, 120); i.dot(-66, -100, rgb(GOLD), 5, 1.8); for (const x of [-34, -18, 26, 42]) line(i, [[x, -44], [x - 3, 0]], VIOLET, 1.4); line(i, I.bend([[42, -78], [66, -96], [70, -118]]), VIOLET, 1.4); },
  cart: i => { body(i, [[-70, -96], [70, -96], [58, -44], [-58, -44], [-70, -96]], WARM, 220); for (const x of [-34, 34]) { i.path(egg(x, -26, 26, 26), GOLD, 1.5, 1, 1.2, .3, 1); for (let n = 0; n < 3; n++) { const t = Math.PI * n / 3; line(i, [[x - 26 * Math.cos(t), -26 - 26 * Math.sin(t)], [x + 26 * Math.cos(t), -26 + 26 * Math.sin(t)]], GOLD); } } line(i, [[70, -80], [112, -70]], WARM, 1.3); },
  
  heap: i => { const top = [[-92, 0], [-74, -46], [-44, -66], [-22, -98], [12, -104], [36, -76], [66, -52], [90, 0]]; body(i, [...top, [-92, 0]], GREY, 420); for (const [x, y, r] of [[-48, -28, 17], [-10, -58, 19], [30, -34, 18], [2, -20, 15], [58, -20, 14]]) i.path(egg(x, y, r, r * .8), GREY, 1.6, .9, 1.1, .4, .8); for (const [x, y] of [[-28, -40], [16, -46], [44, -14], [-60, -10]]) i.dot(x, y, rgb(EMBER), 5, 1.5); },
  rubble: i => { for (const [x, y, r] of [[-120, -8, 12], [-74, -10, 15], [-20, -7, 11], [34, -9, 14], [90, -7, 10], [128, -5, 8]]) body(i, egg(x, y, r, r * .7), GREY, 30); },
  
  tome: i => { for (const m of [-1, 1]) { body(i, I.bend([[0, -22], [m * 26, -34], [m * 62, -26], [m * 62, 4], [m * 26, -4], [0, 8], [0, -22]]), PALE, 110); for (let n = 0; n < 3; n++) line(i, [[m * 12, -20 + 8 * n], [m * 52, -20 + 8 * n]], GOLD); } },
  ellipse: (i, c = RED) => { i.path(egg(0, 0, 60, 15), c, 1.4, 1, 1.4, .4, 1); i.path(egg(0, 0, 54, 12), c, 2.2, .8, .9, .3, .7); },
  cinder: i => { body(i, [[-10, 4], [-6, -10], [6, -11], [12, 0], [4, 11], [-10, 4]], EMBER, 90); i.dot(0, 0, rgb(PALE), 8, 1.6); },
  
  hen: i => { body(i, I.bend([[-30, -26], [-20, -10], [6, -8], [24, -22], [22, -44], [30, -58], [20, -64], [12, -46], [-10, -36], [-34, -50], [-30, -26]]), WARM, 130); body(i, [[30, -58], [40, -54], [30, -51], [30, -58]], GOLD, 12); for (const x of [-4, 6]) line(i, [[x, -9], [x, 0]], GOLD); i.path([[16, -65], [20, -73], [24, -65], [28, -71], [28, -62]], RED, 1.2, 1, 1.3, .2, 1); },
  pail: i => { body(i, [[-22, -34], [22, -34], [16, 0], [-16, 0], [-22, -34]], CYAN, 110); i.path(egg(0, -34, 22, 5), PALE, 1.3, 1, 1.3, .3, 1); i.path(I.bend([[-22, -34], [-14, -60], [14, -60], [22, -34]]), GREY, 1.5, .9, 1.1, .3, .9); },
  trough: i => { body(i, [[-66, -34], [66, -34], [54, 0], [-54, 0], [-66, -34]], WARM, 200); line(i, [[-66, -34], [66, -34]], PALE, 1.3); },
  
  leafgate: (i, w = 120, c = WARM) => { const n = Math.max(2, Math.round(w / 24)); for (let k = 0; k <= n; k++) { const x = w * k / n; line(i, [[x, 0], [x, -170 - 8 * (k % 2)]], c, 1.3); } for (const y of [-40, -140]) line(i, [[0, y], [w, y]], GOLD, 1.3); line(i, [[0, -40], [w, -140]], c); },
  post: i => { body(i, [[-9, 0], [-9, -214], [0, -226], [9, -214], [9, 0], [-9, 0]], GREY, 120); },
  bow: (i, c = GREEN) => { for (const m of [-1, 1]) { i.path(I.bend([[0, 0], [m * 24, -16], [m * 30, 4], [0, 0]]), c, 1.3, 1, 1.5, .3, 1); line(i, I.bend([[0, 0], [m * 10, 20], [m * 7, 38]]), c, 1.2); } i.dot(0, 0, rgb(PALE), 6, 1.5); },
  
  slot: (i, shut = false) => { i.path([[-34, -96], [34, -96], [34, 0], [-34, 0], [-34, -96]], shut ? GREEN : GOLD, 1.4, 1, 1.3, .3, 1); if (shut) { for (const y of [-72, -48, -24]) line(i, [[-34, y], [34, y]], WARM); i.path(egg(0, -48, 6, 6), PALE, 1.2, 1, 1.4, .2, 1); } },
  
  corner: i => { body(i, [[0, -30], [54, -44], [40, 22], [0, 10], [0, -30]], PALE, 130); for (let n = 0; n < 3; n++) line(i, [[8, -20 + 11 * n], [40, -28 + 13 * n]], GOLD); },
  
  gentleman: i => {
    const man = [[-9, -172], [-34, -164], [-42, -132], [-58, -88], [-48, -82], [-28, -122], [-25, -84], [-30, -44], [-32, 0], [-8, 0], [-2, -66], [6, -66], [14, -14], [36, -22], [30, -50], [25, -84], [28, -122], [50, -86], [60, -92], [42, -132], [34, -164], [9, -172]]; body(i, [...man, man[0]], PALE, 620); body(i, egg(0, -190, 16, 19), PALE, 130); body(i, [[-34, -204], [34, -204], [34, -209], [17, -209], [15, -240], [-15, -240], [-17, -209], [-34, -209], [-34, -204]], GREY, 170);
    for (let n = 0; n < 6; n++) i.path(I.bend([[-22, -154 + 13 * n], [-8, -158 + 13 * n], [6, -151 + 13 * n], [22 - 8 * (n % 2), -155 + 13 * n]]), GOLD, 1.8, .8, 1, .3, .7); for (const y of [-126, -70]) line(i, [[-30, y], [30, y + 5]], GREY); for (const m of [-1, 1]) line(i, [[m * 7 - 3, -192], [m * 7 + 3, -192]], RED, 1.4);
  },
  reed: (i, c = GREEN) => { for (const o of [-3, 3]) line(i, I.bend([[o, 0], [o * .6, -120], [o * .2, -236]]), c, 1.3); body(i, egg(0, -258, 9, 28), WARM, 120); line(i, I.bend([[0, -30], [-26, -90], [-30, -150]]), c); line(i, I.bend([[0, -20], [22, -70], [34, -110]]), c); },
  fly: (i, c = GOLD) => { line(i, [[-26, 0], [16, 0]], PALE, 1.4); i.dot(20, 0, rgb(PALE), 9, 1.8); for (const m of [-1, 1]) for (const x of [2, -8]) { const w = egg(x, m * 22, 6, 20); i.path(w, c, 1.3, 1, 1.4, .3, 1); i.fill(w, 40, c, .9); } },
  
  letter: (i, c = GOLD) => { body(i, [[-24, -16], [24, -16], [24, 16], [-24, 16], [-24, -16]], PALE, 110); line(i, [[-24, -16], [0, 4], [24, -16]], c, 1.4); i.path(egg(0, 4, 6, 6), RED, 1.2, 1, 1.5, .2, 1); },
  
  godface: (i, awake = false) => { const c = awake ? GOLD : GREY; body(i, I.bend([[-64, 0], [-78, -90], [-62, -176], [0, -206], [62, -176], [78, -90], [64, 0]]), c, 420); for (const m of [-1, 1]) { line(i, I.bend([[m * 14, -136], [m * 32, -146], [m * 52, -134]]), PALE, 1.3); if (awake) { i.path(egg(m * 32, -118, 15, 9), WARM, 1.3, 1, 1.5, .3, 1); i.dot(m * 32, -118, rgb(PALE), 8, 1.7); } else line(i, I.bend([[m * 18, -118], [m * 32, -110], [m * 48, -118]]), c, 1.4); } line(i, [[0, -128], [-10, -76], [8, -74]], c, 1.3); if (awake) i.path(egg(0, -40, 24, 14), WARM, 1.3, 1, 1.5, .3, 1); else line(i, [[-26, -42], [26, -42]], c, 1.4); },
  dancer: (i, c = GOLD) => { body(i, egg(4, -188, 16, 18), c, 80); body(i, [[-16, -164], [20, -166], [16, -92], [34, -70], [-30, -76], [-12, -96], [-16, -164]], c, 200); for (const o of [-3, 3]) { line(i, [[-6 + o, -76], [-10 + o, 0]], c, 1.3); line(i, [[14 + o, -76], [58 + o, -60], [44 + o, -14]], c, 1.3); line(i, [[-14 + o, -156], [-54 + o, -214]], c, 1.3); line(i, [[18 + o, -156], [62 + o, -206]], c, 1.3); } },
  
  walker: (i, c = GOLD) => { body(i, egg(6, -186, 16, 18), c, 80); body(i, [[-18, -164], [20, -162], [22, -72], [-20, -72], [-18, -164]], c, 200); for (const o of [-3, 3]) { line(i, [[10 + o, -72], [40 + o, 0]], c, 1.3); line(i, [[-10 + o, -72], [-36 + o, 0]], c, 1.3); } body(i, egg(-38, -140, 26, 30), WARM, 120); },
  fighter: (i, c = GREY) => { body(i, egg(0, -186, 17, 18), c, 80); body(i, [[-22, -164], [22, -164], [26, -72], [-26, -72], [-22, -164]], c, 220); for (const o of [-3, 3]) { for (const m of [-1, 1]) line(i, [[m * 14 + o, -72], [m * 24 + o, 0]], c, 1.3); line(i, [[20 + o, -152], [56 + o, -150]], c, 1.3); } line(i, [[56, -92], [56, -240]], CYAN, 1.4); },
  mote: i => i.dot(0, 0, rgb(PALE), 3, .9), ember: i => i.dot(0, 0, rgb(EMBER), 3, 1.2),
  puff: i => { for (let n = 0; n < 160; n++) i.dot(I.bell(20), I.bell(14), rgb(GREY), I.rand(.8, 2.2), I.rand(.1, .5)); },
};


export const grey = ({ foot = () => FLOOR, at, who = {}, tick, draw }) => kit => {
  const made = {}, { room, him, ink, put, glow, gl, beat, rect } = kit, F = x => foot(x, room), k = { ...kit, show: (n, x, y, o, ...a) => kit.folk.solid(twin(n, a), x, y, o) || put(made[n + a + !!o?.flip] ||= ink(i => SHAPES[n](o?.flip ? mirror(i) : i, ...a)), x, y, o), get time() { return gl.time; } };
  
  k.stand = (n, x, y, o, ...a) => kit.folk.stand(made['folk' + n + a] ||= kit.folk.of(i => SHAPES[n](i, ...a)), x, y, o); k.by = behind; k.says = n => room.talk.now?.who === n;
  return {
    foot: F, at: at || (x => F(x) - 100), who: n => { const w = who[n]; return typeof w === 'function' ? w(k) : w; }, tick: dt => tick?.(k, dt),
    draw() {
      for (let n = 0; n < 7; n++) { const x = him.x - 1500 + 500 * n; glow(x + 200 * Math.sin(k.time * .05 + n * 2.1), F(x) - 230 + 26 * beat(n), 380, 100, CYAN, .05); }      
      draw(k);
      for (let n = 0; n < 30; n++) { const t = (k.time * (.018 + .005 * (n % 4)) + n * .618) % 1, x = him.x - 900 + ((n * 211 + 60 * t - him.x) % 1800 + 1800) % 1800; k.show('mote', x, F(x) - 30 - 430 * t, { k: .4 + .5 * ((n * .29) % 1), alpha: .4 * Math.sin(Math.PI * t) }); }
      if (room.out) rect(NIGHT, him.x - 1600, -600, 3200, 2400, .78 * room.out);
    },
  };
};
