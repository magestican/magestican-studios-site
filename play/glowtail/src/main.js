








import './lang.js'; 
import { t, tv } from '../../../web-engine/i18n/tr.js';
import { createState, enqueue, turnBack, boardOf, DIRS, step, tickMs, enterNextDepth } from './sim.js';
import { createTouch, chooseTurn, leadTurn } from './touch.js';
import { resumeDepth } from './resume.js';
import { DEPTHS } from './depths.js';
import { dateKey, seedFor, bestKey } from './daily.js';
import { titleRecord, deeperOf } from './titleRecord.js';
import { createRecorder, record, pack, unpack, keeps, ghostAt } from './ghost.js';
import { createRenderer } from './render.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { SFX_TAKES, MENU_CUES, MUSIC_TRACKS, cuesFor, trackFor, followSound, focusMoveCue } from './sound.js';



const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), Object.keys(SFX_TAKES), SFX_TAKES);
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES);
const music = createTrackMusic({ game: 'glowtail', manifestUrl: new URL('../assets/music/music.json', import.meta.url), trackIds: MUSIC_TRACKS });

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const view = createRenderer(canvas, { search: location.search });

const BEST_KEY = 'glowtail.best.v1';
const best = (() => { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch { return {}; } })();
const saveBest = () => { try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch {  } };

const MODES = ['dive', 'classic', 'daily'];
let mode = MODES.includes(params.get('mode')) ? params.get('mode') : 'dive';
let runDay = new Date(); 


const GHOST_KEY = (m) => `glowtail.ghost.v1.${m}${hard ? '.hard' : ''}`;
let ghost = null;
let recorder = createRecorder();
function loadGhost() {
  try {
    const raw = JSON.parse(localStorage.getItem(GHOST_KEY(mode)));
    const g = unpack(raw);
    return g && raw.slot === bestKey(mode, runDay, hard) ? g : null;
  } catch { return null; }
}
function saveGhost() {
  if (resumed) return; 
  if (!keeps(ghost, state.score)) return;
  try { localStorage.setItem(GHOST_KEY(mode), JSON.stringify({ ...pack(recorder, state.score), slot: bestKey(mode, runDay, hard) })); } catch {  }
}

let gentle = params.get('gentle') === '0' ? false : params.get('gentle') === '1' || best.gentle !== false;

let hard = params.get('hard') === '1' || best.hard === true;
let state = newState();
let running = false;
let paused = false;
let acc = 0;
let timeScale = 1, slowUntil = 0;
let descendAt = 0;

function newState(from = null) {
  if (from !== null) return createState({ mode, depth: from, seed: Math.floor(Math.random() * 1e9), gentle, hard }); 
  const depth = Math.max(0, Math.min(DEPTHS.length - 1, (parseInt(params.get('depth'), 10) || 1) - 1));
  if (mode === 'daily') return createState({ mode: 'dive', depth: 0, seed: seedFor(dateKey(runDay)), gentle, hard });
  const seed = parseInt(params.get('seed'), 10) || Math.floor(Math.random() * 1e9);
  return createState({ mode, depth, seed, gentle, hard });
}


const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', (e) => {
  focusVia = 'key'; 
  if (KEYS[e.code]) {
    e.preventDefault();
    if (running && !paused) enqueue(state, KEYS[e.code]);
    else if (e.code.startsWith('Arrow')) moveFocus(e.code === 'ArrowUp' || e.code === 'ArrowLeft' ? -1 : 1); 
    return;
  }
  
  
  
  if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest?.('button, a')) {
    if (!$('title').hidden) { e.preventDefault(); start(); } else if (!$('over').hidden) { e.preventDefault(); start(resumeFrom); }
  }
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
});



const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const ARROW_DEG = { up: 0, right: 90, down: 180, left: 270 };
const TAP_SLACK_CELLS = 1.5; 
function chevron(x, y, dir) { 
  const el = document.createElement('div');
  el.className = 'turnMark';
  el.style.cssText = `left:${x}px;top:${y}px;--deg:${ARROW_DEG[dir]}deg`;
  document.body.append(el);
  setTimeout(() => el.remove(), 450);
}

function cellPx() {
  const head = state.snake[0];
  const p = view.screenOf(state, head);
  let px = Infinity; 
  for (const dir of p ? Object.keys(DIRS) : []) {
    const n = boardOf(state).next(head, state.frame, dir);
    const q = n && !n.crossed && view.screenOf(state, n.cell);
    const d = q ? Math.hypot(q.x - p.x, q.y - p.y) : 0;
    if (d > 4) px = Math.min(px, d);
  }
  return Number.isFinite(px) ? px : 22;
}
const touch = createTouch({
  onSteer(g) {
    if (!running || paused || state.phase !== 'play') return;
    const heading = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
    let { dx, dy } = g, slack;
    if (g.kind === 'tap') {
      const head = view.screenOf(state, state.snake[0]);
      if (!head) return;
      dx = g.x - head.x; dy = g.y - head.y;
      const cell = cellPx();
      if (Math.hypot(dx, dy) < cell * 0.7) return; 
      slack = cell * TAP_SLACK_CELLS;
    } else slack = g.first ? Math.max(14, Math.max(Math.abs(dx), Math.abs(dy)) * 0.5) : Infinity;
    const dir = chooseTurn(heading, dx, dy, slack);
    if (dir && (dir === OPPOSITE[heading] ? turnBack(state) : enqueue(state, dir))) chevron(g.x, g.y, dir);
  },
  onUndo() { state.queue.length = 0; },
});





function followLead(now) {
  const lead = running && !paused && state.phase === 'play' ? touch.lead(now) : null;
  if (!lead || state.queue.length) return;
  const head = view.screenOf(state, state.snake[0]);
  if (!head) return;
  const dir = leadTurn(state.dir, lead.x - head.x, lead.y - head.y, cellPx());
  if (dir && (dir === OPPOSITE[state.dir] ? turnBack(state) : enqueue(state, dir))) chevron(lead.x, lead.y, dir);
}
canvas.addEventListener('pointerdown', (e) => { if (running && !paused) touch.down(e, performance.now()); });
canvas.addEventListener('pointermove', (e) => { if (running && !paused) touch.move(e, performance.now()); });
canvas.addEventListener('pointerup', (e) => touch.up(e, performance.now()));
canvas.addEventListener('pointercancel', (e) => touch.cancel(e, performance.now()));
canvas.addEventListener('contextmenu', (e) => e.preventDefault()); 


const handMarks = [];
function syncHands(now) {
  const hands = running && !paused ? touch.hands(now, cellPx() * 1.2) : [];
  while (handMarks.length < hands.length) {
    const el = document.createElement('div');
    el.className = 'handMark';
    document.body.append(el);
    handMarks.push(el);
  }
  handMarks.forEach((el, i) => {
    const h = hands[i];
    el.hidden = !h;
    if (h) el.style.cssText = `left:${h.x}px;top:${h.y}px;--r:${h.r}px`;
  });
  state.hands = null;
  if (!hands.length) return;
  state.hands = new Map();
  const B = boardOf(state);
  for (let k = 0; k < B.size; k++) {
    const c = B.cell(k);
    const p = view.screenOf(state, c);
    if (p && hands.some((h) => Math.hypot(p.x - h.x, p.y - h.y) <= h.r)) state.hands.set(k, c);
  }
}


let padLast = '';
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    let dir = '';
    const b = (i) => p.buttons[i] && p.buttons[i].pressed;
    if (b(12) || p.axes[1] < -0.6) dir = 'up';
    else if (b(13) || p.axes[1] > 0.6) dir = 'down';
    else if (b(14) || p.axes[0] < -0.6) dir = 'left';
    else if (b(15) || p.axes[0] > 0.6) dir = 'right';
    const fresh = dir && dir !== padLast;
    padLast = dir;
    const down = [0, 1, 9].filter((i) => b(i));
    const pressed = (i) => down.includes(i) && !padHeld.includes(i);
    padHeld = down;
    if (running && !paused) {
      if (fresh) enqueue(state, dir);
      if (pressed(9)) togglePause();
      return;
    }
    
    
    if (fresh) focusVia = 'pad';
    if (fresh) moveFocus(dir === 'up' || dir === 'left' ? -1 : 1);
    if (pressed(0)) {
      const scr = visibleScreen();
      const f = document.activeElement;
      if (scr && f && scr.contains(f) && f.matches('button, a')) f.click();
      else if (scr) scr.querySelector('.big')?.click();
    }
    if (pressed(1)) padBack();
    if (pressed(9) && paused) togglePause();
    return;
  }
}
let padHeld = [];
const visibleScreen = () => SCREENS.map($).find((el) => !el.hidden) || null;
function moveFocus(delta) {
  const scr = visibleScreen();
  if (!scr) return;
  const items = [...scr.querySelectorAll('button, a')].filter((n) => !n.hidden && n.offsetParent !== null);
  if (!items.length) return;
  const at = items.indexOf(document.activeElement);
  const next = at < 0 ? 0 : (at + delta + items.length) % items.length;
  items[next].focus();
}


let focusVia = null;
let lastFocusCue = -Infinity;
addEventListener('pointerdown', () => { focusVia = 'pointer'; }, { capture: true });
addEventListener('focusin', (e) => {
  const to = e.target;
  if (!to?.matches?.('button, a') || !SCREENS.some((s) => $(s).contains(to))) return;
  const now = performance.now();
  const cue = focusMoveCue({ from: e.relatedTarget, to, via: focusVia, since: now - lastFocusCue });
  if (!cue) return;
  lastFocusCue = now;
  ui.play(cue);
});
function padBack() {
  if (paused) togglePause();
  else if (!$('over').hidden) $('menu').click();
}








const SCREENS = ['title', 'over', 'pause'];
function leave(el) {
  const ghost = el.cloneNode(true);
  for (const n of [ghost, ...ghost.querySelectorAll('[id],[autofocus]')]) { n.removeAttribute('id'); n.removeAttribute('autofocus'); }
  ghost.classList.remove('enter');
  ghost.classList.add('leaving');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  el.after(ghost);
  const done = () => ghost.remove();
  ghost.addEventListener('animationend', (e) => { if (e.target === ghost) done(); });
  setTimeout(done, 600);
}
function enter(el) {
  let i = 0;
  for (const c of el.querySelectorAll(':scope > :not(.bubbles), :scope > .row > *')) {
    if (!c.classList.contains('row')) c.style.setProperty('--i', String(i++));
  }
  el.classList.remove('enter');
  void el.offsetWidth; 
  el.classList.add('enter');
}
function show(id) {
  for (const s of SCREENS) {
    const el = $(s);
    const want = s === id;
    if (!want && !el.hidden) leave(el);
    if (want && el.hidden) { el.hidden = false; enter(el); }
    else el.hidden = !want;
  }
  $('hud').hidden = id === 'title';
  if (id === 'title') syncRecord();
  
  focusVia = 'screen'; 
  if (id) $(id).querySelector('.big')?.focus({ preventScroll: true });
}

function syncRecord() { $('record').textContent = titleRecord(best, dateKey(new Date()), DEPTHS.map((d) => d.name)); }
syncRecord();
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;


{
  const box = document.createElement('div');
  box.className = 'bubbles';
  box.setAttribute('aria-hidden', 'true');
  for (let k = 0; k < 14; k++) {
    const b = document.createElement('span');
    b.style.cssText = `--x:${(k * 37 + 11) % 100}%;--s:${6 + (k * 5) % 14}px;--d:${7 + (k * 3) % 8}s;--w:${-((k * 1.7) % 9).toFixed(1)}s`;
    box.append(b);
  }
  $('title').prepend(box);
}


function countUp(el, to) {
  if (reduceMotion() || to <= 0) { el.textContent = to.toLocaleString(); return; }
  const t0 = performance.now();
  const ms = Math.min(1100, 400 + to * 2);
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = Math.round(to * (1 - (1 - k) ** 3)).toLocaleString();
    if (k < 1) requestAnimationFrame(tick);
  };
  el.textContent = '0';
  requestAnimationFrame(tick);
}


function syncMusic() {
  const track = trackFor({ running, mode: state.mode, depthIndex: state.depthIndex });
  if (music.track() !== track) music.setTrack(track);
  followSound(music, uiSoundOn());
}
function drawSound() {
  const on = uiSoundOn();
  for (const b of document.querySelectorAll('.soundToggle')) {
    b.textContent = on ? t('Sound on') : t('Sound off');
    b.setAttribute('aria-pressed', String(on));
  }
}
for (const b of document.querySelectorAll('.soundToggle')) {
  b.addEventListener('click', () => {
    setUiSound(!uiSoundOn());
    drawSound();
    ui.play('tap');
    followSound(music, uiSoundOn());
  });
}
drawSound();






syncMusic();
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => syncMusic(), { once: true, capture: true });

let resumeFrom = null, resumed = false; 
function start(from = null) {
  ui.play('start');
  runDay = new Date();
  state = newState(from);
  resumed = from !== null;
  ghost = loadGhost();
  recorder = createRecorder();
  view.reset();
  view.setDepth(state.depth, true);
  acc = 0; timeScale = 1; descendAt = 0;
  running = true; paused = false;
  touch.clear();
  show(null);
  if (mode === 'daily') banner(t('Today\'s dive'), ghost ? t('{date} - race your ghost', { date: dateKey(runDay) }) : dateKey(runDay));
  else banner(state.mode === 'classic' ? t('Classic') : tv(state.depth.name), state.mode === 'classic' ? t('Wrap board - eat, grow, circle') : t('Depth {n} of {total}', { n: state.depthIndex + 1, total: DEPTHS.length }));
  hud();
  syncMusic();
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  touch.clear();
  ui.play(paused ? 'pause' : 'resume');
  show(paused ? 'pause' : null);
}

let bannerTimer = 0;
function banner(big, small) {
  $('bannerBig').textContent = big;
  $('bannerSmall').textContent = small || '';
  $('banner').classList.remove('on');
  void $('banner').offsetWidth;
  $('banner').classList.add('on');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => $('banner').classList.remove('on'), 2200);
}

function popup(text, kind) {
  const el = document.createElement('div');
  el.className = `pop ${kind || ''}`;
  el.textContent = text;
  $('pops').appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function hud() {
  $('score').textContent = state.score.toLocaleString();
  const key = bestKey(mode, runDay, hard);
  $('best').textContent = t('Best {n}', { n: (best[key] || 0).toLocaleString() });
  if (state.mode === 'classic') {
    $('depth').textContent = t('Classic - length {n}', { n: state.snake.length });
    $('quota').style.setProperty('--fill', '0');
    $('quotaWrap').hidden = true;
  } else {
    $('quotaWrap').hidden = false;
    $('depth').textContent = `${state.depthIndex + 1}. ${tv(state.depth.name)}`;
    $('quota').style.setProperty('--fill', String(Math.min(1, state.eatenInDepth / state.depth.quota)));
    $('quotaText').textContent = `${Math.min(state.eatenInDepth, state.depth.quota)} / ${state.depth.quota}`;
  }
}

function vibrate(ms) { if (navigator.vibrate && matchMedia('(pointer: coarse)').matches) navigator.vibrate(ms); }

function handle(events) {
  if (!events.length) return;
  view.onEvents(events, state);
  for (const cue of cuesFor(events)) sfx.play(cue);
  for (const e of events) {
    if (e.type === 'bite') { popup(`+${e.points}`); vibrate(12); }
    if (e.type === 'nearMiss') {
      popup(t('Close!'), 'near');
      if (timeScale >= 1) { timeScale = 0.55; slowUntil = performance.now() + 220; } 
      vibrate(8);
    }
    if (e.type === 'handTurn') vibrate(6);
    if (e.type === 'flinch') vibrate(6); 
    if (e.type === 'encircle') {
      popup(e.count > 1 ? t('CIRCLED x{n}  +{points}', { n: e.count, points: e.points.toLocaleString() }) : t('CIRCLED  +{points}', { points: e.points }), 'big');
      timeScale = 0.3; slowUntil = performance.now() + 450; 
      vibrate([20, 40, 30]);
    }
    if (e.type === 'shoal' && e.first) {
      view.showGhostLoop(e.centre, state);
      banner(t('A shoal!'), t('Circle it with your body to catch them all'));
    }
    if (e.type === 'descend') {
      descendAt = performance.now() + 2400;
      const next = DEPTHS[e.to];
      setTimeout(() => view.setDepth(next), 600);
      banner(t('Diving deeper'), tv(next.name));
    }
    if (e.type === 'surface') finish(true);
    if (e.type === 'death') { vibrate([40, 60, 80]); const run = state; setTimeout(() => { if (running && state === run) finish(false); }, 1300); } 
  }
  hud();
}

function finish(won) {
  running = false;
  const key = bestKey(mode, runDay, hard);
  const isBest = state.score > (best[key] || 0);
  if (isBest) best[key] = state.score;
  if (state.mode !== 'classic') best.deepest = deeperOf(best.deepest, state.depthIndex); 
  saveBest();
  saveGhost();
  $('overTitle').textContent = won ? t('You reached the surface!') : t('Lights out');
  $('overScore').textContent = state.score.toLocaleString();
  const bestLine = isBest ? t('New best!') : t('Best {n}', { n: (best[key] || 0).toLocaleString() });
  $('overBest').textContent = mode === 'daily' ? t('{line} - today\'s dive {date}', { line: bestLine, date: dateKey(runDay) }) : bestLine;
  $('overDepth').textContent = state.mode === 'classic'
    ? t('Length {n}', { n: state.snake.length })
    : t('Reached {name} (depth {n} of {total})', { name: tv(state.depth.name), n: state.depthIndex + 1, total: DEPTHS.length });
  resumeFrom = resumeDepth({ mode, won, depthIndex: state.depthIndex });
  $('again').textContent = resumeFrom === null ? t('Dive again') : t('Keep going from {name}', { name: tv(state.depth.name) });
  $('restart').hidden = resumeFrom === null;
  $('overChain').textContent = state.bestChain > 1 ? t('Biggest circle: {n} at once', { n: state.bestChain }) : t('Tip: circle a shoal with your body to catch it all at once');
  setTimeout(() => { show('over'); countUp($('overScore'), state.score); syncMusic(); }, won ? 2600 : 0);
  hud();
}


for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', () => { mode = b.dataset.mode; start(); });
}
$('again').addEventListener('click', () => start(resumeFrom));
$('restart').addEventListener('click', () => start());
function toTitle() { ui.play('back'); running = false; paused = false; show('title'); syncGentle(); syncHard(); syncMusic(); hud(); }
$('menu').addEventListener('click', toTitle);

$('quit').addEventListener('click', toTitle);
$('resume').addEventListener('click', togglePause);
$('pauseBtn').addEventListener('click', togglePause);
function syncGentle() { $('gentle').setAttribute('aria-pressed', String(gentle)); $('gentle').textContent = gentle ? t('Gentle speed: on') : t('Gentle speed: off'); }
$('gentle').addEventListener('click', () => { ui.play('tap'); gentle = !gentle; best.gentle = gentle; saveBest(); syncGentle(); });
syncGentle();
function syncHard() {
  $('hard').setAttribute('aria-pressed', String(hard));
  $('hard').textContent = hard ? t('Hard mode: on') : t('Hard mode: off');
  $('hard').title = hard ? t('No slow-down near danger, no second chance: any hit ends the run') : t('Off: the eel slows near danger and gets a second chance');
}
$('hard').addEventListener('click', () => { ui.play('tap'); hard = !hard; best.hard = hard; saveBest(); syncHard(); });
syncHard();
addEventListener('blur', () => { if (running && !paused) togglePause(); });
addEventListener('resize', () => view.resize());


view.setDepth(state.depth, true);
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dtReal = Math.min(0.05, (now - last) / 1000);
  last = now;
  pollPad();
  syncHands(now);
  followLead(now);
  if (timeScale < 1 && now > slowUntil) timeScale = Math.min(1, timeScale + 0.08);
  const dt = dtReal * timeScale;
  if (running && !paused) {
    if (state.phase === 'play') {
      acc += dt * 1000;
      let guard = 0;
      while (acc >= tickMs(state) && state.phase === 'play' && guard++ < 4) {
        acc -= tickMs(state);
        handle(step(state));
        record(recorder, state);
      }
    } else if (state.phase === 'descend' && descendAt && now >= descendAt) {
      enterNextDepth(state);
      descendAt = 0; acc = 0;
      banner(tv(state.depth.name), t('Depth {n} of {total}', { n: state.depthIndex + 1, total: DEPTHS.length }));
      hud();
      syncMusic();
    }
  }
  const alpha = state.phase === 'play' ? Math.min(1, acc / tickMs(state)) : 1;
  view.frame(state, alpha, paused ? 0 : dt, { idle: !running, pace: running ? ghostAt(ghost, state.tick, state.depthIndex) : null, tickMs: tickMs(state) });
  view.measure(dtReal);
}
requestAnimationFrame(loop);

show('title');
enter($('title')); 
if (params.get('autostart') === '1') start();

window.__glowtail = { get state() { return state; }, start };
