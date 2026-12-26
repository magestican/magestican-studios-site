


import { createState, step, botInput, stars, CLIMBS, DT, NIGHT, NIGHT_INDEX } from './sim.js';
import { createRenderer } from './render.js';
import { fieldX, progress, metres, clock, starText, gaugeBox } from './view.js';
import { createSteer, TAP_SLOP } from './steer.js';
import { initial, go, runs, frozen, veilFor } from './screens.js';
import { sceneFor } from './story.js';
import { loadSave, writeSave, recordRun, isUnlocked, continueClimb, isFirstVisit, markSeen, isNightOpen, recordNight } from './save.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { SFX_NAMES, SFX_TAKES, UI_NAMES, UI_TAKES, cuesFor, followSound, musicDuckFor } from './sound.js';
import { stageBand, attractCam, warmAttract } from './attract.js';



const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), SFX_NAMES, SFX_TAKES);
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), UI_NAMES, UI_TAKES);

const music = createTrackMusic({ game: 'emberrise', manifestUrl: new URL('../assets/music/music.json', import.meta.url), trackIds: ['main'] });

const ACT_CUE = { start: 'start', climbs: 'select', pick: 'start', pause: 'pause', resume: 'select', back: 'back', retry: 'start', next: 'start', night: 'start', settings: 'select' };
const climbOf = (i) => (i === NIGHT_INDEX ? NIGHT : CLIMBS[i]);

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const emberSprite = new Image();
emberSprite.decoding = 'async';
emberSprite.src = new URL('../assets/brand/ember.png', import.meta.url).href;
const renderer = createRenderer(canvas, { reducedMotion, emberSprite });
const storage = (() => { try { return window.localStorage; } catch { return null; } })();

let save = loadSave(storage);

const still = () => reducedMotion || save.reduceMotion;
function applyMotion() {
  renderer.setReducedMotion(still());
  document.documentElement.classList.toggle('reduce', save.reduceMotion);
}
applyMotion();
let st = initial();
let world = null; 
let attract = null; 
let attractSeed = 1 + Math.floor(Math.random() * 1000);
let lastRun = 0;


const keys = { left: false, right: false };
const steer = createSteer(); 
let flareQueued = false;

const flareBtn = $('flareBtn');
const isMouse = (ev) => ev.pointerType === 'mouse';
let flareTap = null; 

for (const el of [canvas, flareBtn]) {
  el.addEventListener('pointerdown', (ev) => {
    if (!runs(st)) return;
    ev.preventDefault();
    if (isMouse(ev)) { flareQueued = true; return; } 
    steer.down(ev.pointerId, fieldX(renderer.layout, ev.clientX), world.ember.x);
    if (el === flareBtn) flareTap = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    try { el.setPointerCapture(ev.pointerId); } catch {  }
  });
  el.addEventListener('pointermove', (ev) => {
    if (isMouse(ev)) return;
    if (flareTap?.id === ev.pointerId && Math.hypot(ev.clientX - flareTap.x, ev.clientY - flareTap.y) > TAP_SLOP) flareTap = null;
    if (runs(st)) steer.move(ev.pointerId, fieldX(renderer.layout, ev.clientX));
  });
  const lift = (ev) => {
    if (flareTap?.id === ev.pointerId) { if (ev.type === 'pointerup' && runs(st)) flareQueued = true; flareTap = null; }
    steer.up(ev.pointerId);
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
}
addEventListener('pointermove', (ev) => { if (isMouse(ev) && runs(st)) steer.point(fieldX(renderer.layout, ev.clientX)); });

function letGo() { keys.left = false; keys.right = false; flareTap = null; flareQueued = false; steer.clear(); }
addEventListener('blur', letGo);


let flareBox = null;
function flareGauge(s) {
  if (flareBtn.hidden || !s || s === attract) return null;
  if (!flareBox) {
    const r = flareBtn.getBoundingClientRect();
    if (!r.width) return null;
    flareBox = gaugeBox(r, canvas.getBoundingClientRect()); 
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



const BOT = new URLSearchParams(location.search).get('bot') === '1';

function readInput() {
  if (BOT && world) { const b = botInput(world); flareQueued = false; return { axis: 0, target: b.target, flare: b.flare }; }
  const axis = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const input = { ...steer.read(axis), flare: flareQueued };
  flareQueued = false;
  return input;
}




const SKIN = 'skin-kiln_iron-';
const skin = (el) => el.classList.add(SKIN + (el.classList.contains('big') ? 'button_primary' : 'button_secondary'));
for (const p of document.querySelectorAll('.plate')) skin(p);
const SCREEN_IDS = ['title', 'select', 'pause', 'tally', 'fallen', 'talk', 'settings'];
const PRIMARY = { title: 'startBtn', pause: null, tally: 'nextBtn', fallen: null, select: null, talk: 'talk', settings: null };

const sectionFor = (screen) => (screen === 'story' || screen === 'dawn' ? 'talk' : screen);
let dawnAt0 = 0;
let dawned = false; 

function act(action) {
  const before = st;
  st = go(st, action, save);
  if (st === before) return;
  const type = typeof action === 'string' ? action : action.type;
  
  const telling = sectionFor(before.screen) === 'talk' && sectionFor(st.screen) === 'talk';
  const cue = telling ? 'focus' : ACT_CUE[type] ?? (type === 'story' || type === 'skip' ? 'select' : null);
  if (cue) ui.play(cue);
  const dip = musicDuckFor(typeof action === 'string' ? action : action.type);
  if (dip) music.duck(dip.depth, dip.ms);
  
  if (before.screen === 'story' && st.screen !== 'story') { markSeen(save, before.climb); writeSave(storage, save); }
  if (st.screen === 'dawn' && before.screen !== 'dawn') { dawnAt0 = time; dawned = true; }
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
  dawned = false;
  world = createState(index, { seed: 1 + Math.floor(Math.random() * 1e6), difficulty: save.difficulty });
  renderer.reset();
  letGo();
}

function show() {
  const shown = sectionFor(st.screen);
  for (const id of SCREEN_IDS) $(id).hidden = shown !== id;
  const playing = st.screen === 'play';
  if (!playing) letGo();
  $('hud').hidden = !(playing || st.screen === 'pause');
  flareBtn.hidden = !playing;
  if (st.screen === 'title') { fillTitle(); measureStage(); }
  if (st.screen === 'select') fillSelect();
  if (st.screen === 'tally') fillTally();
  if (st.screen === 'fallen') fillFallen();
  if (st.screen === 'settings') fillSettings();
  if (shown === 'talk') fillTalk();
  const focusId = PRIMARY[shown];
  const el = focusId ? $(focusId) : document.querySelector(`#${shown} .plate`);
  if (el && !playing) el.focus({ preventScroll: true });
  if (playing) canvas.focus?.();
}

function fillTitle() {
  const i = continueClimb(save);
  $('startSub').textContent = isFirstVisit(save) ? '' : `Continue · ${CLIMBS[i].name}`;
}

function fillTalk() {
  const sc = sceneFor(st);
  const line = sc.lines[st.line];
  $('talkTitle').textContent = sc.title;
  $('talkWho').textContent = line.who ?? '';
  const p = $('talkLine');
  p.textContent = line.text;
  p.className = `talk-line ${line.who ? 'say' : 'tell'}`;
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
    skin(b);
    list.appendChild(b);
  });
  
  const open = isNightOpen(save);
  const n = document.createElement('button');
  n.type = 'button';
  n.className = 'plate climb night';
  n.disabled = !open;
  n.innerHTML = `<span class="nm"></span><span class="st"></span><span class="meta"></span>`;
  n.querySelector('.nm').textContent = NIGHT.name;
  n.querySelector('.st').textContent = open ? '\u263E' : '\u{1F512}';
  n.querySelector('.meta').textContent = !open ? 'Climb the Summit to open it' : save.night.best ? `Endless \u00B7 best ${metres(save.night.best)} m` : 'Endless. How high can you go?';
  n.addEventListener('click', () => act('night'));
  skin(n);
  list.appendChild(n);
  drawDiff();
}

function drawDiff() {
  
  for (const d of document.querySelectorAll('[data-diff]')) {
    const on = d.dataset.diff === save.difficulty;
    d.setAttribute('aria-pressed', String(on));
    d.classList.toggle(`${SKIN}button_primary`, on);
    d.classList.toggle(`${SKIN}button_secondary`, !on);
  }
}

function fillSettings() {
  drawSound();
  const m = $('musicBtn');
  m.textContent = save.music ? 'Music: on' : 'Music: off';
  m.setAttribute('aria-pressed', String(save.music));
  const r = $('motionBtn');
  r.textContent = still() ? 'Reduce motion: on' : 'Reduce motion: off';
  r.setAttribute('aria-pressed', String(still()));
  drawDiff();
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
  if (st.climb === NIGHT_INDEX) {
    const best = save.night.best;
    stat($('fallenStats'), [
      ['Height', `${metres(world.best)} m`],
      ['Best', `${metres(best)} m${Math.round(world.best) >= best && best > 0 ? '  (new!)' : ''}`],
      ['Sparks', String(world.sparksTotal)],
    ]);
    return;
  }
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

$('talk').addEventListener('click', () => act('next'));
$('talkSkip').addEventListener('click', (ev) => { ev.stopPropagation(); act('skip'); });
addEventListener('keydown', (ev) => {
  if (sectionFor(st.screen) === 'talk' && (ev.key === 'Enter' || ev.key === ' ') && ev.target !== $('talkSkip')) { ev.preventDefault(); act('next'); }
});





const musicOn = () => uiSoundOn() && save.music;
function drawSound() {
  const on = uiSoundOn();
  for (const b of document.querySelectorAll('[data-sound]')) { b.textContent = on ? 'Sound: on' : 'Sound: off'; b.setAttribute('aria-pressed', String(on)); }
}
for (const b of document.querySelectorAll('[data-sound]')) {
  b.addEventListener('click', () => { setUiSound(!uiSoundOn()); drawSound(); followSound(music, musicOn()); ui.play('select'); });
}
addEventListener('pointerdown', () => followSound(music, musicOn()), { once: true });
addEventListener('keydown', () => followSound(music, musicOn()), { once: true });
$('musicBtn').addEventListener('click', () => { save.music = !save.music; writeSave(storage, save); followSound(music, musicOn()); fillSettings(); ui.play('select'); });
$('motionBtn').addEventListener('click', () => { save.reduceMotion = !save.reduceMotion; writeSave(storage, save); applyMotion(); fillSettings(); ui.play('select'); });
drawSound();
for (const d of document.querySelectorAll('[data-diff]')) {
  d.addEventListener('click', () => { ui.play('select'); save.difficulty = d.dataset.diff; writeSave(storage, save); drawDiff(); });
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
  
  const p = s.climb.endless ? (save.night.best > 0 ? Math.min(1, s.best / save.night.best) : 0) : progress(s);
  $('bar').style.setProperty('--p', String(p));
}





const botStep = (s) => { const b = botInput(s); return { target: b.target, flare: b.flare }; };
let attractCamY = null;
let band = null; 
function newAttract() {
  attract = warmAttract(createState(0, { seed: attractSeed++, difficulty: 'gentle' }), botStep, step, DT);
  attractCamY = null;
}
function measureStage() {
  
  const el = $('stage');
  if (el.offsetHeight > 0) band = stageBand({ top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight }, renderer.layout);
}


const bandNow = () => band ?? stageBand({ top: innerHeight / 3, bottom: (innerHeight * 2) / 3 }, renderer.layout);

function resize() {
  renderer.resize(innerWidth, innerHeight, devicePixelRatio || 1);
  band = null;
  if (!$('title').hidden) measureStage();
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
  const s = playing || frozen(st) ? world : attract;
  if (playing) {
    while (acc >= DT) {
      acc -= DT;
      step(world, readInput());
      for (const c of cuesFor(world.events)) sfx.play(c.cue, c.rate);
      renderer.onEvents(world);
      if (world.done || world.failed) {
        if (st.climb === NIGHT_INDEX) recordNight(save, world.best);
        else save = recordRun(save, st.climb, { done: world.done, stars: stars(world), time: world.clearT, height: world.best });
        writeSave(storage, save);
        act(world.done ? 'clear' : 'fail');
        acc = 0;
        break;
      }
    }
    hud(world);
  } else if (s === attract) {
    if (!attract || attract.done || attract.failed) newAttract();
    if (!band && !$('title').hidden) measureStage();
    if (still()) {
      
      acc = 0;
      if (attractCamY == null) attractCamY = attractCam(null, attract.ember.y, renderer.layout, bandNow());
    } else {
      while (acc >= DT) {
        acc -= DT;
        step(attract, botStep(attract));
        attractCamY = attractCam(attractCamY, attract.ember.y, renderer.layout, bandNow());
        renderer.onEvents(attract, attractCamY);
      }
      if (attractCamY == null) attractCamY = attractCam(null, attract.ember.y, renderer.layout, bandNow());
    }
  } else {
    acc = 0;
  }
  renderer.tick(dt);
  
  const veil = veilFor(st.screen);
  if (st.screen === 'dawn') renderer.drawDawn(time - dawnAt0, { reduced: still() });
  else if (dawned && st.screen === 'tally') renderer.drawDawn(0, { reduced: true, veil: 0.5, sun: false });
  else renderer.draw(s || attract, { veil, time, flare: flareGauge(s), camY: (s || attract) === attract ? attractCamY : null });
  requestAnimationFrame(frame);
}

newAttract();
show();
requestAnimationFrame(frame);

window.__emberrise = { get state() { return st; }, get world() { return world; }, get save() { return save; }, act };
