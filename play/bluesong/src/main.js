
import { GL, POOL, RINGS, WAYS } from './gl.js';
import { ANIMALS, hex } from './shapes.js';
import { FRIENDS, COLOURS, HULL } from './friends.js';
import { GEMS, PLACES, RIDE, RIDES, STONES, WIDE, clearX, floorAt, nearWay, placeAt, riverAt } from './world.js';
import { FINDS, HOOP, HOOPS, homeOf } from './finds.js';
import { SHAPES, TINT, hoop, minnow, spread } from './wonders.js';
import { PULL, asleep, lightOf, newSea, room, sing, step } from './sea.js';
import { place as berth } from './school.js';
import { ROUND, greetAt } from './together.js';
import { NOSE, aim, arrows, aside, beside, body, edge, route } from './cues.js';
import { make } from './maker.js';
import { Ease } from './ease.js';
import { Sound, Takes } from './sound.js';
import { NEW, startOver } from './saved.js';
import { createAudioUnlock } from '../../shared/audio/iosUnlock.js';

const $ = (id) => document.getElementById(id), ask = new URLSearchParams(location.search), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const KEY = 'bluesong.v1', RGB = Object.fromEntries(Object.entries(COLOURS).map(([n, h]) => [n, hex(h)])), GOLD = hex('#ffd060'), CYAN = hex('#4fdcff'), BLUE = hex('#5a8dff'), VIOLET = hex('#a583ff'), WHITE = hex('#dff4ff'), TEAL = hex('#63ffd8');
const BLUES = [TEAL, CYAN, VIOLET], GOLDS = [hex('#ffe9a8'), GOLD, hex('#ffb35a')];



const ringAt = (id) => { const r = $(id).getBoundingClientRect(), s = $('sea').getBoundingClientRect(); return { x: r.x - s.x, y: r.y - s.y, width: r.width, height: r.height, bottom: r.bottom - s.y }; };
const finger = (e) => { const s = $('sea').getBoundingClientRect(); return [e.clientX - s.x, e.clientY - s.y]; };
let saved = { ...NEW };
try { if (ask.has('fresh')) localStorage.removeItem(KEY); saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {  }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {  } };
const from = FRIENDS.findIndex((f) => f.id === ask.get('friend')), done0 = ask.get('cheat') === 'finale' ? 9 : from >= 0 ? from : clamp(saved.done | 0, 0, 10);

let gl; try { gl = new GL($('sea')); } catch (e) { $('sorry').hidden = false; for (const id of ['start', 'sound', 'set']) $(id).hidden = true; throw e; }
const sound = new Sound(saved.sound), takes = new Takes(['a', 'b', 'c']), calm = matchMedia('(prefers-reduced-motion: reduce)');
const found0 = (Array.isArray(saved.found) ? saved.found : []).filter((i) => FINDS[i]);
const stones0 = (Array.isArray(saved.stones) ? saved.stones : []).filter((i) => STONES[i]);
createAudioUnlock({ ensureContext: () => sound.wake(), currentContext: () => sound.ctx, isMuted: () => !sound.on, sleepWhenHidden: true }).install();

let g = newSea({ seed: Date.now() % 9973 + 1, done: done0, stones: stones0, found: found0, roam: done0 > 0 && from < 0 }), screen = 'title', page = '', W = 0, H = 0, time = 0, calmly = 0, since = 0, held = null, wave = [0, 0, 0, 0], number = null, moonlit = 1;
const cam = { x: 0, y: -400, zoom: 1 }, eye = { half: [1, 1] }, keysDown = new Set(), pod = [], home = { x: clearX(g.d.x), y: -400 };
cam.x = home.x;
let posed = false;      
const roll = { at: 0, beat: 0 }, ways = [], awake = PLACES.map((_, i) => lightOf(g, i));


const beasts = {}, lands = []; let water = null;
{
  const here = placeAt(home.x), next = done0 < 9 && FRIENDS[done0].id, list = [['animal', 'dolphin'], ['animal', 'whale'], ['place', here], ...(next ? [['animal', next]] : []), ['open'], ['place', (here + 1) % 7], ...Object.keys(ANIMALS).filter((id) => id !== 'dolphin' && id !== 'whale' && id !== next).map((id) => ['animal', id]), ...[2, 3, 4, 5, 6].map((i) => ['place', (here + i) % 7])]; let left = list.length, own = false;
  const take = ([kind, which], m) => { if (kind === 'animal') beasts[which] = Object.assign(gl.beast(m.lights), { hull: HULL[which] }); else if (kind === 'open') water = { behind: gl.dust(m.behind), front: gl.dust(m.front) }; else lands[which] = { x: m.x, form: gl.form(m.forms, m.cuts), near: gl.dust(m.near), far: gl.dust(m.far) }; list.splice(list.findIndex((l) => l[0] === kind && l[1] === which), 1); if (!--left) document.body.dataset.ready = '1'; };
  const self = () => { if (own) return; own = true; const next = () => { if (!list.length) return; const what = list[0]; take(what, make(what)); setTimeout(next, 0); }; next(); };      
  try { const w = new Worker(new URL('./maker.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { if (!own) take(e.data.what, e.data.made); if (!left) w.terminate(); }; w.onerror = () => { w.terminate(); self(); }; w.postMessage(list); } catch { self(); }
}

const landsIn = (depth) => lands.map((l, i) => ({ l, i })).filter(({ l }) => l && Math.abs(nearWay(l.x, cam.x) - cam.x) < WIDE / 2 + 260 + eye.half[0] / depth);


function ink(draw, w, h, n) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(2, 2); x.translate(w / 2, h / 2); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; draw(x);
  const a = x.getImageData(0, 0, w * 2, h * 2).data, on = (i, j) => i >= 0 && j >= 0 && i < w * 2 && j < h * 2 && a[(j * w * 2 + i) * 4 + 3] > 120, full = [], edge = [];
  for (let j = 0; j < h * 2; j++) for (let i = 0; i < w * 2; i++) if (on(i, j)) (on(i - 2, j) && on(i + 2, j) && on(i, j - 2) && on(i, j + 2) ? full : edge).push([i / 2 - w / 2, j / 2 - h / 2]);
  const out = []; for (let i = 0; i < n; i++) { const from = i % 5 < 3 && edge.length ? edge : full.length ? full : edge, p = from[Math.floor(Math.random() * from.length)]; if (p) out.push(p[0] + Math.random() * .7, p[1] + Math.random() * .7, .75 + .75 * Math.random() ** 2, Math.random()); }
  return gl.word(new Float32Array(out));
}
const text = (t, px, w, n) => ink((x) => { x.font = `700 ${px}px Comfortaa`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0); }, w, px * 1.5, n);
const SIGNS = {
  set: ink((x) => { x.lineWidth = 2.6; x.beginPath(); x.arc(0, 0, 6.4, 0, TAU); x.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 7.4, Math.sin(a) * 7.4); x.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); x.stroke(); } }, 30, 30, 230),
  over: ink((x) => { x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 19, -.9, 4.1); x.stroke(); x.beginPath(); x.moveTo(1, -26); x.lineTo(-19, -20); x.lineTo(-5, -5); x.closePath(); x.fill(); }, 70, 70, 560),
  yes: ink((x) => { x.lineWidth = 7; x.beginPath(); x.moveTo(-18, 1); x.lineTo(-5, 14); x.lineTo(19, -14); x.stroke(); }, 70, 70, 420),
  no: ink((x) => { x.lineWidth = 7; x.beginPath(); x.moveTo(-14, -14); x.lineTo(14, 14); x.moveTo(14, -14); x.lineTo(-14, 14); x.stroke(); }, 70, 70, 460),
  play: ink((x) => { x.lineWidth = 9; x.beginPath(); x.moveTo(-13, -23); x.lineTo(25, 0); x.lineTo(-13, 23); x.closePath(); x.fill(); x.stroke(); }, 90, 90, 620),
  home: ink((x) => { x.lineWidth = 2.6; x.beginPath(); x.moveTo(-10, 0); x.lineTo(0, -9); x.lineTo(10, 0); x.moveTo(-7, 0); x.lineTo(-7, 9); x.lineTo(7, 9); x.lineTo(7, 0); x.stroke(); }, 30, 30, 190),
  sound: ink((x) => { x.lineWidth = 2.4; x.beginPath(); x.moveTo(-10, -3); x.lineTo(-6, -3); x.lineTo(-1, -8); x.lineTo(-1, 8); x.lineTo(-6, 3); x.lineTo(-10, 3); x.closePath(); x.fill(); x.beginPath(); x.arc(0, 0, 6.5, -.8, .8); x.stroke(); x.beginPath(); x.arc(0, 0, 11, -.8, .8); x.stroke(); }, 30, 30, 210),
  hush: ink((x) => { x.lineWidth = 2.4; x.beginPath(); x.moveTo(-10, -3); x.lineTo(-6, -3); x.lineTo(-1, -8); x.lineTo(-1, 8); x.lineTo(-6, 3); x.lineTo(-10, 3); x.closePath(); x.fill(); x.beginPath(); x.moveTo(4, -4); x.lineTo(11, 4); x.moveTo(11, -4); x.lineTo(4, 4); x.stroke(); }, 30, 30, 190),
};

const HAND = ink((x) => {
  x.lineWidth = 15; x.beginPath(); x.moveTo(0, 8); x.lineTo(0, 52); x.stroke(); x.lineWidth = 13; for (const [i, y] of [[14, 40], [27, 43], [39, 48]]) { x.beginPath(); x.moveTo(i, y); x.lineTo(i, y + 16); x.stroke(); }
  x.beginPath(); x.moveTo(-19, 56); x.lineTo(-2, 76); x.stroke(); x.beginPath(); x.roundRect(-7, 50, 52, 40, 14); x.fill();
}, 120, 200, 1500);
let title = null; const numbers = [], words = {};
document.fonts.load('700 60px Comfortaa').then(() => { title = text('Finsong', 60, 330, innerWidth > 700 ? 7000 : 3000); for (let n = 1; n <= 10; n++) numbers[n] = text(String(n), 130, 220, 1500);
  for (const [k, t, px, n] of [['title', 'Settings', 34, 2200], ['over', 'Start over', 25, 1900], ['ask', 'Start over?', 34, 2600], ['sleep1', 'All your friends will', 21, 2600], ['sleep2', 'go back to sleep.', 21, 2200], ['no', 'No', 25, 600], ['yes', 'Yes', 25, 800]]) words[k] = text(t, px, 330, n); });


const MOST = 5600, bits = [], buf = new Float32Array(8 * POOL); let used = 0;
const dot = (x, y, size, soft, c, a) => { if (used >= POOL - 10) return; const i = used++ * 8; buf[i] = x; buf[i + 1] = y; buf[i + 2] = size; buf[i + 3] = soft; buf[i + 4] = c[0]; buf[i + 5] = c[1]; buf[i + 6] = c[2]; buf[i + 7] = a; };
const bit = (x, y, vx, vy, life, size, c, { fall = 0, drag = 1, bright = 1, wait = 0 } = {}) => { if (bits.length < MOST - 1500) bits.push({ x, y, vx, vy, life, all: life, size, c, fall, drag, bright, wait }); };
const burst = (x, y, n, v, c, life = 1.4, size = 2.4) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.25 + Math.random() * .75); bit(x, y, Math.cos(a) * q, Math.sin(a) * q, life * (.5 + Math.random() * .7), size * (.6 + Math.random() * .8), Array.isArray(c[0]) ? c[i % c.length] : c, { drag: 1.8 }); } };
function spray(x, v, out) { const n = out ? 90 : 190; for (let i = 0; i < n; i++) { const q = (Math.random() - .5) * 2, up = v * (out ? .55 : .75) * (1 - .55 * Math.abs(q)) * (.35 + .65 * Math.random()); bit(x + q * 46, 2, q * v * .42, up, 1.9, 1.5 + 1.8 * Math.random(), [WHITE, CYAN, CYAN, TEAL][i & 3], { fall: 760, drag: .2, bright: .9 }); } if (!out) for (let i = 0; i < 90; i++) bit(x + (Math.random() - .5) * 90, -8 - Math.random() * 60, (Math.random() - .5) * 90, -90 * Math.random(), 1.9, 1.6 + 1.6 * Math.random(), [CYAN, WHITE][i & 1], { fall: -70, drag: 1.3, bright: .7 }); }

const flyers = [], echoSeen = new Set();
const toScreen = (x, y) => [W / 2 + (x - cam.x) / eye.half[0] * W / 2, H / 2 - (y - cam.y) / eye.half[1] * H / 2], toWorld = (x, y) => ({ x: cam.x + (x / W * 2 - 1) * eye.half[0], y: cam.y - (y / H * 2 - 1) * eye.half[1] });


const U = () => clamp(Math.min(W / 900, H / 640), 1, 1.5);      

const soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const heart = (out) => g.friend.x - (1 - out) * (g.who.mid || 0) * g.who.size / 2 * Math.cos(g.friend.yaw || 0);

function orbit(i) { const { rx, ry } = room(g.who), n = g.who.n, a = TAU / 4 - i / n * TAU + (n > 1 ? .13 * time * eye.still : 0), out = g.phase === 'joy' ? 1 - soft((g.since - .75) / .95) : 1; return { x: heart(out) + Math.cos(a) * (rx + 58) * out, y: g.friend.y + Math.sin(a) * (ry + 58) * out, out }; }
function gathered() {
  if (!g.friend || !(g.phase === 'count' || (g.phase === 'joy' && !g.filled))) return; const c = RGB[g.who.colour].map((v) => .35 + .65 * v), a = g.phase === 'count' ? clamp(g.since * 1.4, 0, 1) : 1, { rx, ry } = room(g.who), n = g.who.n, big = clamp(150 / n, 17, 25);
  if (n > 1) for (let i = 0; i < 26 * n; i++) { const at = i / 26, full = Math.floor(at) < g.counted - 1 || g.counted === n, f = TAU / 4 - at / n * TAU + .13 * time * eye.still, { out } = orbit(0); dot(heart(out) + Math.cos(f) * (rx + 58) * out, g.friend.y + Math.sin(f) * (ry + 58) * out, (full ? 4.4 : 2.2) * cam.zoom, 0, full && i % 3 === 0 ? WHITE : c, (full ? 1 : .4) * a); }      
  for (let i = 0; i < g.who.n; i++) {
    const { x, y, out } = orbit(i); if (i < g.counted && !flyers.some((f) => f.i === i)) { dot(x, y, big * 4.4, 0, c, .5); pearl(x, y, big * (.5 + .5 * out), c, 1, i + time * .7 * eye.still, cam.zoom * 1.2, 46); continue; }
    const now = i === g.counted && g.phase === 'count' ? .5 + .5 * Math.sin(time * 4) * eye.still : 0; ring(x, y, big * (.8 + .25 * now), 22, c, (.6 + .4 * now) * a, i, 0, (2.2 + now) * cam.zoom);
  }
}

const trails = { friend: [], her: [] };
function ribbon(way, p, colours, wide, life) {
  const head = way[0], gone = p && head ? Math.hypot(p.x - head.x, p.y - head.y) : 0; if (p && (!head || gone > 9)) way.unshift({ x: p.x, y: p.y, t: time, s: head ? head.s + gone : 0 }); while (way.length && time - way[way.length - 1].t > life) way.pop();
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], long = Math.hypot(a.x - b.x, a.y - b.y) || 1, n = Math.max(1, Math.round(long / 7)), nx = -(a.y - b.y) / long, ny = (a.x - b.x) / long;
    for (let k = 0; k < n; k++) {
      const u = k / n, x = mix(b.x, a.x, u), y = mix(b.y, a.y, u), s = mix(b.s, a.s, u), old = (time - mix(b.t, a.t, u)) / life, f = clamp((1 - old) * 1.8, 0, 1) * clamp(old * 12, 0, 1), w = wide * (.55 + .45 * Math.sin(s * .016)) * (1 - .5 * old);
      for (let q = 0; q < 5; q++) { const v = (k + q * .4 % 1) / n, edge = q === 0 || q === 4, o = (q / 4 - .5) * w; dot(mix(b.x, a.x, v) + nx * o, mix(b.y, a.y, v) + ny * o, (edge ? 4.6 : 3) * cam.zoom, 0, colours[q % colours.length], f * (edge ? 1 : .6)); }
      if ((i + k) % 3 === 0) dot(x, y, wide * 2.4, 0, colours[0], .2 * f);
    }
  }
}

const hug = { t: 9, n: 0, met: 0, x: 0, y: 0, r: 0, way: 0 };
function comes(dt) {
  const j = g.join, on = j && !j.met;
  ribbon(trails.friend, on ? pod[j.k] : null, [GOLD, WHITE, GOLDS[0], WHITE, GOLDS[2]], 34, 2.7); ribbon(trails.her, on ? g.d : null, [CYAN, WHITE, TEAL, WHITE, CYAN], 26, 2.7);
  if (hug.t > 6) return; hug.t += dt; hug.x += hug.way * 44 * dt; const u = soft(hug.t / 1.1), a = clamp((2.7 - hug.t) * 1.6, 0, 1) * clamp(hug.t * 5, 0, 1);
  if (a > 0) {
    const R = mix(620, hug.r, u); for (const [r, big] of [[R, 6], [R + 11, 3.4], [R - 10, 3]]) ring(hug.x, hug.y, r, 210, [GOLD, WHITE, GOLDS[2]], a, hug.t * .5 * eye.still, 0, big * cam.zoom);
    for (let i = 0; i < 40; i++) { const f = i / 40 * TAU; dot(hug.x + Math.cos(f) * R, hug.y + Math.sin(f) * R, 74, 0, GOLD, .3 * a); } dot(hug.x, hug.y, R * 1.9, 0, GOLD, .2 * a * u);
  }
  while (hug.met < hug.n - 1 && hug.t > greetAt(hug.met) - ROUND) {
    const i = hug.met++, o = pod[i]; if (!o) continue; o.glow = 1.6; const c = RGB[FRIENDS[i].colour]; burst(o.x, o.y, 44, 170, [GOLD, WHITE, c], 1.4, 3.4); sound.play(`pearl-${i + 1}`, { gain: .4 });
    for (let n = 0; n < 34; n++) { const v = .7 + .5 * Math.random(); bit(o.x + (Math.random() - .5) * 30, o.y + (Math.random() - .5) * 30, (hug.x - o.x) * v, (hug.y - o.y) * v, .8, 2.4 + 2.4 * Math.random(), n % 3 ? c : WHITE, { drag: .4 }); }      
  }
}

function thread() {
  const e = g.end, r = g.ring; if (!e || !e.lit) return; const fade = e.jump ? clamp(1 - (g.t - e.jump) * 1.2, 0, 1) : 1, at = r || thread.r; thread.r = at; if (fade <= 0) return;
  for (let k = 1; k <= Math.min(e.lit, 10) - 1; k++) {
    const a = pod[k === 9 ? 8 : k - 1], b = pod[k === 9 ? 0 : k]; if (!a || !b) continue; const grown = k === e.lit - 1 ? soft((g.t - e.at) / .9) : 1, long = Math.hypot(b.x - a.x, b.y - a.y), n = Math.round(long / 7);
    for (let i = 0; i <= n * grown; i++) { const u = i / n, x = mix(a.x, b.x, u), y = mix(a.y, b.y, u), q = Math.hypot(x - at.x, y - at.y) || 1, o = 34 * Math.sin(Math.PI * u) + 4 * Math.sin(i * 2.4 + time * 2 * eye.still), run = .55 + .45 * Math.sin(u * 9 - time * 5 * eye.still + k * 2); dot(x + (x - at.x) / q * o, y + (y - at.y) / q * o, (2.4 + 2 * run) * cam.zoom, 0, i % 4 ? GOLD : WHITE, fade * (.6 + .4 * run)); if (i % 6 === 0) dot(x + (x - at.x) / q * o, y + (y - at.y) / q * o, 44, 0, GOLD, .2 * fade); }
  }
  const w = pod[9]; if (e.lit > 9 && w) for (const s of [-1, 1]) {      
    const f = -TAU / 4 + s * .5, x0 = at.x + Math.cos(f) * at.rx, y0 = at.y + Math.sin(f) * at.ry - 20, x1 = w.x + s * 190, y1 = w.y + 105, grown = soft((g.t - e.at - .4) / .9), n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 0; i <= n * grown; i++) { const u = i / n, x = mix(x0, x1, u) + s * 26 * Math.sin(Math.PI * u), y = mix(y0, y1, u), run = .55 + .45 * Math.sin(u * 9 - time * 5 * eye.still); dot(x, y, (2.4 + 2 * run) * cam.zoom, 0, i % 4 ? GOLD : WHITE, fade * (.6 + .4 * run)); if (i % 6 === 0) dot(x, y, 44, 0, GOLD, .2 * fade); }
  }
}

const ease = new Ease(devicePixelRatio || 1); document.addEventListener('visibilitychange', () => ease.forget());
function resize() { W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, ease.most); gl.size(Math.round(W * d), Math.round(H * d), [W, H]); document.documentElement.style.setProperty('--u', U()); }
addEventListener('resize', resize); resize();


const sea = $('sea');
function press(x, y) {
  sound.wake(); const w = toWorld(x, y);
  const near = pod.map((p, i) => [Math.hypot(p.x - w.x, p.y - w.y) / (FRIENDS[i].size * FRIENDS[i].pod * .5), i]).filter(([d]) => d < 1).sort((a, b) => a[0] - b[0])[0];
  if (near && (g.phase === 'free' || asleep(g) || g.phase === 'quiet')) hello(near[1]);
  if (g.phase !== 'finale') sing(g) && react(g.events.splice(0));
}
function hello(i) { const p = pod[i]; p.glow = 1; burst(p.x, p.y, 40, 160, [GOLD, WHITE]); sound.say(`name-${FRIENDS[i].id}`, `fact-${FRIENDS[i].id}`); }
sea.addEventListener('pointerdown', (e) => { e.preventDefault(); const [x, y] = finger(e); if (screen === 'title') { wave = [x, y, 0, 1]; sound.wake(); return; } held = { id: e.pointerId, x, y }; try { sea.setPointerCapture(e.pointerId); } catch {  } press(x, y); });
sea.addEventListener('pointermove', (e) => { if (held && held.id === e.pointerId) [held.x, held.y] = finger(e); });
for (const n of ['pointerup', 'pointercancel']) sea.addEventListener(n, (e) => { if (held && held.id === e.pointerId) held = null; });
sea.addEventListener('contextmenu', (e) => e.preventDefault());
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (screen === 'play' || page)) return goHome();
  if (screen !== 'play') return;
  if (ARROWS[e.key]) { keysDown.add(e.key); e.preventDefault(); }
  if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) { sound.wake(); sing(g) && react(g.events.splice(0)); } }
});
addEventListener('keyup', (e) => keysDown.delete(e.key)); addEventListener('blur', () => { keysDown.clear(); held = null; });
const BUTTONS = ['home', 'set', 'sound', 'start', 'over', 'no', 'yes'], pressed = Object.fromEntries(BUTTONS.map((id) => [id, 0])), near = { ...pressed };
for (const id of Object.keys(pressed)) { const b = $(id), on = (v) => () => { b.dataset.near = v; }; b.dataset.near = ''; b.addEventListener('pointerenter', on('1')); b.addEventListener('pointerleave', on('')); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) b.dataset.near = '1'; }); b.addEventListener('blur', on('')); }
$('start').addEventListener('click', () => begin('start'));

function begin(id) {
  sound.wake(); pressed[id] = 1; sound.play('tap'); const r = ringAt(id); wave = [r.x + r.width / 2, r.y + r.height / 2, 0, 1];
  if (g.phase === 'free' && g.done >= 10) { again(); }
  if (ask.get('cheat') === 'finale') { g.done = 10; g.friend = null; g.phase = 'finale'; g.since = 0; g.lit = false; sound.say('voice-finale'); }
  screen = 'play'; document.body.dataset.screen = screen; since = 0; $('start').hidden = true; $('home').hidden = false; $('set').hidden = true; $(id).blur(); g.still = 5; if (g.phase !== 'finale') sound.say('hello');
}

function again() { saved = startOver(saved); save(); g = newSea({ seed: Date.now() % 9973 + 1, x: 500 }); pod.length = ways.length = bits.length = 0; flyers.length = opened.length = 0; number = null; for (const k in joined) delete joined[k]; home.x = clearX(g.d.x); cam.x = home.x; cam.y = home.y; }
function goHome() { if (page) return leaf('home', '', 'back'); if (g.phase === 'free') again(); pressed.home = 1; sound.play('back'); sound.hush(); screen = 'title'; document.body.dataset.screen = screen; since = 0; held = null; number = null; home.x = clearX(g.d.x); home.y = -430; $('start').hidden = $('set').hidden = false; $('home').hidden = true; }

function turn(to) { page = to; document.body.dataset.screen = to || screen; const on = { start: !to, set: !to, home: to, over: to === 'set', no: to === 'sure', yes: to === 'sure' }; for (const id in on) $(id).hidden = !on[id]; }

function leaf(id, to, name) { sound.wake(); pressed[id] = 1; sound.play(name); turn(to); $({ '': 'set', set: 'over', sure: 'no' }[to]).focus({ preventScroll: true }); }
$('set').addEventListener('click', () => leaf('set', 'set', 'tap'));
$('over').addEventListener('click', () => leaf('over', 'sure', 'tap'));
$('no').addEventListener('click', () => leaf('no', 'set', 'back'));
$('yes').addEventListener('click', () => { again(); begin('yes'); page = ''; for (const id of ['no', 'yes']) $(id).hidden = true; });
$('home').addEventListener('click', goHome);
$('sound').setAttribute('aria-pressed', String(saved.sound));
$('sound').addEventListener('click', () => { saved.sound = !saved.sound; save(); sound.wake(); sound.turn(saved.sound); pressed.sound = 1; $('sound').setAttribute('aria-pressed', String(saved.sound)); });


function react(events) {
  const told = (t) => { $('told').textContent = t; };
  for (const e of events) {
    if (e.kind === 'song') sound.play(`song-${1 + Math.floor(Math.random() * 3)}`);
    else if (e.kind === 'flip') { sound.play('flip'); burst(g.d.x, g.d.y, 34, 190, [CYAN, WHITE]); }
    else if (e.kind === 'echo') { if (!e.quiet) sound.play('echo', { gain: .8 }); burst(g.d.x, g.d.y, 26, 120, GOLD); }
    else if (e.kind === 'hum') { if (e.first && g.phase === 'count') sound.say(`ask-${g.who.id}`); }      
    else if (e.kind === 'leap') { sound.play('leap'); spray(e.x, e.v, true); }
    else if (e.kind === 'splash') { sound.play('splash'); spray(e.x, e.v, false); }
    else if (e.kind === 'gather') { sound.play('gather'); sound.say(`name-${e.id}`); told(e.id); }
    else if (e.kind === 'ask') { number = { n: e.n, t: 0, ask: true, from: toScreen(g.friend.x, g.friend.y) }; sound.say(`ask-${e.id}`); told(`${e.n} ${e.colour}`); }
    else if (e.kind === 'take') { burst(e.x, e.y, 30, 170, [WHITE, RGB[g.who.colour]]); }
    else if (e.kind === 'count') { const [x, y] = toScreen(g.d.x, g.d.y); flyers.push({ x, y, i: e.n - 1, t: 0, c: RGB[e.colour] }); number = { n: e.n, t: 0, from: [x, y] }; sound.play(`pearl-${e.n}`); sound.say(`count-${e.n}`); told(String(e.n)); }
    else if (e.kind === 'other') { sound.play('bounce'); sound.say(`colour-${e.colour}`); burst(e.x, e.y, 14, 110, RGB[e.colour]); }
    else if (e.kind === 'awake') { saved.done = Math.max(saved.done, g.done + 1); save(); }
    else if (e.kind === 'filled') { sound.play('awake'); const big = g.who.size; for (let i = 0; i < 3; i++) burst(e.x + (i - 1) * big * .25, e.y, 90, 220 + big * .5, [GOLD, WHITE, RGB[g.who.colour], CYAN], 2.4, 2.8); g.rings.push({ x: e.x, y: e.y, r: 0, own: false }); }
    else if (e.kind === 'join') { if (g.phase !== 'finale') sound.say(`join-${e.id}`, `fact-${e.id}`); told(e.id); }      
    else if (e.kind === 'joined') { const j = g.join, { rx, ry } = j.body; Object.assign(hug, { t: 0, n: e.n, met: 0, x: j.x, y: j.y, way: j.way, r: Math.max(185, rx + 60, j.gap + ry + 55) }); burst(j.x, j.y, 90, 260, [GOLD, WHITE], 1.8, 3.2); }
    else if (e.kind === 'finale') sound.say('join-whale', 'fact-whale', 'voice-finale');
    else if (e.kind === 'muster') sound.say('finale-count');
    else if (e.kind === 'friend') { const p = pod[e.n - 1]; if (p) p.glow = 1.4; burst(e.x, e.y, 60, 210, [GOLD, WHITE, RGB[FRIENDS[e.n - 1].colour]], 1.8, 2.8); number = { n: e.n, t: 0, from: toScreen(e.x, e.y), sea: { x: g.ring.x, y: g.ring.y + 215 } }; sound.play(`pearl-${e.n}`); sound.say(`count-${e.n}`); told(String(e.n)); }
    else if (e.kind === 'whole') { sound.play('finale'); for (const p of pod) { p.glow = 1.6; burst(p.x, p.y, 50, 260, [GOLD, WHITE, CYAN], 2.4, 2.8); } for (let i = 0; i < 3; i++) g.rings.push({ x: e.x, y: e.y, r: -260 * i, own: false }); }
    else if (e.kind === 'jump') sound.say('finale-jump', 'fact-dolphin');
    else if (e.kind === 'stone') { sound.play(`pearl-${e.note}`); burst(e.x, e.y, 90, 230, [WHITE, CYAN, STONE[e.i % 3], CYAN], 2, 2.6); saved.stones = [...g.stones]; save(); }
    else if (e.kind === 'chime') { if (!e.quiet) sound.play(`pearl-${e.note}`, { gain: .55 }); burst(e.x, e.y, 22, 110, [WHITE, STONE[e.i % 3]]); }
    else if (e.kind === 'bloom') { sound.play('bloom'); g.rings.push({ x: e.x, y: e.y, r: 0, own: false }); for (let i = 0; i < 6; i++) burst(cam.x + (i - 2.5) * eye.half[0] * .36, cam.y + Math.sin(i * 2.3) * eye.half[1] * .5, 60, 190, [CYAN, TEAL, VIOLET, WHITE], 3, 2.6); }
    else if (e.kind === 'find') { sound.play(`find-${e.find}`); burst(e.x, e.y, 110, 240, [WHITE, TINT[e.find], TINT[e.find], CYAN], 2.2, 2.6); if (e.fresh) joined[e.i] = { x: e.x, y: e.y }; saved.found = [...g.found]; save(); }
    else if (e.kind === 'again') { if (!e.quiet) sound.play('find-again'); burst(e.x, e.y, 40, 150, [WHITE, TINT[FINDS[e.i].kind]]); shook[e.i] = time; }
    else if (e.kind === 'hoop') { sound.play(`hoop-${1 + (e.n - 1) % 5}${takes.next()}`); for (let i = 0; i < 46; i++) { const f = Math.random() * TAU, c = Math.cos(e.a), s = Math.sin(e.a), q = .75 + .4 * Math.random(), u = Math.cos(f) * 24 * q, w = Math.sin(f) * HOOP * q, v = .4 + 1.3 * Math.random(); bit(e.x + u * c - w * s, e.y + u * s + w * c, (u * 3 * c - w * s) * v, (u * 3 * s + w * c) * v + 30, .7 + .9 * Math.random(), 1.6 + 1.6 * Math.random(), [CYAN, WHITE, TEAL][i % 3], { fall: -60, drag: 1.2 }); } }
    else if (e.kind === 'row') { sound.play('hoop-row'); g.rings.push({ x: e.x, y: e.y, r: 0, own: false }); burst(e.x, e.y, 130, 300, [CYAN, WHITE, TEAL, VIOLET], 2, 2.6); }
    else if (e.kind === 'ride') { sound.play('ride'); burst(e.x, e.y, 40, 200, [WHITE, CYAN, TEAL]); }
  }
}


const bubbled = (p, r) => { if (!cue.at || cue.show < .02 || !cue.to) return 1; const [x, y] = toScreen(p.x, p.y); return 1 - .88 * cue.show * clamp((74 * U() + r - Math.hypot(x - cue.at.x, y - cue.at.y)) / 30, 0, 1); };

function clear(p, f) { const [x, y] = toScreen(p.x, p.y), high = f.size * f.pod * f.body[1] / 2 / eye.half[1] * H / 2, under = number && !number.sea ? clamp((170 * U() - Math.hypot(x - numberX(), y - numberY())) / 50, 0, 1) : 0; return f.size > 500 ? 1 : bubbled(p, high * .7) * (1 - under); }

const turned = (yaw) => { const u = yaw / Math.PI * 2 - 1; return (1 + Math.sign(u) * Math.sqrt(Math.abs(u))) * Math.PI / 2; };
function pods(dt) {      
  pod.length = Math.min(pod.length, g.done);
  for (let i = 0; i < g.done; i++) {
    const at = g.pod[i], f = FRIENDS[i]; if (!at) continue; let p = pod[i];
    if (!p) p = pod[i] = { x: at.x, y: at.y, yaw: 0, pitch: 0, glow: 0, size: at.new || g.join?.k === i ? 1 : f.pod, beat: i * 1.7 };
    const y0 = p.y, vx = (at.x - p.x) / dt, vy = (at.y - p.y) / dt, v = Math.hypot(vx, vy); p.x = at.x; p.y = at.y;
    p.yaw = (1 - (at.turn ?? 1)) / 2 * Math.PI;      
    p.pitch = at.tilt || 0; p.size = mix(p.size, f.pod, 1 - Math.exp(-dt * .8)); p.glow *= Math.exp(-dt * .9); p.beat += dt * (1.9 * Math.max(eye.still, .3) + Math.min(4.5, v / 95)) * (f.size > 500 ? .5 : 1);
    if (y0 < 0 !== p.y < 0 && v > 90 && f.size > 100) spray(p.x, Math.min(700, v) * (f.size > 500 ? 1.1 : .7), p.y > 0);
  }
}


const STONE = [CYAN, VIOLET, hex('#ff8fd0')];
function stones() {
  STONES.forEach((s, i) => {
    const x = nearWay(s.x, cam.x), up = s.hangs ? -1 : 1; if (Math.abs(x - cam.x) > eye.half[0] + 120 || Math.abs(s.y - cam.y) > eye.half[1] + 120) return;
    const lit = g.stones.has(i), c = STONE[i % 3], a = lit ? 1 : .42 + .12 * Math.sin(time * .9 + i) * eye.still, breath = 1 + .06 * Math.sin(time * 1.4 + i * 2) * eye.still;
    dot(x, s.y + up * 14, (lit ? 190 : 105) * breath, 0, c, lit ? .40 : .20); if (lit) dot(x, s.y + up * 20, 62 * breath, 0, WHITE, .42);
    for (const [dx, h, w, lean] of GEMS) {      
      const p = (sx, u) => [x + dx + sx * w + lean * u * h, s.y + up * (u * h - 34)], tip = p(.1, 1); dot(...tip, lit ? 15 : 8, 0, WHITE, a * .8);
      for (const [q, e] of [[p(-1, .1), p(-1, .66)], [p(-.15, .1), p(-.15, .72)], [p(1, .1), p(1, .62)], [p(-1, .66), tip], [p(1, .62), tip], [p(-.15, .72), tip], [p(-1, .66), p(-.15, .72)], [p(-.15, .72), p(1, .62)]]) { const n = Math.max(2, Math.round(Math.hypot(e[0] - q[0], e[1] - q[1]) / 3)); for (let j = 0; j < n; j++) dot(q[0] + (e[0] - q[0]) * j / n, q[1] + (e[1] - q[1]) * j / n, 1.7, 0, lit || j % 3 === 0 ? WHITE : c, a * .8); }
    }
  });
}

const opened = [], shook = {}, joined = {};

const inSea = (x, y, s = 1, a = 1, turn = 0, z = 1) => { const c = Math.cos(turn), q = Math.sin(turn); return (px, py, size, colour, alpha) => dot(x + (px * c - py * q) * s, y + (px * q + py * c) * s, size * (size > 12 ? s : z), 0, colour, alpha * a); };
function secrets(dt) {
  const fine = Math.max(1, cam.zoom * .85), hush = g.phase === 'gather' || g.phase === 'count' || g.phase === 'joy' || g.join ? .3 : g.phase === 'finale' ? 0 : 1; secrets.lit = mix(secrets.lit ?? 1, screen === 'play' ? hush : 0, 1 - Math.exp(-dt * 2)); if (secrets.lit < .01) return;
  FINDS.forEach((f, i) => {
    const found = g.open.has(i); opened[i] = opened[i] === undefined ? +found : mix(opened[i], +found, 1 - Math.exp(-dt * 1.6)); const { x, y } = homeOf(f, cam.x); if (Math.abs(x - cam.x) > eye.half[0] + 110 || Math.abs(y - cam.y) > eye.half[1] + 200) return;
    const k = opened[i], hop = shook[i] === undefined ? 0 : Math.sin((time - shook[i]) * 7) * Math.exp(-(time - shook[i]) * 1.8) * eye.still, breath = .72 + .14 * Math.sin(time * 1.3 + i) * eye.still, size = 1 + .05 * Math.sin(time * 1.3 + i) * eye.still * (1 - k) + .16 * hop;
    { const c = TINT[f.kind], a = secrets.lit; dot(x, y, 230 * size, 0, c, (.2 + .2 * k) * a); if (k > .05) dot(x, y, 80, 0, WHITE, .22 * k * a); }
    SHAPES[f.kind](inSea(x, y, size * (f.kind === 'drawing' ? 1 : 1.25), mix(breath, 1, k) * secrets.lit, 0, fine * 1.75), k, calmly + i);
    if (f.of && k > .02 && beasts[f.of]) painted.push({ id: f.of, x, y, k: k * secrets.lit, hop });
    if (!found && open_()) target(x, y + (f.y < floorAt(f.x) + 110 ? 20 : 0), 100, TINT[f.kind], .7 * secrets.lit, 1.3);
  });
  HOOPS.forEach((h, i) => { const x = nearWay(h.x, cam.x); if (Math.abs(x - cam.x) > eye.half[0] + 90 || Math.abs(h.y - cam.y) > eye.half[1] + 90) return; const gone = g.t - (g.popped[i] ?? -99), go = gone < .5 ? gone / .5 : gone < 6 ? 1 : clamp(7 - gone, 0, 1); if (go < 1) hoop(inSea(x, h.y, gone < .5 ? 1 : 1 - go * .4, .85 * secrets.lit, h.a, fine), HOOP, calmly + i, go); });
}
const painted = [], open_ = () => asleep(g) || g.phase === 'free' || g.phase === 'quiet';

function minnows(dt) {
  if (screen !== 'play') return; let n = 0; const all = [];
  for (const i of g.found) {
    const back = g.trail[Math.min(g.trail.length - 1, 11 + n % 7)], f = calmly * (.7 + .06 * (n % 5)) + n * 2.39996, r = 40 + 20 * (n % 5), to = { x: back.x + Math.cos(f) * r, y: Math.min(g.d.air || back.y > -20 ? 1e9 : -14, back.y + Math.sin(f) * r) }, p = joined[i] ||= { ...to }; n++; p.i = i; p.ox = p.x; p.oy = p.y; all.push(p);
    const q = 1 - Math.exp(-dt * 3.4); p.x += (to.x - p.x) * q; p.y += (to.y - p.y) * q;
  }
  spread(all, 56); n = 0;
  for (const p of all) {
    if (!g.d.air) p.y = Math.min(p.y, Math.max(-14, p.oy)); n++; const vx = (p.x - p.ox) / dt, vy = (p.y - p.oy) / dt; p.vx = mix(p.vx || 0, vx, .15); p.vy = mix(p.vy || 0, vy, .15);
    const seen = bubbled(p, 14), left = p.vx < 0, a = Math.atan2(p.vy, Math.max(30, Math.abs(p.vx))) * .8; minnow((x, y, ...rest) => inSea(p.x, p.y, 1.45, seen, left ? -a : a, 1.4)(left ? -x : x, y, ...rest), TINT[FINDS[p.i].kind], time * 9 * eye.still + n);
  }
}
function rivers() {
  if (flow < .01) return;
  for (const r of RIDES) {
    const mid = nearWay(r.x, cam.x); if (Math.abs(mid - cam.x) > RIDE + eye.half[0]) continue;
    for (let i = 0; i < 1150; i++) {
      const h = Math.sin(i * 12.9898) * 43758.5453 % 1, q = Math.sin(i * 78.233) * 43758.5453 % 1, u = (i * .618034 + time * eye.still * PULL * (.85 + .3 * Math.abs(q)) / (RIDE * 2)) % 1, x = mid - RIDE + u * RIDE * 2; if (Math.abs(x - cam.x) > eye.half[0] + 20) continue;
      const at = riverAt(x); if (!at) continue; const off = h * Math.abs(h) * 84 + 9 * Math.sin(time * eye.still * 1.6 + x * .012 + i % 5), big = i % 23 === 0;
      dot(x, at.y + off, big ? 17 : 2 + 2.6 * Math.abs(q), 0, i % 9 === 0 ? WHITE : i % 4 === 0 ? TEAL : i % 7 === 0 ? VIOLET : CYAN, flow * at.much * (big ? .22 : 1 - Math.abs(h) * .5));
    }
  }
}


const cue = { to: null, way: null, next: 0, show: 0, run: 0, steered: 0, rest: 0, hand: 0, at: null, off: 0, beat: 0, tint: GOLD };

function target(x, y, r, c, a, big = 1) {
  const u = eye.still ? cue.beat % 1 : .7, n = 44, R = r * (1.75 - .75 * u);
  for (let i = 0; i < n; i++) { const f = i / n * TAU + u; dot(x + Math.cos(f) * R, y + Math.sin(f) * R, 2.6 * big * cam.zoom, 0, i % 3 ? c : WHITE, a * Math.sin(Math.PI * u)); }
}
function cues(dt) {
  const to = screen === 'play' ? aim(g) : null, busy = !!held || keysDown.size > 0; cue.run += dt * 120 * eye.still; cue.beat += dt / 1.5;
  if (screen !== 'play') cue.steered = cue.rest = 0; else if (to && busy) { cue.steered += dt; cue.rest = 0; } else if (to) cue.rest += dt;
  if ((cue.next -= dt) <= 0 || !to || !cue.to || to.kind !== cue.to.kind) { cue.next = .2; cue.way = to && route(g.d, to); }
  if (to) { cue.to = to; cue.tint = to.kind === 'light' ? RGB[to.colour] : to.kind === 'find' ? TINT[to.find] : GOLD; }
  const idle = cue.steered < 1.2 || cue.rest > 6;      
  cue.show = mix(cue.show, to && (to.kind !== 'leap' || idle) ? 1 : 0, 1 - Math.exp(-dt * 3)); cue.hand = mix(cue.hand, to && !busy && idle && since > 1.5 && !(g.phase === 'free' && g.since < 7 && g.t > g.since + 1) ? 1 : 0, 1 - Math.exp(-dt * 5));
  if (!to || cue.show < .02) return;
  if (cue.way) {
    cue.way[0] = { x: g.d.x, y: g.d.y }; cue.way[cue.way.length - 1] = { x: to.x, y: to.y };
    for (const p of arrows(cue.way, cue.run)) {
      const [sx, sy] = toScreen(p.x, p.y); p.fade *= clamp((Math.min(sx, W - sx) - 14) / 26, 0, 1);      
      if (cue.at) p.fade *= clamp((Math.hypot(sx - cue.at.x, sy - cue.at.y) - 68 * U()) / 24, 0, 1);      
      const c = Math.cos(p.a), s = Math.sin(p.a), a = p.fade * cue.show, z = Math.max(1, cam.zoom * .85); dot(p.x, p.y, 62 * z, 0, cue.tint, .22 * a);
      for (const back of [0, 6, 12]) for (const side of [-1, 1]) for (let i = 0; i < 11; i++) { const u = i / 10, x = (18 - 25 * u - back) * z, y = side * 23 * u * z; dot(p.x + c * x - s * y, p.y + s * x + c * y, 4.4 * z, 0, back ? cue.tint : WHITE, a); }
    }
  }
  if (to.kind === 'friend') target(to.x, to.y, Math.max(room(g.who).rx, room(g.who).ry) + 46, GOLD, .9 * cue.show, 1.3);
  if (g.phase === 'count') for (const p of g.pearls) if (p.wanted && !p.taken) target(p.x, p.y, 38, RGB[p.colour], .95 * cue.show);
  if (asleep(g) || g.phase === 'free') STONES.forEach((s, i) => { const x = nearWay(s.x, cam.x); if (!g.stones.has(i) && Math.abs(x - cam.x) < eye.half[0] + 90) target(x, s.y + (s.hangs ? -20 : 20), 74, STONE[i % 3], .6 * cue.show); });
}

function signs() {
  const to = cue.to; if (!to || screen !== 'play' || cue.show < .02) return;
  const u = U(), r = 42 * u, under = ringAt('home').bottom + 12 + r, rim = r * 1.06 + 28 * u, box = [rim, under, W - rim, H - rim], [x, y] = toScreen(to.x, to.y), [hx, hy] = toScreen(g.d.x, g.d.y);
  const row = Math.min(x, W - x) < 80;      
  const at = cue.at = to.kind === 'leap' ? null : edge({ x, y }, { x: hx, y: hy }, box, [12, row ? under - r : 20, W - 12, H - 12 + (to.kind === 'find' ? 50 * H / 2 / eye.half[1] : 0)]);      
  if (at) { cue.off = mix(cue.off, aside(at, body(g.d).map((p) => { const [x, y] = toScreen(p.x, p.y); return { x, y }; }), r + 24 * u, box), .1); at.y += cue.off; }
  if (at) {
    const a = cue.show, w = toWorld(at.x, at.y), q = 1 + .06 * Math.sin(time * 3.4) * eye.still, R0 = r * q;
    used = 0; dot(at.x, at.y, r * 1.8, 0, WHITE, .95 * a); gl.drawLoose(buf, used, true, true); used = 0;
    if (to.kind === 'friend' && beasts[to.id]) gl.drawBeast(beasts[to.id], { x: w.x, y: w.y, scale: r * .74 * eye.half[1] * 2 / H, tilt: .3, beat: time * 2, lit: 1.6, alpha: a, size: .55, most: 2200 });
    if (to.kind === 'find') SHAPES[to.find]((px, py, size, c, alpha) => dot(at.x + px * r / 105, at.y - (py - (FINDS[to.i].y < floorAt(FINDS[to.i].x) + 110 ? 22 : 0)) * r / 105, size > 12 ? size * r / 105 : size * .8, 0, c, alpha * a), .55, time * eye.still);
    if (to.kind === 'light') pearl(at.x, at.y, r * .42, cue.tint, a, time * .7 * eye.still, 1.2, 46);
    if (to.kind === 'stone') for (const [dx, h, wide, lean] of GEMS) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const v = i / 11, k = r / 92; dot(at.x + (dx + s * wide * (v < .66 ? 1 : (1 - v) / .34) + lean * v * h) * k, at.y + (46 - v * h) * k, 3.6, 0, i % 3 ? STONE[to.i % 3] : WHITE, a); }
    for (const [w, big] of [[0, 3], [3.5, 2.2]]) ring(at.x, at.y, R0 + w * u, 96, [cue.tint, WHITE, cue.tint], a, 0, 0, big * u);
    for (const n of [0, 4, 8]) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const v = i / 8, R = R0 + (19 - n - 11 * v) * u, f = at.a + s * v * .36; dot(at.x + Math.cos(f) * R, at.y + Math.sin(f) * R, 3.6 * u, 0, n ? cue.tint : WHITE, a); }
    gl.drawLoose(buf, used, true);
  }
  if (cue.hand > .02) {      
    const next = cue.way?.[1] || to, there = toScreen(next.x, next.y), [nx, ny] = at && cue.way?.length < 3 ? [at.x, at.y + r + 6 * u] : there, far = Math.hypot(nx - hx, ny - hy) || 1, t = eye.still ? cue.rest % 3.2 / 3.2 : .5, v = clamp((t - .2) / .5, 0, 1), k = v * v * (3 - 2 * v);
    const a = cue.hand * clamp(t * 8, 0, 1) * clamp((1 - t) * 6, 0, 1), down = t > .14 && t < .8, reach = Math.min(far, 165 * H / 2 / eye.half[1] + 90 * k * u);
    const X = clamp(hx + (nx - hx) / far * reach, 50, W - 60), Y0 = clamp(hy + (ny - hy) / far * reach, box[1] - r, H - 110 * u), Y = at && Math.abs(X - at.x) < r + 30 * u && Math.abs(Y0 - at.y) < r + 6 * u ? Math.min(H - 60 * u, at.y + r + 8 * u) : Y0, s = (down ? .92 : 1.04) * .8 * u;
    used = 0; dot(X + 12 * s, Y + 56 * s, 80 * s, 0, WHITE, .75 * a); gl.drawLoose(buf, used, true, true); used = 0;
    if (down) { const p = eye.still ? (t - .14) * 3.2 % .8 / .8 : .4; ring(X, Y, (12 + 34 * p) * u, 40, [GOLD, WHITE], a * (1 - p), 0, 0, 2.2 * u); dot(X, Y, 26 * u, 0, GOLD, .5 * a); gl.drawLoose(buf, used, true); }
    gl.drawWord(HAND, { x: X, y: Y, scale: s, alpha: a, colours: [WHITE, GOLDS[0], WHITE] });
  }
}

function input() {
  if (screen === 'title') { const a = calmly * .62; return W > H ? { x: home.x - eye.half[0] * .76 + Math.cos(a) * 28, y: home.y - 78 + Math.sin(a) * 72, fast: .72 } : { x: home.x + Math.cos(a) * eye.half[0] * .5, y: home.y - 124 + Math.sin(a) * 12, fast: .72 }; }
  if (held) return toWorld(held.x, held.y);
  if (keysDown.size) { let x = 0, y = 0; for (const n of keysDown) { x += ARROWS[n][0]; y += ARROWS[n][1]; } if (x || y) return { x: g.d.x + x * 300, y: g.d.y + y * 300 }; }
  return null;
}

function frame(dt) {
  time += dt; since += dt; eye.still = calm.matches ? 0 : 1; calmly += dt * eye.still;      
  g.idle = screen === 'title'; if (g.idle) g.still = 0;
  awake.forEach((v, i) => { awake[i] = mix(v, lightOf(g, i), 1 - Math.exp(-dt * .8)); });
  g.unmade = !!g.who && !beasts[g.who.id]; step(g, input(), dt); react(g.events); pods(dt); if (posed) Object.assign(g.d, { x: home.x - 262, y: home.y - 194, vx: -150, vy: 14, a: Math.PI - .09, turn: 0, air: false, flip: 0 });
  const d = g.d, v = Math.hypot(d.vx, d.vy);

  
  const far = W / H < .8 ? 940 : W / H < 1.2 ? 840 : 760, tall = W / H < .8 ? 860 : W / H < 1.2 ? 640 : 510, back = far / tall, lean = W < H ? 1 : .75, big = g.who && g.friend && !asleep(g) ? Math.max((g.who.n > 5 ? 1.22 : 1.06) * mix(1, back, .7), Math.max(g.who.size * 1.3, Math.min(Math.max(g.who.size * 1.9, 820), Math.abs(d.x - g.friend.x) + room(g.who).rx + 92 + NOSE)) / (tall * W / H), g.who.size > 500 ? clamp((d.y - g.friend.y + room(g.who).ry + 60) / (1 + UP) * 2 / tall, 0, 2.3) : 0) : 1 + g.done * .03 * back, wide = tall * W / H / 2, want = screen === 'title' ? 1 : g.join ? Math.max(g.join.half.x / wide, g.join.half.y * 2 / tall) : g.ring ? Math.max(1440 / tall, 500 / wide) : g.phase === 'finale' ? (1 + (g.end?.jump && g.t > g.end.jump + 3 ? .88 : .7) * lean) * back : g.phase === 'free' ? (1 + .3 * lean) * back : big;
  cam.zoom = mix(cam.zoom, want, 1 - Math.exp(-dt * 1.1)); eye.half = [tall * cam.zoom / 2 * W / H, tall * cam.zoom / 2];
  let tx, ty; if (screen === 'title') { tx = home.x; ty = home.y - tall * .02; } else { tx = d.x + clamp(d.vx * .32, -110, 110); ty = d.y + clamp(d.vy * .22, -70, 90); if (g.friend && (g.phase === 'gather' || g.phase === 'joy')) { tx = mix(tx, g.friend.x, .85); ty = mix(ty, g.friend.y, .7); } if (g.join) { tx = g.join.x; ty = Math.min(g.join.y + g.join.mid, 110 - eye.half[1]); } if (g.ring) { tx = g.ring.x; ty = g.ring.y - 185; } else if (g.phase === 'finale') { const w = g.pod[9], own = g.end?.jump && w ? clamp((g.t - g.end.jump - 3) / 2, 0, 1) : 0; tx = mix(tx - eye.half[0] * .3, own ? clamp(w.x + 60, d.x - eye.half[0] + 130, d.x + eye.half[0] - 130) + d.vx * .42 : 0, own);      
    ty = clamp(ty, Math.min(-330, d.y + eye.half[1] * .35), 130); } if (g.phase === 'free') { tx = d.x - eye.half[0] * .16 * Math.sign(d.vx || 1); ty -= 150; } }
  if (g.friend && !asleep(g)) {      
    const { rx, ry } = room(g.who), [w, h] = eye.half; if (g.phase === 'joy') ty += h * .16;
    const top = number && (number.ask || g.phase === 'joy') ? 1 - 2 * (numberY() + 80 * U()) / H : .8;      
    ty = clamp(ty, g.friend.y + ry + 96 - h * top, g.friend.y - ry - 96 + h); if (g.phase === 'joy') tx = clamp(tx, g.friend.x - Math.max(0, w - rx - 92), g.friend.x + Math.max(0, w - rx - 92)); else { ty = clamp(ty, d.y - h * UP, d.y + h - 90); tx = beside(tx, d.x, g.friend.x, rx + 92, w); }      
  }
  ty = Math.max(ty, floorAt(cam.x) - 70 + eye.half[1]); const q = 1 - Math.exp(-dt * (g.phase === 'finale' ? 2.2 : 3)); cam.x = mix(cam.x, tx, q); cam.y = mix(cam.y, ty, q);

  
  const face = Math.cos(d.a) < (roll.left ? .16 : -.16); roll.left = face; roll.at = mix(roll.at, face ? Math.PI : 0, 1 - Math.exp(-dt * 6)); roll.bend = mix(roll.bend || 0, clamp(-(d.turn || 0) * .085, -.2, .2), 1 - Math.exp(-dt * 7));
  roll.beat += dt * (d.air ? 5 : 2.3 * Math.max(eye.still, .3) + Math.min(1, v / 420) * 6.5); const spin = d.flip ? (3 * d.flip ** 2 - 2 * d.flip ** 3) * TAU * (face ? 1 : -1) : 0;

  
  if (!ways.length || Math.hypot(ways[0].x - d.x, ways[0].y - d.y) > 62) { ways.unshift({ x: d.x, y: d.y, s: 1 }); ways.length = Math.min(ways.length, WAYS); } for (const w of ways) w.s *= Math.exp(-dt * .42);
  if (v > 60 && !d.air && !posed) for (let i = 0; i < 5; i++) if (Math.random() < v / 480 * dt * 60) bit(d.x - Math.cos(d.a) * 112 + (Math.random() - .5) * 26, d.y - Math.sin(d.a) * 112 + (Math.random() - .5) * 26, -d.vx * .08 + (Math.random() - .5) * 26, -d.vy * .08 + (Math.random() - .5) * 26, 2.6, 1.3 + Math.random() ** 2 * 2.4, [CYAN, BLUE, CYAN, VIOLET, TEAL][Math.floor(Math.random() * 5)], { drag: .9, bright: .85 });
  for (const e of g.echoes) for (let i = 0; i < 4; i++) bit(e.x + (Math.random() - .5) * 34, e.y + (Math.random() - .5) * 34, (Math.random() - .5) * 18, (Math.random() - .5) * 18, 3.6, 1.8 + Math.random() * 2, i ? GOLD : WHITE, { drag: .5 });

  const rings = new Float32Array(RINGS * 4); g.rings.slice(-RINGS).forEach((r, i) => rings.set([r.x, r.y, r.r, Math.max(0, 1 - r.r / 1900) ** 1.3 * (r.own ? 1 : .8)], i * 4));
  const near3 = new Float32Array(WAYS * 3); ways.forEach((w, i) => near3.set([w.x, w.y, w.s], i * 3));
  flow = mix(flow, screen === 'title' ? 0 : 1, 1 - Math.exp(-dt * 2)); gl.frame({ cam: [cam.x, cam.y], half: eye.half, flow, time: calmly, still: eye.still, rings, ways: near3, base: floorAt(cam.x) + 540 });
  const seenFar = landsIn(.34), seenNear = landsIn(.82), her = [d.x, d.y, 1];
  gl.sea([d.x, d.y, d.air ? .3 : 1, 0], moonlit, seenFar.map(({ l, i }) => ({ p: l.form, awake: awake[i] }))); for (const { l, i } of seenFar) gl.drawDust(l.far, her, awake[i]); if (water) gl.drawDust(water.behind, her); for (const { l, i } of seenNear) gl.drawDust(l.near, her, awake[i]);

  
  if (cam.y + eye.half[1] > 60) for (let i = 0; i < g.done; i++) { const x = cam.x + ((i % 5) - 2) * Math.min(230, eye.half[0] * .43) + 30 * Math.sin(i * 2.2), y = 215 + (i % 2) * 74 + (i > 4 ? 190 : 0); const far = W < 600 ? cam.zoom : 1, sy = H / 2 - (y * far - cam.y) / eye.half[1] * H / 2, seen = clamp((sy - 100) / 40, 0, 1); if (seen > 0) gl.drawBeast(beasts[FRIENDS[i].id], { x, y: y * far, scale: 40 * far, tilt: .25, angle: .06 * Math.sin(time * .2 + i) * eye.still, beat: 0, much: 0, star: 1, tint: .45, alpha: .85 * seen, size: .8, most: 420 }); }

  const s = 1500, sx = cam.x + (((calmly * 16 - cam.x * .5) % s + s) % s) - s / 2; gl.drawBeast(beasts.shoal, { x: sx, y: -340 + 60 * Math.sin(calmly * .13), scale: 130, beat: calmly * 1.4, much: 1, lit: .55, alpha: .7, size: .8, push: [d.x, d.y, 90] });
  const away = 1 - Math.max(leaves.set, leaves.sure);      
  const show = (screen === 'title' ? clamp(since / 1.6 + (time < 2 ? 1 : 0), 0, 1) : page || leaves.sure > .01 ? 0 : 1 - clamp(since / 1.1, 0, 1)) * away;
  if (show > .01) { const wide = W > H, s = posed ? 236 : wide ? Math.min(eye.half[0] * .5, 205) : Math.min(eye.half[0] * .82, 260);      
    gl.drawBeast(beasts.whale, { x: home.x + (posed ? -168 : wide ? 128 : 0) + 14 * Math.sin(calmly * .21), y: home.y + (wide ? -40 : 62) + 9 * Math.sin(time * .5) * eye.still, scale: s, yaw: Math.PI, angle: .05 * Math.sin(time * .3) * eye.still, tilt: .16, solid: .16 * show, beat: time * 1.1 * eye.still, lit: 1.12, alpha: show, size: 1.05 }); }
  for (let i = g.done - 1; i >= 0 && screen !== 'title'; i--) { const p = pod[i], f = FRIENDS[i]; if (!p || Math.abs(p.x - cam.x) > eye.half[0] + f.size) continue; const yaw = turned(p.yaw), q = p.pitch * Math.cos(yaw), m = (f.mid || 0) * f.size / 2 * p.size * Math.cos(yaw); gl.drawBeast(beasts[f.id], { x: p.x - m * Math.cos(q), y: p.y - m * Math.sin(q), scale: f.size / 2 * p.size, yaw, angle: q, tilt: .3, solid: f.size > 500 ? .16 : 0, beat: p.beat, lit: (f.size > 500 ? 1.1 : .9) + p.glow * 1.3, alpha: clear(p, f), size: f.size > 500 ? 1.35 : .9, part: f.size > 500 ? 1 : .7 }); }
  if (g.friend && screen !== 'title') {
    const f = g.who, seek = asleep(g), G = seek ? 0 : g.phase === 'gather' ? clamp(g.since / 2.2, 0, 1) : 1, joy = g.phase === 'joy' ? Math.exp(-g.since * .7) : 0, hop = g.phase === 'joy' ? Math.abs(Math.sin(g.since * 2.6)) * 34 * Math.exp(-g.since * .5) : 0;
    const yaw = turned(g.friend.yaw || 0);
    gl.drawBeast(beasts[f.id], { x: g.friend.x - (f.mid || 0) * f.size / 2 * Math.cos(yaw), y: g.friend.y + hop, scale: f.size / 2, yaw, tilt: .3, solid: f.size > 500 ? .36 : 0, beat: time * (f.size > 500 ? 1.2 : 2.4), gather: G, lit: seek ? .34 + .08 * Math.sin(time * 1.2) * eye.still : mix(f.size > 500 ? .8 : .5, f.size > 500 ? 1.15 : 1, g.phase === 'joy' ? 1 : g.counted / f.n) + joy * 1.4, size: f.size > 500 ? 1.4 : 1, loose: f.size > 500 ? [620, -330] : [f.size * .62, f.size * .5] });
  }
  gl.drawBeast(beasts.dolphin, { x: d.x, y: d.y, scale: posed ? 96 : 118, angle: d.a + spin, roll: roll.at, tilt: .3, bend: roll.bend * Math.cos(roll.at) * (face ? -1 : 1), beat: roll.beat, alpha: away, much: d.air ? .5 : .45 + Math.min(.75, v / 480), lit: 1.05 });

  
  used = 0; painted.length = 0; stones(); secrets(dt); rivers(); minnows(dt);
  for (const p of painted) gl.drawBeast(beasts[p.id], { x: p.x, y: p.y + 8 * p.hop, scale: 58, tilt: .25, angle: .12 * p.hop, beat: calmly * 1.6, much: .6, lit: 1.1, alpha: p.k, size: .75, most: 1500 });
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; } b.vy -= b.fall * dt; const k = Math.exp(-dt * b.drag); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; if (b.fall > 0 && b.y < -4 && b.vy < 0) b.life = Math.min(b.life, .12); const u = b.life / b.all; dot(b.x, b.y, b.size, 0, b.c, b.bright * Math.min(1, u * 2.4)); }
  if (g.phase === 'count') {
    const rise = Math.min(1, g.since / 1.2);
    for (const p of g.pearls) { if (p.taken) continue; const c = RGB[p.colour], y = p.y + Math.sin(time * 1.1 + p.seed * 9) * 7 * eye.still, a = rise * (p.wanted ? 1 : .42), b = 1 + .07 * Math.sin(time * 2 + p.seed * 7) * eye.still; pearl(p.x, y, (p.wanted ? 24 : 16) * b, c, a, p.seed * 9 + time * .7 * eye.still, cam.zoom); }
    g.held.forEach((p, i) => { const f = calmly * 2.2 + i * TAU / 5, c = RGB[p.colour]; pearl(d.x + Math.cos(f) * 100, d.y + Math.sin(f) * 70, 12, c, 1, f, cam.zoom, 30); });
  }
  gathered(); comes(dt); thread(); cues(dt); gl.drawLoose(buf, used); if (water) gl.drawDust(water.front, [d.x, d.y, 0]); overlay(dt);
}


function pearl(x, y, r, c, a, t, s = 1, n = 60) {
  dot(x, y, r * 1.9, 0, c, .42 * a); dot(x, y, r * .8, 0, WHITE, .5 * a);
  for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - h * h), f = i * 2.39996 + t, z = Math.sin(f) * q; dot(x + Math.cos(f) * q * r, y + h * r, (1.7 + .9 * z) * s * r / 20 + .5, 0, i % 4 ? c : WHITE, a * (.62 + .38 * z)); }
  if (n > 40) for (let i = 0; i < 28; i++) { const f = i / 28 * TAU - t * .5; dot(x + Math.cos(f) * r * 1.5, y + Math.sin(f) * r * 1.5, 1.7 * s, 0, c, .85 * a); }
}
function ring(x, y, r, n, c, a, t, gap = .5, big = 1.5) { for (let i = 0; i < n; i++) { const f = -1.1 + gap / 2 + (TAU - gap) * i / n + t, j = Math.sin(i * 7.3) * r * .035; dot(x + Math.cos(f) * (r + j), y + Math.sin(f) * (r + j), big * (1 + .45 * Math.sin(i * 3.1)), 0, Array.isArray(c[0]) ? c[i % c.length] : c, a * (.75 + .25 * Math.sin(calmly * 2 + i))); } }
const leaves = { set: 0, sure: 0 };      

function settings() {
  const { set, sure } = leaves, all = Math.max(set, sure); if (all < .01) return;
  const u = U(), low = Math.min(1, H / 480), word = (k, x, y, a) => words[k] && gl.drawWord(words[k], { x: W / 2 + x * u, y: H / 2 + y * u * (y < 0 ? low : 1), scale: u, alpha: a, colours: [WHITE, WHITE, CYAN] });
  used = 0; for (const y of [-110, 0, 110]) for (const x of [-100, 100]) dot(W / 2 + x * u, H / 2 + y * u, 460 * u, 0, WHITE, .42 * all); gl.drawLoose(buf, used, true, true); used = 0;
  word('title', 0, -108, set); word('over', 0, 76, set); word('ask', 0, -164, sure); word('sleep1', 0, -118, sure); word('sleep2', 0, -90, sure); word('no', -74, 76, sure); word('yes', 74, 76, sure);
}
function overlay(dt) {
  for (const k in leaves) leaves[k] = mix(leaves[k], page === k ? 1 : 0, 1 - Math.exp(-dt * 9)); settings();
  const u = U(); used = 0; if (screen === 'play') {      
    if (number) { const a = clamp(((number.ask ? 2.6 : 1.7) - number.t) * 2.2, 0, 1) * clamp((number.t - .15) * 2.5, 0, 1); dot(numberX(dt), numberY(), (number.sea ? 120 : 190) * u, 0, WHITE, .72 * a); }
    gl.drawLoose(buf, used, true, true); used = 0;
  }
  signs(); used = 0; const play = screen === 'play', open = (play ? page || leaves.sure > .01 ? 0 : 1 - clamp(since / .9, 0, 1) : clamp(since / 1.2, 0, 1)) * (1 - Math.max(leaves.set, leaves.sure)), wide = Math.min(1.9, (W - 44) / 330, H / 380);
  wave[2] += 520 * dt; wave[3] *= Math.exp(-dt * 1.1);
  for (const id of BUTTONS) {
    pressed[id] *= Math.exp(-dt * 5); const b = $(id); near[id] = mix(near[id], b.dataset.near ? 1 : 0, 1 - Math.exp(-dt * 11)); const show = b.hidden ? (id === 'start' ? open : 0) : id === 'start' ? open : 1; if (show < .01) continue;
    const r = b.hidden ? startBox : ringAt(id); if (id === 'start' && !b.hidden) startBox = r; const x = r.x + r.width / 2, y = r.y + r.height / 2, R = r.width * (id === 'start' ? .43 + .018 * Math.sin(time * 2.1) * eye.still : .42) * (1 + .5 * pressed[id]);
    ring(x, y, R, id === 'start' ? 190 : r.width > 60 ? 120 : 46, [CYAN, TEAL, CYAN, WHITE], (id === 'start' ? 1 : .8 + .4 * near[id]) * show, time * (.12 + 1.1 * near[id]) * eye.still, .5, id === 'start' ? 2.6 : r.width > 60 ? 2.5 : 1.5); if (id === 'start') { ring(x, y, R * .9, 120, [CYAN, BLUE], .7 * show, time * .17 * eye.still, .5, 1.6); ring(x, y, R * 1.11, 130, [VIOLET, BLUE], .8 * show, -time * .1 * eye.still, .5, 1.7); dot(x, y, r.width * .8, 0, CYAN, (.22 + .25 * near[id]) * show); }
  }
  if (play) {
    for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += dt / .75; if (f.t >= 1 || !g.friend) { flyers.splice(i, 1); continue; } const go = soft(f.t), at = orbit(f.i), to = toScreen(at.x, at.y), x = mix(f.x, to[0], go) + Math.sin(go * Math.PI) * 40, y = mix(f.y, to[1], go); pearl(x, y, 11 * u, f.c, 1, time * 3, 1.3, 34); }
  }
  gl.drawLoose(buf, used, true);
  if (title && open > .01) { gl.drawWord(title, { x: W * (posed ? .27 : .5), y: H * (posed ? .15 : .2), scale: wide, t: play ? 1 - clamp(since / .9, 0, 1) : clamp(since / 1.6, 0, 1), alpha: 1 - Math.max(leaves.set, leaves.sure), colours: [TEAL, CYAN, VIOLET], wave, spread: 1.4 }); }
  const sign = (id, name, s, a) => { const r = id === 'start' ? startBox : ringAt(id); if (r) gl.drawWord(SIGNS[name], { x: r.x + r.width / 2, y: r.y + r.height / 2, scale: s, alpha: a, colours: id === 'start' ? GOLDS : [WHITE, CYAN, CYAN] }); };
  if (open > .01) sign('start', 'play', 1, open); if (!$('home').hidden) sign('home', 'home', 1.05, 1); if (!$('set').hidden) sign('set', 'set', 1.05, 1); if (page) for (const id of ['over', 'no', 'yes']) if (!$(id).hidden) sign(id, id, U(), leaves[page]); sign('sound', saved.sound ? 'sound' : 'hush', 1.05, 1);
  if (number && numbers[number.n]) { number.t += dt; const life = number.ask ? 2.6 : 1.7, a = clamp((life - number.t) * 2.2, 0, 1); if (a <= 0) number = null; else gl.drawWord(numbers[number.n], { x: numberX(), y: numberY(), scale: (W < 600 ? .95 : 1.1 * u) * (number.sea ? .62 : 1), t: clamp(number.t / .55, 0, 1), alpha: a, colours: number.ask || number.sea ? GOLDS : [WHITE, RGB[g.who?.colour || 'white'], RGB[g.who?.colour || 'white']], from: number.from }); }
}
const UP = .62;      
let flow = 0;      
let startBox = null;
const TOP = 36, numberY = () => (number?.sea ? toScreen(number.sea.x, number.sea.y)[1] : (TOP + 84 * U()) * (H < 560 ? .8 : 1));

function numberX(dt = 0) {
  if (number.sea) return toScreen(number.sea.x, number.sea.y)[0];
  if (dt) {
    const u = U(), y = numberY(), px = W / 2 / eye.half[0], at = (p, rx, ry) => { const [x, y0] = toScreen(p.x, p.y); return { x, y: y0, rx, ry }; };
    const she = at(g.d, 170 * u, 150 * u), size = g.friend && !asleep(g) ? room(g.who) : null, friend = size && at(g.friend, size.rx * px + 60 * u, size.ry * px + 72 * u);
    const hits = (o, to) => o && Math.abs(y - o.y) < o.ry && Math.abs(W / 2 + to - o.x) < o.rx, side = she.x > W / 2 ? -1 : 1, s = Math.min(W * .29, 190 * u), far = Math.min(W * .36, 380 * u);
    const places = [0, side * s, -side * s, ...(W > H ? [side * far, -side * far] : [])], now = number.to ?? 0;
    if (hits(she, now) || hits(friend, now)) number.to = places.find((to) => !hits(she, to) && !hits(friend, to)) ?? (hits(she, now) ? side * s : now);
    number.at = number.at === undefined ? number.to || 0 : mix(number.at, number.to || 0, 1 - Math.exp(-dt * 5));
  }
  return W / 2 + (number.at || 0);
}


function sheet(dt) {
  time += dt; const ids = Object.keys(ANIMALS), across = W > H ? 4 : 2, rows = Math.ceil(ids.length / across), half = [across * 174, rows * 130]; const s = Math.max(half[0] / W, half[1] / H); eye.half = [s * W, s * H];
  gl.frame({ cam: [0, -600], half: eye.half, time, still: 1, rings: new Float32Array(RINGS * 4), ways: new Float32Array(WAYS * 3), base: -280, sink: 1200 }); gl.sea([0, -600, 0, 0], 0);
  ids.forEach((id, i) => gl.drawBeast(beasts[id], { x: (i % across - (across - 1) / 2) * 340, y: -600 - (Math.floor(i / across) - (rows - 1) / 2) * 260, scale: 105, beat: time * 2.4, size: 1, lit: 1 }));
}

let last = 0, slow = 0, halted = false;
function loop(now) { const dt = clamp((now - last) / 1000, .001, .033); last = now; if (ask.has('sheet')) sheet(dt); else if (!halted) frame(dt); const real = now - (loop.was || now), ms = Math.min(100, real); slow = mix(slow, ms, .05); loop.was = now; if (!halted && document.body.dataset.ready && ease.frame(real)) resize(); requestAnimationFrame(loop); }
if (ask.has('sheet')) for (const id of ['start', 'sound', 'set']) $(id).hidden = true;
requestAnimationFrame(loop);

window.bluesong = {
  halt: (on) => { halted = on; }, paint: () => { frame(.001); return $('sea'); },
  
  pose: (on) => { posed = on; },
  
  skip: (seconds, each) => { gl.blind = true; let t = 0; try { for (; t < seconds; t += 1 / 30) { if (each && each(g, t)) break; frame(1 / 30); } } finally { gl.blind = false; } return t; },
  
  go: (x, y, a = 0) => { const d = g.d; Object.assign(d, { x, y, a, vx: Math.cos(a) * 60, vy: 0, air: false, flip: 0 }); g.trail = Array.from({ length: 260 }, (_, i) => ({ x: x - i * 12, y })); g.school = null; g.pod = g.pod.map((_, k) => berth(g, k)); pod.length = ways.length = bits.length = 0; cam.x = home.x = x; cam.y = Math.max(y, floorAt(x) - 70 + eye.half[1]); },
  awake, get made() { return Object.keys(beasts); }, get sea() { return g; }, get pod() { return pod; }, get ms() { return slow; }, get sharp() { return ease.most; }, cam, toScreen, sing: () => sing(g) && react(g.events.splice(0)), hold: (x, y) => { if (x === null) held = null; else { const [a, b] = toScreen(x, y); held = { id: -1, x: a, y: b }; } } };
