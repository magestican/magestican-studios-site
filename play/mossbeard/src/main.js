

import { newState, act, exitsFrom } from './state.js';
import { HAND, MEMORIES, SPENDABLE, WORLD_SFX } from './world.js';
import { ROOMS_LAYOUT, ROOM_ART, NPCS, npcSrc, paintingOf, STAGE_W, STAGE_H, MIST, hitTest, centre, viewX, REVEAL } from './rooms.js';
import { LINES } from './lines.js';
import { journalPages, hintId, liveTiers, openGoals, goalRoom, wayTo, FULL_TIER, deeds } from './journal.js';
import { itemArtUrl, memoryArtUrl } from './items.js';
import { parseCheat, isDev } from './cheats.js';
import { loadSave, writeSave, clearSave } from './save.js';
import { playSfx, pickExt, playMenu, isMuted, setMuted, loadMuted, onMute } from './sfx.js';
import { playCue, cueFor, duckMusic, musicNow } from './music.js';
import { createSoundReturn } from '../../shared/audio/soundReturn.js';
import { Voice, VOICED, loadVoices } from './voice.js';
import { Help, loadHelp, FULL_MS } from './help.js';
import { playBed, bedsNow, bedFor, ENV_TRIM, EnvSfx, fetchBuffer } from './ambience.js';
import { TEXT } from './menuText.js';
import { mapOf, mapLabels, mapBox, MEDAL_R } from './mapPage.js';
import { titleMenu, titleGrey, backTarget, stepIndex, targetsInOrder, spotName, padPresses, loadStill, setStill, MOTES, ringPlace } from './menus.js';
import { NpcSprite, SPEAKS } from './npcs.js';
import { CROSSING_VOLUME, Fauna, crossingHeard, soundAt } from './creatures.js';
import { PROPS, drawProps, drawEffects, seenBy, waterBox, swimBox } from './props.js';
import { drawCues } from './exitCues.js';
import { markOf, markHit, figureBox, keepInView } from './wayMarks.js';
import { greyOf } from './hush.js';
import { NOTE_ART, FLIGHT, noteSrc, newNotes, flightFrames } from './noteFlight.js';
import { MOTTO, readsMotto, mottoCard } from './motto.js';
import { HeroSprite, heroFrame, heroBox, camTarget, camStep, glanceAim, glanceSpan, unionSpan, HEIGHT, bowMs, beatsBetween, hatOnMs, wearsHood, tookHat } from './hero.js';
import { staffLight, flameAt } from './staffLight.js';
import { spellFx, spellFrame, FX_S, RELEASE_S, LAND_S, SPELL_SFX } from './spells.js';
import { bowsTo, loadGreeted, greet, forgetGreeted } from './bow.js';
import { blendVars, flipVar } from './blend.js';
import { airAt } from './depth.js';
import { WALKS, atPoint, where, nearest, route, along, spotFor, exitFor, entry, raftAfter, coversAt, coverClip } from './walks.js';
import { raftPlace, stepAsideRaft, slideCrosses } from './raft.js';
import { RoomLife, Pieces, answerOf } from './life.js';
import { Lights } from './lights.js';
import { Ending, journeyRows } from './ending.js';
import { Prologue, PAGES } from './story.js';
import { Warmer } from './warm.js';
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
  scissors: 'Silver scissors', button: "Jackdaw's button", root: 'Root note', iron: 'Iron note', night: 'Night note', name: 'My name' };
const MEMORY_NAMES = { pie: 'The taste of plum pie', snow: 'My first snowfall', hat: 'The day I got my hat',
  lullaby: "Mother's lullaby", laugh: "Burdock's laugh", name: 'My name' };
const SPELL_NAMES = { glim: 'Glim', grow: 'Grow', mend: 'Mend' };

let s = cheat || loadSave(store) || newState();
let held = null; 
let here = entry(s.room, null).into; 
let heroDir = 'right';
let walk = null; 
let raftAt = null; 
let castAt = null;


let spell = null;
let heroAt = null;
let arriveUntil = 0;

let bowAt = null;
let bowHeard = 0;
let greeted = loadGreeted(store);
const BOW_SFX = {}; 
let hatOnAt = null; 
const stopBow = () => { bowAt = null; hatOnAt = null; };
const sprite = new HeroSprite($('hero'), document);
const titleHero = new HeroSprite($('title-hero'), document); 
const TITLE_HERO_Y = 500;
const TITLE_HERO_X = 560; 
const life = new RoomLife($('life'));
const titleLife = new RoomLife($('title-life'));
const pieces = new Pieces($('pieces'), () => document.createElement('img'), document);
const spellLayer = new Pieces($('spell'), () => document.createElement('img'), document); 
const titlePieces = new Pieces($('title-lights'), () => document.createElement('img'), document);
const lights = new Lights(document);
const hintTier = {};



const fuller = new Set();
const guided = new Set();
const queue = [];
let screen = 'title'; 
let panelKind = null; 
let panelLeave = 0;
const ROOM_NAME_MS = 2000; 
let nameLeave = 0;
let opener = null; 
let still = loadStill(store, globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const lineText = (id) => LINES[id]?.[0]?.text ?? '';
const ending = new Ending($, document, { isStill: () => still, isOn: () => screen === 'end', playBed: (room) => playBed(bedFor('play', room)),
  say: endSay, finale: endFinale, text: lineText });

const prologue = new Prologue($, document, { text: lineText, say: introSay, playBed: (room) => playBed(bedFor('play', room)),
  isStill: () => still, isOn: () => screen === 'intro' });


const voice = new Voice({ on: loadVoices(store), isMuted, duck: duckMusic });

const env = new EnvSfx({ context: () => voice.ctx, load: fetchBuffer, isMuted, element: playSfx, ext: pickExt });

function say(id) {
  const ex = LINES[id];
  if (!ex) return;
  ex.forEach((l, i) => queue.push({ ...l, id, n: i + 1 }));
  
  for (const l of queue) if (VOICED.has(l.who)) voice.prefetch(l.id, l.n);
  if ($('say').hidden) next();
}

function next() {
  const l = queue.shift();
  if (!l) { $('say').hidden = true; voice.stop(); endGlance(); return; }
  $('who').textContent = NAMES[l.who] || '';
  $('who').dataset.who = l.who;
  $('words').textContent = l.text;
  $('say').hidden = false;
  showSpeaker(l.who);
  if (VOICED.has(l.who)) voice.play(l.id, l.n);
  else voice.stop();
}

function showSpeaker(who) {
  const other = who === 'hush' && s.room === 'spire' ? MIST['spire:hush'] : (NPCS[s.room] ?? []).find((n) => SPEAKS[n.art] === who);
  if (!other) return;
  aim = (other.x + herePos().x) / 2;
  cam ??= $('view').scrollLeft || 0;
}
$('say').addEventListener('click', () => { stopBow(); next(); });


const help = new Help(loadHelp(store));

if (cheat && new URLSearchParams(search).get('stuck') === '1') help.stuckFor(FULL_MS, s);
let helpShown = '';
function drawHelp({ step, note }) {
  const key = `${step}:${note}`;
  if (key === helpShown) return;
  helpShown = key;
  $('helpnote').hidden = !note;
  if (note) $('helpnote').textContent = note > 2 ? TEXT.helpFuller : note > 1 ? TEXT.helpLights : TEXT.helpJournal;
  $('btn-journal').classList.toggle('mb-tool-lit', note > 0);
  $('spots').classList.toggle('mb-spots-lit', step > 1);
}



function doAct(a) {
  const had = s.inv.length;
  const held = [...s.inv];
  const was = s;
  const r = act(s, a);
  stopBow(); 
  const bowTo = bowsTo(was, a, r, greeted);
  if (bowTo) {
    bowAt = performance.now();
    bowHeard = -1;
    greeted = greet(cheat ? undefined : store, greeted, was.room, bowTo);
  }
  const before = s.room;
  s = r.state;
  if (tookHat(was.flags, s.flags)) hatOnAt = performance.now();
  if (s.room !== before) comeIn(before);
  if (!r.ok) help.refused();
  
  
  if (r.sfx) { if (a.verb === 'cast') setTimeout(() => playSfx(r.sfx), LAND_S * 1000); else playSfx(r.sfx); }
  else if (!r.ok) playMenu('nothing'); 
  if (s.inv.length > had) playMenu('found');
  if (r.spentMemory) playMenu('spend');
  if (a.verb === 'restore' && r.ok) playMenu('restore');
  if (a.verb === 'cast') {
    castAt = performance.now();
    if (SPELL_SFX[a.spell]) playSfx(SPELL_SFX[a.spell], Math.random, 0.7); 
    const zone = ROOMS_LAYOUT[s.room].hotspots[a.target];
    if (zone) wake(...centre(zone));
    const fx = spellFx(a, r);
    if (fx && zone) { spell = { ...fx, zone, room: s.room, at: castAt }; arriveUntil = castAt + 400; }
  }
  if (r.line) say(r.line);
  if (r.spentMemory) say(`spent-${r.spentMemory}`);
  if (r.ok && !cheat) writeSave(store, s);
  render();
  for (const n of newNotes(held, s.inv)) flyNote(n, a.target);
  if (readsMotto(was.notes, s.notes)) showMotto();
  if (r.ended) setTimeout(showEnd, 2600);
}



let spellShown = false;
function drawSpell(now) {
  const t = spell ? (now - spell.at) / 1000 : Infinity;
  if (t > FX_S || spell?.room !== s.room || still || !heroAt) {
    if (t > FX_S || spell?.room !== s.room) spell = null;
    if (spellShown) { spellLayer.paintSpell(null); spellShown = false; } 
    return;
  }
  spellShown = true;
  const [px, py] = flameAt('cast', Math.round(RELEASE_S * 16));
  const fx = heroAt.left + ((heroAt.flip ? 100 - px : px) / 100) * heroAt.w;
  const fy = heroAt.top + (py / 100) * heroAt.h;
  spellLayer.paintSpell(spellFrame(spell.spell, [fx, fy], spell.zone, t, spell.took));
}


function propKeys() {
  return new Set([...($('props').children ?? []), ...($('props-front').children ?? [])].map((el) => el.getAttribute('src') || el.className));
}
function spellMade(before) {
  if (performance.now() > arriveUntil || still) return;
  for (const el of [...($('props').children ?? []), ...($('props-front').children ?? [])]) {
    if (!before.has(el.getAttribute('src') || el.className)) el.classList.add('mb-prop-arrive');
  }
}


function showMotto() {
  const { card, end } = mottoCard(document);
  $('stage').append(card);
  setTimeout(end, MOTTO.ms);
}


function flyNote(item, target) {
  const zone = ROOMS_LAYOUT[s.room].hotspots[target];
  if (!zone) return;
  const img = document.createElement('img');
  img.alt = '';
  img.src = noteSrc(NOTE_ART[item]);
  img.className = 'mb-note-fly';
  img.style.width = `${(FLIGHT.w / STAGE_W) * 100}%`;
  const st = $('stage').getBoundingClientRect();
  const bag = $('btn-hat').getBoundingClientRect();
  const bx = ((bag.left + bag.width / 2 - st.left) / st.width) * 100;
  const by = ((bag.top + bag.height / 2 - st.top) / st.height) * 100;
  const [x, y] = centre(zone);
  const { frames, total } = flightFrames(x, y, bx, by, STAGE_W, STAGE_H);
  $('flights').append(img);
  if (still || !img.animate) { Object.assign(img.style, frames[1]); setTimeout(() => img.remove(), 1600); return; }
  img.animate(frames, { duration: total, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => img.remove(), () => img.remove());
}


function walkToSpot(target, then) {
  const [cx] = centre(ROOMS_LAYOUT[s.room].hotspots[target]);
  walkTo(spotFor(s.room, target, placeNow(), s.flags), () => {
    const { x } = herePos();
    if (Math.abs(cx - x) > 20) heroDir = cx < x ? 'left' : 'right';
    placeHero();
    then();
  });
}

function herePos() { return where(s.room, here); }
function stepNow() { return walk ? along(s.room, walk.path, performance.now() - walk.at) : null; }
function placeNow() { return stepNow()?.place ?? here; }

function walkTo(to, then) {
  const from = placeNow();
  const path = route(s.room, from, to, s.flags);
  if (walk) { clearTimeout(walk.timer); leaveRaft(); }
  here = path ? to : from;
  aim = null;
  
  walk = { path: { legs: [], steps: 0, ms: 0, ...path, ...(still && { ms: 0 }) }, at: performance.now(), then };
  walk.timer = setTimeout(arrive, walk.path.ms);
  cam ??= $('view').scrollLeft || 0;
  placeHero();
}

function arrive() {
  if (!walk) return;
  const { then, timer, path } = walk;
  clearTimeout(timer);
  heroDir = along(s.room, path, Infinity)?.dir ?? heroDir;
  raftAt = raftAfter(s.room, path, Infinity) ?? raftAt;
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
  const before = s.room;
  const first = !s.seen.includes(to);
  doAct({ verb: 'go', to });
  if (s.room === before) return;
  
  
  
  const way = entry(s.room, before, s.flags, !first);
  walkTo(way.into, first ? reveal : way.again ? regard : undefined);
  openOnHim();
}


function regard() {
  if (!REVEAL[s.room]) return;
  glanceAt(REVEAL[s.room]);
  glancing = false;
}


const REVEAL_MS = 3000;
function reveal() {
  if (!REVEAL[s.room]) return;
  glanceAt(REVEAL[s.room], true);
  const mine = aim;
  setTimeout(() => { if (glancing && aim === mine && $('say').hidden) endGlance(); }, REVEAL_MS);
}


function comeIn(before) {
  here = entry(s.room, before, s.flags).at;
  raftAt = s.room === 'mire' && before === 'hall' ? here : null;
  heroDir = herePos().x < STAGE_W / 2 ? 'right' : 'left';
}


function stagePoint(ev) {
  const b = $('stage').getBoundingClientRect();
  return { x: ((ev.clientX - b.left) / b.width) * STAGE_W, y: ((ev.clientY - b.top) / b.height) * STAGE_H, px: b.width };
}

$('stage').addEventListener('click', (ev) => {
  closeRing();
  stopBow(); 
  if (!$('say').hidden) { next(); return; }
  if (hurry()) return;
  const p = stagePoint(ev);
  wake(p.x, p.y);
  
  const hit = hitTest(s.room, p.x, p.y, (22 * STAGE_W) / p.px) ?? way(markHit(s.room, p.x, p.y));
  if (!hit) { walkTo(nearest(s.room, p.x, p.y, s.flags)); return; }
  const poly = hit.kind === 'exit' ? ROOMS_LAYOUT[s.room].exits[hit.id] : ROOMS_LAYOUT[s.room].hotspots[hit.id];
  const [cx] = centre(poly);
  touch(hit.kind, hit.id, cx, { x: ev.clientX, y: ev.clientY });
});


let answeredAt = -Infinity;
function wake(x, y) {
  const now = performance.now();
  const sound = now - answeredAt > 350 ? soundAt(s.room, x, y) ?? answerOf(s.room, x, y, WORLD_SFX) : null;
  if (sound) { answeredAt = now; env.play(sound, 0.4 * ENV_TRIM); } 
  if (still) return; 
  life.touch(x, y, now);
  pieces.touch(s.room, x, y, now);
  fauna?.touch(x, y);
}


function touch(kind, id, cx, at) {
  if (hurry()) return;
  if (kind === 'exit') { walkTo(exitFor(s.room, id, s.flags), () => go(id)); return; }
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
  
  ring.append(ringButton(TEXT[HAND[s.room][target]], () => {
    walkToSpot(target, () => doAct({ verb: 'use', target }));
  }));
  
  
  if (s.flags.includes('have-hat') && s.spells.length) {
    ring.append(ringStep(TEXT.castSpell, () => {
      ring.replaceChildren(...s.spells.map((sp) => ringButton(SPELL_NAMES[sp], () => walkToSpot(target, () => doAct({ verb: 'cast', target, spell: sp })))),
        ringStep(TEXT.back, () => { const from = ringFrom; openRing(target, at); ringFrom = from; }));
      placeRing(at);
    }));
  }
  placeRing(at);
}

function ringStep(label, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mb-verb mb-verb-step';
  b.textContent = label;
  b.addEventListener('click', (ev) => { ev.stopPropagation(); playMenu('tap'); fn(); });
  return b;
}
function placeRing(at) {
  const ring = $('ring');
  ring.hidden = false;
  
  
  const p = ringPlace(at.x, at.y, ring.offsetWidth, ring.offsetHeight, innerWidth, innerHeight);
  ring.style.left = `${p.left}px`;
  ring.style.top = `${p.top}px`;
  ring.querySelector('button').focus();
}
let ringFrom = null;
function closeRing() {
  if ($('ring').hidden) return;
  $('ring').hidden = true;
  if (ringFrom?.isConnected) ringFrom.focus();
}

const way = (to) => (to ? { kind: 'exit', id: to } : null);

const shutWays = () => exitsFrom(s).filter((e) => !e.open).map((e) => e.to);


let shownGuide = null;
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
    if (kind === 'exit') {
      
      
      
      b.classList.add('mb-spot-exit');
      
      const m = markOf(s.room, id);
      b.dataset.dir = m.dir;
      b.dataset.kind = m.kind;
      b.classList.toggle('mb-exit-shut', shutWays().includes(id));
      b.dataset.to = id;
      if (id === shownGuide) b.classList.add('mb-exit-guided'); 
      const tag = document.createElement('span');
      tag.classList.add('mb-exit-tag');
      tag.textContent = ROOM_ART[id].name.replace(/^The /, ''); 
      tag.dataset.align = m.align;
      tag.style.left = `${((m.x - x0) / (Math.max(...xs) - x0)) * 100}%`;
      tag.style.top = `${((m.y - y0) / (Math.max(...ys) - y0)) * 100}%`;
      Object.assign(tag.dataset, { x: m.x, y: m.y, x0, y0, xspan: Math.max(...xs) - x0, span: Math.max(...ys) - y0 }); 
      b.append(tag);
    }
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
  const step = stepNow();
  if (bowAt != null) {
    const into = now - bowAt;
    if (!still) for (const beat of beatsBetween(bowHeard, into)) if (BOW_SFX[beat]) playSfx(BOW_SFX[beat]);
    bowHeard = into;
    if (step || into >= bowMs()) stopBow(); 
  }
  if (hatOnAt != null && (step || now - hatOnAt >= hatOnMs())) hatOnAt = null;
  const a = { step, castAt, bowAt, hatOnAt, hood: wearsHood(s.flags), talking: !$('say').hidden && $('who').dataset.who === 'mossbeard', still };
  const at = step ?? herePos();
  if (step?.dir) heroDir = step.dir;
  const box = heroBox(at.x, at.y, heroDir, at.k);
  heroAt = box;
  sprite.draw(heroFrame(a, now), box, STAGE_W, STAGE_H, staffLight(s), airAt(s.room, at.k)); 
  $('hero').style.setProperty('--flip', flipVar(box.flip)); 
  
  $('hero-behind').style.zIndex = String(Math.round(at.y));
  const clip = coverClip(coversAt(s.room, at.y), STAGE_W, STAGE_H);
  if (clip !== clipNow) { clipNow = clip; $('hero-behind').style.clipPath = clip; }
  drawRaft();
  dodgeNames(at);
}
let clipNow = null;





let dodgedAt = '';
function dodgeNames(at) {
  const tags = [...$('spots').querySelectorAll('.mb-exit-tag')];
  const stage = $('stage').clientHeight;
  const v = $('view');
  const scroll = Math.round(v.scrollLeft || 0);
  const key = `${s.room}:${Math.round(at.x)}:${Math.round(at.y)}:${stage}:${tags.length}:${scroll}:${v.clientWidth}`;
  if (!tags.length || !stage || key === dodgedAt) return;
  dodgedAt = key;
  const unit = stage / STAGE_H; 
  const boxes = tags.map((t) => {
    const w = t.offsetWidth / unit;
    const h = t.offsetHeight / unit;
    const x = Number(t.dataset.x);
    const l = t.dataset.align === 'start' ? x : t.dataset.align === 'end' ? x - w : x - w / 2;
    return [l, Number(t.dataset.y) - h / 2, l + w, Number(t.dataset.y) + h / 2];
  });
  
  const wide = v.scrollWidth > v.clientWidth;
  const left = wide ? scroll / unit : 0;
  const right = wide ? (scroll + v.clientWidth) / unit : STAGE_W;
  const inView = keepInView(boxes, tags.map((t) => Number(t.dataset.x)), left, right, 12 / unit);
  const kept = boxes.map(([l, t, r, b], i) => [l + inView[i], t, r + inView[i], b]);
  
  
  const place = s.room === 'mire' ? raft?.place : null;
  const to = stepAsideRaft(kept, figureBox(at.x, at.y, at.k, HEIGHT), place, 12 / unit, undefined, undefined, left + 12 / unit, right - 12 / unit);
  tags.forEach((t, i) => {
    const { x, x0, xspan, y0, span } = t.dataset;
    
    const [l, top, r, b] = kept[i];
    const box = [l + to[i][0], to[i][1] - (b - top) / 2, r + to[i][0], to[i][1] + (b - top) / 2];
    if (slideCrosses(t.mbBox, box, place)) {
      t.classList.add('mb-tag-snap');
      requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove('mb-tag-snap')));
    }
    t.mbBox = box;
    t.style.left = `${((Number(x) + inView[i] + to[i][0] - Number(x0)) / Number(xspan)) * 100}%`;
    t.style.top = `${((to[i][1] - Number(y0)) / Number(span)) * 100}%`;
  });
}


function leaveRaft() {
  const step = stepNow();
  raftAt = step?.ride ? step.place : raftAfter(s.room, walk.path, step?.gone ?? 0) ?? raftAt;
}
let raft = null; 
function drawRaft() {
  if (!raft) return;
  if (walk) leaveRaft();
  const p = where('mire', raftAt ?? atPoint('raft'));
  const { n, el } = raft;
  
  const b = raftPlace(p, n, WALKS.mire.pts.raft);
  raft.place = b; 
  Object.assign(el.style, {
    left: `${(b.left / STAGE_W) * 100}%`,
    top: `${(b.top / STAGE_H) * 100}%`,
    width: `${(b.w / STAGE_W) * 100}%`,
    height: `${(b.h / STAGE_H) * 100}%`,
    zIndex: String(Math.round(p.y) - 1), 
  });
  if (!raft.ring) return; 
  const [l, t, w, h] = waterBox(b.left + b.w / 2, b.foot, b.w, b.h);
  Object.assign(raft.ring.style, {
    left: `${(l / STAGE_W) * 100}%`, top: `${(t / STAGE_H) * 100}%`, width: `${(w / STAGE_W) * 100}%`, height: `${(h / STAGE_H) * 100}%`,
    zIndex: String(Math.round(p.y) - 2),
  });
}



let aim = null; 
let cam = null; 
function follow() {
  const v = $('view');
  if (cam === null || !(v.scrollWidth > v.clientWidth)) return;
  const step = stepNow();
  const to = camTarget(step ? viewX(s.room, step.x) : aim ?? viewX(s.room, herePos().x), STAGE_W, v.scrollWidth, v.clientWidth);
  cam = still ? to : camStep(cam, to);
  v.scrollLeft = cam;
  if (cam === to && !walk) cam = null;
}

function openOnHim() {
  aim = null;
  const v = $('view');
  cam = camTarget(viewX(s.room, herePos().x), STAGE_W, v.scrollWidth || 0, v.clientWidth || 0);
}


let glancing = false;
function glanceAt(target, all = false) {
  
  
  const boxes = [target].flat().map((t) => { const xs = ROOMS_LAYOUT[s.room].hotspots[t].map((q) => q[0]); return [Math.min(...xs), Math.max(...xs)]; });
  const v = $('view');
  const p = herePos();
  const half = (HEIGHT * p.k * 0.65) / 2;
  const seen = v.scrollWidth > 0 ? (v.clientWidth / v.scrollWidth) * STAGE_W : STAGE_W;
  const him = [viewX(s.room, p.x) - half, viewX(s.room, p.x) + half];
  const pad = (12 / (v.scrollWidth || STAGE_W)) * STAGE_W;
  aim = glanceAim(all ? unionSpan(boxes) : glanceSpan(boxes, him, seen, pad), him, seen, pad);
  glancing = true;
  cam ??= $('view').scrollLeft || 0;
}
function endGlance() {
  if (!glancing) return;
  glancing = false;
  aim = null;
  cam ??= $('view').scrollLeft || 0;
}
$('view').addEventListener('touchmove', () => { cam = null; }, { passive: true });
$('view').addEventListener('wheel', () => { cam = null; }, { passive: true });


const PLAYED_KEY = 'mossbeard-played';
let played = (() => { try { return Number(store?.getItem(PLAYED_KEY)) || 0; } catch { return 0; } })();
let playedAt = 0;
let playedSaved = 0;
function countPlayed(now) {
  if (playedAt && now - playedAt < 1000) played += now - playedAt; 
  playedAt = now;
  if (!cheat && played - playedSaved > 10000) { playedSaved = played; try { store?.setItem(PLAYED_KEY, String(Math.round(played))); } catch {  } }
}
function forgetPlayed() { played = 0; playedSaved = 0; playedAt = 0; try { store?.removeItem(PLAYED_KEY); } catch {  } }

let ticking = false;
function tick() {
  if (screen !== 'play') { ticking = false; playedAt = 0; return; }
  placeHero();
  follow();
  if (!document.hidden) {
    const now = performance.now();
    countPlayed(now);
    const look = { hush: greyNow(), still, flags: s.flags };
    
    const v = $('view');
    life.draw(now, look, v.scrollWidth > v.clientWidth ? [v.scrollLeft / v.scrollWidth, (v.scrollLeft + v.clientWidth) / v.scrollWidth] : null);
    const saying = $('say').hidden ? null : $('who').dataset.who;
    const lit = { ...look, taps: life.tapsAt(now), speaking: saying === 'hush', gone: s.flags.includes('restored') };
    pieces.draw(s.room, now, look, (ctx, k) => lights.draw(ctx, k, s.room, now / 1000, lit));
    moveNpcs(now, look);
    drawSpell(now);
    drawHelp(help.tick(now, s, !panelKind && $('say').hidden && $('ring').hidden && !walk));
    if (help.full()) for (const g of openGoals(s)) fuller.add(g);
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
    el.style.zIndex = String(Math.round(n.foot));
    
    if (n.swim) { 
      const ring = document.createElement('div');
      ring.className = 'mb-prop-water';
      ring.style.zIndex = String(Math.round(n.foot) - 1);
      const [l, t, w, h] = swimBox(n.x, n.foot, n.w, n.h);
      Object.assign(ring.style, { left: `${(l / STAGE_W) * 100}%`, top: `${(t / STAGE_H) * 100}%`, width: `${(w / STAGE_W) * 100}%`, height: `${(h / STAGE_H) * 100}%` });
      return [ring, el];
    }
    if (n.fade || n.foot < 200) return [el]; 
    const shade = document.createElement('div');
    shade.style.zIndex = String(Math.round(n.foot));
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
  const crossing = fauna?.draw(dt, look);
  if (crossing && crossingHeard({ still, page: Boolean(panelKind) || !$('ring').hidden, speech: who !== null, hidden: document.hidden })) env.play(crossing, CROSSING_VOLUME);
  for (const sp of npcSprites) sp.draw(dt, { ...look, talking: SPEAKS[sp.n.art] === who });
}


function greyNow() {
  return greyOf(s); 
}



const warmer = new Warmer(() => new Image());
let warmedAll = false;

function render() {
  const art = ROOM_ART[s.room];
  const paint = $('paint');
  const src = `./assets/rooms/${paintingOf(s.room)}.webp`;
  if (paint.dataset.room !== s.room) {
    paint.dataset.room = s.room;
    warmer.enter(s.room);
    if (!warmedAll) {
      warmedAll = true;
      const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 1500));
      idle(() => warmer.all());
    }
    paint.hidden = false;
    paint.onerror = () => { paint.hidden = true; };
    paint.src = src;
    life.enter(s.room, paint);
    for (const [k, v] of Object.entries(blendVars(s.room))) $('stage').style.setProperty(k, v); 
    drawNpcs();
    shownGuide = guideTo();
    drawSpots();
    if (!still) paint.animate?.([{ opacity: 0 }, { opacity: 1 }], 220);
    
    $('roomname').classList.remove('mb-roomname-gone');
    clearTimeout(nameLeave);
    nameLeave = setTimeout(() => $('roomname').classList.add('mb-roomname-gone'), ROOM_NAME_MS);
  }
  const seen = seenBy(s); 
  if (guideTo() !== shownGuide) { shownGuide = guideTo(); drawSpots(); }
  const shut = shutWays();
  if ($('spots').dataset.shut !== `${s.room}:${shut.join()}`) { $('spots').dataset.shut = `${s.room}:${shut.join()}`; drawSpots(); }
  const things = `${s.room}:${seen.join()}:${shownGuide}:${shut.join()}`; 
  if ($('props').dataset.now !== things) {
    $('props').dataset.now = things;
    const before = propKeys();
    
    $('props').replaceChildren(...drawCues(s.room, document, STAGE_W, STAGE_H, shownGuide, shutWays()), ...drawProps(s.room, seen, document, STAGE_W, STAGE_H), ...drawEffects(s.room, seen, document, STAGE_W, STAGE_H));
    $('props-front').replaceChildren(...drawProps(s.room, seen, document, STAGE_W, STAGE_H, true));
    spellMade(before);
    const img = $('props').querySelector?.('.mb-prop-float');
    raft = img ? { el: img, n: PROPS.mire.find((p) => p.float), ring: $('props').querySelector('.mb-prop-water') } : null;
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
  const { pts, ways, covers } = WALKS[s.room];
  for (const c of covers) zone('cover', c.poly, 'mb-dev-hot');
  for (const [a, b] of ways) {
    const line = document.createElementNS(ns, 'line');
    for (const [k, v] of Object.entries({ x1: pts[a][0], y1: pts[a][1], x2: pts[b][0], y2: pts[b][1] })) line.setAttribute(k, v);
    line.setAttribute('class', 'mb-dev-walk');
    svg.append(line);
  }
}


function setHeld(item) {
  held = item;
  $('held').hidden = !item;
  $('held').textContent = item ? TEXT.holding.replace('{name}', ITEM_NAMES[item]) : '';
}
$('held').addEventListener('click', () => { playMenu('back'); setHeld(null); }); 

function panel(kind, title, rows, turn = false) {
  closeRing(); 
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
  for (const id of ['title', 'intro', 'play', 'end']) $(id).inert = true;
  [...rows].forEach((r, i) => r.style.setProperty('--i', String(i)));
  
  navItems()[0]?.focus({ preventScroll: true });
  if (fresh) $('panel-list').scrollTop = 0; 
}
function closePanel() {
  if (!panelKind) return;
  panelKind = null;
  for (const id of ['title', 'intro', 'play', 'end']) $(id).inert = false;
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
  for (const words of [].concat(label)) { 
    const p = document.createElement('p');
    p.textContent = words;
    d.append(p);
  }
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





const SVG = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, ...kids) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  e.append(...kids);
  return e;
}
function mapRow() {
  const m = mapOf(s);
  const at = Object.fromEntries(m.places.map((p) => [p.id, p]));
  const here = m.places.find((p) => p.here);
  const labels = mapLabels();
  const box = mapBox();
  const root = svg('svg', { viewBox: `0 0 ${box.w} ${box.h}`, class: 'mb-map', role: 'img',
    'aria-label': `${TEXT.mapLabel}. ${TEXT.mapHere.replace('{name}', ROOM_ART[here.id].name)}` });
  
  
  const cuts = Object.fromEntries(Object.values(labels).filter((l) => l.under).map((l) => [l.under, l.box]));
  for (const r of m.roads) {
    const line = svg('line', { x1: at[r.a].px, y1: at[r.a].py, x2: at[r.b].px, y2: at[r.b].py, class: `mb-map-road ${r.open ? '' : 'mb-map-shut'}`, 'data-road': `${r.a}-${r.b}` });
    const cut = cuts[`${r.a}-${r.b}`];
    if (cut) {
      const id = `mb-map-cut-${r.a}-${r.b}`;
      root.append(svg('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: box.w, height: box.h },
        svg('rect', { x: 0, y: 0, width: box.w, height: box.h, fill: '#fff' }),
        svg('rect', { x: cut.x0 - 3, y: cut.y0 - 3, width: cut.x1 - cut.x0 + 6, height: cut.y1 - cut.y0 + 6, fill: '#000' })));
      line.setAttribute('mask', `url(#${id})`);
    }
    root.append(line);
  }
  for (const p of m.places) {
    const g = svg('g', { class: `mb-map-place ${p.been ? 'mb-map-been' : ''} ${p.here ? 'mb-map-here' : ''} ${p.todo ? 'mb-map-todo' : ''}`, 'data-place': p.id });
    g.append(svg('circle', { cx: p.px, cy: p.py, r: MEDAL_R, class: 'mb-map-disc' }));
    if (p.been) {
      g.append(svg('clipPath', { id: `mb-map-clip-${p.id}` }, svg('circle', { cx: p.px, cy: p.py, r: MEDAL_R - 2 })));
      g.append(svg('image', { href: `./assets/rooms/${paintingOf(p.id)}.webp`, x: p.px - MEDAL_R * 1.78, y: p.py - MEDAL_R, width: MEDAL_R * 3.56, height: MEDAL_R * 2,
        preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#mb-map-clip-${p.id})` }));
    }
    g.append(svg('circle', { cx: p.px, cy: p.py, r: MEDAL_R, class: 'mb-map-rim' }));
    if (p.here) g.append(svg('circle', { cx: p.px, cy: p.py, r: MEDAL_R + 5, class: 'mb-map-ring' }));
    if (p.todo) g.append(svg('path', { d: `M${p.px + MEDAL_R - 6} ${p.py - MEDAL_R - 5} l7 9 l-7 9 l-7 -9 z`, class: 'mb-map-mark' }));
    
    const label = labels[p.id];
    
    const name = svg('text', { x: label.x, y: label.y, class: 'mb-map-name', style: `text-anchor: ${label.anchor}` });
    label.lines.forEach((line, i) => { const t = svg('tspan', { x: label.x, dy: i ? 16 : 0 }); t.textContent = line; name.append(t); });
    g.append(name);
    root.append(g);
  }
  const d = document.createElement('div');
  d.className = 'mb-row mb-row-map';
  const key = document.createElement('p');
  key.className = 'mb-map-key';
  key.textContent = TEXT.mapKey;
  d.append(root, key);
  return d;
}

function showJournal(turn) {
  
  
  const { here, other, unseen } = journalPages(s);
  const hintRow = (g) => {
    
    
    const live = liveTiers(s, g, fuller.has(g));
    const t = Math.min(hintTier[g] || 1, live.length);
    if (live.slice(0, t).includes(FULL_TIER)) guided.add(g);
    const texts = live.slice(0, t).map((n) => LINES[hintId(g, n)]?.[0]?.text || '');
    
    const more = () => { hintTier[g] = t + 1; showJournal(true); voice.play(hintId(g, live[t]), 1); };
    return row(texts, [[TEXT.hint, t < live.length ? more : null]], 'mb-row-hint');
  };
  
  const rows = [...(here.length ? here.map(hintRow) : [row(TEXT.nothingHere, [], 'mb-row-quiet')]), mapRow()];
  if (other.length || unseen.length) rows.push(row(TEXT.otherPlaces, [], 'mb-row-head'), ...other.map(hintRow));
  if (unseen.length) {
    const names = unseen.map((r) => ROOM_ART[r].name);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
    rows.push(row(TEXT.notBeen.replace('{places}', list), [], 'mb-row-quiet'));
  }
  
  const done = deeds(s).map((k) => TEXT[k]).filter(Boolean);
  if (done.length) rows.push(row(TEXT.deeds, [], 'mb-row-head'), ...done.map((t) => row(t, [], 'mb-row-quiet')));
  panel('journal', TEXT.journal, rows, turn);
  render();
}

function guideTo() {
  const open = openGoals(s);
  for (const g of guided) {
    if (!open.includes(g)) continue;
    const to = wayTo(s.room, goalRoom(s, g), ROOMS_LAYOUT);
    if (to) return to;
  }
  return null;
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
    row(TEXT.sound, [[isMuted() ? TEXT.turnOn : TEXT.turnOff, () => { $('mute').click(); showSettings(true); }]], 'mb-row-switch'),
    row(TEXT.voices, [[voice.on ? TEXT.turnOff : TEXT.turnOn, () => {
      voice.set(!voice.on, store);
      playMenu('tap');
      showSettings(true);
    }]], 'mb-row-switch'),
    row(TEXT.motion, [[still ? TEXT.turnOn : TEXT.turnOff, () => {
      still = setStill(!still, store);
      drawStill();
      playMenu('tap');
      showSettings(true);
    }]], 'mb-row-switch'),
    row(TEXT.help, [[help.on ? TEXT.turnOff : TEXT.turnOn, () => {
      help.set(!help.on, store);
      drawHelp(help.now());
      playMenu('tap');
      showSettings(true);
    }]], 'mb-row-switch'),
    ...(screen === 'play' ? [row(TEXT.confirm, [[TEXT.startAgain, () => confirmStartOver(true)]], 'mb-row-switch')] : []),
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
  fuller.clear();
  guided.clear();
  if (walk) clearTimeout(walk.timer);
  walk = null;
  castAt = null;
  spell = null;
  stopBow();
  heroDir = 'right';
  raftAt = null;
  here = entry(s.room, null).into;
}

function startOver() {
  clearSave(store);
  forgetPlayed();
  resetStory();
  forgetGreeted(store); 
  greeted = [];
  closePanel();
  playIntro();
}


function playIntro(then = startPlay) {
  showScreen('intro');
  playCue(cueFor('title'));
  for (const p of PAGES) voice.prefetch(`${p.line}`, 1);
  prologue.start(() => { voice.stop(); $('intro-words').textContent = ''; then(); });
  $('intro-skip').focus({ preventScroll: true });
}
function introSay(id) {
  const w = $('intro-words');
  w.textContent = lineText(id);
  w.style.animation = 'none';
  void w.offsetWidth; 
  w.style.animation = '';
  voice.play(id, 1);
}


function endSay(id) {
  const ex = id && LINES[id]?.[0];
  $('end-page').classList.toggle('mb-quiet', !ex);
  if (!ex) return;
  $('end-who').textContent = NAMES[ex.who] || '';
  $('end-words').textContent = ex.text;
  if (VOICED.has(ex.who)) voice.play(id, 1);
}
let rollRun = 0;
function endFinale() {
  $('end-page').classList.remove('mb-quiet');
  $('end-page').dataset.phase = 'fin';
  $('again-play').focus({ preventScroll: true });
  const roll = $('roll');
  roll.scrollTop = 0;
  if (still) return;
  
  const run = ++rollRun;
  let y = 0;
  let before = performance.now() + 2500; 
  const step = (now) => {
    if (run !== rollRun || screen !== 'end') return;
    if (now > before) { y += (now - before) * 0.028; roll.scrollTop = y; }
    before = Math.max(before, now);
    if (y < roll.scrollHeight - roll.clientHeight) requestAnimationFrame(step);
  };
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) roll.addEventListener(e, () => { rollRun++; }, { once: true });
  requestAnimationFrame(step);
}
function drawJourney() {
  $('journey').replaceChildren(...journeyRows(s, played, TEXT).map(({ text, cls }) => {
    const li = document.createElement('li');
    li.textContent = text;
    if (cls) li.className = cls;
    return li;
  }));
}
function drawCredits() {
  const el = (tag, text, cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const cast = ['mossbeard', 'hush', 'burdock', 'thistledown', 'grimbold', 'gulp', 'queen'];
  $('credits').replaceChildren(
    el('h3', 'Lullabough'), el('p', TEXT.crStudio),
    el('h3', TEXT.voicesHead), ...cast.flatMap((w) => [el('p', NAMES[w], 'mb-roll-name'), el('p', TEXT.voicedBy)]),
    el('h3', TEXT.makersHead), ...['crArt', 'crMotion', 'crSound', 'crWords', 'crDesign'].map((k) => el('p', TEXT[k])),
    el('p', TEXT.thanks, 'mb-roll-thanks'));
}


function showScreen(id) {
  screen = id;
  closeRing();
  for (const x of ['title', 'intro', 'play', 'end']) $(x).hidden = x !== id;
  scrollTo(0, 0);
}

function startPlay() {
  showScreen('play');
  render();
  startTicking();
  openOnHim();
  if (s.room === 'burrow' && !s.flags.includes('have-hat') && !s.flags.includes('stool-moved')) { say('look-burrow-hook'); glanceAt(['hook', 'stool']); }
}

function showEnd() {
  drawJourney(); 
  if (!cheat) { clearSave(store); forgetGreeted(store); greeted = []; forgetPlayed(); }
  closePanel();
  showScreen('end');
  $('end-page').dataset.phase = 'sweep';
  $('end-page').classList.add('mb-quiet');
  const finale = playCue(cueFor('end'));
  
  finale?.addEventListener?.('ended', () => { if (screen === 'end') playCue(cueFor('title')); }, { once: true });
  ending.start();
  $('end-skip').focus({ preventScroll: true });
}

function showTitle() {
  const saved = cheat ? null : loadSave(store);
  const hush = titleGrey(saved);
  $('title-picture').style.setProperty('--hush', String(hush));
  const does = { start: () => playIntro(), continue: startPlay, prologue: () => playIntro(), startAgain: () => confirmStartOver(false), openSettings: () => showSettings() };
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
  titleLife.enter('burrow-outside', $('title-paint')); 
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
      titleHero.draw(heroFrame({ step: null, castAt: null, talking: false, still }, now), heroBox(TITLE_HERO_X, TITLE_HERO_Y, 'right'), STAGE_W, STAGE_H);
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
$('end-title').textContent = TEXT.theEnd;
drawCredits();
$('again').textContent = TEXT.title;
$('again').addEventListener('click', () => { playMenu('back'); resetStory(); showTitle(); });
$('again-play').textContent = TEXT.playAgain;
$('again-play').addEventListener('click', () => { playMenu('open'); resetStory(); playIntro(); });
$('intro-skip').textContent = TEXT.skip;
$('end-skip').textContent = TEXT.skip;
$('end-skip').addEventListener('click', (ev) => { ev.stopPropagation(); playMenu('page'); voice.stop(); ending.skip(); });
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
  if (screen === 'intro' && !panelKind) { prologue.finish(); return; }
  if (screen === 'end' && !panelKind && $('end-page').dataset.phase === 'sweep') { voice.stop(); ending.skip(); return; }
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
  } else if ((ev.key === 'Enter' || ev.key === ' ') && screen === 'intro' && document.activeElement?.id !== 'intro-skip') {
    if (!ev.repeat) prologue.turn();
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



for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(e, () => voice.unlock(), { capture: true, passive: true });

createSoundReturn({ contexts: () => (voice.ctx ? [voice.ctx] : []), elements: () => [...musicNow(), ...bedsNow()] }).install();


for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (screen === 'title') { playCue(cueFor('title')); playBed(bedFor('title')); } }, { once: true });
