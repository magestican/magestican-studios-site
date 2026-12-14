










import { CELL, COLS_PER_PIECE, PIECE_H, PIECE_W, pageSize } from '../../../web-engine/scribble/layout.js';
import { BLOT, createPage, paintStroke, rubStroke } from '../../../web-engine/scribble/paint.js';
import { DRAW_CHOICES, SLURP_R, TUMMY_CAP, aim, createMatch, ringNow, step, stroke } from '../../../web-engine/scribble/match.js';
import { HABITS, botFinishDrawing, botTick, createBot } from '../../../web-engine/scribble/bot.js';
import { createSmudgies, smudgeTick, tapSmudgie } from '../../../web-engine/scribble/smudgies.js';
import { BRISTLES } from './bristles.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { SFX_TAKES, MENU_CUES, MUSIC_TRACKS, createCueGate, cueFor, followSound, trackFor } from './sound.js';



const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), Object.keys(SFX_TAKES), SFX_TAKES);
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES);
const music = createTrackMusic({ game: 'scribble-slurp', manifestUrl: new URL('../assets/music/music.json', import.meta.url), trackIds: MUSIC_TRACKS });
const cueGate = createCueGate();
function cue(name) {
  if (cueGate(name, performance.now())) sfx.play(name);
}

const RES = 2; 
const BRUSHES = [4, 9, 18]; 
const PAPER = '#fffdf6';
const BLOT_INK = '#5d5a6b';
const DT = 1 / 60;

const $ = (id) => document.getElementById(id);
const cv = $('board');
const ctx = cv.getContext('2d');

const settings = loadSettings();
let mode = 'title'; 
let match = null;
let bots = [];
let pieces = []; 
let quiet = null; 
let tool = { brush: 1, shade: 0, rubber: false };
let view = { x: 0, y: 0, s: 1 }; 
let pointer = null; 
let acc = 0;
let last = 0;
let bellAt = 0;
let fx = []; 
let lastPhase = ''; 

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('scribble-slurp:settings') || '{}');
    return {
      seats: Number.isInteger(s.seats) && s.seats >= 2 && s.seats <= 12 ? s.seats : 4,
      drawSec: DRAW_CHOICES.includes(s.drawSec) ? s.drawSec : 60,
      level: ['gentle', 'keen', 'sharp'].includes(s.level) ? s.level : 'gentle',
    };
  } catch {
    return { seats: 4, drawSec: 60, level: 'gentle' };
  }
}
function saveSettings() {
  try { localStorage.setItem('scribble-slurp:settings', JSON.stringify(settings)); } catch {  }
}


const params = new URLSearchParams(location.search);
let cheatOnce = params.get('cheat') || '';



function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', fit);


function boardArea() {
  const top = $('hud').getBoundingClientRect().bottom + 8;
  const tb = $('tools');
  const bottom = tb.hidden ? innerHeight - 16 : tb.getBoundingClientRect().top - 8;
  return { x: 12, y: top, w: innerWidth - 24, h: Math.max(80, bottom - top) };
}

function fitRect(w, h) {
  const a = boardArea();
  const s = Math.min(a.w / w, a.h / h);
  return { s, x: a.x + (a.w - w * s) / 2, y: a.y + (a.h - h * s) / 2 };
}



function makePieces(n) {
  pieces = Array.from({ length: n }, () => {
    const c = document.createElement('canvas');
    c.width = PIECE_W * RES;
    c.height = PIECE_H * RES;
    const g = c.getContext('2d');
    g.scale(RES, RES);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    return c;
  });
}

function drawStrokeOn(seat, x0, y0, x1, y1, r, shade) {
  const g = pieces[seat].getContext('2d');
  g.strokeStyle = BRISTLES[seat].shades[shade] || BRISTLES[seat].shades[0];
  g.lineWidth = r * 2;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1 + 0.01, y1);
  g.stroke();
}



function clearCells(seat, cells) {
  const g = pieces[seat].getContext('2d');
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  for (const i of cells) {
    const cx = (i % COLS_PER_PIECE) * CELL + CELL / 2;
    const cy = Math.floor(i / COLS_PER_PIECE) * CELL + CELL / 2;
    g.moveTo(cx + CELL * 0.75, cy);
    g.arc(cx, cy, CELL * 0.75, 0, Math.PI * 2);
  }
  g.fill();
  g.restore();
}

function blotCells(seat, cells) {
  const g = pieces[seat].getContext('2d');
  g.fillStyle = BLOT_INK;
  g.beginPath(); 
  for (const i of cells) {
    const cx = (i % COLS_PER_PIECE) * CELL + CELL / 2;
    const cy = Math.floor(i / COLS_PER_PIECE) * CELL + CELL / 2;
    g.moveTo(cx + CELL * 0.75, cy);
    g.arc(cx, cy, CELL * 0.75, 0, Math.PI * 2);
  }
  g.fill();
}



function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
}

function syncSetup() {
  $('seats-n').textContent = String(settings.seats);
  for (const b of document.querySelectorAll('[data-draw]')) b.setAttribute('aria-pressed', String(Number(b.dataset.draw) === settings.drawSec));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === settings.level));
  $('play-sub').textContent = `with ${settings.seats - 1} CPU painter${settings.seats > 2 ? 's' : ''}`;
}

function toTitle() {
  mode = 'title';
  match = null;
  quiet = null;
  $('hud').hidden = true;
  $('tools').hidden = true;
  show('title');
  syncSetup();
  syncMusic();
}

function startFair() {
  const n = settings.seats;
  match = createMatch(n, { drawSec: settings.drawSec });
  bots = [];
  for (let s = 1; s < n; s++) bots.push(createBot(s, { habit: HABITS[(s + Math.floor(Math.random() * 3)) % 3], level: settings.level, seed: Math.floor(Math.random() * 1e9) }));
  makePieces(n);
  tool = { brush: 1, shade: 0, rubber: false };
  fx = [];
  mode = 'fair';
  show('none');
  $('hud').hidden = false;
  $('tools').hidden = false;
  $('done-btn').hidden = false;
  $('save-btn').hidden = true;
  syncTools();
  renderSeats();
  lastPhase = match.phase;
  syncMusic();
  sfx.play('page');
  
  const cheat = cheatOnce;
  cheatOnce = '';
  if (cheat === 'bell' || cheat === 'slurp') {
    for (const b of bots) botFinishDrawing(match, b);
    paintStroke(match.page, 0, 60, 120, 240, 300, 12);
    drawStrokeOn(0, 60, 120, 240, 300, 12, 0);
    for (const e of match.events.splice(0)) handleEvent(e);
    ringNow(match);
    if (cheat === 'slurp') match.cfg.bellSec = 0.05;
  }
}

function startQuiet() {
  const page = createPage(1);
  makePieces(1);
  quiet = { page, sm: createSmudgies(Math.floor(Math.random() * 1e9)), poppedShow: 0 };
  tool = { brush: 1, shade: 0, rubber: false };
  fx = [];
  mode = 'quiet';
  show('none');
  $('hud').hidden = false;
  $('tools').hidden = false;
  $('done-btn').hidden = true;
  $('save-btn').hidden = false; 
  syncTools();
  renderSeats();
  syncMusic();
  sfx.play('page');
}



function syncTools() {
  $('brush-btn').dataset.size = String(tool.brush);
  $('shade-btn').style.setProperty('--c', BRISTLES[0].shades[tool.shade]);
  $('rubber-btn').setAttribute('aria-pressed', String(tool.rubber));
  const drawing = mode === 'quiet' || (match && match.phase === 'draw');
  $('tools').classList.toggle('slurping', !drawing);
}

function renderSeats() {
  const row = $('seats');
  row.textContent = '';
  row.style.visibility = mode === 'quiet' ? 'hidden' : ''; 
  const n = mode === 'quiet' ? 1 : match.page.n;
  for (let s = 0; s < n; s++) {
    const d = document.createElement('span');
    d.className = 'seat';
    d.style.setProperty('--c', BRISTLES[s].shades[0]);
    d.title = BRISTLES[s].name;
    d.dataset.seat = String(s);
    if (s === 0) d.classList.add('me');
    row.appendChild(d);
  }
}

function updateHud() {
  const clock = $('clock');
  if (mode === 'quiet') {
    clock.textContent = quiet.sm.popped ? `${quiet.sm.popped} popped` : 'Paint!';
    return;
  }
  const secs = Math.max(0, Math.ceil(match.left));
  clock.textContent = match.phase === 'draw' ? `Draw ${secs}` : match.phase === 'slurp' ? `Slurp ${secs}` : match.phase === 'bell' ? 'Ding!' : '';
  for (const el of $('seats').children) {
    const s = Number(el.dataset.seat);
    el.classList.toggle('out', match.phase !== 'draw' && match.page.counts[s] <= 0);
  }
}



function handleEvent(e) {
  const c = cueFor(e, 0);
  if (c) cue(c);
  switch (e.type) {
    case 'stroke': drawStrokeOn(e.seat, e.x0, e.y0, e.x1, e.y1, e.r, e.shade); break;
    case 'rub': clearCells(e.seat, e.cells); break;
    case 'slurp':
      for (const h of e.hits) clearCells(h.seat, h.cells);
      break;
    case 'bell':
      music.duck(0.35, 1400);
      bellAt = performance.now();
      pointer = null;
      tool.rubber = false;
      $('done-btn').hidden = true;
      syncTools();
      $('bell').hidden = false;
      setTimeout(() => { $('bell').hidden = true; }, 1600);
      break;
    case 'out': {
      const r = match.page.rects[e.seat];
      fx.push({ x: r.x + PIECE_W / 2, y: r.y + PIECE_H / 2, t: 0, color: BRISTLES[e.seat].shades[0], kind: 'confetti' });
      break;
    }
    case 'hiccup': {
      const s = match.slurpies[e.seat];
      fx.push({ x: s.x, y: s.y - SLURP_R, t: 0, color: BRISTLES[e.seat].shades[2], kind: 'bubble' });
      break;
    }
    case 'done': setTimeout(() => showResults(e.winner), 900); break;
    default: break;
  }
}

function showResults(winner) {
  if (mode !== 'fair') return;
  $('hud').hidden = true;
  $('tools').hidden = true;
  const b = BRISTLES[winner];
  $('win-name').textContent = winner === 0 ? 'You win!' : `${b.name} wins!`;
  $('win-name').style.color = b.shades[1];
  const pic = $('win-pic');
  const g = pic.getContext('2d');
  pic.width = PIECE_W * RES;
  pic.height = PIECE_H * RES;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, pic.width, pic.height);
  g.drawImage(pieces[winner], 0, 0);
  $('win-note').textContent = match.winner === 0 ? 'Your picture hangs in the town hall.' : 'Their picture hangs in the town hall.';
  mode = 'results';
  show('results');
  syncMusic();
}



function toPage(px, py) {
  return { x: (px - view.x) / view.s, y: (py - view.y) / view.s };
}

function onDown(ev) {
  if (mode !== 'fair' && mode !== 'quiet') return;
  ev.preventDefault();
  
  try { cv.setPointerCapture(ev.pointerId); } catch {  }
  const p = toPage(ev.clientX, ev.clientY);
  if (mode === 'quiet') {
    const popped = tapSmudgie(quiet.sm, p.x, p.y);
    if (popped) {
      sfx.play('smudgiePop');
      fx.push({ x: popped.x, y: popped.y, t: 0, color: '#2b2838', kind: 'pop' });
      return;
    }
  }
  if (mode === 'fair' && match.phase === 'slurp') {
    pointer = { id: ev.pointerId };
    aim(match, 0, p.x, p.y);
    return;
  }
  if (mode === 'fair' && match.phase !== 'draw') return;
  pointer = { id: ev.pointerId, lx: p.x, ly: p.y };
  paintAt(p.x, p.y, p.x, p.y);
}

function onMove(ev) {
  if (!pointer || ev.pointerId !== pointer.id) return;
  const p = toPage(ev.clientX, ev.clientY);
  if (mode === 'fair' && match.phase === 'slurp') { aim(match, 0, p.x, p.y); return; }
  if (pointer.lx === undefined) return;
  paintAt(pointer.lx, pointer.ly, p.x, p.y);
  pointer.lx = p.x;
  pointer.ly = p.y;
}

function onUp(ev) {
  if (pointer && ev.pointerId === pointer.id) pointer = null;
}

function paintAt(x0, y0, x1, y1) {
  const r = tool.rubber ? BRUSHES[2] : BRUSHES[tool.brush];
  if (mode === 'quiet') {
    cue(tool.rubber ? 'rub' : 'paint');
    if (tool.rubber) clearCells(0, rubStroke(quiet.page, 0, x0, y0, x1, y1, r));
    else { paintStroke(quiet.page, 0, x0, y0, x1, y1, r); drawStrokeOn(0, x0, y0, x1, y1, r, tool.shade); }
    return;
  }
  stroke(match, 0, x0, y0, x1, y1, r, tool.shade, tool.rubber);
}

cv.addEventListener('pointerdown', onDown);
cv.addEventListener('pointermove', onMove);
cv.addEventListener('pointerup', onUp);
cv.addEventListener('pointercancel', onUp);



function syncMusic() {
  const track = trackFor({ mode, phase: match?.phase ?? null });
  if (music.track() !== track) music.setTrack(track);
  followSound(music, uiSoundOn());
}
function drawSound() {
  const on = uiSoundOn();
  for (const b of document.querySelectorAll('.sound-btn')) {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    b.classList.toggle('off', !on);
  }
}
for (const b of document.querySelectorAll('.sound-btn')) {
  b.addEventListener('click', () => {
    setUiSound(!uiSoundOn());
    drawSound();
    ui.play('toggle');
    followSound(music, uiSoundOn());
  });
}
drawSound();

for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => syncMusic(), { once: true, capture: true });

$('play-btn').addEventListener('click', () => { ui.play('start'); startFair(); });
$('quiet-btn').addEventListener('click', () => { ui.play('start'); startQuiet(); });
$('more-btn').addEventListener('click', () => {
  ui.play('tap');
  const open = $('more').hidden;
  $('more').hidden = !open;
  $('more-btn').setAttribute('aria-expanded', String(open));
});
$('seats-minus').addEventListener('click', () => { ui.play('tap'); settings.seats = Math.max(2, settings.seats - 1); saveSettings(); syncSetup(); });
$('seats-plus').addEventListener('click', () => { ui.play('tap'); settings.seats = Math.min(12, settings.seats + 1); saveSettings(); syncSetup(); });
for (const b of document.querySelectorAll('[data-draw]')) b.addEventListener('click', () => { ui.play('tap'); settings.drawSec = Number(b.dataset.draw); saveSettings(); syncSetup(); });
for (const b of document.querySelectorAll('[data-level]')) b.addEventListener('click', () => { ui.play('tap'); settings.level = b.dataset.level; saveSettings(); syncSetup(); });
$('brush-btn').addEventListener('click', () => { ui.play('toggle'); tool.brush = (tool.brush + 1) % BRUSHES.length; tool.rubber = false; syncTools(); });
$('shade-btn').addEventListener('click', () => { ui.play('toggle'); tool.shade = (tool.shade + 1) % 3; tool.rubber = false; syncTools(); });
$('rubber-btn').addEventListener('click', () => { ui.play('toggle'); tool.rubber = !tool.rubber; syncTools(); });
$('done-btn').addEventListener('click', () => { ui.play('tap'); if (match && match.phase === 'draw') { for (const b of bots) botFinishDrawing(match, b); ringNow(match); } });
$('home-btn').addEventListener('click', () => { ui.play('back'); toTitle(); });
$('again-btn').addEventListener('click', () => { ui.play('start'); startFair(); });
$('results-home').addEventListener('click', () => { ui.play('back'); toTitle(); });
$('save-btn').addEventListener('click', savePicture);

function savePicture() {
  const seat = 0;
  const c = document.createElement('canvas');
  c.width = PIECE_W * RES;
  c.height = PIECE_H * RES;
  const g = c.getContext('2d');
  g.fillStyle = PAPER;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(pieces[seat], 0, 0);
  const a = document.createElement('a');
  a.download = 'my-scribble.png';
  a.href = c.toDataURL('image/png');
  a.click();
}



function drawPiecePaper(x, y, w, h, s) {
  ctx.fillStyle = 'rgba(80, 60, 30, 0.12)';
  ctx.fillRect(x + 3 * s, y + 4 * s, w, h);
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w, h);
}

function drawSlurpy(sl, s) {
  const b = BRISTLES[sl.seat];
  const x = view.x + sl.x * view.s;
  const y = view.y + sl.y * view.s;
  const grow = 1 + 0.35 * Math.min(1, sl.tummy / TUMMY_CAP);
  const r = SLURP_R * view.s * grow;
  ctx.save();
  ctx.globalAlpha = sl.ghost ? 0.4 : 1;
  ctx.fillStyle = b.shades[0];
  ctx.strokeStyle = sl.seat === 0 ? '#3a2a1c' : b.shades[1];
  ctx.lineWidth = sl.seat === 0 ? 4 : 2.5;
  
  const ang = Math.atan2(sl.ty - sl.y, sl.tx - sl.x);
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(ang) * r * 0.6, y + Math.sin(ang) * r * 0.6);
  ctx.lineTo(x + Math.cos(ang) * r * 1.5, y + Math.sin(ang) * r * 1.5);
  ctx.lineWidth = Math.max(3, r * 0.35);
  ctx.strokeStyle = b.shades[1];
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = sl.seat === 0 ? 4 : 2.5;
  ctx.strokeStyle = sl.seat === 0 ? '#3a2a1c' : b.shades[1];
  ctx.stroke();
  if (sl.seat === 0) {
    
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - r - 16);
    ctx.lineTo(x + 8, y - r - 16);
    ctx.lineTo(x, y - r - 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  void s;
}

function drawFx(dt) {
  fx = fx.filter((f) => (f.t += dt) < 0.9);
  for (const f of fx) {
    const x = view.x + f.x * view.s;
    const y = view.y + f.y * view.s;
    const k = f.t / 0.9;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = f.color;
    if (f.kind === 'confetti') {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ctx.fillRect(x + Math.cos(a) * k * 90, y + Math.sin(a) * k * 90 + k * k * 40, 7, 5);
      }
    } else if (f.kind === 'pop') {
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 10 + k * 40, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y - k * 40, 6 + k * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSmudgies(t) {
  for (const s of quiet.sm.list) {
    const x = view.x + s.x * view.s;
    const y = view.y + s.y * view.s;
    const r = 11 * view.s;
    const bob = Math.sin(t * 8 + s.id) * 2;
    ctx.fillStyle = '#211e2c';
    ctx.beginPath();
    ctx.arc(x, y + bob, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.2 + bob, r * 0.28, 0, Math.PI * 2);
    ctx.arc(x + r * 0.35, y - r * 0.2 + bob, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#211e2c';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.15 + bob, r * 0.12, 0, Math.PI * 2);
    ctx.arc(x + r * 0.4, y - r * 0.15 + bob, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render(now, dt) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (mode === 'quiet') {
    const f = fitRect(PIECE_W, PIECE_H);
    view = f;
    drawPiecePaper(f.x, f.y, PIECE_W * f.s, PIECE_H * f.s, f.s);
    ctx.drawImage(pieces[0], f.x, f.y, PIECE_W * f.s, PIECE_H * f.s);
    drawSmudgies(now / 1000);
    drawFx(dt);
    return;
  }
  if (mode !== 'fair' && mode !== 'results') return;
  if (mode === 'results') return;
  if (match.phase === 'draw') {
    
    const f = fitRect(PIECE_W, PIECE_H);
    view = f; 
    drawPiecePaper(f.x, f.y, PIECE_W * f.s, PIECE_H * f.s, f.s);
    ctx.drawImage(pieces[0], f.x, f.y, PIECE_W * f.s, PIECE_H * f.s);
    return;
  }
  
  const size = pageSize(match.page.n);
  const f = fitRect(size.w, size.h);
  view = f;
  ctx.fillStyle = '#efe4cc';
  ctx.fillRect(f.x, f.y, size.w * f.s, size.h * f.s);
  const k = match.phase === 'bell' ? Math.min(1, (now - bellAt) / 1400) : 1;
  for (const r of match.page.rects) {
    const x = f.x + r.x * f.s;
    const y = f.y + r.y * f.s;
    const w = r.w * f.s;
    const h = r.h * f.s;
    drawPiecePaper(x, y, w, h, f.s);
    ctx.drawImage(pieces[r.seat], x, y, w, h);
    if (k < 1) {
      
      ctx.fillStyle = '#d9c7a2';
      ctx.fillRect(x, y + h * k * k, w, h * (1 - k * k));
    }
    if (match.page.counts[r.seat] <= 0 && match.phase === 'slurp') {
      ctx.fillStyle = 'rgba(255, 253, 246, 0.6)';
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = BRISTLES[r.seat].shades[0];
    ctx.lineWidth = r.seat === 0 ? 4 : 2;
    ctx.strokeRect(x, y, w, h);
  }
  if (match.phase === 'slurp' || match.phase === 'done') for (const sl of match.slurpies) drawSlurpy(sl, f.s);
  drawFx(dt);
}



function frame(now) {
  const dt = Math.min(0.1, (now - (last || now)) / 1000);
  last = now;
  if (mode === 'fair' && match && match.phase !== 'done') {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      for (const b of bots) botTick(match, b, DT);
      for (const e of step(match, DT)) handleEvent(e);
      for (const e of match.events.splice(0)) handleEvent(e);
    }
    updateHud();
    syncToolsIfPhaseChanged();
  } else if (mode === 'quiet') {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      for (const e of smudgeTick(quiet.sm, quiet.page, DT, { cols: COLS_PER_PIECE, cell: CELL })) {
        const c = cueFor(e, 0);
        if (c) cue(c);
        if (e.type === 'blot') blotCells(0, e.cells);
      }
    }
    updateHud();
  } else {
    acc = 0;
  }
  render(now, dt);
  requestAnimationFrame(frame);
}

function syncToolsIfPhaseChanged() {
  if (match.phase !== lastPhase) {
    lastPhase = match.phase;
    syncTools();
    syncMusic();
  }
}

fit();
toTitle();
if (params.get('seats')) settings.seats = Math.min(12, Math.max(2, Number(params.get('seats')) || 4));
if (DRAW_CHOICES.includes(Number(params.get('draw')))) settings.drawSec = Number(params.get('draw'));
syncSetup();
if (params.get('cheat') === 'quiet') startQuiet();
else if (params.get('cheat')) startFair();
document.documentElement.dataset.ready = '1';
requestAnimationFrame(frame);


window.__scribble = { get match() { return match; }, get quiet() { return quiet; }, get view() { return view; }, BLOT };
