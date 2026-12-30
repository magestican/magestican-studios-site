

import * as THREE from 'three';
import { V, lights, makeScreen } from './look.js';
import { buildCity } from './city.js';
import { makeFx, makeShots, rv } from './fx.js';
import { makeBody } from './body.js';
import { loadMachines } from './machine.js';
import { makeCloud } from './power.js';
import { makeWreck } from './wreck.js';
import { makeSound } from './sound.js';
import { createAudioUnlock } from '../shared/audio/iosUnlock.js';
import { DT, T } from 'duel/data.js';
import { bearing, struckPart, wrap } from 'duel/rules.js';
import { choose, createDuel, press, stepDuel } from 'duel/match.js';
import { frame } from 'duel/camera.js';
import { makeSharpness } from 'duel/sharpness.js';

await loadMachines(); 
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? +Q.get(k) : d);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, stencil: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const cam = new THREE.PerspectiveCamera(60, 1, 1, 3000), screen = makeScreen(renderer), scene = new THREE.Scene(), mark = $('#mark'), mx = mark.getContext('2d');

const duel = createDuel({ rung: clamp(num('rung', 1), 1, 8), seed: num('seed', Date.now() % 1e6) });
const fx = makeFx(scene, reduced), shots = makeShots(scene, fx), city = buildCity(scene, duel.state), wreck = makeWreck(scene, fx); fx.cloud = makeCloud(scene, reduced ? 1500 : 7000);
const twin = () => duel.state.units[1].machine === duel.mine;
const bodies = duel.state.units.map(u => makeBody(scene, fx, u.machine, u.id !== 0, u.id !== 0 && twin()));
const STONE = [.52, .5, .66], paint = i => { const k = bodies[i].kit.coat || [[.9, .92, 1], [.35, .4, .6]]; return k; }; 
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;
const dress = () => { const s = document.documentElement.style; s.setProperty('--me', css(bodies[0].glow)); s.setProperty('--foe', css(bodies[1].glow)); }; dress();


const sharp = makeSharpness(Math.min(devicePixelRatio || 1, 2)); let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(sharp.scale); renderer.setSize(W, H, false); screen.size(Math.round(W * sharp.scale), Math.round(H * sharp.scale)); fx.cloud.height(H * sharp.scale / 2); const p = Math.min(devicePixelRatio || 1, 2); mark.width = W * p; mark.height = H * p; mx.setTransform(p, 0, 0, p, 0, 0); }
addEventListener('resize', size); size();


const input = { x: 0, y: 0, boost: false, attack: false, burst: false }, seen = { move: 0, boost: 0, up: 0, attack: 0, side: 0 };
const ring = $('#ring'), knob = $('#knob'), touch = $('#touch'), REACH = 44; let thumb = null, home = null;
const drag = e => { let x = e.clientX - home[0], y = e.clientY - home[1]; const l = Math.hypot(x, y); if (l > REACH) { x *= REACH / l; y *= REACH / l; } knob.style.transform = `translate(${x}px,${y}px)`; const dead = l < 7; input.x = dead ? 0 : x / REACH; input.y = dead ? 0 : -y / REACH; };
touch.addEventListener('pointerdown', e => { if (thumb !== null) return; thumb = e.pointerId; touch.setPointerCapture(thumb); home = [Math.max(60, e.clientX), Math.min(innerHeight - 60, e.clientY)]; ring.style.left = home[0] + 'px'; ring.style.top = home[1] + 'px'; ring.classList.add('on'); drag(e); });
touch.addEventListener('pointermove', e => { if (e.pointerId === thumb) drag(e); });
const lift = e => { if (e.pointerId !== thumb) return; thumb = null; input.x = input.y = 0; ring.classList.remove('on'); };
touch.addEventListener('pointerup', lift); touch.addEventListener('pointercancel', lift);
for (const n of ['attack', 'boost', 'burst']) {
  const b = $('#' + n), set = v => e => { e.preventDefault(); if (v) b.setPointerCapture(e.pointerId); input[n] = v; b.classList.toggle('on', v); };
  b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false)); b.addEventListener('pointercancel', set(false));
}
const keys = {}, KEY = { KeyJ: 'attack', KeyK: 'boost', Space: 'boost', KeyL: 'burst' };
const onKey = v => e => {
  if (e.repeat) return e.preventDefault();
  if (v) sound.wake(); if (v && e.code === 'KeyM') return hush();
  if (v && (e.code === 'Escape' || e.code === 'KeyP')) return pause();
  if (duel.phase === 'title' || duel.phase === 'done' || paused) { if (v && e.code === 'KeyJ') go(); return; }
  keys[e.code] = v; const ax = (a, b, c, d) => (keys[a] || keys[b] ? 1 : 0) - (keys[c] || keys[d] ? 1 : 0);
  if (/^(Arrow|Key[WASD])/.test(e.code)) { input.x = ax('KeyD', 'ArrowRight', 'KeyA', 'ArrowLeft'); input.y = ax('KeyW', 'ArrowUp', 'KeyS', 'ArrowDown'); e.preventDefault(); }
  if (KEY[e.code]) { input[KEY[e.code]] = v; $('#' + KEY[e.code]).classList.toggle('on', v); e.preventDefault(); }
};
addEventListener('keydown', onKey(true)); addEventListener('keyup', onKey(false)); addEventListener('contextmenu', e => e.preventDefault());
const letGo = () => { Object.assign(input, { x: 0, y: 0, boost: false, attack: false, burst: false }); for (const k in keys) keys[k] = false; ring.classList.remove('on'); thumb = null; document.querySelectorAll('.plate.on').forEach(b => b.classList.remove('on')); };
function pad() { const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!p) return null; const [x, y] = p.axes, on = i => p.buttons[i] && p.buttons[i].pressed; if (Math.hypot(x, y) < .2 && !on(0) && !on(2) && !on(3)) return null; return { x: Math.abs(x) < .15 ? 0 : x, y: Math.abs(y) < .15 ? 0 : -y, boost: on(0), attack: on(2), burst: on(3) }; }


const sound = makeSound(); sound.ready();
const phone = createAudioUnlock({ ensureContext: () => { sound.wake(); return sound.ctx; }, currentContext: () => (document.hidden ? null : sound.ctx), isMuted: () => sound.muted }); phone.install(); 
const spot = p => { const dx = p.x - cam.position.x, dz = p.z - cam.position.z, a = cam.rotation.y; return { d: Math.hypot(dx, (p.y || 0) - cam.position.y, dz), side: (dx * Math.cos(a) - dz * Math.sin(a)) / Math.max(12, Math.hypot(dx, dz) * .6) }; };
const where = e => spot(e.x !== undefined ? e : e.k === 'fall' ? { x: city.towers[e.id].x, y: 0, z: city.towers[e.id].z } : duel.state.units[e.id]);
const hush = () => { sound.mute(); hushed(); }, hushed = () => { $('#mute').classList.toggle('off', sound.muted); $('#mute').setAttribute('aria-pressed', String(sound.muted)); };
let gather = null; const trod = [0, 0], jets = [false, false];
function hum(U) { 
  if (!sound.on) return; const live = !paused && (duel.phase === 'bout' || duel.phase === 'fallen');
  U.forEach((u, i) => {
    const at = spot(u), jet = !!(live && !u.down && (u.boosting || (u.act && u.act.k === 'rush'))); if (jet && !jets[i]) sound.play('boost-start', { at, gain: i ? -3 : -1 }); jets[i] = jet;
    sound.loop('boost-loop', jet ? (i ? .7 : 1) : live && u.air && !u.down ? .35 : 0, at, 'boost-loop' + i, (u.burst > 0 ? 1.12 : 1) * (i ? .94 : 1));
    if (bodies[i].trod !== trod[i]) { trod[i] = bodies[i].trod; if (live) sound.play('step', { at, gain: -4 }); }
  });
  const u = U[0], on = live && input.attack && u.holdT > .1 && u.held <= 0 && !u.act; if (on && !gather) gather = sound.play('charge', { gain: -2 }) || {}; else if (!on && gather) { if (gather.s) sound.stop(gather); gather = null; }
}

let paused = false, bout = 0;
const label = t => { $('#go span').textContent = t; };
function pause() { if (duel.phase !== 'bout' && !paused) return; paused = !paused; letGo(); label('Resume'); show(); if (!paused) say(''); sound.hold(paused); sound.play(paused ? 'pause' : 'resume', { menu: true }); }
function go() { if (paused) return pause(); if (duel.phase === 'title' || duel.phase === 'done') { press(duel); sound.play('fight', { menu: true }); sound.music('bout'); if (duel.bout !== bout || duel.state.t === 0) begin(); letGo(); show(); } }
const MINE = ['lancer', 'wisp', 'bulwark'];
$('#pick').addEventListener('click', () => { const n = MINE[(MINE.indexOf(duel.mine) + 1) % MINE.length]; choose(duel, n); bodies.forEach(b => b.leave()); duel.state.units.forEach((u, i) => { bodies[i] = makeBody(scene, fx, u.machine, i > 0, i > 0 && twin()); }); dress(); $('#pick span').textContent = n[0].toUpperCase() + n.slice(1); begin(); sound.play('pick', { menu: true }); });
$('#go').addEventListener('click', go); $('#pause').addEventListener('click', pause); $('#mute').addEventListener('click', hush); hushed();
document.addEventListener('visibilitychange', () => { if (document.hidden && duel.phase === 'bout' && !paused) pause(); if (document.hidden) sound.sleep(); else if (sound.on) sound.wake(); });
const show = () => { document.body.dataset.phase = paused ? 'paused' : duel.phase; };


let sayT = 0, hintNow = '';
function say(t, how = '', s = 1.5) { const e = $('#say'); if (t) e.textContent = t; e.className = t ? 'on ' + how : ''; sayT = s; }
function hint(t) { if (t === hintNow) return; hintNow = t; const e = $('#hint'); if (t) e.textContent = t; e.className = t ? 'on' : ''; }
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
function teach(s) { 
  const u = s.units[0], foe = s.units[1]; if (duel.phase !== 'bout' || duel.wins[0] + duel.wins[1] > 0) return hint('');
  if (Math.hypot(u.vx, u.vz) > 5) seen.move += DT; if (u.boosting) seen.boost += DT; if (u.y > 16) seen.up += DT; if (u.act) seen.attack += DT; if (foe.broken.gun || foe.broken.blade || foe.broken.back) seen.side = 1;
  hint(seen.move < 1.2 ? (fine ? 'W A S D: move' : 'Drag here to walk') : seen.boost < .8 ? 'Hold Boost and circle' : seen.attack < .6 ? 'Attack!' : seen.up < .3 ? (fine ? 'Boost, no direction: fly up' : 'Boost, stick let go: fly up') : !seen.side ? 'Circle to its side' : '');
}

const lampBox = $('#lamps'), bellBox = $('#bells'); lampBox.innerHTML = '<i></i>'.repeat(6); let shown = T.ap;
function counters(u, dt) {
  shown = Math.abs(shown - u.ap) < 12 ? u.ap : mix(shown, u.ap, ease(9, dt)); const ap = $('#ap'), text = String(Math.round(shown)); if (ap.textContent !== text) ap.textContent = text; ap.classList.toggle('low', u.ap < 3000);
  const vent = u.vent > 0, into = T.vent.time - u.vent, v = vent ? 1 - into / T.vent.from : u.gauge;
  [...lampBox.children].forEach((e, i) => e.style.setProperty('--v', clamp(v * 6 - i, 0, 1).toFixed(2)));
  lampBox.classList.toggle('vent', vent); lampBox.classList.toggle('now', vent && into >= T.vent.from && into <= T.vent.to); $('#boost').toggleAttribute('data-vent', vent); const ready = u.burst > 0 || u.surge >= 1; document.body.toggleAttribute('data-burst', ready); if (ready) $('#burst').style.setProperty('--lamp', u.burst > 0 ? u.burst / T.surge.time : 1);
  $('#attack').style.setProperty('--lamp', clamp(u.held > 0 ? 0 : input.attack ? u.holdT / T.hold : 0, 0, 1)); $('#boost').style.setProperty('--lamp', vent ? (into >= T.vent.from && into <= T.vent.to ? 1 : 0) : u.gauge.toFixed(2));
}
function bells() { const m = duel.wins, row = (n, c) => [0, 1].map(i => `<i class="${i < n ? c : ''}"></i>`).join(''); bellBox.innerHTML = row(m[0], 'won') + '<u></u>' + row(m[1], 'lost'); }



let soon = []; const after = (t, fn) => soon.push({ t, fn }); 
function begin() { bout = duel.bout; bodies.forEach(b => b.reset()); city.reset(); shots.clear(); fx.clear(); wreck.clear(); soon = []; shown = T.ap; prev = null; bells(); say(''); view.bearing = null; }
function tell(s) {
  sound.tell(s.events, where, T.fly.hard);
  for (const e of s.events) {
    const b = bodies[e.id];
    if (e.k === 'shot') { const u = s.units[e.id], p = b.muzzle(e.act, u.broken.gun); fx.muzzle(p, V(u.vx, u.vy, u.vz), b.glow, e.act === 'shot' ? 2 : 1); if (e.act === 'shot') fx.lamp(p, b.glow, 2.2, 26, .35); if (e.act === 'shot') for (const [n, w] of [[7, .3], [12, .42]]) fx.burst(p, V(Math.sin(u.yaw), 0, Math.cos(u.yaw)), b.glow, n, w); b.kick(); const q = s.shots.filter(q => q.owner === e.id).at(-1); if (q) shots.born(q.id, p, b.kit.glow, e.act); }
    if (e.k === 'spark') { const p = shots.at(e.shot) || V(e.x, e.y + 3, e.z), at = V(e.x, Math.max(3, p.y), e.z); if (e.act === 'shot') fx.fireball(at, 4.5, shots.col(e.shot)); else if (e.act === 'racks') fx.blast(at, .75, shots.col(e.shot)); else fx.sparks(at, 9, shots.col(e.shot)); if (e.tower) { fx.dust(V(e.x, 0, e.z), 1, 1.5); if (e.act !== 'gun' && e.act !== 'chest' || Math.random() < .4) wreck.toss('shard', at, V(rv(16).x, 5, rv(16).z), { s: .5 + Math.random(), col: STONE }); } }
    if (e.k === 'hit') { const p = b.dent(e, e.part); if (e.how === 'cut' || e.how === 'charge') { const c = bodies[1 - e.id].glow; fx.sparks(p, 50, c, 110); fx.blast(p, .8, c); wreck.plates(p, paint(e.id), 5, 18, 0); } }
    if (e.k === 'break') { const p = b.breakOff(e.part, s.units[e.by]); fx.fireball(p, 5, b.glow); wreck.plates(p, paint(e.id), 12, 24); }
    if (e.k === 'clash') { const p = V(e.x, e.y + 3, e.z); fx.clash(p, bodies[0].glow, bodies[1].glow); say('Attack!', '', .8); }
    if (e.k === 'fall') { const t = city.towers[e.id]; const high = e.stage === 1 ? t.top : t.top * T.tower.stump, low = e.stage === 1 ? t.top * T.tower.stump : 2; city.fall(e.id, e.stage); fx.collapse(t.x, t.z, t.h); wreck.tower(t, T.tower.half, low, high, STONE); fx.blast(V(t.x, low + 3, t.z), 1.2); after(.55, () => fx.shock(t, 9)); }
    if (e.k === 'land') { const u = s.units[e.id]; if (e.v > T.fly.hard) { fx.shock(u, 7); fx.lamp(V(u.x, 2, u.z), b.glow, .8, 14, .3); } else fx.dust(u, 4, 1.8); }
    if (e.k === 'burst') { const c = b.chest(); fx.flash(c, 4, b.glow); fx.lamp(c, b.glow, 2.4, 30, .7); fx.burst(c, V(0, 1, 0), b.glow, 24, .6); fx.burst(c, V(Math.sin(s.units[e.id].yaw), 0, Math.cos(s.units[e.id].yaw)), b.glow, 15, .5); for (let i = 0; i < (reduced ? 40 : 300); i++) fx.cloud.add(c, rv(66, 2), 1.2 + Math.random() * 2, .2 + Math.random() * .5, b.glow); }
    if (e.k === 'down') { fx.blast(b.chest(), 1.2, b.glow); wreck.plates(b.chest(), paint(e.id), 8, 20); }
    if (e.k === 'crash') { 
      const u = s.units[e.id], by = s.units[1 - e.id] || u, at = h => V(u.x, h, u.z); fx.shock(u, e.v > 12 ? 13 : 7); if (e.v > 12) wreck.plates(at(2), [STONE], 10, 16, 0);
      after(.12, () => fx.blast(at(8).add(rv(5)), 1, b.glow)); after(.42, () => { fx.blast(at(13).add(rv(4)), 1.1); const p = b.breakOff(u.broken.blade ? 'gun' : 'blade', by); wreck.plates(p, paint(e.id), 8, 22); });
      after(.85, () => { const c = at(11); fx.fireball(c, 13, b.glow); fx.shock(u, 15); b.breakOff('back', by); wreck.plates(c, paint(e.id), 34, 40, 1); }); after(1.25, () => fx.fireball(at(17).add(rv(6)), 5)); after(1.5, () => fx.lamp(at(6), [1, .55, .25], 1.6, 24, 1.8)); 
    }
  }
}


const view = { bearing: null, y: 0, foeY: 0, d: 90, boost: 0, in: 0 }; let prev = null, time = 0;
const snap = s => s.units.map(u => [u.x, u.z, u.yaw, u.y]);
function between(s, k) { return s.units.map((u, i) => { const p = prev && prev[i]; return p ? { ...u, x: mix(p[0], u.x, k), z: mix(p[1], u.z, k), yaw: p[2] + wrap(u.yaw - p[2]) * k, y: mix(p[3], u.y, k) } : { ...u }; }); }
function look(me, foe, dt) {
  const b = bearing(me, foe), d = Math.hypot(me.x - foe.x, me.z - foe.z);
  if (view.bearing === null) { view.bearing = b; view.d = d; view.y = me.y; view.foeY = foe.y; }
  view.bearing += clamp(wrap(b - view.bearing) * ease(14, dt), -Math.PI * dt, Math.PI * dt); view.d = mix(view.d, d, ease(10, dt)); view.y = mix(view.y, me.y, ease(12, dt)); view.foeY = mix(view.foeY, foe.y, ease(9, dt)); view.boost = mix(view.boost, me.boosting && !reduced ? 1 : 0, ease(5, dt));
  const c = frame({ me: { x: me.x, y: view.y < .02 ? 0 : view.y, z: me.z }, foeY: view.foeY < .02 ? 0 : view.foeY, bearing: view.bearing, d: view.d, aspect: W / H, boost: view.boost });
  
  view.in = duel.phase === 'title' ? 0 : reduced ? 1 : Math.min(1, view.in + dt / .45); const k = view.in * view.in * (3 - 2 * view.in);
  if (k < 1) { 
    const a = view.bearing, tall = W < H, [back, side, turn, pitch, fov] = tall ? [40, 13, .175, .115, 62] : [36, 16, .1, .075, 48], f = Math.sin(a), g = Math.cos(a);
    const t = { x: me.x - f * back - g * side, y: 5, z: me.z - g * back + f * side, yaw: a + turn, pitch, fov };
    for (const n of ['x', 'y', 'z', 'pitch', 'fov']) c[n] = mix(t[n], c[n], k); c.yaw = t.yaw + wrap(c.yaw - t.yaw) * k;
  }
  cam.position.set(c.x, c.y, c.z); cam.rotation.set(c.pitch, c.yaw + Math.PI, reduced ? 0 : -bodyLean(me) * .5, 'YXZ'); if (cam.fov !== c.fov || cam.aspect !== W / H) { cam.fov = c.fov; cam.aspect = W / H; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
}
let roll = 0, rush = 0; const bodyLean = me => { const b = view.bearing; roll = mix(roll, clamp((-me.vx * Math.cos(b) + me.vz * Math.sin(b)) / 44, -1, 1) * .06, .06); return roll; };

function lockMark(s, me, foe) {
  mx.clearRect(0, 0, W, H); if (duel.phase !== 'bout' || foe.down) return;
  const p = bodies[1].chest().project(cam); if (p.z > 1) return; const x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H, d = Math.hypot(me.x - foe.x, me.y - foe.y, me.z - foe.z), near = d <= T.near;
  const r = clamp(H * .5 / Math.tan(cam.fov * Math.PI / 360) * 5.6 / cam.position.distanceTo(bodies[1].chest()), 17, 120), side = struckPart(foe, me.x, me.z), open = side !== 'chest' && !foe.broken[side];
  const hidden = s.towers.some(t => { if (!t.stage) return false; for (let i = 1; i < 12; i++) { const k = i / 12; if (mix(me.y, foe.y, k) + 13 < t.top * (t.stage === 2 ? 1 : T.tower.stump) && Math.abs(mix(me.x, foe.x, k) - t.x) < t.h && Math.abs(mix(me.z, foe.z, k) - t.z) < t.h) return true; } return false; });
  const w = near ? r * 1.35 : r, h = near ? r * .95 : r, c = near ? w * .5 : r * .34; mx.globalAlpha = hidden ? .35 : 1;
  const x0 = clamp(x - w, 8, W - 40), x1 = clamp(x + w, 40, W - 8), y0 = Math.max(y - h, 84), y1 = Math.min(y + h, H - 8); 
  const draw = (lw, col) => { mx.lineWidth = lw; mx.strokeStyle = col; for (const [X, a] of [[x0, 1], [x1, -1]]) for (const [Y, b] of [[y0, 1], [y1, -1]]) { mx.beginPath(); mx.moveTo(X, Y + b * c); mx.lineTo(X, Y); mx.lineTo(X + a * c, Y); mx.stroke(); } };
  draw(6, 'rgba(12,10,40,.5)'); draw(open ? 3.4 : 2.4, open ? '#ffe14a' : '#ffffff'); 
  const L = Math.max(54, x1 - x0), bx = clamp((x0 + x1 - L) / 2, 8, W - 8 - L), by = y0 - 14; mx.fillStyle = 'rgba(12,10,40,.75)'; mx.fillRect(bx - 2, by - 2, L + 4, 8); mx.fillStyle = css(bodies[1].glow); mx.fillRect(bx, by, L * foe.ap / T.ap, 4); mx.globalAlpha = 1;
}

function advance() { 
  const s0 = duel.state, was = duel.phase; prev = snap(s0); const g = pad();
  stepDuel(duel, g || input); const s = duel.state;
  if (duel.bout !== bout) { begin(); show(); return; }
  tell(s); teach(s);
  if (was !== duel.phase) {
    if (duel.phase === 'fallen') { bells(); letGo(); hint(''); say(''); if (Math.max(...duel.wins) < 2) sound.play(duel.last.winner === 0 ? 'bout-won' : 'bout-lost', { after: 2.1 }); }
    if (duel.phase === 'done') { const won = duel.wins[0] > duel.wins[1]; say(won ? 'Duel won' : 'Duel lost', won ? 'good' : 'bad', 1e9); sound.play(won ? 'duel-won' : 'duel-lost', { menu: true }); sound.music('title'); label('Again'); }
    show();
  }
}
function render(dt, k) {
  const s = duel.state, U = between(s, k), [me, foe] = U; time += dt; if (sayT > 0 && !paused && (sayT -= dt) <= 0) say('');
  if (duel.phase === 'title') { me.x += 0; }
  for (const q of [...soon]) if ((q.t -= dt) <= 0) { soon.splice(soon.indexOf(q), 1); q.fn(); }
  lights.begin(); fx.glow(lights.add); fx.beams.begin();
  bodies.forEach((b, i) => b.pose(U[i], U[s.units[i].lock], dt, reduced, cam.position, duel.phase === 'title')); shots.glow(lights.add);
  shots.step(s.shots, s.units, dt, (k - 1) * DT);
  city.step(dt, time, U, fx.beams, q => { fx.dust(q.o.position, 3, 1.4); fx.sparks(V(q.x, 1.5, q.z), 8); });
  if (!reduced && Math.random() < dt * 5) { const a = Math.random() * 6.28, r = Math.random() * 70; fx.puff(1, V(me.x + Math.cos(a) * r, 1 + Math.random() * 14, me.z + Math.sin(a) * r), rv(2, 1), .22, 0, 4, [1, .72, .6], .55, .2, .3); } 
  fx.beams.end();
  wreck.step(dt, cam.position, V(foe.x, foe.y + 9, foe.z), U); fx.cloud.step(dt); fx.step(dt); look(me, foe, dt); city.clear(cam.position, [[me, 6.5], [foe, 4.5]].flatMap(([u, w]) => [-w, 0, w].map(q => ({ x: u.x + Math.cos(cam.rotation.y) * q, y: u.y + 9, z: u.z - Math.sin(cam.rotation.y) * q }))), dt); 
   city.sky.position.copy(cam.position);
  rush = mix(rush, duel.phase === 'bout' && s.units[0].boosting ? (s.units[0].burst > 0 ? 1.5 : 1) : 0, ease(7, dt)); counters(s.units[0], dt); hum(U); return U;
}
const draw = U => { screen.draw(scene, cam, time, reduced ? 0 : rush, bodies[0].glow); lockMark(duel.state, U[0], U[1]); };

let last = 0, acc = 0, manual = Q.has('still');
function loop(t) {
  requestAnimationFrame(loop); if (manual) return; const last0 = last, raw = (t - last) / 1000; last = t; const dt = Math.min(.05, raw || .016);
  if (last0 && sharp.frame(raw)) size();
  if (!paused) { acc += dt; while (acc >= DT) { advance(); acc -= DT; } }
  draw(render(paused ? 0 : dt, acc / DT));
}
sound.music('title'); label('Fight'); $('#go').disabled = false; begin(); show(); requestAnimationFrame(loop);


window.duel = { m: duel, sound, input, view, bodies, cam, city, press: go, manual: v => { manual = v; }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scale: sharp.scale, slow: sharp.slow }), run(seconds, each) { for (let i = 0; i < Math.round(seconds * 60); i++) { if (each && each(duel, i) === false) return i / 60; advance(); render(DT, 1); } return seconds; }, draw() { draw(between(duel.state, 1)); } };
