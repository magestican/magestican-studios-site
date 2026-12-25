






import { CARTS, CRITTERS, DIRT, thingById } from './things.js';
import * as S from './scrub.js';
import * as R from './replay.js';
import { T, critterName, thingName } from './strings.js';
import { createKeeper, sessionHeard, takeFact } from './voice.js';
import { FIT, FIT_BOTTOM, lumpBox, plankSpan, shelfSlots, stageTop, wordSpot } from './layout.js';
import { ghostPaint } from './ghost.js';
import { ART_READY, artFor, artUrl, critterKey, paintPic, preloadArt, thingKey } from './art.js';
import { drawPlace, PLACES, tapPal } from './places.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { silentWavDataUrl } from '../../shared/audio/iosUnlock.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { MENU_CUES, MENU_TAKES, MUSIC_LEVEL, MUSIC_TRACKS, RUB_GAP_MS, SFX_TAKES, actFor, createGap, fleeFor, followSound, rubFor } from './sound.js';


const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), Object.keys(SFX_TAKES), SFX_TAKES);
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES, MENU_TAKES);
const music = createTrackMusic({ game: 'sparkle-scrub', manifestUrl: new URL('../assets/music/music.json', import.meta.url), trackIds: MUSIC_TRACKS, level: MUSIC_LEVEL });
const rubGap = createGap(RUB_GAP_MS);
const fleeGap = createGap(110); 
const wipeGap = createGap(140);
const popGap = createGap(60);

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const titleEl = $('title');
const hudEl = $('hud');
const shelfEl = $('shelf');
const shelfCountEl = $('shelf-count');
const critterCountEl = $('critter-count');
const dotsEl = $('dots');

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

let W = 0;
let H = 0;
let DPR = 1;
let now = performance.now();




function loadProgress() {
  if (params.get('fresh') === '1') { try { localStorage.removeItem(S.STORE_KEY); } catch {  } }
  try { return S.parseProgress(localStorage.getItem(S.STORE_KEY)); } catch { return S.freshProgress(); }
}
function saveProgress() {
  try { localStorage.setItem(S.STORE_KEY, JSON.stringify(progress)); } catch {  }
}
const progress = loadProgress();




const VOICE_KEY = 'sparkle-scrub:voice'; 
let voiceOn = true;
try { voiceOn = localStorage.getItem(VOICE_KEY) !== '0'; } catch {  }
const spoken = []; 
const keeper = createKeeper({
  baseUrl: new URL('../assets/voice/', import.meta.url),
  version: new URL(import.meta.url).searchParams.get('v') || '',
  on: () => voiceOn && uiSoundOn(),
  heard: sessionHeard(() => sessionStorage),
  nextFact: (kind) => { const n = takeFact(progress, kind); saveProgress(); return n; },
  onLine: (id, ms) => { spoken.push(id); music.duck(0.25, ms * 2); },
});
for (const type of ['click', 'touchend', 'pointerup']) {
  window.addEventListener(type, () => { if (uiSoundOn()) keeper.unlock(silentWavDataUrl()); }, true);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) keeper.stop(); });




function layout() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  hudEl.style.setProperty('--stage-top', `${stageTop(H)}px`);
}

function box(ar = state.lump ? state.lump.ar : 1) {
  return lumpBox(W, H, ar);
}

const thingPic = (thing) => ({ key: thingKey(thing.id), glyph: thing.glyph });
const hatchPic = (thing) => ({ key: thingKey(`${thing.id.replace(/-egg$/, '')}-hatch`), glyph: thing.hatch });
const critterPic = (kind) => ({ key: critterKey(kind), glyph: CRITTERS[kind].glyph });
const picId = (pic) => (artFor(pic.key) ? pic.key : pic.glyph);


const arCache = new Map();
function glyphAspect(pic) {
  const id = picId(pic);
  if (arCache.has(id)) return arCache.get(id);
  const c = makeCanvas(192, 192);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  paintPic(g, pic, 96, 96, 110, EMOJI_FONT);
  const d = g.getImageData(0, 0, 192, 192).data;
  let x0 = 192; let y0 = 192; let x1 = -1; let y1 = -1;
  for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
    if (d[(y * 192 + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const ar = x1 < 0 ? 1 : (x1 - x0 + 1) / (y1 - y0 + 1);
  arCache.set(id, ar);
  return ar;
}




const state = {
  screen: 'title', 
  phase: 'idle', 
  flyers: [], 
  phaseAt: 0,
  lump: null,
  particles: [],
  critters: [], 
  drops: [],
  stars: [],
  bubbles: [], 
  fled: [],
  stroked: false,
  pointer: null,
  lastGlint: 0,
  lastBuzz: 0,
  confetti: [],
  word: null, 
};

function setPhase(p) {
  state.phase = p;
  state.phaseAt = now;
}




function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function drawThingPicture(c, pic) {
  
  
  
  const N = c.width;
  const tmp = makeCanvas(N * 1.5, N * 1.5);
  const tg = tmp.getContext('2d', { willReadFrequently: true });
  tg.textAlign = 'center';
  tg.textBaseline = 'middle';
  paintPic(tg, pic, tmp.width / 2, tmp.height / 2, N * 0.8, EMOJI_FONT);
  const d = tg.getImageData(0, 0, tmp.width, tmp.height).data;
  let x0 = tmp.width; let y0 = tmp.height; let x1 = -1; let y1 = -1;
  for (let y = 0; y < tmp.height; y++) {
    for (let x = 0; x < tmp.width; x++) {
      if (d[(y * tmp.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  const g = c.getContext('2d');
  g.clearRect(0, 0, N, c.height);
  if (x1 < 0) return;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const k = (N * FIT) / Math.max(bw, bh);
  g.imageSmoothingQuality = 'high';
  
  g.drawImage(tmp, x0, y0, bw, bh, (N - bw * k) / 2, c.height * FIT_BOTTOM - bh * k, bw * k, bh * k);
}


function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function makeLump(thing, cart) {
  const ar = glyphAspect(thingPic(thing));
  const { s } = box(ar);
  const res = Math.min(2, DPR);
  const T = Math.round(s * res); 
  const D = Math.round(T * 1.12); 
  const off = (D - T) / 2;
  const thingCan = makeCanvas(T, T);
  drawThingPicture(thingCan, thingPic(thing));

  
  const probe = makeCanvas(96, 96);
  const pg = probe.getContext('2d', { willReadFrequently: true });
  pg.drawImage(thingCan, 0, 0, 96, 96);
  const pa = pg.getImageData(0, 0, 96, 96).data;
  const onThing = new Uint8Array(96 * 96);
  const points = [];
  for (let i = 0; i < 96 * 96; i++) {
    if (pa[i * 4 + 3] > 140) { onThing[i] = 1; points.push([((i % 96) + 0.5) / 96, (Math.floor(i / 96) + 0.5) / 96]); }
  }
  
  let low = 0;
  for (const p of points) low = Math.max(low, p[1]);
  let fx0 = 1; let fx1 = 0;
  for (const p of points) if (p[1] > low - 0.06) { fx0 = Math.min(fx0, p[0]); fx1 = Math.max(fx1, p[0]); }
  const foot = fx1 > fx0 ? { x: (fx0 + fx1) / 2 - 0.5, w: fx1 - fx0 } : { x: 0, w: 0.3 };

  const dirt = DIRT[cart.dirt];
  const rnd = seeded(hash(thing.id));
  const dirtCan = makeCanvas(D, D);
  const g = dirtCan.getContext('2d');
  
  
  
  
  const swell = D * 0.028;
  
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    g.drawImage(thingCan, off + Math.cos(a) * swell, off + Math.sin(a) * swell);
  }
  g.fillStyle = '#000';
  
  
  
  const edge = [];
  for (let i = 0; i < 96 * 96; i++) {
    if (!onThing[i]) continue;
    const x = i % 96; const y = Math.floor(i / 96);
    if (x === 0 || y === 0 || x === 95 || y === 95 || !onThing[i - 1] || !onThing[i + 1] || !onThing[i - 96] || !onThing[i + 96]) edge.push([(x + 0.5) / 96, (y + 0.5) / 96]);
  }
  const blob = (bx, by, r) => {
    
    const br = Math.min(r, bx - 3, D - 3 - bx, by - 3, D - 3 - by);
    if (br <= 2) return;
    g.beginPath();
    g.arc(bx, by, br, 0, Math.PI * 2);
    g.fill();
  };
  for (let k = 0; k < 72 && edge.length; k++) {
    const p = edge[Math.floor(((k + rnd()) / 72) * edge.length) % edge.length];
    blob(off + p[0] * T, off + p[1] * T, T * (0.022 + rnd() * 0.026));
  }
  const at = (x, y) => (x >= 0 && y >= 0 && x < 96 && y < 96 ? onThing[y * 96 + x] : 0);
  
  const tops = edge.filter((p) => !at(Math.floor(p[0] * 96), Math.floor(p[1] * 96) - 2));
  for (let k = 0; k < 5 && tops.length; k++) {
    const p = tops[Math.floor(((k + 0.2 + rnd() * 0.6) / 5) * tops.length) % tops.length];
    blob(off + p[0] * T, off + p[1] * T - T * 0.01, T * (0.03 + rnd() * 0.018)); 
  }
  
  const lowest = edge.reduce((m, p) => Math.max(m, p[1]), 0);
  const unders = edge.filter((p) => p[1] < lowest - 0.18 && !at(Math.floor(p[0] * 96), Math.floor(p[1] * 96) + 2));
  for (let k = 0; k < 4 && unders.length; k++) {
    const p = unders[Math.floor(((k + rnd()) / 4) * unders.length) % unders.length];
    const x = off + p[0] * T;
    const y = off + p[1] * T;
    const r = T * (0.014 + rnd() * 0.01);
    const len = Math.min(T * (0.04 + rnd() * 0.06), off + lowest * T - y);
    if (len < r * 2) continue;
    g.fillRect(x - r, y, r * 2, len);
    blob(x, y + len, r * 1.35);
  }
  
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = dirt.base;
  g.fillRect(0, 0, D, D);
  g.globalCompositeOperation = 'source-atop';
  for (let k = 0; k < 90; k++) {
    const x = rnd() * D;
    const y = rnd() * D;
    const r = D * (0.03 + rnd() * 0.09);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const col = dirt.blotch[Math.floor(rnd() * dirt.blotch.length)];
    grd.addColorStop(0, col);
    grd.addColorStop(1, `${col}00`);
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.fillStyle = dirt.fleck;
  for (let k = 0; k < 260; k++) {
    g.globalAlpha = 0.35 + rnd() * 0.5;
    g.beginPath();
    g.arc(rnd() * D, rnd() * D, D * (0.002 + rnd() * 0.006), 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const light = g.createRadialGradient(D * 0.36, D * 0.3, D * 0.05, D * 0.5, D * 0.5, D * 0.62);
  light.addColorStop(0, 'rgba(255,255,255,0.22)');
  light.addColorStop(0.55, 'rgba(255,255,255,0)');
  light.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = light;
  g.fillRect(0, 0, D, D);
  
  
  const relief = makeCanvas(T, T);
  const rg = relief.getContext('2d');
  rg.filter = 'grayscale(1) contrast(1.5) brightness(1.15)';
  rg.drawImage(thingCan, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.5;
  g.drawImage(relief, off, off);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';

  const lump = {
    ar, thing, cart, dirt, T, D, off, res, s0: s, foot, thingCan, dirtCan, onThing, points,
    
    grid: null,
    sleepers: R.crittersFor(thing, CARTS.indexOf(cart), progress.round, progress.seed)
      .map((c) => ({ ...c, at: onThingSpot(onThing, c.at), awake: false, phase: rnd() * 6 })),
    gems: R.gemsFor(thing, CARTS.indexOf(cart), progress.round, progress.seed)
      .map((g) => ({ ...g, at: onThingSpot(onThing, g.at), shown: false, taken: false, phase: rnd() * 6 })),
    brush: null, brushR: 0, spacing: 0, alpha: 0, carry: 0, dirty: false, lastMeasure: 0, glyph: thing.glyph,
    x: 0, y: 0, rot: 0, scale: 1, alpha2: 1, wob: 0, clean: false, gloss: 0,
  };
  lump.grid = S.makeGrid(readAlpha(lump));
  
  lump.brushR = 34 * res;
  lump.spacing = 5 * res;
  lump.alpha = S.stampAlpha(dirt.passes, lump.spacing, lump.brushR);
  const b = makeCanvas(lump.brushR * 2, lump.brushR * 2);
  const bg = b.getContext('2d');
  const grd = bg.createRadialGradient(lump.brushR, lump.brushR, 0, lump.brushR, lump.brushR, lump.brushR);
  grd.addColorStop(0, 'rgba(0,0,0,1)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.75)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  bg.fillStyle = grd;
  bg.fillRect(0, 0, b.width, b.height);
  lump.brush = b;
  return lump;
}




function onThingSpot(onThing, at) {
  const N = 96;
  const ix = Math.min(N - 1, Math.max(0, Math.floor(at[0] * N)));
  const iy = Math.min(N - 1, Math.max(0, Math.floor(at[1] * N)));
  if (onThing[iy * N + ix]) return at;
  let best = null;
  let bd = Infinity;
  for (let i = 0; i < N * N; i++) {
    if (!onThing[i]) continue;
    const dx = (i % N) - ix;
    const dy = Math.floor(i / N) - iy;
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  if (best === null) return at;
  
  const bx = best % N;
  const by = Math.floor(best / N);
  const len = Math.hypot(bx - ix, by - iy) || 1;
  const nx = Math.min(N - 1, Math.max(0, Math.round(bx + ((bx - ix) / len) * 5)));
  const ny = Math.min(N - 1, Math.max(0, Math.round(by + ((by - iy) / len) * 5)));
  const j = onThing[ny * N + nx] ? ny * N + nx : best;
  return [((j % N) + 0.5) / N, (Math.floor(j / N) + 0.5) / N];
}

const measureCan = makeCanvas(S.GRID, S.GRID);
const measureCtx = measureCan.getContext('2d', { willReadFrequently: true });
function readAlpha(lump) {
  measureCtx.clearRect(0, 0, S.GRID, S.GRID);
  measureCtx.drawImage(lump.dirtCan, 0, 0, S.GRID, S.GRID);
  const d = measureCtx.getImageData(0, 0, S.GRID, S.GRID).data;
  const out = new Float32Array(S.GRID * S.GRID);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
  return out;
}


function lumpScale(lump) {
  return (box().s / lump.s0) * lump.scale / lump.res;
}
function toLump(lump, x, y) {
  const k = lumpScale(lump);
  const dx = (x - lump.x) / k;
  const dy = (y - lump.y) / k;
  const c = Math.cos(-lump.rot);
  const s2 = Math.sin(-lump.rot);
  return { x: dx * c - dy * s2 + lump.D / 2, y: dx * s2 + dy * c + lump.D / 2 };
}
function toScreen(lump, px, py) {
  const k = lumpScale(lump);
  const dx = (px - lump.D / 2) * k;
  const dy = (py - lump.D / 2) * k;
  const c = Math.cos(lump.rot);
  const s2 = Math.sin(lump.rot);
  return { x: lump.x + dx * c - dy * s2, y: lump.y + dx * s2 + dy * c };
}
const spotInDirt = (lump, at) => [(lump.off + at[0] * lump.T) / lump.D, (lump.off + at[1] * lump.T) / lump.D];




function showScreen(name) {
  state.screen = name;
  state.word = null;
  if (name === 'title') keeper.hush();
  titleEl.hidden = name !== 'title';
  hudEl.hidden = name !== 'play';
  shelfEl.hidden = name !== 'shelf';
  document.body.dataset.screen = name;
}

function startPlay() {
  showScreen('play');
  if (!state.lump || state.lump.done) nextLump();
  updateHud();
}

function nextLump() {
  const forced = params.get('thing') && thingById(params.get('thing'));
  let thing = S.currentThing(progress);
  let cart = CARTS[progress.cart];
  if (forced && !state.usedForce) {
    thing = forced;
    cart = CARTS.find((c) => c.things.includes(forced));
    state.usedForce = true;
  }
  state.lump = makeLump(thing, cart);
  state.fled = [];
  
  state.drops = [];
  const { cx, cy } = box();
  state.lump.x = reduceMotion ? cx : -W * 0.6;
  state.lump.y = cy;
  setPhase('enter');
  sfx.play('roll');
  keeper.prepare(thing, PLACES[cart.id].pal);
  if (params.get('cheat') === 'almost' && !state.usedAlmost) { state.usedAlmost = true; cheatAlmost(); }
  updateHud();
}

function cheatAlmost() {
  const l = state.lump;
  const g = l.dirtCan.getContext('2d');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000'; 
  g.fillRect(0, 0, l.D, l.D * 0.62); 
  g.globalCompositeOperation = 'source-over';
  l.dirty = true;
}

function updateHud() {
  shelfCountEl.textContent = String(S.shelfCount(progress));
  critterCountEl.textContent = String(S.critterKinds(progress));
  $('gem-count').textContent = String(progress.gems || 0);
  const cart = CARTS[progress.cart];
  dotsEl.innerHTML = '';
  cart.things.forEach((t, i) => {
    const d = document.createElement('i');
    if (i < progress.index) d.className = 'done';
    else if (i === progress.index) d.className = 'now';
    dotsEl.appendChild(d);
  });
}

function finishScrub() {
  const l = state.lump;
  
  const alpha = readAlpha(l);
  let puffs = 0;
  for (let i = 0; i < alpha.length && puffs < 26; i++) {
    if (alpha[i] > 0.12 && Math.random() < 0.5) {
      const p = toScreen(l, ((i % S.GRID) + 0.5) / S.GRID * l.D, (Math.floor(i / S.GRID) + 0.5) / S.GRID * l.D);
      addParticle(puffOf(l.dirt, p.x, p.y, true));
      puffs++;
    }
  }
  l.dirtCan.getContext('2d').clearRect(0, 0, l.D, l.D);
  for (const c of l.sleepers) if (!c.awake) wake(c);
  for (const g of l.gems) if (!g.shown) showGem(g);
  l.clean = true;
  setPhase('shine');
  
  const n = reduceMotion ? 8 : 18;
  for (let i = 0; i < n; i++) {
    const p = l.points[Math.floor(Math.random() * l.points.length)] || [0.5, 0.5];
    const sp = toScreen(l, l.off + p[0] * l.T, l.off + p[1] * l.T);
    const a = Math.atan2(sp.y - l.y, sp.x - l.x) + (Math.random() - 0.5) * 0.6;
    const v = 140 + Math.random() * 220;
    state.stars.push({ x: sp.x, y: sp.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: 0.9 + Math.random() * 0.5, size: 8 + Math.random() * 10, gold: Math.random() < 0.6 });
  }
  sfx.play('shine');
  keeper.thing(l.thing.id);
  showWord(thingName(l.thing.id), W / 2, H); 
  buzz(30);
}

function startAct() {
  setPhase('act');
  const l = state.lump;
  sfx.play(actFor(l.thing.act));
  if (l.thing.act === 'shake') {
    
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const dist = box().s * (0.45 + Math.random() * 0.5);
      state.drops.push({
        x: l.x, y: l.y, tx: Math.min(W - 30, Math.max(30, l.x + Math.cos(a) * dist)),
        ty: Math.min(H - 40, Math.max(90, l.y + Math.sin(a) * dist * 0.8)), r: 16 + Math.random() * 20, a: 1, t: 0,
        delay: 0.25 + Math.random() * 0.5,
      });
    }
  }
}

const ACT_MS = { zoom: 1500, launch: 1700, hatch: 2200, fly: 1800, sail: 1900, ring: 1500, spin: 1500, wobble: 1500, shake: 1300 };
const LEAVES = new Set(['zoom', 'launch', 'fly', 'sail']);

function endAct() {
  const l = state.lump;
  if (l.thing.act === 'shake' && state.drops.some((d) => d.a > 0.05)) { setPhase('wipe'); return; }
  setPhase('exit');
  l.exitFrom = { x: l.x, y: l.y, scale: l.scale };
}

function completeThing() {
  const l = state.lump;
  l.done = true;
  
  const { cartDone } = S.finishThing(progress, l.thing.id, []);
  saveProgress();
  updateHud();
  const shelfBtn = $('shelf-btn');
  shelfBtn.classList.remove('pop');
  void shelfBtn.offsetWidth;
  shelfBtn.classList.add('pop');
  if (cartDone) { sfx.play('row'); openShelf(true); return; }
  nextLump();
}




function wake(c) {
  const l = state.lump;
  c.awake = true;
  const info = CRITTERS[c.kind];
  const dp = spotInDirt(l, c.at);
  const sp = toScreen(l, dp[0] * l.D, dp[1] * l.D);
  const dir = sp.x < W / 2 ? -1 : 1;
  state.critters.push({
    kind: c.kind, glyph: info.glyph, move: info.move, x: sp.x, y: sp.y, x0: sp.x, y0: sp.y, dir, t: 0,
    size: Math.max(34, box().s * 0.12), alpha: 1, gone: false, golden: !!c.golden,
    home: { x: sp.x, y: sp.y }, tx: sp.x, ty: sp.y, nextTurn: 0, fleeing: false,
  });
  if (fleeGap(now)) sfx.play(fleeFor(info.move), 0.95 + Math.random() * 0.1);
  buzz(12);
}

function stepCritter(c, dt) {
  c.t += dt;
  if (c.t < 0.4) return; 
  
  if (c.t < 0.4 + R.LINGER_S) {
    if (reduceMotion) return;
    if (c.t >= c.nextTurn) {
      
      const r = box().s * 0.3;
      c.tx = Math.min(W - 50, Math.max(50, c.home.x + (Math.random() - 0.5) * 2 * r));
      c.ty = Math.min(H - 50, Math.max(130, c.home.y + (Math.random() - 0.5) * r));
      c.nextTurn = c.t + 1.2 + Math.random();
    }
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      const step = Math.min(d, R.WANDER_SPEED * dt);
      c.x += (dx / d) * step;
      c.y += (dy / d) * step;
      if (Math.abs(dx) > 4) c.dir = dx > 0 ? 1 : -1;
    }
    return;
  }
  if (!c.fleeing) {
    
    c.fleeing = true;
    c.x0 = c.x;
    c.y0 = c.y;
    c.dir = c.x < W / 2 ? -1 : 1;
    if (fleeGap(now)) sfx.play(fleeFor(c.move), 0.95 + Math.random() * 0.1);
  }
  const t = c.t - 0.4 - R.LINGER_S;
  if (reduceMotion) { c.alpha = Math.max(0, 1 - t / 0.6); if (c.alpha === 0) c.gone = true; return; }
  if (c.move === 'fly') {
    c.x = c.x0 + Math.sin(t * 5) * 40 + c.dir * t * 120;
    c.y = c.y0 - t * 260;
  } else if (c.move === 'hop') {
    const hopT = 0.42;
    const k = t / hopT;
    const hop = Math.floor(k);
    const f = k - hop;
    c.x = c.x0 + c.dir * (hop + f) * 95;
    c.y = c.y0 + hop * 8 - Math.sin(f * Math.PI) * 70;
  } else {
    c.x = c.x0 + c.dir * (t * 300 + t * t * 120);
    c.y = c.y0 + Math.sin(t * 22) * 3 + t * 30;
  }
  if (c.x < -80 || c.x > W + 80 || c.y < -80 || c.y > H + 80) c.gone = true;
}




function addParticle(p) {
  if (state.particles.length >= 60) state.particles.shift();
  state.particles.push(p);
}

function paintSud(g, x, y, r, b, hue = 200) {
  g.fillStyle = b.fill ?? `hsla(${hue}, 95%, 82%, 0.8)`;
  g.strokeStyle = b.ring ?? `hsla(${hue}, 85%, 50%, 0.9)`;
  g.lineWidth = Math.max(1.5, r * 0.08);
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, Math.PI * 2);
  g.fill();
}
function sudOf(x, y) {
  return { kind: 'sud', hue: Math.random() * 360, x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, r: 5 + Math.random() * 10, vx: 0, vy: -6, life: 0, max: 1 + Math.random() * 0.8 };
}
function puffOf(dirt, x, y, big = false) {
  const a = Math.random() * Math.PI * 2;
  const v = 40 + Math.random() * 120;
  switch (dirt.bits) {
    case 'puffs': return { kind: 'puff', col: dirt.blotch[0], x, y, r: (big ? 22 : 12) + Math.random() * 12, vx: Math.cos(a) * 30, vy: -30 - Math.random() * 30, life: 0, max: 1.1 };
    case 'grains': return { kind: 'grain', col: dirt.fleck, x, y, r: 2 + Math.random() * 2.5, vx: Math.cos(a) * v, vy: -60 - Math.random() * 80, g: 600, life: 0, max: 1 };
    case 'blips': return { kind: 'blip', col: dirt.blotch[2], x, y, r: 4 + Math.random() * 7, vx: Math.cos(a) * 20, vy: -20, life: 0, max: 0.8 };
    default: return { kind: 'fleck', col: dirt.fleck, x, y, r: 3 + Math.random() * 4, vx: Math.cos(a) * v, vy: -80 - Math.random() * 120, g: 700, life: 0, max: 0.9 };
  }
}

function buzz(ms) {
  if (now - state.lastBuzz < 120) return;
  
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  state.lastBuzz = now;
  try { navigator.vibrate?.(ms); } catch {  }
}




function scrubAt(x, y, px, py) {
  const l = state.lump;
  const a = toLump(l, px, py);
  const b = toLump(l, x, y);
  const { stamps, carry } = S.strokeStamps(a, b, l.spacing, l.carry);
  l.carry = carry;
  if (!stamps.length) return;
  const g = l.dirtCan.getContext('2d');
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = l.alpha;
  for (const s of stamps) g.drawImage(l.brush, s.x - l.brushR, s.y - l.brushR);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  l.dirty = true;
  
  const m = readCell(l, b.x, b.y);
  if (m > 0.1 && Math.random() < 0.35) addParticle(Math.random() < 0.6 ? sudOf(x, y) : puffOf(l.dirt, x, y));
  if (rubGap(now)) {
    const rate = 0.94 + Math.random() * 0.12;
    if (m > 0.1) sfx.play(rubFor(l.cart.dirt), rate);
    else sfx.play('squeak', rate);
  }
  if (l.thing.alive) l.wob = Math.min(1, l.wob + 0.08); 
  if (!state.stroked) state.stroked = true;
}
function readCell(l, px, py) {
  const gx = Math.floor((px / l.D) * S.GRID);
  const gy = Math.floor((py / l.D) * S.GRID);
  if (gx < 0 || gy < 0 || gx >= S.GRID || gy >= S.GRID) return 0;
  const i = gy * S.GRID + gx;
  return l.grid.clean[i] ? 0 : l.grid.init[i];
}


function popBubbles(x, y, px = x, py = y) {
  const hit = R.bubblesHit(state.drops, x, y, px, py);
  for (const { d, x: bx, y: by, r } of hit) {
    d.popped = true;
    d.a = 0;
    state.lastPop = now;
    const n = reduceMotion ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const v = 70 + Math.random() * 90;
      addParticle({ kind: 'sud', hue: 205, x: bx + Math.cos(a) * r * 0.6, y: by + Math.sin(a) * r * 0.6, r: 3 + Math.random() * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 260, life: 0, max: 0.45 + Math.random() * 0.2 });
    }
  }
  if (hit.length) {
    if (x === px && y === py) { if (popGap(now)) sfx.play('pop', 0.9 + Math.random() * 0.25); }
    else if (wipeGap(now)) { sfx.play('wipe', 0.95 + Math.random() * 0.1); sfx.play('pop', 0.9 + Math.random() * 0.25); }
    buzz(8);
  }
  return hit.length > 0;
}

canvas.addEventListener('pointerdown', (e) => {
  if (state.screen !== 'play') return;
  
  try { canvas.setPointerCapture?.(e.pointerId); } catch {  }
  state.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, startedAt: now };
  
  
  const x = e.clientX;
  const y = e.clientY;
  R.firstTap([() => popBubbles(x, y), () => tapCritter(x, y), () => tapGem(x, y), () => tapPlacePal(x, y), () => tapThing(x, y)]);
});

function tapPlacePal(x, y) {
  const got = tapPal(x, y, now);
  if (got) caughtOne(got);
  return !!got;
}

function caughtOne({ kind, x, y, size, golden = false }) {
  const first = R.catchCritter(progress, kind, golden);
  saveProgress();
  flyTo(x, y, 'critter-count', { pic: critterPic(kind), size, golden });
  burstAt(x, y, golden || first ? 16 : 9, golden);
  sfx.play('catch', golden ? 1.15 : 1);
  keeper.meet(kind);
  showWord(critterName(kind), x, y);
  buzz(15);
}
canvas.addEventListener('pointermove', (e) => {
  const p = state.pointer;
  if (!p || p.id !== e.pointerId) return;
  const x = e.clientX;
  const y = e.clientY;
  if (state.phase === 'scrub') scrubAt(x, y, p.x, p.y);
  popBubbles(x, y, p.x, p.y);
  p.x = x;
  p.y = y;
});
const endPointer = (e) => {
  if (state.pointer && state.pointer.id === e.pointerId) state.pointer = null;
  if (state.lump) state.lump.carry = 0;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);



function tapCritter(x, y) {
  let hit = false;
  for (const c of state.critters) {
    if (c.caught || c.gone) continue;
    if (Math.hypot(c.x - x, c.y - y) < R.catchRadius(c.size)) {
      c.caught = true;
      c.gone = true;
      caughtOne(c);
      hit = true;
    }
  }
  return hit;
}


function tapGem(x, y) {
  const l = state.lump;
  if (!l || !l.gems) return false;
  let hit = false;
  for (const g of l.gems) {
    if (!g.shown || g.taken) continue;
    const dp = spotInDirt(l, g.at);
    const sp = toScreen(l, dp[0] * l.D, dp[1] * l.D);
    if (Math.hypot(sp.x - x, sp.y - y) < R.catchRadius(box().s * 0.1)) {
      g.taken = true;
      const before = progress.gems || 0;
      R.takeGems(progress, 1);
      
      const opened = R.newlyOpened(before, progress.gems);
      if (opened.length) {
        R.pickBubble(progress, opened[opened.length - 1].id);
        for (let i = 0; i < 14; i++) addParticle({ ...sudOf(sp.x, sp.y), vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120, r: 8 + Math.random() * 12 });
        sfx.play('unlock');
      }
      saveProgress();
      flyTo(sp.x, sp.y, 'gem-count', { gem: g.colour, size: box().s * 0.09 });
      burstAt(sp.x, sp.y, 10, false, g.colour);
      sfx.play('gem');
      buzz(12);
      hit = true;
    }
  }
  return hit;
}




function tapThing(x, y) {
  const l = state.lump;
  if (!l || state.phase !== 'ready' || now - state.phaseAt < 400) return false;
  if (state.pointer && state.pointer.startedAt < state.phaseAt) return false;
  const { s } = box();
  if (Math.hypot(l.x - x, l.y - y) > s * 0.6) return false;
  startAct();
  return true;
}


function showGem(g) {
  const l = state.lump;
  g.shown = true;
  const dp = spotInDirt(l, g.at);
  const sp = toScreen(l, dp[0] * l.D, dp[1] * l.D);
  addParticle({ kind: 'glint', x: sp.x, y: sp.y, r: 18, life: 0, max: 0.7, vx: 0, vy: 0 });
  sfx.play('glint', 1.2);
}


const HAND = new Path2D('M8 14.3V4.2a2 2 0 0 1 4 0v5.4a1.9 1.9 0 0 1 3.7.5 1.9 1.9 0 0 1 3.7.7v4.7a6.5 6.5 0 0 1-6.5 6.5H12c-2.2 0-3.6-.8-4.8-2.2l-3.6-4.4a1.9 1.9 0 0 1 2.8-2.5z');
const HAND_FOLDS = new Path2D('M12 9.6v3.2M15.7 10.1v3');
function drawHand(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(2.1, 2.1);
  ctx.translate(-10, -3.4);
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3a2a5c'; 
  ctx.fillStyle = '#fff7ea';
  ctx.fill(HAND);
  ctx.stroke(HAND);
  ctx.stroke(HAND_FOLDS);
  ctx.restore();
}


function drawReadyHint() {
  if (state.phase !== 'ready') return;
  const t = (now - state.phaseAt) / 1000;
  if (t < 3) return;
  const l = state.lump;
  const press = (Math.sin((t - 3) * 4) + 1) / 2;
  const x = l.x + box().s * 0.12;
  const y = l.y + box().s * 0.1 + press * 10;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (t - 3) * 2) * 0.9;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x, y, 22 + press * 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  drawHand(x, y);
  ctx.restore();
}

function flyTo(x, y, badgeId, look) {
  const r = $(badgeId).getBoundingClientRect();
  state.flyers.push({ x, y, x0: x, y0: y, tx: r.left + r.width / 2, ty: r.top + r.height / 2, t: 0, dur: reduceMotion ? 0.25 : 0.7, ...look, badge: badgeId });
}

function burstAt(x, y, n, gold, colour) {
  if (reduceMotion) n = Math.min(n, 5);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 90 + Math.random() * 160;
    state.stars.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: 0.6 + Math.random() * 0.4, size: 6 + Math.random() * 8, gold: gold || Math.random() < 0.4, colour });
  }
}

function stepFlyers(dt) {
  for (const f of state.flyers) {
    f.t += dt;
    const k = Math.min(1, f.t / f.dur);
    const e = k * k * (3 - 2 * k);
    f.x = f.x0 + (f.tx - f.x0) * e;
    f.y = f.y0 + (f.ty - f.y0) * e - Math.sin(k * Math.PI) * 60;
    if (k >= 1 && !f.landed) {
      f.landed = true;
      updateHud();
      const b = $('shelf-btn');
      b.classList.remove('pop');
      void b.offsetWidth;
      b.classList.add('pop');
    }
  }
  state.flyers = state.flyers.filter((f) => !f.landed);
}

function drawFlyers() {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.flyers) {
    const k = Math.min(1, f.t / f.dur);
    const sc = 1 + Math.sin(k * Math.PI) * 0.3 - k * 0.55;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(sc, sc);
    if (f.golden) drawGoldHalo(f.size);
    if (f.pic) paintPic(ctx, f.pic, 0, 0, f.size, EMOJI_FONT);
    else drawGem(0, 0, f.size, f.gem, 1);
    ctx.restore();
  }
}



const WORD_S = 1.5;
const WORD_FONT = '"Fredoka","Arial Rounded MT Bold",system-ui,sans-serif';
function showWord(text, x, y) {
  state.word = { text, x, y, at: now };
}
function drawWord() {
  const w = state.word;
  if (!w) return;
  const t = (now - w.at) / 1000;
  if (t > WORD_S) { state.word = null; return; }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = `700 100px ${WORD_FONT}`;
  const p = wordSpot(W, H, w.x, w.y, ctx.measureText(w.text).width / 100 + 0.3); 
  const grow = reduceMotion ? 1 : t < 0.18 ? 0.5 + (t / 0.18) * 0.6 : 1 + Math.max(0, 0.1 - (t - 0.18) * 0.8);
  ctx.globalAlpha = Math.min(1, t / 0.08, (WORD_S - t) / 0.25);
  ctx.translate(p.x, p.y);
  ctx.scale(grow, grow);
  ctx.font = `700 ${p.size}px ${WORD_FONT}`;
  
  ctx.strokeStyle = '#fff8ec';
  ctx.lineWidth = p.size * 0.3;
  ctx.strokeText(w.text, 0, 0);
  ctx.strokeStyle = '#3a2a5c';
  ctx.lineWidth = p.size * 0.16;
  ctx.strokeText(w.text, 0, 0);
  ctx.fillStyle = '#ff4f9a';
  ctx.fillText(w.text, 0, 0);
  ctx.restore();
}


function drawGoldHalo(size) {
  const r = size * 0.85;
  const grd = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  grd.addColorStop(0, 'rgba(255,225,90,0.85)');
  grd.addColorStop(1, 'rgba(255,200,40,0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
}



function drawGem(x, y, size, colour, a) {
  const r = size / 2;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.85, -r * 0.2);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.85, -r * 0.2);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.strokeStyle = 'rgba(60,30,70,0.85)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.25, -r * 0.35, r * 0.18, r * 0.1, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}




function update(dt) {
  const l = state.lump;
  if (state.screen === 'title') stepTitle(dt);
  if (state.screen === 'shelf') stepConfetti(dt);
  if (state.screen !== 'play' || !l) return;
  stepFlyers(dt);
  const { cx, cy } = box();
  const pt = (now - state.phaseAt) / 1000;

  if (state.phase === 'enter') {
    const k = reduceMotion ? 1 : Math.min(1, pt / 0.75);
    const e = 1 - Math.pow(1 - k, 3);
    l.x = -W * 0.6 + (cx + W * 0.6) * e;
    l.y = cy - Math.sin(k * Math.PI) * 30;
    l.rot = reduceMotion ? 0 : (1 - e) * -2.2;
    if (k >= 1) { l.x = cx; l.y = cy; l.rot = 0; setPhase('scrub'); }
  } else if (state.phase === 'scrub') {
    l.x = cx;
    l.y = cy;
    l.wob *= Math.pow(0.04, dt);
    l.rot = l.thing.alive ? Math.sin(now / 55) * 0.05 * l.wob : 0;
    if (l.dirty && now - l.lastMeasure > 90) {
      l.dirty = false;
      l.lastMeasure = now;
      const alpha = readAlpha(l);
      const { newly } = S.measure(l.grid, alpha);
      if (newly.length) cleanCells(l, newly);
      for (const c of l.sleepers) if (!c.awake && S.shouldWake(l.grid, alpha, spotInDirt(l, c.at))) wake(c);
      for (const g of l.gems) if (!g.shown && S.shouldWake(l.grid, alpha, spotInDirt(l, g.at))) showGem(g);
      if (S.isFinished(l.grid)) finishScrub();
    }
  } else if (state.phase === 'shine') {
    l.gloss = Math.min(1, pt / 1.1);
    if (pt > 1.25) setPhase('ready');
  } else if (state.phase === 'ready') {
    
    l.y = cy - (reduceMotion ? 0 : Math.abs(Math.sin(now / 420)) * 10);
    l.rot = reduceMotion ? 0 : Math.sin(now / 300) * 0.03;
  } else if (state.phase === 'act') {
    stepAct(l, pt, cx, cy);
    if (pt * 1000 > (reduceMotion ? 600 : ACT_MS[l.thing.act])) endAct();
  } else if (state.phase === 'wipe') {
    l.rot = Math.sin(now / 160) * 0.06; 
    l.y = cy - Math.abs(Math.sin(now / 260)) * 14;
    const left = state.drops.filter((d) => d.a > 0.05).length;
    const idle = Math.min(pt, (now - (state.lastPop || 0)) / 1000);
    if (left === 0 || idle > R.POP_WAIT_S) { for (const d of state.drops) d.fade = true; setPhase('exit'); l.exitFrom = { x: l.x, y: l.y, scale: l.scale }; }
  } else if (state.phase === 'exit') {
    if (LEAVES.has(l.thing.act)) { if (pt > 0.15) completeThing(); }
    else {
      
      const k = Math.min(1, pt / 0.6);
      const e = k * k;
      const r = $('shelf-btn').getBoundingClientRect();
      l.x = l.exitFrom.x + (r.left + r.width / 2 - l.exitFrom.x) * e;
      l.y = l.exitFrom.y + (r.top + r.height / 2 - l.exitFrom.y) * e;
      l.scale = l.exitFrom.scale * (1 - 0.9 * e);
      if (k >= 1) completeThing();
    }
  }

  
  if (l.clean && state.phase !== 'exit' && now - state.lastGlint > 520 && l.points.length) {
    state.lastGlint = now;
    const p = l.points[Math.floor(Math.random() * l.points.length)];
    const sp = toScreen(l, l.off + p[0] * l.T, l.off + p[1] * l.T);
    addParticle({ kind: 'glint', x: sp.x, y: sp.y, r: 10 + Math.random() * 8, life: 0, max: 0.6, vx: 0, vy: 0 });
  }

  for (const c of state.critters) {
    stepCritter(c, dt);
    if (c.jump) c.jump = Math.max(0, c.jump - dt);
    if (c.gone && !c.counted) { c.counted = true; state.fled.push(c.kind); }
  }
  state.critters = state.critters.filter((c) => !c.gone);

  for (const p of state.particles) {
    p.life += dt;
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
    if (p.g) p.vy += p.g * dt;
  }
  state.particles = state.particles.filter((p) => p.life < p.max);
  for (const s of state.stars) {
    s.life += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 220 * dt;
    s.vx *= Math.pow(0.4, dt);
  }
  state.stars = state.stars.filter((s) => s.life < s.max);
  for (const d of state.drops) {
    d.t += dt;
    if (d.fade) d.a = Math.max(0, d.a - dt * 2.5);
  }
  state.drops = state.drops.filter((d) => !d.popped && d.a > 0.01);
}

function cleanCells(l, newly) {
  const g = l.dirtCan.getContext('2d');
  const cell = l.D / S.GRID;
  g.globalCompositeOperation = 'destination-out';
  
  
  g.fillStyle = '#000';
  let glinted = false;
  for (const i of newly) {
    const px = ((i % S.GRID) + 0.5) * cell;
    const py = (Math.floor(i / S.GRID) + 0.5) * cell;
    g.beginPath();
    g.arc(px, py, cell * 0.95, 0, Math.PI * 2);
    g.fill();
    if (!glinted && now - state.lastGlint > 90) {
      
      const tx = Math.floor(((px - l.off) / l.T) * 96);
      const ty = Math.floor(((py - l.off) / l.T) * 96);
      if (tx >= 0 && ty >= 0 && tx < 96 && ty < 96 && l.onThing[ty * 96 + tx]) {
        const sp = toScreen(l, px, py);
        addParticle({ kind: 'glint', x: sp.x, y: sp.y, r: 9 + Math.random() * 9, life: 0, max: 0.55, vx: 0, vy: 0 });
        state.lastGlint = now;
        glinted = true;
        sfx.play('glint', 0.9 + Math.random() * 0.25);
        buzz(4);
      }
    }
  }
  g.globalCompositeOperation = 'source-over';
}

function stepAct(l, pt, cx, cy) {
  const act = l.thing.act;
  const t = pt;
  if (reduceMotion) return;
  if (act === 'zoom') {
    if (t < 0.45) { l.x = cx - Math.sin((t / 0.45) * Math.PI) * 24; l.rot = -0.06; }
    else { const k = t - 0.45; l.x = cx + k * k * 2600; l.rot = 0; if (Math.random() < 0.5) addParticle(puffOf(DIRT.dust, l.x - box().s * 0.3, l.y + box().s * 0.25)); }
  } else if (act === 'launch') {
    if (t < 0.6) { l.x = cx + Math.sin(t * 80) * 4; }
    else { const k = t - 0.6; l.y = cy - k * k * 2400; l.x = cx; if (Math.random() < 0.7) addParticle({ kind: 'puff', col: '#ffffff', x: l.x + (Math.random() - 0.5) * 30, y: l.y + box().s * 0.35, r: 14 + Math.random() * 14, vx: (Math.random() - 0.5) * 60, vy: 60, life: 0, max: 0.9 }); }
  } else if (act === 'hatch') {
    if (t < 0.9) { l.rot = Math.sin(t * 40) * 0.1 * (t / 0.9); }
    else if (l.glyph !== l.thing.hatch) {
      l.glyph = l.thing.hatch;
      drawThingPicture(l.thingCan, hatchPic(l.thing));
      l.rot = 0;
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        state.stars.push({ x: l.x, y: l.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260 - 80, life: 0, max: 0.9, size: 10, gold: true });
      }
    } else { l.y = cy - Math.abs(Math.sin((t - 0.9) * 7)) * 30; }
  } else if (act === 'fly') {
    l.y = cy - t * t * 500;
    l.x = cx + Math.sin(t * 5) * 50;
    l.rot = Math.sin(t * 5) * 0.2;
  } else if (act === 'sail') {
    l.x = cx + t * t * 700;
    l.y = cy + Math.sin(t * 6) * 10;
    l.rot = Math.sin(t * 6) * 0.08;
  } else if (act === 'ring') {
    l.rot = Math.sin(t * 60) * 0.12 * (1 - t / 1.5);
    if (Math.random() < 0.15) addParticle({ kind: 'note', x: l.x + (Math.random() - 0.5) * box().s * 0.6, y: l.y - box().s * 0.3, r: 22, vx: (Math.random() - 0.5) * 40, vy: -80, life: 0, max: 1 });
  } else if (act === 'spin') {
    l.scaleX = Math.cos(t * Math.PI * 2.6);
    if (t > 1.3) l.scaleX = 1;
  } else if (act === 'wobble') {
    const k = (t * 3) % 1;
    l.y = cy - Math.sin(k * Math.PI) * 50;
    l.squash = 1 + Math.sin(k * Math.PI * 2) * 0.08;
  } else if (act === 'shake') {
    l.x = cx + Math.sin(t * 70) * 16 * Math.max(0, 1 - t / 1.1);
    l.rot = Math.sin(t * 70) * 0.06;
  }
}




function drawBackground() {
  const cart = state.lump ? state.lump.cart : CARTS[progress.cart];
  if (state.screen === 'play') {
    
    const b = box();
    const happy = state.phase === 'shine' || state.phase === 'ready' || state.phase === 'act';
    if (drawPlace(ctx, cart.id, { W, H, top: b.base - b.s * 0.07, b, shelf: stageTop(H) - 12, dpr: DPR, now, reduceMotion, wash: cart.wash, happy })) {
      drawWallShelf(cart, true);
      return;
    }
  }
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, cart.sky[0]);
  sky.addColorStop(1, cart.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (state.screen !== 'play') return;
  const { s, base } = box();
  const top = base - s * 0.07; 
  ctx.fillStyle = cart.table;
  ctx.beginPath();
  ctx.moveTo(-10, top);
  ctx.lineTo(W + 10, top);
  ctx.lineTo(W + 10, H + 10);
  ctx.lineTo(-10, H + 10);
  ctx.fill();
  
  
  
  const apron = Math.max(28, Math.min(48, H * 0.055));
  const near = H - apron;
  if (near - top > 90) { 
    const shade = ctx.createLinearGradient(0, top, 0, near);
    shade.addColorStop(0, 'rgba(255,255,255,0.10)');
    shade.addColorStop(1, 'rgba(0,0,0,0.10)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, top, W, near - top);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let i = 1; i <= 4; i++) {
      const f = (i / 5) ** 1.6; 
      ctx.fillRect(0, top + 9 + f * (near - top - 9), W, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, near, W, apron + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, near, W, 3);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, top, W, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, top + 6, W, 3);
  drawWallShelf(cart);
}






function fillSlot(el, found, key, glyph) {
  el.textContent = '';
  if (!found) { el.textContent = '?'; return; }
  if (ART_READY.has(key)) {
    const im = document.createElement('img');
    im.src = artUrl(key);
    im.alt = '';
    im.draggable = false;
    el.appendChild(im);
  } else el.textContent = glyph;
}

for (const el of document.querySelectorAll('[data-pic]')) fillSlot(el, true, el.dataset.pic, '');
const shelfPics = new Map();
function shelfPic(thing, size, muddy, dirt) {
  const px = Math.max(8, Math.round(size * Math.min(2, DPR)));
  const key = `${thing.id}:${px}:${muddy ? dirt.base : 'clean'}`;
  if (shelfPics.has(key)) return shelfPics.get(key);
  const c = makeCanvas(px, px);
  drawThingPicture(c, thingPic(thing));
  if (muddy) {
    
    const m = makeCanvas(px, px);
    const g = m.getContext('2d');
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.drawImage(c, Math.cos(a) * px * 0.025, Math.sin(a) * px * 0.025); }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = dirt.base;
    g.fillRect(0, 0, px, px);
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.45;
    g.filter = 'grayscale(1) contrast(1.5)';
    g.drawImage(c, 0, 0);
    shelfPics.set(key, m);
    return m;
  }
  shelfPics.set(key, c);
  return c;
}
function shelfGhost(thing, size, ink) {
  const px = Math.max(8, Math.round(size * Math.min(2, DPR)));
  const key = `${thing.id}:${px}:ghost:${ink}`;
  if (shelfPics.has(key)) return shelfPics.get(key);
  const pic = makeCanvas(px, px);
  drawThingPicture(pic, thingPic(thing));
  const c = makeCanvas(px, px);
  const g = c.getContext('2d');
  
  g.drawImage(pic, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = ink;
  g.fillRect(0, 0, px, px);
  
  
  
  g.globalCompositeOperation = 'multiply';
  
  g.filter = 'grayscale(1) contrast(0.4) brightness(1.45)';
  g.drawImage(pic, 0, 0);
  g.filter = 'none';
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(pic, 0, 0);
  shelfPics.set(key, c);
  return c;
}
const dockEl = $('site-dock');
function drawWallShelf(cart, board = false) {
  const l = state.lump;
  if (!l) return;
  const slots = shelfSlots(W, H, cart.things.length, box(), dockEl.childElementCount > 0);
  if (!slots.length) return;
  const ci = CARTS.indexOf(cart);
  const order = ci === progress.cart ? S.cartOrder(ci, progress.round, progress.seed) : cart.things;
  const doneUpTo = ci === progress.cart ? progress.index : 0;
  
  
  if (board) {
    const { x, w } = plankSpan(slots);
    const y = slots[0].y - slots[0].size - 6;
    ctx.fillStyle = cart.sky[1];
    ctx.strokeStyle = cart.table;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x + 2, y, w - 4, slots[0].y + 8 - y, 12);
    ctx.fill();
    ctx.stroke();
  }
  
  const rows = new Map();
  for (const sl of slots) rows.set(sl.row, [...(rows.get(sl.row) || []), sl]);
  for (const row of rows.values()) {
    const sl = row[0];
    const { x, w } = plankSpan(row);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + 4, sl.y + 10, w - 8, 5);
    ctx.fillStyle = cart.table;
    ctx.fillRect(x, sl.y, w, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, sl.y, w, 3);
  }
  slots.forEach((sl, i) => {
    const t = order[i];
    if (!t) return;
    const x = sl.x - sl.size / 2;
    const y = sl.y - sl.size;
    if (t === l.thing) {
      
      
      const ink = ghostPaint(cart.sky);
      ctx.globalAlpha = ink.alpha;
      ctx.drawImage(shelfGhost(t, sl.size, ink.color), x, y, sl.size, sl.size);
      ctx.globalAlpha = 1;
      return;
    }
    const clean = i < doneUpTo;
    
    ctx.globalAlpha = clean ? 1 : 0.8;
    ctx.drawImage(shelfPic(t, sl.size, !clean, l.dirt), x, y, sl.size, sl.size);
    ctx.globalAlpha = 1;
    if (clean) {
      
      const tw = reduceMotion ? 0.7 : 0.5 + 0.5 * Math.sin(now / 900 + i * 1.7);
      const gx = x + sl.size * 0.7;
      const gy = y + sl.size * 0.35;
      const r = sl.size * 0.09 * tw;
      ctx.fillStyle = `rgba(255,255,255,${0.9 * tw})`;
      ctx.beginPath();
      ctx.moveTo(gx, gy - r * 2); ctx.lineTo(gx + r * 0.4, gy - r * 0.4); ctx.lineTo(gx + r * 2, gy);
      ctx.lineTo(gx + r * 0.4, gy + r * 0.4); ctx.lineTo(gx, gy + r * 2); ctx.lineTo(gx - r * 0.4, gy + r * 0.4);
      ctx.lineTo(gx - r * 2, gy); ctx.lineTo(gx - r * 0.4, gy - r * 0.4);
      ctx.fill();
    }
  });
}

function drawLump(l) {
  const k = lumpScale(l);
  
  const { s, base } = box();
  if (state.phase !== 'exit' || !LEAVES.has(l.thing.act)) {
    
    
    const fw = Math.max(0.24, l.foot.w * 1.25 + 0.1) * s * 0.5;
    ctx.save();
    ctx.fillStyle = 'rgba(40,30,20,0.22)';
    ctx.beginPath();
    ctx.ellipse(l.x + l.foot.x * s * l.scale, base + s * 0.035, fw * l.scale, s * 0.04 * l.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(l.rot);
  ctx.scale(k * (l.scaleX ?? 1), k * (l.squash ? 1 / l.squash : 1));
  ctx.translate(-l.D / 2, -l.D / 2);
  ctx.drawImage(l.thingCan, l.off, l.off);
  if (l.gloss > 0) drawGloss(l);
  
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of l.sleepers) {
    if (c.awake) continue;
    const breathe = 1 + Math.sin(now / 500 + c.phase) * 0.04;
    ctx.save();
    ctx.translate(l.off + c.at[0] * l.T, l.off + c.at[1] * l.T);
    ctx.scale(breathe, breathe);
    paintPic(ctx, critterPic(c.kind), 0, 0, l.T * 0.12, EMOJI_FONT);
    ctx.restore();
  }
  
  for (const g of l.gems) {
    if (g.taken) continue;
    const tw = g.shown ? 1 + Math.sin(now / 260 + g.phase) * 0.08 : 1;
    drawGem(l.off + g.at[0] * l.T, l.off + g.at[1] * l.T, l.T * 0.1 * tw, g.colour, 1);
  }
  ctx.drawImage(l.dirtCan, 0, 0);
  ctx.restore();
}



const glossCan = makeCanvas(8, 8);
const lightCan = makeCanvas(8, 8);
function drawGloss(l) {
  if (glossCan.width !== l.T) { glossCan.width = glossCan.height = lightCan.width = lightCan.height = l.T; }
  
  const lg = lightCan.getContext('2d');
  lg.clearRect(0, 0, l.T, l.T);
  if (state.phase === 'shine') {
    const x = (l.gloss * 1.6 - 0.3) * l.T;
    const band = lg.createLinearGradient(x - l.T * 0.25, 0, x + l.T * 0.25, l.T * 0.3);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    lg.fillStyle = band;
    lg.fillRect(0, 0, l.T, l.T);
  }
  lg.save();
  lg.translate(l.T * 0.36, l.T * 0.3);
  lg.rotate(-0.5);
  lg.fillStyle = `rgba(255,255,255,${0.32 * Math.min(1, l.gloss * 2)})`;
  lg.beginPath();
  lg.ellipse(0, 0, l.T * 0.13, l.T * 0.05, 0, 0, Math.PI * 2);
  lg.fill();
  lg.beginPath();
  lg.arc(l.T * 0.17, l.T * 0.005, l.T * 0.025, 0, Math.PI * 2);
  lg.fill();
  lg.restore();
  
  const g = glossCan.getContext('2d');
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, l.T, l.T);
  g.drawImage(l.thingCan, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.drawImage(lightCan, 0, 0);
  g.globalCompositeOperation = 'source-over';
  ctx.drawImage(glossCan, l.off, l.off);
}

function drawParticles() {
  for (const p of state.particles) {
    const k = p.life / p.max;
    ctx.save();
    if (p.kind === 'sud') {
      const r = p.r * (0.7 + k * 0.5);
      ctx.globalAlpha = 1 - k * k;
      paintSud(ctx, p.x, p.y, r, R.bubbleOf(progress), p.hue);
    } else if (p.kind === 'puff') {
      ctx.globalAlpha = 0.55 * (1 - k);
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + k), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'glint') {
      const sc = Math.sin(k * Math.PI);
      drawStar(p.x, p.y, p.r * sc, '#ffffff', 1);
    } else if (p.kind === 'note') {
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = '#5b4a8a';
      ctx.font = `bold ${p.r}px ui-rounded, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('♪', p.x, p.y);
    } else {
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const s of state.stars) {
    const k = s.life / s.max;
    drawStar(s.x, s.y, s.size * (1 - k * 0.5), s.colour || (s.gold ? '#ffd23f' : '#ffffff'), 1 - k * k);
  }
}

function drawStar(x, y, r, col, a) {
  if (r <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = col;
  ctx.shadowColor = 'rgba(255,255,255,0.9)';
  ctx.shadowBlur = r * 0.8;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.28;
    const a2 = (i / 8) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCritters() {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of state.critters) {
    ctx.save();
    ctx.globalAlpha = c.alpha;
    const wig = c.t < 0.4 ? 1 + Math.sin(c.t * 50) * 0.12 : 1;
    const jump = c.jump ? Math.sin((c.jump / 0.35) * Math.PI) * 30 : 0;
    ctx.translate(c.x, c.y - jump);
    ctx.scale((c.dir > 0 ? -1 : 1) * wig, wig);
    if (c.golden) drawGoldHalo(c.size);
    paintPic(ctx, c.kind ? critterPic(c.kind) : { key: null, glyph: c.glyph }, 0, 0, c.size, EMOJI_FONT);
    ctx.restore();
  }
}

function drawDrops() {
  for (const d of state.drops) {
    const { out, x, y, r } = R.dropAt(d); 
    if (!out || d.popped) continue;
    ctx.save();
    ctx.globalAlpha = d.a;
    const grd = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.35, 'rgba(170,220,255,0.55)');
    grd.addColorStop(1, 'rgba(90,160,220,0.35)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,140,200,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}


function drawHint() {
  if (state.stroked || state.phase !== 'scrub' || S.shelfCount(progress) > 0) return;
  const t = (now - state.phaseAt) / 1000;
  if (t < 0.8) return;
  const { s, cx, cy } = box();
  const x = cx + Math.sin((t - 0.8) * 3) * s * 0.28;
  const y = cy + Math.cos((t - 0.8) * 6) * s * 0.05;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (t - 0.8) * 2) * 0.9;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  drawHand(x, y);
  ctx.restore();
}


function stepTitle(dt) {
  if (reduceMotion) return;
  if (state.bubbles.length < 14 && Math.random() < dt * 3) {
    state.bubbles.push({ x: Math.random() * W, y: H + 30, r: 10 + Math.random() * 26, vy: -(30 + Math.random() * 50), ph: Math.random() * 6 });
  }
  for (const b of state.bubbles) { b.y += b.vy * dt; b.x += Math.sin(now / 700 + b.ph) * 0.4; }
  state.bubbles = state.bubbles.filter((b) => b.y > -40 && !b.popped);
}
function drawBubbles() {
  for (const b of state.bubbles) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeStyle = 'rgba(120,180,230,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
titleEl.addEventListener('pointerdown', (e) => {
  for (const b of state.bubbles) {
    if (Math.hypot(b.x - e.clientX, b.y - e.clientY) < b.r + 8) {
      b.popped = true;
      for (let i = 0; i < 5; i++) addParticle({ kind: 'sud', x: b.x, y: b.y, r: 3 + Math.random() * 3, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, life: 0, max: 0.4 });
    }
  }
});

function stepConfetti(dt) {
  for (const c of state.confetti) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 300 * dt; c.r += c.vr * dt; }
  state.confetti = state.confetti.filter((c) => c.y < H + 40);
}
function drawConfetti() {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.r);
    ctx.fillStyle = c.col;
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
}

function frame(t) {
  const dt = Math.min(0.05, (t - now) / 1000);
  now = t;
  update(dt);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackground();
  if (state.screen === 'title') { drawBubbles(); drawParticles(); }
  if (state.screen === 'play' && state.lump) {
    drawLump(state.lump);
    drawParticles();
    drawCritters();
    drawDrops();
    drawFlyers();
    drawHint();
    drawReadyHint();
    drawWord();
  }
  if (state.screen === 'shelf') drawConfetti();
  requestAnimationFrame(frame);
}





let headTimer = 0;
function headWord(word, usual) {
  clearTimeout(headTimer);
  $('shelf-head').textContent = word;
  headTimer = setTimeout(() => { $('shelf-head').textContent = usual; }, WORD_S * 1000);
}

function openShelf(cartDone = false) {
  clearTimeout(headTimer);
  const usual = cartDone ? T.cartDone : T.shelf;
  showScreen('shelf');
  $('shelf-head').textContent = usual;
  $('shelf-go').textContent = cartDone ? T.nextCart : T.keepGoing;
  const rows = $('shelf-rows');
  rows.innerHTML = '';
  for (const cart of CARTS) {
    const row = document.createElement('div');
    row.className = 'row';
    for (const t of cart.things) {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = progress.cleaned[t.id] ? 'slot got' : 'slot';
      slot.setAttribute('aria-label', progress.cleaned[t.id] ? t.name : T.notFound);
      fillSlot(slot, progress.cleaned[t.id], thingKey(t.id), t.glyph);
      slot.addEventListener('click', () => { ui.play('slot'); slot.classList.remove('wiggle'); void slot.offsetWidth; slot.classList.add('wiggle'); if (progress.cleaned[t.id]) { keeper.thing(t.id, { tapped: true }); headWord(t.name, usual); } });
      row.appendChild(slot);
    }
    rows.appendChild(row);
  }
  const book = $('critter-book');
  book.innerHTML = '';
  for (const [kind, info] of Object.entries(CRITTERS)) {
    const n = progress.critters[kind] || 0;
    
    const s = document.createElement(n ? 'button' : 'span');
    if (n) {
      s.type = 'button';
      s.addEventListener('click', () => { ui.play('slot'); s.classList.remove('wiggle'); void s.offsetWidth; s.classList.add('wiggle'); keeper.meet(kind); headWord(info.name, usual); });
    }
    
    s.className = n ? (progress.golden[kind] ? 'bug met golden' : 'bug met') : 'bug';
    fillSlot(s, n, critterKey(kind), info.glyph);
    s.title = n ? `${info.name} x${n}` : T.notMet;
    s.setAttribute('aria-label', n ? info.name : T.notMet);
    book.appendChild(s);
  }
  
  const picks = $('bubble-picks');
  picks.innerHTML = '';
  const worn = R.bubbleOf(progress);
  for (const b of R.BUBBLES) {
    const open = (progress.gems || 0) >= b.at;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `slot pick${open ? ' got' : ''}${b === worn ? ' worn' : ''}`;
    btn.setAttribute('aria-label', open ? T.bubble[b.id] : T.bubbleShut);
    btn.setAttribute('aria-pressed', String(b === worn));
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    if (!open) g.globalAlpha = 0.35;
    if (b.id === 'rainbow') {
      [[30, 34, 20, 0], [62, 40, 16, 120], [44, 64, 18, 240]].forEach(([x, y, r, h]) => paintSud(g, x, y, r, b, h));
    } else {
      paintSud(g, 34, 38, 20, b);
      paintSud(g, 62, 44, 15, b);
      paintSud(g, 46, 66, 17, b);
    }
    btn.appendChild(c);
    if (!open) {
      const need = document.createElement('span');
      need.className = 'need';
      const gem = document.createElement('i');
      fillSlot(gem, true, 'things/diamond', '');
      need.append(gem, String(b.at));
      btn.appendChild(need);
    }
    btn.addEventListener('click', () => {
      if (!R.pickBubble(progress, b.id)) { ui.play('back'); return; }
      saveProgress();
      ui.play('slot');
      openShelf(cartDone);
    });
    picks.appendChild(btn);
  }
  if (cartDone && !reduceMotion) {
    const cols = ['#ff7eb6', '#ffd23f', '#5bc0eb', '#9bc53d', '#ff8a3d'];
    for (let i = 0; i < 70; i++) state.confetti.push({ x: W / 2, y: H * 0.3, vx: (Math.random() - 0.5) * 700, vy: -200 - Math.random() * 400, r: 0, vr: (Math.random() - 0.5) * 12, col: cols[i % cols.length], t: 0 });
  }
}

$('play-btn').addEventListener('click', () => { ui.play('tap'); startPlay(); });
$('title-shelf-btn').addEventListener('click', () => { ui.play('tap'); openShelf(false); });
$('shelf-btn').addEventListener('click', () => { ui.play('tap'); openShelf(false); });
$('shelf-go').addEventListener('click', () => { ui.play('tap'); startPlay(); });
$('home-btn').addEventListener('click', () => { ui.play('back'); showScreen('title'); });
$('shelf-home').addEventListener('click', () => { ui.play('back'); showScreen('title'); });


function drawSound() {
  const on = uiSoundOn();
  for (const b of document.querySelectorAll('.sound-btn')) {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', T.sound); 
    b.classList.toggle('off', !on);
  }
}
for (const b of document.querySelectorAll('.sound-btn')) {
  b.addEventListener('click', () => {
    setUiSound(!uiSoundOn());
    drawSound();
    ui.play('sound');
    followSound(music, uiSoundOn());
    if (!uiSoundOn()) keeper.stop();
  });
}
drawSound();


function drawVoice() {
  for (const b of document.querySelectorAll('.voice-btn')) {
    b.setAttribute('aria-pressed', String(voiceOn));
    b.setAttribute('aria-label', T.voice);
    b.classList.toggle('off', !voiceOn);
  }
}
for (const b of document.querySelectorAll('.voice-btn')) {
  b.addEventListener('click', () => {
    voiceOn = !voiceOn;
    try { localStorage.setItem(VOICE_KEY, voiceOn ? '1' : '0'); } catch {  }
    drawVoice();
    ui.play('sound');
    if (!voiceOn) keeper.stop();
  });
}
drawVoice();

followSound(music, uiSoundOn());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.screen !== 'title') showScreen('title'); });
window.addEventListener('resize', layout);

layout();
showScreen('title');
updateHud();

preloadArt().then(() => {
  arCache.clear();
  shelfPics.clear();
  if (params.get('cheat') === 'shelf') openShelf(false);
  else if (params.get('thing') || params.get('cheat') === 'almost' || params.get('cheat') === 'play') startPlay();
});
requestAnimationFrame((t) => { now = t; requestAnimationFrame(frame); });


window.__scrub = {
  state, progress, spoken,
  
  lumpFor(id) { const t = thingById(id); return t ? makeLump(t, CARTS.find((c) => c.things.includes(t))) : null; },
  
  gemSpots() { const l = state.lump; return l ? l.gems.filter((g) => g.shown && !g.taken).map((g) => { const d = spotInDirt(l, g.at); return toScreen(l, d[0] * l.D, d[1] * l.D); }) : []; },
  cleanAll() { const l = state.lump; if (l && state.phase === 'scrub') { l.dirtCan.getContext('2d').clearRect(0, 0, l.D, l.D); l.dirty = true; } },
};
