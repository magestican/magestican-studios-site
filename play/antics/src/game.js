
import { addModule, giveLeaf, mist, queenAt, STEP, step, takeEvents, tap, tidy } from './sim/colony.js';
import { MODULE, openPlaces } from './sim/home.js';
import { LEAVES } from './sim/species.js';
import { care, cheatColony, cheats, dishFor, keep, reasonOf, refill, reopen, starAnt, WORDS } from './keeper.js';
import { mountSoundToggle, readMuted, writeMuted } from '../../shared/ui/muteButton.js';
import { pageSound } from './sound.js';
import { aside, closeShot, joinedView, joinShot, moundOf, moveView, pickNearest, restShot, tidyView, turnView, viewOf } from './view/layout.js';
import { paintLeaf, UI } from './view/standins.js';
import { Tank } from './view/tank.js';
import { loadModels } from './view/models.js';
import { cheer, createTeacher, LINES, look, more, taughtList, tell } from './teacher.js';
import { spotOf, Twig } from './view/drTwig.js';
import { atWork, help } from './sim/help.js';
import { buzzing, createPlay, flyAt, foundList, IDS, leads, queenSpot, shoo, spoken, tapped, think, want, rights } from './play.js';
import { Flies } from './view/flies.js';
import { boxOnStage, flight, toStage } from './view/stage.js';

const $ = (id) => document.getElementById(id), canvas = $('tank');

const finger = (e) => toStage(canvas.getBoundingClientRect(), e.clientX, e.clientY);
const boxOf = (el) => boxOnStage(canvas.getBoundingClientRect(), el.getBoundingClientRect());
const q = cheats(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const store = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; } })();

const opened = q.any ? { colony: cheatColony(q), fresh: false, given: 1, found: [], news: null } : reopen(store, Date.now(), (Date.now() % 1e6) + 1);
const colony = opened.colony;
const FRONT = { x: 0, y: 0, zoom: 1, yaw: 0, tilt: 0.2 };
const FAR = 13;
const DEEP = new Set(['ride', 'watch', 'join', 'pause', 'album']); 
const g = {
  mode: opened.given === 0 ? 'title' : 'home', 
  given: opened.given, dish: dishFor(opened.given), care: {}, ride: 0,
  view: { ...FRONT }, spin: 0, slide: 0, drag: null, fingers: new Map(), shot: 0, quiet: 0, turned: 0, from: 0, line: null, ringed: 0, helped: false, helpedOn: 0, beat: 0, nearAt: -1e9, touched: 0, wanted: 0, missed: 9,
};
await loadModels();
const tank = new Tank(canvas, { still: still.matches });
const play = createPlay({ found: opened.found }), flies = new Flies(tank.scene); 
const sound = pageSound({ read: () => readMuted('antics.muted'), write: (m) => writeMuted('antics.muted', m) });
const teacher = createTeacher({ taught: opened.taught }), twig = new Twig($('twig'), $('say'), boxOf);



for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.touched(), { capture: true, passive: true });

for (const own of [{ host: $('ear'), className: 'tag', id: 'speaker', label: () => '' }, { host: $('ears'), className: 'plate', id: 'sound' }]) {
  mountSoundToggle({ ...own, sound: () => sound.press('toggle'), isMuted: () => sound.isMuted(), setMuted: (m) => sound.setMuted(m) });
}

function heard(e) {
  const p = tank.find(e.id), s = p && tank.onScreen(p.x, p.y, p.z), a = e.type === 'cut' ? colony.ants.find((o) => o.id === e.id) : null;
  return { seen: !!s && s.z > 0 && s.x > 0 && s.x < innerWidth && s.y > 0 && s.y < innerHeight, span: span(), leaf: a?.leaf };
}
function span() { const o = tank.orbit; if (!o) return 90; const k = Math.abs(tank.onScreen(o.x + 1, o.y).x - tank.onScreen(o.x, o.y).x) / Math.max(0.3, Math.abs(Math.cos(o.yaw))); return innerWidth / Math.max(1, k); }
const air = () => sound.air({ ants: colony.ants.length, span: span(), deep: (tank.orbit?.y ?? 0) < 0, hour: hourNow(), carrying: colony.ants.filter((a) => a.carry).length });



for (const [name, url] of Object.entries(UI)) document.documentElement.style.setProperty(`--ui-${name}`, url);
const leafArt = Object.fromEntries(Object.keys(LEAVES).map((k) => [k, paintLeaf(k, 192).toDataURL()]));
const LEAF_NAME = { bramble: 'Bramble leaf', rose: 'Rose leaf', oak: 'Oak leaf', petal: 'Petal', mint: 'Mint leaf' };

function drawDish() {
  $('dish').replaceChildren(...g.dish.map((kind, i) => {
    const b = document.createElement('button');
    b.className = 'leaf'; b.type = 'button'; b.dataset.slot = i; b.dataset.kind = kind; b.setAttribute('aria-label', LEAF_NAME[kind]);
    const img = new Image(); img.src = leafArt[kind]; img.alt = ''; img.draggable = false;
    b.append(img);
    return b;
  }));
  $('dish').classList.toggle('one', g.dish.length === 1);
}

function setMode(mode, push = true) {
  if (mode === g.mode) return;
  if (push && DEEP.has(mode) && !DEEP.has(g.mode)) history.pushState({ tank: mode }, '');
  const was = g.mode;
  g.mode = mode;
  if (mode !== 'ride') g.ride = 0;
  g.spin = 0; g.slide = 0; if (mode === 'join') g.from = middle();
  tank.nest.table.visible = mode !== 'join'; 
  tank.places.show(mode === 'join' ? openPlaces(colony.modules) : null);
  if (mode === 'watch') { g.shot = 0; g.quiet = 0; }
  document.body.dataset.mode = mode;
  if (mode === 'album') { drawBook(); $('shut').focus({ preventScroll: true }); } else if (was === 'album') $('album').focus({ preventScroll: true });
  if (mode === 'pause') $('go').focus({ preventScroll: true }); else if (was === 'pause') $('menu').focus({ preventScroll: true });
  awake(mode === 'watch');
}

const leave = () => { if (history.state?.tank) history.back(); else setMode('home'); };
addEventListener('popstate', () => { if (DEEP.has(g.mode)) setMode('home', false); });

let lock = null;
async function awake(on) {
  try {
    if (on && !lock) { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); if (g.mode !== 'watch') lock?.release(); }
    if (!on && lock) await lock.release();
  } catch {  }
}



function give(slot, at) {
  const kind = g.dish[slot], leaf = at && giveLeaf(colony, kind, at.x, at.y);
  if (!leaf) { wobble(slot); return false; }
  tank.ring(leaf.x, LEAVES[kind].size, leaf.y, LEAVES[kind].size);
  g.given++; g.dish = refill(g.dish, slot, g.given);
  const s = tank.onScreen(leaf.x, 2, leaf.y);
  if (s.z < 0 || s.x < inset.left + 12 || s.x > innerWidth - inset.right - 12 || s.y < 0 || s.y > innerHeight - inset.bottom) fly(leaf.x, -4, 1.2); 
  document.body.classList.add('fed');
  drawDish(); remember();
  return true;
}
function wobble(slot) { sound.press('tap'); const b = $('dish').children[slot]; b?.classList.remove('no'); void b?.offsetWidth; b?.classList.add('no'); }

function openPlace() { return { x: Math.max(colony.home.x0, Math.min(colony.home.x1, middle() + FAR * Math.cos(g.view.yaw))), y: 0.4 }; }

const ghost = $('ghost');
$('dish').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.leaf');
  if (!b || g.drag) return;
  e.preventDefault();
  const p = finger(e);
  g.drag = { id: e.pointerId, slot: Number(b.dataset.slot), kind: b.dataset.kind, x0: p.x, y0: p.y, far: false, b };
  b.setPointerCapture(e.pointerId);
});
addEventListener('pointermove', (e) => {
  const d = g.drag;
  if (!d || e.pointerId !== d.id) return;
  const p = finger(e);
  if (!d.far && Math.hypot(p.x - d.x0, p.y - d.y0) > 8) { d.far = true; ghost.src = leafArt[d.kind]; ghost.hidden = false; d.b.classList.add('lifted'); document.body.classList.add('dragging'); }
  if (!d.far) return;
  const lift = e.pointerType === 'mouse' ? 0 : 46; 
  ghost.style.transform = `translate(${p.x}px, ${p.y - lift}px) translate(-50%, -50%) rotate(-24deg)`;
  const o = boxOf($('dish')), over = p.x > o.x && p.x < o.x + o.width && p.y > o.y;
  d.at = !over ? tank.dropAt(p.x, p.y - lift) : null; 
  tank.showTarget(d.at, LEAVES[d.kind].size);
});
function drop(e, given) {
  const d = g.drag;
  if (!d || e.pointerId !== d.id) return;
  g.drag = null; ghost.hidden = true; d.b.classList.remove('lifted'); document.body.classList.remove('dragging'); tank.showTarget(null);
  if (!given) return;
  if (!d.far) give(d.slot, openPlace()); else if (d.at) give(d.slot, d.at); else wobble(d.slot);
}
addEventListener('pointerup', (e) => drop(e, true));
addEventListener('pointercancel', (e) => drop(e, false));
$('dish').addEventListener('click', (e) => { 
  const b = e.target.closest('.leaf');
  if (b && e.detail === 0) { give(Number(b.dataset.slot), openPlace()); $('dish').children[Number(b.dataset.slot)]?.focus(); }
});



$('mist').onclick = () => { mist(colony); tank.nest.mist(); puff('mist'); remember(); };
$('brush').onclick = () => {
  tidy(colony); puff('brush'); remember();
};
function puff(kind) { 
  const { home, rooms } = colony, near = middle();
  const r = rooms.map((id) => home.room(id)).filter((o) => o.kind === (kind === 'brush' ? 'waste' : 'garden')).sort((a, b) => Math.abs(a.x - near) - Math.abs(b.x - near))[0] ?? home.rooms[0];
  tank.ring(r.x, r.y + 2, 0, 4);
  const el = $('tool'), p = tank.onScreen(r.x, r.y + 2);
  el.className = kind; el.style.setProperty('--x', `${Math.max(50, Math.min(innerWidth - 50, p.x))}px`); el.style.setProperty('--y', `${Math.max(90, Math.min(innerHeight - 170, p.y))}px`);
  void el.offsetWidth; el.classList.add('go');
}



const lens = () => tank.lens(inset);
const fly = (x, y, zoom) => { g.view = viewOf(colony.home, lens(), g.view, x, y, zoom); };
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (g.mode === 'title') return;
  canvas.setPointerCapture(e.pointerId);
  g.spin = 0; g.touched = performance.now();
  const { x, y } = finger(e);
  g.fingers.set(e.pointerId, { x, y, x0: x, y0: y, move: e.button === 2 || e.shiftKey, t: performance.now() });
  g.pinched = g.fingers.size > 1;
});
canvas.addEventListener('pointermove', (e) => {
  const f = g.fingers.get(e.pointerId);
  if (!f || g.mode === 'watch') return;
  const { x, y } = finger(e), dx = x - f.x, dy = y - f.y, home = colony.home, o = [...g.fingers].find(([id]) => id !== e.pointerId)?.[1];
  if (g.mode === 'join') g.slide -= dx * 0.4;
  else if (o && g.mode === 'home') {
    zoomBy(Math.hypot(x - o.x, y - o.y) / Math.max(20, Math.hypot(f.x - o.x, f.y - o.y)));
    g.view = moveView(home, lens(), g.view, dx / 2, dy / 2);
  } else if (f.far || Math.hypot(x - f.x0, y - f.y0) > 8) {
    f.far = true;
    if (f.move && g.mode === 'home') g.view = moveView(home, lens(), g.view, dx, dy);
    else {
      const was = g.view.yaw, now = performance.now();
      g.view = turnView(home, lens(), g.view, dx, dy); g.turned += Math.abs(g.view.yaw - was);
      g.spin = 0.6 * g.spin + 0.4 * ((g.view.yaw - was) / Math.max(0.004, (now - f.t) / 1000)); f.t = now;
    }
  }
  f.x = x; f.y = y;
});
canvas.addEventListener('pointerup', (e) => {
  const f = g.fingers.get(e.pointerId);
  g.fingers.delete(e.pointerId);
  if (!f) return;
  if (performance.now() - f.t > 80 || still.matches) g.spin = 0; 
  const { x, y } = finger(e);
  if (!g.pinched && Math.hypot(x - f.x0, y - f.y0) <= 10) { g.spin = 0; touchTank(x, y); }
});
canvas.addEventListener('pointercancel', (e) => { g.fingers.delete(e.pointerId); g.spin = 0; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const p = finger(e); if (g.mode === 'home') zoomBy(Math.exp(-e.deltaY * 0.0012), p.x, p.y); }, { passive: false });
function zoomBy(k, px, py) { 
  const at = px === undefined ? null : tank.under(px, py), was = g.view.zoom, o = tank.orbit;
  g.view = tidyView(colony.home, lens(), { ...g.view, zoom: was * k });
  const got = 1 - was / g.view.zoom;
  if (at && got) g.view = tidyView(colony.home, lens(), { ...g.view, x: g.view.x + (at.x - middle()) * got, y: g.view.y + (at.y - o.y) * got });
}
function touchTank(x, y) {
  if (g.mode === 'watch') { sound.press('back'); leave(); return; }
  if (g.mode === 'join') { joinAt(x, y); return; }
  const buzz = pickNearest(flies.onScreen(play, tank, still.matches), x, y, 34);
  if (buzz) { shooOff(buzz.id); return; }
  if (foundAt(x, y)) return;
  const at = tank.under(x, y), was = g.tapped, now = performance.now();
  if (now - g.nearAt < 450) return; 
  if (play.ask?.spoken && g.mode === 'home' && g.view.zoom < 1.6 && at) { sound.press('tap'); g.nearAt = now; g.tapped = null; fly(at.x, at.y, NEAR); return; } 
  g.tapped = { t: now, x, y };
  if (was && now - was.t < 330 && Math.hypot(x - was.x, y - was.y) < 40 && at && g.mode === 'home') { fly(at.x, at.y, g.view.zoom > 2 ? 1 : 3); return; }
  const her = g.mode === 'ride' && colony.ants.find((o) => o.id === g.ride), spot = her && tank.find(her.id), p = spot && tank.onScreen(spot.x, spot.y, spot.z);
  if (p && (Math.hypot(p.x - x, p.y - y) < 60 || Math.hypot(innerWidth / 2 - x, innerHeight / 2 - y) < 60)) { helpHer(her, spot); return; }
  const hit = pickNearest(tank.antsOnScreen(colony), x, y, 22);
  if (hit) { rideWith(hit.id); return; }
  if (at) { sound.play('knock'); tap(colony, at.zone, at.x, at.y); tank.ring(at.x, at.y); }
}


const clock = () => performance.now() / 1000;

function foundAt(x, y) {
  if (!play.ask) return false;
  const near = tank.antsOnScreen(colony).map((a) => ({ id: a.id, d: a.z > 0 ? Math.hypot(a.x - x, a.y - y) : Infinity })).filter((a) => a.d < 34).sort((a, b) => a.d - b.d).map((a) => a.id);
  const s = queenSpot(colony), q1 = tank.onScreen(s.x, s.y, s.z), q2 = tank.onScreen(s.x, s.y + s.size, s.z), at = tank.under(x, y);
  const room = at && colony.rooms.find((id) => { const r = colony.home.room(id); return Math.abs(at.x - r.x) < r.hw && at.y > r.y - 0.5 && at.y < r.y + r.h; });
  const got = tapped(play, colony, { ants: near, queen: q1.z > 0 && Math.hypot(q1.x - x, q1.y - y) < Math.max(34, Math.abs(q2.y - q1.y)), room });
  if (!got) return false;
  sound.play('hatch');
  g.line = cheer(teacher, clock(), got.id === 'garden' ? 'foundIt' : 'foundHer', scene(), () => got.at); g.ringed = 0;
  prize(got.id, x, y); remember();
  return true;
}
const NEAR = 2.4; 


function comeNear() {
  if (!play.ask?.now || !play.ask.spoken || play.ask.shown || g.mode !== 'home' || g.fingers.size || g.drag || g.touched > g.wanted) return;
  const all = rights(play, colony), near = !all[0]?.ant || g.view.zoom > 1.6;
  if (!all.length) return;
  if (near && all.some(sees)) { g.missed = 0; return; }
  if (++g.missed < 3) return; 
  g.missed = 0;
  const x = middle(), at = all.map(spot).filter(Boolean).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (at) fly(at.x + (colony.delivered % 2 ? 1.2 : -1.2), at.y, Math.max(NEAR, g.view.zoom));
}

function prize(id, x, y) {
  const el = $('prize'), b = boxOf($('album')), X = Math.max(60, Math.min(innerWidth - 60, x)), Y = Math.max(70, Math.min(innerHeight - 190, y));
  const to = b.width ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : { x: X, y: Y }, at = (p, k) => `translate(${p.x}px, ${p.y}px) scale(${k})`, here = { x: X, y: Y };
  el.style.setProperty('--icon', `var(--ui-find_${id})`);
  el.animate(still.matches ? [{ transform: at(here, 1), opacity: 1 }, { transform: at(here, 1), opacity: 1, offset: 0.9 }, { transform: at(here, 1), opacity: 0 }]
    : [{ transform: at(here, 0.3), opacity: 0 }, { transform: at(here, 1.15), opacity: 1, offset: 0.14 }, { transform: at(here, 1), opacity: 1, offset: 0.62 }, { transform: at(to, 0.5), opacity: 1, offset: 0.96 }, { transform: at(to, 0.5), opacity: 0 }], { duration: 2400, easing: 'ease-in-out' });
  setTimeout(() => { const a = $('album'); a.classList.remove('new'); void a.offsetWidth; a.classList.add('new'); }, 2300);
}
function helpHer(a, at) {
  const what = help(colony, a), cue = { cut: 'snip', bite: 'crumb', act: 'greet' }[what];
  g.helped = true; g.helpedOn = a.id;
  sound.press('tap'); if (cue) sound.play(cue);
  tank.hop(a.id); tank.ring(at.x, at.y, at.z, at.size * 0.7);
}
function shooOff(id) {
  const f = play.flies.all.find((o) => o.id === id), p = flyAt(play, f, still.matches), left = shoo(play, id);
  sound.press('tap'); sound.play('brush'); tank.ring(p.x, p.y, p.z, 1.6);
  if (left === 'all') { g.line = cheer(teacher, clock(), 'shooed', scene()); sound.play('delivered'); }
}
function drawBook() {
  $('sheet').replaceChildren(...IDS.map((id) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `tag sticker${play.found.has(id) ? ' got' : ''}`; b.style.setProperty('--icon', `var(--ui-find_${id})`);
    b.setAttribute('aria-label', LINES[`find${id[0].toUpperCase()}${id.slice(1)}`].text);
    b.onclick = () => { if (want(play, colony, id)) { g.wanted = performance.now(); g.missed = 9; sound.press('start'); leave(); return; } sound.press('tap'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }; 
    return b;
  }), $('shut'));
}
$('album').onclick = () => { sound.press('tap'); setMode('album'); };
$('shut').onclick = () => { sound.press('back'); leave(); };
$('book').onclick = (e) => { if (e.target === $('book')) $('shut').click(); }; 


function joinAt(x, y) {
  const spots = openPlaces(colony.modules).map(([c, r]) => ({ c, r, ...tank.onScreen(c * MODULE.w, -(r + 0.5) * MODULE.h) }));
  const p = pickNearest(spots, x, y, Math.max(60, (tank.onScreen(MODULE.w, 0).x - tank.onScreen(0, 0).x) * 0.62));
  if (!p || !addModule(colony, p.c, p.r)) return;
  leave();
  g.view = joinedView(colony.home, lens(), { ...FRONT }, p.c, p.r);
  remember();
}
function rideWith(id) { sound.press('ride'); setMode('ride'); g.ride = id; }
$('next').onclick = () => { const a = starAnt(colony, g.ride); if (a) { sound.press('ride'); g.ride = a.id; } };
$('back').onclick = () => { sound.press('back'); leave(); };
$('home').onclick = () => { sound.press('tap'); g.spin = 0; g.view = { ...FRONT, yaw: Math.round(g.view.yaw / (2 * Math.PI)) * 2 * Math.PI }; };
$('module').onclick = () => { sound.press('tap'); setMode('join'); };
$('menu').onclick = () => { sound.press('tap'); setMode('pause'); };
$('go').onclick = () => { sound.press('back'); leave(); };
$('pause').onclick = (e) => { if (e.target === $('pause')) $('go').click(); }; 
$('watch').onclick = () => { sound.press('tap'); setMode('watch'); };
$('start').onclick = () => { sound.press('start'); setMode('home'); $('dish').querySelector('button')?.focus({ preventScroll: true }); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (DEEP.has(g.mode)) { sound.press('back'); leave(); } else if (g.mode === 'home') $('menu').click(); }
  const turn = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
  if (turn && (g.mode === 'home' || g.mode === 'ride')) { e.preventDefault(); g.view = turnView(colony.home, lens(), g.view, ...turn); }
  if (['+', '=', '-'].includes(e.key) && g.mode === 'home') zoomBy(e.key === '-' ? 0.8 : 1.25);
  if (e.key === 'f' && g.mode !== 'title') { const a = starAnt(colony, g.ride); if (a) rideWith(a.id); }
});



let inset = { left: 8, right: 8, top: 20, bottom: 118 }, signs = 0; 

const middle = () => tank.under((inset.left + innerWidth - inset.right) / 2, innerHeight / 2)?.x ?? tank.orbit?.x ?? 0;
function resize() {
  tank.resize(innerWidth, innerHeight, devicePixelRatio);
  
  const own = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  const bar = $('bar').offsetHeight || 110, band = own('--band'), beside = own('--beside'); 
  const sign = beside ? boxOf(document.querySelector('#title h1')) : null; signs = sign ? sign.x + sign.width : 0;
  inset = beside ? { left: $('twig').offsetLeft + beside, right: innerWidth - boxOf($('dish')).x + 8, top: 20, bottom: 16 } : { left: 8, right: 8, top: innerHeight > innerWidth ? 76 : 20, bottom: bar + 6 + band }; 
}
addEventListener('resize', resize);

function shot(t) {
  const { home } = colony, queen = queenAt(colony);
  if (g.mode === 'title') return aside(lens(), closeShot(home, queen.x + 3 * queen.m, queen.y + 3.8, innerWidth > innerHeight ? 16 : 22,  still.matches ? 0 : Math.sin(t * 0.12) * 0.3), signs / 2);
  if (g.mode === 'ride') { const a = colony.ants.find((o) => o.id === g.ride), r = a && tank.ride(a, g.view.yaw, g.line?.close); if (r) return r; }
  if (g.mode === 'join') return joinShot(home, lens(), Math.round(g.view.yaw / (2 * Math.PI)) * 2 * Math.PI, g.slide, g.from);
  if (g.mode === 'watch') return watchShot(t);
  return restShot(home, lens(), g.view);
}

function watchShot(t) {
  const { home } = colony, move = still.matches ? 0 : 1, turn = move ? Math.floor(g.shot / 24) % 4 : 0;
  if (turn === 1) {
    const now = colony.ants.find((a) => a.id === g.star), a = now && (now.carry || now.zone !== 'nest') ? now : starAnt(colony), r = a && (a.zone !== 'nest' || a.carry) && tank.ride(a, 0.2);
    if (r) { g.star = a.id; return r; }
  } else g.star = 0;
  if (turn === 3) { const r = home.room(colony.rooms[Math.floor(g.shot / 96) % colony.rooms.length]); return closeShot(home, r.x, r.y + 2.4, 20, Math.sin(t * 0.05) * 0.35); }
  const zoom = 1 + move * (0.04 + Math.sin(t * 0.03) * 0.04); 
  return restShot(home, tank.lens({ left: 8, right: 8, top: 16, bottom: 16 }), { x: move * Math.sin(t * 0.021) * 1.4, y: move * Math.sin(t * 0.017) * 0.8, zoom, yaw: move * Math.sin(t * 0.045) * 0.6, tilt: 0.12 });
}



const hourNow = () => { if (q.hour !== null) return q.hour; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function remember() { if (!q.any) keep(store, colony, { given: g.given, taught: taughtList(teacher), found: foundList(play) }, Date.now()); }
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  sound.hidden(document.hidden);
  if (document.hidden) { remember(); hiddenAt = Date.now(); return; }
  if (g.mode === 'watch') awake(true);
  if (hiddenAt && Date.now() - hiddenAt > 60e3 && !q.any) location.reload(); 
});
addEventListener('pagehide', remember);
setInterval(remember, 15000);

function news({ ants, rooms }) { 
  if (!ants && !rooms) return;
  $('newsAnts').textContent = `+${ants}`; $('news').hidden = !ants;
  setTimeout(() => { $('news').hidden = true; }, 7000);
}

let last = 0, owed = 0, shown = {};
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016), t = ms / 1000;
  last = ms;
  if (g.mode === 'pause' || g.mode === 'album') { talk(t, dt); tank.aim(shot(t), dt, 4.2); tank.draw(); g.frames++; return; } 
  owed = Math.min(owed + dt * q.speed, 1.5);
  while (owed >= STEP) { tank.before(colony); step(colony); owed -= STEP; }
  for (const e of takeEvents(colony)) react(e);
  think(play, colony, dt, { mode: g.mode, down: g.fingers.size > 0 || !!g.drag, sees: overAnt, shows: sees });
  tank.sync(colony, owed / STEP, dt); flies.draw(play, tank, dt, still.matches);
  if (g.mode === 'watch') g.shot += dt;
  if (g.spin && !g.fingers.size) { g.view = { ...g.view, yaw: g.view.yaw + g.spin * dt }; g.spin *= Math.exp(-dt * 3); if (Math.abs(g.spin) < 0.02) g.spin = 0; }
  tank.aim(shot(t), dt, g.mode === 'ride' ? 3.2 : g.mode === 'watch' ? 0.7 : g.fingers.size ? 14 : 4.2);
  if (Math.floor(t) !== shown.sec) { shown.sec = Math.floor(t); tank.daylight(hourNow()); air(); comeNear(); }
  controls();
  talk(t, dt);
  tank.draw();
  g.frames = (g.frames ?? 0) + 1;
}
function react(e) {
  sound.event(e, heard(e));
  tell(teacher, e, performance.now() / 1000);
  if (e.type === 'hatch') { const r = colony.home.rooms[0]; tank.ring(moundOf(r).x, r.y + 2, 0, 1.6); }
  if (e.type === 'room') { const r = colony.home.room(e.id); tank.ring(r.x, r.y + r.h / 2, 0, 4); }
  if (e.type === 'delivered') { const a = colony.ants.find((o) => o.id === e.id); if (a) tank.ring(a.x, a.y + 0.6, a.z, 0.9); }
}




const spot = (found) => (found?.ant ? tank.find(found.ant) : found?.queen ? queenSpot(colony) : found?.flies ? swarmSpot() : spotOf(colony, found));

const overAnt = (a) => [-4, 5.5].every((d) => { const p = tank.onScreen(a.x + d, 4, a.y); return p.z > 0 && p.x > 14 && p.x < innerWidth - 14 && p.y > 76 && p.y < innerHeight - inset.bottom; }); 
const swarmSpot = () => { const f = buzzing(play)[0]; return f ? { ...flyAt(play, f, still.matches), size: 2.2 } : null; };

function sees(found) {
  const at = spot(found), p = at && tank.onScreen(at.x, at.y, at.z);
  return !!p && p.z > 0 && p.x > inset.left + 4 && p.x < innerWidth - inset.right - 4 && p.y > 60 && p.y < innerHeight - inset.bottom;
}
const scene = () => ({ colony, mode: g.mode, ride: g.ride, given: g.given, care: g.care, zoom: g.view.zoom, turned: g.turned > 0.5, down: g.fingers.size > 0 || !!g.drag, sees,
  ask: play.ask && { ...play.ask, find: () => leads(play, colony) }, flies: buzzing(play).length, helped: g.helped, helpable: atWork(colony.ants.find((o) => o.id === g.ride) ?? {}) });
const controlOf = (name) => (name === 'dish' ? $('dish').querySelector('.leaf') : $(name));
function talk(t, dt) {
  const line = g.line = look(teacher, t, scene()), found = line?.find(), at = spot(found);
  if (line?.seek) spoken(play);
  let to = null;
  if (at) to = tank.onScreen(at.x, at.y, at.z);
  else if (found?.control) { const b = boxOf(controlOf(found.control)); if (b.width) to = { x: b.x + b.width / 2, y: b.y + b.height / 2, z: 1 }; }
  twig.show(line, to?.z > 0 ? to : null, dt);
  const asked = found?.control ?? ''; 
  if (shown.asked !== asked) { shown.asked = asked; for (const k of ['mist', 'brush', 'module']) $(k).classList.toggle('asked', k === asked); }
  if (!line) g.ringed = 0; else if (at && g.mode === 'home' && t > g.ringed) { g.ringed = t + 2.6; tank.ring(at.x, at.y, at.z, at.size); } 
  const her = g.mode === 'ride' && g.helpedOn !== g.ride && t > g.beat && colony.ants.find((o) => o.id === g.ride), work = her && atWork(her) && tank.find(her.id);
  if (work) { g.beat = t + 1.8; tank.ring(work.x, work.y, work.z, work.size); } 
}
$('twig').onclick = () => { sound.press('tap'); more(teacher, performance.now() / 1000, scene()); g.ringed = 0; };
$('say').onclick = () => { 
  const found = g.line?.find(), at = spot(found);
  sound.press('tap');
  if (g.line?.seek && play.ask) { play.ask.shown = true; g.ringed = 0; const way = spot(leads(play, colony)); if (way) fly(way.x, way.y, Math.max(3, g.view.zoom)); return; }
  if (found?.control) { const b = controlOf(found.control); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); b.addEventListener('animationend', () => b.classList.remove('no'), { once: true }); return; }
  if (g.mode !== 'home') return;
  if (found?.ant) rideWith(found.ant); else if (at) fly(at.x, at.y, 3);
};

function controls() { 
  g.care = care(colony, g.care);
  const set = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
  set('mist', g.care.mist, (v) => { $('mist').hidden = !v; });
  set('brush', g.care.brush, (v) => { $('brush').hidden = !v; });
  set('module', g.care.module, (v) => { $('module').hidden = !v; });
  set('moved', g.mode === 'home' && (Math.abs(g.view.zoom - 1) > 0.05 || Math.abs(g.view.x) + Math.abs(g.view.y) > 1 || Math.abs(Math.sin(g.view.yaw / 2)) > 0.15), (v) => { $('home').hidden = !v; });
  const a = g.ride && colony.ants.find((o) => o.id === g.ride);
  
  const now = performance.now();
  if (g.whose !== g.ride || now - g.whyAt > 1400) set('job', a ? reasonOf(a) : '', (v) => {
    g.whyAt = now; g.whose = g.ride;
    const [text, mark] = WORDS[v] ?? ['', 'ant'];
    $('why').textContent = text; $('mark').style.setProperty('--icon', `var(--ui-${mark})`);
  });
}

document.body.dataset.mode = g.mode;
document.body.classList.toggle('fed', g.given > 0);
drawDish(); resize();
if (opened.news) news(opened.news);
if (q.tank) setMode('watch');
{ 
  const hint = $('hint'); let trip = null, way = '';
  hint.src = leafArt.bramble;
  setInterval(() => {
    const leaf = g.given || g.mode !== 'home' || still.matches ? null : $('dish').querySelector('.leaf');
    if (!leaf) { trip?.cancel(); trip = null; way = ''; return; }
    const b = boxOf(leaf), keys = flight({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, tank.onScreen(FAR, 2)), now = JSON.stringify(keys);
    if (now === way) return;
    way = now;
    if (trip) trip.effect.setKeyframes(keys); else trip = hint.animate(keys, { duration: 3200, delay: 1200, iterations: Infinity });
  }, 250);
}
requestAnimationFrame(frame);
globalThis.__antics = { colony, tank, g, q, sound, play }; 
