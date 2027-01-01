

import { createAudioUnlock } from '../../shared/audio/iosUnlock.js';
import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { canFilm, insideApp, pickKind, rolling } from '../lion/film.js';
import { body, lay } from './body.js';
import { live as life } from './walk.js';
import { camera, compose, groundOf, letterBox, moment, paint, paper } from './scene.js';
import { ours } from './letters.js';
import { HOME, WORDS, cameFrom, pickWords, signature, threadsPost } from './words.js';

const $ = (id) => document.getElementById(id);
const PATIENCE = 850; 
const still = matchMedia('(prefers-reduced-motion: reduce)');
const from = cameFrom(location.search, document.referrer);
try { initAnalytics({ page: 'abc-jam-bear' }); } catch {  }
const count = (what, more = {}) => { try { trackEvent(what, { game: 'abc-jam', level: 'bear', from_place: from, ...more }); } catch {  } };
count('game_start');

if (from === 'jam' || from === 'site') $('post').hidden = true;

if (from === 'jam') {
  const home = document.querySelector('.home');
  home.href = '../';
  home.setAttribute('aria-label', 'ABC Jam');
  home.firstElementChild.src = '../assets/icons/abc-jam/svg/sticker/house.svg';
}


let lang = pickWords(location.search, navigator.languages ?? [navigator.language]);
let said = 'draw';
let told = '';
function speak() {
  const w = WORDS[lang];
  document.documentElement.lang = w.tag;
  document.title = w.title;
  for (const el of document.querySelectorAll('[data-w]')) el.textContent = w[el.dataset.w];
  $('line').textContent = w[said];
  $('news').textContent = told ? w[told] : '';
  $('live').setAttribute('aria-label', w.draw);
  for (const b of $('langs').children) b.setAttribute('aria-pressed', String(b.dataset.l === lang));
}
for (const [l, w] of Object.entries(WORDS)) {
  const b = document.createElement('button');
  Object.assign(b, { type: 'button', textContent: w.name, lang: w.tag });
  b.dataset.l = l;
  b.addEventListener('click', () => { lang = l; speak(); });
  $('langs').append(b);
}
const texts = () => ({ bear: 'Bear.', yours: WORDS[lang].yours, address: signature(lang, HOME) });


const FILES = { tap: '../assets/sfx/tap.wav', pop: '../assets/sfx/pop.wav', thud: '../assets/sfx/thud.wav', bear: '../assets/voice-wizard/word-bear.m4a' };
let ctx = null;
let out = null;
const makeContext = () => {
  if (!ctx) {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  return ctx;
};
createAudioUnlock({ ensureContext: makeContext, currentContext: () => ctx, sleepWhenHidden: true }).install();
const bytes = Object.fromEntries(Object.entries(FILES).map(([k, url]) => [k, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]));
const buffers = {};
const ready = async () => {
  if (!makeContext()) return;
  await Promise.all(Object.keys(FILES).map(async (k) => {
    const b = await bytes[k];
    if (b && !buffers[k]) buffers[k] = await ctx.decodeAudioData(b.slice(0)).catch(() => null);
  }));
};
let sources = [];
const hush = () => { for (const s of sources) { try { s.stop(); } catch {  } } sources = []; };
function sing(list, start) {
  if (!ctx) return;
  for (const n of list) {
    const at = start + n.t;
    if (!buffers[n.what] || at < ctx.currentTime - 0.05) continue;
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = n.gain;
    s.buffer = buffers[n.what];
    s.playbackRate.value = n.rate;
    s.connect(g).connect(out);
    s.start(Math.max(at, ctx.currentTime));
    sources.push(s);
  }
}


const stage = $('live');
const pen = stage.getContext('2d');
const reel = $('reel');
const lens = reel.getContext('2d');
let [W, H] = [390, 500];
let strokes = []; 
let now = null; 
let wait = 0;
let play = null; 
let last = null; 
let shoot = null; 
let taps = 0;

function measure() {
  const r = stage.getBoundingClientRect();
  if (r.width === W && r.height === H && stage.width > 300) return;
  
  if (strokes.length) { const [a, b] = [r.width / W, r.height / H]; const k = Math.min(a, b); strokes.forEach((s) => s.forEach((p) => { p[0] = r.width / 2 + (p[0] - W / 2) * k; p[1] *= k; })); }
  [W, H] = [r.width, r.height];
  const dpr = Math.min(2, devicePixelRatio || 1);
  stage.width = Math.round(W * dpr);
  stage.height = Math.round(H * dpr);
}
const clear = () => { clearTimeout(wait); if (play) tell('draw'); hush(); play = null; strokes = []; now = null; $('said').textContent = ''; };
const tell = (what) => { said = what; speak(); };

function wake() {
  const laid = lay(strokes, Math.min(W, H) * 0.12);
  if (!laid) {
    
    const tapped = strokes.every((s) => s.every((p) => Math.hypot(p[0] - s[0][0], p[1] - s[0][1]) < 9));
    strokes = [];
    if (tapped) { byItself(); return; }
    $('after').hidden = true;
    $('line').hidden = false;
    tell('bigger');
    return;
  }
  const b = body(laid.strokes);
  const c = compose(b, life(b));
  last = { b, life: c.life };
  $('line').textContent = ''; 
  play = { c, at: performance.now(), from: { s: 1 / laid.k, x: laid.x, y: laid.y } };
  if (still.matches) play.at -= c.word * 1000;
  ready().then(() => { if (play?.c === c && ctx) sing(c.sounds, ctx.currentTime - (performance.now() - play.at) / 1000); });
  count('match_end', { outcome: 'bear', mode: taps ? 'tap' : 'drawn' });
  taps = 0;
}


function byItself() {
  taps += 1;
  const box = letterBox(W, H, groundOf(W, H, false));
  const all = ours(byItself.n = (byItself.n ?? -1) + 1).map((s) => s.map(([x, y]) => [box.x + (x - 0.02) * box.h, box.y + y * box.h]));
  if (still.matches) { strokes = all; wake(); return; }
  const total = all.flat().length;
  const began = performance.now();
  const go = () => {
    if (byItself.run !== began || now) return;
    let left = Math.ceil(((performance.now() - began) / 1100) * total);
    strokes = all.map((s) => { const part = s.slice(0, Math.max(0, left)); left -= s.length; return part; }).filter((s) => s.length);
    if (left < 0) requestAnimationFrame(go); else wake();
  };
  byItself.run = began;
  go();
}

const point = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('pointerdown', (e) => {
  if (now) return; 
  makeContext();
  byItself.run = 0;
  if (play) clear();
  clearTimeout(wait);
  $('said').textContent = '';
  stage.setPointerCapture(e.pointerId);
  now = [point(e)];
  now.id = e.pointerId;
  strokes.push(now);
});
stage.addEventListener('pointermove', (e) => {
  if (now?.id !== e.pointerId) return;
  for (const q of e.getCoalescedEvents?.() ?? [e]) { const p = point(q); if (Math.hypot(p[0] - now.at(-1)[0], p[1] - now.at(-1)[1]) > 1.5) now.push(p); }
});
const up = (e) => { if (now?.id !== e.pointerId) return; now = null; clearTimeout(wait); wait = setTimeout(wake, strokes.some((s) => s.length > 3) ? PATIENCE : 120); };
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', up);
stage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); makeContext(); clear(); byItself(); } });


function portrait(c) {
  const g = $('mine').getContext('2d');
  const n = 132;
  const { l, r, t, b } = c.lying;
  const s = (n * 0.84) / Math.max(r - l, b - t);
  const [w, h] = [s * 250, s * 420];
  g.save();
  g.clearRect(0, 0, n, n);
  const cam = camera(c, w, h, moment(c, c.word - 0.3), null, groundOf(w, h, false));
  g.translate(n / 2 - (cam.x + ((l + r) / 2) * s), n / 2 - (cam.y + ((t + b) / 2) * s));
  paint(g, w, h, c, c.word - 0.3, 0.5, { from: null, texts: texts() });
  g.restore();
}

function tick(ms) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  const clock = still.matches ? 0 : ms / 1000;
  const dpr = stage.width / W;
  if (shoot) {
    const t = (performance.now() - shoot.at) / 1000;
    paint(lens, reel.width, reel.height, shoot.c, Math.max(0, t), clock || 0.3, { texts: texts() });
    if (t >= shoot.c.end) { const { done } = shoot; shoot = null; done(true); }
    return; 
  }
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!play) { paper(pen, W, H, clock, strokes, still.matches); return; }
  const t = (performance.now() - play.at) / 1000;
  paint(pen, W, H, play.c, t, clock, { from: play.from, texts: texts() });
  if (t >= play.c.word && !play.told) {
    play.told = true;
    $('said').textContent = 'Bear.';
    portrait(play.c);
    $('line').hidden = true;
    $('after').hidden = false;
  }
  if (t >= play.c.over + 0.4) { play = null; strokes = []; tell('draw'); }
}


const studio = $('studio');
const news = (what) => { told = what; speak(); };
let taking = null;
let turn = 0; 
let address = '';
let file = null;
function clean() {
  turn += 1;
  taking?.cancel();
  taking = null;
  file = null;
  if (address) URL.revokeObjectURL(address);
  address = '';
  $('result').pause();
  $('result').removeAttribute('src');
  $('result').hidden = $('share').hidden = $('save').hidden = true;
  reel.hidden = false;
}
const cut = () => { hush(); const s = shoot; shoot = null; s?.done(false); };
$('film').addEventListener('click', async () => {
  if (!last) return;
  makeContext();
  clear();
  clean();
  studio.showModal();
  if (!canFilm(window) || !ctx) { reel.hidden = true; news('cannot'); count('match_end', { outcome: 'film_cannot' }); return; }
  news('filming');
  const kind = pickKind(MediaRecorder);
  const mine = turn;
  const mic = ctx.createMediaStreamDestination();
  const c = compose(last.b, last.life, true);
  let blob = null;
  try {
    await ctx.resume();
    await ready();
    const alive = () => studio.open && turn === mine && !document.hidden;
    const hold = () => paint(lens, reel.width, reel.height, c, 0, 0.3, { texts: texts() });
    hold();
    out.connect(mic);
    taking = await rolling(reel, mic.stream, kind, { hold, alive });
    const whole = taking && await new Promise((done) => { shoot = { c, at: performance.now() + 60, done }; sing(c.sounds, ctx.currentTime + 0.06); });
    if (whole && turn === mine) blob = await taking.stop();
  } catch (err) { console.error('film', err); } finally {
    try { out.disconnect(mic); } catch {  }
  }
  if (turn !== mine) return;
  taking = null;
  if (!blob?.size) { news('broke'); return; }
  file = new File([blob], `bear.${kind.includes('mp4') ? 'mp4' : 'webm'}`, { type: blob.type });
  address = URL.createObjectURL(blob);
  const video = $('result');
  video.src = address;
  video.hidden = false;
  reel.hidden = true;
  if (!still.matches) video.play().catch(() => {});
  $('save').hidden = false;
  $('share').hidden = !navigator.canShare?.({ files: [file] });
  news(insideApp(navigator.userAgent) || /Barcelona|Instagram|FBAN|FBAV|Line\//.test(navigator.userAgent) ? 'inApp' : 'done');
  count('match_end', { outcome: 'film_made' });
});
$('save').addEventListener('click', () => {
  if (!file) return;
  const a = document.createElement('a');
  Object.assign(a, { href: address, download: file.name });
  a.click();
  count('match_end', { outcome: 'film_saved' });
});
$('share').addEventListener('click', () => { if (file) navigator.share({ files: [file] }).then(() => count('match_end', { outcome: 'film_shared' }), () => {}); });
$('close').addEventListener('click', () => studio.close());
studio.addEventListener('close', () => { cut(); clean(); news(''); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { cut(); if (play) clear(); } });
$('post').addEventListener('click', () => { count('match_end', { outcome: 'threads' }); window.open(threadsPost(WORDS[lang]), '_blank', 'noopener'); });


new ResizeObserver(measure).observe(stage);
measure();
speak();
requestAnimationFrame(tick);
