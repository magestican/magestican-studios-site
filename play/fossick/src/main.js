


import RAPIER from '../../../web-engine/vendor/rapier-0.14.0/rapier.es.js';
import { Game, DT, REACH, FUSE, mul, conj, normalize } from './game.js';
import { rotate } from './physics.js';
import { purseOf, addFind, addChips, CHIP_COINS, sell, buyTool, buyStick, useStick, buyTicket, canDig, PLACES, MAX_STICKS } from './economy.js';
import { benchTools, nextTool, TOOL_KEYS, counterRows, shelfRows, cheatPurse } from './bag.js';
import { COLLECTIONS, ABROAD, LEVELS, levelsOf, buildSpec } from './levels.js';
import { TREASURE, ROCK, FATIGUE_FROM } from './structure.js';
import { PlateView } from './view.js';
import { stringsFor, fill, count } from './strings.js';
import { createBenchSound } from './sound.js';
import { createLife, placeFor } from './life.js';
import { createGovernor } from './quality.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import {
  TITLE_BUTTONS, MENU_BUTTONS, navKey, stepFocus, STEP, backAction, AIM_KEYS, aimStart, aimMove,
  padHeld, padTurn, padPresses, PAD_KEY_MENU, PAD_KEY_BENCH, MENU_CUES, MENU_GAINS, menuCue,
} from './menuNav.js';
import { mountSoundToggle, readMuted, writeMuted } from '../../shared/ui/muteButton.js';
import { applyGameName, gameLang } from '../../../web-engine/i18n/gameNames.js';
import { joinIdFrom, shareLinkFor, normaliseCode, GAME_PREFIX } from '../../../web-engine/words/coop.js';
import { shareInvite, publicUrlFor } from '../../../web-engine/share/shareInvite.js';
import { createRoomNet, canPlayTogether, forgetRoomCode } from './net.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import { createRoomUi, seatLevel, dugStatus, fakeRoom } from './roomUi.js';
import { tell, tellFelt, onBack } from './appBridge.js';
import { PRIZES, goalFor, againFor, tallyFor, prizesFrom, newPrizes, allFreed, nextStreak, tipFor } from './progress.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'fossick.v1';
const lang = gameLang();
const S = stringsFor(lang);
document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
applyGameName('fossick');
const DRAG_RAD_PER_PX = 0.0065;
const TAP_SLOP_PX = 6;            
const KEY_RATE = 0.85;            
const STEADY = 0.25;
const LEVEL_RATE = 0.4;
const MAX_TICKS_PER_FRAME = 4;    
const SHOW_LABEL_AFTER = { won: 1.1, lost: 0 };
const IDLE_TURN = 0.03;           

const params = new URLSearchParams(location.search);
const cheats = {
  level: params.get('level'),
  dug: params.has('dug') ? Number(params.get('dug')) : null,
  tunnel: params.has('tunnel'),   
  win: params.has('win'),
  lose: params.has('lose'),
  drawer: params.get('drawer'),
  dealer: params.has('dealer'),   
  rivals: params.has('rivals') ? Number(params.get('rivals')) : null, 
};


const loadSave = () => {
  try { return { best: {}, ...(JSON.parse(localStorage.getItem(SAVE_KEY)) || {}) }; } catch { return { best: {} }; }
};
const save = loadSave();
const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {  } };

save.purse = cheatPurse(purseOf(save), params);
const GRADE_RANK = { worn: 1, fine: 2, mint: 3 };


const unlockAll = !!cheats.drawer;
const isOpen = (level) => {
  if (unlockAll) return true;
  const list = levelsOf(level.collection);
  const at = list.findIndex((l) => l.id === level.id);
  return at === 0 || !!save.best[list[at - 1].id];
};


let view, governor, drewLast = false;
let game = null;
let screen = 'title';
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const life = createLife($('life'), {
  still: () => lessMotion.matches,
  
  cue: (name) => { if (navigator.userActivation?.hasBeenActive !== false) sound.play(name); },
});

addEventListener('pointerdown', (e) => { if (!e.target.closest?.('button, a, input, summary') && e.target !== $('plate')) life.stir(1); });
let steadyLever = false;
let tool = 'pick';
let armed = null;              
let endedAt = 0;
let labelShown = false;
let turnedShow = 0;
const held = new Set();
let levelling = false;
let last = performance.now();
let acc = 0;
let lastPointer = null;
let hoverCheck = 0;

let paused = false;            
let usedKeys = false;          
let aim = null;                
let aimOn = false;             
let padAxes = [0, 0];          
let menuReturn = null;         
const stats = { tickMs: 0, tickWorst: 0, frameMs: 0, ticks: 0, frames: 0, drawn: 0 };
const told = { drag: false, strike: false, strain: false, treasure: false, creak: false, thaw: false };

const toldBasics = () => { if (matchMedia('(hover: hover)').matches) setHint(S.hintKeys, 9000); else setHint(''); };


const seismo = {
  canvas: null, g: null, buf: new Float32Array(600), at: 0,
  
  
  settle: 0,
  push(v) { if (this.settle > 0) { this.settle--; this.buf.fill(v); } this.buf[this.at] = v; this.at = (this.at + 1) % this.buf.length; },
  draw() {
    const c = this.canvas, g = this.g;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    g.clearRect(0, 0, W, H);
    const yOf = (u) => H - 3 * dpr - (Math.min(u, 1.3) / 1.3) * (H - 8 * dpr);
    
    g.strokeStyle = 'rgba(43,28,16,.14)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = W % (24 * dpr); x < W; x += 24 * dpr) { g.moveTo(x, 0); g.lineTo(x, H); }
    g.stroke();
    g.setLineDash([4 * dpr, 3 * dpr]);
    g.strokeStyle = 'rgba(176,23,15,.55)';
    g.beginPath(); g.moveTo(0, yOf(FATIGUE_FROM)); g.lineTo(W, yOf(FATIGUE_FROM)); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(176,23,15,.9)';
    g.beginPath(); g.moveTo(0, yOf(1)); g.lineTo(W, yOf(1)); g.stroke();
    
    const n = this.buf.length, step = dpr * 1.3, count = Math.min(n, Math.ceil(W / step));
    const line = (colour, test) => {
      g.strokeStyle = colour; g.lineWidth = 1.5 * dpr; g.lineJoin = 'round';
      g.beginPath();
      let pen = false;
      for (let k = 0; k < count; k++) {
        const v = this.buf[(this.at - 1 - k + n * 2) % n];
        const x = W - k * step;
        if (!test(v)) { pen = false; continue; }
        if (pen) g.lineTo(x, yOf(v)); else g.moveTo(x, yOf(v));
        pen = true;
      }
      g.stroke();
    };
    line('#2b1c10', (v) => v <= FATIGUE_FROM + 0.02);
    line('#b0170f', (v) => v > FATIGUE_FROM - 0.02);
  },
};


const show = (name) => {
  screen = name;
  $('title').hidden = name !== 'title';
  $('cabinet').hidden = name !== 'cabinet';
  $('dealer').hidden = name !== 'dealer';
  $('travel').hidden = name !== 'travel';
  document.documentElement.dataset.place = placeOf(name === 'bench' && game ? game.level.collection : collectionNow());
  life.set(placeFor(name, document.documentElement.dataset.place));
  $('lobby').hidden = name !== 'lobby';
  $('hud').hidden = name !== 'bench';
  $('plate').classList.toggle('off', name !== 'title' && name !== 'bench');
  $('plate').style.pointerEvents = name === 'bench' ? 'auto' : 'none';
  if (name !== 'title' && name !== 'bench') endGame();
  closeMenu(false);
  hideAim();
  requestAnimationFrame(reframe);
  focusPrimary();
  tell('screen', { screen: name });
};

function reframe() {
  const el = screen === 'title' ? $('title-stage') : $('stage');
  const r = el.getBoundingClientRect();
  
  const cap = screen === 'title' ? 0 : $('h-hint').offsetHeight + 12;
  view.setStage({ x: r.left, y: r.top, w: Math.max(40, r.width), h: Math.max(40, r.height - cap) });
}

function endGame() {
  if (game) { view.clearGame(); game.free(); game = null; }
}

const startGame = (level, opts = {}) => {
  endGame();
  armed = null;
  game = new Game(RAPIER, level, { mobile: view.coarse });
  view.onTitle = !!opts.title;
  view.setGame(game);
  turnedShow = 0;
  endedAt = 0;
  labelShown = false;
  levelling = false;
  view.zoomGoal = view.zoom = 1;
  view.fit = null;
  if (opts.title) { drawAgain(); show('title'); reframe(); view.fit = { ...view.fitGoal }; return; }
  tool = 'pick';
  $('hud').classList.remove('ended', 'lost');
  $('result').hidden = true;
  show('bench');
  fillHud();
  reframe();
  view.fit = { ...view.fitGoal };
  applyCheats();
  tell('level_start', { level: level.id, collection: level.collection, survey: !!level.survey, room: inRoom });
  setHint(game.level.survey || placeOf(level.collection) !== 'home' ? S.drawerNotes[level.drawer] : levelsOf(level.collection)[0].id === level.id || !told.drag ? S.hintStart : '');
};


function applyCheats() {
  if (!game) return;
  if (cheats.dug != null) {
    
    const b = game.block, rows = [];
    const treasure = [];
    for (let i = 0; i < b.n; i++) if (b.kind[i] === TREASURE) treasure.push(b.xyz(i));
    for (let i = 0; i < b.n; i++) {
      if (b.kind[i] !== ROCK) continue;
      const [x, y, z] = b.xyz(i);
      let best = 99;
      for (const t of treasure) best = Math.min(best, Math.abs(x - t[0]) + Math.abs(y - t[1]) + Math.abs(z - t[2]));
      rows.push({ i, best: cheats.tunnel ? z : best });
    }
    rows.sort((p, q) => q.best - p.best);
    const count = Math.min(rows.length - 1, Math.floor(rows.length * cheats.dug));
    for (let k = 0; k < count; k++) b.release(rows[k].i);
    b.changed = true;
    game.takeLoose(0);
    game.fallLog = [];
    game.largestFall = 0;
    seismo.settle = 45;
    cheats.dug = null;
  }
  if (cheats.win) {
    cheats.win = false;
    const b = game.block;
    for (let i = 0; i < b.n; i++) if (b.kind[i] === ROCK) b.release(i);
    b.changed = true;
  }
  if (cheats.lose) { cheats.lose = false; game.lose('collapse'); }
}

const SOUND_KEY = 'fossick.muted';
const sound = createBenchSound();

const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES, {}, Math.random, MENU_GAINS);

const PICK_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M21.5 13 L8 36 l-3-1.7 L18.4 11.3z" fill="#c9a26a" stroke="#1d1008"/><path d="M6 13C13 3 27 2 36 10c-7-3.6-13-3.9-16-1.7-3.4-.2-9 1.2-14 4.7z" fill="#a9aeb0" stroke="#1d1008"/></svg>`;
const MALLET_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M23.5 15 L10.5 37 l-3-1.7 L20.5 13.3z" fill="#c9a26a" stroke="#1d1008"/><path d="M11 6.5 L27.5 16 L32.5 7.5 L16 -1.5z" transform="translate(0 5)" fill="#8c6a3a" stroke="#1d1008"/></svg>`;

function fillHud() {
  const level = game.level, at = levelsOf(level.collection).findIndex((l) => l.id === level.id) + 1;
  $('h-plate').textContent = fill(S.plate, { n: at });
  $('h-name').textContent = S.names[level.id];
  $('h-left').textContent = count(S.rockLeft, game.block.rockLeft);
  $('h-back').textContent = S.back;
  $('h-lever-name').textContent = S.steady;
  $('h-lever-note').textContent = S.steadyNote;
  $('h-seismo-note').textContent = S.seismoNote;
  const roll = $('h-roll');
  roll.innerHTML = '';
  for (const [id, svg, name, note] of [['pick', PICK_SVG, S.toolPick, S.toolPickNote], ['mallet', MALLET_SVG, S.toolMallet, S.toolMalletNote]]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool';
    b.dataset.tool = id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(tool === id));
    if (id === 'mallet' && !level.mallet) b.classList.add('absent');
    b.innerHTML = `${svg}<span><b>${name}</b><i>${note}</i></span>`;
    b.addEventListener('click', () => pickTool(id));
    roll.append(b);
  }
  drawBag();
  drawSeals();
  seismo.settle = 45;
}

const toolsNow = () => benchTools(save.purse, { mallet: !!game?.level.mallet, room: inRoom });

function pickTool(id) {
  
  if (id === 'dynamite' && game?.fuse) { game.snuff(); return; }
  if (!toolsNow().includes(id)) return;
  tool = id;
  armed = null;
  for (const b of [...$('h-roll').children, ...$('h-bag').children]) b.setAttribute('aria-checked', String(b.dataset.tool === id));
  refreshHover();
}


function drawBag() {
  const bag = $('h-bag'), mine = toolsNow().filter((id) => id !== 'pick' && id !== 'mallet');
  bag.hidden = !mine.length;
  $('hud').classList.toggle('has-bag', !!mine.length);
  bag.setAttribute('aria-label', S.shop.shelf);
  bag.innerHTML = '';
  for (const id of mine) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool';
    b.dataset.tool = id;
    b.title = S.toolNotes[id];
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(tool === id));
    b.innerHTML = `<span><b>${S.tools[id]}</b>${id === 'dynamite' ? ' <em id="h-sticks"></em>' : ''}</span>`;
    b.addEventListener('click', () => pickTool(id));
    bag.append(b);
  }
  drawSticks();
  bag.onscroll = markBag;
  requestAnimationFrame(markBag);
}


function markBag() {
  const bag = $('h-bag');
  bag.classList.toggle('more', bag.scrollWidth - bag.clientWidth - bag.scrollLeft > 8);
}


function drawSticks() {
  const el = $('h-sticks');
  if (!el) return;
  const lit = game?.fuse && game.state === 'play';
  const text = lit ? String(Math.ceil(game.fuse.left)) : fill(S.shop.left, { n: save.purse.sticks, total: MAX_STICKS });
  if (el.textContent !== text) el.textContent = text;
  el.classList.toggle('lit', !!lit);
}



function placeStick(hit) {
  if (game.fuse) return null;
  if (armed && (armed.i === hit.i || armedPlan()?.rock.includes(hit.i))) {
    const ok = game.light(armed.i, armedNormal());
    armed = null;
    if (ok) setHint(S.shop.hintFuse, FUSE * 1000);
    return ok ? 'lit' : null;
  }
  const plan = game.blastAt(hit.i, hit.normal);
  if (!plan?.rock.length) { if (plan) setHint(S.shop.hintNear, 5000); return null; }
  armed = { i: hit.i, ...game.faceOf(hit.normal) };
  ui.play('tap');
  setHint(S.shop.hintStick, 6000);
  return 'armed';
}
function armedNormal() {
  const n = [0, 0, 0];
  n[armed.axis] = armed.dir;
  return rotate(game.q, n);
}
const armedPlan = () => (armed ? game.blastAt(armed.i, armedNormal()) : null);

const keepPurse = (next) => { save.purse = next; writeSave(); };

function drawSeals() {
  const el = $('h-seals');
  const cracks = game ? game.cracks : 0;
  el.setAttribute('aria-label', fill(S.sealsLabel, { n: cracks }));
  if (el.children.length !== 3) { el.innerHTML = '<span class="seal"></span><span class="seal"></span><span class="seal"></span>'; }
  [...el.children].forEach((s, k) => s.classList.toggle('broken', k < cracks));
}

let hintTimer = 0;
function setHint(text, ms = 0) {
  $('h-hint').textContent = text;
  clearTimeout(hintTimer);
  if (ms) hintTimer = setTimeout(() => { $('h-hint').textContent = ''; }, ms);
}


function silhouette(level, solved) {
  const spec = buildSpec(level);
  const [nx, ny, nz] = spec.size;
  const c = document.createElement('canvas');
  const N = Math.max(nx, ny) + 2;
  c.width = c.height = N;
  const g = c.getContext('2d');
  const inkOf = (tone) => (!solved ? '#2b1c10' : tone === 1 ? level.accent || level.pigment : tone === 2 ? level.eye || level.pigment : level.pigment);
  const ox = Math.floor((N - nx) / 2), oy = Math.floor((N - ny) / 2);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    for (let z = 0; z < nz; z++) { const cell = spec.cells(x, y, z); if (cell?.kind !== TREASURE) continue; g.fillStyle = inkOf(cell.tone); g.fillRect(ox + x, N - 1 - (oy + y), 1, 1); break; }
  }
  return c;
}


const CABINET = [...COLLECTIONS, ...ABROAD];
const placeOf = (collection) => (ABROAD.some((c) => c.id === collection) ? collection : 'home');
function collectionNow() {
  const at = save.collection;
  return CABINET.some((c) => c.id === at) && (unlockAll || canDig(save.purse, at)) ? at : COLLECTIONS[0].id;
}
const drawersNow = () => CABINET.find((c) => c.id === collectionNow()).drawers;

function buildThemes() {
  const host = $('c-themes');
  host.innerHTML = '';
  host.hidden = placeOf(collectionNow()) !== 'home';
  for (const c of COLLECTIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-cube';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(c.id === collectionNow()));
    b.dataset.collection = c.id;
    b.textContent = S.collections[c.id];
    b.addEventListener('click', () => {
      if (c.id === collectionNow()) return;
      save.collection = c.id;
      writeSave();
      sound.play('drawer'); life.stir(1);
      buildCabinet();
    });
    host.append(b);
  }
}

function buildCabinet(openId) {
  const root = $('drawers');
  root.innerHTML = '';
  buildThemes();
  $('c-dealer-name').textContent = S.shop.title;
  $('c-coins').textContent = count(S.shop.coins, save.purse.coins);
  const place = placeOf(collectionNow());
  document.documentElement.dataset.place = place;
  $('c-travel-name').textContent = S.travel.title;
  $('c-place').textContent = S.travel.places[place];
  for (const d of drawersNow()) {
    const opened = d.levels.some((l) => isOpen(LEVELS.find((L) => L.id === l.id)));
    const done = d.levels.filter((l) => save.best[l.id]).length;
    const el = document.createElement('div');
    el.className = 'drawer';
    el.dataset.drawer = d.id;
    const face = document.createElement('button');
    face.type = 'button';
    face.className = 'drawer-face';
    face.disabled = !opened;
    face.setAttribute('aria-expanded', 'false');
    face.innerHTML = `<span class="card-holder"><b>${S.drawers[d.id]}</b><i>${opened ? S.drawerNotes[d.id] : S.locked}</i></span><span class="drawer-tally">${done}/3</span><span class="pull" aria-hidden="true"></span>`;
    face.addEventListener('click', () => toggleDrawer(el));
    const body = document.createElement('div');
    body.className = 'drawer-body';
    const tray = document.createElement('div');
    tray.className = 'drawer-tray';
    const grid = document.createElement('div');
    grid.className = 'specimens';
    for (const level of d.levels.map((l) => LEVELS.find((L) => L.id === l.id))) {
      const wrap = document.createElement('div');
      wrap.className = 'spec-wrap';
      if (isOpen(level)) {
        const best = save.best[level.id];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'spec-label';
        b.dataset.level = level.id;
        b.append(silhouette(level, !!best));
        b.insertAdjacentHTML('beforeend', `<span class="nm">${S.names[level.id]}</span><span class="st">${best ? '' : S.unsolved}</span>`);
        if (best) b.insertAdjacentHTML('beforeend', `<span class="spec-stamp ${best}">${S.grades[best]}</span>`);
        b.addEventListener('click', () => startGame(level));
        wrap.append(b);
      } else {
        const blank = document.createElement('div');
        blank.className = 'spec-label blank';
        blank.innerHTML = `<canvas width="1" height="1"></canvas><span class="st">${S.locked}</span>`;
        wrap.append(blank);
      }
      grid.append(wrap);
    }
    tray.append(grid);
    body.append(tray);
    el.append(face, body);
    root.append(el);
  }
  root.append(prizeRow());
  drawGoal();
  const first = openId || currentDrawer();
  const target = root.querySelector(`[data-drawer="${first}"]`);
  if (target) toggleDrawer(target);
}



function nextToDig() {
  return levelById(goalFor(CABINET, save.best, collectionNow()).id);
}


function drawGoal() {
  const goal = goalFor(CABINET, save.best, collectionNow());
  const name = S.names[goal.id];
  const line = goal.kind === 'free' ? fill(S.goalNext, { name }) : goal.kind === 'mint' ? fill(S.goalMint, { name }) : S.goalDone;
  $('t-goal').textContent = joinCode ? '' : line;
  $('c-goal').textContent = line;
  const t = tallyFor(CABINET, save.best, collectionNow());
  $('c-tally').textContent = fill(S.tally, { n: t.freed, total: t.total, m: t.mint });
}


function prizeRow() {
  const earned = prizesFrom(CABINET, save.best, COLLECTIONS);
  const el = document.createElement('section');
  el.className = 'prize-row';
  el.dataset.earned = String(earned.length);
  el.innerHTML = `<h3>${S.prizesH} <span class="drawer-tally">${earned.length}/${PRIZES.length}</span></h3>`;
  const list = document.createElement('ul');
  for (const p of PRIZES) {
    const li = document.createElement('li');
    li.className = 'prize' + (earned.includes(p) ? ' won' : '');
    li.dataset.prize = p;
    li.textContent = S.prizes[p];
    list.append(li);
  }
  el.append(list);
  return el;
}


function currentDrawer() {
  const drawers = drawersNow();
  for (const d of drawers) if (d.levels.some((l) => !save.best[l.id] && isOpen(LEVELS.find((L) => L.id === l.id)))) return d.id;
  return drawers[drawers.length - 1].id;
}

function toggleDrawer(el) {
  const was = el.classList.contains('open');
  sound.play('drawer'); life.stir(1);
  for (const d of $('drawers').children) { d.classList.remove('open'); d.firstChild.setAttribute('aria-expanded', 'false'); }
  if (!was) { el.classList.add('open'); el.firstChild.setAttribute('aria-expanded', 'true'); }
}

function openCabinet(openId) {
  buildCabinet(openId);
  show('cabinet');
}


let sureOf = null;      

function openDealer() {
  sureOf = null;
  drawDealer();
  show('dealer');
}

function shopRow({ key, picture, name, note, stamp, label, disabled, press }) {
  const row = document.createElement('div');
  row.className = 'shop-row';
  row.dataset.row = key;
  if (picture) row.append(picture);
  const words = document.createElement('div');
  words.className = 'shop-words';
  words.innerHTML = `<b>${name}</b>${stamp || ''}<i>${note}</i>`;
  row.append(words);
  if (!press) { row.insertAdjacentHTML('beforeend', `<span class="shop-mark">${label}</span>`); return row; }
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'cartouche quiet';
  b.textContent = label;
  b.setAttribute('aria-disabled', String(!!disabled));
  b.setAttribute('aria-label', `${name}, ${label}`);
  b.addEventListener('click', () => {
    if (disabled) { ui.play('error'); return; }
    const at = [...document.querySelectorAll('#dealer .shop-row button')].indexOf(b);
    press();
    drawDealer();
    
    const list = [...document.querySelectorAll('#dealer .shop-row button')];
    if (wantsFocus()) focusEl(document.querySelector(`[data-row="${key}"] button`) || list[Math.min(at, list.length - 1)] || $('d-back'));
  });
  row.append(b);
  return row;
}

function drawDealer() {
  const p = save.purse, rows = counterRows(p, LEVELS);
  $('d-title').textContent = S.shop.title;
  $('d-sub').textContent = rows.length ? S.shop.sub : S.shop.none;
  $('d-coins').textContent = count(S.shop.coins, p.coins);
  $('d-finds').textContent = S.shop.finds;
  $('d-shelf').textContent = S.shop.shelf;
  $('d-back').textContent = S.toCabinet;
  $('d-finds').parentElement.hidden = !rows.length;
  $('d-rows').replaceChildren(...rows.map((r) => shopRow({
    key: r.key, picture: silhouette(r.level, true), name: S.names[r.level.id],
    stamp: `<span class="spec-stamp ${r.grade}">${S.grades[r.grade]}</span>`,
    note: sureOf === r.key ? S.shop.sure : count(S.shop.held, r.n),
    label: fill(S.shop.sell, { n: r.price }),
    press() {
      if (r.only && sureOf !== r.key) { sureOf = r.key; ui.play('tap'); return; }
      sureOf = null;
      keepPurse(sell(save.purse, r.level, r.grade));
      sound.play('coin'); life.stir(1);
      tell('sell', { level: r.level.id, grade: r.grade, price: r.price, coins: save.purse.coins });
    },
  })));
  $('d-tools').replaceChildren(...shelfRows(p).map((r) => {
    const sticks = r.id === 'dynamite' ? ` (${fill(S.shop.left, { n: p.sticks, total: MAX_STICKS })})` : '';
    const owned = r.state === 'owned';
    return shopRow({
      key: r.id, name: S.tools[r.id],
      note: (r.state === 'full' ? S.shop.full : S.toolNotes[r.id]) + sticks,
      label: owned ? S.shop.owned : fill(S.shop.buy, { n: r.price }), disabled: r.state !== 'open',
      press: owned ? null : () => {
        sureOf = null;
        const next = r.id === 'dynamite' ? buyStick(save.purse) : buyTool(save.purse, r.id);
        if (!next) return;
        keepPurse(next);
        sound.play('coin'); life.stir(1);
        tell('buy', { item: r.id, price: r.price, coins: save.purse.coins });
      },
    });
  }));
}


function openTravel() {
  drawTravel();
  show('travel');
}

function goTo(place) {
  if (placeOf(collectionNow()) === 'home') save.homeSet = collectionNow();
  const home = COLLECTIONS.some((c) => c.id === save.homeSet) ? save.homeSet : COLLECTIONS[0].id;
  save.collection = place === 'home' ? home : place;
  writeSave();
  tell('travel', { place });
  openCabinet();
}

function buyPlace(p) {
  const next = buyTicket(save.purse, p.id);
  if (!next) { ui.play('error'); return; }
  keepPurse(next);
  sound.play('coin'); life.stir(1);
  tell('buy', { item: `ticket_${p.id}`, price: p.ticket, coins: save.purse.coins });
  goTo(p.id);
}

function placeCard(p) {
  const card = document.createElement('section');
  card.className = 'place-card';
  card.dataset.place = p.id;
  card.innerHTML = `<h3>${S.travel.places[p.id]}</h3><p>${S.travel.placeNotes[p.id]}</p>`;
  const list = p.id === 'home' ? COLLECTIONS.flatMap((c) => levelsOf(c.id)) : levelsOf(p.id);
  const row = document.createElement('div');
  row.className = 'place-finds';
  row.setAttribute('aria-hidden', 'true');
  row.append(...list.slice(0, 6).map((l) => silhouette(l, !!save.best[l.id])));
  card.append(row);
  if (p.id === placeOf(collectionNow())) { card.insertAdjacentHTML('beforeend', `<span class="shop-mark">${S.travel.here}</span>`); return card; }
  const open = canDig(save.purse, p.id), dear = !open && save.purse.coins < p.ticket;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = open || dear ? 'cartouche quiet' : 'cartouche';
  b.textContent = open ? S.travel.go : fill(S.travel.buy, { n: p.ticket });
  b.setAttribute('aria-disabled', String(dear));
  b.setAttribute('aria-label', `${S.travel.places[p.id]}, ${b.textContent}`);
  b.addEventListener('click', () => {
    if (!open) { buyPlace(p); return; }
    ui.play('open');
    goTo(p.id);
  });
  card.append(b);
  return card;
}

function drawTravel() {
  $('v-title').textContent = S.travel.title;
  $('v-sub').textContent = S.travel.sub;
  $('v-coins').textContent = count(S.shop.coins, save.purse.coins);
  $('v-back').textContent = S.toCabinet;
  $('v-places').replaceChildren(...PLACES.map(placeCard));
}


function showLabel() {
  labelShown = true;
  const level = game.level, won = game.result === 'won';
  const stamp = $('r-stamp');
  const grade = won ? game.grade() : null;
  stamp.className = 'stamp' + (won ? ` ${grade}` : '');
  stamp.textContent = won ? S.grades[grade] : game.reason === 'broken' ? S.broken : S.fallen;
  
  stamp.style.animation = 'none';
  void stamp.offsetWidth;
  stamp.style.animation = '';
  sound.play('stamp');
  tell('level_end', {
    level: level.id, collection: level.collection, result: won ? 'won' : game.reason === 'broken' ? 'broken' : 'fallen',
    grade: grade || '', pokes: game.pokes, cracks: game.cracks, room: inRoom,
  });
  $('r-plate').textContent = fill(S.plate, { n: levelsOf(level.collection).findIndex((l) => l.id === level.id) + 1 });
  $('r-name').textContent = S.names[level.id];
  $('r-line').textContent = won ? fill(S.labelWon, { name: S.names[level.id] }) : game.reason === 'broken' ? S.labelBroken : S.labelCollapse;
  $('r-stats').textContent = [count(S.statBlows, game.pokes), count(S.statCracks, game.cracks), count(S.statFell, game.largestFall)].join(' \u00b7 ');
  const before = prizesFrom(CABINET, save.best, COLLECTIONS);
  if (won) {
    const had = save.best[level.id];
    if (!had || GRADE_RANK[grade] > GRADE_RANK[had]) { save.best[level.id] = grade; writeSave(); }
  }
  
  if (won && !inRoom) { 
    keepPurse(addChips(addFind(save.purse, level.id, grade), game.chips));
    $('r-kept').textContent = [fill(S.shop.kept, { name: S.names[level.id] }), ...(game.chips ? [fill(S.travel.chips[game.chips === 1 ? 0 : 1], { n: game.chips, m: game.chips * CHIP_COINS })] : [])].join(' \u00b7 ');
  }
  $('r-kept').hidden = !won || inRoom;
  
  
  const result = won ? 'won' : game.reason === 'broken' ? 'broken' : 'fallen';
  if (!inRoom) { save.streak = nextStreak(save.streak, level.id, result); writeSave(); }
  const tip = inRoom ? null : tipFor(save.streak, result);
  const help = tip ? S[tip] : won && grade !== 'mint' ? S.mintHow : '';
  $('r-help').textContent = help;
  $('r-help').hidden = !help;
  
  const fresh = newPrizes(before, prizesFrom(CABINET, save.best, COLLECTIONS));
  $('r-prize').textContent = fresh.map((p) => fill(S.prizeNew, { prize: S.prizes[p] })).join(' · ');
  $('r-prize').hidden = !fresh.length;
  if (fresh.length) tell('prize', { prizes: fresh.join(',') });
  const list = levelsOf(level.collection);
  const nextLevel = list[list.findIndex((l) => l.id === level.id) + 1];
  const next = $('r-next');
  next.hidden = !(won && nextLevel);
  $('r-again').hidden = false;
  $('r-wait').hidden = true;
  $('r-again').textContent = S.again;
  next.textContent = S.next;
  $('r-cabinet').textContent = S.toCabinet;
  if (won && !nextLevel && allFreed(CABINET, save.best)) $('r-line').textContent = S.complete;
  $('hud').classList.add('ended');
  
  
  const lost = !won && !inRoom;
  $('hud').classList.toggle('lost', lost);
  $('r-again').classList.toggle('quiet', !lost);
  $('result').hidden = false;
  $('r-next').onclick = () => startGame(nextLevel);
  $('r-again').onclick = () => startGame(level);
  $('r-cabinet').onclick = () => { ui.play(menuCue('r-cabinet')); openCabinet(level.drawer); };
  if (inRoom) roomLabel();
  requestAnimationFrame(reframe);
  
  hideAim();
  if (wantsFocus()) focusEl((lost ? [$('r-again'), next, $('r-cabinet')] : [next, $('r-again'), $('r-cabinet')]).find((b) => !b.hidden));
}


let net = null;
let inRoom = false;
let room = null;
let roomAt = 0;
let playedRound = 0;
let joinCode = null;
let roomUi = null;

const levelById = (id) => LEVELS.find((l) => l.id === id);

function setRoomClass(on) {
  
  $('hud').classList.toggle('in-room', on);
  $('rivals').hidden = !on;
}

function drawTitleButtons() {
  const can = canPlayTogether();
  $('t-open').textContent = joinCode ? S.roomJoinStart : S.open;
  $('t-room').textContent = S.roomOpen;
  $('t-room').hidden = !can || !!joinCode;
  drawGoal();
}




const AGAIN_MAX = 3;
function drawAgain() {
  const row = $('t-again');
  const ids = joinCode ? [] : againFor(CABINET, save.best, collectionNow(), AGAIN_MAX);
  row.replaceChildren(...ids.map((id) => {
    const level = levelById(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'spec-label';
    b.dataset.level = id;
    b.append(silhouette(level, true));
    b.insertAdjacentHTML('beforeend', `<span class="nm">${S.names[id]}</span>`);
    b.addEventListener('click', () => startGame(level));
    return b;
  }));
  row.hidden = !ids.length;
}


function forgetJoinLink() {
  if (!joinCode) return;
  joinCode = null;
  const url = new URL(location.href);
  url.searchParams.delete('join');
  history.replaceState(null, '', url);
  drawTitleButtons();
}

function lobbyMessage(line, note = '') {
  $('l-line').textContent = line;
  $('l-note').textContent = note;
}

function drawLobby() {
  const hosting = !!net?.hosting;
  const code = net?.active && hosting ? net.code : null;
  $('l-code-row').hidden = !code;
  $('l-code').textContent = code ?? '';
  $('l-start').hidden = !(code && room);
  
  $('l-join-fold').hidden = !!net?.active && !hosting;
  const you = room?.you;
  $('l-you').hidden = you == null;
  if (you != null) {
    const words = document.createElement('span');
    words.textContent = fill(S.roomYou, { name: S.names[seatLevel(you).id] });
    $('l-you').replaceChildren(roomUi.seatIcon(you), words);
  }
  roomUi.drawSeats($('l-seats'), room?.rows ?? []);
  life.seats(room?.rows?.length ?? 0);
}

function enterLobby(line) {
  inRoom = true;
  room = null;
  playedRound = 0;
  roomUi.clearBox();
  setRoomClass(true);
  lobbyMessage(line);
  $('l-code-in').value = '';
  $('l-join-fold').open = false;
  show('lobby');
  drawLobby();
}

function hostRoom() {
  net.leave();
  enterLobby(S.roomOpening);
  net.host();
  tell('room', { action: 'host' });
}

function joinRoom(typed) {
  net.leave();
  enterLobby(S.roomJoining);
  
  if (net.join(typed).error) failedRoom(S.roomBadCode);
  else { drawLobby(); tell('room', { action: 'join' }); }
}

function leaveRoom() {
  net?.leave();
  inRoom = false;
  room = null;
  playedRound = 0;
  roomUi.clearBox();
  setRoomClass(false);
  forgetJoinLink();
  startGame(LEVELS[0], { title: true });
}

function playRound(round) {
  playedRound = round.n;
  startGame(levelById(round.level));
  net.report();
}


function hostNext() {
  const list = levelsOf(game.level.collection);
  const at = list.findIndex((l) => l.id === game.level.id);
  net.startRound(list[(at + 1) % list.length].id);
  playRound(net.round);
}


function roomLabel() {
  const hosting = net.hosting;
  const closed = net.closed;
  const newer = !!net.round && net.round.n > playedRound;
  const next = $('r-next');
  $('r-again').hidden = true;
  $('r-cabinet').textContent = S.roomLeave;
  $('r-cabinet').onclick = leaveRoom;
  next.textContent = S.next;
  next.hidden = closed || !(hosting || newer);
  next.onclick = hosting ? hostNext : () => playRound(net.round);
  $('r-wait').textContent = S.roomNextWait;
  $('r-wait').hidden = hosting || closed || newer;
}

function onRoom(r) {
  room = r;
  roomAt = performance.now();
  if (screen === 'lobby') {
    
    if (r.round && r.round.n > playedRound) playRound(r.round);
    else { drawLobby(); return; }
  }
  roomUi.drawBox(room, 0, net.closed);
  
  if (screen === 'bench' && labelShown) roomLabel();
}

function failedRoom(line) {
  net.leave();
  room = null;
  forgetJoinLink();
  lobbyMessage(line);
  drawLobby();
  
  $('l-join-fold').open = true;
}

function onRoomStatus(kind) {
  if (!inRoom) return;
  if (kind === 'open') { lobbyMessage(S.roomInvite); drawLobby(); }
  else if (kind === 'joined') lobbyMessage(S.roomWait);
  else if (kind === 'full') failedRoom(S.roomFull);
  else if (kind === 'failed') failedRoom(S.roomFailed);
  
  else if (kind === 'trouble' && screen === 'lobby' && !room) failedRoom(S.roomFailed);
  else if (kind === 'closed') {
    if (screen === 'lobby') { failedRoom(S.roomHostGone); return; }
    setHint(S.roomClosed, 6000);
    roomUi.drawBox(room, performance.now() - roomAt, true);
    if (labelShown) roomLabel();
  }
}

async function shareRoom() {
  const link = shareLinkFor(location.origin + location.pathname, net.code);
  
  
  
  
  const { via } = await shareInvite({ url: publicUrlFor(link) });
  tell('share', { via });
  if (via === 'clipboard') $('l-note').textContent = S.roomCopied;
  else if (via === 'manual') $('l-note').textContent = link;
}

function wireRoom() {
  roomUi = createRoomUi({ S, silhouette, box: $('rivals') });
  $('rivals').setAttribute('aria-label', S.roomBox);
  $('l-title').textContent = S.roomTitle;
  $('l-code-label').textContent = S.roomCode;
  $('l-share').textContent = S.roomShare;
  $('l-start').textContent = S.open;
  $('l-join-label').textContent = S.roomHave;
  $('l-join-go').textContent = S.roomJoin;
  $('l-leave').textContent = S.roomLeave;
  if (canPlayTogether()) {
    net = createRoomNet({
      status: () => dugStatus(game, playedRound, screen === 'bench'),
      isLevel: (id) => !!levelById(id),
      onRoom,
      onStatus: onRoomStatus,
    });
    joinCode = joinIdFrom(location.href);
  }
  drawTitleButtons();
  $('t-room').addEventListener('click', hostRoom);
  $('l-start').addEventListener('click', () => net.startRound(nextToDig().id));
  $('l-share').addEventListener('click', shareRoom);
  
  
  newCodeButton($('l-share'), { lang, onReset: () => { forgetRoomCode(); hostRoom(); } }).show(true);
  $('l-leave').addEventListener('click', leaveRoom);
  $('l-join').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = $('l-code-in').value;
    
    if (!normaliseCode(typed, GAME_PREFIX.fossick)) { $('l-note').textContent = S.roomBadCode; return; }
    joinRoom(typed);
  });
  
  setInterval(() => {
    if (inRoom && room && screen === 'bench') roomUi.drawBox(room, performance.now() - roomAt, net.closed);
  }, 1000);
}


const pointers = new Map();
let press = null;
let pinch = null;

const steadyNow = () => steadyLever || held.has('Shift');

function canvasDown(e) {
  if (screen !== 'bench' || !game) return;
  $('plate').setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = Math.hypot(a.x - b.x, a.y - b.y);
    press = null;            
    return;
  }
  press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
  levelling = false;
  
  if (view.coarse && REACH[tool]) markUnder(e.clientX, e.clientY);
}

function canvasMove(e) {
  lastPointer = { x: e.clientX, y: e.clientY };
  if (aimOn && e.pointerType === 'mouse') hideAim(); 
  if (screen !== 'bench' || !game) return;
  const p = pointers.get(e.pointerId);
  if (p) { p.x = e.clientX; p.y = e.clientY; }
  if (pointers.size >= 2 && pinch) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch > 0) view.addZoom(d / pinch);
    pinch = d;
    return;
  }
  if (!press || press.id !== e.pointerId) { refreshHover(); return; }
  if (!press.moved && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > TAP_SLOP_PX) {
    press.moved = true;
    markArmed();
    $('plate').style.cursor = 'grabbing';
  }
  if (press.moved) {
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    turnByDrag(dx, dy);
    if (!told.drag && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 40) { told.drag = true; if (told.strike) toldBasics(); }
  }
  press.x = e.clientX; press.y = e.clientY;
}

function turnByDrag(dx, dy) {
  const { right, up } = view.axes();
  const k = DRAG_RAD_PER_PX * (steadyNow() ? STEADY : 1);
  if (dx) game.turn(up, dx * k);
  if (dy) game.turn(right, dy * k);
}

function canvasUp(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (!press || press.id !== e.pointerId) return;
  const p = press;
  press = null;
  $('plate').style.cursor = '';
  if (e.type === 'pointerup' && !p.moved) strikeAt(e.clientX, e.clientY);
  refreshHover();
}

function strikeAt(x, y, byMark = false) {
  if (!game || game.state !== 'play') return;
  const hit = view.pickAt(x, y);
  
  if (!hit) { if (byMark) ui.play('error'); return; }
  const r = tool === 'dynamite' ? placeStick(hit) : game.strike(hit.i, tool, hit.normal);
  if (tool === 'dynamite') { if (!r) ui.play('error'); refreshHover(); return; }
  if (!r) { if (byMark) ui.play('error'); return; }
  if (!told.strike) { told.strike = true; if (told.drag) toldBasics(); }
  if (r === 'treasure' && !told.treasure) { told.treasure = true; setHint(S.hintTreasure, 6000); }
}


function markArmed() {
  if (!game || game.state !== 'play') { view.setMarks(); return; }
  const plan = game.fuse ? game.blastAt(game.fuse.i, game.fuseNormal()) : armedPlan();
  view.setMarks([], plan ? [...plan.rock, ...plan.cracks] : []);
}
function markUnder(x, y) {
  const hit = view.pickAt(x, y);
  if (game.fuse || armed) { markArmed(); return hit; }
  if (!hit) view.setMarks();
  else if (tool === 'dynamite') {
    const plan = game.blastAt(hit.i, hit.normal);
    view.setMarks([], plan ? [...plan.rock, ...plan.cracks] : []);
  } else {
    const set = REACH[tool] ? game.reach(hit.i, tool, hit.normal) : null;
    view.setMarks(set?.rock.length ? [...set.rock, ...set.treasure] : tool === 'pick' ? game.marks(hit.i, hit.normal) : [hit.i]);
  }
  return hit;
}

function refreshHover() {
  if (!view) return;
  const at = aimOn ? aim : lastPointer;
  if (!game || screen !== 'bench' || !at || press?.moved || game.state !== 'play') { if (game) markArmed(); return; }
  if (view.coarse && !aimOn) { markArmed(); return; }
  const hit = markUnder(at.x, at.y);
  view.hoverHit = hit;
  const plate = $('plate');
  if (!hit) { plate.style.cursor = 'grab'; return; }
  plate.style.cursor = game.block.kind[hit.i] === TREASURE ? 'not-allowed' : pickCursor;
}


const pickCursor = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><path d="M2 26 L15 11" stroke="#2b1c10" stroke-width="3.2"/><path d="M2 26 L15 11" stroke="#c9a26a" stroke-width="1.4"/><path d="M6 6c6-4 12-3 19 3-5-2-8-1-10 1-3 0-6 0-9-4z" fill="#a9aeb0" stroke="#2b1c10"/></svg>')}") 3 25, crosshair`;

const KEY_TURN = {
  ArrowLeft: ['up', -1], a: ['up', -1], ArrowRight: ['up', 1], d: ['up', 1],
  ArrowUp: ['right', -1], w: ['right', -1], ArrowDown: ['right', 1], s: ['right', 1],
  q: ['back', 1], e: ['back', -1],
};
const normKey = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

addEventListener('keydown', (e) => {
  if (screen !== 'bench' || !game || paused) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  
  if (onResult(e.target) && (navKey(e.key) || e.key === 'Enter')) return;
  const k = normKey(e);
  held.add(k);
  if (KEY_TURN[k]) { levelling = false; e.preventDefault(); }
  if (AIM_KEYS[k] && game.state === 'play') {
    
    e.preventDefault();
    const box = stageBox();
    if (!aimOn) { aim = aim && inBox(aim, box) ? aim : aimStart(box); showAim(); }
    else aim = aimMove(aim, AIM_KEYS[k], box);
    placeAim();
    return;
  }
  if (e.repeat) return;
  if (k === ' ') {
    
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
    e.preventDefault();
    if (aimOn) strikeAt(aim.x, aim.y, true);
    else if (lastPointer && !view.coarse) strikeAt(lastPointer.x, lastPointer.y);
    else if (game.state === 'play') {
      
      aim = aimStart(stageBox());
      showAim();
      placeAim();
      setHint(S.hintAim, 7000);
    }
  }
  if (TOOL_KEYS[k]) pickTool(TOOL_KEYS[k]);
  if (k === 'x') { const was = tool; pickTool(nextTool(toolsNow(), tool)); ui.play(tool !== was ? 'tap' : 'error'); }
  if (k === 'r') levelling = true;
});
addEventListener('keyup', (e) => held.delete(normKey(e)));
addEventListener('blur', () => held.clear());

function applyKeys(dt) {
  if (!game || screen !== 'bench' || paused) return;
  const rate = KEY_RATE * (steadyNow() ? STEADY : 1) * dt;
  const axes = view.axes();
  for (const k of held) {
    const t = KEY_TURN[k];
    if (t) game.turn(axes[t[0]], t[1] * rate);
  }
  
  if (padAxes[0] || padAxes[1]) {
    levelling = false;
    if (padAxes[0]) game.turn(axes.up, padAxes[0] * rate);
    if (padAxes[1]) game.turn(axes.right, padAxes[1] * rate);
  }
  if (levelling) {
    
    const q = mul([0, 0, 0, 1], conj(game.qT));
    const s = q[3] < 0 ? -1 : 1;
    const v = [q[0] * s, q[1] * s, q[2] * s];
    const len = Math.hypot(v[0], v[1], v[2]);
    const angle = 2 * Math.atan2(len, q[3] * s);
    if (angle < 0.002) { levelling = false; game.qT = normalize([0, 0, 0, 1]); return; }
    game.turn(v, Math.min(angle, LEVEL_RATE * (steadyNow() ? STEADY : 1) * dt));
  }
}





const coarseOnly = () => globalThis.matchMedia?.('(pointer: coarse)').matches && !globalThis.matchMedia?.('(any-pointer: fine)').matches;

const wantsFocus = () => usedKeys || !coarseOnly();
const focusEl = (node) => node?.focus({ preventScroll: true });
const visible = (el) => !!el && !el.hidden && !el.disabled && el.getClientRects().length > 0;
const onResult = (t) => !$('result').hidden && $('result').contains(t);
const menuOpen = () => !$('pause').hidden;

function focusPrimary() {
  if (!wantsFocus()) return;
  if (screen === 'title') focusEl($('t-open'));
  else if (screen === 'cabinet') {
    focusEl(document.querySelector('#drawers .drawer.open .drawer-face') || [...document.querySelectorAll('#drawers .drawer-face')].find((b) => !b.disabled) || $('c-to-title'));
  } else if (screen === 'travel') focusEl(document.querySelector('#travel .place-card button[aria-disabled="false"]') || $('v-back'));
  else if (screen === 'dealer') focusEl(document.querySelector('#dealer .shop-row button[aria-disabled="false"]') || $('d-back'));
  else if (screen === 'lobby') focusEl([$('l-start'), $('l-share'), $('l-leave')].find(visible));
  else if (screen === 'bench' && document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}


function stageBox() {
  const r = $('stage').getBoundingClientRect();
  const cap = $('h-hint').offsetHeight + 12;
  return { x: r.left, y: r.top, w: Math.max(40, r.width), h: Math.max(40, r.height - cap) };
}
const inBox = (a, b) => a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h;
function showAim() { aimOn = true; $('h-aim').hidden = false; }
function hideAim() { aimOn = false; const m = $('h-aim'); if (m) m.hidden = true; }
function placeAim() {
  const m = $('h-aim');
  m.style.left = `${aim.x}px`;
  m.style.top = `${aim.y}px`;
  refreshHover();
}

function openMenu() {
  if (screen !== 'bench' || menuOpen()) return;
  paused = true;
  held.clear();
  padAxes = [0, 0];
  menuReturn = document.activeElement;
  $('pause').hidden = false;
  $('hud').inert = true;
  ui.play('open');
  focusEl($('m-resume'));
  tell('menu', { open: true });
}
function closeMenu(restore = true) {
  if (!menuOpen()) { paused = false; return; }
  $('pause').hidden = true;
  $('hud').inert = false;
  paused = false;
  last = performance.now(); 
  if (restore) {
    if (menuReturn && menuReturn !== document.body && document.contains(menuReturn) && !menuReturn.hidden) focusEl(menuReturn);
    else document.activeElement?.blur?.();
  }
  tell('menu', { open: false });
}
const toTitle = () => { if (inRoom) leaveRoom(); else startGame(LEVELS[0], { title: true }); };

$('t-layers').addEventListener('click', () => { ui.play(menuCue('t-layers')); openCabinet(); });
$('c-dealer').addEventListener('click', () => { ui.play(menuCue('c-dealer')); openDealer(); });
$('c-travel').addEventListener('click', () => { ui.play(menuCue('c-travel')); openTravel(); });
$('v-back').addEventListener('click', () => { ui.play(menuCue('v-back')); openCabinet(); });
$('d-back').addEventListener('click', () => { ui.play(menuCue('d-back')); openCabinet(); });
$('c-to-title').addEventListener('click', () => { ui.play(menuCue('c-to-title')); toTitle(); });
$('m-resume').addEventListener('click', () => { ui.play(menuCue('m-resume')); closeMenu(); });
$('m-layers').addEventListener('click', () => {
  ui.play(menuCue('m-layers'));
  closeMenu(false);
  if (inRoom) leaveRoom(); else openCabinet(game?.level.drawer);
});
$('m-title').addEventListener('click', () => { ui.play(menuCue('m-title')); closeMenu(false); toTitle(); });

$('pause').addEventListener('click', (ev) => { if (ev.target === $('pause')) { ui.play('back'); closeMenu(); } });


for (const id of ['t-open', 't-room', 'h-back', 'r-next', 'r-again', 'l-start', 'l-share', 'l-join-go', 'l-leave']) {
  $(id).addEventListener('click', () => ui.play(menuCue(id)));
}


function navList() {
  if (menuOpen()) return MENU_BUTTONS.map($).filter(visible);
  if (screen === 'title') return TITLE_BUTTONS.map($).filter(visible);
  if (screen === 'bench') return onResult(document.activeElement) ? [...$('result').querySelectorAll('button')].filter(visible) : null;
  const root = $(screen);
  return [...root.querySelectorAll('button, a[href], input, summary')].filter((b) => visible(b) && b.tabIndex >= 0);
}

addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (/^(Arrow|Tab$|Enter$|Escape$| $|[ijkl]$)/i.test(ev.key)) usedKeys = true;
  const typing = ev.target?.tagName === 'INPUT';
  if (ev.key === 'Escape' || (ev.key === 'Backspace' && !typing)) {
    const act = backAction(screen, menuOpen());
    if (ev.key === 'Backspace' && (act === 'menu' || act === 'resume')) return; 
    if (!act) return;
    ev.preventDefault();
    if (act === 'menu') openMenu();
    else if (act === 'resume') { ui.play('back'); closeMenu(); }
    else if (act === 'title') { ui.play('back'); toTitle(); }
    else if (act === 'cabinet') { ui.play('back'); openCabinet(); }
    else if (act === 'leave') $('l-leave').click();
    return;
  }
  const word = navKey(ev.key);
  if (!word || typing) return;
  const list = navList();
  if (!list || !list.length) return;
  ev.preventDefault();
  const at = list.indexOf(document.activeElement);
  const next = list[stepFocus(at, STEP[word], list.length)];
  if (next && next !== document.activeElement) { focusEl(next); ui.play('focus'); }
});


function pressKey(key) {
  usedKeys = true;
  const bench = screen === 'bench' && !menuOpen() && !onResult(document.activeElement);
  let t = document.activeElement;
  if (!bench && (!t || t === document.body)) {
    if (menuOpen()) focusEl($('m-resume'));
    else if (screen === 'bench' && !$('result').hidden) focusEl([$('r-next'), $('r-again'), $('r-cabinet')].find(visible));
    else focusPrimary();
    t = document.activeElement;
    if (key !== 'Escape') return; 
  }
  
  if (!bench && key === 'Enter' && t && t !== document.body) { t.click(); return; }
  const target = bench ? window : (t || document);
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  if (bench) window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
}
let padState = null;
let padLoop = 0;
function pollPad() {
  padLoop = 0;
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!p) { padState = null; padAxes = [0, 0]; return; }
  const bench = screen === 'bench' && !menuOpen() && !onResult(document.activeElement);
  
  padAxes = bench && !paused ? padTurn(p) : [0, 0];
  if (padAxes[0] || padAxes[1]) usedKeys = true;
  const r = padPresses(padState, padHeld(p, { stickDirs: !bench }), performance.now());
  padState = r.state;
  for (const w of r.presses) {
    const key = (bench ? PAD_KEY_BENCH : PAD_KEY_MENU)[w];
    if (key) pressKey(key);
  }
  padLoop = requestAnimationFrame(pollPad);
}

addEventListener('gamepadconnected', () => { if (!padLoop) padLoop = requestAnimationFrame(pollPad); });


function frame(now) {
  requestAnimationFrame(frame);
  const gap = now - last, dt = Math.min(0.1, gap / 1000);
  last = now;
  if (!paused) life.frame(now);
  if ((screen !== 'title' && screen !== 'bench') || !game) return;
  
  
  if (paused) return;
  const t0 = performance.now();

  if (screen === 'title') game.turn([0, 1, 0], IDLE_TURN * dt);
  applyKeys(dt);

  acc += dt;
  let ticks = 0;
  const tickStart = performance.now();
  while (acc >= DT && ticks < MAX_TICKS_PER_FRAME) { game.step(); acc -= DT; ticks++; }
  if (ticks === MAX_TICKS_PER_FRAME) acc = 0;
  if (ticks) {
    const per = (performance.now() - tickStart) / ticks;
    stats.tickMs += (per - stats.tickMs) * 0.05;
    if (per > stats.tickWorst) stats.tickWorst = per;
    stats.ticks += ticks;
  }

  const ev = game.drain();
  view.handle(ev);
  for (const e of ev) if (e.type === 'dig') life.stir(0.35); else if (e.type === 'sheet' || e.type === 'pour' || e.type === 'opal' || e.type === 'freed') life.stir(0.7); else if (e.type === 'melt') life.stir(0.2); else if (e.type === 'collapse' || e.type === 'blast') life.stir(1);

  if (screen === 'bench') {
    sound.events(ev);
    tellFelt(ev);
    for (const e of ev) {
      if (e.type === 'crack') drawSeals();
      
      if (e.type === 'blast' || (e.type === 'snuff' && e.lost)) {
        keepPurse(useStick(save.purse) || save.purse);
        if (e.type === 'blast') tell('blast', { level: game.level.id, cubes: e.n });
        if (!save.purse.sticks && tool === 'dynamite') pickTool('pick');
        drawBag();
      }
      if (e.type === 'snuff') setHint('');
      
      if (e.type === 'creak' && !told.creak && game.state === 'play') { told.creak = true; setHint(S.hintCreak, 6000); }
      if (e.type === 'thaw' && !told.thaw && game.state === 'play') { told.thaw = true; setHint(S.travel.thaw, 6000); }
    }
    if (armed && game.block.kind[armed.i] !== ROCK) armed = null;
    const lit = game.state === 'play' ? game.fuse : null;
    if (lit) sound.play('fuse');
    view.setStick(lit || (game.state === 'play' ? armed : null), lit ? lit.left / FUSE : null);
    drawSticks();
    $('h-left').textContent = count(S.rockLeft, game.block.rockLeft);
    seismo.push(game.state === 'play' ? game.tremor + Math.min(0.05, Math.hypot(...game.w) * 0.02) * Math.sin(now * 0.09) : 0);
    seismo.draw();
    if (!told.strain && view.worstRed > FATIGUE_FROM && game.state === 'play') { told.strain = true; setHint(S.hintStrain, 8000); }
    hoverCheck += dt;
    if (hoverCheck > 0.12) { hoverCheck = 0; refreshHover(); }

    if ((game.state === 'freed' || game.state === 'done' || game.state === 'fallen') && !endedAt) {
      endedAt = now;
      view.setGhost(0);
      view.setMarks();
      if (inRoom) net.report(); 
    }
    if (game.state === 'done' && !labelShown) {
      
      const wait = SHOW_LABEL_AFTER[game.result];
      if ((now - endedAt) / 1000 >= wait) showLabel();
    }
    if (endedAt && game.result === 'won' && turnedShow < Math.PI * 2) {
      const a = Math.min(Math.PI * 2 - turnedShow, 0.9 * dt);
      game.turn([0, 1, 0], a);
      turnedShow += a;
    }
  }
  const drew = view.frame(dt);
  const spent = performance.now() - t0;
  
  if (drewLast) governor.frame(gap, spent);
  drewLast = drew;
  stats.drawn += drew ? 1 : 0;
  stats.frameMs += (spent - stats.frameMs) * 0.05;
  stats.frames++;
}

async function boot() {
  await RAPIER.init();
  
  try { await document.fonts.load('52px "IM Fell English"'); } catch {  }
  view = new PlateView($('plate'));
  governor = createGovernor({ deviceRatio: devicePixelRatio || 1, apply: (level) => view.setQuality(level) });
  seismo.canvas = $('seismo');
  seismo.g = seismo.canvas.getContext('2d');

  
  const letters = [...S.title];
  const tTitle = $('t-title');
  tTitle.setAttribute('aria-label', S.title);
  tTitle.style.setProperty('--letters', letters.length);
  tTitle.innerHTML = letters.map((ch, i) => `<span class="letter" aria-hidden="true" style="--i:${i}">${ch}</span>`).join('');
  $('t-sub').textContent = S.titleSub;
  $('t-blurb').textContent = S.titleBlurb;
  $('t-imprint').textContent = S.imprint;
  $('t-layers').textContent = S.layers;
  $('c-to-title').textContent = S.toTitle;
  $('m-head').textContent = S.menuHead;
  $('m-resume').textContent = S.resume;
  $('m-layers').textContent = S.layers;
  $('m-title').textContent = S.toTitle;
  wireRoom();
  $('c-title').textContent = S.cabinet;
  $('c-sub').textContent = S.cabinetSub;
  $('c-home').textContent = S.home;
  
  for (const [host, prepend] of [[$('c-sound'), false], [$('stage'), false]]) {
    mountSoundToggle({
      host, prepend, className: 'sound-switch',
      isMuted: () => readMuted(SOUND_KEY),
      setMuted: (m) => writeMuted(SOUND_KEY, m),
      label: (m) => (m ? S.soundOff : S.soundOn),
      describe: (m) => (m ? S.soundOff : S.soundOn),
    });
  }
  
  
  $('t-open').addEventListener('click', () => (joinCode ? joinRoom(joinCode) : startGame(nextToDig())));
  $('h-back').addEventListener('click', () => (inRoom ? leaveRoom() : openCabinet(game?.level.drawer)));
  
  
  onBack(() => {
    if (screen === 'bench') { $('h-back').click(); return true; }
    if (screen === 'lobby') { leaveRoom(); return true; }
    if (screen === 'dealer' || screen === 'travel') { openCabinet(); return true; }
    if (screen === 'cabinet') { startGame(LEVELS[0], { title: true }); return true; }
    return false;
  });
  $('h-lever').addEventListener('click', () => {
    steadyLever = !steadyLever;
    $('h-lever').setAttribute('aria-pressed', String(steadyLever));
    ui.play(steadyLever ? 'toggleOn' : 'toggleOff');
  });
  const plate = $('plate');
  plate.addEventListener('pointerdown', canvasDown);
  plate.addEventListener('pointermove', canvasMove);
  plate.addEventListener('pointerup', canvasUp);
  plate.addEventListener('pointercancel', canvasUp);
  plate.addEventListener('wheel', (e) => { e.preventDefault(); view.addZoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  addEventListener('resize', () => requestAnimationFrame(reframe));

  
  window.__fossick = { get game() { return game; }, get view() { return view; }, stats, get screen() { return screen; }, get room() { return room; }, get net() { return net; } };

  if (cheats.rivals != null) {
    setRoomClass(true);
    roomUi.drawBox(fakeRoom(cheats.rivals), 0, false);
  }
  if (params.has('collection')) save.collection = params.get('collection');
  if (cheats.dealer) openDealer();
  else if (params.has('travel')) openTravel();
  else if (cheats.drawer && drawersNow().some((d) => d.id === cheats.drawer)) openCabinet(cheats.drawer);
  else if (cheats.level || cheats.win || cheats.lose || cheats.dug != null) {
    startGame(LEVELS.find((l) => l.id === cheats.level) || LEVELS[0]);
  } else startGame(LEVELS[0], { title: true });

  last = performance.now();
  requestAnimationFrame(frame);
}

boot().catch((err) => { console.error(err); document.body.append(String(err)); });
