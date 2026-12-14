


import { createState, step, botInput, stars, CLIMBS, DT } from './sim.js';
import { createRenderer } from './render.js';
import { steerTarget, progress, metres, clock, starText } from './view.js';
import { initial, go, runs, veilFor } from './screens.js';
import { loadSave, writeSave, recordRun, isUnlocked, continueClimb, isFirstVisit } from './save.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { SFX_NAMES, SFX_TAKES, UI_NAMES, UI_TAKES, cuesFor, followSound, musicDuckFor } from './sound.js';



const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), SFX_NAMES, SFX_TAKES);
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), UI_NAMES, UI_TAKES);

const music = createTrackMusic({ game: 'emberrise', manifestUrl: new URL('../assets/music/music.json', import.meta.url), trackIds: ['main'] });

const ACT_CUE = { start: 'start', climbs: 'select', pick: 'start', pause: 'pause', resume: 'select', back: 'back', retry: 'start', next: 'start' };

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = createRenderer(canvas, { reducedMotion });
const storage = (() => { try { return window.localStorage; } catch { return null; } })();

let save = loadSave(storage);
let st = initial();
let world = null; 
let attract = null; 
let attractSeed = 1 + Math.floor(Math.random() * 1000);
let lastRun = 0;


const keys = { left: false, right: false };
let touchX = null; 
let flareQueued = false;

function onPointer(ev) {
  if (!runs(st)) return;
  touchX = steerTarget(renderer.layout, ev.clientX);
}
canvas.addEventListener('pointerdown', (ev) => {
  onPointer(ev); 
  try { canvas.setPointerCapture(ev.pointerId); } catch {  }
});
canvas.addEventListener('pointermove', (ev) => { if (touchX != null || (ev.pointerType === 'mouse' && ev.buttons)) onPointer(ev); });
const lift = () => { touchX = null; };
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

const flareBtn = $('flareBtn');
flareBtn.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); flareQueued = true; });


let flareBox = null;
function flareGauge(s) {
  if (flareBtn.hidden || !s || s === attract) return null;
  if (!flareBox) {
    const r = flareBtn.getBoundingClientRect();
    if (!r.width) return null;
    flareBox = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
  }
  return { ...flareBox, fill: s.flare };
}

addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; if (runs(st)) ev.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; if (runs(st)) ev.preventDefault(); }
  else if ((k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') && runs(st)) { flareQueued = true; ev.preventDefault(); }
  else if (k === 'Escape' || k === 'p' || k === 'P' || (k === 'Backspace' && st.screen !== 'title')) {
    if (st.screen !== 'title') { ev.preventDefault(); act('back'); }
  }
});
addEventListener('keyup', (ev) => {
  const k = ev.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
});

function readInput() {
  const axis = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const input = { axis, target: axis ? null : touchX, flare: flareQueued };
  flareQueued = false;
  return input;
}


const SCREEN_IDS = ['title', 'select', 'pause', 'tally', 'fallen'];
const PRIMARY = { title: 'startBtn', pause: null, tally: 'nextBtn', fallen: null, select: null };

function act(action) {
  const before = st;
  st = go(st, action, save);
  if (st === before) return;
  const cue = ACT_CUE[typeof action === 'string' ? action : action.type];
  if (cue) ui.play(cue);
  const dip = musicDuckFor(typeof action === 'string' ? action : action.type);
  if (dip) music.duck(dip.depth, dip.ms);
  if (st.screen === 'tally') starStamps(stars(world));
  
  if (before.screen === 'title' && st.screen !== 'title') history.pushState({ emberrise: true }, '');
  if (st.run !== lastRun) startRun(st.climb);
  show();
}

addEventListener('popstate', () => {
  if (st.screen === 'title') return;
  act('back');
  if (st.screen !== 'title') history.pushState({ emberrise: true }, '');
});

document.addEventListener('visibilitychange', () => { if (document.hidden && runs(st)) act('pause'); });

function startRun(index) {
  lastRun = st.run;
  world = createState(index, { seed: 1 + Math.floor(Math.random() * 1e6), difficulty: save.difficulty });
  renderer.reset();
  touchX = null;
  flareQueued = false;
}

function show() {
  for (const id of SCREEN_IDS) $(id).hidden = st.screen !== id;
  const playing = st.screen === 'play';
  $('hud').hidden = !(playing || st.screen === 'pause');
  flareBtn.hidden = !playing;
  if (st.screen === 'title') fillTitle();
  if (st.screen === 'select') fillSelect();
  if (st.screen === 'tally') fillTally();
  if (st.screen === 'fallen') fillFallen();
  const focusId = PRIMARY[st.screen];
  const el = focusId ? $(focusId) : document.querySelector(`#${st.screen} .plate`);
  if (el && !playing) el.focus({ preventScroll: true });
  if (playing) canvas.focus?.();
}

function fillTitle() {
  const i = continueClimb(save);
  $('startSub').textContent = isFirstVisit(save) ? '' : `Continue · ${CLIMBS[i].name}`;
}

function fillSelect() {
  const list = $('climbList');
  list.textContent = '';
  CLIMBS.forEach((c, i) => {
    const rec = save.climbs[i];
    const open = isUnlocked(save, i);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'plate climb';
    b.disabled = !open;
    const meta = !open ? `Finish ${CLIMBS[i - 1].name} to reach it`
      : rec.done ? `Best ${clock(rec.bestTime)} · ${metres(rec.bestHeight)} m`
      : rec.bestHeight ? `Best height ${metres(rec.bestHeight)} m of ${metres(c.goal)} m` : `${metres(c.goal)} m to the top`;
    b.innerHTML = `<span class="nm"></span><span class="st"></span><span class="meta"></span>`;
    b.querySelector('.nm').textContent = `${i + 1}. ${c.name}`;
    b.querySelector('.st').textContent = open ? starText(rec.stars) : '\u{1F512}';
    b.querySelector('.meta').textContent = meta;
    b.addEventListener('click', () => act({ type: 'pick', index: i }));
    list.appendChild(b);
  });
  for (const d of document.querySelectorAll('#diffRow [data-diff]')) d.setAttribute('aria-pressed', String(d.dataset.diff === save.difficulty));
}

function stat(dl, rows) {
  dl.textContent = '';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.append(dt, dd);
  }
}

function fillTally() {
  const c = CLIMBS[st.climb];
  const n = stars(world);
  $('tallyName').textContent = `${c.name} climbed!`;
  $('tallyStars').textContent = starText(n);
  stat($('tallyStats'), [
    ['Time', `${clock(world.clearT)}  (par ${clock(c.par)})`],
    ['Sparks', String(world.sparksTotal)],
    ['Lanterns lost', String(world.lanternsLost)],
    ['Best time', clock(save.climbs[st.climb].bestTime)],
  ]);
  const nb = $('nextBtn');
  nb.textContent = st.climb + 1 < CLIMBS.length ? 'Next climb' : 'All climbs';
  if (st.climb + 1 < CLIMBS.length) {
    const small = document.createElement('small');
    small.textContent = CLIMBS[st.climb + 1].name;
    nb.appendChild(small);
  }
}



let stampTimers = [];
function starStamps(n) {
  for (const t of stampTimers) clearTimeout(t);
  stampTimers = Array.from({ length: n }, (_, i) => setTimeout(() => { if (st.screen === 'tally') ui.play('star'); }, 900 + i * 450));
}

function fillFallen() {
  const c = CLIMBS[st.climb];
  stat($('fallenStats'), [
    ['Height', `${metres(world.best)} m of ${metres(c.goal)} m`],
    ['Best height', `${metres(save.climbs[st.climb].bestHeight)} m`],
  ]);
}


let keyNav = false;
addEventListener('keydown', (ev) => { keyNav = ev.key === 'Tab' || ev.key.startsWith('Arrow'); }, true);
addEventListener('pointerdown', () => { keyNav = false; }, true);
document.addEventListener('focusin', (ev) => { if (keyNav && ev.target.closest?.('button')) ui.play('focus'); });

for (const b of document.querySelectorAll('[data-act]')) b.addEventListener('click', () => act(b.dataset.act));
$('startBtn').addEventListener('click', () => act('start'));
$('climbsBtn').addEventListener('click', () => act('climbs'));
$('pauseBtn').addEventListener('click', () => act('pause'));




function drawSound() {
  const on = uiSoundOn();
  for (const b of document.querySelectorAll('[data-sound]')) { b.textContent = on ? 'Sound: on' : 'Sound: off'; b.setAttribute('aria-pressed', String(on)); }
}
for (const b of document.querySelectorAll('[data-sound]')) {
  b.addEventListener('click', () => { setUiSound(!uiSoundOn()); drawSound(); followSound(music, uiSoundOn()); ui.play('select'); });
}
addEventListener('pointerdown', () => followSound(music, uiSoundOn()), { once: true });
addEventListener('keydown', () => followSound(music, uiSoundOn()), { once: true });
drawSound();
for (const d of document.querySelectorAll('#diffRow [data-diff]')) {
  d.addEventListener('click', () => { ui.play('select'); save.difficulty = d.dataset.diff; writeSave(storage, save); fillSelect(); });
}


let hudKey = '';
function hud(s) {
  const key = `${s.lanterns}|${metres(s.best)}|${s.sparksHeld}|${s.flare >= 1}|${Math.round(s.flare * 20)}`;
  if (key !== hudKey) {
    hudKey = key;
    const max = s.difficulty.lanterns;
    $('lanterns').innerHTML = '●'.repeat(Math.max(0, s.lanterns)) + `<span class="out">${'●'.repeat(Math.max(0, max - s.lanterns))}</span>`;
    $('height').firstChild.nodeValue = String(metres(s.best));
    $('sparks').textContent = `✦ ${s.sparksHeld}`;
    flareBtn.style.setProperty('--f', String(s.flare));
    flareBtn.classList.toggle('ready', s.flare >= 1);
  }
  $('bar').style.setProperty('--p', String(progress(s)));
}


function newAttract() {
  attract = createState(0, { seed: attractSeed++, difficulty: 'gentle' });
}

function resize() {
  renderer.resize(innerWidth, innerHeight, devicePixelRatio || 1);
  flareBox = null;
  
  const L = renderer.layout;
  document.documentElement.style.setProperty('--fx', `${L.offX}px`);
  document.documentElement.style.setProperty('--fw', `${L.fieldW}px`);
}
addEventListener('resize', resize);
resize();

let acc = 0;
let prev = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  time += dt;
  acc += dt;
  const playing = runs(st) && world;
  const s = playing || st.screen === 'pause' || st.screen === 'tally' || st.screen === 'fallen' ? world : attract;
  if (playing) {
    while (acc >= DT) {
      acc -= DT;
      step(world, readInput());
      for (const c of cuesFor(world.events)) sfx.play(c.cue, c.rate);
      renderer.onEvents(world);
      if (world.done || world.failed) {
        save = recordRun(save, st.climb, { done: world.done, stars: stars(world), time: world.clearT, height: world.best });
        writeSave(storage, save);
        act(world.done ? 'clear' : 'fail');
        acc = 0;
        break;
      }
    }
    hud(world);
  } else if (s === attract) {
    if (!attract || attract.done || attract.failed) newAttract();
    while (acc >= DT) {
      acc -= DT;
      const b = botInput(attract);
      step(attract, { target: b.target, flare: b.flare });
      renderer.onEvents(attract);
    }
  } else {
    acc = 0;
  }
  renderer.tick(dt);
  
  const veil = veilFor(st.screen);
  renderer.draw(s || attract, { veil, time, flare: flareGauge(s) });
  requestAnimationFrame(frame);
}

newAttract();
show();
requestAnimationFrame(frame);

window.__emberrise = { get state() { return st; }, get world() { return world; }, act };
