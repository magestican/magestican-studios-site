

import { newState, act, exitsFrom } from './state.js';
import { MEMORIES, SPENDABLE, WORLD_SFX } from './world.js';
import { ROOMS_LAYOUT, ROOM_ART, NPCS, npcSrc, STAGE_W, STAGE_H, MIST, hitTest, centre, standX, enterX } from './rooms.js';
import { LINES } from './lines.js';
import { openGoals, hintId } from './journal.js';
import { itemArtUrl, memoryArtUrl } from './items.js';
import { parseCheat, isDev } from './cheats.js';
import { loadSave, writeSave, clearSave } from './save.js';
import { playSfx, playMenu, isMuted, setMuted, loadMuted, onMute } from './sfx.js';
import { playCue, cueFor, duckMusic } from './music.js';
import { Voice, loadVoices } from './voice.js';
import { Help, loadHelp } from './help.js';
import { playBed, bedFor } from './ambience.js';
import { TEXT } from './menuText.js';
import { titleMenu, titleGrey, backTarget, stepIndex, targetsInOrder, spotName, padPresses, loadStill, setStill, MOTES } from './menus.js';
import { NpcSprite, SPEAKS } from './npcs.js';
import { Fauna } from './creatures.js';
import { drawProps } from './props.js';
import { HeroSprite, heroFrame, heroBox, walkX, walkMs, HEIGHT, camTarget, camStep } from './hero.js';
import { RoomLife, Pieces, answerOf } from './life.js';
import { Lights } from './lights.js';
import { Ending } from './ending.js';
import { initAnalytics } from '../../../web-engine/visits/visits.js';

try { initAnalytics({ page: 'mossbeard' }); } catch {  }

const $ = (id) => document.getElementById(id);
const store = (() => { try { return globalThis.localStorage; } catch { return undefined; } })();
const search = location.search;
const cheat = parseCheat(search);
const dev = isDev(search);

const NAMES = { mossbeard: 'Mossbeard', hush: 'The Hush', burdock: 'Elder Burdock', thistledown: 'Mrs Thistledown',
  grimbold: 'Sir Grimbold', gulp: 'Old Gulp', queen: 'The Moth Queen' };
const ITEM_NAMES = { spectacles: 'Spectacles', pie: 'Plum pie', spur: 'Silver spur', oil: 'Oil can', glowcap: 'Glowcap',
  scissors: 'Silver scissors', root: 'Root note', iron: 'Iron note', night: 'Night note', name: 'My name' };
const MEMORY_NAMES = { pie: 'The taste of plum pie', snow: 'My first snowfall', hat: 'The day I got my hat',
  lullaby: "Mother's lullaby", laugh: "Burdock's laugh", name: 'My name' };
const SPELL_NAMES = { glim: 'Glim', grow: 'Grow', mend: 'Mend' };

let s = cheat || loadSave(store) || newState();
let held = null; 
let heroX = enterX(s.room, null, HEIGHT); 
let heroDir = 'right';
let walk = null; 
let castAt = null;
const sprite = new HeroSprite($('hero'), document);
const titleHero = new HeroSprite($('title-hero'), document); 
const TITLE_HERO_X = 560; 
const life = new RoomLife($('life'));
const titleLife = new RoomLife($('title-life'));
const pieces = new Pieces($('pieces'), () => document.createElement('img'), document);
const titlePieces = new Pieces($('title-lights'), () => document.createElement('img'), document);
const lights = new Lights(document);
const hintTier = {};
const queue = [];
let screen = 'title'; 
let panelKind = null; 
let panelLeave = 0;
let opener = null; 
let still = loadStill(store, globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const ending = new Ending($, document, { isStill: () => still, isOn: () => screen === 'end', playBed: (room) => playBed(bedFor('play', room)) });


const voice = new Voice({ on: loadVoices(store), isMuted, duck: duckMusic });

function say(id) {
  const ex = LINES[id];
  if (!ex) return;
  ex.forEach((l, i) => queue.push({ ...l, id, n: i + 1 }));
  if ($('say').hidden) next();
}

function next() {
  const l = queue.shift();
  if (!l) { $('say').hidden = true; voice.stop(); return; }
  $('who').textContent = NAMES[l.who] || '';
  $('who').dataset.who = l.who;
  $('words').textContent = l.text;
  $('say').hidden = false;
  showSpeaker(l.who);
  if (l.who === 'mossbeard' || l.who === 'hush') voice.play(l.id, l.n);
  else voice.stop();
}

function showSpeaker(who) {
  const other = who === 'hush' && s.room === 'spire' ? MIST['spire:hush'] : (NPCS[s.room] ?? []).find((n) => SPEAKS[n.art] === who);
  if (!other) return;
  aim = (other.x + heroX) / 2;
  cam ??= $('view').scrollLeft || 0;
}
$('say').addEventListener('click', next);


const help = new Help(loadHelp(store));
let helpShown = '';
function drawHelp({ step, note }) {
  const key = `${step}:${note}`;
  if (key === helpShown) return;
  helpShown = key;
  $('helpnote').hidden = !note;
  if (note) $('helpnote').textContent = note > 1 ? TEXT.helpLights : TEXT.helpJournal;
  $('btn-journal').classList.toggle('mb-tool-lit', note > 0);
  $('spots').classList.toggle('mb-spots-lit', step > 1);
}



function doAct(a) {
  const had = s.inv.length;
  const r = act(s, a);
  s = r.state;
  if (!r.ok) help.refused();
  if (r.sfx) playSfx(r.sfx);
  else if (!r.ok) playMenu('nothing'); 
  if (s.inv.length > had) playMenu('found');
  if (r.spentMemory) playMenu('spend');
  if (a.verb === 'restore' && r.ok) playMenu('restore');
  if (a.verb === 'cast') {
    castAt = performance.now();
    const zone = ROOMS_LAYOUT[s.room].hotspots[a.target];
    if (zone) wake(...centre(zone));
  }
  if (r.line) say(r.line);
  if (r.spentMemory) say(`spent-${r.spentMemory}`);
  if (r.ok && !cheat) writeSave(store, s);
  render();
  if (r.ended) setTimeout(showEnd, 2600);
}


function walkToSpot(target, then) {
  const [cx] = centre(ROOMS_LAYOUT[s.room].hotspots[target]);
  walkTo(standX(s.room, target, walk ? walkX(walk, performance.now()) : heroX, HEIGHT), () => {
    if (Math.abs(cx - heroX) > 20) heroDir = cx < heroX ? 'left' : 'right';
    placeHero();
    then();
  });
}

function walkTo(x, then) {
  const w = ROOMS_LAYOUT[s.room].walk;
  const to = Math.max(w.x0, Math.min(w.x1, x));
  const from = walk ? walkX(walk, performance.now()) : heroX;
  if (walk) clearTimeout(walk.timer);
  if (Math.abs(to - from) > 1) heroDir = to < from ? 'left' : 'right';
  heroX = to;
  aim = null;
  
  walk = { from: still ? to : from, to, at: performance.now(), then };
  walk.timer = setTimeout(arrive, walkMs(walk.to - walk.from));
  cam ??= $('view').scrollLeft || 0;
  placeHero();
}

function arrive() {
  if (!walk) return;
  const { then, timer } = walk;
  clearTimeout(timer);
  walk = null;
  placeHero();
  then?.();
}


function hurry() {
  if (!walk?.then) return false;
  arrive();
  return true;
}

function go(to) {
  const e = exitsFrom(s).find((x) => x.to === to);
  const before = s.room;
  doAct({ verb: 'go', to });
  if (e?.open && s.room !== before) {
    heroX = enterX(s.room, before, HEIGHT);
    heroDir = heroX < STAGE_W / 2 ? 'right' : 'left';
    openOnHim();
    placeHero();
  }
}


function stagePoint(ev) {
  const b = $('stage').getBoundingClientRect();
  return { x: ((ev.clientX - b.left) / b.width) * STAGE_W, y: ((ev.clientY - b.top) / b.height) * STAGE_H, px: b.width };
}

$('stage').addEventListener('click', (ev) => {
  closeRing();
  if (!$('say').hidden) { next(); return; }
  if (hurry()) return;
  const p = stagePoint(ev);
  wake(p.x, p.y);
  const hit = hitTest(s.room, p.x, p.y, (22 * STAGE_W) / p.px);
  if (!hit) { walkTo(p.x); return; }
  const poly = hit.kind === 'exit' ? ROOMS_LAYOUT[s.room].exits[hit.id] : ROOMS_LAYOUT[s.room].hotspots[hit.id];
  const [cx] = centre(poly);
  touch(hit.kind, hit.id, cx, { x: ev.clientX, y: ev.clientY });
});


let answeredAt = -Infinity;
function wake(x, y) {
  const now = performance.now();
  const sound = now - answeredAt > 350 ? answerOf(s.room, x, y, WORLD_SFX) : null;
  if (sound) { answeredAt = now; playSfx(sound, Math.random, 0.4); } 
  if (still) return; 
  life.touch(x, y, now);
  pieces.touch(s.room, x, y, now);
  fauna?.touch(x, y);
}


function touch(kind, id, cx, at) {
  if (hurry()) return;
  if (kind === 'exit') { walkTo(cx, () => go(id)); return; }
  if (held) {
    const item = held;
    setHeld(null);
    walkToSpot(id, () => doAct({ verb: 'use', target: id, item }));
    return;
  }
  openRing(id, at);
}

function ringButton(label, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mb-verb';
  b.textContent = label;
  b.addEventListener('click', (ev) => { ev.stopPropagation(); playMenu('tap'); closeRing(); fn(); });
  return b;
}

function openRing(target, at) {
  const ring = $('ring');
  ringFrom = document.activeElement;
  ring.replaceChildren();
  ring.append(ringButton(TEXT.look, () => doAct({ verb: 'look', target })));
  ring.append(ringButton(TEXT.use, () => {
    walkToSpot(target, () => doAct({ verb: 'use', target }));
  }));
  if (s.flags.includes('have-hat')) {
    for (const sp of s.spells) ring.append(ringButton(TEXT.cast.replace('{name}', SPELL_NAMES[sp]), () => walkToSpot(target, () => doAct({ verb: 'cast', target, spell: sp }))));
  }
  ring.hidden = false;
  
  const fit = (v, size, max) => Math.max(16, Math.min(max - size - 16, v - size / 2));
  ring.style.left = `${fit(at.x, ring.offsetWidth, innerWidth)}px`;
  ring.style.top = `${fit(at.y, ring.offsetHeight, innerHeight)}px`;
  ring.querySelector('button').focus();
}
let ringFrom = null;
function closeRing() {
  if ($('ring').hidden) return;
  $('ring').hidden = true;
  if (ringFrom?.isConnected) ringFrom.focus();
}


function drawSpots() {
  const had = $('spots').contains(document.activeElement);
  $('spots').replaceChildren(...targetsInOrder(s.room).map(({ kind, id, poly, x }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mb-spot';
    b.setAttribute('aria-label', spotName(kind, id));
    b.dataset.name = spotName(kind, id);
    const xs = poly.map((q) => q[0]);
    const ys = poly.map((q) => q[1]);
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
    b.style.left = `${(x0 / STAGE_W) * 100}%`;
    b.style.top = `${(y0 / STAGE_H) * 100}%`;
    b.style.width = `${((Math.max(...xs) - x0) / STAGE_W) * 100}%`;
    b.style.height = `${((Math.max(...ys) - y0) / STAGE_H) * 100}%`;
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const r = b.getBoundingClientRect();
      touch(kind, id, x, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
    return b;
  }));
  if (had) $('spots').firstElementChild?.focus();
}

function placeHero() {
  const now = performance.now();
  const a = { walk, castAt, talking: !$('say').hidden && $('who').dataset.who === 'mossbeard', still };
  const x = walk ? walkX(walk, now) : heroX;
  sprite.draw(heroFrame(a, now), heroBox(x, ROOMS_LAYOUT[s.room].walk.y, heroDir), STAGE_W, STAGE_H);
}



let aim = null; 
let cam = null; 
function follow() {
  const v = $('view');
  if (cam === null || !(v.scrollWidth > v.clientWidth)) return;
  const to = camTarget(walk ? walkX(walk, performance.now()) : aim ?? heroX, STAGE_W, v.scrollWidth, v.clientWidth);
  cam = still ? to : camStep(cam, to);
  v.scrollLeft = cam;
  if (cam === to && !walk) cam = null;
}

function openOnHim() {
  aim = null;
  const v = $('view');
  cam = camTarget(heroX, STAGE_W, v.scrollWidth || 0, v.clientWidth || 0);
}
$('view').addEventListener('touchmove', () => { cam = null; }, { passive: true });
$('view').addEventListener('wheel', () => { cam = null; }, { passive: true });


let ticking = false;
function tick() {
  if (screen !== 'play') { ticking = false; return; }
  placeHero();
  follow();
  if (!document.hidden) {
    const now = performance.now();
    const look = { hush: greyNow(), still, flags: s.flags };
    life.draw(now, look);
    const saying = $('say').hidden ? null : $('who').dataset.who;
    const lit = { ...look, taps: life.tapsAt(now), speaking: saying === 'hush', gone: s.flags.includes('restored') };
    pieces.draw(s.room, now, look, (ctx, k) => lights.draw(ctx, k, s.room, now / 1000, lit));
    moveNpcs(now, look);
    drawHelp(help.tick(now, s, !panelKind && $('say').hidden && $('ring').hidden && !walk));
  }
  requestAnimationFrame(tick);
}
function startTicking() {
  if (ticking) return;
  ticking = true;
  tick();
}

let npcSprites = [];
let fauna = null;
function drawNpcs() {
  npcSprites = (NPCS[s.room] ?? []).map((n) => new NpcSprite(n, npcSrc(n.art), document, STAGE_W, STAGE_H));
  fauna = new Fauna(s.room, document);
  $('npcs').replaceChildren(...fauna.fliers.map((f) => f.el), ...[...fauna.standing, ...npcSprites].flatMap(({ n, el }) => {
    
    if (n.fade || n.foot < 200) return [el]; 
    const shade = document.createElement('div');
    shade.className = 'mb-shade';
    shade.style.left = `${((n.x - n.w * 0.4) / STAGE_W) * 100}%`;
    shade.style.top = `${((n.foot - 13) / STAGE_H) * 100}%`;
    shade.style.width = `${((n.w * 0.8) / STAGE_W) * 100}%`;
    shade.style.height = `${(20 / STAGE_H) * 100}%`;
    return [shade, el];
  }));
}
let npcAt = null;
function moveNpcs(now, look) {
  const dt = npcAt === null ? 0 : Math.min(100, now - npcAt); 
  npcAt = now;
  const who = $('say').hidden ? null : $('who').dataset.who;
  fauna?.draw(dt, look);
  for (const sp of npcSprites) sp.draw(dt, { ...look, talking: SPEAKS[sp.n.art] === who });
}


function greyNow() {
  if (s.flags.includes('bell-rung')) return 0;
  return Math.min(0.75, s.spent.length * 0.11 + (s.room === 'edge' || s.room === 'spire' ? 0.2 : 0));
}

function render() {
  const art = ROOM_ART[s.room];
  const paint = $('paint');
  const src = `./assets/rooms/${s.room}.webp`;
  if (paint.dataset.room !== s.room) {
    paint.dataset.room = s.room;
    paint.hidden = false;
    paint.onerror = () => { paint.hidden = true; };
    paint.src = src;
    life.enter(s.room, paint);
    drawNpcs();
    drawSpots();
    if (!still) paint.animate?.([{ opacity: 0 }, { opacity: 1 }], 220);
  }
  const things = `${s.room}:${s.flags.join()}`;
  if ($('props').dataset.now !== things) {
    $('props').dataset.now = things;
    $('props').replaceChildren(...drawProps(s.room, s.flags, document, STAGE_W, STAGE_H));
  }
  $('stage').style.setProperty('--tint', art.tint);
  $('roomname').textContent = art.name;
  $('stage').style.setProperty('--hush', String(greyNow()));
  playCue(cueFor('play', s.room, s.flags));
  playBed(bedFor('play', s.room, s.flags), greyNow());
  placeHero();
  drawDev();
}

function drawDev() {
  const svg = $('dev');
  if (!dev) return;
  svg.removeAttribute('hidden'); 
  const r = ROOMS_LAYOUT[s.room];
  const ns = 'http://www.w3.org/2000/svg';
  svg.replaceChildren();
  const zone = (id, p, cls) => {
    const poly = document.createElementNS(ns, 'polygon');
    poly.setAttribute('points', p.map((q) => q.join(',')).join(' '));
    poly.setAttribute('class', cls);
    const t = document.createElementNS(ns, 'text');
    const [cx, cy] = centre(p);
    t.setAttribute('x', cx);
    t.setAttribute('y', cy);
    t.textContent = id;
    svg.append(poly, t);
  };
  for (const [id, p] of Object.entries(r.hotspots)) zone(id, p, 'mb-dev-hot');
  for (const [id, p] of Object.entries(r.exits)) zone(`to ${id}`, p, 'mb-dev-exit');
  const line = document.createElementNS(ns, 'line');
  line.setAttribute('x1', r.walk.x0); line.setAttribute('x2', r.walk.x1);
  line.setAttribute('y1', r.walk.y); line.setAttribute('y2', r.walk.y);
  line.setAttribute('class', 'mb-dev-walk');
  svg.append(line);
}


function setHeld(item) {
  held = item;
  $('held').hidden = !item;
  $('held').textContent = item ? TEXT.holding.replace('{name}', ITEM_NAMES[item]) : '';
}
$('held').addEventListener('click', () => { playMenu('back'); setHeld(null); }); 

function panel(kind, title, rows, turn = false) {
  $('panel-title').textContent = title;
  $('panel-list').replaceChildren(...rows);
  if (turn) playMenu('page'); 
  else if (!panelKind) playMenu('open');
  if (!panelKind) opener = document.activeElement;
  const fresh = panelKind !== kind; 
  panelKind = kind;
  clearTimeout(panelLeave);
  $('panel').classList.remove('mb-leaving');
  $('panel').hidden = false;
  $('panel-close').hidden = kind === 'confirm'; 
  for (const id of ['title', 'play', 'end']) $(id).inert = true;
  [...rows].forEach((r, i) => r.style.setProperty('--i', String(i)));
  
  navItems()[0]?.focus({ preventScroll: true });
  if (fresh) $('panel-body').scrollTop = 0;
}
function closePanel() {
  if (!panelKind) return;
  panelKind = null;
  for (const id of ['title', 'play', 'end']) $(id).inert = false;
  $('panel').classList.add('mb-leaving');
  panelLeave = setTimeout(() => { $('panel').hidden = true; }, still ? 120 : 160);
  if (opener?.isConnected) opener.focus();
}
$('panel-close').addEventListener('click', () => { playMenu('back'); closePanel(); });

function row(label, actions, cls = '', img = null) {
  const d = document.createElement('div');
  d.className = `mb-row ${cls}`;
  if (img) {
    const pic = document.createElement('img');
    pic.className = 'mb-item-pic';
    pic.src = img;
    pic.alt = '';
    pic.width = 64;
    pic.height = 64;
    d.append(pic);
  }
  const p = document.createElement('p');
  p.textContent = label;
  d.append(p);
  for (const [text, fn] of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mb-btn';
    b.textContent = text;
    if (fn) b.addEventListener('click', fn); else b.disabled = true;
    d.append(b);
  }
  return d;
}

$('btn-hat').addEventListener('click', () => {
  if (!s.inv.length) { panel('hat', TEXT.hat, [row(TEXT.emptyHat, [])]); return; }
  panel('hat', TEXT.hat, s.inv.map((i) => row(ITEM_NAMES[i], [
    [TEXT.look, () => { closePanel(); say(`item-${i}`); }],
    [held === i ? TEXT.putBack : TEXT.useOn, () => {
      closePanel();
      if (held === i) { playMenu('back'); setHeld(null); } else { playMenu('pick'); setHeld(i); }
    }],
  ], '', itemArtUrl(i))));
});

$('btn-book').addEventListener('click', () => {
  const canRestore = s.room === 'spire' && s.flags.includes('heard-hush') && !s.flags.includes('restored');
  const rows = MEMORIES.map((m, i) => {
    const spent = s.spent.includes(m) && i >= s.restored ? true : false;
    const acts = canRestore && spent ? [[TEXT.takeBack, () => { closePanel(); doAct({ verb: 'restore', memory: m }); }]] : [];
    return row(`${i + 1}. ${spent ? TEXT.spent.replace('{name}', MEMORY_NAMES[m]) : MEMORY_NAMES[m]}`, acts, `mb-memory ${spent ? 'mb-spent' : ''}`, memoryArtUrl(m));
  });
  for (const sp of s.spells) rows.push(row(TEXT.spell.replace('{name}', SPELL_NAMES[sp]), [[TEXT.read, () => { closePanel(); say(`spell-${sp}`); }]]));
  rows.push(row(TEXT.memoriesLeft.replace('{n}', String(SPENDABLE - Math.min(SPENDABLE, s.spent.length - s.restored))), []));
  panel('book', TEXT.book, rows);
});

function showJournal(turn) {
  const goals = openGoals(s);
  panel('journal', TEXT.journal, goals.map((g) => {
    const t = hintTier[g] || 1;
    const text = LINES[hintId(g, t)]?.[0]?.text || '';
    return row(text, [[TEXT.hint, t < 3 ? () => { hintTier[g] = t + 1; showJournal(true); } : null]]);
  }), turn);
}
$('btn-journal').addEventListener('click', () => { help.asked(); showJournal(false); });


function drawMute(m) {
  const b = $('mute');
  b.textContent = m ? TEXT.soundOff : TEXT.soundOn;
  b.setAttribute('aria-pressed', String(m));
  if (m) voice.stop();
}
drawMute(loadMuted(store));
onMute(drawMute);
$('mute').addEventListener('click', () => { const m = !isMuted(); setMuted(m, store); if (!m) playMenu('tap'); });


function drawStill() { document.body.classList.toggle('mb-still', still); }
drawStill();

function showSettings(again) {
  const at = again ? navItems().indexOf(document.activeElement) : 0;
  panel('settings', TEXT.settings, [
    row(TEXT.sound, [[isMuted() ? TEXT.turnOn : TEXT.turnOff, () => { $('mute').click(); showSettings(true); }]]),
    row(TEXT.voices, [[voice.on ? TEXT.turnOff : TEXT.turnOn, () => {
      voice.set(!voice.on, store);
      playMenu('tap');
      showSettings(true);
    }]]),
    row(TEXT.motion, [[still ? TEXT.turnOn : TEXT.turnOff, () => {
      still = setStill(!still, store);
      drawStill();
      playMenu('tap');
      showSettings(true);
    }]]),
    row(TEXT.help, [[help.on ? TEXT.turnOff : TEXT.turnOn, () => {
      help.set(!help.on, store);
      drawHelp(help.now());
      playMenu('tap');
      showSettings(true);
    }]]),
    ...(screen === 'play' ? [row(TEXT.confirm, [[TEXT.startAgain, () => confirmStartOver(true)]])] : []),
  ]);
  navItems()[Math.max(0, at)]?.focus();
}
$('btn-settings').addEventListener('click', () => showSettings());


function confirmStartOver(fromSettings) {
  playMenu('tap');
  const keep = () => { playMenu('back'); if (fromSettings) showSettings(); else closePanel(); };
  confirmBack = keep;
  panel('confirm', TEXT.confirm, [row(TEXT.wipeWarning, [[TEXT.keep, keep], [TEXT.wipe, startOver]])]);
}
let confirmBack = null;

function resetStory() {
  s = newState();
  setHeld(null);
  queue.length = 0;
  $('say').hidden = true;
  voice.stop();
  for (const k of Object.keys(hintTier)) delete hintTier[k];
  if (walk) clearTimeout(walk.timer);
  walk = null;
  castAt = null;
  heroDir = 'right';
  heroX = enterX(s.room, null, HEIGHT);
}

function startOver() {
  clearSave(store);
  resetStory();
  closePanel();
  startPlay();
}


function showScreen(id) {
  screen = id;
  closeRing();
  for (const x of ['title', 'play', 'end']) $(x).hidden = x !== id;
  scrollTo(0, 0);
}

function startPlay() {
  showScreen('play');
  render();
  startTicking();
  openOnHim();
  if (s.room === 'burrow' && !s.flags.includes('have-hat') && !s.flags.includes('stool-moved')) say('look-burrow-hook');
}

function showEnd() {
  if (!cheat) clearSave(store);
  closePanel();
  showScreen('end');
  playCue(cueFor('end'));
  ending.start();
  $('again').focus();
}

function showTitle() {
  const saved = cheat ? null : loadSave(store);
  const hush = titleGrey(saved);
  $('title-picture').style.setProperty('--hush', String(hush));
  const does = { start: startPlay, continue: startPlay, startAgain: () => confirmStartOver(false), openSettings: () => showSettings() };
  $('title-menu').replaceChildren(...titleMenu(Boolean(saved)).map((k, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = i === 0 ? 'start' : `title-${k}`;
    b.className = i === 0 ? 'mb-go' : 'mb-btn';
    b.style.setProperty('--i', String(i));
    b.textContent = k === 'openSettings' ? TEXT.settings : TEXT[k];
    b.addEventListener('click', () => { if (i === 0) playMenu('open'); does[k](); });
    return b;
  }));
  showScreen('title');
  titleLife.enter('burrow', $('title-paint'));
  titleTick(hush);
  playCue(cueFor('title'));
  playBed(bedFor('title'));
}

let titleRun = 0;
function titleTick(hush) {
  const run = ++titleRun;
  const step = () => {
    if (screen !== 'title' || run !== titleRun) return;
    if (!document.hidden) {
      const now = performance.now();
      titleLife.draw(now, { hush, still });
      titleHero.draw(heroFrame({ walk: null, castAt: null, talking: false, still }, now), heroBox(TITLE_HERO_X, ROOMS_LAYOUT.burrow.walk.y, 'right'), STAGE_W, STAGE_H);
      titlePieces.draw('title', now, { hush, still }, (ctx, k) => lights.draw(ctx, k, 'title', now / 1000, { still }));
    }
    requestAnimationFrame(step);
  };
  step();
}

$('motes').replaceChildren(...MOTES.map(([x, y, sec], i) => {
  const m = document.createElement('span');
  m.className = 'mb-mote';
  m.style.cssText = `left:${x}%;top:${y}%;animation-duration:${sec}s;animation-delay:-${(i * 1.7) % sec}s`;
  return m;
}));
$('ending').textContent = TEXT.ending;
$('credits').textContent = TEXT.credits;
$('again').textContent = TEXT.title;
$('again').addEventListener('click', () => { playMenu('back'); resetStory(); showTitle(); });
if (cheat) startPlay(); else showTitle();


function navItems() {
  const boxes = panelKind ? ['panel'] : !$('ring').hidden ? ['ring'] : screen === 'play' ? ['spots', 'tools'] : [screen];
  return boxes.flatMap((id) => [...$(id).querySelectorAll('button')]).filter((b) => !b.disabled && !b.hidden);
}

function move(d) {
  document.body.classList.add('mb-keys');
  const items = navItems();
  items[stepIndex(items.length, items.indexOf(document.activeElement), d)]?.focus();
}

function back() {
  const t = backTarget({ ring: !$('ring').hidden, panel: panelKind, held: Boolean(held), screen });
  if (t === 'settings') { showSettings(); return; }
  if (t === 'confirm') { confirmBack(); return; }
  if (!t) return;
  playMenu('back');
  if (t === 'ring') closeRing();
  if (t === 'panel') closePanel();
  if (t === 'held') setHeld(null);
}


const speaking = () => screen === 'play' && !$('say').hidden && !panelKind && $('ring').hidden;

addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (ev.key === 'Tab') { document.body.classList.add('mb-keys'); return; }
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') move(1);
  else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') move(-1);
  else if (ev.key === 'Escape') back();
  else if ((ev.key === 'Enter' || ev.key === ' ') && speaking() && !document.activeElement?.closest('.studio-bar')) {
    if (!ev.repeat) next();
  } else return;
  ev.preventDefault();
});
addEventListener('pointerdown', () => document.body.classList.remove('mb-keys'));

let padBefore = null;
function pollPad() {
  const now = [...(navigator.getGamepads?.() ?? [])].find(Boolean) ?? null;
  
  const snap = now && { buttons: now.buttons.map((b) => ({ pressed: b.pressed })) };
  for (const a of padPresses(padBefore, snap)) {
    if (a === 'next') move(1);
    else if (a === 'prev') move(-1);
    else if (a === 'back') back();
    else if (a === 'settings') { if (screen !== 'end' && !panelKind) showSettings(); }
    else if (speaking()) next();
    else if (navItems().includes(document.activeElement)) document.activeElement.click();
    else move(1);
  }
  padBefore = snap;
  if (now) requestAnimationFrame(pollPad);
}
addEventListener('gamepadconnected', () => { if (!padBefore) pollPad(); });


for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (screen === 'title') { playCue(cueFor('title')); playBed(bedFor('title')); } }, { once: true });
