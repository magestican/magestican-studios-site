

import { rgb } from './gl.js';
import { SMALL, behind, crowd } from './folk.js';
import * as I from './ink.js';
import { DARK, FLIGHTS, POST, PUMP, SCALES, SHUT, SILL, THINGS } from './rooms.js';
import * as wolf from './wolf.stage.js';
import * as tree from './tree.stage.js';
import * as web from './web.stage.js';
import * as cog from './cog.stage.js';
import * as moon from './moon.stage.js';
import * as rib from './rib.stage.js';
import * as eye from './eye.stage.js';
import * as flame from './flame.stage.js';
import * as wing from './wing.stage.js';
import * as sun from './sun.stage.js';

const { GOLD, WARM, CYAN, PALE, GREY } = I, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const NIGHT = '#101726', FAR = '#1c2434', NEAR = '#2b3344', STEP = '#4a5264', LAMP = '#8e97aa';
const STOREY = 420, HIGH = 380, FLOOR = 740, DRY = 640, LOW = 740, SLOPE = 40, SHELF = 570, HERS = 550;

const BOX = { stair: [-320, -500, 2740, 2860], office: [-320, 0, 2440, 1000], post: [-320, -73, POST.end + 640, 1123], dark: [-320, -7, 1640, 1015], ...wolf.BOX, ...tree.BOX, ...web.BOX, ...cog.BOX, ...moon.BOX, ...rib.BOX, ...eye.BOX, ...flame.BOX, ...wing.BOX, ...sun.BOX };



const STREET = [[706, 211, 10, 14], [679, 216, 11, 15], [646, 222, 12, 17], [616, 231, 13, 18], [592, 233, 13, 18], [557, 243, 15, 21], [518, 255, 16, 22], [487, 258, 16, 22], [439, 265, 18, 25], [386, 291, 19, 27], [346, 296, 20, 28], [275, 339, 23, 33], [195, 388, 26, 37], [140, 392, 28, 40]];      
const street = i => STREET[i];
const ground = x => { let y = LOW; for (const [a, b] of POST.dry) y = Math.min(y, mix(DRY, LOW, clamp(Math.max(a - x, x - b) / SLOPE))); return y; };

const pane = x => ground(x) - 270;
const PLATE = {
  stair(g, r, p) {
    r(NIGHT, -320, -500, 2740, 2860); p(FAR, [[-60, -400], [1050, -496], [2160, -400], [2160, 2360], [-60, 2360]]);
    FLIGHTS.forEach((f, n) => {
      const y = n * STOREY; r(NEAR, 0, y - HIGH, 2100, HIGH); for (let x = 130; x < 2050; x += 245) { r(FAR, x, y - 330, 76, 120); r(LAMP, x + 8, y - 322, 27, 104); r(LAMP, x + 41, y - 322, 27, 104); }
      for (const [a, b] of f.air || []) { g.fillStyle = FAR; g.beginPath(); g.ellipse((a + b) / 2, y - 130, (b - a) / 2 + 16, 226, 0, Math.PI, TAU); g.lineTo(b + 16, y); g.lineTo(a - 16, y); g.fill(); r(STEP, a - 30, y - 140, 16, 140); r(STEP, b + 14, y - 140, 16, 140); }
      for (const x of f.wheels || []) { r(STEP, x - 7, y - 130, 14, 130); r(STEP, x - 60, y - 20, 120, 20); r(FAR, x - 8, y - HIGH, 16, 250); }
      for (const x of f.desks || []) r(STEP, x + 20, y - 84, 110, 12);
      r(STEP, -40, y, 2180, 40);
    });
    FLIGHTS.slice(0, -1).forEach((f, n) => { const y = n * STOREY, s = f.to > 1000 ? 1 : -1; r(NEAR, f.to - 62, y, 124, 40); for (let i = 0; i < 9; i++) r(STEP, f.to + s * 62 - (s > 0 ? 0 : 60) - s * i * 13, y + 40 * i + 8, 60, 14); });
    r(STEP, 14, 5 * STOREY - 260, 130, 260); r(NIGHT, 28, 5 * STOREY - 246, 102, 246);
  },
  office(g, r, p) {
    r(NIGHT, -320, 0, 2440, 1000); p(NEAR, [[-60, 740], [-60, 420], [700, 60], [1100, 60], [1960, 440], [1960, 740]]); for (let i = 0; i < 4; i++) p(FAR, [[120 + i * 480, 740], [160 + i * 480, 740], [160 + i * 480, 100], [120 + i * 480, 100]]);
    r(STEP, -320, FLOOR, 2440, 60); r(FAR, -320, 800, 2440, 200); r(STEP, 120, 650, 430, 16); r(STEP, 140, 666, 14, 74); r(STEP, 515, 666, 14, 74);
    r(STEP, SCALES - 80, 650, 160, 16); r(STEP, SCALES - 60, 666, 14, 74); r(STEP, SCALES + 46, 666, 14, 74); r(STEP, SCALES - 5, 480, 10, 170);
    r(FAR, 850, 180, 700, 560); const holes = [...new Set(Object.values(THINGS).map(t => t.gap))].filter(x => x !== SILL).sort((a, b) => a - b); let x = 850; for (const h of [...holes, 1605]) { r(STEP, x, SHELF, h - 55 - x, 12); x = h + 55; }
    for (const y of [250, 350, 460]) { r(STEP, 850, y, 700, 10); for (let i = 0; i < 15; i++) { const h = 26 + (i * 37 + y) % 44; r(i % 3 ? NEAR : LAMP, 866 + i * 45, y - h, 20 + (i * 13) % 16, h); } } for (const y of [660]) r(STEP, 850, y, 700, 10);
    r(STEP, SILL - 45, 590, 230, 14); r(STEP, SILL + 100, 604, 14, 136); r(STEP, SHUT - 70, 330, 190, 410); r(LAMP, SHUT - 56, 344, 162, 330); r(STEP, SHUT + 20, 344, 10, 330);
  },
  post(g, r, p) {
    r(NIGHT, -320, -73, POST.end + 640, 1123); for (let x = -300, i = 0; x < POST.end + 300; x += 190 + (i * 53) % 120, i++) { const h = 330 + (i * 71) % 130; p(FAR, [[x, 760], [x, h], [x + 110, h - 90], [x + 220, h], [x + 220, 760]]); }
    const panes = POST.houses.flatMap(h => h.panes.map(([x]) => x)); for (const x of panes) { const y = pane(x), f = ground(x); p(NEAR, [[x - 100, f], [x - 100, y - 90], [x, y - 170], [x + 100, y - 90], [x + 100, f]]); }      
    for (const x of panes) { const y = pane(x); r(STEP, x - 63, y - 73, 126, 146); r(NIGHT, x - 55, y - 65, 110, 130); r(STEP, x - 70, y + 73, 140, 10); }
    const line = []; for (let x = -320; x <= POST.end + 320; x += 10) line.push([x, x < 0 || x > POST.end ? DRY : ground(x)]); p(STEP, [...line, [POST.end + 320, 1050], [-320, 1050]]); p(NEAR, [...line.map(([x, y]) => [x, y + 26]), [POST.end + 320, 1050], [-320, 1050]]);
    for (const [a] of POST.dry.slice(1)) { r(STEP, a + 8, DRY - 96, 44, 96); r(STEP, a, DRY - 108, 60, 14); }
  },
  dark(g, r, p) {
    r(NIGHT, -320, 0, 1640, 1000); p(FAR, [[-320, 700], [-320, 250], [60, 210], [260, 260], [600, 190], [700, 180], [820, 190], [1320, 120], [1320, 700]]);
    for (let i = 0; i < DARK.lights; i++) { const [x, y, w, h] = street(i); p(NEAR, [[x - w * 1.1, y + h * 2.5], [x - w * 1.1, y - h * .8], [x, y - h * 1.5], [x + w * 1.1, y - h * .8], [x + w * 1.1, y + h * 2.5]]); r(NIGHT, x - w / 2, y - h / 2, w, h); }
    p(NEAR, [[DARK.hers - 150, 700], [DARK.hers - 150, 480], [DARK.hers, 405], [DARK.hers + 150, 480], [DARK.hers + 150, 700]]); r(STEP, DARK.hers - 72, HERS - 84, 144, 168); r(NIGHT, DARK.hers - 62, HERS - 74, 124, 148);
    r(STEP, -320, 700, 1640, 26); r(NEAR, -320, 726, 1640, 274); for (const x of [DARK.door - 130, DARK.door + 80]) { r(STEP, x, 440, 50, 260); r(STEP, x - 8, 428, 66, 16); }
  },
};
Object.assign(PLATE, wolf.PLATE, tree.PLATE, web.PLATE, cog.PLATE, moon.PLATE, rib.PLATE, eye.PLATE, flame.PLATE, wing.PLATE, sun.PLATE);
const plates = {}, dots = {}, coming = {};

const PAINTED = { stair: 'wave-stair.webp', office: 'wave-office.webp', post: 'wave-post.webp', dark: 'wave-dark.webp', ...wolf.PAINTED, ...tree.PAINTED, ...web.PAINTED, ...cog.PAINTED, ...moon.PAINTED, ...rib.PAINTED, ...eye.PAINTED, ...flame.PAINTED, ...wing.PAINTED, ...sun.PAINTED };


const PEOPLE = { stair: 'wave', office: 'office', post: 'post', dark: 'office', ...wolf.PEOPLE },  MADE = ['wolf', 'wave', 'office', 'post', 'tree', 'web', 'cog', 'flame', 'moon', 'wing', 'eye', 'sun', 'rib'], peopleOf = id => { const d = PEOPLE[id] || id.split('-')[0]; return MADE.includes(d) ? d : null; }, crowds = {}, folks = {};
const gather = (gl, door, load) => door ? folks[door] ||= load(`people-${door}.webp`).then(i => { crowds[door] = gl.texture(i); }).catch(e => { delete folks[door]; throw e; }) : null;

export const painting = (gl, id, load) => coming[id] ||= Promise.all([PAINTED[id] ? load(PAINTED[id]) : null, gather(gl, peopleOf(id), load)]).then(([i]) => { if (i) plates[id] = gl.texture(i); coming[id].done = true; }).catch(e => { delete coming[id]; throw e; });
export const isPainted = id => !!coming[id]?.done;
function paint(gl, id) {
  if (plates[id]) return plates[id]; const [x, y, w, h] = BOX[id], c = document.createElement('canvas'); c.width = w / 2; c.height = h / 2; const g = c.getContext('2d'); g.scale(.5, .5); g.translate(-x, -y);
  PLATE[id](g, (col, a, b, e, f) => { g.fillStyle = col; g.fillRect(a, b, e, f); }, (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.fill(); }); return plates[id] = gl.texture(c);
}

function pixel(gl, col) { if (dots[col]) return dots[col]; const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1, 1); return dots[col] = gl.texture(c); }

function dusk(gl) { if (dots.dusk) return dots.dusk; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, '#04060c'); l.addColorStop(.45, '#04060cc0'); l.addColorStop(1, '#04060c00'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return dots.dusk = gl.texture(c); }


function deep(gl) { if (dots.deep) return dots.deep; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, '#4a9cc0'); l.addColorStop(.35, '#2c6f98'); l.addColorStop(1, '#173f66'); g.fillStyle = l; g.fillRect(0, 0, 4, 128); return dots.deep = gl.texture(c); }

function amber(gl) { if (dots.amber) return dots.amber; const c = document.createElement('canvas'); c.width = 64; c.height = 72; const g = c.getContext('2d'), l = g.createRadialGradient(32, 42, 4, 32, 38, 46); l.addColorStop(0, '#d3923f'); l.addColorStop(.45, '#96602a'); l.addColorStop(1, '#3a2414'); g.fillStyle = l; g.fillRect(0, 0, 64, 72); return dots.amber = gl.texture(c); }

function arched(gl) { if (dots.arched) return dots.arched; const c = document.createElement('canvas'); c.width = 128; c.height = 264; const g = c.getContext('2d'), l = g.createRadialGradient(64, 170, 8, 64, 150, 170); l.addColorStop(0, '#dc9c47'); l.addColorStop(.45, '#96602a'); l.addColorStop(1, '#3a2414'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 264); g.lineTo(0, 111); g.quadraticCurveTo(3, 42, 64, 0); g.quadraticCurveTo(125, 42, 128, 111); g.lineTo(128, 264); g.fill(); g.fillStyle = '#20140d'; g.fillRect(61, 0, 6, 264); g.fillRect(0, 108, 128, 5); g.fillRect(0, 186, 128, 5); return dots.arched = gl.texture(c); }

const WAIST = 130, BEND = 150, round = t => Math.sqrt(Math.max(0, 1 - t * t));
const ROOF = {
  arch: ([a, b], x) => { const w = (b - a) / 2 + 20, t = (x - (a + b) / 2) / w; return Math.abs(t) < 1 ? 150 + 178 * round(t) : WAIST; },
  bell: ([a, b], x) => WAIST + 215 * round((x - (a + b) / 2) / ((b - a) / 2)),
  first: ([, b], x) => WAIST + (HIGH - WAIST) * round(Math.max(0, x - b + BEND) / BEND),
  last: ([a], x) => WAIST + (HIGH - WAIST) * round(Math.max(0, a + BEND - x) / BEND),
};

const PANES = [[300, 1050, 1560, 1830], [180, 600, 1160, 1840], [330, 930, 1610, 1840], [250, 700, 1040, 1420, 1740], [380, 890, 1390, 1760], [330, 760, 1180, 1640, 1905]];


const both = p => [...p, ...p.slice().reverse().map(([x, y]) => [-x, y])], S = (k, p) => p.map(([x, y]) => [x * k, y * k]);
const coat = (i, top, foot, c, wide = 1) => { const p = both([[8, top], [26 * wide, top + 14], [30 * wide, foot]]); i.path(p, c, 2.4, .8, .8, .6, .6); i.fill(p, 170, c, .5); }, head = (i, y, c, r = 17) => { i.path(I.arc(0, y, r), c, 2, .8, .9, .5, .6); i.fill(I.arc(0, y, r), 60, c, .6); };
export const MAN = {
  stand(i, c) { head(i, -184, c); for (const x of [2, 11]) i.dot(x, -187, rgb(PALE), 3, 1.5); i.path([[16, -186], [23, -180], [16, -177]], c, 1.4, .8, 1, .2, .8); coat(i, -164, -66, c); for (const m of [1, -1]) { i.path([[m * 13, -66], [m * 12, 0]], c, 2.2, .8, .8, .6, .5); i.path([[m * 25, -148], [m * 35, -108], [m * 24, -84]], c, 2.4, .7, .7, .5, .4); } },
  tray(i, c) { MAN.stand(i, c); i.path([[-46, -118], [46, -118]], GOLD, 1.6, .9, 1.2, .4, .9); i.path([[-12, -120], [-10, -136], [10, -136], [12, -120]], WARM, 1.6, .8, 1.1, .3, .8); },
  files(i, c) { MAN.stand(i, c); for (let n = 0; n < 5; n++) i.path([[-30, -96 - 13 * n], [30, -96 - 13 * n]], PALE, 2, .8, 1, .5, .8); },
  sit(i, c) { head(i, -140, c); coat(i, -120, -46, c, .9); i.path([[-30, -46], [30, -46], [32, 0]], c, 2.4, .8, .7, .5, .4); i.path([[20, -100], [44, -84], [70, -88]], c, 2.4, .8, .8, .5, .5); MAN.desk(i); },
  desk(i) { i.path([[34, -80], [128, -80]], GREY, 2.4, .8, .9, .4, .7); i.path([[118, -80], [118, 0]], GREY, 3, .8, .6, .4, .5); },
  bust(i, c) { head(i, -92, c, 20); i.path(both([[8, -70], [38, -54], [46, 0]]), c, 2, .8, 1, .5, .7); i.fill(both([[8, -70], [38, -54], [46, 0]]), 200, c, .55); },
};
const THING = {
  collar: i => { i.path(I.arc(0, -16, 16), GOLD, 1.4, .8, 1.2, .3, .9); i.path(I.arc(0, 4, 5), WARM, 1.2, .8, 1.3, .2, 1); },
  boot: i => i.path([[-14, -46], [8, -46], [8, -16], [26, -10], [26, 0], [-14, 0], [-14, -46]], WARM, 1.4, .8, 1.1, .3, .9),
  umbrella: i => { i.path(I.arc(0, -34, 28, Math.PI, TAU), CYAN, 1.4, .8, 1.1, .3, .9); i.path([[-28, -34], [28, -34]], CYAN, 1.8, .7, .9, .3, .8); i.path([[0, -62], [0, -4], [8, 0], [12, -8]], WARM, 1.5, .8, 1.1, .2, .9); },
  buttons: i => { i.path([[-14, -44], [-18, -36], [-18, 0], [18, 0], [18, -36], [14, -44], [-14, -44]], PALE, 1.5, .8, 1, .3, .9); for (const [x, y] of [[-8, -8], [6, -10], [-2, -20], [9, -24]]) i.path(I.arc(x, y, 4, 0, TAU, 14), GOLD, 1.2, .8, 1.2, .2, 1); },
  glove: i => i.path([[-10, 0], [-10, -18], [-20, -26], [-15, -31], [-8, -26], [-9, -46], [-3, -46], [-2, -30], [1, -50], [7, -49], [6, -30], [12, -44], [17, -41], [11, 0], [-10, 0]], WARM, 1.3, .7, 1.1, .2, .9),
  iron: i => { i.path([[-26, 0], [30, 0], [16, -20], [-22, -20], [-26, 0]], GREY, 1.3, .9, 1.4, .3, 1); i.path([[-14, -20], [-14, -36], [12, -36], [12, -20]], GOLD, 1.4, .8, 1.1, .3, .9); },
  flute: i => { i.path([[-34, -5], [34, -5], [34, -12], [-34, -12], [-34, -5]], GOLD, 1.4, .7, 1.1, .2, .9); for (let n = 0; n < 5; n++) i.dot(-10 + n * 9, -8, rgb(PALE), 1.6, 1.4); },
  key: null,
};

export const SIGN = {
  fish: [[...Array.from({ length: 21 }, (_, n) => { const t = -.75 + n / 20 * 1.5; return [t, -.42 * Math.cos(t * 2.1)]; }), [.98, .42], [.98, -.42], ...Array.from({ length: 21 }, (_, n) => { const t = .75 - n / 20 * 1.5; return [t, .42 * Math.cos(t * 2.1)]; })], I.arc(-.42, -.06, .07, 0, TAU, 10)],
  bell: [I.bend([[-.8, .5], [-.55, .25], [-.45, -.4], [0, -.85], [.45, -.4], [.55, .25], [.8, .5]]), [[-.8, .5], [.8, .5]], I.arc(0, .68, .16, 0, TAU, 16)],
  snail: [Array.from({ length: 60 }, (_, n) => { const t = n / 59 * 4.2 * Math.PI, r = .1 + .5 * n / 59; return [.12 + r * Math.cos(t), -.1 + r * Math.sin(t)]; }), I.bend([[.7, .55], [-.5, .55], [-.8, .2], [-.82, -.25]]), [[-.82, -.25], [-1, -.5]], [[-.82, -.25], [-.66, -.52]]],
  star: [Array.from({ length: 11 }, (_, n) => { const r = n % 2 ? .4 : .95, t = -Math.PI / 2 + n * Math.PI / 5; return [r * Math.cos(t), r * Math.sin(t)]; })],
  leaf: [I.bend([[0, .6], [-.62, .1], [-.4, -.55], [0, -.95], [.4, -.55], [.62, .1], [0, .6]]), [[0, .95], [0, -.7]], [[0, .2], [.34, -.1]], [[0, .2], [-.34, -.1]], [[0, -.2], [.26, -.45]], [[0, -.2], [-.26, -.45]]],
  moon: [[...I.arc(0, 0, .85, .9, 5.38, 30), ...I.arc(.42, 0, .66, 4.95, 1.33, 24)]],
  cup: [[[-.6, -.5], [-.45, .6], [.35, .6], [.5, -.5], [-.6, -.5]], I.arc(.55, .0, .28, -1.4, 1.6, 14), [[-.2, -.65], [-.1, -.95]], [[.1, -.65], [.2, -.95]]],
  feather: [I.bend([[-.6, .95], [-.1, .1], [.55, -.9]]), I.bend([[-.3, .5], [-.55, .0], [-.1, -.6], [.55, -.9], [.5, -.2], [.15, .3], [-.3, .5]])],
};
export const sign = (i, name, r, c, gain = 1) => { for (const p of SIGN[name] || wolf.SIGNS[name]) i.path(S(r, p), c, 1.7, .9, 1.2 * gain, .3, .9); };


const AT_HOME = { fish: 'fishwife', bell: 'sexton', coming: 'knitter', snail: 'knitter', star: 'baker', leaf: 'girl', moon: 'lodger', cup: 'cook', feather: 'tenant' };


export function stageRoom(v, room, him, { gl, moving, d, q, SW, SH, Y, shape }) {
  const s = (d ? 1.184 * (BOX[room.id][2] > 4000 ? .87 : 1) : .86) * q, [bx, by, bw, bh] = BOX[room.id], base = Y(d ? 740 : 640); paint(gl, room.id); let cam = null, A = 1;
  const ink = fn => { const g = v.ink(fn, { alpha: 0 }); g.o = null; return g; }, sx = x => cam[1] + x * s, sy = y => cam[2] + y * s;
  const put = (g, x, y, { k = 1, turn = 0, alpha = 1 } = {}) => { const a = sx(x), b = sy(y); if (v.freed || a < -230 || a > SW + 230 || b < -230 || b > SH + 330) return; gl.draw(g.p, { x: a, y: b, s: s * k, turn, alpha: alpha * A }); };
  const rect = (col, x, y, w, h, alpha) => { if (w > 0 && h > 0 && alpha > .003) gl.picture(pixel(gl, col), [sx(x), sy(y), w * s, h * s], { alpha: alpha * A }); }, glow = (x, y, rx, ry, col, alpha) => gl.glow(sx(x), sy(y), rx * s, ry * s, rgb(col), alpha * A);
  const WATER = '#2c6f98', beat = n => Math.sin(gl.time * 1.3 + n * 1.7), folk = crowd({ ink, put, him, shade: ([x, y, w, h], alpha) => gl.picture(dusk(gl), [sx(x), sy(y), w * s, h * s], { alpha: alpha * A }), time: () => moving() ? gl.time : 0, sheet: () => crowds[peopleOf(room.id)] && shape.people?.[peopleOf(room.id)], show: ([x, y, w, h], cut, alpha, [px, py, turn] = [0, 0, 0]) => gl.picture(crowds[peopleOf(room.id)], [sx(x), sy(y), w * s, h * s], { cut, alpha: alpha * A, spin: [sx(px), sy(py), turn] }) }), kit = { v, room, him, folk, gl, d, moving, shape, ink, put, rect, glow, beat, WATER, sx, sy, s, SW, fade: () => A }, look = [LOOK, wolf.LOOK, tree.LOOK, web.LOOK, cog.LOOK, moon.LOOK, rib.LOOK, eye.LOOK, flame.LOOK, wing.LOOK, sun.LOOK].find(l => l[room.id])[room.id](kit);
  const hold = (want, size, from, whole) => whole * s < size ? (size - whole * s) / 2 - from * s : clamp(want, size - (from + whole) * s, -from * s);
  const aim = () => [s, hold(SW / 2 - (him.x + 60 * him.face) * s, SW, bx, bw), hold(base - (look.level?.() ?? look.foot(him.x)) * s, SH, by, bh)];
  return {
    foot: look.foot, at: look.at, get cam() { return cam ||= aim(); },
    tick(dt) { const to = aim(), e = moving() ? 1 - Math.exp(-dt * 5) : 1; cam = (cam ||= to).map((c, i) => mix(c, to[i], e)); look.tick?.(dt); },
    draw(a) {
      cam ||= aim(); A = a; gl.picture(plates[room.id], [sx(bx), sy(by), bw * s, bh * s], { alpha: a });
      const who = room.talk.now?.who, at = who && (who === 'HE' ? [him.x, look.foot(him.x) - 190] : look.who?.(who)); if (at) glow(...at, 120, 120, who === 'HE' ? WARM : ['CLERK', 'FOREMAN', 'SAWYER', 'SORTER', 'STOKER'].includes(who) ? GOLD : CYAN, .3 + .1 * beat(0));      
      look.draw();
    },
  };
}

const LOOK = {
  stair({ room, him, gl, folk, ink, put, rect, glow, beat, WATER, sx, sy, s, SW, fade }) {
    const porter = folk.of(i => MAN.stand(i, CYAN)), desk = ink(MAN.desk), man = Object.fromEntries(['stand', 'sit', 'tray', 'files'].map(n => [n, ink(i => MAN[n](i, CYAN))])), dome = (r, under, high) => ink(i => { i.path(I.arc(0, -under, 1, Math.PI, TAU).map(([x, y]) => [x * r, -under + (y + under) * high]), PALE, 2, .9, 1, 1, .6); i.path([[-r, -under], [r, -under]], CYAN, 2.4, .7, .8, .8, .5); }), bell = dome(130, 130, 215), arches = {}, mote = ink(i => i.dot(0, 0, rgb(PALE), 3, .9));
    const arch = w => arches[w] ||= ink(i => i.path([[-w, 0], [-w, -150], ...I.arc(0, 0, 1, Math.PI, TAU).map(([x, y]) => [x * w, -150 + 178 * y]), [w, -150], [w, 0]], PALE, 2, .9, 1, .8, .6)), bend = [1, -1].map(m => ink(i => i.path(Array.from({ length: 24 }, (_, n) => { const x = -BEND + n / 23 * BEND; return [m * x, -ROOF.first([0, 0], x)]; }), CYAN, 2.4, .8, .8, .8, .5)));
    const wheel = ink(i => { i.path(I.arc(0, 0, 40), GOLD, 1.8, 1, 1.2, .5, .9); i.path(I.arc(0, 0, 9), GOLD, 1.8, .9, 1.2, .3, .9); for (let n = 0; n < 5; n++) { const a = n * TAU / 5; i.path([[9 * Math.cos(a), 9 * Math.sin(a)], [40 * Math.cos(a), 40 * Math.sin(a)]], GOLD, 2, .9, 1, .4, .8); } }), bead = ink(i => { for (let n = 0; n < 20; n++) i.dot(I.bell(2.5), I.bell(2.5), rgb(CYAN), 1.2, 1); }), sheet = ink(i => i.path([[-9, -6], [9, -8], [10, 6], [-8, 8], [-9, -6]], PALE, 1.8, .7, .9, .3, .7));
    const at = [[0, 960], [0, 1660], [1, 1700], [1, 1120], [1, 560], [2, 920], [2, 1560], [3, 1600], [3, 860], [4, 630], [4, 1130], [4, 1630], [5, 1500], [5, 600]], turns = {}; let turned = null;
    const foot = () => room.lift !== undefined ? mix(5 * STOREY, -90, ease(clamp(room.lift / 8))) : (room.floor + (room.held ? ease(clamp(room.fall / .9)) : 0)) * STOREY;
    return {
      foot, at: () => foot() - 130, who: w => w === 'PORTER' ? (room.lift === undefined ? [330, -170] : null) : w === 'TYPIST' ? [1700, STOREY - 140] : w === 'PLUMBER' ? (room.floor === 2 ? [250, 2 * STOREY - 180] : [1840, 3 * STOREY - 180]) : w === 'TRAY' ? [room.bells[0]?.x ?? 0, room.floor * STOREY - 180] : [room.bells[1]?.x ?? 0, room.floor * STOREY - 180],
      tick(dt) { if (room.turned !== turned) { turned = room.turned; if (turned) (turns[turned.x] ||= { to: 0, now: 0 }).to += 1.4; } for (const t of Object.values(turns)) t.now = mix(t.now, t.to, Math.min(1, dt * 7)); },
      draw() {
        const now = room.floor, up = room.lift !== undefined;
        at.forEach(([f, x], n) => { const p = behind(x, f * STOREY); if (folk.lay('typist', ...p, { id: n })) folk.thing('desk', ...p, { k: SMALL }) || put(desk, ...p, { k: SMALL, alpha: .8 }); else put(man.sit, ...behind(x, f * STOREY), { k: SMALL, alpha: .75 + .1 * beat(n) }); }); const say = room.talk.now?.who; folk.stand(porter, 330, 0, { turn: .02 * beat(1), who: 'porter', says: say === 'PORTER' }); for (const [x, f] of [[250, 2], [1840, 3]]) folk.stand(porter, x, f * STOREY, { who: 'porter', says: say === 'PLUMBER' && (room.floor === 2) === (f === 2) });
        FLIGHTS.forEach((f, n) => {                                          
          const y = n * STOREY, level = up || n < now ? 1 : n > now ? .35 : room.level, high = HIGH * level, own = n === now && !up;
          const water = (a, b, top, foot) => { if (top > foot && b > a && sx(b) > 0 && sx(a) < SW) gl.picture(deep(gl), [sx(a), sy(y - top), (b - a) * s, (top - foot) * s], { alpha: .55 * fade(), cut: [0, 1 - top / HIGH, 1, (top - foot) / HIGH] }); }, skin = (a, b, h) => { if (h > 3 && h < HIGH) rect(CYAN, a, y - h, b - a, 3, .5); };
          const low = Math.min(high, WAIST), airs = own ? room.airs.map((r, i, all) => [i && i < all.length - 1 ? i <= (f.air || []).length ? 'arch' : 'bell' : r[0] ? 'last' : 'first', r]) : [], ends = kind => kind === 'first' || kind === 'last', much = ([kind, [a, b]]) => ends(kind) ? clamp((Math.min(...room.bells.map(c => Math.abs(c.x - (kind === 'first' ? b : a)))) - 200) / 80) : 1, reach = ([kind, [a, b]]) => kind === 'arch' ? [a - 20, b + 20] : [Math.max(0, a), Math.min(2100, b)];
          water(0, 2100, low, 0); if (high <= WAIST) skin(0, 2100, high); else {                  
            let x = 0; const full = (a, b) => { water(a, b, high, WAIST); skin(a, b, high); };
            for (const air of airs.slice().sort((p, q) => reach(p)[0] - reach(q)[0])) {
              const [a, b] = reach(air); if (a > x) { full(x, a); x = a; }
              for (let e; x < b; x = e) { e = Math.min(b, x + 6); if (sx(e) < 0 || sx(x) > SW) continue; const over = Math.max(...airs.map(([kind, r]) => x + 3 > r[0] - 20 && x + 3 < r[1] + 20 ? WAIST + (ROOF[kind](r, x + 3) - WAIST) * much([kind, r]) : WAIST)); if (over < high) { water(x, e, high, over); skin(x, e, high); } if (over > WAIST) skin(x, e, WAIST); }
            }
            full(x, 2100);
          }
          if (own && high > WAIST) for (const air of airs) if (ends(air[0])) { const first = air[0] === 'first'; put(bend[first ? 0 : 1], air[1][first ? 1 : 0], y, { alpha: .6 * much(air) }); }      
          for (let i = 0; i < 4; i++) glow(280 + 520 * i + 90 * beat(i * .7 + n), y - high * .55, 230, 70, CYAN, .07 * level);          
          for (const [i, x] of PANES[n].entries()) for (let m = 0; m < 4; m++) { const t = (gl.time * (.02 + .005 * m) + m * .27 + i * .39) % 1; put(mote, x - 60 + 40 * m + 90 * t, y - 250 + 190 * t + 6 * beat(m + i), { k: .5 + .15 * m, alpha: .55 * Math.sin(Math.PI * t) }); }
          for (const [a, b] of f.air || []) put(arch((b - a) / 2 + 20), (a + b) / 2, y, { alpha: n === now ? .5 * room.level : 0 });      
          for (const x of f.wheels || []) { if (n === now) glow(x, y - 130, 80, 80, GOLD, .22 + .05 * beat(0)); if (!folk.thing('valve', x, y - 130, { turn: turns[x]?.now || 0 })) put(wheel, x, y - 130, { turn: turns[x]?.now || 0, alpha: n === now ? 1 : .4 }); if (n === now) for (let i = 0; i < 5; i++) put(bead, x - 40 + 20 * i, y - 192, { alpha: clamp(room.dry / PUMP.most * 5 - i) * (Math.abs(x - him.x) < 700 ? 1 : 0) + .12 }); }
          for (let i = 0; i < 4; i++) { const p = [380 + i * 460 + 30 * beat(i + n), y - 30 - (high - 60) * (.4 + .15 * i) + 8 * beat(i * 2 + n)], o = { turn: beat(i) * .5, alpha: level > .3 ? .85 : 0 }; if (!folk.thing('letter', ...p, o)) put(sheet, ...p, o); }
        });
        if (!up && room.f.air && room.tide.state === 'warn') { const t = room.tide.t - 4, y = now * STOREY; rect(WATER, 0, y - 18 * (1 - t / 1.7), 2100, 18, .6); rect(CYAN, 0, y - 18 * (1 - t / 1.7), 2100, 3, .8); }      
        if (!up) room.bells.forEach((b, i) => { glow(b.x, now * STOREY - 200, 190, 220, CYAN, .12); put(bell, b.x, now * STOREY); b.side = mix(b.side ?? 74, him.x > b.x + 30 ? -74 : 74, .06); if (!folk.lay(i ? 'files' : 'tray', b.x + b.side, now * STOREY, { id: `bell${i}`, look: him.x > b.x + b.side ? 1 : -1, k: 1 / SMALL })) put(i ? man.files : man.tray, b.x + b.side, now * STOREY, { turn: .015 * beat(i) }); }); else { glow(him.x, foot() - 170, 200, 230, WARM, .16); put(bell, him.x, foot()); }
      },
    };
  },

  office({ v, room, him, gl, shape, folk, ink, put, rect, glow, beat, WATER }) {
    const things = Object.fromEntries(Object.keys(THINGS).map(n => [n, ink(n === 'key' ? i => I.key(i, shape.doors.wave, 0, -58, 62) : THING[n])])), bent = w => ink(i => i.path(Array.from({ length: 23 }, (_, n) => { const x = -55 + 5 * n; return [x, w * 7 * Math.cos(x / 55 * Math.PI / 2)]; }), PALE, 1.8, .8, .9, .5, .8)), sags = Object.fromEntries([1, 2, 3, 4, 5].map(w => [w, bent(w)]));
    const pan = ink(i => { i.path([[-46, 0], [46, 0]], GOLD, 1.5, .9, 1.2, .3, .9); i.path([[-46, 0], [-30, 10], [30, 10], [46, 0]], GOLD, 1.8, .8, 1, .3, .7); }), post = ink(i => { i.path([[0, 0], [0, -168]], GOLD, 2, .8, 1, .4, .7); i.path([[-20, 0], [0, -8], [20, 0]], GOLD, 1.8, .8, 1, .3, .7); }), clerk = ink(i => { MAN.bust(i, GOLD); i.path([[-70, 2], [70, 2]], WARM, 2, .8, 1, .4, .8); }), lady = folk.of(i => MAN.stand(i, CYAN)), bead = ink(i => { for (let n = 0; n < 22; n++) i.dot(I.bell(2.4), I.bell(2.4), rgb(GOLD), 1.3, 1.1); }), lamp = ink(i => { i.path([[0, -238], [0, 0]], GREY, 3, .7, .7, .3, .5); i.path([[-22, 0], [-10, -20], [10, -20], [22, 0]], GOLD, 1.8, .9, 1.2, .3, .9); });
    const mote = ink(i => i.dot(0, 0, rgb(PALE), 3, .9)); let caller = 'LADY';
    const worn = {}; for (const n of Object.keys(THINGS)) worn[THINGS[n].gap] = (worn[THINGS[n].gap] || 0) + THINGS[n].w; const side = { glove: -26, flute: 20 }, sag = x => x === SILL ? 0 : Math.min(5, worn[x]) * 7, shelf = x => x === SILL ? 590 : SHELF, was = {};
    const seat = n => { const t = THINGS[n]; return { bench: [t.x, 650], hand: [him.x + (46 + 58 * room.load.indexOf(n)) * him.face, FLOOR - 96], scales: [SCALES, 556 + t.w * 14], gap: [t.gap + (side[n] || 0), shelf(t.gap) + sag(t.gap) - 2], sill: [SILL, 588], given: [SHUT + 40, 600], belt: [him.x, FLOOR - 90] }[room.at[n]]; };
    return {
      foot: () => FLOOR, at: x => x < 640 ? 625 : Math.abs(x - SCALES) < 90 ? 545 : x < 1540 ? 545 : 560, who: w => w === 'CLERK' ? [1690, 520] : ['LADY', 'HOPPER'].includes(w) ? [SHUT + 20, 560] : null,
      draw() {
        
        for (let n = 0; n < 22; n++) { const t = (gl.time * (.018 + .004 * (n % 4)) + n * .618) % 1, near = n < 14; put(mote, near ? 1880 - 520 * t : 480 + 1100 * ((n * .37 + .25 * t) % 1), (near ? 420 + (n * 67) % 230 : 90 + (n * 41) % 120) + 26 * t + 7 * beat(n), { k: .5 + .5 * ((n * .29) % 1), alpha: (near ? .5 : .32) * Math.sin(Math.PI * t) }); }
        const sway = .10 * beat(0); glow(1690 - 300 * sway, 470, 330, 280, GOLD, .16); if (!folk.thing('hanglamp', 1690, 182, { turn: sway })) put(lamp, 1690, 420, { turn: sway }); { const high = 655 - 34 * (1 + beat(.3)); rect(WATER, SHUT + 28, high, 64, 706 - high, .34); rect(CYAN, SHUT + 28, high, 64, 3, .5); }      
        const guest = room.talk.now?.who; if (['LADY', 'HOPPER'].includes(guest)) caller = guest; if (room.round === 3 || guest === caller) folk.stand(lady, SHUT + 24, FLOOR, { turn: .03 * beat(2), alpha: .95, who: caller.toLowerCase(), says: guest === caller });
        if (!folk.lay('clerk', 1690, 694, { sill: 604, k: 1 / SMALL, says: guest === 'CLERK' })) put(clerk, 1690, 604, { turn: .02 * beat(1) }); const top = room.carries, on = room.onScales || room.passed && room.age - room.passed < .9 && top, w = on ? THINGS[on].w : 0; if (room.quick && top && room.weighed.has(top) && !him.away) for (let i = 0; i < THINGS[top].w; i++) put(bead, him.x + 46 * him.face + (i - (THINGS[top].w - 1) / 2) * 17, FLOOR - 74);      
        v.sunk = mix(v.sunk || 0, w, .14); if (!folk.thing('scales', SCALES, 650)) put(post, SCALES, 650); if (!folk.thing('pan', SCALES, 556 + v.sunk * 14)) put(pan, SCALES, 556 + v.sunk * 14); for (let i = 0; i < w; i++) put(bead, SCALES + 62, 640 - 18 * i);
        for (const x of Object.keys(worn).map(Number)) if (x !== SILL)  if (!folk.thing(`shelf${'abcde'[Math.min(5, worn[x]) - 1]}`, x, shelf(x))) put(sags[Math.min(5, worn[x])], x, shelf(x)); for (const g of room.gaps) for (let i = 0; i < g.w; i++) put(bead, g.x + (i - (g.w - 1) / 2) * 17, shelf(g.x) + sag(g.x) + 26);
        if (room.load.length > 1 && !him.away) { const w = 58 * room.load.length + 24, x = him.face < 0 ? him.x - w : him.x; rect(GOLD, x, FLOOR - 97, w, 7, .75); rect(PALE, x, FLOOR - 97, w, 2, .8); }      
        for (const n of Object.keys(room.at)) { if (him.away && ['hand', 'belt'].includes(room.at[n])) continue; const at = room.at[n], o = was[n] ||= { at, from: seat(n), t: -9, last: seat(n) }; if (o.at !== at) { o.at = at; o.from = o.last; o.t = v.age; } const e = ease(clamp((v.age - o.t) / .35)), [x, y] = seat(n); o.last = [mix(o.from[0], x, e), mix(o.from[1], y, e) - 70 * Math.sin(Math.PI * e)]; const no = room.wrong && at === 'hand' ? Math.max(0, 1 - (room.age - room.wrong) / .5) : 0; const X = o.last[0] + 12 * no * Math.sin(v.age * 40), how = { alpha: at === 'given' || at === 'belt' ? 1 - e : 1, k: at === 'gap' ? .95 : 1.15 }; if (['bench', 'sill'].includes(at)) glow(X, o.last[1] - 26, 62, 52, GOLD, .2 + .05 * beat(X)); if (!folk.thing(n, X, o.last[1], how)) put(things[n], X, o.last[1], how); }
        if (room.post) glow(SHUT + 20, 510, 200, 260, CYAN, .2 + .06 * beat(0));
      },
    };
  },

  post({ v, room, him, gl, d, folk, ink, put, rect, glow, beat, sx, sy, s, SW, fade }) {
    const lamps = [-123, 858, 1478, 3624, 3829, 4198, 4699, 5078, 6508], motes = Array.from({ length: 110 }, () => [Math.random(), Math.random()]);
    const signs = Object.fromEntries(Object.keys(SIGN).map(n => [n, ink(i => sign(i, n, 40, WARM))])), bust = ink(i => MAN.bust(i, CYAN)), cloud = ink(i => { for (let n = 0; n < 160; n++) i.dot(I.bell(20), I.bell(14), rgb(GREY), I.rand(.8, 2.2), I.rand(.1, .5)); }), whale = ink(i => { i.path(I.bend([[-420, 60], [-300, -20], [-60, -70], [200, -40], [360, 20], [470, -50], [500, 10], [400, 50]]), CYAN, 3, 1, .6, 2, .4); }),  aside = (x, y) => { const c = v.card; return !c?.[4] || Math.abs(sy(y) - c[1]) > 150 * s ? 1 : clamp((Math.abs(sx(x) - c[0]) - 225 * s) / (90 * s), 0, 1); }, wash = ink(i => { i.path(I.bend([[-170, 0], [0, 26], [170, 0]]), GREY, 3, .7, .8, .4, .6); for (const [x, w, h] of [[-110, 34, 60], [-40, 50, 44], [50, 30, 70]]) i.path([[x, 18], [x + w, 20], [x + w - 4, 20 + h], [x + 4, 18 + h], [x, 18]], PALE, 2.6, .7, .7, .6, .5); }), mote = ink(i => i.dot(0, 0, rgb(PALE), 3, .9));
    const sea = () => { const t = room.tide; return t.state === 'out' ? 800 : t.state === 'warn' ? mix(800, 832, ease(clamp((t.t - 4) / 1))) : mix(832, 670, t.level); };
    return {
      foot: ground, level: () => d ? 900 : 690, at: x => { const p = POST.houses.flatMap(h => h.panes).find(([a]) => Math.abs(a - x) < 62); return p ? pane(p[0]) : ground(x) - 120; }, who: w => w === 'CLERK' ? null : room.knock ? [room.knock.x, pane(room.knock.x)] : null,
      draw() {
        const high = sea(), k = room.knock, w = room.talk.now?.who, open = k && room.talk.now && w !== 'CLERK' && room.talk.now.key !== 'post-wet'; for (let n = 0; n < 6; n++) { const t = ((v.age * .16 + n / 6) % 1); put(cloud, 650 + 60 * t + 10 * beat(n), 278 - 300 * t, { k: .7 + t, alpha: .5 * (1 - t) }); }
        POST.houses.forEach((h, n) => h.panes.forEach(([x, name], i) => { const on = room.shows(n, i), y = pane(x), done = n < room.house && name === h.sign, u = Math.max(0, 1 - (room.age - (room.knock?.x === x ? room.knock.t : -9)) / .4); const wide = h.panes.length > 2 ? 106 : 126, lit = (on ? .62 : .05) + (done ? .2 : 0) + .02 * beat(x); if (sx(x) > -200 && sx(x) < SW + 200) gl.picture(amber(gl), [sx(x - wide / 2), sy(y - 68), wide * s, 138 * s], { alpha: lit * fade() }); rect(WARM, x - wide / 2, y - 68, wide, 138, .3 * u); if (on) { glow(x, y, 120, 130, GOLD, .13); put(signs[name], x, y, { k: 1 + .12 * u, alpha: open && k.x === x ? .12 : 1 }); } }));
        const home = open && AT_HOME[room.talk.now.key.slice(5)], y0 = open && pane(k.x); if (home && !folk.lay(home, k.x, y0 + 149, { sill: y0 + 64, within: [k.x - 53, k.x + 53], k: 1 / SMALL, look: 0, says: w !== 'HE', id: home })) put(bust, k.x, y0 + 64, { k: 1.05, turn: .03 * beat(0) }); [1221, 2661, 4461].forEach((x, n) => put(wash, x, 906 + 4 * beat(n), { turn: .05 * beat(n * 1.3), alpha: aside(x, 940) }));      
        for (let n = 0; n < 9; n++) glow(-100 + 800 * n + 260 * Math.sin(gl.time * .05 + n * 2.1), 470 + 40 * beat(n * .6), 420, 90, CYAN, .05 + .015 * beat(n));      
        motes.forEach(([a, b], n) => { const t = (gl.time * (.022 + .006 * (n % 4)) + b) % 1; put(mote, -300 + 6900 * a + 60 * t + 8 * beat(n), high - 20 - 420 * t, { k: .45 + .55 * ((n * .29) % 1), alpha: .55 * Math.sin(Math.PI * t) }); });      
        gl.picture(deep(gl), [sx(-320), sy(high), (POST.end + 640) * s, (1050 - high) * s], { alpha: .36 * fade() }); for (let n = 0; n < 18; n++) glow(-120 + 380 * n + 80 * beat(n * .7), 900 + 14 * beat(n), 210, 90, CYAN, .08); for (const [n, x] of lamps.entries()) glow(x + 6 * beat(n), 950, 130, 170, GOLD, .17 + .03 * beat(n * 1.9));      
        rect(CYAN, -320, high, POST.end + 640, 3, .6); put(whale, him.x + 900 - ((v.age * 60) % 1900), 930 + 12 * beat(0), { alpha: .22 });
        if (room.tide.state === 'warn') rect(CYAN, -320, high + 10, POST.end + 640, 2, .5);
      },
    };
  },

  dark({ folk, room, him, gl, moving, shape, ink, put, rect, glow, beat, sx, sy, s, fade }) {
    const clerk = ink(i => MAN.bust(i, GOLD)), paper = ink(i => { i.path([[-24, -16], [22, -18], [24, 16], [-22, 18], [-24, -16]], PALE, 1.4, .9, 1.2, .3, 1); for (const y of [-7, 0, 7]) i.path([[-14, y], [13, y - 1]], GREY, 2, .7, .9, .3, .7); }), ring = ink(i => i.path(I.placed(0, 0, 250)(I.pairs(shape.doors.wave.door.ring)), GOLD, 1.4, .9, 1.3, .6, 1)), mote = ink(i => i.dot(0, 0, rgb(WARM), 2.4, 1.2)), lit = Array(DARK.lights).fill(1), pane = (tex, x, y, w, h, a) => gl.picture(tex, [sx(x), sy(y), w * s, h * s], { alpha: a * fade() });
    const cloud = ink(i => { for (let n = 0; n < 160; n++) i.dot(I.bell(20), I.bell(14), rgb(GREY), I.rand(.8, 2.2), I.rand(.1, .5)); }), dust = Array.from({ length: 46 }, () => [Math.random(), Math.random()]); let hers = 1, door = 0, air = 0;      
    return {
      foot: () => 700, at: () => 600, who: w => w === 'CLERK' ? [DARK.hers, HERS] : null,
      tick(dt) { lit.forEach((l, i) => { lit[i] = clamp(l + (i < room.out ? -dt : dt) / .5); }); hers = clamp(hers + (room.lamp ? dt : -dt) / .7); door = clamp(door + (room.state === 'door' ? dt : -dt) / 1.4); if (moving()) air += dt * Math.max(hers, door); },
      draw() {
        const live = .45 + .55 * Math.max(hers, door);
        for (let n = 0; n < 4; n++) { const t = (air * .1 + n / 4) % 1; put(cloud, 106 + 40 * t, 262 - 130 * t, { k: .4 + .6 * t, alpha: .4 * (1 - t) * hers }); }      
        lit.forEach((l, i) => { const [x, y, w, h] = street(i); rect(NIGHT, x - w / 2, y - h / 2, w, h, (.1 + .022 * i) * (1 - l)); pane(amber(gl), x - w / 2, y - h / 2, w, h, l); rect(WARM, x - w / 2, y - h / 2, w, h, .3 * l); glow(x, y, w * 1.8, h * 1.6, GOLD, (.28 + .03 * beat(i * 1.7)) * l); if (l < 1 && l > 0) for (let n = 0; n < 4; n++) put(mote, x + (n - 1.5) * w * .3 + 8 * beat(n), y - (1 - l) * 90 - n * 6, { alpha: l }); });      
        for (let n = 0; n < 5; n++) glow(-160 + 340 * n + 160 * Math.sin(air * .06 + n * 2.1), 560 + 30 * Math.sin(air * .3 + n), 360, 100, CYAN, .06 * live);      
        dust.forEach(([a, b], n) => { const t = (air * (.018 + .005 * (n % 4)) + b) % 1; put(mote, -300 + 1600 * a + 50 * t, 690 - 420 * t, { k: .4 + .5 * ((n * .29) % 1), alpha: .4 * live * Math.sin(Math.PI * t) }); });
        pane(arched(gl), DARK.hers - 58, 450, 116, 242, hers); glow(DARK.hers, 590, 230, 230, GOLD, .3 * hers); if (hers > 0 && !folk.lay('clerk', DARK.hers, HERS + 155, { sill: HERS + 138, within: [DARK.hers - 56, DARK.hers + 56], k: 1 / SMALL, alpha: hers, says: room.talk.now?.who === 'CLERK' })) put(clerk, DARK.hers, HERS + 74, { k: 1.1, turn: .015 * beat(0), alpha: hers });
        if (['paper', 'street', 'talk'].includes(room.state)) { if (room.state === 'paper') put(paper, DARK.hers + 22, HERS + 62 + 3 * beat(1), { k: 1.1 }); } else if (!him.away) put(paper, him.x + 40 * him.face, 610, { k: .8, alpha: .8 });
        if (door) { glow(DARK.door, 590, 190, 230, GOLD, .25 * door); glow(DARK.door, 600, 74, 130, PALE, (.5 + .05 * beat(0)) * door); glow(DARK.door, 712, 200, 26, GOLD, .4 * door); put(ring, DARK.door, 700, { alpha: door }); }
      },
    };
  },
};
