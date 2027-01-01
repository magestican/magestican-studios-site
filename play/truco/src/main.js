


















import {
  createMatch, act, nextHand, rematch, viewFor, viewForPeer, actorId, seatOf, isBot, botLevel, seatsWith, myNumbers, echoView,
} from '../../../web-engine/truco/trucoMatch.js';
import { legalActions, actor, team, power, TRUCO_CALLS, half } from '../../../web-engine/truco/trucoRules.js';
import { chooseAction, LEVELS, seededRng } from '../../../web-engine/truco/trucoBot.js';
import { loadAtlas, makeCard } from '../../../web-engine/cards/cardArt.js';
import { sortHand } from '../../../web-engine/cards/cards.js';
import { applyGameName, gameLang, localGameName } from '../../../web-engine/i18n/gameNames.js';
import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { startVersionChecker } from '../../../web-engine/updater/versionChecker.js';
import {
  showsTitle, navKey, stepFocus, STEP, handStep, boardStep, clampCursor, padHeld, padPresses, PAD_KEY,
  MENU_CUES, MENU_GAINS, MENU_TAKES, menuCue, TITLE_OUT_MS, RESULT_AFTER_MS,
} from './menuNav.js';
import { reportMatch } from '../../../web-engine/progress/report.js';
import { CARDS, deviceId } from '../../../web-engine/progress/peerCards.js';
import { twoSeatMatch, createReportGate } from '../../../web-engine/progress/matchArgs.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import { shareLinkFor } from '../../../web-engine/words/coop.js';
import { ROLE, roomFromHref, watchLinkFor, watchingLabel } from '../../../web-engine/net/watchers.js';
import { roomPresence } from '../../shared/net/roomPresence.js';
import { createTrackMusic, trackKey } from '../../shared/audio/trackMusic.js';
import { createSongPlayer } from './songPlayer.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createVoices, sitter, spoken } from './voices.js';
import { createPeople, actsFor, leanFor } from './people.js';
import { wireTrackButton } from '../../shared/ui/trackButton.js';
import { fitScreen, bootDone, afterBoot } from '../../shared/ui/fitScreen.js';
import { wireMusicButton } from '../../shared/ui/musicButton.js';
import { PACE, flyCard, rectOf, wait } from '../../shared/ui/cardFlight.js';
import { mountLevelChip } from '../../../web-engine/progress/levelChip.js';
import { countPlay } from '../../../web-engine/stats/firebaseLeaderboard.js';
import { stringsFor, fill, cardName } from './strings.js';
import {
  progressWords, nextGoal, goalFill, prizeLines, earnedPrizes, PRIZES, newPrizes, recordAfter, helpLines, cleanRecord, trucoHandWon,
} from './progress.js';
import { createNet, canPlayTogether } from './net.js';
import { forgetRoomCode } from './net.js';
import { openingSettings, nameFor, USUAL } from './settings.js';
import { startRoom } from './roomLife.js';
import { createRoomSound } from './roomSound.js';
import { guideStep, GUIDE_WORDS, openGuide, flipGuide, learned, guideAfterWin } from './guide.js';
import { keep, revive } from './kept.js';
import { EXERCISES, NEEDED, pose, reply, his, takeBack, goodAnswers, openDone, withDone } from './training.js';
import { ANSWER, createTableSound, tableKey, touchEvents } from './tableSound.js';
import { playFile, stopFile, preloadFiles, readyEarly, uiSoundOn } from '../../../web-engine/brand/uiSound.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';

const GAME_ID = 'truco';



const SETTINGS_KEY = 'trucowise-settings-v2';

const RECORD_KEY = 'trucowise-record-v1';
const GUIDE_KEY = 'trucowise-guide-v1';   
const KEPT_KEY = 'trucowise-kept-v1';     
const TRAIN_KEY = 'trucowise-training-v1'; 
const SOLO = 'you';
const HOST = 'host';      


const BOT_MS = PACE.think;
const NEXT_MS = 2800;     
const DECK_URL = '../shared/cards/spanish40/deck.json';

const lang = gameLang();




const MUSIC_NAMES = { main: 'Séptimo Piso', local: 'No Digas Gracias', bonus: 'La Luz Prendida', uy: 'Mar de Río' };
const music = createTrackMusic({
  game: 'truco', lang, homeLang: 'es', trackIds: ['main', 'local', 'bonus', 'uy'], level: 0.5,
  createPlayer: (o) => createSongPlayer(o),
  manifestUrl: new URL('../assets/music/music.json', import.meta.url),
});



const table = createTableSound({ play: playFile, stop: stopFile, preload: preloadFiles, early: readyEarly, base: new URL('../assets/sfx/', import.meta.url) });
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES, MENU_TAKES, Math.random, MENU_GAINS);
ui.urls.tap.forEach((u) => readyEarly(u)); 

const voices = createVoices(new URL('../assets/voice/', import.meta.url), { playFile, preloadFiles, stopFile, readyEarly }, { duck: () => music.duck(0.45, 900) });

let cursor = 0;
const T = stringsFor(lang);
applyGameName(GAME_ID);
initAnalytics({ page: GAME_ID });
startVersionChecker({ versionUrl: './version.json', label: 'A new version of Trucowise is available.' });

const $ = (id) => document.getElementById(id);
const statusEl = $('status');
const flashEl = $('flash');
const handEl = $('hand');
const actionsEl = $('actions');
const mineEl = $('mine');
const scoreEl = $('score');
const nextEl = $('next-hand');
const bazasEl = $('bazas');
const mainEl = $('play');

const titleEl = $('title');
const boardsEl = $('boards');
let usedKeys = false;
const keysUsed = () => { usedKeys = true; document.documentElement.classList.add('keys'); }; 
let boardId = null;            
let boardBack = [];            
let boardReturn = null;        
let heldPlay = [];

const roomSound = createRoomSound({
  play: playFile, stop: stopFile, preload: preloadFiles, on: uiSoundOn, still: () => boardId !== null, base: new URL('../assets/room-sound/', import.meta.url),
});
for (const e of ['click', 'keydown']) addEventListener(e, () => roomSound.start(), { once: true, capture: true });
const bar = startRoom(document.querySelector('.tr-room-pic'), { still: () => boardId !== null, onBus: () => roomSound.bus() });


const fit = fitScreen({
  last: () => [$('seat')],
  apply: (s) => { fitScale = s; draw(); },
  min: 0.4,
});


document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
for (const el of document.querySelectorAll('[data-t]')) {
  const v = T[el.dataset.t];
  if (v) el.textContent = v;
}
for (const el of document.querySelectorAll('[data-t-ph]')) {
  const v = T[el.dataset.tPh];
  if (v) { el.placeholder = v; el.setAttribute('aria-label', v); }
}

const longLabel = (el, n = 13) => el.classList.toggle('long', el.textContent.trim().length > n);

function fitWord(el, least = 12) {
  el.style.fontSize = '';
  if (!el.getClientRects().length) return;
  const cs = getComputedStyle(el);
  const room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const range = document.createRange();
  range.selectNodeContents(el);
  const wide = range.getBoundingClientRect().width;
  if (room > 0 && wide > room) el.style.fontSize = `${Math.max(least, Math.floor(parseFloat(cs.fontSize) * (room / wide) * 2) / 2)}px`;
}

function fitLines(el, least = 14) {
  el.style.fontSize = '';
  for (let px = parseFloat(getComputedStyle(el).fontSize); px > least && el.scrollHeight > el.clientHeight + 1; px -= 1) el.style.fontSize = `${px - 1}px`;
}
function fitWords() {
  for (const el of document.querySelectorAll('.tr-actions .tr-sign, .tr-calls > .tr-sign, .tr-title .tr-sign, .tr-board .tr-sign')) fitWord(el);
  fitWord(statusEl);
}
document.fonts?.ready.then(fitWords);
addEventListener('resize', fitWords);
for (const b of document.querySelectorAll('.tr-choices .tr-sign')) longLabel(b, b.parentElement.childElementCount > 2 ? 7 : 10);
$('menu-btn').setAttribute('aria-label', T.menu);
$('rules-link').href = T.rules;
handEl.setAttribute('aria-label', T.handLabel);
$('table').setAttribute('aria-label', T.tableLabel);
const LOCAL_NAME = localGameName(GAME_ID, lang);
const gameName = () => nameFor(LOCAL_NAME, settings.variant);
let nameShown = LOCAL_NAME;

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {  } };
const params = new URLSearchParams(location.search);

const { settings, fresh: houseRules } = openingSettings({
  params, saved: load(SETTINGS_KEY, null), v1: load('trucowise-settings-v1', null), levels: LEVELS,
});


const persist = () => save(SETTINGS_KEY, { size: settings.size, level: settings.level, target: settings.target, flor: settings.flor, variant: settings.variant });

const seedParam = params.get('seed');
let seedCounter = Number(seedParam) || 0;
function freshSeed() {
  if (seedParam !== null) { seedCounter += 1; return seedCounter; }
  try { return crypto.getRandomValues(new Uint32Array(1))[0] || 1; } catch { return (Math.random() * 2 ** 32) >>> 0 || 1; }
}
const handParam = (params.get('hand') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const muestraParam = params.get('muestra');
let cheatDeal = false;   


const PW = progressWords(lang, T);
let record = cleanRecord(load(RECORD_KEY, null));
let guide = openGuide(load(GUIDE_KEY, null), record);
let train = null;        
let trained = openDone(load(TRAIN_KEY, null));
let guideShown = null;   
let prizeLine = '';
let trucoThisGame = false;


let match = null;   
let view = null;    
let atlas = null;
let net = null;
let botTimer = null;
let nextTimer = null;
let waitingAnswer = false;   



let confirmedView = null;
let echoTimer = null;
const ECHO_TIMEOUT_MS = 8000;
let lastFlash = '';
let finishedRound = -1;
let gameRound = 0;
let queuedArrivals = [];

const room = { active: false, me: null, peers: [], code: null, watching: false };



const presence = roomPresence({
  game: 'truco',
  net: () => net,
  players: () => new Set([room.me, ...room.peers].filter(Boolean)).size || 1,
  ids: () => [room.me, ...room.peers].filter(Boolean),
});
const reportGate = createReportGate();
let startedAt = Date.now();
const botRngs = new Map();

const isGuest = () => settings.mode === 'room' && room.active && net && !net.hosting;
const myId = () => (settings.mode === 'room' ? (room.me ?? HOST) : SOLO);
const mySeat = () => (view ? view.you : (match ? seatOf(match, myId()) : 0));





const watcher = () => settings.mode === 'room' && room.active
  && (room.watching || (isGuest() && !!view && view.you < 0));

const viewSeat = () => (view && view.you >= 0 ? view.you : 0);

function botSeats(size, level, first) {
  const seats = [first];
  for (let s = 1; s < size; s++) seats.push(`bot:${level}#${s}`);
  return seats;
}

function botRng(id) {
  if (!botRngs.has(id)) botRngs.set(id, seedParam !== null ? seededRng((Number(seedParam) || 1) * 97 + botRngs.size + 1) : Math.random);
  return botRngs.get(id);
}


function begin(m, { truco = false } = {}) {
  table.hush(); voices.hush();
  match = m;
  gameRound += 1;
  reportGate.begin(match.seats);
  startedAt = Date.now();
  prizeLine = '';
  trucoThisGame = truco;
  voices.ready(match.game.opts.players);
  refresh();
  if (freshMatch(m)) dealSound();
}

function newMatch({ keepHand = false } = {}) {
  stopTimers();
  const first = settings.mode === 'room' ? myId() : SOLO;
  const seats = settings.mode === 'room' && settings.size === 2 ? [first, ''] : botSeats(settings.size, settings.level, first);
  const fixedHand = keepHand && handParam.length === 3 ? handParam : null;
  const fixedMuestra = keepHand ? muestraParam : null;
  
  
  cheatDeal = seedParam !== null || !!fixedHand || fixedMuestra !== null;
  begin(createMatch({
    seats, target: settings.target, flor: settings.flor, variant: settings.variant, seed: freshSeed(),
    fixedHand, fixedMuestra,
  }));
}


const people = createPeople(document, new URL('../assets/people/', import.meta.url), { still: () => boardId !== null, calm: () => reduced() });

function seatRoom() {
  const edge = $('table').querySelector('.tr-face')?.getBoundingClientRect().bottom;
  const room = document.querySelector('.tr-room').getBoundingClientRect();
  if (edge) document.documentElement.style.setProperty('--lean', leanFor(edge - room.top, innerWidth, room.height).toFixed(4));
  else document.documentElement.style.removeProperty('--lean');
}



function tableRects() {
  const seats = {};
  const n = view?.game.opts.players || 0;
  for (let s = 0; s < n; s++) {
    const spot = $(spotFor((s - viewSeat() + n) % n, n));
    seats[s] = rectOf(spot.querySelector('.tr-backs .tr-card:last-child') || spot);
  }
  const hand = {};
  for (const c of handEl.querySelectorAll('[data-play]')) hand[c.dataset.play] = rectOf(c);
  return { seats, hand };
}




async function flyEvents(events, before) {
  const me = view ? view.you : -1;
  for (const e of events || []) {
    if (e.kind === 'play') {
      await flyCard({
        ghost: cardEl(e.card),
        from: me >= 0 && e.seat === me ? before.hand[e.card] : before.seats[e.seat],
        target: bazasEl.querySelector(`[data-id="${e.card}"]`),
      });
    } else if (e.kind === 'baza') await wait(PACE.baza);
  }
}


let flying = Promise.resolve();
let timerGen = 0;


function refresh(move = null) {
  if (!match) return;
  
  
  view = viewForPeer(match, myId());
  if (net?.hosting) net.publish();
  draw();
  stopTimers();
  if (move) flying = flyEvents(move.events, move.before).catch(() => {}).then(() => wait(PACE.settle));
  if (train) { afterTrain(); return; } 
  const g = match.game;
  
  
  if (view.you >= 0 && trucoHandWon(view.game.hand, team(view.you), team)) trucoThisGame = true;
  if (settings.mode === 'bot' && !cheatDeal) save(KEPT_KEY, keep(match, { truco: trucoThisGame }));
  if (g.over) { flying.then(() => { finished(); showResult(); }); return; }
  const gen = timerGen;
  if (g.hand.over) {
    flying.then(() => { if (gen === timerGen) nextTimer = setTimeout(dealNext, NEXT_MS); });
    return;
  }
  const id = actorId(match);
  if (id !== null && isBot(id)) flying.then(() => { if (gen === timerGen) botTimer = setTimeout(botMove, BOT_MS); });
}

function botMove() {
  botTimer = null;
  
  
  
  if (atTitle() || menuOpen()) { const gen = timerGen; whenPlaying(() => { if (gen === timerGen) botMove(); }); return; }
  if (!match || match.game.over || match.game.hand.over) return;
  const id = actorId(match);
  if (!isBot(id)) return;
  const before = tableRects();
  const seat = seatOf(match, id);
  const d = chooseAction(viewFor(match, seat), { level: botLevel(id), rng: botRng(id) });
  if (!d) return;
  const r = act(match, id, d.action);
  if (r.error) return;
  match = r.match;
  sounds(match.game.events);
  noteEvents(match.game.events);
  refresh({ events: match.game.events, before });
}



const READ_MS = { order: 2200, envido: 4500, beat: 2200, quiero: 5500, open: 2600 };
function startTraining(id) {
  setTrain(pose(id, 0, { variant: settings.variant, seed: freshSeed() }));
  settings.mode = 'train';
  laid[0] = 0;
  askTrain();
  closeMenu();
  leaveTitle(() => { if (usedKeys || !coarse()) focusPlay(); });
}
function setTrain(t) { train = t; match = t.match; }

function askTrain() {
  table.hush(); voices.hush();
  gameRound += 1;
  lastFlash = '';
  flashEl.textContent = '';
  voices.ready(2);
  refresh();
  whenPlaying(() => { if (train?.id === 'quiero' && !train.next) sounds(match.game.events); else dealSound(); });
}
function answerTrain(a) {
  const before = tableRects();
  const was = train;
  setTrain(reply(train, a));
  if (train === was) return;
  const moved = match !== was.match;
  if (moved) sounds(match.game.events);
  
  if (train.right) table.point(moved ? PACE.flight / 1000 + 0.4 : 0.1); else if (train.right === false || train.next === 'back') ui.play('error');
  refresh(moved ? { events: match.game.events, before } : null);
}

function afterTrain() {
  const gen = timerGen;
  const soon = (f, ms) => flying.then(() => { if (gen === timerGen) nextTimer = setTimeout(() => whenPlaying(() => { if (gen === timerGen) f(); }), ms); });
  if (train.next === 'his') soon(() => {
    const before = tableRects();
    setTrain(his(train));
    sounds(match.game.events);
    if (train.right) table.point(1);
    refresh({ events: match.game.events, before });
  }, BOT_MS);
  else if (train.next === 'next' && train.right) soon(trainNext, READ_MS[train.id]);
}

function trainNext() {
  if (train.next === 'back') { setTrain(takeBack(train)); refresh(); return; }
  if (train.hits >= NEEDED && !train.more) {
    trained = withDone(trained, train.id);
    save(TRAIN_KEY, { done: trained });
    stopTimers();
    draw(); 
    openBoard('train');
    return;
  }
  setTrain(pose(train.id, train.hits, { variant: settings.variant, seed: freshSeed() }));
  askTrain();
}

function leaveTraining() {
  if (!train) return;
  stopTimers();
  train = null;
  settings.mode = 'bot';
  laid[0] = 0;
  openGame();
}

function openGame() {
  const kept = seedParam === null && !handParam.length && muestraParam === null ? revive(load(KEPT_KEY, null), settings, SOLO) : null;
  if (kept) begin(kept.match, { truco: kept.truco }); else newMatch({ keepHand: true });
}

function dealNext() {
  nextTimer = null;
  if (!match || match.game.over || !match.game.hand.over) return;
  let m = nextHand(match);
  
  for (const who of queuedArrivals) m = { ...m, seats: seatsWith(m.seats, who, false) };
  queuedArrivals = [];
  match = m;
  lastFlash = '';
  refresh();
  dealSound();
}

function stopTimers() {
  timerGen += 1; 
  if (botTimer) clearTimeout(botTimer);
  if (nextTimer) clearTimeout(nextTimer);
  botTimer = null;
  nextTimer = null;
}


function doAction(a) {
  if (!view) return;
  
  if (watcher()) return;
  if (isGuest()) {
    if (waitingAnswer) return;
    waitingAnswer = true;
    
    
    const echo = echoView(view, a);
    if (echo) { confirmedView = view; view = echo; }
    if (echoTimer) clearTimeout(echoTimer);
    echoTimer = setTimeout(echoTimedOut, ECHO_TIMEOUT_MS);
    net.propose(a);
    if (echo) table.move(touchEvents(a, view.you), heard(), { flight: 0, answer: false });
    else ui.play('tap');
    draw();
    return;
  }
  if (train) { answerTrain(a); return; }
  const before = tableRects();
  const r = act(match, myId(), a);
  if (r.error) { flash(r.error); ui.play('error'); return; }
  match = r.match;
  
  if (guideShown) setGuide(learned(guide, guideShown.id));
  sounds(match.game.events);
  noteEvents(match.game.events);
  refresh({ events: match.game.events, before });
}

function clearEcho() {
  if (echoTimer) clearTimeout(echoTimer);
  echoTimer = null;
  confirmedView = null;
}


function rollBack() {
  ui.play('error');
  flash(T.refused, 3200);
}

function echoTimedOut() {
  echoTimer = null;
  if (!waitingAnswer) return;
  if (confirmedView) view = confirmedView;
  clearEcho();
  waitingAnswer = false;
  rollBack();
  draw();
}



const PEOPLE = ['', 'Rubén', 'Beto', 'Oscar'];
function seatName(s) {
  if (!view) return '';
  const me = view.you;
  if (s === me) return T.you;
  const id = view.seats[s];
  const n = view.game.opts.players;
  
  
  if (me < 0) {
    const p = fill(T.playerN, { n: s + 1 });
    return isBot(id) ? `${p} (${T.bot})` : p;
  }
  if (n === 2) return isBot(id) ? PEOPLE[1] : T.friendName;
  const rel = (s - me + 4) % 4;
  if (isBot(id)) return PEOPLE[rel];
  const pos = rel === 1 ? T.right : rel === 2 ? T.partner : T.left;
  return id && !isBot(id) ? `${T.friendName} (${pos})` : pos;
}

function teamName(t) {
  if (!view) return '';
  if (view.you < 0) return view.game.opts.players === 2 ? seatName(t) : fill(T.teamN, { n: t + 1 });
  if (view.game.opts.players === 2) return t === team(view.you) ? T.you : seatName(1 - view.you);
  return t === team(view.you) ? T.us : T.them;
}

function callWord(c) {
  if (c.type === 'truco') return T[`call_${TRUCO_CALLS[(c.level || 1) - 1]}`];
  if (c.type === 'envido') return T[`call_${c.call}`];
  if (c.type === 'contraflor') return c.resto ? T.call_contraflorResto : T.call_contraflor;
  return T[`call_${c.type}`] || c.type;
}


function noteEvents(events) {
  for (const e of events || []) {
    if (e.kind === 'envido') {
      lastFlash = e.accepted ? fill(T.envidoTo, { who: seatName(e.seat), n: e.points, pts: e.worth })
        : fill(T.envidoNo, { who: teamName(e.team), pts: e.worth });
    } else if (e.kind === 'flor') {
      lastFlash = fill(T.florTo, { who: teamName(e.team), pts: e.worth });
    } else if (e.kind === 'points' && (e.why === 'bazas' || e.why === 'noquiero' || e.why === 'mazo')) {
      lastFlash = fill(T.handTo, { who: teamName(e.team), pts: e.pts });
    } else if (e.kind === 'points' && e.why === 'flor' && !lastFlash) {
      lastFlash = fill(T.florTo, { who: teamName(e.team), pts: e.pts });
    } else if (e.kind === 'baza' && e.result === 'parda') {
      lastFlash = T.parda;
    }
  }
  flashEl.textContent = lastFlash;
}


function heard() {
  if (isGuest() || !match) return { game: view.game, you: view.you, next: actor(view.game) };
  return { game: match.game, you: seatOf(match, myId()), next: actor(match.game) };
}

function sounds(events, flight = reduced() ? 0 : PACE.flight / 1000, touch = true) {
  if ((events || []).some((e) => e.kind === 'call' && /^(truco|retruco|vale4)$/.test(e.call))) bar.truco();
  const now = heard();
  const { seats } = isGuest() || !match ? view : match;
  const said = touch ? spoken(events, seats, now.you) : null;
  if (touch) people.act(actsFor(events, seats, now.you));
  table.move(events, now, { flight, touch, voiced: Boolean(said && voices.say(said)) });
}

function dealSound() {
  if (atTitle() || !view || globalThis.navigator?.userActivation?.hasBeenActive === false) return;
  table.deal(view.you >= 0 && !view.game.hand.pending && actor(view.game) === view.you);
}

let flashTimer = null;
function flash(text, ms = 2600) {
  flashEl.textContent = text;
  $('room-note').textContent = text;
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { flashEl.textContent = lastFlash; $('room-note').textContent = ''; }, ms);
}





let fitScale = 1;



const WIDTHS = {
  small: { open: 56, hand: 94, muestra: 94, play: 76, done: 36, back: 34, four: { hand: 92, muestra: 62, play: 64, done: 26, back: 24 } },
  large: { open: 92, hand: 175, muestra: 175, play: 155, done: 76, back: 50, faced: { play: 162 }, four: { hand: 155, muestra: 150, play: 168, done: 54, back: 38 } },
};

const isLarge = () => (window.innerWidth || 390) >= 900 && (window.innerHeight || 0) >= 700;
function cardWidth(kind) {
  const w = window.innerWidth || 390;
  const base = WIDTHS[isLarge() ? 'large' : 'small'];
  
  const four = view?.game.opts.players === 4;
  let px = (four ? base.four[kind] : $('table').classList.contains('peopled') && base.faced?.[kind]) || base[kind];
  if (kind === 'hand') px = Math.min(px, Math.floor((w - 52) / 3));
  if (w < 360 && kind !== 'hand') px = Math.round(px * 0.84);
  return Math.round(px * fitScale);
}

function cardEl(id, { kind = 'play', onClick = null, faceDown = false } = {}) {
  const width = cardWidth(kind);
  const label = faceDown ? T.faceDown : cardName(T, id);
  if (atlas) {
    const el = makeCard(document, atlas, id, { width, label, faceDown, onClick, className: 'tr-card' });
    el.style.setProperty('--w', `${width}px`);
    return el;
  }
  
  const el = document.createElement(onClick ? 'button' : 'div');
  el.className = 'tr-card tr-card-text';
  if (onClick) { el.type = 'button'; el.addEventListener('click', onClick); }
  el.style.setProperty('--w', `${width}px`);
  el.style.width = `${width}px`;
  el.style.height = `${Math.round(width * 1.55)}px`;
  el.textContent = faceDown ? '' : label;
  if (faceDown) el.classList.add('tr-card-back');
  el.setAttribute('aria-label', label);
  return el;
}


function matches(points, target, from) {
  const box = document.createElement('span');
  box.className = `tr-sticks${target === 30 ? ' thirty' : ''}`;
  box.setAttribute('aria-hidden', 'true');
  for (let at = 0; at < Math.min(points, target); at += 5) {
    const five = document.createElement('span');
    five.className = 'tr-five';
    for (let k = at; k < Math.min(at + 5, points); k++) {
      const m = document.createElement('i');
      if (k >= from) m.className = 'new';
      five.append(m);
    }
    box.append(five);
  }
  return box;
}

const laid = [0, 0];   
function drawScore() {
  scoreEl.replaceChildren();
  if (!view) return;
  if (train) {
    const row = document.createElement('div');
    row.className = 'tr-score-row us train';
    const name = document.createElement('span');
    name.className = 'tr-score-name';
    name.textContent = T[`trainName${train.id[0].toUpperCase()}${train.id.slice(1)}`];
    const hits = Math.min(train.hits, NEEDED);
    const box = matches(NEEDED, NEEDED, NEEDED);
    box.querySelectorAll('i').forEach((m, k) => { m.className = k >= hits ? 'ghost' : k >= laid[0] ? 'new' : ''; });
    row.append(name, box);
    laid[0] = hits;
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', `${name.textContent}: ${hits}/${NEEDED}`);
    scoreEl.append(row);
    return;
  }
  const g = view.game;
  
  const mine = team(viewSeat());
  const turn = actor(g);
  for (const t of [mine, 1 - mine]) {
    const row = document.createElement('div');
    row.className = `tr-score-row ${t === mine ? 'us' : 'them'}`;
    row.classList.toggle('is-on', turn != null && team(turn) === t);
    const name = document.createElement('span');
    name.className = 'tr-score-name';
    name.textContent = teamName(t);
    const n = document.createElement('strong');
    n.className = 'tr-score-n';
    n.textContent = String(g.scores[t]);
    row.append(name, n);
    const h = half(g, t);
    if (h) {
      const tag = document.createElement('span');
      tag.className = 'tr-half';
      tag.textContent = T[h];
      row.append(tag);
    }
    row.append(matches(g.scores[t], g.opts.target, laid[t]));
    laid[t] = g.scores[t];
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', `${teamName(t)}: ${g.scores[t]} ${fill(T.pointsTo, { n: g.opts.target })}`);
    scoreEl.append(row);
  }
}

function spotFor(rel, n) {
  if (rel === 0) return 'spot-bottom';
  if (n === 2) return 'spot-top';
  return rel === 1 ? 'spot-right' : rel === 2 ? 'spot-top' : 'spot-left';
}

let ribbonsShown = '';
let asideShown = '';   
function drawTable() {
  for (const id of ['spot-top', 'spot-left', 'spot-right', 'spot-bottom']) { $(id).replaceChildren(); $(id).hidden = true; }
  bazasEl.replaceChildren();
  delete mainEl.dataset.turn;
  if (!view) return;
  const g = view.game;
  const h = g.hand;
  const n = g.opts.players;
  
  
  const peopled = view.seats.some((id, s) => sitter(view.seats, s, view.you));
  $('table').classList.toggle('peopled', peopled);
  const pile = peopled && n !== 4 && isLarge() ? 1.6 : peopled ? 1.65 : n !== 4 ? 1.75 : isLarge() ? 1.95 : 2.25;   
  const beside = peopled && n !== 4;   
  bazasEl.style.minHeight = `${Math.ceil(Math.max(pile * cardWidth('play'), beside ? 0 : 2 * pile * cardWidth('done') + parseFloat(getComputedStyle(bazasEl).rowGap)))}px`;
  const lastCall = new Map();
  for (const c of h.calls || []) lastCall.set(c.seat, c);
  const turnSeat = actor(g);
  
  if (turnSeat != null && !h.over && !g.over) mainEl.dataset.turn = turnSeat === viewSeat() ? 'me' : 'them';
  $('table').classList.toggle('four', n === 4);
  
  const mu = $('muestra');
  mu.hidden = !h.muestra;
  $('muestra-card').replaceChildren(...(h.muestra ? [cardEl(h.muestra, { kind: 'muestra' })] : []));
  const key = `${g.handNo}:${JSON.stringify([...lastCall.values()].map((c) => [c.seat, callWord(c)]))}`;
  const old = key === ribbonsShown;
  ribbonsShown = key;
  for (let s = 0; s < n; s++) {
    
    
    const rel = (s - viewSeat() + n) % n;
    const spot = $(spotFor(rel, n));
    spot.hidden = false;
    spot.classList.toggle('turn', turnSeat === s);
    const sits = sitter(view.seats, s, view.you);
    spot.classList.toggle('person', !!sits);
    if (sits) {
      spot.append(people.face(sits));
      
      people.look(sits, turnSeat === s && !h.pending && !h.over && !g.over ? 'cards' : 'rest');
    }
    if (s !== view.you) {
      const backs = document.createElement('div');
      backs.className = 'tr-backs';
      backs.style.minHeight = `${Math.ceil(cardWidth('back') * 1.55)}px`;   
      
      if (train?.id === 'open') { backs.classList.add('open'); backs.append(...match.game.hand.hands[s].map((c) => cardEl(c, { kind: 'open' }))); }
      else for (let k = 0; k < h.hands[s].length; k++) backs.append(cardEl('back', { faceDown: true, kind: 'back' }));
      spot.append(backs);
    }
    const who = document.createElement('div');
    who.className = 'tr-who';
    const name = document.createElement('span');
    name.className = 'tr-name';
    name.textContent = seatName(s);
    who.append(name);
    for (const small of [g.mano === s ? T.mano : '', n === 4 && view.you >= 0 && rel === 2 && isBot(view.seats[s]) ? T.partner : ''].filter(Boolean)) {
      const b = document.createElement('span');
      b.className = 'tr-badge';
      b.textContent = small;
      who.append(b);
    }
    spot.append(who);
    const c = lastCall.get(s);
    if (c) {
      const ribbon = document.createElement('span');
      ribbon.className = 'tr-ribbon';
      if (old) ribbon.classList.add('shown');
      
      if (c.echo) ribbon.classList.add('echo');
      ribbon.textContent = callWord(c);
      longLabel(ribbon, n === 4 ? 5 : 11);
      spot.append(ribbon);
    }
  }
  
  
  const now = h.bazas.reduce((at, baza, k) => (baza.length ? k : at), -1);
  h.bazas.forEach((baza, k) => {
    if (!baza.length) return;
    const pile = document.createElement('div');
    pile.className = `tr-baza ${k === now ? 'now' : 'done'}`;
    if (k === now - 1 && asideShown !== `${gameRound}:${g.handNo}:${k}`) {
      asideShown = `${gameRound}:${g.handNo}:${k}`;
      pile.classList.add('aside');
    }
    const res = h.results[k];
    for (const p of baza) {
      const el = cardEl(p.card, { kind: k === now ? 'play' : 'done' });
      el.dataset.id = p.card; 
      const rel = (p.seat - viewSeat() + n) % n;
      el.classList.add(`p${n === 2 && rel === 1 ? 2 : rel}`);
      
      if (p.echo) el.classList.add('echo');
      if (res !== undefined) el.classList.add(res === 'parda' ? 'parda' : (res === team(p.seat) ? 'won' : 'lost'));
      pile.append(el);
    }
    bazasEl.append(pile);
  });
  seatRoom();
}

function drawHand(legal) {
  
  
  const hadFocus = handEl.contains(document.activeElement);
  handEl.replaceChildren();
  
  handEl.style.minHeight = `${Math.round(cardWidth('hand') * 1.57) + 6}px`;
  if (!view) return;
  const h = view.game.hand;
  const cards = sortHand((h.hands[view.you] || []).filter(Boolean), { key: (c) => power(c, h.muestra) });
  cursor = clampCursor(cursor, cards.length);
  const playable = new Set(legal.filter((a) => a.type === 'play').map((a) => a.card));
  let anyPlayable = false;
  cards.forEach((c, i) => {
    const can = playable.has(c) && !waitingAnswer;
    const el = cardEl(c, { kind: 'hand', onClick: can ? () => { cursor = i; doAction({ type: 'play', card: c }); } : null });
    el.classList.toggle('playable', can);
    el.dataset.play = c;
    el.dataset.i = String(i);
    
    if (can) { el.tabIndex = i === cursor ? 0 : -1; anyPlayable = true; }
    handEl.append(el);
  });
  if (anyPlayable && !handEl.querySelector('button[tabindex="0"]')) {
    const first = handEl.querySelector('button[data-i]');
    if (first) { first.tabIndex = 0; cursor = Number(first.dataset.i); }
  }
  if (hadFocus) handEl.querySelector('button[tabindex="0"]')?.focus({ preventScroll: true });
}


const CALL_SIGN = { truco: 's-red', contraflor: 's-red', quiero: 's-green', noquiero: 's-black', achico: 's-black', mazo: 's-black' };

const CALL_ORDER = ['quiero', 'noquiero', 'achico', 'contraflor', 'truco', 'flor', 'envido', 'mazo'];

function drawActions(legal) {
  const hadFocus = actionsEl.contains(document.activeElement);
  actionsEl.replaceChildren();
  if (!view) return;
  const g = view.game;
  const calls = legal.filter((a) => a.type !== 'play')
    .sort((a, b) => CALL_ORDER.indexOf(a.type) - CALL_ORDER.indexOf(b.type));
  actionsEl.dataset.n = String(Math.min(calls.length, 6));
  for (const a of calls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `tr-sign ${CALL_SIGN[a.type] ?? 's-navy'}`;
    let word;
    if (a.type === 'truco') {
      const p = g.hand.pending;
      const level = p && p.kind === 'truco' ? p.level + 1 : g.hand.truco.level + 1;
      word = T[`call_${TRUCO_CALLS[level - 1]}`];
    } else word = a.type === 'count' ? String(a.n) : callWord(a);
    b.textContent = word;
    longLabel(b, 10);
    b.dataset.action = a.type;
    if (a.call) b.dataset.call = a.call;
    if (a.type === 'contraflor') b.dataset.resto = a.resto ? '1' : '0';
    b.disabled = waitingAnswer;
    b.addEventListener('click', () => doAction(a.type === 'count' ? a : { type: a.type, call: a.call, resto: a.resto }));
    actionsEl.append(b);
  }
  if (hadFocus) actionsEl.querySelector('button')?.focus({ preventScroll: true });
  for (const b of actionsEl.children) fitWord(b);
}

function statusText(legal) {
  if (!view) return settings.mode === 'room' && room.active ? T.connecting : T.loading;
  const g = view.game;
  
  
  if (watcher() && !g.over) return T.watching;
  
  if (settings.mode === 'room' && view.seats.includes('')) return T.waiting;
  if (g.over) {
    if (view.you < 0) return fill(T.winsGame, { who: teamName(g.winner) });
    return g.winner === team(view.you) ? T.youWinGame : T.youLoseGame;
  }
  const h = g.hand;
  if (h.over) return fill(T.handNo, { n: g.handNo + 2 });
  const s = actor(g);
  const p = h.pending;
  if (p) {
    const by = (h.calls || []).filter((c) => c.seat === p.by).pop();
    const callTxt = by ? callWord(by) : '';
    if (s === view.you) return fill(T.answerYou, { call: callTxt });
    return fill(T.answerOf, { who: seatName(s) });
  }
  if (s === view.you && legal.length) return T.yourTurn;
  return fill(T.turnOf, { who: seatName(s) });
}


function setGuide(g) {
  guide = g;
  save(GUIDE_KEY, guide);
}

function drawGuide(legal) {
  const numbers = view && myNumbers(view);
  const el = $('guide');
  if (train) {
    guideShown = null;
    const inSigns = (c) => handEl.querySelector(`[data-play="${c}"]`) || bazasEl.querySelector(`[data-id="${c}"]`);
    for (const c of train.lit) inSigns(c)?.classList.add('lit');
    if (train.muestra) $('muestra-card').firstElementChild?.classList.add('lit');
    const line = `${PEOPLE[1]}: ${train.line.map(([key, slots]) => fill(T[key], slots ?? {})).join(' ')}`;
    if (el.textContent !== line) el.textContent = line;
    el.hidden = false;
    mainEl.classList.add('guided');
    fitLines(el);
    return;
  }
  guideShown = guide.on && settings.mode === 'bot' && !view?.game.over
    ? guideStep({ view, legal, taught: guide.taught, envido: numbers?.envido ?? 0 }) : null;
  el.hidden = !guideShown;
  mainEl.classList.toggle('guided', !!guideShown);
  $('menu-guide').textContent = `${T.guideSign}: ${guide.on ? T.yes : T.no}`;
  $('menu-guide').setAttribute('aria-pressed', String(guide.on));
  if (!guideShown) return;
  const { cards, calls, muestra, id, n } = guideShown;
  for (const c of cards) handEl.querySelector(`[data-play="${c}"]`)?.classList.add('lit');
  for (const c of calls) (actionsEl.querySelector(`[data-call="${c}"]`) || actionsEl.querySelector(`[data-action="${c}"]`))?.classList.add('lit');
  if (muestra) $('muestra-card').firstElementChild?.classList.add('lit');
  const line = `${PEOPLE[view.game.opts.players === 4 ? 2 : 1]}: ${fill(T[GUIDE_WORDS[id]], { n })}`;
  if (el.textContent !== line) el.textContent = line;   
  fitWord(el, 14);
}


function drawName(variant) {
  const said = nameFor(LOCAL_NAME, variant);
  if (nameShown === said) return;
  document.title = document.title.split(nameShown).join(said);
  nameShown = said;
  for (const el of document.querySelectorAll('[data-game-name]')) el.textContent = said;
}

function draw() {
  const legal = train ? train.legal : view && !view.game.over && view.you >= 0 ? legalActions(view.game, view.you) : [];
  mainEl.classList.toggle('training', !!train);
  for (const id of ['menu-new', 'menu-options', 'menu-guide', 'menu-prizes', 'menu-friend']) $(id).hidden = !!train;
  for (const id of ['title-train', 'menu-train']) $(id).hidden = room.active;
  for (const b of document.querySelectorAll('[data-train]')) {
    b.querySelector('.tr-sticks')?.remove();
    const done = trained.includes(b.dataset.train);
    if (done) b.append(matches(NEEDED, NEEDED, NEEDED));
    b.setAttribute('aria-label', `${b.querySelector('span').textContent}${done ? ` ${NEEDED}/${NEEDED}` : ''}`);
  }
  for (const b of document.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === settings.size));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === settings.level));
  const guestOpts = isGuest() && view ? view.game.opts : settings; 
  for (const b of document.querySelectorAll('[data-target]')) b.setAttribute('aria-pressed', String(Number(b.dataset.target) === guestOpts.target));
  for (const b of document.querySelectorAll('[data-flor]')) b.setAttribute('aria-pressed', String((b.dataset.flor === '1') === !!guestOpts.flor));
  for (const b of document.querySelectorAll('[data-variant]')) b.setAttribute('aria-pressed', String(b.dataset.variant === (guestOpts.variant || 'ar')));
  $('rules-now').textContent = settings.variant === 'uy' ? T.rulesUy : T.rulesAr;
  drawName(guestOpts.variant || 'ar');
  $('room-start').hidden = room.active;
  $('room-live').hidden = !room.active;
  document.getElementById('new-room-code')?.toggleAttribute('hidden', !(room.active && net?.hosting));
  $('room-code').textContent = room.code ?? '-';
  const guest = isGuest();
  const watching = watcher();
  for (const el of document.querySelectorAll('[data-target], [data-flor], [data-variant]')) el.disabled = guest || watching;
  for (const el of document.querySelectorAll('[data-size]')) el.disabled = room.active;
  $('menu-new').hidden = !!train || watching || (guest && !view?.game.over);
  
  $('copy-link').hidden = watching;
  const watchersEl = $('watchers');
  watchersEl.textContent = watchingLabel(T.watchers, room.active ? (net?.watchers ?? 0) : 0);
  watchersEl.hidden = !watchersEl.textContent;
  
  statusEl.textContent = view?.game.over && prizeLine ? `${statusText(legal)} ${prizeLine}` : statusText(legal);
  fitWord(statusEl);
  drawScore();
  drawTable();
  drawHand(legal);
  drawActions(view ? legal : []);
  
  handEl.hidden = watching;
  drawGuide(view ? legal : []);
  if (atTitle()) sayStart();
  const nums = view && myNumbers(view);
  const h = view?.game.hand;
  if (!train && nums && h && h.results.length === 0 && !h.over) {
    mineEl.textContent = view.game.opts.flor && nums.flor ? fill(T.myFlor, { n: nums.florPoints }) : fill(T.myEnvido, { n: nums.envido });
  } else mineEl.textContent = '';
  
  nextEl.hidden = train ? !(train.next === 'next' || train.next === 'back') : !(view && h && h.over && !view.game.over && !guest && !watching);
  nextEl.textContent = train ? T[train.next === 'back' ? 'trainBack' : 'trainNext'] : T.nextHand;
  $('new-game').hidden = !!train || watching || !view?.game.over;
  $('calls').hidden = watching;
  if (!view?.game.over) hideResult();
  drawProgress();
  fit.refit();
}



function drawProgress() {
  const tips = settings.mode === 'bot' ? helpLines(PW, record, settings.level) : [];
  const tipEl = $('tip');
  tipEl.hidden = tips.length === 0;
  tipEl.textContent = tips.join(' ');
  $('goal-line').textContent = nextGoal(PW, record);
  $('goal-count').textContent = goalFill(PW, record).text;
  const won = earnedPrizes(record);
  $('prize-list').replaceChildren(...prizeLines(PW, record).map((line, i) => {
    const li = document.createElement('li');
    li.textContent = line;
    li.classList.toggle('won', won.includes(PRIZES[i].id));
    return li;
  }));
}
$('prizes-head').textContent = PW.prizes;
$('menu-prizes').textContent = PW.prizes;
for (const b of document.querySelectorAll('.tr-board > .tr-sign, .tr-stack > .tr-sign, .tr-title .s-navy')) longLabel(b, 15);
for (const b of document.querySelectorAll('.tr-board h2')) longLabel(b, 14);
longLabel($('join-btn'), 6);


function finished() {
  if (!view || finishedRound === gameRound) return;
  finishedRound = gameRound;
  const g = view.game;
  const me = view.you;
  if (me < 0) return;
  const result = g.winner === team(me) ? 'won' : 'lost';
  table.gameEnd(result === 'won', isGuest() ? ANSWER : 0); 
  const turn = reportGate.take();
  if (turn) {
    const n = g.opts.players;
    const opp = view.seats[(me + 1) % n];
    const arg = twoSeatMatch({
      game: GAME_ID, seats: [view.seats[me], opp], me: view.seats[me], result,
      isBot: (id) => isBot(id) || !id, cardFor: (id) => CARDS.get(id), online: settings.mode === 'room',
      startSeats: turn.startSeats ? [turn.startSeats[me], turn.startSeats[(me + 1) % n]] : undefined,
      myDev: deviceId(), hosting: !!net?.hosting, seconds: (Date.now() - startedAt) / 1000,
    });
    if (arg) reportMatch(arg).catch(() => {});
    
    
    if (settings.mode === 'bot' && view.seats.some((s) => isBot(s)) && !cheatDeal) {
      const before = record;
      record = recordAfter(record, { result, level: settings.level, truco: trucoThisGame });
      save(RECORD_KEY, record);
      if (result === 'won') setGuide(guideAfterWin(guide));
      prizeLine = newPrizes(PW, before, record).map((name) => fill(PW.newPrize, { name })).join(' ');
      draw();
    }
  }
  trackEvent('truco_finished', {
    mode: settings.mode, size: g.opts.players, level: settings.level, target: g.opts.target, rules: g.opts.variant,
    flor: g.opts.flor, result, us: g.scores[team(me)], them: g.scores[1 - team(me)],
  });
}




function chose() {
  persist();
  ui.play('toggleOn');
  draw();
}
const dealKey = () => JSON.stringify([settings.size, settings.level, settings.target, settings.flor, settings.variant]);
let dealtKey = '';   
function applyOptions() {
  if (dealKey() === dealtKey) return;
  if (settings.mode === 'bot') { newMatch(); return; }
  if (!room.active || !net?.hosting || !match) return;
  const g = match.game.opts;
  if (g.target !== settings.target || !!g.flor !== settings.flor || (g.variant || 'ar') !== settings.variant) {
    stopTimers();
    begin(createMatch({ seats: match.seats, target: settings.target, flor: settings.flor, variant: settings.variant, seed: freshSeed() }));
  } else {
    
    match = { ...match, seats: match.seats.map((s) => (isBot(s) ? `bot:${settings.level}#${s.split('#')[1]}` : s)) };
    refresh();
  }
}
const onChoice = (key, set) => {
  for (const b of document.querySelectorAll(`[data-${key}]`)) b.addEventListener('click', () => { set(b.dataset[key]); chose(); });
};
onChoice('size', (v) => { settings.size = Number(v); });
onChoice('level', (v) => { settings.level = v; });
onChoice('target', (v) => { settings.target = Number(v); });
onChoice('flor', (v) => { settings.flor = v === '1'; });
onChoice('variant', (v) => {
  if (v === settings.variant) return;
  settings.variant = v;
  
  
  settings.target = USUAL[v].target;
  settings.flor = USUAL[v].flor;
  trackForRules(v);
});
nextEl.addEventListener('click', () => { if (train) { ui.play('tap'); stopTimers(); trainNext(); } else if (!isGuest()) dealNext(); });
$('new-game').addEventListener('click', () => { ui.play('tap'); startNew(); });

function startNew() {
  if (watcher()) return;
  if (isGuest()) { net.propose({ type: 'rematch' }); return; }
  if (match && settings.mode === 'room') { stopTimers(); begin(rematch(match, freshSeed())); return; }
  if (settings.mode === 'room') { flash(T.waiting); return; }
  newMatch();
}
window.addEventListener('resize', () => draw());


const codeOf = (id) => String(id ?? '').replace(/^ftr-/i, '').toUpperCase();
const freshMatch = (m) => m.game.handNo === 0 && !m.game.hand.bazas[0].length && !(m.game.hand.calls || []).length;

function onProposal(action, from) {
  if (!match) return;
  if (action.type === 'rematch') {
    if (match.game.over) { stopTimers(); begin(rematch(match, freshSeed())); }
    else net?.publish();
    return;
  }
  const r = act(match, from, action);
  
  
  if (r.error) { net?.refuse(from); return; }
  match = r.match;
  sounds(match.game.events, 0);
  noteEvents(match.game.events);
  refresh(); 
}

function onView(v, meta = {}) {
  
  const before = confirmedView ?? view;
  const echoed = !!confirmedView;
  clearEcho();
  waitingAnswer = false;
  view = v;
  if (echoed && meta?.nack) rollBack();
  
  
  settings.size = v.game.opts.players;
  if (!before || (v.game.handNo === 0 && before.game.handNo > 0) || (before.game.over && !v.game.over)) {
    gameRound += 1;
    reportGate.begin(v.seats);
    startedAt = Date.now();
  }
  if (!before || v.game.handNo !== before.game.handNo) lastFlash = '';
  noteEvents(v.game.events);
  if (!before) voices.ready(v.game.opts.players); 
  
  if (before && tableKey(before.game) !== tableKey(v.game)) {
    if (v.game.handNo !== before.game.handNo || (before.game.over && !v.game.over)) dealSound();
    else sounds(v.game.events, 0, !(echoed && v.game.events?.[0]?.seat === v.you));
  }
  draw();
  if (v.game.over) { finished(); showResult(); }
}

function startNet() {
  if (net) return net;
  net = createNet({
    
    
    viewFor: (peer) => (match ? viewForPeer(match, peer) : null),
    onView,
    onProposal,
    onPeers: (peers, id) => {
      room.peers = peers;
      
      presence.sync();
      if (id) room.me = id;
      if (id && net?.hosting) room.code = codeOf(id);
      if (net?.hosting && room.me && match && match.seats[0] === HOST) {
        
        match = { ...match, seats: [room.me, ...match.seats.slice(1)] };
        reportGate.begin(match.seats);
        refresh();
        return;
      }
      draw();
    },
    onArrival: (who) => {
      if (!match) return;
      if (freshMatch(match)) {
        const seats = seatsWith(match.seats, who, false);
        if (seats !== match.seats) {
          stopTimers();
          begin(createMatch({ seats, target: match.game.opts.target, flor: match.game.opts.flor, variant: match.game.opts.variant, seed: freshSeed() }));
          return;
        }
      } else if (match.seats.includes('') && match.game.opts.players === 2) {
        
        stopTimers();
        begin(createMatch({ seats: seatsWith(match.seats, who, false), target: match.game.opts.target, flor: match.game.opts.flor, variant: match.game.opts.variant, seed: freshSeed() }));
        return;
      } else {
        queuedArrivals.push(who);
        flash(T.seatNext, 4000);
      }
      net?.publish();
    },
    onDeparture: (who) => {
      if (!match) return;
      queuedArrivals = queuedArrivals.filter((x) => x !== who);
      const k = match.seats.indexOf(who);
      if (k > 0) {
        
        const seats = match.seats.slice();
        seats[k] = `bot:${settings.level}#${k}`;
        match = { ...match, seats };
        refresh();
      }
    },
    
    
    
    
    
    onUnseat: (who) => {
      if (!match) return;
      queuedArrivals = queuedArrivals.filter((x) => x !== who);
      const k = match.seats.indexOf(who);
      if (k <= 0) return;
      const seats = match.seats.slice();
      if (freshMatch(match)) {
        seats[k] = match.game.opts.players === 2 ? '' : `bot:${settings.level}#${k}`;
        stopTimers();
        begin(createMatch({ seats, target: match.game.opts.target, flor: match.game.opts.flor, variant: match.game.opts.variant, seed: freshSeed() }));
        return;
      }
      seats[k] = `bot:${settings.level}#${k}`;
      match = { ...match, seats };
      refresh();
    },
    onStatus: (kind, detail) => {
      if (kind === 'open') flash(T.waiting, 4000);
      else if (kind === 'joined' && !room.watching) flash(T.joined);
      else if (kind === 'failed') flash(T.badCode, 4000);
      else if (kind === 'host' && detail?.iAmHost && view && !match) {
        
        
        const seats = view.seats.map((s, i) => (s === detail.previousHost || !s ? `bot:${settings.level}#${i}` : s));
        settings.size = seats.length;
        flash(T.hostLeft, 5000);
        begin(createMatch({ seats, target: view.game.opts.target, flor: view.game.opts.flor, variant: view.game.opts.variant, seed: freshSeed() }));
        return;
      }
      draw();
    },
  });
  return net;
}

function openRoom() {
  if (!canPlayTogether()) { flash(T.noRooms, 4000); return; }
  stopTimers();
  room.active = true;
  settings.mode = 'room';
  const seats = settings.size === 2 ? [HOST, ''] : botSeats(4, settings.level, HOST);
  begin(createMatch({ seats, target: settings.target, flor: settings.flor, variant: settings.variant, seed: freshSeed() }));
  startNet().host();
}

function joinRoom(code, { watch = false } = {}) {
  if (!canPlayTogether()) { flash(T.noRooms, 4000); return false; }
  const out = startNet().join(code, { watch });
  if (out?.error) { net = null; flash(T.badCode, 4000); return false; }
  stopTimers();
  settings.mode = 'room';
  room.watching = watch;
  room.active = true;
  room.code = codeOf(code);
  match = null;
  view = null;
  draw();
  return true;
}

function leaveRoom() {
  presence.withdraw();
  try { net?.leave(); } catch {  }
  net = null;
  queuedArrivals = [];
  clearEcho();
  waitingAnswer = false;
  Object.assign(room, { active: false, me: null, peers: [], code: null, watching: false });
}

$('create-room').addEventListener('click', () => { ui.play('tap'); openRoom(); });
$('join-form').addEventListener('submit', (e) => {
  e.preventDefault();
  ui.play('tap');
  joinRoom($('join-code').value.trim());
});
$('leave-room').addEventListener('click', () => {
  ui.play('toggleOff');
  leaveRoom();
  settings.mode = 'bot';
  newMatch();
});


newCodeButton($('copy-link'), {
  lang,
  onReset: () => { forgetRoomCode(); leaveRoom(); openRoom(); },
});
$('copy-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = `${location.origin}${location.pathname}`;
  const link = shareLinkFor(base, net.hosting ? net.id : `ftr-${room.code}`, {});
  shareLink({ link, gameName: gameName(), code: room.code })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.copied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});



$('watch-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = `${location.origin}${location.pathname}`;
  const link = watchLinkFor(base, net.hosting ? net.id : `ftr-${room.code}`);
  shareLink({ link, gameName: gameName(), code: room.code, text: fill(T.watchInvite, { game: gameName() }) })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.watchCopied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});


wireMusicButton({ music });
const trackBtn = wireTrackButton({ music, names: MUSIC_NAMES, lang });




function trackForRules(variant) {
  const cur = music.track();
  if (variant === 'uy' && cur !== 'uy') music.setTrack('uy');
  else if (variant !== 'uy' && cur === 'uy') music.setTrack('main');
  trackBtn?.refreshTrack?.();
}

const songPicked = () => { try { return localStorage.getItem(trackKey(GAME_ID)) !== null; } catch { return false; } };
if (params.get('rules') !== null || (houseRules && !songPicked())) trackForRules(settings.variant);



const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;
function atTitle() { return document.body.classList.contains('at-title'); }
function menuOpen() { return boardId !== null; }
const focusEl = (node) => node?.focus({ preventScroll: true });
const cursorEl = () => handEl.querySelector(`button[data-i="${cursor}"]`) || handEl.querySelector('button[data-i]');

const focusPlay = () => focusEl(cursorEl() || actionsEl.querySelector('button:not(:disabled)') || (!nextEl.hidden && nextEl)
  || (!$('new-game').hidden && $('new-game')) || $('menu-btn'));


function whenPlaying(f) { if (atTitle() || menuOpen()) heldPlay.push(f); else f(); }
function resumePlay() { const q = heldPlay; heldPlay = []; for (const f of q) f(); }

function hang(id) {
  boardId = id;
  for (const b of boardsEl.children) b.hidden = b.id !== `board-${id}`;
  boardsEl.hidden = !id;
  mainEl.inert = !!id || atTitle();
  titleEl.inert = !!id;
  boardsEl.scrollTop = 0;
  fitWords();
}

function boardButtons() {
  const root = menuOpen() ? $(`board-${boardId}`) : titleEl;
  const rows = [];
  for (const b of root.querySelectorAll('button, input')) {
    if (b.disabled || !b.getClientRects().length) continue;
    const row = b.closest('[data-row]');
    const last = rows.at(-1);
    if (row && last && last[0].closest('[data-row]') === row) last.push(b); else rows.push([b]);
  }
  return rows;
}
function openBoard(id) {
  if (!menuOpen()) { boardReturn = document.activeElement; boardBack = []; } else boardBack.push({ id: boardId, focus: document.activeElement });
  if (id === 'options') dealtKey = dealKey();
  roomSound.hush();
  hang(id);
  if (usedKeys || !coarse()) {
    const rows = boardButtons();
    focusEl(rows[0]?.find((b) => b.getAttribute('aria-pressed') === 'true') || rows[0]?.[0]);
  }
}

function closeBoard() {
  if (!menuOpen()) return;
  if (boardId === 'options') applyOptions();
  
  if (boardId === 'train' && train?.hits >= NEEDED && train.next === 'next' && !boardBack.length) { showTitle(); leaveTraining(); return; }
  const under = boardBack.pop();
  if (under && !(under.id === 'result' && !view?.game.over)) { hang(under.id); if (usedKeys || !coarse()) focusEl(under.focus); return; }
  hang(null);
  
  if (usedKeys || !coarse()) {
    if (boardReturn && boardReturn !== document.body && boardReturn.getClientRects().length) focusEl(boardReturn);
    else if (atTitle()) focusEl($('start'));
    else focusPlay();
  }
  if (!atTitle()) resumePlay();
}
function closeMenu() { boardBack = []; closeBoard(); }
function openMenu() {
  if (menuOpen() || atTitle()) return;
  ui.play('open');
  openBoard('menu');
}


function showResult() {
  const round = gameRound;
  setTimeout(() => {
    if (round !== gameRound || !view?.game.over || watcher() || menuOpen() || atTitle()) return;
    const mine = team(view.you);
    $('result-head').textContent = view.game.winner === mine ? T.youWinGame : T.youLoseGame;
    $('result-score').replaceChildren(...[mine, 1 - mine].map((t) => {
      const p = document.createElement('span');
      const b = document.createElement('b');
      b.textContent = String(view.game.scores[t]);
      p.append(teamName(t), b);
      return p;
    }));
    if (prizeLine) { $('tip').textContent = prizeLine; $('tip').hidden = false; }
    openBoard('result');
  }, RESULT_AFTER_MS);
}
function hideResult() { if (boardId === 'result') closeMenu(); }


function sayStart() {
  const h = view?.game.hand;
  const begun = !!h && view.you >= 0 && !view.game.over && (view.game.handNo > 0 || h.bazas[0].length > 0 || (h.calls || []).length > 0);
  $('start').textContent = begun ? T.resumeMenu : T.start;
  fitWord($('start'));
}
function showTitle() {
  boardBack = [];
  document.body.classList.remove('title-leaving');
  document.body.classList.add('at-title');
  titleEl.hidden = false;
  hang(null);
  if (usedKeys || !coarse()) focusEl($('start'));
}
function leaveTitle(then) {
  if (!atTitle()) { then?.(); return; }
  mainEl.inert = false;
  const done = () => {
    document.body.classList.remove('at-title', 'title-leaving');
    titleEl.hidden = true;
    fit.refit({ grow: true });
    then?.();
    
    if (view && freshMatch(view)) { dealSound(); setTimeout(resumePlay, BOT_MS); } else resumePlay();
  };
  if (reduced()) { done(); return; }
  document.body.classList.add('title-leaving');
  setTimeout(done, TITLE_OUT_MS);
}


const press = (id, f) => $(id).addEventListener('click', () => { ui.play(menuCue(id)); f(); });


press('start', () => leaveTitle(() => { if (usedKeys || !coarse()) focusPlay(); }));
press('see-options', () => openBoard('options'));
$('menu-btn').addEventListener('click', openMenu);
press('menu-resume', closeMenu);
press('menu-new', () => { startNew(); closeMenu(); });
press('menu-options', () => openBoard('options'));
press('menu-guide', () => { setGuide(flipGuide(guide)); draw(); closeMenu(); });
press('menu-prizes', () => openBoard('prizes'));
press('menu-friend', () => openBoard('friend'));
press('menu-title', () => { showTitle(); leaveTraining(); });
press('title-train', () => openBoard('train'));
press('menu-train', () => openBoard('train'));
press('train-done', closeBoard);
for (const b of document.querySelectorAll('[data-train]')) b.addEventListener('click', () => { ui.play('tap'); startTraining(b.dataset.train); });
press('options-done', closeBoard);
press('prizes-done', closeBoard);
press('friend-done', closeMenu);
press('result-again', () => { startNew(); closeMenu(); });
press('result-options', () => openBoard('options'));
press('result-title', () => { startNew(); showTitle(); });

boardsEl.addEventListener('click', (ev) => { if (ev.target === boardsEl) { ui.play('back'); closeBoard(); } });


function navList() {
  return [...handEl.querySelectorAll('button'), ...$('calls').querySelectorAll('button'), $('menu-btn')]
    .filter((b) => !b.disabled && b.getClientRects().length && !(handEl.contains(b) && b.tabIndex < 0));
}

document.addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (/^(Arrow|Tab$|Enter$|Escape$| $)/.test(ev.key)) keysUsed();
  if (ev.defaultPrevented) return;
  if (ev.key === 'Escape') {
    if (menuOpen()) { ev.preventDefault(); ui.play('back'); closeBoard(); return; }
    if (atTitle()) return;
    ev.preventDefault();
    openMenu();
    return;
  }
  const word = navKey(ev.key);
  if (!word) return;
  const t = ev.target;
  if (t?.tagName === 'INPUT' && (word === 'left' || word === 'right')) return;
  ev.preventDefault();
  if (menuOpen() || atTitle()) {
    const rows = boardButtons();
    const r = rows.findIndex((row) => row.includes(document.activeElement));
    const to = boardStep(rows.map((row) => row.length), r, rows[r]?.indexOf(document.activeElement) ?? 0, word);
    if (!to) return;
    const row = rows[to[0]];
    
    const next = (to[0] !== r && row.find((b) => b.getAttribute('aria-pressed') === 'true')) || row[to[1]];
    if (next !== document.activeElement) { focusEl(next); next.scrollIntoView?.({ block: 'nearest' }); ui.play('focus'); }
    return;
  }
  
  if (handEl.contains(t) && t.dataset?.i !== undefined) {
    const cards = [...handEl.querySelectorAll('button[data-i]')];
    const at = cards.indexOf(t);
    const next = handStep(at, word, cards.length);
    if (next !== null) {
      if (next === at) return;
      t.tabIndex = -1;
      const el = cards[next];
      cursor = Number(el.dataset.i);
      el.tabIndex = 0;
      focusEl(el);
      ui.play('focus');
      return;
    }
  }
  const list = navList();
  if (!list.length) return;
  const next = list[stepFocus(list.indexOf(document.activeElement), STEP[word], list.length)];
  if (next && next !== document.activeElement) { focusEl(next); ui.play('focus'); }
});


function pressKey(key) {
  keysUsed();
  let t = document.activeElement;
  if (!t || t === document.body) {
    if (atTitle()) focusEl($('start'));
    else if (menuOpen()) focusEl(boardButtons()[0]?.[0]);
    else focusPlay();
    t = document.activeElement;
    if (key !== 'Escape') return; 
  }
  
  if (key === 'Enter' && t && t !== document.body) { t.click(); return; }
  (t || document).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}
let padState = null;
let padLoop = 0;
function pollPad() {
  padLoop = 0;
  const p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!p) { padState = null; return; }
  const r = padPresses(padState, padHeld(p), performance.now());
  padState = r.state;
  for (const w of r.presses) pressKey(PAD_KEY[w]);
  padLoop = requestAnimationFrame(pollPad);
}

globalThis.addEventListener('gamepadconnected', () => { if (!padLoop) padLoop = requestAnimationFrame(pollPad); });

mountLevelChip(document.querySelector('.studio-bar'), { share: 'Trucowise' });



const linkRoom = roomFromHref(location.href);


afterBoot(() => countPlay('truco', { isHost: !linkRoom }));



const fetchSigns = (names) => names.map((n) => { const i = new Image(); i.src = new URL(`../assets/signs/${n}.webp`, import.meta.url).href; return i; });
const signsReady = Promise.all(fetchSigns(['ribbon', 'match', 'button_green', 'button_black', 'button_red', 'button_navy']).map((i) => i.decode().catch(() => {})));
afterBoot(() => fetchSigns(['button_gold', 'button_green_pressed', 'button_black_pressed', 'button_red_pressed', 'button_navy_pressed', 'board_navy',
  ...(matchMedia('(hover: hover)').matches ? ['button_navy_hover', 'button_red_hover', 'button_green_hover', 'button_black_hover'] : [])])); 



const atlasReady = loadAtlas(DECK_URL).then((a) => { atlas = a; draw(); }).catch(() => {  });
Promise.race([Promise.all([atlasReady, signsReady]), new Promise((r) => { setTimeout(r, 4000); })]).then(() => { fit.refit({ grow: true }); bootDone(); });

function boot() {
  
  
  
  const framed = document.documentElement.classList.contains('framed');
  if (showsTitle(params, { linkRoom: !!linkRoom, framed })) showTitle();
  else { document.body.classList.remove('at-title'); titleEl.hidden = true; mainEl.inert = false; }
  if (linkRoom) {
    settings.mode = 'room';
    if (!joinRoom(linkRoom.code, { watch: linkRoom.role === ROLE.WATCH })) { settings.mode = 'bot'; newMatch({ keepHand: true }); }
    return;
  }
  if (EXERCISES.includes(params.get('train'))) { startTraining(params.get('train')); return; }
  openGame();
}
boot();



afterBoot(() => {
  if (atTitle() && (usedKeys || !coarse()) && document.activeElement === document.body) focusEl($('start'));
});

trackEvent('game_start', { game: GAME_ID, mode: settings.mode, size: settings.size });




globalThis.trucowise = Object.freeze({
  ready: () => !!view,
  mode: () => settings.mode,
  size: () => (view ? view.game.opts.players : settings.size),
  view: () => (view ? JSON.parse(JSON.stringify(view)) : null),
  legal: () => (view && view.you >= 0 ? legalActions(view.game, view.you) : []),
  status: () => statusEl.textContent,
  flash: () => flashEl.textContent,
  training: () => (train ? { id: train.id, hits: train.hits, next: train.next, right: train.right, good: goodAnswers(train) } : null),
  guide: () => (guideShown ? { ...guideShown } : null),
  scores: () => (view ? view.game.scores.slice() : null),
  over: () => !!view?.game.over,
  atlas: () => !!atlas,
  people: () => people.doing(),
  room: () => ({ ...room, hosting: !!net?.hosting, seats: view ? view.seats.slice() : [], watchers: net?.watchers ?? 0, watcher: watcher() }),
  act: (a) => doAction(a),
  deal: () => { if (!isGuest()) dealNext(); },
});
