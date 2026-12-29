

import { stageAct } from './acts.js';
import { Beast, NATIONS, SWARM, TRIBES, WALK, actOf, HARD, buy, climb, doorsLeft, felled, firstDoor, fresh, onward, press, roomOf, sellerOf } from './flow.js';
import { FLOORS } from './floors.js';
import { GL, rgb } from './gl.js';
import * as I from './ink.js';
import { Body, SWUNG, gait, steps } from './body.js';
import { Bones, unpack } from './bones.js';
import { Meter, hands, rates, verdict } from './meter.js';
import { READY, ROOMS, WAYS } from './doors.js';
import { LONG, pass, walks, wayOf } from './pass.js';
import { Room } from './rooms.js';
import { isPainted, painting, sign, stageRoom } from './rooms.stage.js';
import { Sound, TOLD, cueOf, handCue, songOf } from './sound.js';

const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('c'), A = 'assets/';
const { GOLD, WARM, CYAN, GREEN, VIOLET, PALE, GREY, HUE } = I, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
let gl, shape, words, said, d = true, W0 = 1440, H0 = 900, SW = 1440, SH = 900, k = 1, q = 1;
const say = (key, n) => words[key].replace('{n}', n);
const X = x => SW / 2 + x - W0 / 2, Y = y => y * SH / H0;                    
const box = (x, foot, h, wide = 1) => [x - h * wide / 2, foot - h, h * wide, h];


const store = { get(n) { try { return JSON.parse(localStorage.getItem('mages-story-' + n)); } catch { return null; } }, set(n, v) { try { localStorage.setItem('mages-story-' + n, JSON.stringify(v)); return true; } catch { return false; } } };
const less = matchMedia('(prefers-reduced-motion: reduce)');
let state = fresh(), first = true, stillness = store.get('still') === true;
const moving = () => !stillness && !less.matches;
const sound = new Sound({ make: () => new (window.AudioContext || window.webkitAudioContext)(), load: f => buffer('sound/' + f), keeps: store });

const tread = b => { const f = b.clip === 'walk' ? Math.floor(b.t / b.m.walk.all * 2) : -1; if (f >= 0 && f !== b.foot) sound.play('step'); b.foot = f; };



const again = async get => { for (const ms of [400, 1000, 2500]) try { return await get(); } catch { await new Promise(ok => setTimeout(ok, ms)); } return get(); };
const image = src => again(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = A + src; }));
const file = src => again(() => fetch(A + src).then(r => { if (!r.ok) throw new Error(src); return r; })), buffer = src => file(src).then(r => r.arrayBuffer());

const until = async (get, v, miss) => { for (;;) try { return await get(); } catch { if (v?.gone) return; miss?.(); await new Promise(ok => setTimeout(ok, 3000)); } };

const keep = (all, name, load) => { if (!all[name]) (all[name] = load()).catch(() => { delete all[name]; }); return all[name]; };
const places = {}, tex = {}, snakes = {};
function place(name) {
  return keep(places, name, () => Promise.all([image(`${name}-dream.webp`), image(`${name}-clear.webp`), buffer(`${name}.bin`), Object.values(FLOORS).some(f => f.place === name) ? image(`${name}-free.webp`) : null, shape.bones[name] ? buffer(`${name}.bones.bin`) : null]).then(([a, b, l, c, s]) => {
    const p = { dream: gl.texture(a), clear: gl.texture(b), lights: gl.lights(l), free: c && gl.texture(c) }; p.part = Math.min(1, 90000 / p.lights.n);
    if (s) { const { ties, frames } = unpack(shape.bones[name], s); gl.tie(p.lights, ties); p.frames = frames; }
    return places[name].now = p;
  }));
}

const others = {};
function other(name, boxes, cut) {
  return keep(others, name, () => Promise.all([image(`${name}-other-dream.webp`), image(`${name}-other-free.webp`), cut ? image(`${name}-pieces.webp`) : null]).then(([a, b, c]) => {
    const t = gl.texture(b), piece = ([x0, y0, x1, y1]) => { const e = document.createElement('canvas'); e.width = x1 - x0; e.height = y1 - y0; e.getContext('2d').drawImage(c, -x0, -y0); return gl.texture(e); };
    others[name].now = { place: { dream: gl.texture(a), own: t }, pieces: c && boxes.map(piece) };
  }));
}

const ahead = s => { const r = roomOf(s); return r ? painting(gl, r, image) : place(floorOf(s).place); };
const isThere = s => { const r = roomOf(s); return r ? isPainted(r) : !!places[floorOf(s).place]?.now; };
const snake = name => keep(snakes, name, () => buffer(`snake-${name}.bin`).then(b => new Int16Array(b)));


class View {
  constructor(name) { this.name = name; this.age = 0; this.a = 0; this.shift = [0, 0]; this.under = []; this.pics = []; this.groups = []; this.options = []; this.on = -1; this.el = document.createElement('section'); this.el.className = 'view off'; stage.append(this.el); }
  free() { this.freed = true; for (const g of this.groups) gl.free(g.p); this.el.remove(); }
  
  ink(fn, o = {}, from) { const i = new I.Ink(from); fn(i); const g = { p: gl.ink(new Float32Array(i.a)), o }; this.groups.push(g); return g; }
  drop(g) { if (g) { gl.free(g.p); this.groups.splice(this.groups.indexOf(g), 1); } }
  dark(x, y, rx, ry, much = .7) { this.under.push([X(x), Y(y), rx, ry * Math.max(.85, q), much]); }
  text(tag, cls, t, x, y, size, { room = 0, anchor = 'm', color, lead = 1.24, into = this.el, dx = 0, dy = 0 } = {}) {
    const e = document.createElement(tag), px = Math.max(15, size * k), l = px * lead; e.className = cls; e.textContent = t;
    e.style.cssText = `left:${x * k - dx}px;top:${y * k - l / 2 - dy}px;font-size:${px}px;line-height:${lead};${room ? `max-width:${Math.min(room, SW - 32) * k}px;` : ''}${color ? `color:${color};` : ''}${anchor === 'l' ? 'text-align:left;' : ''}transform:translateX(${anchor === 'm' ? '-50%' : anchor === 'r' ? '-100%' : '0'})`;
    into.append(e); return e;
  }
  words(t, x, y, size, o) { return this.text('p', 'w', t, X(x), Y(y), size, o); }
  letters(t, x, y, size, colors, { tag = 'h2', away = 0, span = 210 } = {}) {
    const px = X(x), py = Y(y), s = size < 40 ? size : size * Math.min(1, .25 + .75 * q), c = colors.length > 1 ? colors : [colors[0], colors[0]];
    this.under.push([px, py, s * t.length * .42, s * .95, .5]);
    this.ink(i => i.letters(t, 'Cinzel', s, px, py, { colors, span }, away), s * k < 40 ? () => ({ alpha: .3 }) : {});    
    const e = this.text(tag, '', t, px, py, s, { lead: 1 }); e.style.fontSize = s * k + 'px'; e.style.lineHeight = 1; e.style.top = (py - s / 2) * k + 'px';
    e.style.backgroundImage = `linear-gradient(100deg,${c.join(',')})`; e.style.opacity = s * k >= 56 ? .8 : .95; return e;
  }
  button(b, act, label) {
    const e = document.createElement('button'); e.type = 'button'; if (label) e.setAttribute('aria-label', label);
    const w = Math.max(44, b[2] * k), h = Math.max(44, b[3] * k), x = (b[0] + b[2] / 2) * k - w / 2, y = (b[1] + b[3] / 2) * k - h / 2;
    e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; e.at = [x, y]; this.el.append(e);
    
    let from = null, lifted = -1e4; const push = () => { if (!this.gone && this.a > .5) act(); };
    e.addEventListener('pointerdown', ev => { from = ev.pointerType === 'touch' ? [ev.clientX, ev.clientY] : null; }); e.addEventListener('pointercancel', () => { from = null; });
    e.addEventListener('pointerup', ev => { const f = from; from = null; if (f && Math.hypot(ev.clientX - f[0], ev.clientY - f[1]) < 14) { lifted = performance.now(); push(); } });
    e.addEventListener('click', ev => { ev.stopPropagation(); if (performance.now() - lifted > 700) push(); }); return e;
  }
  
  option(e, ring, mid, draw) { const o = { e, ring, mid, f: 0, ...draw }, n = this.options.push(o) - 1; e.addEventListener('focus', () => this.focus(n)); e.addEventListener('pointerenter', () => this.focus(n)); return o; }
  door(nation, x, foot, h, key, act, { size = 22, room = 170, side = false } = {}) {
    const px = X(x), py = Y(foot), hh = h * q, s = shape.doors[nation], ring = I.placed(px, py, hh)(I.pairs(s.door.ring));
    this.under.push([px, py - hh * .42, hh * .36, hh * .5, .78]);
    const e = this.button([px - room / 2, py - hh, room, hh + size * 3], act), t = this.text('span', 'w', say(key), px, py + size * 1.2, size, { room, into: e, dx: e.at[0], dy: e.at[1] });
    const o = this.option(e, ring, [px, py - hh * .45], { t });
    this.ink(i => I.lightDoor(i, s, px, py, hh, false), () => ({ alpha: 1 - .85 * o.f })); this.ink(i => I.lightDoor(i, s, px, py, hh, true), () => ({ alpha: o.f }));
    this.glows ||= []; this.glows.push([px, py - hh * .4, hh * .5, hh * .6, rgb(GOLD), () => o.f * .16]); return o;
  }
  back(x, y, key, act, size = 20) {
    const px = X(x), py = Y(y), w = 210, e = this.button([px - w / 2, py - 22, w, 44], act), line = Array.from({ length: 40 }, (_, i) => [px - size * 5 + size * 10 * i / 39, py + size * .8 + 2 * Math.sin(i / 39 * 7)]);
    const t = this.text('span', 'w', say(key), px, py, size, { into: e, dx: e.at[0], dy: e.at[1] }); this.ink(i => i.path(line, CYAN, 3, .5, .7, .5, .5)); this.option(e, line, [px, py - 60], { t }); return e;
  }
  focus(n, now) {
    if (n === this.on || !this.options[n]) return;
    const o = this.options[n], old = this.on >= 0 && this.options[this.on].ring; this.on = n; if (!now) sound.play('light');
    this.options.forEach((p, i) => p.t?.classList.toggle('on', i === n)); this.sit(o.ring, o.mid, old); if (now) this.options.forEach((p, i) => { p.f = +(i === n); });
  }
  
  sit(ring, mid, old, c) {
    const parts = Array.isArray(ring[0][0]) ? ring : [ring], from = old && (Array.isArray(old[0][0]) ? old.flat() : old); this.drop(this.sat);
    this.satAt = this.age;
    this.sat = this.ink(i => parts.forEach(p => i.swarm(p, mid, c)), () => ({ t: from ? clamp((this.age - this.satAt) / .35) : clamp(this.age / .5) }), from ? () => { const p = from[Math.random() * from.length | 0]; return [p[0] + I.bell(6), p[1] + I.bell(6)]; } : null);
  }
  arrow(dx, dy) {
    if (!this.options.length) return; const n = this.options.length, c = this.options[Math.max(0, this.on)].mid;
    let best = -1, far = 1e9; this.options.forEach((o, i) => { const x = o.mid[0] - c[0], y = o.mid[1] - c[1], along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (i !== this.on && along > 8 && along + off * 2 < far) { far = along + off * 2; best = i; } });
    if (best < 0) best = (Math.max(0, this.on) + (dx + dy > 0 ? 1 : n - 1)) % n; this.focus(best); this.options[best].e.focus({ preventScroll: true });
  }
}



function archOf(n, x, foot, h) {
  const o = [[]]; let l = null;
  for (const [s, z] of I.pairs(shape.stone[n].arch)) { const w = [x + s * h, foot + z * h]; if (l && Math.hypot(w[0] - l[0], w[1] - l[1]) > h * .03) o.push([]); o.at(-1).push(w); l = w; }
  return o.filter(w => w.length > 8);
}
const road = () => [...state.road, ...doorsLeft(state)];
function thread(v, x0, x1, y, h) {                                            
  const at = state.road.length - 1; v.under.push([X((x0 + x1) / 2), Y(y), (x1 - x0) * .56, h, .55]);
  v.ink(i => {
    i.path(Array.from({ length: 60 }, (_, p) => [X(x0 + (x1 - x0) * p / 59), Y(y) + 2.5 * Math.sin(p / 59 * 9)]), { span: 260 }, 3, .5, .5, .8, .3);
    road().forEach((n, p) => { const hh = h * (p === at ? 1.35 : 1), x = X(x0 + (x1 - x0) * p / 10), y1 = Y(y) + hh * .42, c = p <= at ? HUE[n] : GREY; i.path(I.placed(x, y1, hh)(I.pairs(shape.doors[n].door.ring)), c, 1.3, .5, p <= at ? 1.1 : .5, .1, .9); if (p === at) for (let w = 0; w < 60; w++) i.dot(x + I.bell(h * .5), Y(y) + I.bell(h * .45), rgb(GOLD), .7, I.rand(.1, .6)); });
  });
}
const coins = [['bioh', 'mana', GREEN, '#8dffc4', 25], ['mechanos', 'steam', GOLD, '#ffd98a', 60], ['scavengers', 'spirit', VIOLET, '#c9b2ff', 12]], KIND = { mana: 'mana', steam: 'steam', spirit: 'spirit' };
function belongings(v) {                                                      
  const [mx, my, mh] = d ? [80, 84, 116] : [48, 100, 74], tx = d ? 158 : 98, have = coins.filter(c => state[c[1]] > 0);
  v.dark(d ? 150 : 90, my, d ? 190 : 120, d ? 100 : 62, .6);
  const e = v.button([X(mx) - mh * .55, Y(my) - mh * .55, mh * 1.1, mh * 1.1], () => go('pause'), say('button-mask')); e.dataset.hud = 1;
  v.ink(i => I.mask(i, X(mx), Y(my), mh, state.soul / 100, GREEN, false, d ? 1 : 1.4), () => ({}));
  v.words(say('hud-soul', state.soul), tx, my - (have.length ? (d ? 22 : 14) : 0), d ? 26 : 20, { anchor: 'l' });
  let at = tx; have.forEach(([, key, , col, price]) => { const h = d ? 40 : 28, x = at + h / 2, y = my + (d ? 26 : 20), wide = h * (key === 'steam' ? .66 : .5) + 3; at = x + wide + String(state[key]).length * (d ? 13 : 10) + (d ? 12 : 8); v.ink(a => I.VESSEL[KIND[key]](a, X(x), Y(y), h, clamp(state[key] / price))); v.words(String(state[key]), x + wide, y, d ? 24 : 18, { anchor: 'l', color: col }).title = say(`label-${key}`, state[key]); });
  if (state.keys.length) v.ink(i => state.keys.forEach((n, p) => I.key(i, shape.doors[n], X(d ? 1360 : 362) - Math.min(d ? 56 : 32, (d ? 330 : 96) / Math.max(1, state.keys.length - 1)) * p, Y(d ? 40 : 66), d ? 92 : 60)));
}
const screen = () => ({ gl, moving, d, q, SW, SH, Y, shape });
const camera = (name, desk, phone, dim = 1, dream = 1) => { const [s, x, y] = d ? desk : phone; return { name, s: s * q, x: SW / 2 + (x - W0 / 2) * q, y: Y(y), dim, dream }; };
const floorOf = s => FLOORS[s.road.at(-1)], floorCam = () => { const f = floorOf(state); return camera(f.place, f.desk, f.phone); };
const flock = v => v.ink(i => I.fly(i, 9, CYAN), { alpha: 0 });

let grip = null;                                                             
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === grip?.id) grip = null; }, true);
function thumbs(v, name, icon) {
  const p = { get way() { return grip?.way || 0; } }; if (d && !finger) return p; const m = d ? 1.7 : 1, [u, w] = d ? [120, 1320] : [74, 318], cx = X(u) + (d ? Math.max(0, 110 - X(u)) : 0), y = d ? SH - 120 : Y(764), bx = d ? Math.min(X(w), SW - 110) : X(w);
  v.under.push([cx, y, 62 * m, 62 * m, .5], [bx, y, 60 * m, 60 * m, .5]);
  v.ink(i => { for (const [r, g] of [[46, .9], [40, .4]]) i.path(I.arc(cx, y, r * m), CYAN, 2.2, .6, g, 1.2, .25); i.path(I.arc(bx, y, 44 * m), GOLD, 1.8, .7, 1, .8, .4); for (const l of icon) i.path(l.map(([a, b]) => [bx + 40 * m * a, y + 40 * m * b]), WARM, 1.3, .6, 1.1, .2, 1); });
  v.ink(i => I.fly(i, 15 * m, CYAN), () => ({ x: cx + p.way * 26 * m, y, turn: p.way < 0 ? Math.PI : 0 }));
  const press = v.button([bx - 50 * m, y - 50 * m, 100 * m, 100 * m], () => {}, say(name)), lead = v.button([cx - 62 * m, y - 62 * m, 124 * m, 124 * m], () => {}, say('button-lead')), lean = e => { const by = e.clientX - cx * k; grip.way = Math.abs(by) < 12 ? 0 : clamp(by / 40, -1, 1); };      
  press.addEventListener('pointerdown', e => { e.stopPropagation(); v.swing(); }); press.addEventListener('click', e => { if (e.detail === 0) v.swing(); });
  lead.addEventListener('pointerdown', e => { e.stopPropagation(); grip = { id: e.pointerId, way: 0 }; lead.setPointerCapture(grip.id); lean(e); }); lead.addEventListener('pointermove', e => { if (e.pointerId === grip?.id) lean(e); });
  if (grip) try { lead.setPointerCapture(grip.id); } catch { grip = null; } return p;
}
const PICK = [[[-.55, .55], [-.30, .30], [.42, -.56], [.60, -.60], [.52, -.40], [-.18, .40], [-.30, .30]], [[-.6, .1], [-.1, .6]]], HAND = [[[-.22, .66], [-.28, .30], [-.60, -.02], [-.50, -.16], [-.26, .02], [-.30, -.48], [-.17, -.50], [-.10, -.08], [-.08, -.64], [.06, -.64], [.08, -.08], [.16, -.56], [.29, -.53], [.24, -.02], [.38, -.34], [.49, -.29], [.34, .30], [.26, .66], [-.22, .66]]];
const finger = matchMedia('(pointer: coarse)').matches;
const wants = () => (held.has('ArrowRight') || held.has('d')) - (held.has('ArrowLeft') || held.has('a'));



function further() { state = onward(state); if (!state.room) { if (linked) store.set(linked, null); linked = null; return go('hall'); } keepLink(); if (isThere(state)) go('floor'); else go('opening', 'floor'); }

let linked = null, handed = false; const keepLink = () => linked && store.set(linked, { room: state.room, swarm: state.swarm });

function by(door, name) {
  const kept = store.get(door), all = WAYS[door], given = all.includes(name), old = !given && all.includes(kept?.room), wolf = door === 'wolf', room = given ? name : old ? kept.room : door !== 'wave' ? all[0] : null; linked = door; state = wolf ? fresh() : felled(onward({ ...fresh(), room: 'light' })); if (!room) return go('hall');
  state = { ...(wolf ? state : climb(state, door)), room }; if (all.indexOf(room) > all.indexOf('light')) state = felled(state); if (old) state.swarm = clamp(kept.swarm, 1, SWARM); go('opening', 'floor'); keepLink();
}


const SCREENS = {
  title(v) {
    v.cam = camera('first-dream', [1.184, -4, 104], [.80, -231, 214]);
    const h1 = document.createElement('h1'); h1.textContent = say('heading-title'); h1.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; v.el.append(h1);
    for (const [t, x, y, s, c, a] of d ? [['MAGES', 470, 98, 118, [GOLD, WARM], 260], ['STORY', 985, 98, 118, [CYAN, GREEN], 700]] : [['MAGES', 195, 88, 82, [GOLD, WARM], 120], ['STORY', 195, 176, 82, [CYAN, GREEN], 360]]) v.letters(t, x, y, s, c, { tag: 'p', away: a }).className = 'h wordmark';
    v.glows = [[X(d ? 640 : 202), Y(d ? 600 : 556), d ? 130 : 84, d ? 330 : 230, rgb(WARM), () => .13 + .10 * Math.sin(v.age * 1.1) * moving()]];    
    const [x, y, size] = d ? [628, 838, 38] : [195, 748, 36], px = X(x), py = Y(y), start = () => { const m = store.get('mark'); if (m) state = m.state; go('opening', m?.at || 'floor'); };
    v.dark(x, y, 170, 50, .7);
    const all = v.button([0, 0, SW, SH], start, say('button-wake')); all.tabIndex = -1; all.setAttribute('aria-hidden', 'true');
    const e = v.button([px - 110, py - 60, 220, 100], start), line = Array.from({ length: 40 }, (_, i) => [px - 74 + 148 * i / 39, py - size * .95 + 5 * Math.sin(6 * i / 39)]), t = v.text('span', 'w', say('button-wake'), px, py, size, { into: e, dx: e.at[0], dy: e.at[1] });
    v.option(e, line, [px, py + 40], { t }); v.focus(0, true); ahead(store.get('mark')?.state || state).catch(() => {}); place('hall-dream');
  },
  opening(v, next = 'floor') {                                                
    v.cam = camera('first-dream', [2.05, -372, -370], [1.55, -632, -120], 1, 0); v.slow = 1.6;
    const x = X(d ? 720 : 194), y = Y(d ? 520 : 502), low = SH - y + 20;
    v.ink(i => { for (let n = 0; n < (d ? 5200 : 3000); n++) { const t = Math.random(), f = I.bell(d ? 12 + 260 * t ** 2.2 : 8 + 120 * t ** 2.2), a = x + f, b = y + low * t + I.bell(20); if (Math.abs(b - SH + 62) < (d ? 30 : 24) && Math.abs(a - X(d ? 720 : 195)) < (d ? 170 : 135)) continue; i.dot(a, b, i.tint(a, b, { colors: [GOLD, WARM, GREEN, GOLD] }), I.rand(.5, 1.8), I.rand(.1, 1) * (1 - .5 * t), t, [x + I.bell(3), y + I.bell(90)]); } }, () => ({ t: clamp(v.age / 2.2) }));
    v.mouth = [x, y]; v.under.push([X(d ? 720 : 195), SH - 62, d ? 240 : 170, 46, .9]); const line = v.text('p', 'w on', say('toast-loading'), X(d ? 720 : 195), SH - 62, d ? 32 : 26, { room: d ? 460 : 320 });
    v.glows = [[x, y, d ? 260 : 150, d ? 520 : 420, rgb(WARM), () => ease(clamp((v.age - 1.1) / .9)) * .7]]; const full = moving() ? 2 : .8; v.lit = () => (ready ? ease(clamp((v.age - full + .5) / .5)) : 0);      
    let ready = false; until(() => (next === 'floor' ? ahead(state) : place('hall-dream')), v, () => { line.textContent = say('error-late'); line.style.translate = '0 -25%'; }).then(() => { ready = true; });
    v.tick = () => { if (ready && !v.left && v.age > full) { v.left = true; go(next); } };
  },
  floor(v, kept) {                                                           
    const nation = state.road.at(-1), F = floorOf(state), C = v.cam = floorCam(), h = (d ? 250 : 190) * q, own = !!F.play, px = x => x / C.s;
    const live = () => (ghost?.v === v && ghost.cam) || (cam?.name === F.place ? cam : v.cam), on = (x, y) => { const c = live(); return [c.x + x * c.s, c.y + y * c.s]; };
    const feet = x => { const g = F.ground, i = g ? g.findIndex(p => p[0] > x) : -1; if (!g) return 726; if (i <= 0) return i ? g.at(-1)[1] : g[0][1]; const [a, b] = [g[i - 1], g[i]]; return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
    const act = kept instanceof Beast ? kept : actOf(own ? nation : 'wolf', { mouth: F.mouth, ...F.play, rest: first ? 3.4 : 2.6, hard: HARD.includes(state.road.length), mercy: state.hurt, ...(own ? {} : { reach: px(h * .85 + 10), body: px(h * .5) }) });
    
    const him = { x: act.x ?? 130, face: 1, v: 0, hurt: 0, swing: 9 }, [lo, hi] = act.walk, far = { u: 0, x: 0 }, there = () => mix(1, F.door[2] * C.s * .8 / h, far.u), foot = () => mix(feet(him.x), F.door[1], far.u); let left = state.swarm, over = act.state === 'gone' ? .001 : 0, pick = [0, 0, 1];
    const look = x => { const to = act.state === 'hang' ? clamp(600, x - 190, x + 190) : x + 90; if (!d) v.cam.x = Math.min(0, Math.max(SW - 1216 * C.s, SW / 2 - to * C.s)); };      
    if (over && !d) v.cam.x = SW / 2 + 55 * q - F.door[0] * C.s; else look(him.x);
    thread(v, ...(d ? [450, 990, 44, 32] : [34, 356, 30, 22])); belongings(v);
    const play = own ? stageAct(v, nation, act, F, { cam: live, moving, feet, bundle: () => tex.bundle, owl: shape.owl }) : null; if (F.other) until(() => other(F.place, F.other.boxes, F.other.cut), v);
    if (play?.ground) v.ground = ([s, x0, y0], dr, dm, a) => {                                 
      const o = others[F.place]?.now, X = x => x0 + x * s, Y = y => y0 + y * s, box = ([a, b, c, e], m = 0) => [X(a - m), Y(b - m), (c - a + 2 * m) * s, (e - b + 2 * m) * s];
      play.ground({
        beam: ([a0, b0, h0], [a1, b1, h1], col, n, more = {}) => gl.beam([X(a0), X(b0), Y(h0)], [X(a1), X(b1), Y(h1)], col, n * a * (more.dark ? 1 : dm), { ...more, soft: (more.soft ?? 20) * s }),
        glow: (x, y, rx, ry, col, n) => gl.glow(X(x), Y(y), rx * s, ry * s, col, n * a * dm),
        patch: (i, n) => { const p = places[F.place]?.now; if (o && p && n > .003) gl.within(box(F.other.boxes[i], 14), () => gl.place({ clear: p.clear, free: p.free, ...o.place }, [s, x0, y0], clamp(dr), dm, a * n, 1)); },      
        piece: (i, down, n) => { const b = F.other.boxes[i]; if (o?.pieces && n > .003) gl.within(box(b), () => gl.picture(o.pieces[i], [X(b[0]), Y(b[1] + down), (b[2] - b[0]) * s, (b[3] - b[1]) * s], { alpha: a * n })); },
      });
    };
    const body = v.body = new Body(shape.moves), enter = !(kept instanceof Beast); let bones = null;
    const skeleton = () => { const p = places[F.place]?.now; if (!bones && p?.frames) bones = v.bones = new Bones(shape.bones[F.place], p.frames, { enter }); return bones; };      
    const spot = w => { if (w.do !== 'strike' || !bones) return w; const [x, y] = bones.jaw([w.x, w.y]); return { ...w, x: w.x + x, y: w.y + y }; };      
    for (const n of [0, 1]) v.pics.push(() => { const p = body.pose(n); if (!p) return null; const [x, y] = v.where(), [at, o] = p.place(x + v.shift[0], y + v.shift[1], h * there(), body.face < 0); return [tex.moves, at, { ...o, alpha: o.alpha * (him.hurt > 0 && Math.sin(v.age * 40) > 0 && moving() ? .55 : 1) }]; });
    v.on = on; v.where = () => on(him.x, foot()); v.pace = WALK * C.s; v.mouth = on(F.door[0], F.door[1] - F.door[2] * .5);

    
    const flies = Array.from({ length: SWARM }, (_, i) => ({ a: i * TAU / SWARM, r: I.rand(.42, .62), s: I.rand(.7, 1.3), x: him.x, y: feet(him.x) - px(h * .6), turn: 0 })), fly = flock(v); fly.o = null;
    const seat = (f, i, g) => {
      const t = gl.time * f.s * (moving() ? 1.4 : 0) + f.a, u = px(h);
      if (g.do === 'strike') return [g.x + u * .15 * Math.cos(t * 1.6), g.y + u * .13 * Math.sin(t * 1.6), t * 1.6 + 1.6];
      if (g.do === 'go') return [g.x + (i - (SWARM - 1) / 2) * u * .17, feet(g.x) - u * 1.14 + u * .03 * Math.sin(t * 3), -1.57];
      if (g.do === 'each' && i < g.at.length) return [g.at[i] + 6 * Math.sin(t * 2), feet(g.at[i]) - 118 + 6 * Math.sin(t * 3), -1.57];
      if (g.do === 'dip') return [g.x + (i / (SWARM - 1) - .5) * 2 * g.wide + 8 * Math.sin(t * 2), 716 - 20 * Math.abs(Math.sin(t * 2.4)), -1.57 + Math.cos(t * 2)];
      if (g.do === 'lead') return [g.x + g.dir * (170 + 27 * i), feet(g.x) - u * .62 + 9 * Math.sin(t * 3 + i), g.dir > 0 ? 0 : Math.PI];
      if (g.do === 'still') return [him.x + (i % 2 ? 1 : -1) * u * (.07 + .05 * (i >> 1)), feet(him.x) - u * (.74 - .05 * (i >> 1)), -1.57];
      const w = u * there(); return [him.x + w * f.r * Math.cos(t), foot() - w * .55 + w * .46 * Math.sin(t * 1.3 + f.a), t + 1.6];
    };
    v.flies = flies; let shown = { do: 'free' };
    const fleet = dt => { shown = over ? { do: 'free' } : spot(act.guide(him.x)); const e = moving() ? 1 - Math.exp(-dt * 7) : 1; flies.forEach((f, i) => { const [x, y, r] = seat(f, i, shown); f.x = mix(f.x, x, e); f.y = mix(f.y, y, e); f.turn = r; }); };
    v.extra = a => flies.forEach((f, i) => { if (i >= left) return; const [x, y] = on(f.x, f.y), no = (v.age - (v.dull ?? -9)) / .5, w = no < 1 && moving() ? act.way(him.x) : null, pull = w?.x ? Math.sign(w.x - him.x) * 14 * Math.abs(Math.sin(no * 9)) * (1 - no) : 0; gl.draw(fly.p, { x: x + pull + v.shift[0], y: y + v.shift[1], turn: f.turn, alpha: a, s: (.8 + .3 * f.s) * mix(1, there(), .6) }); });
    v.ink(i => { for (let n = 0; n < 170; n++) { const a = I.rand(0, TAU), r = Math.abs(I.bell(h * .06)); i.dot(Math.cos(a) * r, Math.sin(a) * r, i.tint(r, a * 20, { colors: [GOLD, GOLD, WARM] }), I.rand(.4, 1.2), I.rand(.2, .8)); } i.path(I.arc(0, 0, h * .13), GOLD, 1.6, .7, 1, 1.4, .6); },
      () => { if (shown.do !== 'strike') return { alpha: 0 }; const [x, y] = on(shown.x, shown.y); return { x, y, alpha: 1, s: moving() ? 1 + .22 * Math.abs(Math.sin(v.age * 5)) : 1 }; });      

    for (const m of [1, -1]) v.ink(i => { for (let n = 0; n < 1500; n++) { const t = I.rand(-1.35, .95), w = Math.random() ** .45, r = h * (.86 - .30 * Math.max(0, Math.cos((t + .2) / 1.15 * Math.PI / 2)) * (1 - w)), x = r * Math.cos(t), y = r * .92 * Math.sin(t); i.dot(m * x, y, i.tint(x, y, { colors: [WARM, GREEN, CYAN], span: 120 }), I.rand(.5, 1.5), w * w * I.rand(.2, 1.3), (t + 1.35) / 2.3, [m * h * .1, -h * .5]); } }, () => { const t = (him.swing - body.lands * .45) / .22, [x0, y0] = on(him.x, feet(him.x)), far = v.fling && moving() ? ease(clamp((t - .5) / .8)) : 0, [a, b] = far ? on(...pick) : [0, 0], x = mix(x0 + m * h * .06, a - m * h * .5, far), y = mix(y0 - h * .45, b, far) + h * .45; return { x, y: y - h * .45, s: 1 - .4 * far, t: clamp(t), alpha: m === him.face && t > 0 && t < 1.9 ? clamp(1.9 - t) * 1.4 : 0 }; });
    v.ink(i => { for (let n = 0; n < 700; n++) { const a = I.rand(0, TAU), r = h * Math.random() ** .5; i.dot(Math.cos(a) * r, Math.sin(a) * r, i.tint(r, a * 60, { colors: [WARM, CYAN, VIOLET] }), I.rand(.5, 1.6), I.rand(.2, 1.2) * (1 - r / h), Math.random(), [0, 0]); } }, () => { const t = (v.age - (v.hit ?? -9)) / .7, [x, y] = on(...pick); return { x, y, t: clamp(t * 1.6), alpha: t >= 0 && t < 1 ? 1 - t : 0 }; });
    v.ink(i => i.path(I.arc(0, 0, h * .12), GREY, 1.6, .7, 1, .8, .7), () => { const t = (v.age - (v.dull ?? -9)) / .45, [x, y] = on(...pick); return { x, y, s: .5 + t, alpha: t < 1 ? 1.3 * (1 - t) : 0 }; });      

    const tip = (key, y) => { v.tip?.remove(); v.tip = v.words(say(key), d ? 720 : 195, y, d ? 27 : 20, { room: d ? 1000 : 320 }); }, hint = `instruction-${nation}`;
    
    if (first || (own && act.life === 3)) { const high = own ? 50 : 0; v.dark(d ? 720 : 195, d ? 808 + high : 190, d ? 500 : 240, d ? 48 : 50, .7); const behind = v.under.at(-1); v.learnt = () => { v.tip?.remove(); v.tip2?.remove(); v.under = v.under.filter(u => u !== behind); }; tip(own ? hint : 'instruction-first', d ? (first ? 790 : 808) + high : 176); if (d && first && !finger) v.tip2 = v.words(say('instruction-walk'), 720, 834 + high, 22, { color: '#b9c6e2' }); }
    v.swing = () => {
      if (him.swing < SWUNG || over) return; const w = act.way(him.x); if (own && w.do === 'strike') him.face = w.x < him.x ? -1 : 1; him.swing = 0; sound.play('swing');
      if (act.swing(him.x) !== 'hit') { sound.play('dull', { after: moving() ? body.lands : 0 }); v.dull = v.age; v.fling = false; pick = [him.x + him.face * px(h * .7), feet(him.x) - px(h * .45)]; return; }
      const s = spot(w); struck([s.x, s.y]);
    };
    const struck = at => {                                                     
      pick = at; v.fling = !!bones; v.hit = v.age + (him.swing < .1 && moving() ? body.lands + (bones ? .12 : 0) : 0);      
      const after = v.hit - v.age; sound.play('hit', { after }); if (act.state === 'gone') sound.play('free', { after: after + .1 });
      first = false; v.learnt?.(); if (act.state === 'gone') { over = v.age; if (!d) v.cam = { ...v.cam, x: SW / 2 + 55 * q - F.door[0] * C.s }; state = felled({ ...state, swarm: left }); }
    };
    let was = act.state; const heard = e => {                                  
      if (e === 'open' || e === 'blow' || e === 'bite') sound.play(e); if (act.state === was) return; was = act.state; if (was !== 'tell') return;
      sound.play(`tell-${nation}`); sound.duck(); if (e !== 'open' && act.way(him.x).do === 'strike') sound.play('open', { after: .35 });
    };
    v.press = v.swing; v.plays = true; const thumb = thumbs(v, 'button-swing', PICK);
    v.ink(i => { i.path(I.placed(0, 0, F.door[2] * C.s)(I.pairs(shape.doors[nation].door.ring)), GOLD, 1.3, .9, 1.4, .6, 1); }, () => { const [x, y] = on(F.door[0], F.door[1]); return { x, y, alpha: over ? clamp((v.age - over - .5) / .8) : 0, t: over ? clamp((v.age - over - .4) / .9) : 0 }; });
    v.fight = () => {
      if (play) { v.freed = mix(v.freed ?? 0, (3 - act.life) / 3 * (act.state === 'gone' ? 1.25 : 1), .06); return play.fight(v.freed); }
      v.freed = act.state === 'gone' ? mix(2 / 3, 1.25, ease(clamp((act.t - .5) / 1.5))) : mix(v.freed ?? 0, (3 - act.life) / 3, .06); if (!skeleton()) return {};      
      return { lunge: [0, 0, v.freed], bare: Math.max(bones.bare, clamp(v.freed)), bones: bones.rows() };
    };
    v.tick = dt => {
      const run = over || v.passing ? 0 : steps(wants() + thumb.way, him.swing); him.v = v.passing ? 1 : gait(him.v, run, dt); const was = him.x; if (!v.passing) { him.x = clamp(him.x + (over ? 0 : him.v) * WALK * dt, lo, hi); if (him.x === was) him.v = 0; } if (run && him.v) him.face = own && him.v < 0 ? -1 : 1; him.swing += dt; him.hurt -= dt; let went = (him.x - was) * him.face;
      if (over && over < 1e8 && v.age - over > .8) {                             
        if (!far.u) { far.x = him.x; him.face = F.door[0] < him.x ? -1 : 1; } const w = far.u; far.u = Math.max(.001, clamp((v.age - over - .8) / 2)); him.x = mix(far.x, F.door[0], far.u); went = Math.min(WALK * 1.4 * dt, Math.abs(F.door[0] - far.x) * (far.u - w) / there()); }
      body.tick(dt, { went: (went + (v.passing ? WALK * dt : 0)) / px(h), go: !!run || v.passing || went > 0 && over > 0, to: own && run && !over ? Math.sign(run) : him.face, swing: him.swing, hurt: .8 - him.hurt, still: !moving() }); tread(body);
      const comes = skeleton()?.away > 0 && act.state === 'rest' && act.t > act.pause - .3;      
      if (!over && v.a > .9 && !comes && !v.passing) { const e = act.tick(dt, him.x, run !== 0); heard(e);
        if (e === 'push' || e === 'bite') him.v = 0; if (e === 'push') him.x = clamp(him.x - 60, lo, hi); else if (e === 'hit') { if (nation === 'wing') left = state.swarm = Math.min(SWARM, left + 2); struck([him.x, feet(him.x) - 170]); }      
        else if (e === 'bite') { state.hurt = act.times; left = state.swarm = Math.max(nation === 'wing' ? 1 : 0, state.swarm - 1); him.hurt = .8; him.x = clamp(him.x - 60, lo, hi); if (left <= 0) { over = 1e9; setTimeout(() => go('waking'), 500); } } }
      else if (act.state === 'gone') act.t += dt;
      bones?.tick(dt, act, { still: !moving() }); play?.tick(dt); v.calm = play?.calm; fleet(dt); if (!over) look(him.x);
      v.cam.dream = act.clear ? 0 : 1; if (over && over < 1e8 && !v.left && v.age - over > 2.8) { v.left = true; further(); }
    };
    v.debug = { beast: act, him, win() { act.life = 1; if (own) { act.wound(); struck(F.mouth); return; } act.to('tell'); him.x = clamp(act.way(him.x).x - 90, lo, hi); him.swing = 9; v.swing(); } }; hush();
  },
  hall(v) {
    if (!doorsLeft(state).length) { v.name = 'wish'; return SCREENS.wish(v); }
    v.cam = camera('hall-dream', [1.30, 60, -10], [.95, -300, 20], .72);
    const left = doorsLeft(state), n = left.length; let at = v.start ?? firstDoor(state), pos = at, holds = -9, label = []; thread(v, ...(d ? [430, 1010, 46, 34] : [34, 356, 30, 22])); belongings(v);
    const [cx, foot, H, gap, side] = d ? [X(720), Y(870), 640 * q, 470, 860] : [X(195), Y(668), 440 * q, 181, 628], sf = Y(side), sh = H * (d ? .81 : .73);
    v.mouth = [cx, foot - H * .5]; v.under.push([cx, Y(d ? 800 : 712), d ? 300 : 230, d ? 74 : 84, .82]);
    const where = o => { const a = Math.min(1, Math.abs(o)), far = Math.max(0, Math.abs(o) - 1); return { x: cx + Math.sign(o) * (gap * a + gap * .72 * far), h: mix(H, sh, a) * (1 - .26 * Math.min(1.5, far)), foot: mix(foot, sf, a) - far * 60 * q }; };
    const round = o => { o = ((o % n) + n) % n; return o > n / 2 ? o - n : o; };
    left.forEach((m, i) => v.pics.push(Object.assign(() => { const o = round(i - pos); if (Math.abs(o) > 2.6) return null; const p = where(o), s = shape.stone[m], lit = state.keys.includes(m) ? 1 : .25, shake = i === at && v.age - holds < .4 ? Math.sin((v.age - holds) * 50) * 6 * (1 - (v.age - holds) / .4) : 0, near = 1 - Math.min(1, Math.abs(o)); return [tex[m], [p.x - s.cx * p.h + shake, p.foot - p.h, s.w * p.h, p.h], { lit: mix(lit * .8, Math.max(lit, .42), near), alpha: clamp(2.6 - Math.abs(o)) }]; }, { far: () => Math.abs(round(i - pos)) })));
    v.sorted = true;
    const arch = m => archOf(m, cx, foot, H);
    const centre = v.button([cx - H * .34, foot - H, H * .68, Y(d ? 884 : 782) - foot + H], () => knock()), prev = v.button([Math.max(0, cx - gap * 1.5), sf - sh, gap * .9, sh], () => turn(-1), say('button-turn-left')), next = v.button([cx + gap * .6, sf - sh, gap * .9, sh], () => turn(1), say('button-turn-right'));
    prev.dataset.hud = next.dataset.hud = 1; let old = null;
    const show = () => { label.forEach(e => e.remove()); const m = left[at], lit = state.keys.includes(m), o = { into: centre, dx: centre.at[0], dy: centre.at[1] }, nm = v.text('span', 'h', say(`name-door-${m}`), cx, Y(d ? 780 : 690), d ? 40 : 25, { ...o, lead: 1 }); nm.style.backgroundImage = `linear-gradient(100deg,${lit ? '#ffe9b0,#ffd060' : '#c3cfe8,#8fa2c8'})`;
      label = [nm, lit ? v.text('span', 'w', say('button-door'), cx, Y(d ? 830 : 730), d ? 26 : 22, o) : v.text('span', 'w', say('instruction-locked'), cx, Y(d ? 826 : 722), d ? 22 : 18, { ...o, room: d ? 420 : 340, color: '#b9c6e2' })];
      const a = arch(m); v.sit(a, [cx, foot - H * .55], old, lit ? undefined : { colors: [CYAN, PALE], span: 90 }); old = a; };
    const turn = s => { at = v.arg = v.start = ((at + s) % n + n) % n; show(); sound.play('light'); }; v.arrow = (dx, dy) => { if (dx) turn(dx); centre.focus({ preventScroll: true }); }; v.swipe = turn;
    const knock = () => { const m = left[at], p = press(state, m); if (p.go === 'open') { state = climb(state, m); v.cam = { ...v.cam, dream: 0 }; go('opening'); } else if (p.go === 'trade') go('trade', m); else { holds = v.age; tell('error-no-key'); } };
    if (!d) v.words(say('instruction-choose'), 195, 800, 17, { room: 350, color: '#b9c6e2' });
    v.tick = dt => { const t = round(at - pos); pos = moving() ? pos + t * Math.min(1, dt * 9) : at; }; show(); centre.focus({ preventScroll: true });
    Object.keys(TRIBES).forEach(t => place(TRIBES[t].place)); hush();
  },
  trade(v, sells) {                                                          
    const tribe = sellerOf(sells), T = { bioh: { cur: 'mana', col: '#8dffc4', scene: 'swamp-dream', at: [[1.184, 140, -20], [.72, -190, 16]], x: 250, c: [GREEN, CYAN] }, mechanos: { cur: 'steam', col: '#ffd98a', scene: 'workshop-dream', at: [[1.184, 190, -30], [.62, -182, 24]], x: 250, c: [GOLD, WARM] }, scavengers: { cur: 'spirit', col: '#c9b2ff', scene: 'field-dream', at: [[1.184, -120, -20], [.62, -160, 22]], x: 1170, c: [VIOLET, CYAN] } }[tribe], { price } = TRIBES[tribe], x = T.x, s = shape.doors[sells];
    v.cam = camera(T.scene, ...T.at); let got = -1;
    const pay = () => { if (got >= 0) return; const b = buy(state, sells); if (!b.ok) return tell(T.cur === 'mana' ? 'error-poor' : 'error-poor-coin'); state = b.s; got = v.age; v.paid = true; sound.play(`key-${tribe}`); tell('toast-key'); setTimeout(() => { if (!v.gone) leave(); }, moving() ? 1500 : 900); };
    const leave = () => go('hall', doorsLeft(state).indexOf(sells)); let kx, ky, kh; v.back = leave;
    if (d) {
      v.dark(x, 450, 250, 420, .74); v.letters(say(`name-${tribe}`), x, 82, 44, T.c, { span: 160 }); v.line = v.words(say(`message-${tribe}`), x, 150, 27, { room: 370 });
      [kx, ky, kh] = [X(x), Y(262), 286 * q]; v.ink(i => I.HANG[tribe](i, X(x), Y(236), 330 * q)); const w = T.cur === 'spirit' ? 118 : 74;
      v.ink(i => I.VESSEL[T.cur](i, X(x - w), Y(604), 50, clamp(state[T.cur] / price))); v.words(say(`label-${T.cur}`, state[T.cur]), x - w + 36, 604, 29, { anchor: 'l', color: T.col });
      v.door(sells, x, 790, 138, 'button-buy-key', pay, { size: 27, room: 300 }); v.back = leave; v.constructor.prototype.back.call(v, x, 866, 'button-leave', leave, 20);
    } else {
      v.dark(195, 664, 300, 210, .84); v.letters(say(`name-${tribe}`), 195, 44, tribe === 'scavengers' ? 28 : 34, T.c, { span: 160 }); v.dark(195, 446, 260, 50, .7); v.line = v.words(say(`message-${tribe}`), 195, 432, 22, { room: 340 });
      [kx, ky, kh] = [X(98), Y(536), 176 * q]; v.ink(i => I.HANG[tribe](i, X(98), Y(516), 206 * q));
      v.ink(i => I.VESSEL[T.cur](i, X(222), Y(520), 34, clamp(state[T.cur] / price))); v.words(say(`label-${T.cur}`, state[T.cur]), 250, 520, tribe === 'scavengers' ? 18 : 22, { anchor: 'l', color: T.col, room: 130, lead: 1.1 });
      v.door(sells, 284, 690, 116, 'button-buy-key', pay, { size: 22, room: 150 }); v.constructor.prototype.back.call(v, 195, 808, 'button-leave', leave, 19);
    }
    v.ink(i => I.key(i, s, 0, 0, kh), () => { const t = got < 0 ? 0 : ease(clamp((v.age - got) / .9)); return { x: mix(kx, d ? X(1340) : X(350), t), y: mix(ky + (moving() ? Math.sin(v.age * 1.1) * 4 : 0), Y(60), t) - Math.sin(t * Math.PI) * 60, s: mix(1, .34, t), turn: Math.sin(t * Math.PI) * .8 + (moving() ? .02 * Math.sin(v.age * .9) : 0) }; }); v.focus(0, true);
  },
  room(v, kept) {                                                            
    const room = v.arg = v.room = kept instanceof Room ? kept : new ROOMS[kept](said), h = (d ? 250 : 190) * q, u = 221, him = { x: room.x, face: 1, v: 0, hurt: 0 }; v.cam = null; v.plays = true; keepLink(); ahead(onward(state)).catch(() => {});
    const S = stageRoom(v, room, him, screen()), on = (x, y) => { const [s, a, b] = S.cam; return [a + x * s, b + y * s]; }, body = v.body = new Body(shape.moves); v.stage = S.draw;
    thread(v, ...(d ? [450, 990, 44, 32] : [34, 356, 30, 22])); belongings(v);
    for (const n of [0, 1]) v.pics.push(() => { const p = body.pose(n); if (!p) return null; const [x, y] = v.where(), [at, o] = p.place(x + v.shift[0], y + v.shift[1], h, body.face < 0); return [tex.moves, at, { ...o, alpha: o.alpha * (him.hurt > 0 && Math.sin(v.age * 40) > 0 && moving() ? .55 : 1) }]; });

    const flies = Array.from({ length: SWARM }, (_, i) => ({ a: i * TAU / SWARM, r: I.rand(.42, .62), s: I.rand(.7, 1.3), x: him.x, y: S.foot(him.x) - u * .6, turn: 0 })), fly = flock(v); fly.o = null; v.on = on; v.flies = flies; v.where = () => on(him.x, S.foot(him.x)); v.pace = WALK * S.cam[0];
    const seat = (f, i, g, t = gl.time * f.s * (moving() ? 1.4 : 0) + f.a) => g.do === 'hand' ? [g.x + 40 * Math.cos(t * 1.6), S.at(g.x) + 34 * Math.sin(t * 1.6), t * 1.6 + 1.6] : g.do === 'go' ? [g.x + (i - (SWARM - 1) / 2) * u * .17, S.foot(g.x) - u * 1.14 + u * .03 * Math.sin(t * 3), -1.57]
      : g.do === 'still' ? [him.x + (i % 2 ? 1 : -1) * u * (.07 + .05 * (i >> 1)), S.foot(him.x) - u * (.74 - .05 * (i >> 1)), -1.57] : [him.x + u * f.r * Math.cos(t), S.foot(him.x) - u * .55 + u * .46 * Math.sin(t * 1.3 + f.a), t + 1.6];
    v.extra = a => flies.forEach((f, i) => { if (i >= state.swarm) return; const [x, y] = on(f.x, f.y); gl.draw(fly.p, { x: x + v.shift[0], y: y + v.shift[1], turn: f.turn, alpha: a * (1 - (room.out || 0)), s: .8 + .3 * f.s }); });
    let card = null;                                                         
    if (room.letters) {                                                      
      const [lx, ly] = d ? [1310, finger ? 560 : 790] : [196, 764], x = X(lx), y = Y(ly), left = () => room.letters; v.dark(lx, ly, 56, 44, .5); card = v.card = v.under.at(-1); v.ink(i => i.path([[x - 40, y - 27], [x + 40, y - 27], [x + 40, y + 27], [x - 40, y + 27], [x - 40, y - 27]], PALE, 1.8, .7, .9, .4, .8), () => ({ alpha: left().length ? 1 : 0 }));
      for (const n of left()) v.ink(i => sign(i, n, 20, WARM), () => ({ x, y, alpha: left()[0] === n ? 1 : 0 })); left().forEach((_, i) => v.ink(a => a.path([[x - 34 + 17 * i, y + 38], [x - 24 + 17 * i, y + 38]], PALE, 1.2, .8, 1, .3, .9), () => ({ alpha: i < left().length - 1 ? .9 : 0 })));
    }
    v.dark(d ? 720 : 195, d ? 844 : 190, d ? 420 : 240, d ? 46 : 50, 0); const shade = v.under.at(-1); let line, seen = null, pressed = -9, rung = room.rings || 0;
    if (d && !finger && !handed) { v.dark(720, 98, 340, 36, .7); const behind = v.under.at(-1), tip = v.words(say('instruction-hand'), 720, 98, 22, { color: '#b9c6e2', room: 700 }); v.learnt = () => { tip.remove(); behind[4] = 0; }; }
    v.press = v.swing = () => { if (v.age - pressed < .18 || v.a < .9) return; pressed = v.age; const talks = room.talk.now, house = room.house, took = room.hand(him.x); sound.play(handCue(room, took, room.house > house, id => !!sound.list.cues[id])); if (took && (room.talk.now === talks || !talks)) { handed = true; v.learnt?.(); } }; const thumb = thumbs(v, 'button-hand', HAND);
    v.tick = dt => {
      if (card) card[4] = room.letters.length ? .5 : 0;
      const run = room.held || v.passing ? 0 : steps(wants() + thumb.way, 9), was = him.x; him.v = v.passing ? 1 : room.held ? 0 : gait(him.v, run, dt); if (!v.passing) { him.x = clamp(him.x + him.v * WALK * dt, room.lo, room.hi); if (him.x === was) him.v = 0; } if (run && him.v) him.face = Math.sign(him.v); him.hurt -= dt; body.tick(dt, { went: (Math.abs(him.x - was) + (v.passing ? WALK * dt : 0)) / u, go: !!run || !!v.passing, to: Math.sign(run) || him.face, hurt: .8 - him.hurt, still: !moving() }); tread(body);
      if (v.a > .9 && !v.left && !v.passing) { const e = room.tick(dt, him.x, run !== 0); if (e?.put !== undefined) { him.x = e.put; him.v = 0; if ('bite' in e && ['stair', 'post'].includes(room.id)) sound.play('water'); } for (const c of room.heard.splice(0)) sound.play(c); if (room.rings > rung) { rung = room.rings; sound.play('desk-bell'); } if (e?.bite) { sound.play('bite'); state.swarm = Math.max(1, state.swarm - 1); him.hurt = .8; } if (room.done) { v.left = true; further(); return; } }
      const g = room.guide(him.x), e = moving() ? 1 - Math.exp(-dt * 7) : 1; flies.forEach((f, i) => { const [x, y, r] = seat(f, i, g); f.x = mix(f.x, x, e); f.y = mix(f.y, y, e); f.turn = r; }); S.tick(dt);
      const now = room.talk.now; shade[4] = now ? .8 : 0; if (now === seen) return; seen = now; line?.remove(); line = now && v.words(now.text, d ? 720 : 195, d ? 840 : 174, d ? 28 : 21, { room: d ? 860 : 340, color: now.who === 'HE' ? WARM : ['CLERK', 'FOREMAN', 'SAWYER', 'SORTER', 'STOKER'].includes(now.who) ? GOLD : now.who === 'PAPER' ? PALE : '#a9ecff' });
    };
    hush();
  },
  pause(v, from) {
    if (from.room) { v.cam = null; const S = stageRoom(v, from.room, { x: from.room.x, face: 1, away: true }, screen()); v.stage = a => S.draw(a * .34); }      
    else v.cam = { ...(from.cam || floorCam()), dim: d ? .34 : .2, dream: 1.7 }; const lower = () => go(from.name, from.start ?? from.room ?? from.debug?.beast), four = [['button-lower', 'wing', lower], ['button-map', 'tree', () => go('tower', from)], ['button-pillar', 'eye', () => tell((linked ? keepLink() : store.set('mark', { state, at: from.name === 'hall' ? 'hall' : 'floor' })) ? 'message-marked' : 'error-mark-failed')], ['button-sleep', 'moon', () => { linked = null; state = fresh(); go('title'); }]]; v.back = lower;
    
    const round = (key, sign, is, flip) => (x, y, h, size) => {
      const px = X(x), py = Y(y), r = h / 2, wide = d ? 120 : 104, e = v.button([px - wide / 2, py - r - 6, wide, h + size * 2 + 12], () => { flip(); e.setAttribute('aria-pressed', is()); }); e.setAttribute('aria-pressed', is());
      const t = v.text('span', 'w', say(key), px, py + r + size, size, { into: e, dx: e.at[0], dy: e.at[1] }), o = v.option(e, I.arc(px, py, r), [px, py], { t }); v.ink(i => { i.path(I.arc(px, py, r), GREY, 2.4, .5, .8, .3, .5); sign(i, px, py, r); }); v.ink(i => i.path(I.arc(px, py, r), GOLD, 1.2, .9, 1.3, .8, .8), () => ({ alpha: is() ? 1 : 0 })); return o;
    };
    const line = (i, px, py, r, all) => all.forEach(l => i.path(l.map(([a, b]) => [px + a * r, py + b * r]), PALE, 1.2, .7, 1, .3, .8)), bow = (c, r) => Array.from({ length: 16 }, (_, n) => { const t = -.9 + 1.8 * n / 15; return [c + r * Math.cos(t), r * Math.sin(t)]; });
    const still = round('label-still', (i, px, py, r) => I.fly({ path: (p, ...a) => i.path(p.map(([a, b]) => [px + b, py + a]), ...a), dot: (a, b, ...c) => i.dot(px + b, py + a, ...c) }, r * .62, PALE), () => stillness, () => { stillness = !stillness; store.set('still', stillness); });
    const sounds = round('label-sound', (i, ...at) => line(i, ...at, [[[-.55, -.18], [-.55, .18], [-.38, .18], [-.12, .42], [-.12, -.42], [-.38, -.18], [-.55, -.18]], bow(-.08, .32), bow(-.08, .60)]), () => sound.on.sound, () => { sound.set('sound', !sound.on.sound); sound.play('press'); });
    const song = round('label-music', (i, ...at) => line(i, ...at, [-.32, 0, .32].map(y => Array.from({ length: 24 }, (_, n) => [-.6 + 1.2 * n / 23, y + .11 * Math.sin(n / 23 * 9 + y * 5)]))), () => sound.on.music, () => sound.set('music', !sound.on.music));
    const switches = [still, ...(sound.has('sound') ? [sounds] : []), ...(sound.has('music') ? [song] : [])];      
    if (d) {
      v.mid = [720, 316, 470]; v.letters(say('heading-mask'), 720, 46, 32, [WARM, GOLD]); v.words(say('hud-soul', state.soul), 720, 590, 30); four.forEach(([key, n, act], i) => v.door(n, 414 + 204 * i, q < .8 ? 750 : 806, 158, key, act, { size: 23, room: 180 }));
      v.words(say('heading-stone'), 150, 196, 25, { color: '#ffe9b0' }); switches.forEach((f, i) => f(150, 290 + 158 * i, 92, 21)); v.words(say('heading-belt'), 1290, 196, 25, { color: '#ffe9b0' });
      v.ink(i => { i.path(Array.from({ length: 50 }, (_, p) => [X(1190 + 200 * p / 49), Y(244) + 22 * Math.sin(Math.PI * p / 49)]), CYAN, 2, .6, .9, .8, .5); state.keys.forEach((n, p) => I.key(i, shape.doors[n], X(1290 + Math.min(90, 180 / Math.max(1, state.keys.length - 1)) * (p - (state.keys.length - 1) / 2)), Y(264), 220 * q)); });
    } else {
      v.mid = [195, 186, 236]; v.letters(say('heading-mask'), 195, 32, 19, [WARM, GOLD]); v.words(say('hud-soul', state.soul), 195, 326, 23); four.forEach(([key, n, act], i) => v.door(n, i % 2 ? 285 : 105, i < 2 ? 456 : 606, 104, key, act, { size: 17, room: 176 })); if (switches.length > 1) { switches.forEach((f, i) => f(195 + 118 * (i - (switches.length - 1) / 2), 704, 54, 16)); v.words(say('label-keys', state.keys.length), 195, 800, 18, { room: 200 }); } else { still(105, 726, 54, 17); v.words(say('label-keys', state.keys.length), 285, 726, 18, { room: 150 }); }
    }
    const [mx, my, mh] = v.mid; v.under.push([X(mx), Y(my), mh * q * .52, mh * q * .56, .8]); v.ink(i => I.mask(i, X(mx), Y(my), mh * q, state.soul / 100)); v.glows = [...(v.glows || []), [X(mx), Y(my) + mh * .1, mh * .7, mh * .7, rgb(GREEN), () => .05]]; v.focus(0, true);
  },
  tower(v, from) {                                                           
    v.cam = null; v.name = 'tower'; const [cx, y0, y1, wide] = d ? [720, 790, 100, 420] : [195, 706, 106, 118], u = (y0 - y1) * (SH / H0) / 24, r = d ? 1 : .55, at = state.road.length - 1, all = road(), lower = () => go('pause', from); v.back = lower;
    v.glows = [[X(cx), SH * .45, d ? 620 : 330, d ? 620 : 420, rgb('#2f8a8c'), () => .30]]; v.ink(i => i.drift(d ? 900 : 420, [0, 0, SW, SH], {}, .4, .9, .5));
    const body = v.ink(() => {}); until(() => snake('tower'), v).then(b => { if (v.gone) return; v.drop(body); const f = u / (700 / 24); v.ink(i => { const w = new Uint16Array(b.buffer); for (let p = 0; p < b.length; p += d ? 4 : 8) { const x = X(cx) + b[p] / 16 * f * (d ? 1 : r * 1.25), y = Y(y0) + 30 + b[p + 1] / 16 * f; i.dot(x, y, i.tint(x, y, { span: 260 }), clamp(w[p + 2] / 256 * (d ? 1 : .8), .4, 2.2), w[p + 3] / 1000 * .4, 1 - clamp(y / SH)); } }); });
    all.forEach((n, i) => {
      const m = i % 2 ? 1 : -1, y = Y(y0) + (Y(y1) - Y(y0)) * i / 10.6, reach = d && ((i >> 1) + (at >> 1)) % 2 ? wide * .6 : wide, x = X(cx) + m * reach, h = (d ? (i === at ? 240 : 190) : i === at ? 142 : 116) * q, s = shape.stone[n], lit = i <= at, foot = y + h * .52;
      v.pics.push(() => [tex[n], [x - s.cx * h, foot - h, s.w * h, h], { lit: lit ? 1 : .34 }]); const a0 = X(cx) + m * (d ? 40 : 22); v.ink(a => a.path(Array.from({ length: 40 }, (_, p) => [mix(a0, x, .84 * p / 39), y + 4 - (d ? 26 : 10) * Math.sin(Math.PI * p / 45)]), lit ? HUE[n] : GREY, lit ? 3 : 5, .6, lit ? .9 : .4, 1.2, .25));
      if (i === at) { v.sit(archOf(n, x, foot, h), [x, foot - h * .55]); if (d) { v.text('p', 'w on', say('label-floor', at + 1), x + m * 190, y - 16, 28); v.text('p', 'w', say(`name-door-${n}`), x + m * 190, y + 20, 22); } }
    });
    v.letters(say('heading-tower'), cx, d ? 40 : 32, d ? 34 : 21, [WARM, GOLD]); if (!d) { v.dark(195, 798, 210, 44, .75); v.words(`${say('label-floor', at + 1)}, ${say(`name-door-${all[at]}`)}`, 195, 778, 17, { color: '#ffe9b0' }); } v.constructor.prototype.back.call(v, cx, d ? 862 : 812, 'button-lower', lower, d ? 22 : 18);
  },
  waking(v) {                                                                
    v.cam = camera('first-dream', [1.184, 150, 40], [.80, -231, 170], .10, 1.4); v.gain = .1; const [x, y, h] = d ? [450, 470, 330] : [195, 250, 230], wake = () => { state = { ...state, swarm: SWARM }; go('opening', 'floor'); };
    v.under.push([X(x), Y(y), h * .5 * q, h * .54 * q, .7]); v.ink(i => I.mask(i, X(x), Y(y), h * q, .06, CYAN)); v.ink(i => i.drift(160, [X(x) - h, Y(y) - h * .7, X(x) + h, Y(y) + h * .8], CYAN, .5, 1.4, .6));
    [[-.72, -.62, 24], [.60, -.78, 18], [.86, .10, 13], [-.95, .22, 11], [.12, -.86, 10]].forEach(([a, b, s], i) => v.ink(n => I.fly(n, s * (d ? 1 : .8), [CYAN, GREEN, CYAN, VIOLET, GREEN][i]), () => { const t = moving() ? v.age * .5 + i * 2 : i; return { x: X(x) + a * h * (d ? 1 : .7) + 14 * Math.sin(t * 1.3), y: Y(y) + b * h * .8 * q + 12 * Math.cos(t), turn: t * .7, alpha: clamp((v.age - .5 * i) / .8) }; }));
    if (d) { v.letters(say('heading-woke'), 1010, 250, 44, [CYAN, '#dff6ff'], { span: 300 }); v.words(say('message-death'), 1010, 326, 28, { room: 440 }); v.door('wing', 1010, 700, 210, 'button-wake-cave', wake, { size: 30, room: 330 }); }
    else { v.letters(say('heading-woke'), 195, 420, 29, [CYAN, '#dff6ff'], { span: 300 }); v.words(say('message-death'), 195, 470, 21, { room: 330 }); v.door('wing', 195, 746, 158, 'button-wake-cave', wake, { size: 25, room: 330 }); } v.focus(0, true);
  },
  wish(v) {                                                                  
    v.cam = null; const [cx, cy] = d ? [720, 372] : [195, 318], [x, foot, h] = d ? [720, 840, 180 * q] : [195, 780, 160 * q], end = () => { state = fresh(); store.set('mark', null); go('title'); }; v.back = end;
    v.glows = [[X(cx), Y(cy), d ? 700 : 330, d ? 520 : 420, rgb('#8a6a30'), () => .34], [X(cx), SH, SW * .8, SH * .7, rgb('#1d6a72'), () => .4]]; v.ink(i => i.drift(d ? 1500 : 700, [0, 0, SW, SH], {}, .4, 1.1, .5));
    const name = d ? 'wish-desk' : 'wish-phone'; until(() => snake(name), v).then(b => { if (!v.gone) v.ink(i => { const w = new Uint16Array(b.buffer); for (let p = 0; p < b.length; p += d ? 4 : 8) { const a = X(cx) + b[p] / 16, c = Y(cy) + b[p + 1] / 16 * q; i.dot(a, c, i.tint(a, c, { span: 330 }), clamp(w[p + 2] / 256, .4, 2.2), w[p + 3] / 1000 * .45, clamp((b[p] / 16 + 480) / 960)); } }); });
    if (d) { v.letters('One wish', cx, cy - 92, 78, [GOLD, WARM], { span: 300 }); v.letters('to lift your soul', cx, cy - 4, 52, [GOLD, WARM], { span: 300, tag: 'p' }).className = 'h'; v.words('Because an empty soul is a shallow mask.', cx, cy + 78, 32); }
    else { ['One wish', 'to lift', 'your soul'].forEach((t, i) => { v.letters(t, cx, cy - 104 + 56 * i, [42, 44, 36][i], [GOLD, WARM], { span: 300, tag: 'p' }).className = 'h'; }); v.words('Because an empty soul is a shallow mask.', cx, cy + 72, 21, { room: 210 }); }
    const body = new Body(shape.moves); v.tick = dt => body.tick(dt, { still: !moving() }); for (const n of [0, 1]) v.pics.push(() => { const p = body.pose(n); return p && [tex.moves, ...p.place(X(x), Y(foot), h, false)]; }); const fly = flock(v); fly.o = null; v.extra = a => { for (let i = 0; i < 6; i++) { const t = gl.time * (moving() ? .6 : 0) + i * 1.05; gl.draw(fly.p, { x: X(x) + h * .7 * Math.cos(t), y: Y(foot) - h * .5 + h * .4 * Math.sin(t * 1.4), turn: t + 1.6, alpha: a }); } };
    v.constructor.prototype.back.call(v, cx, d ? 874 : 818, 'button-sleep', end, d ? 20 : 18);
  },
};


let view = null, old = [], cam = null, ghost = null, dream = 1, dim = 1, came = null; const held = new Set();
function go(name, arg) {
  if (name === 'pause' && arg === undefined) arg = view;
  if (name === 'floor' && !(arg instanceof Beast) && roomOf(state)) { name = 'room'; arg = roomOf(state); }      
  sound.play(view?.paid ? null : cueOf(view?.name, name)); const v = new View(name); v.arg = arg; if (name === 'hall' && Number.isInteger(arg) && arg >= 0) v.start = arg;
  if (view) { view.gone = true; view.el.classList.add('off'); view.el.inert = true; old.push(view); if (name === 'pause' && view.name !== 'tower') v.keepScene = true; }
  came = view; view = v; SCREENS[name](v, arg); sound.music(songOf(name, state.road.at(-1), sound.list.music), name === 'pause' || name === 'tower'); if (!v.cam) cross(null); else if (cam?.name !== v.cam.name) { place(v.cam.name); cross(v.cam); }
  requestAnimationFrame(() => requestAnimationFrame(() => v.el.classList.remove('off'))); return v;
}

function cross(to) {
  const v = view, way = wayOf(came?.name, v.name, moving()), long = LONG[way]; ghost = { cam, dream, dim, t: 0, v: came, way, long, lit: came?.lit?.() || 0, mouth: came?.mouth || [SW / 2, SH * .45], from: came?.where?.() }; v.passing = walks(way) && !!v.where;
  if (way === 'on') {
    v.a = 1; v.steady = true; v.el.style.transition = 'none'; v.el.classList.remove('off'); came.el.style.display = 'none'; if (came.body && v.body) Object.assign(v.body, { clip: came.body.clip, t: came.body.t, way: came.body.way, rest: came.body.rest, foot: came.body.foot });
    const [x0, y0] = v.on(0, 0), s = v.on(1, 0)[0] - x0, a = ghost.from, b = v.where(); came.flies?.forEach((f, i) => { const [x, y] = came.on(f.x, f.y); Object.assign(v.flies[i], { x: (x - a[0] + b[0] - x0) / s, y: (y - a[1] + b[1] - y0) / s, turn: f.turn }); });
  }
  cam = to ? { ...to } : null; if (to) { dream = moving() ? Math.min(1, to.dream) : 0; dim = to.dim; } }
let quiet = 0; function tell(key) { sound.play(TOLD[key]); const e = $('say'), s = d ? 28 : 21; e.textContent = say(key); e.style.cssText = `font-size:${Math.max(15, s * k)}px;top:${(d ? SH * .5 : SH * .425) * k}px;max-width:${Math.min(520, SW - 40) * k}px;color:#ffe9b0`; hush(); const l = view?.line; if (l) { for (const p of ['left', 'top', 'fontSize', 'lineHeight', 'maxWidth']) e.style[p] = l.style[p]; e.style.margin = 0; l.style.visibility = 'hidden'; } e.classList.add('on'); clearTimeout(quiet); quiet = setTimeout(hush, 3400); }

function hush() { $('say').classList.remove('on'); if (view?.line) view.line.style.visibility = ''; }


const glass = () => canvas.getBoundingClientRect();
function size() {
  const { width: w, height: h } = glass(); d = w > h * .8; [W0, H0] = d ? [1440, 900] : [390, 844]; k = d ? Math.max(.6, Math.min(w / 1440, h / 900)) : w / 390; SW = w / k; SH = h / k; q = Math.min(1, SH / H0);
  const r = Math.min(devicePixelRatio || 1, 2) * thin; gl.size(Math.round(w * r), Math.round(h * r), SW, SH);
}
let thin = 1, few = 1, slowest = 0, last = 0, beat = 0;
function resize() { size(); if (!view) return; const { name, arg } = view; old.forEach(v => v.free()); old = []; const kept = name === 'floor' ? view.debug.beast : arg; view.free(); view = null; cam = ghost = null; go(name, kept); }

function scene(c, dr, dm, a, v) {
  const p = c && places[c.name]?.now; if (!p) { if (c) place(c.name); gl.picture(tex.blank, [0, 0, SW, SH], { alpha: a }); v?.stage?.(a); return; }
  const at = [c.s, c.x, c.y], on = v?.fight ? v : view.arg, fight = on?.fight?.() || {}; gl.place(p, at, clamp(dr), dm, a, fight.bare || clamp(fight.lunge?.[2] || 0));      
  on?.ground?.(at, dr, dm, a);
  gl.flies(p.lights, p.part * few, { at, dream: dr, alpha: a * Math.max(.015, dm < 1 ? dm ** 1.6 : 1), gain: .42, ...fight });     
}
function draw(v, a) {
  for (const [x, y, rx, ry, m] of v.under) gl.night(x, y, rx, ry, m * a * (1 - bright));
  for (const [x, y, rx, ry, c, f] of v.glows || []) { const g = f(); if (g > .002) gl.glow(x, y, rx, ry, c, g * a); }
  const pics = v.sorted ? [...v.pics].sort((x, y) => y.far() - x.far()) : v.pics; for (const f of pics) { const p = f(); if (p?.[0]) gl.picture(p[0], p[1], { ...p[2], alpha: (p[2].alpha ?? 1) * a }); }
  const enter = moving() && !v.steady ? clamp(v.age / .5) : 1; for (const g of v.groups) { if (!g.o) continue; const o = typeof g.o === 'function' ? g.o() : g.o; gl.draw(g.p, { ...o, t: moving() ? Math.min(o.t ?? enter, v.gone ? .55 + .45 * a : 1) : 1, alpha: (o.alpha ?? 1) * a }); }
  v.extra?.(a);
}

const AMBER = rgb('#7a4a1c'), HONEY = rgb('#d99a3c'), CORE = rgb('#ffdf9a');                          
function shine({ much, x, y }) { if (much <= .003) return; const g = Math.hypot(SW, SH), r = g * mix(.5, 3, much), w = g * mix(.3, .8, much), c = g * mix(.1, .3, much); gl.glow(x, y, r, r, AMBER, much, 1); gl.glow(x, y, w, w, HONEY, much, 1); gl.glow(x, y - c * .2, c * .7, c, CORE, much * .9, 1); }
let bright = 0;                                                                
function frame(now) {
  if (meter) measure(now - last);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const on = moving(); gl.time += on ? dt : 0; gl.still = on ? view.calm ?? 1 : 0; gl.touch[2] = Math.max(0, gl.touch[2] - dt * 1.2);
  slowest = mix(slowest, dt, .03); if (!meter && now - beat > 3000 && slowest > 1 / 42 && !document.hidden) { beat = now; if (few > .5) few *= .7; else if (thin > .7) { thin *= .8; size(); } }
  view.age += dt; view.a = on ? clamp(view.a + dt / .35) : 1; view.tick?.(dt); view.options.forEach((o, i) => { o.f = clamp(o.f + (i === view.on ? dt : -dt) / (on ? .2 : .001)); });
  if (cam && view.cam) { const e = on ? 1 - Math.exp(-dt * (view.slow || 4)) : 1, c = view.cam; for (const n of ['s', 'x', 'y']) cam[n] = mix(cam[n], c[n], e); dim = mix(dim, c.dim, e); const want = on ? c.dream : 0; dream = want < dream ? Math.max(want, dream - dt / .4) : Math.min(want, dream + dt / 3 * (want > 1 ? 4 : 1)); }
  let p = null; if (ghost) {
    if (!cam || places[cam.name]?.now) ghost.t += dt / ghost.long;            
    if (ghost.t >= 1) { ghost = null; view.passing = false; view.shift = [0, 0]; } else { p = pass(ghost.way, ghost.t, { W: SW, pace: (view.pace || 0) * ghost.long, from: ghost.from, to: view.where?.(), lit: ghost.lit, mouth: ghost.mouth }); view.shift = p.him; }
  }
  const g = gl.g; g.clearColor(.02, .035, .085, 1); g.clear(g.COLOR_BUFFER_BIT);
  if (p) {
    const { way, v, mouth } = ghost, door = way === 'through'; gl.film(() => { scene(ghost.cam, ghost.dream, ghost.dim, 1, v); if (door && v) draw(v, 1); });
    if (way === 'on') gl.lay({ ...p.old, front: SW * 2, edge: 0 }, mouth); gl.pan(p.now.x, p.now.y); scene(cam, dream, dim, 1, view); gl.pan(); gl.lay(p.old, mouth);
  } else scene(cam, dream, dim, 1, view);
  
  old = old.filter(v => { const seen = p && v === ghost.v; v.age += dt; v.a -= on ? dt / .3 : 1; if (v.a <= 0 && !seen) { v.free(); return false; } if (v.a > 0 && !(seen && walks(ghost.way))) draw(v, v.a); return true; });
  const light = p?.light.much > .003 ? p.light : view.lit ? { much: view.lit(), x: view.mouth[0], y: view.mouth[1] } : null; if (light) shine(light); bright = light?.much || 0;
  draw(view, view.a); requestAnimationFrame(frame);
}


let meter = null, card = null;
const plain = (tag, cls, t, into = card) => { const e = document.createElement(tag); e.className = cls; e.textContent = t; into.append(e); return e; };
function sheet(cls = '') { card?.remove(); card = document.createElement('section'); card.id = 'meter'; card.className = cls; card.addEventListener('pointerdown', e => e.stopPropagation()); document.body.append(card); }
function choices(...all) { const f = plain('footer', '', ''); for (const [t, act] of all) { const b = plain('button', '', t, f); b.type = 'button'; b.addEventListener('click', act); } }
const shut = () => { card.remove(); card = null; };
const atFight = () => ({ ...fresh(), room: 'light' });      

function offer() { sheet('full'); plain('h2', '', 'How fast is this phone?'); plain('p', '', 'It plays by itself for 40 seconds.'); choices(['Start', weigh], ['Close', shut]); }
function weigh() { sound.hush(true); meter = new Meter(); few = thin = 1; size(); linked = null; state = atFight(); held.clear(); go('floor'); sheet(); plain('p', 'count', 'Getting ready'); }
function measure(ms) {
  const v = view, ready = v.name === 'floor' && v.a > .9 && !ghost && !!places[v.cam.name]?.now; meter.tick(ms, ready); few = meter.few; if (meter.done) return read();
  const count = card.firstChild, now = ready ? `Measuring ${meter.left}` : 'Getting ready'; if (count.textContent !== now) count.textContent = now;
  held.clear(); if (v.name !== 'floor') { if (v.a > .9) { state = atFight(); go('floor'); } return; } if (!ready) return;
  const h = hands(v.debug.beast, v.debug.him.x, v.age); if (h.run) held.add(h.run > 0 ? 'ArrowRight' : 'ArrowLeft'); if (h.swing) v.swing();
}
function read() {
  const [all, half] = meter.times.map(rates), p = places[view.cam.name].now, lights = Math.floor(p.lights.n * p.part), said = verdict(all, half), screen = `${canvas.width} x ${canvas.height}`;
  meter = null; sound.hush(false); few = 1; slowest = 0; held.clear(); state = fresh(); go('title'); sheet('full');
  plain('h2', '', { all: 'Fast enough', half: 'Fast enough with half the lights', none: 'Too slow', held: 'The phone holds it at 30' }[said]); if (said === 'held') plain('p', '', 'Turn low power mode off and measure again.');
  const g = plain('div', 'grid', ''); for (const [cls, ...row] of [['', 'All lights', 'Half'], ['big', all.slow, half.slow], ['', 'at its slowest', 'at its slowest'], ['mid', all.usual, half.usual], ['', 'most of the time', 'most of the time']]) for (const t of row) plain('span', cls, String(t), g);
  plain('p', 'small', `Frames a second. ${lights.toLocaleString('en')} lights, ${screen} pixels, longest stop ${Math.max(all.stop, half.stop)} ms.`); choices(['Again', weigh], ['Close', shut]);
}

function listen() {
  let long = 0, from = [0, 0]; const enough = () => clearTimeout(long);
  addEventListener('pointerdown', e => { enough(); from = [e.clientX, e.clientY]; if (view.name === 'title' && !card && !e.target.closest?.('button:not([aria-hidden])')) long = setTimeout(() => { if (view.name === 'title' && !card) weigh(); }, 1500); });
  addEventListener('pointermove', e => { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 24) enough(); }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, enough); addEventListener('contextmenu', e => e.preventDefault());
  let t = null; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(resize, 120); });
  document.addEventListener('visibilitychange', () => { last = performance.now(); held.clear(); meter?.hold(); sound.sleep(document.hidden); });
  for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, () => sound.wake(), true);      
  addEventListener('keydown', e => {
    if (card) return;
    const n = e.key.length === 1 ? e.key.toLowerCase() : e.key; held.add(n);
    if (n === 'Escape') { if (view.back && Object.hasOwn(view, 'back')) view.back(); else if (view.plays || view.name === 'hall') go('pause'); return; }
    if (view.plays) { if (n === ' ' && !e.repeat && !document.activeElement?.dataset?.hud) { e.preventDefault(); view.swing(); } return; }
    const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[n]; if (a) { e.preventDefault(); view.arrow(...a); }
    else if ((n === 'Enter' || n === ' ') && document.activeElement === document.body) { e.preventDefault(); (view.options[view.on]?.e || view.el.querySelector('button:not([data-hud])'))?.click(); }
  });
  addEventListener('keyup', e => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => held.clear());
  const at = e => { const b = glass(); gl.touch[0] = (e.clientX - b.left) / k; gl.touch[1] = (e.clientY - b.top) / k; }, mine = e => document.body.contains(e.target); let x0 = null;      
  addEventListener('pointermove', e => { at(e); gl.touch[2] = Math.min(1, gl.touch[2] + .12); });
  addEventListener('pointerdown', e => { if (!mine(e)) return; at(e); gl.touch[2] = 1; x0 = e.clientX; if (view.plays && !(e.target instanceof HTMLButtonElement) && ((d && !finger) || gl.touch[0] > SW / 2)) view.press(); });
  addEventListener('pointerup', e => { if (x0 !== null && view.swipe && Math.abs(e.clientX - x0) > 40) { const v = view; v.swipe(e.clientX < x0 ? 1 : -1); const no = c => c.stopImmediatePropagation(); addEventListener('click', no, true); setTimeout(() => removeEventListener('click', no, true), 60); }      
  x0 = null; });
}

async function start() {
  try { gl = new GL(canvas); } catch (e) { console.error(e); holds('draw'); return; }
  gl.g.clearColor(.027, .043, .094, 1); gl.g.clear(gl.g.COLOR_BUFFER_BIT);
  const dot = document.createElement('canvas'); dot.width = dot.height = 1; const g = dot.getContext('2d'); g.fillStyle = '#0a1326'; g.fillRect(0, 0, 1, 1); tex.blank = gl.texture(dot);
  const late = (key, src) => until(() => image(src)).then(i => { tex[key] = gl.texture(i); }), rest = [...NATIONS.map(n => late(n, `door-${n}.webp`)), late('moves', 'hero-moves.webp'), late('bundle', 'web-bundle.webp')];      
  const json = n => file(n).then(r => r.json()), need = async () => { [shape, words, said] = await Promise.all([json('shapes.json'), json('words.json'), Promise.all([...READY, ...(link && !READY.includes(link[1]) ? [link[1]] : [])].map(n => json(`${n}.words.json`))).then(all => Object.assign({}, ...all)), ...['40px Cinzel', '20px Fell'].map(f => document.fonts.load(f).catch(() => 0))]); await place('first-dream'); }, at = location.hash.match(/^#(\w+)(?:=([\w-]+))?$/), link = WAYS[at?.[1]] ? at : null;
  for (;;) try { await need(); break; } catch (e) { console.warn('lost', e); await new Promise(ok => holds('lost', ok)); }
  json('sounds.json').then(l => { sound.list = l; }).catch(() => {});      
  size(); listen(); if (link) by(link[1], link[2]); else go('title'); $('boot').style.opacity = 0; last = performance.now(); requestAnimationFrame(frame);
  
  window.tower = { go, get view() { return view; }, get state() { return state; }, set state(s) { state = s; }, get touch() { return [gl.touch[0] * k, gl.touch[1] * k]; }, get there() { return !!places[view?.cam?.name]?.now; }, get fps() { return 1 / slowest; }, get few() { return [few, thin]; }, fresh, felled, sound };
  await Promise.all(rest); document.body.dataset.ready = 1; if (location.hash === '#meter' || new URLSearchParams(location.search).has('meter')) offer();
}
start().catch(e => { console.error(e); if (!view) holds('lost', () => location.reload()); });
