










import { CELL, COLS_PER_PIECE, PIECE_H, PIECE_W, pageSize, pickShape } from '../../../web-engine/scribble/layout.js';
import { BLOT, cellCentre, createPage, paintStroke, rubStroke } from '../../../web-engine/scribble/paint.js';
import { DRAW_CHOICES, SLURP_R, TUMMY_CAP, TWISTS, aim, canTurn, createMatch, dealTwist, gulp, holdClock, mouthOf, ringNow, step, stroke } from '../../../web-engine/scribble/match.js';
import { DROP_SEC, PRESS_SEC, bodyRadius, fxUnder, lungePulse, pickDrops } from './feel.js';
import { HABITS, botFinishDrawing, botTick, createBot } from '../../../web-engine/scribble/bot.js';
import { FAIR_MAX, TAP_R, createSmudgies, hitSmudgie, scrubSmudgies, smudgeTick, smudgieAt, tapSmudgie } from '../../../web-engine/scribble/smudgies.js';
import { FLICK_SPEED, createTrail, flickSmudgies, flyGone, flyStep, pushTrail, velocityOf } from '../../../web-engine/scribble/flick.js';
import { TWIST_WORDS, twistFigures } from './twistArt.js';
import { BAND, dealShapes, guideMask, shapeLines } from '../../../web-engine/scribble/shapes.js';
import { pointsLabel, quietShape, sturdyPaintCells } from './guide.js';
import { BRISTLES } from './bristles.js';
import { MINE, SLURPY_ART, bigPageFit, bigPageMark, boardTabShows, drawOrder, drawnPose, poseOffPage, slurpyLook, slurpyPlace, slurpyPose, slurpyShape } from './mine.js';
import { figureSize, hideIfBroken, loadCast, slurpyArt } from './cast.js';
import { SLURPY_FRAME } from './slurpies12.js';
import { TUG_SEATS, createMineMode } from './mineMode.js';
import { createStretchPad, createStretchPicture } from './stretchPad.js';
import { leadPx, steerPoint, touchReserve } from './steer.js';
import { screenTransform } from './screen.js';
import { CAM_ZOOM, cameraOn, cameraTarget, easeView, edgeHint, nearestDrinkable } from './camera.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { CUE_FILE, SFX_TAKES, MENU_CUES, MUSIC_TRACKS, createCueGate, cueFor, followSound, trackFor, tugCue } from './sound.js';
import { MSG, createMirror, createOutbox, fairSize, gridsMessage, packSeats, readScrub } from './room.js';
import { PREFIX, canLink, createGuestLink, createHostLink, joinCodeFrom, linkFor } from './net.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import { normaliseCode } from '../../../web-engine/words/coop.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';



const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), Object.keys(SFX_TAKES), SFX_TAKES);
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES);
const music = createTrackMusic({ game: 'scribble-slurp', manifestUrl: new URL('../assets/music/music.json', import.meta.url), trackIds: MUSIC_TRACKS });
const cueGate = createCueGate();
function cue(name) {
  if (cueGate(name, performance.now())) sfx.play(CUE_FILE[name] || name);
}

const RES = 2; 
const BRUSHES = [4, 9, 18]; 
const PAPER = '#fffdf6';
const BLOT_INK = '#66708c'; 
const DT = 1 / 60;





const SMUDGIE_PAINTED = true;

const castArt = loadCast(new URL('../assets/cast/', import.meta.url), ['smudgie', 'slurpies']);
for (const img of document.querySelectorAll('img.cast')) hideIfBroken(img);

const $ = (id) => document.getElementById(id);
const cv = $('board');
const ctx = cv.getContext('2d');

const settings = loadSettings();
let mode = 'title'; 
let tugMode = null; 
let match = null;
let bots = [];
let pieces = []; 
let rims = []; 
let quiet = null; 



let fairSm = new Map();
let tool = { brush: 1, shade: 0, rubber: false };
let view = { x: 0, y: 0, s: 1 }; 
let cam = null; 
let pointer = null; 
let acc = 0;
let last = 0;
let bellAt = 0;
let fx = []; 
let flyers = []; 
let lastPhase = ''; 
let myPill = null; 
let me = 0; 


let room = null;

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
let lastTwist = ''; 
let cheatOnce = params.get('cheat') || '';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;



const dpr = () => Math.min(2, window.devicePixelRatio || 1);
function fit() {
  cv.width = Math.round(innerWidth * dpr());
  cv.height = Math.round(innerHeight * dpr());
  ctx.setTransform(...screenTransform(dpr(), cv.getBoundingClientRect()));
}
addEventListener('resize', fit);




const SLURP_WIDE = matchMedia('(min-aspect-ratio: 5/4) and (min-width: 700px)');


function boardArea() {
  const top = $('hud').getBoundingClientRect().bottom + 8;
  const tb = $('tools');
  const tr = tb.getBoundingClientRect();
  
  const bottom = tb.hidden || tr.height === 0 ? innerHeight - 16 : tr.top - 8;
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
  if (rims[seat]) clearOn(rims[seat], cells);
  clearOn(pieces[seat], cells);
}

function clearOn(canvas, cells) {
  const g = canvas.getContext('2d');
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
  if (titlePad) titlePad.active(id === 'title'); 
}

function syncSetup() {
  $('seats-n').textContent = String(settings.seats);
  for (const b of document.querySelectorAll('[data-draw]')) b.setAttribute('aria-pressed', String(Number(b.dataset.draw) === settings.drawSec));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === settings.level));
  $('fair-sub').textContent = `with ${settings.seats - 1} CPU painter${settings.seats > 2 ? 's' : ''}`;
}

function toTitle() {
  mode = 'title';
  match = null;
  showTwist(''); 
  setTwistIcon('');
  quiet = null;
  tugMode = null;
  $('hud').hidden = true;
  $('hud').classList.remove('bare');
  $('tools').hidden = true;
  show('title');
  syncSetup();
  syncMusic();
}

const cpuFor = (s) => createBot(s, { habit: HABITS[(s + Math.floor(Math.random() * 3)) % 3], level: settings.level, seed: Math.floor(Math.random() * 1e9), shape: match?.shapes?.[s] || null });





function startFair({ n = settings.seats, humans = new Set([0]), mirror = null, seat = 0 } = {}) {
  me = seat;
  
  
  const shape = room ? 'tall' : pickShape(n, innerWidth - 24, innerHeight - 140);
  
  
  if (!mirror) lastTwist = !lastTwist ? (TWISTS[params.get('twist')] ? params.get('twist') : 'plain') : dealTwist(lastTwist);
  match = mirror ? mirror.match : createMatch(n, { drawSec: settings.drawSec, shape, shapes: dealShapes(n, Math.floor(Math.random() * 1e9)), twist: lastTwist });
  showTwist(match.cfg.twist);
  setTwistIcon(match.cfg.twist);
  rims = [];
  bots = [];
  if (!mirror) for (let s = 0; s < n; s++) if (!humans.has(s)) bots.push(cpuFor(s));
  fairSm = new Map();
  if (!mirror) for (const s of humans) fairSm.set(s, createSmudgies(Math.floor(Math.random() * 1e9), { max: FAIR_MAX }));
  makePieces(n);
  $('done-btn').disabled = false;
  $('done-btn').textContent = 'Done';
  tool = { brush: 1, shade: 0, rubber: false };
  fx = [];
  flyers = [];
  mode = 'fair';
  show('none');
  $('hud').hidden = false;
  $('tools').hidden = false;
  $('done-btn').hidden = false;
  $('save-btn').hidden = true;
  $('shape-btn').hidden = true;
  syncTools();
  renderSeats();
  lastPhase = match.phase;
  syncMusic();
  sfx.play('page');
  
  const cheat = cheatOnce;
  cheatOnce = '';
  if (!room && (cheat === 'bell' || cheat === 'slurp')) {
    for (const b of bots) botFinishDrawing(match, b);
    
    
    botFinishDrawing(match, cpuFor(me));
    for (const e of match.events.splice(0)) handleEvent(e);
    ringNow(match);
    if (cheat === 'slurp') match.cfg.bellSec = 0.05;
  }
}



function mineBox() {
  
  return { w: innerWidth, h: innerHeight, top: Math.max(0, cv.getBoundingClientRect().top) };
}
function startMine() {
  me = 0;
  mode = 'tug';
  show('none');
  $('tools').hidden = true;
  $('hud').hidden = false;
  $('hud').classList.add('bare');
  setTwistIcon('');
  tugMode = createMineMode({ ...mineBox(), reduced: reducedMotion(), cue: (e) => { const c = tugCue(e); if (c) cue(c); } });
  syncMusic();
  sfx.play('page');
}

function startQuiet() {
  
  const page = createPage(1, pickShape(1, innerWidth - 24, innerHeight - 140));
  me = 0;
  makePieces(1);
  const shape = quietShape(null);
  page.guides[0] = guideMask(shape);
  quiet = { page, sm: createSmudgies(Math.floor(Math.random() * 1e9)), poppedShow: 0, shape };
  tool = { brush: 1, shade: 0, rubber: false };
  fx = [];
  flyers = [];
  mode = 'quiet';
  setTwistIcon(''); 
  show('none');
  $('hud').hidden = false;
  $('tools').hidden = false;
  $('done-btn').hidden = true;
  $('save-btn').hidden = false; 
  $('shape-btn').hidden = false;
  syncTools();
  renderSeats();
  syncMusic();
  sfx.play('page');
}



function syncTools() {
  $('brush-btn').dataset.size = String(tool.brush);
  $('shade-btn').style.setProperty('--c', BRISTLES[me].shades[tool.shade]);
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
    if (s === me) d.classList.add('me');
    row.appendChild(d);
  }
}



let twistTimer = 0;


function twistPicture(id, h) {
  const pic = document.createElement('span');
  pic.className = `twist-pic twist-${id}`;
  for (const f of twistFigures(id)) {
    if (f.paint) {
      
      const c = document.createElement('canvas');
      h = Math.round(h * f.h);
      const w = Math.round(h * 1.5);
      c.width = w * 2;
      c.height = h * 2;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      const g = c.getContext('2d');
      g.scale(2, 2);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = f.paint;
      g.lineWidth = h * 0.3;
      
      
      g.beginPath();
      g.moveTo(w * 0.14, h * 0.32);
      g.bezierCurveTo(w * 0.38, h * 0.12, w * 0.6, h * 0.5, w * 0.86, h * 0.26);
      g.stroke();
      g.lineWidth = h * 0.11;
      for (const [x, y0, y1] of [[0.3, 0.3, 0.72], [0.56, 0.36, 0.86], [0.76, 0.32, 0.6]]) {
        g.beginPath();
        g.moveTo(w * x, h * y0);
        g.lineTo(w * x, h * y1);
        g.stroke();
        g.fillStyle = f.paint;
        g.beginPath();
        g.arc(w * x, h * y1, h * 0.08, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      g.lineWidth = h * 0.05;
      g.beginPath();
      g.moveTo(w * 0.2, h * 0.24);
      g.bezierCurveTo(w * 0.38, h * 0.1, w * 0.55, h * 0.3, w * 0.66, h * 0.29);
      g.stroke();
      pic.appendChild(c);
      continue;
    }
    const img = document.createElement('img');
    img.src = new URL(`../assets/cast/${f.src}`, import.meta.url).href;
    img.alt = '';
    img.style.height = `${Math.round(h * f.h)}px`;
    if (f.motion) img.className = f.motion;
    pic.appendChild(img);
  }
  return pic;
}


function setTwistIcon(id) {
  const el = $('twist-icon');
  el.replaceChildren();
  el.hidden = !TWIST_WORDS[id];
  if (el.hidden) { el.removeAttribute('aria-label'); return; }
  el.setAttribute('aria-label', TWIST_WORDS[id]);
  el.title = TWIST_WORDS[id];
  el.appendChild(twistPicture(id, 34));
}
function showTwist(id) {
  const el = $('twist');
  clearTimeout(twistTimer);
  el.hidden = true;
  if (!TWIST_WORDS[id]) return;
  el.querySelector('.word').textContent = TWIST_WORDS[id];
  el.querySelector('.pic').replaceChildren(twistPicture(id, Math.round(Math.min(120, innerHeight * 0.16))));
  void el.offsetWidth; 
  el.hidden = false;
  twistTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function updateHud() {
  const clock = $('clock');
  
  const stoppable = mode === 'fair' && !room && match.phase === 'draw';
  clock.disabled = !stoppable;
  clock.classList.toggle('stop', stoppable);
  clock.classList.toggle('held', stoppable && !!match.held);
  if (mode === 'quiet') {
    clock.textContent = quiet.sm.popped ? `${quiet.sm.popped} popped` : 'Paint!';
    return;
  }
  const secs = Math.max(0, Math.ceil(match.left));
  clock.textContent = stoppable && match.held ? 'Paint on!' : match.phase === 'draw' ? `Draw ${secs}` : match.phase === 'slurp' ? (SLURP_WIDE.matches ? `Drag to slurp! ${secs}` : `Slurp ${secs}`) : match.phase === 'bell' ? 'Ding!' : '';
  for (const el of $('seats').children) {
    const s = Number(el.dataset.seat);
    el.classList.toggle('out', match.phase !== 'draw' && match.page.counts[s] <= 0);
    
    const pts = match.phase === 'draw' ? '' : String(match.points[s] || '');
    if (el.textContent !== pts) el.textContent = pts;
    el.classList.toggle('pts', pts !== '');
  }
}



function handleEvent(e) {
  const c = cueFor(e, me);
  if (c) cue(c);
  if (room?.role === 'host' && room.outbox) room.outbox.push(e);
  switch (e.type) {
    case 'resync': clearCells(e.seat, e.cleared); break; 
    case 'stroke': drawStrokeOn(e.seat, e.x0, e.y0, e.x1, e.y1, e.r, e.shade); break;
    case 'rub': clearCells(e.seat, e.cells); break;
    
    case 'blot': blotCells(e.seat, e.cells); break;
    case 'smpop':
      
      if (e.seat !== me) break;
      
      if (e.fly) flyers.push({ x: e.x, y: e.y, vx: e.fly.vx, vy: e.fly.vy, spin: e.fly.spin, size: e.fly.size, angle: 0, t: 0, id: flyers.length });
      else fx.push({ x: e.x, y: e.y, t: 0, color: '#2b2838', kind: 'pop', small: !!e.small });
      break;
    case 'slurp':
      for (const h of e.hits) clearCells(h.seat, h.cells);
      if (Number.isInteger(e.seat) && e.hits.length && match.slurpies[e.seat]) match.slurpies[e.seat].drankAt = performance.now(); 
      if (Number.isInteger(e.seat) && fx.length < 160) {
        
        for (const d of pickDrops(e.hits, e.seat === me ? 6 : 2)) {
          const c = cellCentre(match.page, d.seat, d.i);
          fx.push({ x: c.x, y: c.y, t: 0, life: DROP_SEC, color: BRISTLES[d.seat].shades[0], kind: 'drop', to: e.seat });
        }
      }
      break;
    case 'gulp': {
      const s = match.slurpies[e.seat];
      if (s) {
        s.gulpAt = performance.now();
        fx.push({ x: s.x, y: s.y, t: 0, life: 0.4, color: BRISTLES[e.seat].shades[1], kind: 'gulp', seat: e.seat });
      }
      break;
    }
    case 'bell':
      music.duck(0.35, 1400);
      if (Array.isArray(e.points)) e.points.forEach((v, s) => { match.points[s] = v | 0; });
      buildRims();
      bellAt = performance.now();
      pointer = null;
      tool.rubber = false;
      $('done-btn').hidden = true;
      syncTools();
      $('bell').hidden = false;
      setTimeout(() => { $('bell').hidden = true; }, 2800); 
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
  $('win-name').textContent = winner === me ? 'You win!' : `${b.name} wins!`;
  $('win-name').style.color = b.shades[1];
  const pic = $('win-pic');
  const g = pic.getContext('2d');
  pic.width = PIECE_W * RES;
  pic.height = PIECE_H * RES;
  pic.style.aspectRatio = `${PIECE_W} / ${PIECE_H}`; 
  pic.classList.toggle('land', PIECE_W > PIECE_H); 
  g.fillStyle = PAPER;
  g.fillRect(0, 0, pic.width, pic.height);
  g.drawImage(pieces[winner], 0, 0);
  winPic.show(); 
  $('win-note').textContent = winner === me ? 'Your picture hangs in the town hall.' : 'Their picture hangs in the town hall.';
  $('win-lines').textContent = pointsLabel(match.points[winner]);
  
  const guest = room?.role === 'guest';
  $('again-btn').hidden = guest;
  if (guest) $('win-note').textContent += ' The host starts the next Fair.';
  $('results-home').textContent = room ? 'Leave room' : 'Home';
  mode = 'results';
  show('results');
  syncMusic();
}



function toPage(px, py) {
  return { x: (px - view.x) / view.s, y: (py - view.y) / view.s };
}

function onDown(ev) {
  if (mode === 'tug') {
    ev.preventDefault();
    try { cv.setPointerCapture(ev.pointerId); } catch {  }
    tugMode.down(ev.pointerId, ev.clientX, ev.clientY);
    return;
  }
  if (mode !== 'fair' && mode !== 'quiet') return;
  ev.preventDefault();
  
  try { cv.setPointerCapture(ev.pointerId); } catch {  }
  const p = toPage(ev.clientX, ev.clientY);
  
  
  
  
  const g = smudgieGrab(p.x, p.y);
  if (g) {
    g.held = true;
    pointer = { id: ev.pointerId, lx: p.x, ly: p.y, scrub: true, grab: { s: g, x: p.x, y: p.y }, trail: createTrail() };
    pushTrail(pointer.trail, p.x, p.y, ev.timeStamp / 1000);
    return;
  }
  if (mode === 'fair' && match.phase === 'slurp') {
    pointer = { id: ev.pointerId, held: heldOf(ev) };
    const q = slurpPoint(ev);
    aimMine(q.x, q.y);
    gulpMine(q.x, q.y);
    return;
  }
  if (mode === 'fair' && match.phase !== 'draw') return;
  pointer = { id: ev.pointerId, lx: p.x, ly: p.y };
  paintAt(p.x, p.y, p.x, p.y);
}

function onMove(ev) {
  if (mode === 'tug') { tugMode.move(ev.pointerId, ev.clientX, ev.clientY); return; }
  if (!pointer || ev.pointerId !== pointer.id) return;
  const p = toPage(ev.clientX, ev.clientY);
  if (mode === 'fair' && match.phase === 'slurp') { pointer.held = heldOf(ev); const q = slurpPoint(ev); aimMine(q.x, q.y); return; }
  if (pointer.lx === undefined) return;
  if (pointer.scrub) {
    
    pushTrail(pointer.trail, p.x, p.y, ev.timeStamp / 1000);
    if (tryFlick(p)) { pointer.lx = p.x; pointer.ly = p.y; return; }
    const gr = pointer.grab;
    if (gr) {
      
      if (Math.hypot(p.x - gr.x, p.y - gr.y) <= TAP_R * Math.max(1, gr.s.size || 1)) { pointer.lx = p.x; pointer.ly = p.y; return; }
      releaseGrab();
    }
  }
  if (!pointer.scrub) paintAt(pointer.lx, pointer.ly, p.x, p.y);
  smudgieScrub(pointer.lx, pointer.ly, p.x, p.y);
  pointer.lx = p.x;
  pointer.ly = p.y;
}


function tryFlick(p) {
  const v = velocityOf(pointer.trail);
  if (v.speed < FLICK_SPEED) return false;
  const gr = pointer.grab;
  
  const x0 = gr ? gr.x : pointer.lx;
  const y0 = gr ? gr.y : pointer.ly;
  smudgieFlick(x0, y0, p.x, p.y, v.vx, v.vy, gr?.s.id ?? null);
  if (gr) { gr.s.held = false; pointer.grab = null; }
  return true;
}


function releaseGrab() {
  const gr = pointer?.grab;
  if (!gr) return;
  pointer.grab = null;
  gr.s.held = false;
  smudgieTapGrabbed(gr);
}


function mySmudgies() {
  if (mode === 'quiet') return quiet?.sm.list || [];
  if (mode !== 'fair' || match?.phase !== 'draw') return [];
  if (room?.role === 'guest') return match.smudgies?.[me] || [];
  return fairSm.get(me)?.list || [];
}


function smudgieHit(s) {
  if (mode === 'quiet') {
    sfx.play('smudgiePop');
    fx.push({ x: s.x, y: s.y, t: 0, color: '#2b2838', kind: 'pop', small: s.hits > 0 });
    return;
  }
  handleEvent({ type: 'smpop', seat: me, x: s.x, y: s.y, small: s.hits > 0 });
}


function smudgieGrab(x, y) {
  if (mode === 'quiet') return smudgieAt(quiet.sm, x, y);
  if (mode !== 'fair' || match?.phase !== 'draw') return null;
  if (room?.role === 'guest') {
    return mySmudgies().find((s) => (s.x - x) ** 2 + (s.y - y) ** 2 <= (TAP_R * Math.max(1, s.size || 1)) ** 2) || null;
  }
  const sm = fairSm.get(me);
  return sm ? smudgieAt(sm, x, y) : null;
}


function smudgieTapGrabbed(gr) {
  if (mode === 'quiet') { const s = hitSmudgie(quiet.sm, gr.s.id); if (s) smudgieHit(s); return; }
  if (mode !== 'fair' || match?.phase !== 'draw') return;
  if (room?.role === 'guest') { room.scrub.push([gr.x, gr.y].map((v) => Math.round(v * 10) / 10)); flushGuest(true); return; }
  const sm = fairSm.get(me);
  const s = sm && hitSmudgie(sm, gr.s.id);
  if (s) smudgieHit(s);
}


function smudgieFlick(x0, y0, x1, y1, vx, vy, grabbed) {
  if (mode === 'quiet') {
    const out = flickSmudgies(quiet.sm, x0, y0, x1, y1, vx, vy, { grabbed });
    if (out.length) sfx.play('whoosh');
    flyers.push(...out);
    return;
  }
  if (mode !== 'fair' || match?.phase !== 'draw') return;
  if (room?.role === 'guest') {
    room.scrub.push([x0, y0, x1, y1, vx, vy].map((v) => Math.round(v * 10) / 10));
    flushGuest(true);
    return;
  }
  const sm = fairSm.get(me);
  if (!sm) return;
  for (const f of flickSmudgies(sm, x0, y0, x1, y1, vx, vy, { grabbed })) flyEvent(me, f);
}


function flyEvent(seat, f) {
  handleEvent({ type: 'smpop', seat, x: f.x, y: f.y, small: false, fly: { vx: f.vx, vy: f.vy, spin: f.spin, size: f.size } });
}


function smudgieScrub(x0, y0, x1, y1) {
  if (mode === 'quiet') { for (const s of scrubSmudgies(quiet.sm, x0, y0, x1, y1)) smudgieHit(s); return; }
  if (mode !== 'fair' || match?.phase !== 'draw' || !mySmudgies().length) return;
  if (room?.role === 'guest') { room.scrub.push([x0, y0, x1, y1].map((v) => Math.round(v * 10) / 10)); return; }
  for (const s of scrubSmudgies(fairSm.get(me), x0, y0, x1, y1)) smudgieHit(s);
}


function hostScrub(seat, msg) {
  const sm = fairSm.get(seat);
  if (!sm || match.phase !== 'draw') return;
  for (const a of readScrub(msg)) {
    if ('vx' in a) { for (const f of flickSmudgies(sm, a.x0, a.y0, a.x1, a.y1, a.vx, a.vy)) flyEvent(seat, f); continue; }
    const hits = 'x0' in a ? scrubSmudgies(sm, a.x0, a.y0, a.x1, a.y1) : [tapSmudgie(sm, a.x, a.y)].filter(Boolean);
    for (const s of hits) handleEvent({ type: 'smpop', seat, x: s.x, y: s.y, small: s.hits > 0 });
  }
}


function fairSmudgeTick(dt) {
  if (match.phase !== 'draw') { for (const sm of fairSm.values()) sm.list.length = 0; return; }
  for (const [seat, sm] of fairSm) {
    
    if (room?.fair && !room.fair.humans.has(seat)) { fairSm.delete(seat); continue; }
    
    if (room?.fair?.done.has(seat)) { sm.list.length = 0; continue; }
    for (const e of smudgeTick(sm, match.page, dt, { cols: COLS_PER_PIECE, cell: CELL, seat })) handleEvent({ ...e, seat });
  }
}




const COARSE = matchMedia('(pointer: coarse)');


function myBodyPx(s = view.s) {
  return bodyRadius(SLURP_R, s, 1.35, MINE.slurpyScale, match?.slurpies[me]?.size || 1);
}


const heldOf = (ev) => ({ clientX: ev.clientX, clientY: ev.clientY, pointerType: ev.pointerType });


function slurpPoint(ev) {
  const q = steerPoint(ev.clientX, ev.clientY, { touch: ev.pointerType === 'touch', bodyR: myBodyPx() });
  return toPage(q.x, q.y);
}


function aimMine(x, y) {
  if (room?.role === 'guest') { room.aim = [Math.round(x * 10) / 10, Math.round(y * 10) / 10]; aim(match, me, x, y); return; }
  aim(match, me, x, y);
}





function gulpMine(x, y) {
  fx.push({ x, y, t: 0, life: PRESS_SEC, color: BRISTLES[me].shades[1], kind: 'press' });
  if (room?.role === 'guest') {
    room.gulp = true; 
    return;
  }
  gulp(match, me);
}

function onUp(ev) {
  if (mode === 'tug') { tugMode.up(ev.pointerId); return; }
  if (!pointer || ev.pointerId !== pointer.id) return;
  if (pointer.grab && pointer.lx !== undefined) {
    
    const p = toPage(ev.clientX, ev.clientY);
    pushTrail(pointer.trail, p.x, p.y, ev.timeStamp / 1000);
    if (ev.type !== 'pointercancel' && !tryFlick(p)) releaseGrab();
    else if (pointer.grab) { pointer.grab.s.held = false; pointer.grab = null; }
  }
  pointer = null;
}

function paintAt(x0, y0, x1, y1) {
  const r = tool.rubber ? BRUSHES[2] : BRUSHES[tool.brush];
  if (mode === 'quiet') {
    cue(tool.rubber ? 'rub' : 'paint');
    if (tool.rubber) clearCells(0, rubStroke(quiet.page, 0, x0, y0, x1, y1, r));
    else { paintStroke(quiet.page, 0, x0, y0, x1, y1, r); drawStrokeOn(0, x0, y0, x1, y1, r, tool.shade); }
    return;
  }
  if (room?.role === 'guest') {
    
    if (match.phase !== 'draw') return;
    stroke(match, me, x0, y0, x1, y1, r, tool.shade, tool.rubber);
    for (const e of match.events.splice(0)) handleEvent(e);
    room.strokes.push([x0, y0, x1, y1, r, tool.shade, tool.rubber ? 1 : 0].map((v) => Math.round(v * 10) / 10));
    return;
  }
  stroke(match, me, x0, y0, x1, y1, r, tool.shade, tool.rubber);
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

$('play-btn').addEventListener('click', () => { ui.play('start'); startMine(); });
$('fair-btn').addEventListener('click', () => { ui.play('start'); startFair(); });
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
$('shape-btn').addEventListener('click', () => {
  if (mode !== 'quiet') return;
  ui.play('toggle');
  quiet.shape = quietShape(quiet.shape);
  quiet.page.guides[0] = guideMask(quiet.shape); 
});
$('done-btn').addEventListener('click', () => {
  ui.play('tap');
  if (!match || match.phase !== 'draw') return;
  if (room) {
    
    $('done-btn').disabled = true;
    $('done-btn').textContent = 'Waiting';
    if (room.role === 'guest') { flushGuest(true); room.link.send({ t: MSG.DONE }); } else hostDone(0);
    return;
  }
  for (const b of bots) botFinishDrawing(match, b);
  ringNow(match);
});
$('clock').addEventListener('click', () => {
  
  
  if (room || !match || match.phase !== 'draw') return;
  ui.play('toggle');
  holdClock(match, !match.held);
  const clock = $('clock');
  clock.classList.remove('pop');
  void clock.offsetWidth; 
  clock.classList.add('pop');
  updateHud();
});
$('home-btn').addEventListener('click', () => { ui.play('back'); leaveRoom(); toTitle(); });
$('again-btn').addEventListener('click', () => { ui.play('start'); if (room?.role === 'host') hostStartFair(); else startFair(); });
$('results-home').addEventListener('click', () => { ui.play('back'); leaveRoom(); toTitle(); });



$('friends-btn').addEventListener('click', () => { ui.play('tap'); openRoomScreen(); });
$('make-room').addEventListener('click', () => { ui.play('start'); hostRoom(); });
$('join-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const code = normaliseCode($('join-code').value, PREFIX);
  if (!code) { ui.play('back'); roomStatus('That code has 6 letters and numbers, like ABC123.'); return; }
  ui.play('start');
  joinRoom(code);
});
$('room-leave').addEventListener('click', () => { ui.play('back'); leaveRoom(); toTitle(); });
$('room-start').addEventListener('click', () => { ui.play('start'); hostStartFair(); });

function roomStatus(text) { $('room-status').textContent = text; }

function openRoomScreen() {
  mode = 'room';
  show('room');
  $('room-pick').hidden = !!room;
  $('room-in').hidden = !room;
  $('room-leave').textContent = room ? 'Leave room' : 'Back';
  if (!room) roomStatus('');
  if (!canLink()) {
    $('room-pick').hidden = true;
    $('room-in').hidden = false;
    roomStatus('This browser cannot open rooms. Try Play with CPU painters!');
  }
  syncMusic();
}


function drawPeople(humanSeats, total) {
  const ul = $('room-people');
  ul.textContent = '';
  for (const s of humanSeats) {
    const li = document.createElement('li');
    li.style.setProperty('--c', BRISTLES[s].shades[0]);
    li.textContent = s === me ? `${BRISTLES[s].name} (you)` : BRISTLES[s].name;
    if (s === me) li.classList.add('me');
    ul.appendChild(li);
  }
  const cpus = total - humanSeats.length;
  if (cpus > 0) {
    const li = document.createElement('li');
    li.className = 'cpu';
    li.style.setProperty('--c', '#cbbd9e');
    li.textContent = `+ ${cpus} CPU painter${cpus > 1 ? 's' : ''}`;
    ul.appendChild(li);
  }
}

function hostRoom() {
  leaveRoom();
  me = 0;
  const link = createHostLink({
    onCode: (code, state) => {
      const el = $('room-code');
      el.classList.toggle('wait', !code);
      $('room-links').hidden = !code;
      if (!code) { el.textContent = state === 'opening' ? 'Opening a room...' : state === 'reopening' ? 'Opening the room again...' : 'Friends cannot join right now.'; return; }
      const spoken = code.slice(PREFIX.length).toUpperCase();
      el.textContent = spoken;
      roomStatus('Tell your friends this code:');
      const url = linkFor(code);
      $('share-link').onclick = () => shareLink({ link: url, gameName: 'Scribble Slurp', code: spoken, button: $('share-link') });
    },
    onGuests: () => syncHostRoom(),
    onMessage: hostHeard,
    onLeft: hostLost,
    lobbyInfo: () => ({ total: settings.seats }),
  });
  room = { role: 'host', link, fair: null, outbox: null, sentAt: 0 };
  
  newCodeButton($('share-link'), { onReset: () => { ui.play('tap'); link.newCode(); syncHostRoom(); } }).show(true);
  link.host();
  openRoomScreen();
  syncHostRoom();
}

function syncHostRoom() {
  if (room?.role !== 'host') return;
  const guests = room.link.seats.list();
  const humans = [0, ...guests.map((g) => g.seat)];
  const total = fairSize(humans.length, settings.seats);
  drawPeople(humans, total);
  $('room-start').hidden = false;
  $('room-start-sub').textContent = guests.length ? `${humans.length} painters${total > humans.length ? ` + ${total - humans.length} CPU` : ''}` : 'waiting for friends... or start with CPUs';
}

function hostStartFair() {
  if (room?.role !== 'host') return;
  const link = room.link;
  link.seats.assign(packSeats(link.seats)); 
  const guests = link.seats.list();
  const humans = new Set([0, ...guests.map((g) => g.seat)]);
  const n = fairSize(humans.size, settings.seats);
  room.fair = { peers: new Map(guests.map((g) => [g.peer, g.seat])), humans, done: new Set() };
  room.outbox = createOutbox();
  startFair({ n, humans, seat: 0 });
  for (const g of guests) link.send(g.peer, { t: MSG.START, n, drawSec: settings.drawSec, seat: g.seat, humans: [...humans], shapes: [...match.shapes], twist: match.cfg.twist });
  link.setPlaying(true);
}


function hostHeard(peer, msg) {
  const seat = room?.fair?.peers.get(peer);
  if (seat === undefined || !match || mode !== 'fair' || !msg) return;
  if (msg.t === MSG.STROKES && Array.isArray(msg.l)) {
    for (const a of msg.l.slice(0, 200)) {
      if (!Array.isArray(a) || a.length < 7 || !a.slice(0, 5).every(Number.isFinite)) continue;
      const r = Math.min(BRUSHES[2], Math.max(1, a[4]));
      const shade = [0, 1, 2].includes(a[5]) ? a[5] : 0;
      stroke(match, seat, a[0], a[1], a[2], a[3], r, shade, !!a[6]);
    }
  } else if (msg.t === MSG.AIM && Number.isFinite(msg.x) && Number.isFinite(msg.y)) {
    if (match.phase === 'slurp') { aim(match, seat, msg.x, msg.y); if (msg.g === 1) gulp(match, seat); }
  } else if (msg.t === MSG.SCRUB) {
    hostScrub(seat, msg);
  } else if (msg.t === MSG.DONE) {
    hostDone(seat);
  }
}

function hostDone(seat) {
  const f = room?.fair;
  if (!f || match?.phase !== 'draw') return;
  f.done.add(seat);
  if ([...f.humans].every((s) => f.done.has(s))) {
    for (const b of bots) botFinishDrawing(match, b);
    ringNow(match);
  }
}


function hostLost(peer) {
  const f = room?.fair;
  const seat = f?.peers.get(peer);
  if (seat === undefined) { syncHostRoom(); return; }
  f.peers.delete(peer);
  f.humans.delete(seat);
  if (match && match.phase !== 'done') {
    bots.push(cpuFor(seat)); 
    hostDone(-1);
  }
  syncHostRoom();
}


function hostSend(now, phaseWas) {
  if (!room?.outbox || !room.fair) return;
  const slurpNow = phaseWas !== 'slurp' && match.phase === 'slurp';
  if (now - room.sentAt < 66 && !slurpNow && match.phase !== 'done') return;
  room.sentAt = now;
  room.link.broadcast(room.outbox.take(match, [...fairSm].map(([seat, sm]) => [seat, sm.list])));
  if (slurpNow) room.link.broadcast(gridsMessage(match));
  if (match.phase === 'done') { room.outbox = null; room.link.setPlaying(false); }
}

function joinRoom(code) {
  leaveRoom();
  const link = createGuestLink(code, {
    onMessage: guestHeard,
    onState: (s) => {
      if (s === 'joining') roomStatus('Joining...');
      else if (s === 'full') endGuest('That room is full: 12 painters already.');
      else if (s === 'closed') endGuest('The host closed the room.');
      else if (/^failed/.test(s)) endGuest('Could not find that room. Check the code with the host.');
    },
  });
  room = { role: 'guest', link, code, mirror: null, strokes: [], scrub: [], aim: null, sentAt: 0 };
  openRoomScreen();
  $('room-code').classList.add('wait');
  $('room-code').textContent = code.slice(PREFIX.length).toUpperCase();
  $('room-links').hidden = true;
  $('room-start').hidden = true;
  $('room-people').textContent = '';
  roomStatus('Joining...');
}

function endGuest(text) {
  const wasIn = room?.role === 'guest';
  leaveRoom();
  if (!wasIn) return;
  toTitle();
  openRoomScreen();
  roomStatus(text);
}

function guestHeard(msg) {
  if (room?.role !== 'guest') return;
  if (msg.t === MSG.LOBBY) {
    if (mode === 'room') {
      me = msg.you;
      roomStatus(msg.playing ? 'A Fair is on. You paint in the next one!' : 'You are in! The host starts the Fair.');
      $('room-code').classList.remove('wait');
      const humans = Array.isArray(msg.seats) ? msg.seats.filter((s) => Number.isInteger(s) && s >= 0 && s < 12) : [0, me];
      drawPeople(humans, fairSize(humans.length, Number.isInteger(msg.total) ? msg.total : 2));
    }
  } else if (msg.t === MSG.START) {
    if (!Number.isInteger(msg.n) || !Number.isInteger(msg.seat)) return;
    const shapes = Array.isArray(msg.shapes) ? msg.shapes.map((id) => (typeof id === 'string' ? id : '')) : [];
    room.mirror = createMirror({ n: msg.n, drawSec: msg.drawSec, me: msg.seat, shapes, twist: typeof msg.twist === 'string' ? msg.twist : '' });
    room.strokes = [];
    room.scrub = [];
    room.aim = null;
    startFair({ n: msg.n, mirror: room.mirror, seat: msg.seat });
  } else if ((msg.t === MSG.TICK || msg.t === MSG.GRIDS) && room.mirror && mode === 'fair') {
    for (const e of room.mirror.apply(msg)) handleEvent(e);
  }
}


function flushGuest(force, now = performance.now()) {
  if (room?.role !== 'guest') return;
  if (!force && now - room.sentAt < 50) return;
  room.sentAt = now;
  if (room.strokes.length) { room.link.send({ t: MSG.STROKES, l: room.strokes }); room.strokes = []; }
  if (room.scrub.length) { room.link.send({ t: MSG.SCRUB, l: room.scrub }); room.scrub = []; }
  if (room.aim) { room.link.send({ t: MSG.AIM, x: room.aim[0], y: room.aim[1], ...(room.gulp ? { g: 1 } : {}) }); room.aim = null; room.gulp = false; }
}

function leaveRoom() {
  if (!room) return;
  try { room.link.leave(); } catch {  }
  room = null;
  me = 0;
}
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





function drawGuide(id, f, color) {
  const lines = shapeLines(id);
  if (!lines.length) return;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.s, f.s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (const pl of lines) {
    ctx.moveTo(pl[0][0], pl[0][1]);
    for (let i = 1; i < pl.length; i++) ctx.lineTo(pl[i][0], pl[i][1]);
  }
  ctx.globalAlpha = 0.1;
  ctx.lineWidth = BAND * 2;
  ctx.stroke();
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.restore();
}


function buildRims() {
  rims = match.page.rects.map((r) => {
    const cells = sturdyPaintCells(match.page, r.seat);
    if (!cells.length) return null;
    const c = document.createElement('canvas');
    c.width = PIECE_W * RES;
    c.height = PIECE_H * RES;
    const g = c.getContext('2d');
    g.scale(RES, RES);
    g.fillStyle = 'rgba(255, 255, 255, 0.5)';
    g.beginPath();
    for (const i of cells) {
      const cx = (i % COLS_PER_PIECE) * CELL + CELL / 2 - 0.8;
      const cy = Math.floor(i / COLS_PER_PIECE) * CELL + CELL / 2 - 0.8;
      g.moveTo(cx + CELL * 0.3, cy);
      g.arc(cx, cy, CELL * 0.3, 0, Math.PI * 2);
    }
    g.fill();
    return c;
  });
}


function drawLines(seat, x, y, w, k) {
  const n = Math.round((match.points[seat] || 0) * Math.min(1, k * 1.25));
  const text = pointsLabel(n);
  if (!text) return;
  
  
  const bell = match.phase === 'bell';
  const size = Math.max(12, Math.min(bell ? 22 : 13, w * (bell ? 0.11 : 0.07)));
  ctx.save();
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  const pad = size * 0.4;
  const bx = x + 6;
  const by = y + 6;
  ctx.fillStyle = BRISTLES[seat].shades[1];
  ctx.beginPath();
  ctx.roundRect(bx, by, tw + pad * 2, size + pad * 1.2, size * 0.5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + pad, by + (size + pad * 1.2) / 2 + 1);
  ctx.restore();
}

function drawSlurpy(sl, s, img) {
  const b = BRISTLES[sl.seat];
  const x = view.x + sl.x * view.s;
  const y = view.y + sl.y * view.s;
  const grow = 1 + 0.35 * Math.min(1, sl.tummy / TUMMY_CAP);
  const look = slurpyLook(sl.seat, me);
  const pulse = lungePulse(sl.gulpAt ? (performance.now() - sl.gulpAt) / 1000 : -1);
  const r0 = bodyRadius(SLURP_R, view.s, grow, look.scale, sl.size || 1); 
  
  
  
  
  const pg = pageSize(match.page.n, match.page.shape);
  
  const pageShape = (fl, t, k = 1) => slurpyShape(r0 * k, fl, t, sl.seat).map((c) => ({ dx: c.dx / view.s, dy: c.dy / view.s, r: c.r / view.s }));
  const pose = slurpyPose({
    x: x - view.x, y: y - view.y, r: r0, pageW: pg.w * view.s, pageH: pg.h * view.s, going: (sl.tx - sl.x) * view.s,
    was: slurpyFacing.get(sl.seat), wasTilt: slurpyTiltGoal.get(sl.seat) || 0,
    ok: (fl, t) => canTurn(match, sl, pageShape(fl, t)), seat: sl.seat,
  });
  const faceLeft = pose.faceLeft;
  
  const turned = slurpyFacing.has(sl.seat) && slurpyFacing.get(sl.seat) !== pose.faceLeft;
  
  
  
  
  const asDrawn = { slurpies: match.slurpies.map((o) => (o !== sl && o.drawnShape ? { ...o, shape: o.drawnShape } : o)) };
  const { tilt, k } = drawnPose({
    goal: pose.tilt, shown: slurpyTilt.get(sl.seat), turned, pulse,
    offPage: (t, kk) => poseOffPage(r0 * kk, faceLeft, t, x - view.x, y - view.y, pg.w * view.s, pg.h * view.s, sl.seat),
    clear: (t, kk) => canTurn(asDrawn, sl, pageShape(faceLeft, t, kk)),
  });
  const r = r0 * k;
  sl.drawnShape = pageShape(faceLeft, tilt, k);
  slurpyTilt.set(sl.seat, tilt);
  slurpyFacing.set(sl.seat, faceLeft);
  slurpyTiltGoal.set(sl.seat, pose.tilt);
  const p = slurpyPlace(x, y, r, faceLeft); 
  const drawn = slurpyShape(r, faceLeft, tilt, sl.seat);
  const bodyX = x + drawn[0].dx;
  const bodyY = y + drawn[0].dy;
  
  
  sl.shape = pageShape(faceLeft, tilt);
  sl.bodyR = r0 / view.s;
  sl.bodyDx = sl.shape[0].dx;
  sl.bodyDy = sl.shape[0].dy;
  if (!sl.ghost) drawSuction(sl, x, y, r, b.shades[1]);
  if (sl.seat === me && !sl.ghost) mouthRing(x, y, mouthOf(sl) * view.s, pulse > 1, b.shades[1]);
  ctx.save();
  ctx.globalAlpha = sl.ghost ? 0.4 : 1;
  if (look.halo) slurpyHalo(bodyX, bodyY, r);
  if (img) {
    ctx.save();
    ctx.translate(x, y); 
    if (faceLeft) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    drawSlurpyFrame(img, -p.w * SLURPY_ART.tip.x, -p.h * SLURPY_ART.tip.y, p.w / SLURPY_FRAME.w);
    ctx.restore();
  } else {
    
    ctx.beginPath();
    ctx.moveTo(bodyX, bodyY);
    ctx.lineTo(x, y);
    ctx.lineWidth = Math.max(3, r * 0.35);
    ctx.strokeStyle = b.shades[1];
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.fillStyle = b.shades[0];
    ctx.beginPath();
    ctx.arc(bodyX, bodyY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = sl.seat === me ? 4 : 2.5;
    ctx.strokeStyle = sl.seat === me ? '#3a2a1c' : b.shades[1];
    ctx.stroke();
  }
  if (look.tag) slurpyMineMark(bodyX, Math.min(y + Math.min(...drawn.map((c) => c.dy - c.r)), bodyY - r * 1.25));
  ctx.restore();
  void s;
}




function drawSlurpyFrame({ sheet, frame: f }, left, top, scale) {
  const c = SLURPY_FRAME.cell;
  ctx.save();
  ctx.translate(left, top);
  ctx.scale(scale, scale);
  if (f.flip) {
    ctx.translate(f.ox + c, f.oy);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(f.ox, f.oy);
  }
  ctx.drawImage(sheet, f.sx, f.sy, c, c, 0, 0, c, c);
  ctx.restore();
}


const slurpyFacing = new Map();

const slurpyTiltGoal = new Map();
const slurpyTilt = new Map();




const SUCTION_STREAKS = 6;
function drawSuction(sl, x, y, r, color) {
  if (!match || match.phase !== 'slurp' || sl.hiccup > 0) return;
  const now = performance.now() / 1000;
  const fresh = sl.drankAt ? Math.max(0, 1 - (performance.now() - sl.drankAt) / 400) : 0;
  const speed = 1.1 + fresh * 1.4;
  const R = Math.max(r * 2.2, (mouthOf(sl) * view.s) * 1.7);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < SUCTION_STREAKS; i++) {
    const k = (now * speed + i / SUCTION_STREAKS) % 1; 
    const d = R * (1 - k);
    const a = (i / SUCTION_STREAKS) * Math.PI * 2 + k * 1.6 + sl.seat; 
    const len = Math.min(d, 6 + 10 * (1 - k));
    const x0 = x + Math.cos(a) * d;
    const y0 = y + Math.sin(a) * d;
    const x1 = x + Math.cos(a - 0.25) * Math.max(0, d - len);
    const y1 = y + Math.sin(a - 0.25) * Math.max(0, d - len);
    ctx.globalAlpha = (0.18 + 0.5 * fresh) * Math.sin(Math.PI * k);
    ctx.lineWidth = 2 + 1.5 * fresh;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}



function slurpyHalo(x, y, r) {
  const R = r * 1.25;
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 5;
  ctx.strokeStyle = MINE.halo;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = MINE.rim;
  ctx.beginPath();
  ctx.arc(x, y, R + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}



function youPill(box, side, tip) {
  ctx.save();
  ctx.globalAlpha = 1;
  const size = Math.max(9, Math.min(12, box.h - 6));
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = MINE.tagFill;
  ctx.strokeStyle = MINE.rim;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, box.h / 2);
  if (side && tip) {
    const k = 5;
    if (side === 'down' || side === 'up') {
      const ey = side === 'down' ? box.y + box.h : box.y;
      ctx.moveTo(tip.x - k, ey);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(tip.x + k, ey);
    } else {
      const ex = side === 'right' ? box.x + box.w : box.x;
      ctx.moveTo(ex, tip.y - k);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(ex, tip.y + k);
    }
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = MINE.tagText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(MINE.label, box.x + box.w / 2, box.y + box.h / 2 + 1);
  ctx.restore();
}


function slurpyMineMark(x, top) {
  const box = { x: x - 19, y: top - 8 - 19, w: 38, h: 19 };
  myPill = box;
  youPill(box, 'down', { x, y: top - 2 });
}



function drawMyPieceMark(rects, f) {
  const px = rects.map((r) => ({ x: f.x + r.x * f.s, y: f.y + r.y * f.s, w: r.w * f.s, h: r.h * f.s }));
  const i = rects.findIndex((r) => r.seat === me);
  if (i < 0) return;
  const p = px[i];
  ctx.save();
  
  
  ctx.beginPath();
  ctx.rect(0, 0, innerWidth, innerHeight);
  for (let j = 0; j < px.length; j++) if (j !== i) ctx.rect(px[j].x, px[j].y, px[j].w, px[j].h);
  ctx.clip('evenodd');
  ctx.lineWidth = 4;
  ctx.strokeStyle = MINE.rim;
  ctx.strokeRect(p.x - 5, p.y - 5, p.w + 10, p.h + 10);
  ctx.lineWidth = 3;
  ctx.strokeStyle = MINE.halo;
  ctx.strokeRect(p.x - 1.5, p.y - 1.5, p.w + 3, p.h + 3);
  ctx.restore();
}



function drawMyTab(rects, f) {
  const m = bigPageMark(me, rects, f, boardArea(), innerWidth);
  const r = rects.find((q) => q.seat === me);
  const piece = r ? { x: f.x + r.x * f.s, y: f.y + r.y * f.s, w: r.w * f.s, h: r.h * f.s } : null;
  if (m && boardTabShows(m.box, match.phase === 'slurp' || match.phase === 'done' ? myPill : null, 8, piece)) youPill(m.box, m.side, m.tip);
}


function drawFx(dt, layer) {
  if (layer !== 'under') fx = fx.filter((f) => (f.t += dt) < (f.life || 0.9));
  for (const f of fx) {
    if (layer && fxUnder(f) !== (layer === 'under')) continue;
    const k = f.t / (f.life || 0.9);
    if (f.kind === 'press') { drawPress(f, k); continue; }
    if (f.kind === 'drop') { drawDrop(f, k); continue; }
    if (f.kind === 'gulp') { drawGulp(f, k); continue; }
    const x = view.x + f.x * view.s;
    const y = view.y + f.y * view.s;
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
      ctx.arc(x, y, (10 + k * 40) * (f.small ? 0.5 : 1), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y - k * 40, 6 + k * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}


function mouthRing(x, y, r, gulping, color) {
  ctx.save();
  ctx.globalAlpha = gulping ? 0.9 : 0.45;
  ctx.strokeStyle = color;
  ctx.lineWidth = gulping ? 3 : 2;
  ctx.setLineDash(gulping ? [] : [5, 5]);
  ctx.beginPath();
  ctx.arc(x, y, Math.max(8, r), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}


function drawPress(f, k) {
  const x = view.x + f.x * view.s;
  const y = view.y + f.y * view.s;
  ctx.save();
  ctx.globalAlpha = 0.85 * (1 - k * 0.6);
  ctx.strokeStyle = f.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 34 * (1 - k) + 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}


function drawDrop(f, k) {
  const s = match?.slurpies?.[f.to];
  if (!s) return;
  const e = k * k;
  const x = view.x + (f.x + (s.x - f.x) * e) * view.s;
  const y = view.y + (f.y + (s.y - f.y) * e) * view.s;
  ctx.save();
  ctx.fillStyle = f.color;
  ctx.strokeStyle = 'rgba(58, 42, 28, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2, 5 * (1 - e * 0.6)), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}


function drawGulp(f, k) {
  const s = match?.slurpies?.[f.seat];
  if (!s) return;
  const x = view.x + s.x * view.s;
  const y = view.y + s.y * view.s;
  const ang = Math.atan2(s.ty - s.y, s.tx - s.x);
  ctx.save();
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = f.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 24 + k * 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (const off of [-0.45, 0, 0.45]) {
    const a = ang + Math.PI + off;
    const r0 = 26 + k * 10;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * (r0 + 16), y + Math.sin(a) * (r0 + 16));
    ctx.stroke();
  }
  ctx.restore();
}

function drawSmudgies(t, list) {
  for (const s of list) {
    const x = view.x + s.x * view.s;
    const y = view.y + s.y * view.s;
    
    
    const r = 11 * view.s * (s.size || 1);
    const pace = s.kind === 'quick' ? 16 : s.kind === 'chunky' ? 4 : 8;
    const bob = Math.sin(t * pace + s.id) * 2 * (s.size || 1);
    const art = SMUDGIE_PAINTED ? castArt.get('smudgie') : null;
    if (art) {
      
      
      const { w, h } = figureSize(art.naturalWidth, art.naturalHeight, r * 2.8);
      ctx.save();
      ctx.translate(x, y + r * 1.2);
      ctx.rotate(Math.sin(t * pace * 0.5 + s.id) * (s.kind === 'chunky' ? 0.11 : 0.06));
      
      if (s.rub > 0 || s.rubbing || s.held) {
        const w8 = Math.sin(t * 40 + s.id) * 0.06;
        ctx.scale(1.14 + w8, 0.84 - w8);
      }
      ctx.drawImage(art, -w / 2, -h + bob, w, h);
      ctx.restore();
      continue;
    }
    
    ctx.fillStyle = '#93a5cf';
    ctx.beginPath();
    ctx.arc(x, y + bob, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2633';
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.15 + bob, r * 0.14, 0, Math.PI * 2);
    ctx.arc(x + r * 0.32, y - r * 0.15 + bob, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}





function drawFlyers(t, dt) {
  if (!flyers.length) return;
  const still = reducedMotion();
  const art = SMUDGIE_PAINTED ? castArt.get('smudgie') : null;
  for (const f of flyers) flyStep(f, dt);
  flyers = flyers.filter((f) => !flyGone(f));
  for (const f of flyers) {
    const r = 11 * view.s * (f.size || 1);
    const dir = Math.atan2(f.vy, f.vx);
    ctx.save();
    ctx.translate(view.x + f.x * view.s, view.y + f.y * view.s);
    if (!still) {
      ctx.rotate(dir);
      ctx.scale(1.3, 0.78);
      ctx.rotate(f.angle - dir);
    }
    if (art) {
      const { w, h } = figureSize(art.naturalWidth, art.naturalHeight, r * 2.8);
      ctx.drawImage(art, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#93a5cf';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function render(now, dt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  
  ctx.setTransform(...screenTransform(dpr(), cv.getBoundingClientRect()));
  if (mode === 'tug') { tugMode.draw(ctx, slurpyArt(castArt, TUG_SEATS), drawSlurpyFrame); return; }
  if (mode === 'quiet') {
    const f = fitRect(PIECE_W, PIECE_H);
    view = f;
    drawPiecePaper(f.x, f.y, PIECE_W * f.s, PIECE_H * f.s, f.s);
    drawGuide(quiet.shape, f, BRISTLES[0].shades[0]);
    ctx.drawImage(pieces[0], f.x, f.y, PIECE_W * f.s, PIECE_H * f.s);
    drawSmudgies(now / 1000, quiet.sm.list);
    drawFlyers(now / 1000, dt);
    drawFx(dt);
    return;
  }
  if (mode !== 'fair' && mode !== 'results') return;
  if (mode === 'results') return;
  if (match.phase === 'draw') {
    
    const f = fitRect(PIECE_W, PIECE_H);
    view = f; 
    drawPiecePaper(f.x, f.y, PIECE_W * f.s, PIECE_H * f.s, f.s);
    drawGuide(match.shapes[me], f, BRISTLES[me].shades[0]);
    ctx.drawImage(pieces[me], f.x, f.y, PIECE_W * f.s, PIECE_H * f.s);
    drawSmudgies(now / 1000, mySmudgies()); 
    drawFlyers(now / 1000, dt);
    drawFx(dt);
    return;
  }
  
  const size = pageSize(match.page.n, match.page.shape);
  const area = boardArea();
  let f = bigPageFit(area, size, match.slurpies[0]?.size || 1); 
  
  
  
  for (let i = 0; COARSE.matches && i < 4; i++) {
    const need = touchReserve({ bottom: f.y + size.h * f.s, screenH: innerHeight, bodyR: myBodyPx(f.s) });
    if (need < 0.5) break;
    area.h = Math.max(80, area.h - need);
    f = bigPageFit(area, size, match.slurpies[0]?.size || 1);
  }
  
  
  const mine = match.slurpies[me];
  if (match.phase === 'slurp' && mine && cameraOn({ coarse: COARSE.matches, width: innerWidth })) {
    const lead = leadPx(myBodyPx(f.s * CAM_ZOOM));
    const target = cameraTarget({ prev: cam?.target, base: f, size, area, focus: mine, lead });
    cam = { target, view: easeView(cam?.view || f, target, dt, reducedMotion()) };
    f = cam.view;
    ctx.save();
    ctx.beginPath();
    ctx.rect(area.x, area.y, area.w, area.h);
    ctx.clip();
  } else cam = null;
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
    if (rims[r.seat]) ctx.drawImage(rims[r.seat], x, y, w, h);
    if (k < 1) {
      
      ctx.fillStyle = '#d9c7a2';
      ctx.fillRect(x, y + h * k * k, w, h * (1 - k * k));
    }
    if (match.page.counts[r.seat] <= 0 && match.phase === 'slurp') {
      ctx.fillStyle = 'rgba(255, 253, 246, 0.6)';
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = BRISTLES[r.seat].shades[0];
    ctx.lineWidth = r.seat === me ? 4 : 2;
    ctx.strokeRect(x, y, w, h);
    
    
    if (match.phase === 'bell') drawLines(r.seat, x, y, w, k);
  }
  drawMyPieceMark(match.page.rects, f);
  if (match.phase === 'slurp' || match.phase === 'done') {
    
    const art = slurpyArt(castArt, match.slurpies.map((sl) => sl.seat));
    
    const order = drawOrder(match.slurpies, me);
    myPill = null;
    drawFx(0, 'under'); 
    for (const sl of order) drawSlurpy(sl, f.s, art && art.get(sl.seat));
    drawFx(dt, 'over');
  } else drawFx(dt);
  drawMyTab(match.page.rects, f); 
  if (cam) {
    
    
    const goal = nearestDrinkable(match.page, me, mine.x, mine.y, cellCentre);
    const hint = goal && edgeHint({ view: f, area, from: mine, to: goal });
    if (hint) drawEdgeHint(hint, BRISTLES[goal.seat].shades[0]);
    ctx.restore();
  }
}


function drawEdgeHint(h, colour) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.angle);
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.quadraticCurveTo(-2, -15, -10, -13);
  ctx.quadraticCurveTo(-4, 0, -10, 13);
  ctx.quadraticCurveTo(-2, 15, 14, 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fffdf6';
  ctx.stroke();
  ctx.restore();
}



function frame(now) {
  const dt = Math.min(0.1, (now - (last || now)) / 1000);
  last = now;
  
  if (mode === 'fair' && match?.phase === 'slurp') {
    if (pointer?.held && cam) { const q = slurpPoint(pointer.held); aimMine(q.x, q.y); }
  }
  if (mode === 'fair' && match && room?.role === 'guest') {
    
    room.mirror?.glide(dt);
    flushGuest(false, now);
    updateHud();
    syncToolsIfPhaseChanged();
  } else if (mode === 'fair' && match && match.phase !== 'done') {
    const phaseWas = match.phase;
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      for (const b of bots) botTick(match, b, DT);
      fairSmudgeTick(DT);
      for (const e of step(match, DT)) handleEvent(e);
      for (const e of match.events.splice(0)) handleEvent(e);
    }
    if (room?.role === 'host') hostSend(now, phaseWas);
    updateHud();
    syncToolsIfPhaseChanged();
  } else if (mode === 'tug') {
    const b = mineBox();
    tugMode.resize(b.w, b.h, b.top); 
    tugMode.step(dt);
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
const joinCode = joinCodeFrom(location.search);
if (joinCode && canLink()) joinRoom(joinCode); 
else if (params.get('cheat') === 'quiet') startQuiet();
else if (params.get('cheat') === 'mine') startMine();
else if (params.get('cheat')) startFair();

var titlePad = createStretchPad({ host: $('title'), colours: BRISTLES.map((b) => b.shades[0]), reduced: reducedMotion });
titlePad.active(!$('title').hidden);
$('pad-clear').addEventListener('click', () => titlePad.clear());
var winPic = createStretchPicture({ canvas: $('win-pic'), reduced: reducedMotion });
document.documentElement.dataset.ready = '1';
requestAnimationFrame(frame);


window.__scribble = { get tug() { return tugMode?.tug ?? null; }, get match() { return match; }, get quiet() { return quiet; }, get view() { return view; }, get cam() { return cam; }, get titlePad() { return titlePad; }, get winPic() { return winPic; }, get pageSize() { return match && pageSize(match.page.n, match.page.shape); }, BLOT };
