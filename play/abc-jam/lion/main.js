

import { createAudioUnlock } from '../../shared/audio/iosUnlock.js';
import { GLYPHS } from './glyphs.js';
import { EXAMPLES, nextPair, readLetter, sentence } from './reading.js';
import { LION, colourOf, draw, frame, sizeOf, stateAt, timeline } from './scene.js';
import { canFilm, fileName, insideApp, pickKind, rolling } from './film.js';
import { createGuide } from './guide.js';
import { heard } from './sound.js';
import { pickWords, signature } from '../bear/words.js';

const $ = (id) => document.getElementById(id);
const MOST = 12;
const FOOT = signature(pickWords(location.search, navigator.languages ?? [navigator.language]), 'https://magesticanstudios.com/play/abc-jam/lion/', 'ABC Jam  ·  ');
const still = matchMedia('(prefers-reduced-motion: reduce)');

let letters = []; 
let play = null; 
let sung = 0; 
let view = { unit: 90, cx: 195, cy: 100 };


const pics = new Map();
const picture = (url) => {
  if (pics.has(url)) return;
  const img = new Image();
  pics.set(url, null);
  img.onload = () => { pics.set(url, img); };
  img.src = url;
};
picture(LION);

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

const bytes = new Map();
const fetched = (url) => {
  if (!bytes.has(url)) {
    bytes.set(url, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status} ${url}`)))));
    bytes.get(url).catch(() => bytes.delete(url)); 
  }
  return bytes.get(url);
};
const buffers = new Map();
const buffer = async (url) => {
  if (!buffers.has(url)) buffers.set(url, await ctx.decodeAudioData((await fetched(url)).slice(0)));
  return buffers.get(url);
};

const clipsOf = (ls) => Promise.all(ls.map(async (l) => {
  const r = readLetter(l.ch);
  const [note, clip] = await Promise.all([r.note, r.clip].map((u) => (ctx ? buffer(u).catch(() => null) : null)));
  return { note, clip, ...(clip ? heard(clip.getChannelData(0), clip.sampleRate) : { from: 0, length: 0.45 }) };
}));
let sources = [];
const hush = () => { for (const s of sources) { try { s.stop(); } catch {  } } sources = []; };
const sound = (buf, when, gain, offset = 0) => {
  if (!buf) return;
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = gain;
  s.buffer = buf;
  s.connect(g).connect(out);
  s.start(when, offset);
  sources.push(s);
};


const stop = () => { hush(); play?.done(false); play = null; };

async function perform({ from = 'start', silent = false, foot = '' } = {}) {
  stop();
  const mine = letters.map(({ ch, x, y, turn }) => ({ ch, x, y, turn }));
  const wait = Symbol('turn');
  perform.last = wait;
  const clips = silent ? mine.map(() => ({ from: 0, length: 0.45 })) : await clipsOf(mine);
  const next = foot ? nextPair(mine.map((l) => l.ch)) : []; 
  const taps = await Promise.all(next.map((ch) => (ctx ? buffer(readLetter(ch).note).catch(() => null) : null)));
  if (perform.last !== wait) return false;
  const tl = timeline(clips.map((c) => c.length), next);
  const start = from === 'sing' ? tl.singAt - 0.15 : 0;
  if (!silent && ctx) {
    clips.forEach((c, i) => {
      const at = ctx.currentTime + 0.06 + tl.words[i] - start;
      sound(c.note, at, 0.5);
      if (!start) sound(c.note, at + tl.turns[i] - tl.words[i], 0.4); 
      sound(c.clip, at, 1, c.from);
    });
    taps.forEach((note, i) => sound(note, ctx.currentTime + 0.06 + tl.loose[i] - start, 0.4));
  }
  return new Promise((resolve) => {
    play = { tl, from: start, at: performance.now() + 60, letters: mine, foot, end: silent ? tl.singAt - 0.4 : tl.end, silent, done: resolve };
  });
}


const stage = $('stage');
const live = $('live');
const pen = live.getContext('2d');
const reel = $('reel');
const film = reel.getContext('2d');
let [W, H] = [390, 260];

function measure() {
  const r = stage.getBoundingClientRect();
  [W, H] = [r.width, r.height];
  const dpr = Math.min(2, devicePixelRatio || 1);
  live.width = Math.round(W * dpr);
  live.height = Math.round(H * dpr);
  const lion = Math.min(W * 0.27, H * 0.31) + Math.min(W * 0.04, 40) * 1.6;
  view = { unit: Math.min(W * 0.245, (H - lion) * 0.56, 170), cx: W / 2, cy: (H - lion) / 2 };
  letters.forEach(place);
}

const idle = () => ({
  letters: letters.map((l) => ({ ...l, hop: 0 })),
  lion: 0,
  said: Math.min(sung, letters.length),
  text: !letters.length ? 'Give me letters!' : sung ? sentence(letters.map((l) => l.ch)) : 'Ooh, letters!',
});

function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  let s;
  const clock = still.matches ? 0 : now / 1000;
  if (play) {
    const t = play.from + Math.max(0, now - play.at) / 1000;
    s = stateAt(play.letters, play.tl, t);
    if (play.foot) draw(film, reel.width, reel.height, s, { ...frame(play.letters, reel.width, reel.height), foot: play.foot }, pics, clock);
    if (t >= play.end) { const { done } = play; play = null; done(true); }
  } else s = idle();
  const dpr = live.width / W;
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw(pen, W, H, s, view, pics, clock);
}


function place(l) {
  const [w, h] = sizeOf(l).map((v) => Math.max(48, v * view.unit));
  l.el.style.width = `${w}px`;
  l.el.style.height = `${h}px`;
  l.el.style.left = `${view.cx + l.x * view.unit - w / 2}px`;
  l.el.style.top = `${view.cy + l.y * view.unit - h / 2}px`;
}
const limit = (v, most) => Math.max(-most, Math.min(most, v));
const edge = () => ({ x: (W / 2 - 24) / view.unit, y: (view.cy - 20) / view.unit });

function lay({ ch, x, y, turn }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'l';
  el.setAttribute('aria-label', `${ch}，点一下转动，拖动移动`);
  const l = { ch, x, y, turn, el };
  picture(readLetter(ch).pic);
  fetched(readLetter(ch).clip).catch(() => {});
  fetched(readLetter(ch).note).catch(() => {});
  letters.push(l);
  stage.append(el);
  place(l);
  let from = null;
  let moved = false;
  el.addEventListener('pointerdown', (e) => {
    touched();
    el.setPointerCapture(e.pointerId);
    from = { px: e.clientX, py: e.clientY, x: l.x, y: l.y };
    moved = false;
  });
  el.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.px;
    const dy = e.clientY - from.py;
    if (!moved && Math.hypot(dx, dy) < 7) return;
    moved = true;
    l.x = from.x + dx / view.unit;
    l.y = from.y + dy / view.unit;
    place(l);
  });
  const up = () => {
    if (!from) return;
    from = null;
    if (!moved) return;
    
    const px = view.cx + l.x * view.unit;
    const py = view.cy + l.y * view.unit;
    if (px < -10 || px > W + 10 || py < -10 || py > H + 10) { drop(l); return; }
    l.x = limit(l.x, edge().x);
    l.y = Math.max(-edge().y, Math.min((H - view.cy - 24) / view.unit, l.y));
    place(l);
    happened('moved');
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('click', () => {
    if (moved) { moved = false; return; }
    touched();
    l.turn = (l.turn + 1) % 4;
    place(l);
    happened('turned');
  });
  el.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Delete' || e.key === 'Backspace') drop(l);
    if (!step) return;
    e.preventDefault();
    touched();
    l.x = limit(l.x + step[0] * 0.08, edge().x);
    l.y = limit(l.y + step[1] * 0.08, edge().y);
    place(l);
    happened('moved');
  });
  return l;
}


function touched() { perform.last = null; stop(); sung = 0; $('said').textContent = ''; }
function drop(l) {
  touched();
  l.el.remove();
  letters = letters.filter((x) => x !== l);
  refresh();
}
function wipe() { touched(); letters.forEach((l) => l.el.remove()); letters = []; }



function room() {
  const spots = [];
  for (const y of [0, -0.62, 0.62]) for (const x of [0, 1.05, -1.05]) spots.push({ x: limit(x, edge().x - 0.3), y: limit(y, edge().y) });
  const near = (s) => Math.min(9, ...letters.map((l) => Math.hypot(l.x - s.x, l.y - s.y)));
  return spots.find((s) => near(s) > 0.9) ?? spots.sort((a, b) => near(b) - near(a))[0];
}


const KEEP = 'lion-help';
const remembered = (() => { try { return localStorage.getItem(KEEP) !== 'off'; } catch { return true; } })();
const guide = createGuide(remembered);
const LIGHT = { sing: 'sing', clear: 'clear', film: 'film', tray: 'tray', letters: 'stage' };
function refresh() {
  const { step } = guide;
  $('guide').hidden = !step;
  if (step && $('line').textContent !== step.zh) { $('line').textContent = step.zh; $('line-en').textContent = step.en; }
  for (const [name, id] of Object.entries(LIGHT)) $(id).classList.toggle('lit', step?.light === name && !(name === 'letters' && !letters.length));
  $('help').setAttribute('aria-pressed', String(guide.on));
  for (const id of ['sing', 'film', 'undo', 'clear']) $(id).disabled = !letters.length;
  requestAnimationFrame(measure);
}
function happened(what) { guide.did(what); refresh(); }


$('sing').addEventListener('click', async () => {
  if (!letters.length) return;
  makeContext();
  happened('singing');
  sung = 0;
  const whole = await perform({ from: 'sing' });
  if (!whole) return;
  sung = letters.length;
  $('said').textContent = sentence(letters.map((l) => l.ch));
  happened('sung');
});
$('undo').addEventListener('click', () => { if (letters.length) drop(letters.at(-1)); });
$('clear').addEventListener('click', () => { wipe(); happened('cleared'); });
$('help').addEventListener('click', () => {
  guide.toggle(letters.length > 0);
  try { localStorage.setItem(KEEP, guide.on ? 'on' : 'off'); } catch {  }
  refresh();
});

function key(ch) {
  const b = document.createElement('button');
  const [w, h, d] = GLYPHS[ch];
  b.type = 'button';
  b.setAttribute('aria-label', ch);
  b.innerHTML = `<svg viewBox="0 0 146 146" aria-hidden="true"><path fill="${colourOf(ch)}" transform="translate(${(146 - w) / 2} ${(146 - h) / 2})" d="${d}"/></svg>`;
  b.addEventListener('click', () => {
    if (letters.length >= MOST) return;
    touched();
    lay({ ch, ...room(), turn: 0 });
    happened('added');
  });
  return b;
}
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { $('caps').append(key(ch)); $('small').append(key(ch.toLowerCase())); }

async function show(e, opts) {
  wipe();
  e.letters.forEach(lay);
  refresh();
  return perform(opts);
}
for (const e of EXAMPLES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `${e.zh}<span lang="en">${e.en}</span>`;
  b.addEventListener('click', async () => {
    makeContext();
    if (!(await show(e))) return;
    sung = letters.length;
    happened('sung');
  });
  $('examples').append(b);
}


const studio = $('studio');
const news = (zh, en) => { $('news').children[0].textContent = zh; $('news').children[1].textContent = en; };
let taking = null;
let turn = 0; 
let address = '';
function clean() {
  turn += 1;
  taking?.cancel();
  taking = null;
  if (address) URL.revokeObjectURL(address);
  address = '';
  $('result').pause();
  $('result').removeAttribute('src');
  $('result').hidden = $('share').hidden = $('save').hidden = true;
  reel.hidden = false;
}
$('film').addEventListener('click', async () => {
  if (!letters.length) return;
  makeContext();
  clean();
  studio.showModal();
  if (!canFilm(window) || !ctx) {
    reel.hidden = true;
    news('这个浏览器存不了视频。用手机录屏，或换 Safari、Chrome 打开。', 'This browser cannot save a film. Record your screen, or open the page in Safari or Chrome.');
    return;
  }
  news('正在录，先别切走。', 'Recording. Stay on this page.');
  const kind = pickKind(MediaRecorder);
  const mine = turn;
  const mic = ctx.createMediaStreamDestination();
  let whole = false;
  let blob = null;
  try {
    await ctx.resume();
    await clipsOf(letters); 
    const alive = () => studio.open && turn === mine && !document.hidden;
    const hold = () => draw(film, reel.width, reel.height, stateAt(letters, timeline(letters.map(() => 1)), 0),
      { ...frame(letters, reel.width, reel.height), foot: FOOT }, pics, 0);
    hold();
    out.connect(mic);
    taking = await rolling(reel, mic.stream, kind, { hold, alive });
    whole = Boolean(taking) && await perform({ foot: FOOT });
    if (whole && turn === mine) blob = await taking.stop();
  } catch (err) { console.error('film', err); } finally {
    try { out.disconnect(mic); } catch {  }
  }
  if (turn !== mine) return;
  taking = null;
  if (!blob?.size) { news('录到一半断了，再试一次。', 'The film broke off half way. Try once more.'); return; }
  sung = letters.length;
  const file = new File([blob], fileName(letters.map((l) => l.ch), kind), { type: blob.type });
  address = URL.createObjectURL(blob);
  const video = $('result');
  video.src = address;
  video.hidden = false;
  reel.hidden = true;
  video.play().catch(() => {});
  $('save').href = address;
  $('save').download = file.name;
  $('save').hidden = false;
  const data = { files: [file] };
  $('share').hidden = !navigator.canShare?.(data);
  $('share').onclick = () => navigator.share(data).then(() => happened('saved'), () => {});
  if (insideApp(navigator.userAgent)) news('存不了？点右上角，用浏览器打开这一页。', 'Not saving? Open this page in your browser.');
  else news('好了。发到 B 站或小红书吧。', 'Done. Put it on Bilibili or rednote.');
});
$('save').addEventListener('click', () => happened('saved'));
$('close').addEventListener('click', () => studio.close());
studio.addEventListener('close', () => { perform.last = null; stop(); clean(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && taking) { perform.last = null; stop(); } });


new ResizeObserver(measure).observe(stage);
measure();
for (const e of EXAMPLES) for (const l of e.letters) picture(readLetter(l.ch).pic);
show(EXAMPLES[0], { silent: true });
requestAnimationFrame(tick);
