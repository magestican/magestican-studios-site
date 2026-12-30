


import { PHASE, createMatch, hashMatch } from '../../../web-engine/clashwell/duel/match.js';
import { CAST, FIGHTER_IDS, rivalFor } from '../../../web-engine/clashwell/duel/cast.js';
import { nextArena } from '../../../web-engine/clashwell/tour.js';
import { HASH_EVERY } from '../../../web-engine/clashwell/session.js';
import { seatOf, seatsWith, freeSeats, SEAT_OPEN } from '../../../web-engine/clashwell/wire.js';
import { ROLE, roomFromHref, watchLinkFor } from '../../../web-engine/net/watchers.js';
import { shareLinkFor } from '../../../web-engine/words/coop.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import { initAnalytics } from '../../../web-engine/visits/visits.js';
import { bootDone } from '../../shared/ui/fitScreen.js';
import { createHands } from './hands.js';
import { createDrag } from './touch.js';
import { BACK, PRIMARY, keyAction, padHeld, padPresses, padPlay, pickNext } from './menuNav.js';
import { createClock } from './clock.js';
import { createDuel } from './duel.js';
import { arenaPicks } from './arenaPicks.js';
import { createNet, canPlayTogether, fetchPeer } from './net.js';
import { forgetRoomCode } from './net.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import { STRINGS, stringsFor, fill } from './strings.js';
import { gameLang } from '../../../web-engine/i18n/gameNames.js';
import { uiSoundOn, setUiSound } from '../../../web-engine/brand/uiSound.js';
import { MUSIC_TRACKS, followSound, followTrack, musicFor } from './music.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import * as ring from './ring/ring.js';
import {
  PRIZES, PRIZE_LEVEL, SAVE_KEY, readProgress, createTally, tallyEvent, prizesFrom, nextPrize, finishMatch,
} from './progress.js';


await ring.dress();
const myFighter = () => FIGHTER_IDS[choice.fighter] ?? FIGHTER_IDS[0];
const makeMatch = (o) => createMatch({ ...o, fighters: [myFighter(), rivalFor(o.arena, myFighter())] });



const band = ring.createBand();
const ear = ring.createEar();
const ui = { play: (id) => band.play({ id }) };
const music = createTrackMusic({ game: 'clashwell', manifestUrl: ring.MUSIC_MANIFEST, trackIds: MUSIC_TRACKS });
let cuesPlayed = 0;
const hear = (cues) => { for (const cue of cues) if (band.play(cue)) cuesPlayed += 1; };

const followPlace = () => band.place(screen === 'match' && !document.hidden && uiSoundOn() ? duel?.view?.arena ?? null : null);



const requestedLang = gameLang();
const lang = STRINGS[requestedLang] ? requestedLang : 'en';
const T = ring.wordsFor(lang, stringsFor(lang));
document.documentElement.lang = lang;

if (lang !== 'en') document.title = T.docTitle;

const $ = (id) => document.getElementById(id);
const SCREENS = ['title', 'select', 'room', 'match', 'end'];
const LEVELS = ['adaptive', 'easy', 'medium', 'hard'];
const STEP_MS = 16;
const MAX_CATCH_UP = 2;

const OVER_PAUSE_MS = 3400;

const KEYBOARD = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', ArrowUp: 'cw', KeyX: 'cw', KeyZ: 'ccw', Space: 'hard',
  KeyA: 'left', KeyD: 'right', KeyS: 'soft', KeyW: 'cw',
};

let screen = 'title';
const choice = { fighter: 0, level: 'adaptive' };
const hands = createHands();
let clock = createClock();
let duel = null;
let mine = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stageRing = ring.createRing({ T, reduced });

const menus = ring.createMenus({
  T, reduced, picture: stageRing.picture, sheets: stageRing.sheets,
  pages: { title: $('title'), select: $('select'), room: $('room'), end: $('end') },
  onJab: (seat) => hear([{ id: seat ? 'taken-1' : 'jab', after: 0.2, pan: seat ? 0.4 : -0.4 }]),
});
let pause = null;
const fxSeen = {};
let lastWake = 0;
let overTimer = null;
let endNote = '';
let lastLayout = null;


const readSave = () => { try { return readProgress(localStorage.getItem(SAVE_KEY)); } catch { return readProgress(null); } };
let progress = readSave();
if (progress.fighter) choice.fighter = Math.max(0, FIGHTER_IDS.indexOf(progress.fighter));
const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch {  } };

function tourArena() {
  progress.arena = nextArena(progress.arena);
  writeSave();
  return progress.arena;
}

let tally = null;

let matchLevel = null;

let net = null;
let room = { seats: ['host', 'guest'], running: false };
let code = null;
let waitingFriend = null;
let lastHashed = 0;
const watcherStarted = new Set();
let desyncs = 0;
let hadHost = false;
let returning = false;



const isTouch = () => matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: coarse)').matches;
let touched = false;
function showPad() {
  if (touched) return;
  touched = true;
  if (screen === 'match' && mine !== null) $('pad').hidden = false;
}
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') showPad(); }, true);

function show(name) {
  const changed = name !== screen;
  screen = name;
  for (const id of SCREENS) $(id).hidden = id !== name;
  drawPoster();
  menus.open(name);
  if (changed) scrollTo(0, 0);
  
  followTrack(music, musicFor(name, duel?.view?.arena ?? null));
  followPlace();
  if (name !== 'match') {
    if (pause?.open) pause.hide();
    hands.clear();
    duel = name === 'end' ? duel : null;
  }
  
  
  const el = $(name);
  if (changed) {
    el.classList.remove('cw-enter');
    void el.offsetWidth;
    el.classList.add('cw-enter');
  }
  focusPrimary(name);
}





let navMode = false;
let padState = null;
const padHands = new Set();
function focusables() {
  if (pause?.open) return pause.buttons;
  const page = $(screen);
  if (!page) return [];
  return [...page.querySelectorAll('button, summary, input')].filter((b) => !b.disabled && b.offsetParent !== null);
}
function focusPrimary(name) {
  
  
  if (isTouch() && !navMode) return;
  const id = (PRIMARY[name] || []).find((x) => $(x) && !$(x).hidden);
  if (id) $(id).focus({ preventScroll: true });
  else if (name === 'match') document.activeElement?.blur?.();
}
function markLit(el) {
  for (const x of document.querySelectorAll('.cw-lit')) if (x !== el) x.classList.remove('cw-lit');
  if (el && navMode) el.classList.add('cw-lit');
}
function navMove(dir) {
  const list = focusables();
  if (!list.length) return;
  const from = list.indexOf(document.activeElement);
  const rects = list.map((b) => { const q = b.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; });
  const i = pickNext(rects, from, dir);
  if (i < 0) return;
  if (i !== from) {
    list[i].focus({ preventScroll: true });
    list[i].scrollIntoView?.({ block: 'nearest' });
    if (uiSoundOn()) ui.play('focus');
  }
  markLit(list[i]);
}
function navConfirm() {
  const list = focusables();
  const a = document.activeElement;
  (list.includes(a) ? a : list[0])?.click();
}
function navBack() {
  
  if (screen === 'title' && $('more').open) {
    $('more').open = false;
    $('more-label').focus({ preventScroll: true });
    if (uiSoundOn()) ui.play('back');
    return;
  }
  if (screen === 'match') { pause.toggle(); return; }
  const id = BACK[screen];
  const b = id && $(id);
  if (!b || b.hidden) return;
  b.click();
}
function pollPad(now) {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  if (!pads.length && !padState) return;
  const held = new Set();
  for (const p of pads) for (const w of padHeld(p)) held.add(w);
  const r = padPresses(padState, held, now);
  padState = pads.length ? r.state : null;
  if (screen === 'match' && !pause?.open) {
    const want = new Set(mine === null ? [] : padPlay(held));
    for (const k of want) if (!padHands.has(k)) { padHands.add(k); hands.down(k); }
    for (const k of [...padHands]) if (!want.has(k)) { padHands.delete(k); hands.up(k); }
    if (r.presses.length) navMode = true;
    if (r.presses.includes('start') || r.presses.includes('back')) navBack();
    return;
  }
  for (const k of [...padHands]) { padHands.delete(k); hands.up(k); }
  if (r.presses.length) navMode = true;
  for (const w of r.presses) {
    if (w === 'back') navBack();
    else if (w === 'confirm' || w === 'start') navConfirm();
    else if (w === 'up' || w === 'down' || w === 'left' || w === 'right') navMove(w);
  }
}

function toast(text, ms = 3000) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, ms);
}



function stage(events) {
  for (const e of events) {
    hear(ring.cuesFor(e, mine, duel.view));
    if (tally && mine !== null) for (const counted of ring.tallyEvents(e)) tallyEvent(tally, counted, mine);
    stageRing.on(e);
    fxSeen[e.type] = (fxSeen[e.type] ?? 0) + 1;
    if (e.type === 'round') onRound();
    else if (e.type === 'over') onOver(e);
  }
}

function onRound() {
  if (net?.hosting && waitingFriend) seatFriend();
}

function onOver(e) {
  clearTimeout(overTimer);
  overTimer = setTimeout(() => endMatch(e.winner), OVER_PAUSE_MS);
}

function endMatch(winner, note = '') {
  const match = duel?.view;
  clearTimeout(overTimer);
  const watching = net?.watching || mine === null;
  $('end-title').textContent = watching
    ? fill(T.winsIs, { name: labelFor(winner) })
    : (winner === mine ? T.youWin : T.youLose);
  $('end-score').textContent = match ? fill(T.score, { a: match.wins[0], b: match.wins[1] }) : '';
  endNote = note;
  $('end-note').textContent = endNote;
  $('rematch').hidden = !!watching;
  
  drawRewards(!watching && !note && tally ? finishMatch(progress, tally, { won: winner === mine, level: matchLevel }) : null);
  tally = null;
  const lost = !watching && winner !== mine;
  
  if (match) menus.set({ result: { fighters: match.fighters, winner: winner ?? 0, won: !lost, title: $('end-title').textContent, score: $('end-score').textContent } });
  hear([{ id: lost ? 'lose' : 'win' }]);
  room.running = false;
  net?.publish();
  show('end');
  
  music.duck(0.15, 1800);
}


function drawRewards(result) {
  const lines = [];
  if (result) {
    progress = result.progress;
    writeSave();
    
    if (result.prizes.length) lines.push(fill(T.newPrize, { name: '' }).trim(), ...result.prizes.map((id) => T.prizes[id]));
    if (result.newBestChain) lines.push(fill(T.newBest, { n: result.newBestChain }));
  }
  $('end-prizes').replaceChildren(...lines.map((line) => Object.assign(document.createElement('li'), { textContent: line })));
  $('end-prizes').hidden = !lines.length;
  $('end-goal').textContent = result && !result.prizes.length ? goalText() : '';
  $('end-goal').hidden = !$('end-goal').textContent;
  const help = result?.help;
  $('end-help').textContent = help ? T[help.tip] : '';
  $('end-help').hidden = !help;
  $('end-easier').hidden = !help?.easier;
  drawGoal();
}

function goalText() {
  const id = nextPrize(progress);
  if (!id) return T.allPrizes;
  return fill(T.goals[id], { n: 10 - progress.wins });
}


function drawPoster() {
  const arena = nextArena(progress.arena);
  const me = myFighter();
  const rival = rivalFor(arena, me);
  $('next-rival').hidden = false;
  $('next-rival').textContent = fill(T.nextRival, { name: CAST[rival].name });
  $('fighter-note').textContent = T.about[me];
  menus.set({ arena: screen === 'select' ? CAST[me].arena : (screen === 'end' ? progress.arena ?? arena : arena), me, rival });
}


function drawGoal() {
  drawPoster();
  $('goal').textContent = goalText();
  $('prize-count').textContent = fill(T.prizeCount, { n: prizesFrom(progress).length, total: PRIZES.length });
  const level = PRIZE_LEVEL[nextPrize(progress)];
  $('goal-fight').hidden = !level;
  if (level) $('goal-fight').textContent = fill(T.goalFight, { level: T.levels[level] });
}

function labelFor(seat) {
  if (mine === seat) return T.you;
  const who = room.seats[seat];
  if (net?.active && !SEAT_OPEN.includes(who)) return mine === null ? fill(T.player, { n: seat + 1 }) : T.rival;
  return net?.active && mine === null ? fill(T.player, { n: seat + 1 }) : T.cpu;
}



function resize() {
  const canvas = $('stage');
  const ratio = window.devicePixelRatio || 1;
  const box = canvas.getBoundingClientRect();
  const w = Math.round(box.width * ratio);
  const h = Math.round(box.height * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { width: box.width, height: box.height, ratio };
}

function paint(now = performance.now()) {
  requestAnimationFrame(paint);
  pollPad(now);
  menus.paint(performance.now());
  if (screen !== 'match' || !duel) return;
  const size = resize();
  const ctx = $('stage').getContext('2d');
  ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
  const pads = isTouch() || touched || size.width < 700;
  const made = stageRing.layoutFor(size, mine, pads);
  if (made.width !== lastLayout?.width || made.height !== lastLayout?.height || $('pad').hidden === !!made.buttons) {
    ring.placeButtons($('pad'), made);
    $('pad').hidden = !made.buttons;
    pause.place(made.pause);
  }
  lastLayout = made;
  stageRing.paint(ctx, size, duel.view, { mine });
}

function wake() {
  const now = performance.now();
  const passed = now - lastWake;
  lastWake = now;
  if (screen !== 'match' || !duel) return;
  if (pause?.open && !net) return; 
  let ticks = clock.advance(passed);
  if (net?.active) ticks += Math.min(MAX_CATCH_UP, duel.behind);
  for (let i = 0; i < ticks; i += 1) {
    const keys = hands.tick();
    const events = duel.tick(keys);
    if (events.length) stage(events);
    if (!duel) return;
    stageRing.tick(duel.view);
    hear(ear.tick({ view: duel.view, keys, mine, stage: stageRing.director.state }));
    afterTick();
  }
}

function afterTick() {
  if (!net?.hosting) return;
  const tick = duel.confirmedTick - (duel.confirmedTick % HASH_EVERY);
  if (tick > lastHashed) {
    const hash = duel.hashAt(tick);
    if (hash !== null) net.sendHash(tick, hash);
    lastHashed = tick;
  }
}



function enterMatch(next, seat) {
  duel = next;
  mine = seat;
  stageRing.reset();
  ear.reset();
  lastLayout = null;
  clock = createClock();
  lastWake = performance.now();
  lastHashed = 0;
  clearTimeout(overTimer);
  const watching = seat === null;
  $('pad').hidden = watching || !(isTouch() || touched);
  $('cheer').hidden = !watching;
  $('match-watch').hidden = !watching;
  show('match');
  
  hear([{ id: 'ready' }]);
}

function startSolo(state = null, level = choice.level) {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const match = makeMatch({ seed, arena: tourArena() });
  if (state) ring.applyCheat(match, state);
  enterMatch(createDuel({
    match, local: [0, 1], human: 0, cpus: { 1: { level, seed: seed ^ 0x5bd1 } },
  }), 0);
  
  tally = state ? null : createTally();
  matchLevel = level;
}

const keySender = (seat, upTo, frames) => net?.sendKeys(seat, upTo, frames);


function hostStart(match = null) {
  const friend = !SEAT_OPEN.includes(room.seats[1]);
  const seed = Math.floor(Math.random() * 2 ** 31);
  const start = match ?? makeMatch({ seed, arena: tourArena() });
  room.running = true;
  enterMatch(createDuel({
    match: start,
    local: friend ? [0] : [0, 1],
    human: 0,
    cpus: friend ? {} : { 1: { level: choice.level, seed: seed ^ 0x5bd1 } },
    send: keySender,
  }), 0);
  
  if (!match) tally = createTally();
  matchLevel = friend ? null : choice.level;
  net.publish();
  net.sendStart(start, room.seats);
  watcherStarted.clear();
  for (const id of net.peers()) if (net.isWatcher(id)) watcherStarted.add(id);
}


function seatFriend() {
  room.seats = seatsWith(room.seats, waitingFriend);
  waitingFriend = null;
  hostStart(duel.confirmed);
}

function guestStart({ snapshot, seats }) {
  room.seats = seats;
  room.running = true;
  const seat = net.watching ? -1 : seatOf(seats, net.id);
  const playing = seat >= 0;
  enterMatch(createDuel({ match: snapshot, local: playing ? [seat] : [], human: playing ? seat : null, send: playing ? keySender : null }), playing ? seat : null);
  
  
  if (!playing) tally = null;
  else if (snapshot.tick === 0) tally = createTally();
  matchLevel = null;
  $('match-watch').textContent = T.watching;
}



function makeNet() {
  net = createNet({
    snapshot: () => ({ seats: room.seats, running: room.running }),
    onMatch: (message) => {
      room.seats = message.seats;
      hadHost = true;
      
      if (returning && screen === 'match' && !message.running) show('room');
      returning = false;
      
      
      
      if (net?.watching && screen === 'match' && message.running === false && SEAT_OPEN.includes(message.seats[1])) endMatch(0, T.playerLeft);
      drawRoom();
    },
    onStart: guestStart,
    onKeys: ({ seat, upTo, frames }) => duel?.receive(seat, upTo, frames),
    onHash: ({ tick, hash }) => {
      if (duel?.check(tick, hash) !== 'differs') return;
      desyncs += 1;
      net.wantSync();
    },
    onSync: (snapshot) => duel?.adopt(snapshot),
    onWantSync: (from) => { if (duel) net.sendSync(from, duel.confirmed); },
    onCheer: () => { if (screen === 'match') stageRing.cheer(); },
    onProposal: (action) => { if (action.kind === 'rematch' && screen === 'end') hostStart(); },
    onPeers: (peers, me) => {
      if (net?.hosting && me && room.seats[0] === 'host') room.seats = [me, room.seats[1]];
      if (net?.hosting && duel && room.running) {
        for (const id of peers) {
          if (!net.isWatcher(id) || watcherStarted.has(id)) continue;
          watcherStarted.add(id);
          sendLate(id);
        }
      }
      if (!net?.hosting && hadHost && !peers.length) hostGone();
      if (screen === 'room') drawRoom();
      $('match-watch').textContent = net?.watching ? T.watching : fill(T.watchers, { n: net?.watchers ?? 0 });
      if (net?.hosting && screen === 'match') $('match-watch').hidden = !net.watchers;
    },
    onArrival: (id) => {
      hear([{ id: 'friend' }]);
      if (!room.running) {
        room.seats = seatsWith(room.seats, id);
        return;
      }
      
      waitingFriend = id;
      sendLate(id);
    },
    onUnseat: (id) => {
      if (waitingFriend === id) waitingFriend = null;
      room.seats = freeSeats(room.seats, [id]);
    },
    
    onBack: (id) => { if (duel && room.running) sendLate(id); },
    onGone: (id) => {
      watcherStarted.delete(id);
      if (waitingFriend === id) waitingFriend = null;
      if (!net?.hosting || !room.seats.includes(id)) return;
      room.seats = freeSeats(room.seats, [id]);
      if (screen === 'match') endMatch(0, T.rivalLeft);
      else net.publish();
      if (screen === 'room') drawRoom();
    },
    onStatus: (kind) => {
      if (kind === 'failed' && hadHost) hostGone();
      else if (kind === 'failed') {
        toast(T.badCode, 4000);
        leaveRoom();
      }
      if (kind === 'away') toast(T.connecting, 15000);
      if (kind === 'back') { returning = true; $('toast').hidden = true; }
      if (kind === 'host' && net?.hosting && hadHost) hostGone();
      if (screen === 'room') drawRoom();
    },
  });
  return net;
}


function sendLate(id) {
  const snapshot = duel.confirmed;
  net.sendStart(snapshot, room.seats, id);
  for (const seat of [0, 1]) net.sendKeys(seat, duel.seatKnown(seat), duel.outgoing(seat, snapshot.tick));
}

function hostGone() {
  if (!net) return;
  hadHost = false;
  toast(T.hostLeft, 4000);
  leaveRoom();
}

function leaveRoom() {
  net?.leave();
  net = null;
  code = null;
  room = { seats: ['host', 'guest'], running: false };
  waitingFriend = null;
  watcherStarted.clear();
  hadHost = false;
  returning = false;
  show('title');
}

function drawRoom() {
  if (!net) return;
  if (net.hosting) code = net.id ?? code;
  $('room-code').textContent = code ?? '-';
  const friend = !SEAT_OPEN.includes(room.seats[1]);
  const hosting = net.hosting;
  $('host-links').hidden = !hosting;
  $('start-room').hidden = !hosting;
  $('start-room').textContent = friend ? T.startRoom : T.startCpu;
  $('room-status').textContent = hosting ? (friend ? T.roomReady : T.roomWait) : (net.peers().length ? T.guestWait : T.connecting);
  $('watchers').hidden = !net.watchers;
  $('watchers').textContent = fill(T.watchers, { n: net.watchers });
}


let asking = false;
async function mayOpenRoom() {
  if (asking) return false;
  asking = true;
  const can = await canPlayTogether();
  asking = false;
  if (!can) toast(T.noRooms, 4000);
  return can && screen === 'title';
}

async function createRoom() {
  if (!await mayOpenRoom()) return;
  makeNet().host();
  show('room');
  drawRoom();
}

async function joinRoom(typed, { watch = false } = {}) {
  if (!await mayOpenRoom()) return;
  const result = makeNet().join(typed, { watch });
  if (result.error) {
    net = null;
    toast(T.badCode, 4000);
    return;
  }
  code = typed;
  show('room');
  drawRoom();
}


async function invite(link, text = null) {
  const res = await shareLink({ link, gameName: 'Clashwell', code, text });
  if (res?.via === 'clipboard') toast(T.copied, 1500);
  else if (res?.via === 'manual') toast(res.url, 6000);
}



function fillStatic() {
  const text = {
    pitch: T.pitch, 'play-now': T.playNow, 'more-label': T.more, 'pick-fighter': T.selectH, 'friend-h': T.friendH, 'create-room': T.createRoom, 'join-btn': T.join, 'how-h': T.howH,
    'keys-line': T.keysLine, 'keys-drop': T.keysDrop, 'touch-line': T.touchLine, 'touch-drop': T.touchDrop, 'pad-turn': T.keyTurn, 'pad-drop': T.keySoft, 'select-h': T.selectH, 'level-h': T.levelH, fight: T.fight,
    'select-back': T.back, 'room-h': T.roomH, 'copy-link': T.share, 'watch-link': T.watchLink, 'leave-room': T.leave,
    cheer: T.cheer, quit: T.quit, rematch: T.rematch, 'to-title': T.title, 'end-easier': T.tryAdaptive,
  };
  for (const [id, value] of Object.entries(text)) $(id).textContent = value;
  
  $('pick-arena-h').textContent = T.pickArenaH;
  $('arena-picks').replaceChildren(...arenaPicks(T).map((pick) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', id: `arena-pick-${pick.id}` });
    const img = Object.assign(document.createElement('img'), { src: ring.placeUrl(pick.id), alt: '', width: 96, height: 56, decoding: 'async' });
    b.append(img, Object.assign(document.createElement('span'), { textContent: pick.name }));
    b.addEventListener('click', () => { progress.arena = pick.save; writeSave(); startSolo(); });
    return b;
  }));
  $('join-code').placeholder = T.joinHint;
  $('stage').setAttribute('aria-label', T.stageLabel);
  $('how-list').replaceChildren(...T.howLines.map((line) => Object.assign(document.createElement('li'), { textContent: line })));
}

function drawSound() {
  const on = uiSoundOn();
  for (const id of ['sound', 'sound-title']) $(id).textContent = on ? T.soundOn : T.soundOff;
}

function drawSelect() {
  const pick = (container, items, isOn, onPick) => {
    $(container).replaceChildren(...items.map(([value, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-pressed', String(isOn(value)));
      if (container === 'fighters') {
        const id = FIGHTER_IDS[value];
        b.prepend(ring.portrait(id, stageRing.sheets[id]));
        b.dataset.cue = `pick-${id}`;
      }
      
      
      b.addEventListener('click', () => {
        onPick(value);
        const at = [...$(container).children].indexOf(b);
        drawSelect();
        $(container).children[at]?.focus({ preventScroll: true });
      });
      return b;
    }));
  };
  pick('fighters', FIGHTER_IDS.map((id, i) => [i, CAST[id].name]), (v) => v === choice.fighter, (v) => {
    choice.fighter = v;
    progress.fighter = FIGHTER_IDS[v];
    writeSave();
    drawPoster();
    menus.again();
  });
  pick('levels', LEVELS.map((l) => [l, T.levels[l]]), (v) => v === choice.level, (v) => { choice.level = v; });
}

function wire() {
  
  
  $('play-now').addEventListener('click', () => startSolo());
  $('pick-fighter').addEventListener('click', () => { drawSelect(); show('select'); });
  $('fight').addEventListener('click', () => startSolo());
  $('select-back').addEventListener('click', () => show('title'));
  
  
  
  $('more').addEventListener('toggle', () => {
    if (!$('more').open) return;
    $('more').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    fetchPeer();
  });
  $('create-room').addEventListener('click', createRoom);
  $('join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = $('join-code').value.trim();
    if (typed) joinRoom(typed);
  });
  
  
  newCodeButton($('copy-link'), {
    lang,
    onReset: () => { forgetRoomCode(); leaveRoom(); createRoom(); },
  }).show(true);
  $('copy-link').addEventListener('click', () => invite(shareLinkFor(location.href, net?.id)));
  $('watch-link').addEventListener('click', () => invite(watchLinkFor(location.href, net?.id), T.watchInvite));
  $('leave-room').addEventListener('click', leaveRoom);
  $('start-room').addEventListener('click', () => hostStart());
  $('cheer').addEventListener('click', () => net?.cheer());
  $('quit').addEventListener('click', () => { if (net) leaveRoom(); else show('title'); });
  pause = ring.createPause({ host: $('match'), T, soundText: () => (uiSoundOn() ? T.soundOn : T.soundOff), onSound: () => $('sound').click(), onQuit: () => $('quit').click(), onStop: (stopped) => hear([{ id: stopped ? 'pause' : 'carry-on' }]) });
  $('rematch').addEventListener('click', () => {
    if (net?.active && !net.hosting) net.propose({ kind: 'rematch' });
    else if (net?.active) hostStart();
    else startSolo(null, matchLevel ?? choice.level);
  });
  $('goal-fight').addEventListener('click', () => startSolo(null, PRIZE_LEVEL[nextPrize(progress)] ?? choice.level));
  $('end-easier').addEventListener('click', () => { choice.level = 'adaptive'; startSolo(); });
  $('to-title').addEventListener('click', () => { if (net) leaveRoom(); else show('title'); });

  
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (!b || e.target.closest('#pad')) return;
    const cue = ring.menuCue(b);
    if (cue) ui.play(cue);
  });
  addEventListener('pointerdown', () => followSound(music, uiSoundOn()), { once: true });
  document.addEventListener('visibilitychange', followPlace);
  
  for (const id of ['sound', 'sound-title']) {
    $(id).addEventListener('click', () => { setUiSound(!uiSoundOn()); drawSound(); followSound(music, uiSoundOn()); followPlace(); });
  }
  drawSound();

  addEventListener('keydown', (e) => {
    if (screen === 'match' && !(pause?.open && e.code !== 'Escape')) {
      if (e.code === 'Escape') { e.preventDefault(); navMode = true; navBack(); return; }
      const key = KEYBOARD[e.code];
      if (!key) return;
      e.preventDefault();
      hands.down(key);
      return;
    }
    
    
    const act = keyAction(e.code);
    if (!act || act === 'confirm' || e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof HTMLInputElement;
    if (typing && e.code !== 'Escape') return;
    e.preventDefault();
    navMode = true;
    if (act === 'back') navBack();
    else navMove(act);
  });
  document.addEventListener('focusin', (e) => markLit(e.target.closest?.('button, summary, input') || null));
  addEventListener('pointerdown', () => { navMode = false; markLit(null); }, true);
  addEventListener('keyup', (e) => { const key = KEYBOARD[e.code]; if (key) hands.up(key); });
  addEventListener('blur', () => hands.clear());
  for (const button of $('pad').querySelectorAll('button')) {
    const key = button.dataset.key;
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); button.setPointerCapture?.(e.pointerId); hands.down(key); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(end, () => hands.up(key));
  }
  
  
  
  
  const drag = createDrag({
    press: (key) => hands.press(key),
    hold: (key, on) => (on ? hands.down(key) : hands.up(key)),
    cellPx: () => lastLayout?.wells[mine ?? 0]?.cell ?? 24,
  });
  const stage = $('stage');
  const steering = (e) => screen === 'match' && mine !== null;
  stage.addEventListener('contextmenu', (e) => { if (steering(e)) e.preventDefault(); });
  stage.addEventListener('pointerdown', (e) => {
    if (!steering(e)) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    
    if (e.pointerType === 'touch') showPad();
    
    try { stage.setPointerCapture?.(e.pointerId); } catch {  }
    drag.down(e.pointerId, e.clientX, e.clientY, e.timeStamp, { tap: e.button === 2 ? 'ccw' : 'cw' });
  });
  stage.addEventListener('pointermove', (e) => { if (steering(e)) drag.move(e.pointerId, e.clientX, e.clientY); });
  stage.addEventListener('pointerup', (e) => { if (steering(e)) drag.up(e.pointerId, e.timeStamp); });
  stage.addEventListener('pointercancel', () => drag.cancel());
}

initAnalytics({ page: 'clashwell' });
fillStatic();
drawGoal();
wire();
show('title');
drawSelect();
bootDone();

requestAnimationFrame(() => { if (screen === 'title') focusPrimary('title'); });

const params = new URLSearchParams(location.search);
const linkRoom = roomFromHref(location.href);
if (linkRoom) {
  joinRoom(linkRoom.code, { watch: linkRoom.role === ROLE.WATCH });
} else if (ring.CHEATS.includes(params.get('state'))) {
  if (LEVELS.includes(params.get('level'))) choice.level = params.get('level');
  startSolo(params.get('state'));
} else if (params.has('solo')) {
  startSolo();
}


lastWake = performance.now();
setInterval(wake, STEP_MS);
requestAnimationFrame(paint);


globalThis.clashwell = Object.freeze({
  screen: () => screen,
  view: () => (duel ? structuredClone(duel.view) : null),
  mine: () => mine,
  confirmedTick: () => duel?.confirmedTick ?? null,
  hash: () => (duel ? hashMatch(duel.confirmed) : null),
  room: () => ({ seats: [...room.seats], hosting: !!net?.hosting, id: net?.id ?? null, code, watchers: net?.watchers ?? 0 }),
  phase: () => duel?.view.phase ?? null,
  
  desyncs: () => desyncs,
  
  cuesPlayed: () => cuesPlayed,
  
  progress: () => structuredClone(progress),
  counting: () => !!tally,
  
  fxSeen: () => ({ ...fxSeen }),
  
  ring: () => structuredClone(stageRing.director.state),
  PHASE,
});
