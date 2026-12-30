






























import {
  createMatch, act, nextHand, rematch, viewFor, viewForPeer, actorId, seatOf, isBot, botLevel, seatsWith, echoView,
} from '../../../web-engine/conga/congaMatch.js';
import { findCut, bestMelds, isJoker, isCongaCard, LIMIT, DECK } from '../../../web-engine/conga/congaRules.js';
import { chooseAction, seededRng, LEVELS } from '../../../web-engine/conga/congaBot.js';
import { loadAtlas, makeCard } from '../../../web-engine/cards/cardArt.js';
import { sortHand, parseCard, DECKS } from '../../../web-engine/cards/cards.js';
import { applyGameName, gameLang, localGameName } from '../../../web-engine/i18n/gameNames.js';
import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { startVersionChecker } from '../../../web-engine/updater/versionChecker.js';
import {
  showsTitle, TITLE_BUTTONS, MENU_BUTTONS, navKey, stepFocus, STEP, handStep, clampCursor, padHeld, padPresses, PAD_KEY,
  MENU_CUES, MENU_GAINS, menuCue, TITLE_OUT_MS, CONGA_CARDS,
} from './menuNav.js';
import { reportMatch } from '../../../web-engine/progress/report.js';
import { CARDS, deviceId } from '../../../web-engine/progress/peerCards.js';
import { twoSeatMatch, createReportGate } from '../../../web-engine/progress/matchArgs.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import { shareLinkFor } from '../../../web-engine/words/coop.js';
import { ROLE, roomFromHref, watchLinkFor, watchingLabel } from '../../../web-engine/net/watchers.js';
import { roomPresence } from '../../shared/net/roomPresence.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { wireTrackButton } from '../../shared/ui/trackButton.js';
import { skin } from '../../shared/ui/kit.js';
import { mountPlayAgain } from '../../shared/ui/playAgain.js';
import { fitScreen, bootDone, afterBoot } from '../../shared/ui/fitScreen.js';
import { wireMusicButton } from '../../shared/ui/musicButton.js';
import { PACE, flyCard, rectOf, wait } from '../../shared/ui/cardFlight.js';
import { mountLevelChip } from '../../../web-engine/progress/levelChip.js';
import { countPlay } from '../../../web-engine/stats/firebaseLeaderboard.js';
import { stringsFor, fill, cardName } from './strings.js';
import { tableLayout, fanStep, handPlaces, keepHand, HAND_SLOTS } from './tableLayout.js';
import {
  progressWords, nextGoal, goalFill, prizeLines, newPrizes, recordAfter, helpLines, cleanRecord, cleanCutBy,
} from './progress.js';
import { createNet, canPlayTogether } from './net.js';
import { forgetRoomCode, savedSeat } from './net.js';
import { awayWords } from '../../../web-engine/net/roomSeat.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';

const GAME_ID = 'conga';



const SETTINGS_KEY = 'congawise-settings-v2';

const RECORD_KEY = 'congawise-record-v1';
const SOLO = 'you';
const HOST = 'host';      



const BOT_MS = PACE.think;
const BOT_THROW_MS = 800;
const PLAYERS = [2, 3, 4];



const DECK_URL = '../shared/cards/spanish50/deck.json';

const lang = gameLang();



const MUSIC_NAMES = { main: 'Candombe', local: 'Murga' };
const music = createTrackMusic({
  game: 'conga', lang, homeLang: 'es',
  manifestUrl: new URL('../assets/music/music.json', import.meta.url),
});


const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), ['card', 'draw', 'win', 'lose'], { card: 4, draw: 4 });



const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES, {}, Math.random, MENU_GAINS);

let cursor = 0;
const T = stringsFor(lang);
applyGameName(GAME_ID);
initAnalytics({ page: GAME_ID });
startVersionChecker({ versionUrl: './version.json', label: 'A new version of Congawise is available.' });

const $ = (id) => document.getElementById(id);
const playEl = $('play');
const mateEl = $('mate');
const sayEl = $('say');
const statusEl = $('status');
const flashEl = $('flash');
const handEl = $('hand');
const actionsEl = $('actions');
const scoreEl = $('score');
const seatsEl = $('seats');
const centreEl = $('centre');
const resultEl = $('result');
const nextEl = $('next-hand');
const reengEl = $('reenganche');

const again = mountPlayAgain({ anchor: nextEl, source: $('new-game'), scroll: false });


const fit = fitScreen({
  last: () => [handEl],
  apply: (s) => { fitScale = s; draw(); },
  min: 0.5,
});
const roomEl = $('room');


document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
for (const el of document.querySelectorAll('[data-t]')) {
  const v = T[el.dataset.t];
  if (v) el.textContent = v;
}
for (const el of document.querySelectorAll('[data-t-ph]')) {
  const v = T[el.dataset.tPh];
  if (v) { el.placeholder = v; el.setAttribute('aria-label', v); }
}
for (const b of document.querySelectorAll('[data-size]')) b.textContent = fill(T.playersN, { n: b.dataset.size });
$('rules-link').href = T.rules;
handEl.setAttribute('aria-label', T.handLabel);
seatsEl.setAttribute('aria-label', T.tableLabel);


const GAME_NAME = localGameName(GAME_ID, lang) ?? 'Congawise';


const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {  } };
const params = new URLSearchParams(location.search);

const v1 = load('congawise-settings-v1', {}) || {};
const saved = load(SETTINGS_KEY, null) || { size: v1.size, reenganche: v1.reenganche };
const pick = (v, list, d) => (list.includes(v) ? v : d);
const reengParam = params.get('reenganche');
const settings = {
  mode: 'bot',
  size: pick(Number(params.get('players')), PLAYERS, pick(saved.size, PLAYERS, 2)),
  level: pick(params.get('level'), LEVELS, pick(saved.level, LEVELS, 'easy')),
  reenganche: reengParam !== null ? reengParam === '1' : saved.reenganche === true,
};


const persist = () => save(SETTINGS_KEY, { size: settings.size, level: settings.level, reenganche: settings.reenganche });

const seedParam = params.get('seed');
let seedCounter = Number(seedParam) || 0;
function freshSeed() {
  if (seedParam !== null) { seedCounter += 1; return seedCounter; }
  try { return crypto.getRandomValues(new Uint32Array(1))[0] || 1; } catch { return (Math.random() * 2 ** 32) >>> 0 || 1; }
}


const handParam = (params.get('hand') ?? '').split(',').map((s) => s.trim())
  .map((s) => (/^jk[12]$/i.test(s) ? s.toUpperCase() : s.toLowerCase())).filter(isCongaCard);
let cheatDeal = false;   


const PW = progressWords(lang, T);
let record = cleanRecord(load(RECORD_KEY, null));
let prizeLine = '';
let prizesOpen = false;
let cleanThisGame = false;


let match = null;   
let view = null;    
let atlas = null;
let net = null;
let botTimer = null;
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
  game: 'conga',
  net: () => net,
  players: () => new Set([room.me, ...room.peers].filter(Boolean)).size || 1,
  ids: () => [room.me, ...room.peers].filter(Boolean),
});
const reportGate = createReportGate();
let startedAt = Date.now();
const botRngs = new Map();

const isGuest = () => settings.mode === 'room' && room.active && net && !net.hosting;
const myId = () => (settings.mode === 'room' ? (room.me ?? HOST) : SOLO);





const watcher = () => settings.mode === 'room' && room.active
  && (room.watching || (isGuest() && !!view && view.you < 0));

function botSeats(size, level, first) {
  const seats = [first];
  for (let s = 1; s < size; s++) seats.push(`bot:${level}#${s}`);
  return seats;
}

function botRng(id) {
  if (!botRngs.has(id)) botRngs.set(id, seedParam !== null ? seededRng((Number(seedParam) || 1) * 97 + botRngs.size + 1) : Math.random);
  return botRngs.get(id);
}




let soloKept = null;
const setupKey = () => `${settings.level}/${settings.size}/${settings.reenganche}`;
function backToComputer() {
  const kept = soloKept;
  soloKept = null;
  settings.mode = 'bot';
  if (!kept || kept.match.game.over || kept.setup !== setupKey()) { newMatch(); return; }
  match = kept.match;
  refresh();
}

function begin(m) {
  soloKept = null;
  match = m;
  gameRound += 1;
  reportGate.begin(match.seats);
  startedAt = Date.now();
  prizeLine = '';
  cleanThisGame = false;
  refresh();
}


function nextGame() {
  stopTimers();
  const next = rematch(match, freshSeed(), queuedArrivals);
  queuedArrivals = queuedArrivals.filter((who) => !next.seats.includes(who));
  begin(next);
}

function newMatch({ cheats = false } = {}) {
  stopTimers();
  const first = settings.mode === 'room' ? myId() : SOLO;
  const seats = settings.mode === 'room' && settings.size === 2 ? [first, ''] : botSeats(settings.size, settings.level, first);
  const fixedHand = cheats && handParam.length === 7 ? handParam : null;
  
  
  cheatDeal = seedParam !== null || !!fixedHand;
  begin(createMatch({ seats, reenganche: settings.reenganche, seed: freshSeed(), fixedHand }));
}



function tableRects() {
  const seats = {};
  for (const b of seatsEl.querySelectorAll('[data-seat]')) seats[b.dataset.seat] = rectOf(b.querySelector('.cg-backs') || b);
  const hand = {};
  for (const c of handEl.querySelectorAll('[data-id]')) hand[c.dataset.id] = rectOf(c);
  return { stock: rectOf(centreEl.querySelector('.cg-stock .cg-card')), pile: rectOf(centreEl.querySelector('.cg-pile .top')), seats, hand };
}

const seatTarget = (s, from) => {
  const b = seatsEl.querySelector(`[data-seat="${s}"]`);
  const cards = [...(b?.querySelectorAll('.cg-backs .cg-card') ?? [])];
  
  return (from === 'pile' ? cards.at(-1) : cards.findLast((c) => c.classList.contains('closed'))) || b;
};



async function flyEvents(events, before) {
  const me = view ? view.you : -1;
  for (const e of events || []) {
    const mine = me >= 0 && e.seat === me;
    if (e.kind === 'draw') {
      const face = e.from === 'pile' ? e.card : (mine ? view.game.hand.drawn?.card : null);
      await flyCard({
        ghost: face ? cardEl(face, { kind: 'pile' }) : cardEl('back', { kind: 'pile', faceDown: true }),
        from: e.from === 'pile' ? before.pile : before.stock,
        target: mine ? handEl.querySelector('.drawn') : seatTarget(e.seat, e.from),
      });
    } else if (e.kind === 'discard') {
      await flyCard({
        ghost: cardEl(e.card, { kind: 'pile' }),
        from: mine ? before.hand[e.card] : before.seats[e.seat],
        target: centreEl.querySelector('.cg-pile .top'),
      });
    }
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
  const dealt = dealIfNew();
  if (dealt) flying = dealt;
  else if (move) flying = flyEvents(move.events, move.before).catch(() => {}).then(() => wait(PACE.settle));
  const g = match.game;
  
  
  if (view.you >= 0 && cleanCutBy(view.game.hand, view.you)) cleanThisGame = true;
  if (g.hand.over) {
    const shown = timerGen;
    flying.then(() => { if (shown === timerGen) { showResult(); if (g.over) finished(); } });
    return;
  }
  const id = actorId(match);
  if (id !== null && isBot(id)) {
    const gen = timerGen;
    const ms = g.hand.phase === 'draw' ? BOT_MS : BOT_THROW_MS;
    flying.then(() => { if (gen === timerGen) botTimer = setTimeout(botMove, ms); });
  }
}

function botMove() {
  botTimer = null;
  
  
  
  if (atTitle() || menuOpen()) { const gen = timerGen; whenPlaying(() => { if (gen === timerGen) botMove(); }); return; }
  if (!match || match.game.over || match.game.hand.over) return;
  const id = actorId(match);
  if (!isBot(id)) return;
  const before = tableRects();
  const seat = seatOf(match, id);
  const choice = chooseAction(viewFor(match, seat), { level: botLevel(id), rng: botRng(id) });
  let r = choice ? act(match, id, choice.action) : { error: 'no move' };
  if (r.error) {
    
    const h = match.game.hand;
    r = h.phase === 'draw' ? act(match, id, { type: 'draw', from: 'stock' }) : act(match, id, { type: 'discard', card: h.hands[seat].find((c) => !isJoker(c)) ?? h.hands[seat][0] });
    if (r.error) return;
  }
  match = r.match;
  sounds(match.game.events, match.game.over);
  noteEvents(match.game.events);
  refresh({ events: match.game.events, before });
}

function dealNext() {
  if (!match || match.game.over || !match.game.hand.over) return;
  match = nextHand(match);
  lastFlash = '';
  sfx.play('card');
  refresh();
}

function stopTimers() {
  timerGen += 1; 
  if (botTimer) clearTimeout(botTimer);
  botTimer = null;
}


function errorText(e) {
  if (/both comodines/i.test(e)) return T.twoJokers;
  if (/cannot cut/i.test(e)) return T.cannotCut;
  return T.notLegal;
}


function doAction(a) {
  if (!view) return false;
  
  if (watcher()) return false;
  if (isGuest()) {
    if (waitingAnswer) return false;
    waitingAnswer = true;
    
    
    
    const echo = echoView(view, a);
    if (echo) {
      confirmedView = view;
      view = echo;
      sounds([{ kind: a.type }], false);
    } else ui.play('tap');
    if (echoTimer) clearTimeout(echoTimer);
    echoTimer = setTimeout(echoTimedOut, ECHO_TIMEOUT_MS);
    net.propose(a);
    draw();
    return true;
  }
  const before = tableRects();
  const r = act(match, myId(), a);
  if (r.error) { flash(errorText(r.error)); ui.play('error'); return false; }
  match = r.match;
  sounds(match.game.events, match.game.over);
  noteEvents(match.game.events);
  refresh({ events: match.game.events, before });
  return true;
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
  const human = id && !isBot(id);
  if (n === 2) return human ? T.friendName : T.bot;
  
  const rel = (s - me + n) % n;
  const sameKind = [];
  for (let k = 1; k < n; k++) {
    const t = (me + k) % n;
    const tid = view.seats[t];
    if ((tid && !isBot(tid)) === human) sameKind.push(t);
  }
  const k = sameKind.indexOf(s);
  if (human) return sameKind.length > 1 ? fill(T.friendN, { n: k + 1 }) : T.friendName;
  return fill(T.botN, { n: k >= 0 ? k + 1 : rel });
}

const nameOfCard = (c) => (c ? cardName(T, c) : '');


function noteEvents(events) {
  const me = view ? view.you : -1;
  for (const e of events || []) {
    
    
    if ((e.kind === 'draw' || e.kind === 'discard') && e.seat === me) continue;
    if (e.seat === me && me >= 0) {
      if (e.kind === 'cut') { lastFlash = T.youCut; continue; }
      if (e.kind === 'conga') { lastFlash = T.youConga; continue; }
      if (e.kind === 'out') { lastFlash = fill(T.youOutN, { n: e.score }); continue; }
      if (e.kind === 'rejoin') { lastFlash = fill(T.youRejoin, { n: e.score }); continue; }
    }
    if (e.kind === 'draw') lastFlash = e.from === 'pile' ? fill(T.tookPile, { who: seatName(e.seat), card: nameOfCard(e.card) }) : fill(T.drewStock, { who: seatName(e.seat) });
    else if (e.kind === 'discard') lastFlash = fill(T.threw, { who: seatName(e.seat), card: nameOfCard(e.card) });
    else if (e.kind === 'cut') lastFlash = fill(T.cutBy, { who: seatName(e.seat) });
    else if (e.kind === 'conga') lastFlash = fill(T.congaBy, { who: seatName(e.seat) });
    else if (e.kind === 'out') lastFlash = fill(T.outBy, { who: seatName(e.seat), n: e.score });
    else if (e.kind === 'rejoin') lastFlash = fill(T.rejoinBy, { who: seatName(e.seat), n: e.score });
  }
  
  sayEl.textContent = lastFlash;
}




function sounds(events, over) {
  const list = events || [];
  const e = list[list.length - 1];
  if (!e || over) return;
  if (e.kind === 'draw') sfx.play('draw');
  else if (e.kind === 'hand' || e.kind === 'cut') {
    if (view && e.cutter === view.you && view.you >= 0) sfx.play('win'); else sfx.play('card');
  } else sfx.play('card');
}

let flashTimer = null;
function flash(text, ms = 2800) {
  flashEl.textContent = text;
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { flashEl.textContent = ''; }, ms);
}





let fitScale = 1;
let layout = tableLayout({ w: 390, h: 620 });

let places = Array(HAND_SLOTS).fill(null);
let placesKey = '';
let closeUp = false;     

let tableFocus = false;

let resultReady = false;

const cardWidth = (kind) => Math.round(({
  hand: layout.hand, pile: layout.pile, small: layout.small, pad: padCard(),
}[kind] ?? layout.small) * (kind === 'hand' || kind === 'pile' ? fitScale : 1) * 10) / 10;


function padCard() {
  const lines = view?.game.hand.result?.shows.length ?? 4;
  if (layout.mode === 'wide') return lines > 2 ? layout.small : Math.max(layout.small, 48);
  return lines > 2 || layout.mode === 'side' ? 28 : 33;
}

function measure() {
  const g = view?.game;
  const n = g ? g.opts.players : settings.size;
  const bar = document.querySelector('.studio-bar')?.offsetHeight ?? 0;
  const w = document.documentElement.clientWidth || 390;
  const h = Math.max(280, (window.innerHeight || 664) - bar);
  layout = tableLayout({ w, h, chairs: g && view.you < 0 ? n : n - 1 });
  playEl.dataset.mode = layout.mode;
  const px = { h, hand: cardWidth('hand'), pile: cardWidth('pile'), small: layout.small, line: layout.line, chair: layout.chair,
    chairW: layout.chairW, gap: layout.gap, between: layout.between, gutter: layout.gutter, head: layout.head, zone: layout.zone };
  for (const [k, v] of Object.entries(px)) playEl.style.setProperty(`--${k}`, `${v}px`);
  playEl.style.setProperty('--cols', String(layout.handCols));
  placeHand();
}


function placeHand() {
  const mine = view?.game.hand.mine ?? [];
  const key = view ? `${gameRound}/${view.game.handNo}/${layout.handCols}` : '';
  const held = places.filter(Boolean);
  const same = key === placesKey;
  closeUp = false;
  if (same && mine.length === held.length && mine.every((c) => held.includes(c))) return;
  if (same && mine.length === HAND_SLOTS && held.length) { places = keepHand(places, mine); return; }
  closeUp = same && held.length > mine.length;
  placesKey = key;
  const best = mine.length ? bestMelds(mine).melds : [];
  const inMeld = new Set(best.flat());
  const melds = best.map(sortedHand);
  const loose = sortedHand(mine.filter((c) => !inMeld.has(c)));
  places = handPlaces({ melds, loose, cols: layout.handCols });
}

function make(tag, className, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}

function cardEl(id, { kind = 'small', onClick = null, faceDown = false } = {}) {
  const width = cardWidth(kind);
  const label = faceDown ? T.faceDown : cardName(T, id);
  const known = faceDown ? atlas?.cards?.back : atlas?.cards?.[id];
  if (atlas && known) return makeCard(document, atlas, id, { width, label, faceDown, onClick, className: 'cg-card' });
  
  
  const el = make(onClick ? 'button' : 'div', 'cg-card cg-card-text', faceDown ? '' : shortName(id));
  if (onClick) { el.type = 'button'; el.addEventListener('click', onClick); }
  el.style.width = `${width}px`;
  el.style.height = `${Math.round(width * 1.55)}px`;
  if (faceDown) el.classList.add('cg-card-back');
  el.dataset.card = faceDown ? 'back' : id;
  el.setAttribute('aria-label', label);
  return el;
}

const SUIT_LETTER = { e: 'E', b: 'B', o: 'O', c: 'C' };
const shortName = (id) => {
  const p = parseCard(id, DECK);
  if (!p) return '';
  if (p.joker) return '*';
  return `${p.rank}${SUIT_LETTER[p.suit]}`;
};


function sortedHand(cards) {
  const d = DECKS[DECK];
  const key = (id) => {
    const p = parseCard(id, d);
    if (!p) return 1e9;
    if (p.joker) return 1e6 + Number(id.slice(2));
    return d.suits.indexOf(p.suit) * 100 + d.ranks.indexOf(p.rank);
  };
  return sortHand(cards, { deck: DECK, key });
}

function myTurn() {
  if (!view || view.you < 0) return false;
  const g = view.game;
  return !g.over && !g.hand.over && g.hand.turn === view.you && !waitingAnswer
    && !(settings.mode === 'room' && view.seats.includes(''));
}


function myCut() {
  if (!myTurn() || view.game.hand.phase !== 'discard' || view.echo) return null;
  return findCut(view.game.hand.mine);
}


function pointsSlip(n, { full = false } = {}) {
  const el = make('strong', 'cg-pts', full ? `${n}/${LIMIT}` : String(n));
  el.style.setProperty('--to-out', String(Math.min(1, Math.max(0, n) / LIMIT)));
  el.classList.toggle('near', n >= LIMIT * 0.8);
  return el;
}


function nameTag(s) {
  
  const name = view.you < 0 && layout.mode !== 'wide' ? fill(T.playerN, { n: s + 1 }) : seatName(s);
  const parts = /^(.+?)\s*(\d+)$/.exec(name);
  const el = make('span', 'cg-name', parts ? '' : name);
  if (parts) el.append(make('i', '', parts[1]), make('b', '', parts[2]));
  return el;
}


function statusNote(s) {
  const g = view.game;
  if (g.out[s]) return make('span', 'cg-note out', T.outTag);
  if (g.rejoined[s]) return make('span', 'cg-note', T.rejoinTag);
  return null;
}


function drawHeads() {
  $('hand-no').textContent = view ? fill(T.handNo, { n: view.game.handNo + 1 }) : '';
  scoreEl.replaceChildren();
  if (!view || view.you < 0) return;
  const me = view.you;
  const spot = make('span', 'cg-spot');
  spot.dataset.spot = String(me);
  scoreEl.append(spot, make('span', 'cg-name', T.you), pointsSlip(view.game.scores[me], { full: true }));
  const note = statusNote(me);
  if (note) scoreEl.append(note);
  scoreEl.setAttribute('aria-label', `${T.you}: ${view.game.scores[me]} / ${LIMIT}`);
}




function drawSeats() {
  seatsEl.replaceChildren();
  if (!view) return;
  const g = view.game;
  const h = g.hand;
  const n = g.opts.players;
  const watching = view.you < 0;
  for (let k = watching ? 0 : 1; k < n; k++) {
    const s = watching ? k : (view.you + k + n) % n;
    const chair = make('div', 'cg-chair');
    chair.dataset.seat = String(s);
    chair.classList.toggle('turn', !h.over && h.turn === s);
    chair.classList.toggle('out', !!g.out[s]);
    const who = make('div', 'cg-who');
    who.append(nameTag(s), pointsSlip(g.scores[s]));
    const note = statusNote(s);
    who.title = seatName(s);
    
    if (note && (g.out[s] || n - (watching ? 0 : 1) === 1 || layout.mode === 'wide')) who.append(note);
    chair.append(who);
    if (!g.out[s]) {
      const fan = make('div', 'cg-fan');
      const backs = make('div', 'cg-backs');
      const seen = (h.known[s] || []).slice(0, h.counts[s]);
      const step = fanStep({ width: layout.chairW - 16, card: layout.small, n: h.counts[s] });
      backs.style.setProperty('--tuck', `${step - layout.small}px`);
      for (let c = 0; c < h.counts[s]; c++) {
        const face = seen[c - (h.counts[s] - seen.length)];
        const el = face ? cardEl(face) : cardEl('back', { faceDown: true });
        el.classList.toggle('closed', !face);
        el.style.setProperty('--i', String(c));
        backs.append(el);
      }
      backs.setAttribute('aria-label', [fill(T.cardsN, { n: h.counts[s] }), ...seen.map((c) => `${T.seenTaking} ${nameOfCard(c)}`)].join(', '));
      const spot = make('span', 'cg-spot');
      spot.dataset.spot = String(s);
      fan.append(backs, spot);
      chair.append(fan);
    }
    chair.setAttribute('aria-label', `${seatName(s)}: ${g.scores[s]} / ${LIMIT}, ${fill(T.cardsN, { n: h.counts[s] })}`);
    seatsEl.append(chair);
  }
}


function throwOf(id) {
  let x = 7;
  for (const ch of String(id)) x = (x * 31 + ch.charCodeAt(0)) % 1009;
  return { tilt: (x % 15) - 7, dx: ((x >> 2) % 13) - 6, dy: ((x >> 4) % 11) - 5 };
}


function drawCentre() {
  centreEl.replaceChildren();
  if (!view) return;
  const h = view.game.hand;
  const turn = myTurn() && h.phase === 'draw';
  const stock = make('div', 'cg-stock');
  stock.style.setProperty('--deep', `${Math.min(8, Math.ceil(h.stockCount / 4))}px`);
  const sc = cardEl('back', { kind: 'pile', faceDown: true, onClick: turn ? () => doAction({ type: 'draw', from: 'stock' }) : null });
  if (turn) sc.classList.add('can');
  sc.setAttribute('aria-label', `${T.stock} (${h.stockCount})${turn ? ` - ${T.drawStock}` : ''}`);
  stock.append(sc, make('span', 'cg-count', String(h.stockCount)), make('span', 'cg-side-label', T.stock));

  const pile = make('div', 'cg-pile');
  const top = h.pile[h.pile.length - 1];
  const canTake = turn && !!top;
  if (!top) pile.append(make('span', 'cg-bare'));
  
  for (const c of h.pile.slice(-4, -1)) {
    const under = cardEl(c, { kind: 'pile' });
    const t = throwOf(c);
    under.classList.add('under');
    under.style.setProperty('--tilt', `${t.tilt * 1.4}deg`);
    under.style.setProperty('--dx', `${t.dx}px`);
    under.style.setProperty('--dy', `${t.dy}px`);
    under.setAttribute('aria-hidden', 'true');
    pile.append(under);
  }
  if (top) {
    pile.style.setProperty('--tilt', `${throwOf(top).tilt / 2.5}deg`);
    const tc = cardEl(top, { kind: 'pile', onClick: canTake ? () => doAction({ type: 'draw', from: 'pile' }) : null });
    tc.classList.add('top');
    if (canTake) { tc.classList.add('can'); tc.setAttribute('aria-label', `${T.takePile}: ${cardName(T, top)}`); }
    if (echoed(top)) tc.classList.add('echo');
    pile.append(tc);
  }
  pile.append(make('span', 'cg-side-label', top ? T.pile : `${T.pile}: ${T.pileEmpty}`));
  centreEl.append(stock, pile);
}

function drawHand() {
  
  
  const hadFocus = tableFocus;
  const slide = closeUp && !reducedMotion();
  const was = {};
  if (slide) for (const el of handEl.querySelectorAll('[data-id]')) was[el.dataset.id] = el.getBoundingClientRect();
  handEl.replaceChildren();
  if (!view || view.you < 0) return;
  const h = view.game.hand;
  const cards = places.filter(Boolean);
  if (!cards.length) return;
  const canThrow = myTurn() && h.phase === 'discard' && !view.echo;
  
  const meldOf = new Map();
  bestMelds(cards).melds.forEach((m, k) => { for (const c of m) meldOf.set(c, k); });
  cursor = clampCursor(cursor, cards.length);
  const els = new Map();
  cards.forEach((c, i) => {
    const el = cardEl(c, { kind: 'hand', onClick: canThrow ? () => { cursor = i; doAction({ type: 'discard', card: c }); } : null });
    el.dataset.i = String(i);
    
    if (canThrow) el.tabIndex = i === cursor ? 0 : -1;
    el.classList.toggle('meld', meldOf.has(c));
    if (h.drawn && h.drawn.card === c) el.classList.add('drawn');
    el.dataset.id = c;
    if (echoed(c)) el.classList.add('echo');
    els.set(c, el);
  });
  let incoming = view.echo?.incoming || 0;
  places.forEach((c, k) => {
    if (c) {
      const next = (k + 1) % layout.handCols ? places[k + 1] : null;
      els.get(c).classList.toggle('joined', !!next && meldOf.has(c) && meldOf.get(c) === meldOf.get(next));
      handEl.append(els.get(c));
    } else if (incoming > 0) {
      
      incoming -= 1;
      const el = cardEl('back', { kind: 'hand', faceDown: true });
      el.classList.add('echo', 'incoming');
      handEl.append(el);
    } else handEl.append(make('div', 'cg-place'));
  });
  if (hadFocus) handEl.querySelector('button[tabindex="0"]')?.focus({ preventScroll: true });
  if (slide) {
    for (const [c, el] of els) {
      const now = el.getBoundingClientRect();
      if (!was[c] || Math.hypot(was[c].x - now.x, was[c].y - now.y) < 2) continue;
      el.animate([{ transform: `translate(${was[c].x - now.x}px, ${was[c].y - now.y}px)` }, { transform: 'none' }],
        { duration: 260, delay: 140, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    }
  }
}


const echoed = (c) => !!view?.echo && view.echo.cards.includes(c);


function drawActions() {
  actionsEl.replaceChildren();
  if (!view || view.you < 0) return;
  const h = view.game.hand;
  const cut = myCut();
  if (cut) {
    const b = make('button', 'cg-btn cg-cut primary');
    b.type = 'button';
    
    skin(b, 'button_primary', 'check');
    b.dataset.action = 'cut';
    b.disabled = waitingAnswer;
    
    b.title = cut.conga ? T.cutConga : cut.points === 0 ? T.cutAll : fill(T.cutHint, { n: cut.points });
    const words = make('span', 'cg-cut-words', T.cut);
    words.append(make('small', '', cut.conga ? T.congaTag : cut.points === 0 ? `${T.allCombined}: -10` : fill(T.leftNow, { n: cut.points })));
    b.append(words);
    b.addEventListener('click', () => doAction({ type: 'cut' }));
    actionsEl.append(b);
    return;
  }
  if (h.mine.length && !h.over) actionsEl.append(make('span', 'cg-loose', fill(T.leftNow, { n: bestMelds(h.mine).points })));
}


function drawMate() {
  const h = view?.game.hand;
  const spot = h && !h.over ? playEl.querySelector(`[data-spot="${h.turn}"]`) : null;
  const fresh = mateEl.hidden;
  mateEl.hidden = !spot;
  if (!spot) return;
  const a = playEl.getBoundingClientRect();
  const b = spot.getBoundingClientRect();
  if (fresh) mateEl.style.transition = 'none';
  mateEl.style.transform = `translate(${Math.round(b.x - a.x)}px, ${Math.round(b.y - a.y)}px)`;
  if (fresh) { void mateEl.offsetWidth; mateEl.style.transition = ''; }
}


function padTitle() {
  const g = view.game;
  if (g.over) return statusText();
  const R = g.hand.result;
  const mine = R.cutter === view.you && view.you >= 0;
  if (R.conga) return mine ? T.youConga : fill(T.congaBy, { who: seatName(R.cutter) });
  return mine ? T.youCut : fill(T.cutBy, { who: seatName(R.cutter) });
}


function drawResult() {
  const h = view?.game.hand;
  if (!h?.over) resultReady = false;
  const open = !!(h?.over && h.result && resultReady);
  const wasOpen = !resultEl.hidden;
  resultEl.hidden = !open;
  playEl.classList.toggle('is-over', open);
  if (!open) return;
  const g = view.game;
  const R = h.result;
  $('result-head').textContent = padTitle();
  const group = (ids, cls, label) => {
    const row = make('div', `cg-group ${cls}`);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', label);
    for (const c of ids) row.append(cardEl(c, { kind: 'pad' }));
    return row;
  };
  $('result-lines').replaceChildren(...R.shows.map((sh, i) => {
    const line = make('section', 'cg-line');
    line.style.setProperty('--i', String(i));
    
    if (wasOpen) line.style.animation = 'none';
    line.classList.toggle('out', !!g.out[sh.seat]);
    const top = make('div', 'cg-line-top');
    top.append(make('span', 'cg-name', seatName(sh.seat)));
    if (sh.seat === R.cutter) top.append(make('span', 'cg-mark', R.conga ? T.congaTag : T.cutterTag));
    const note = statusNote(sh.seat);
    if (note) { note.className = 'cg-mark'; top.append(note); }
    const adds = make('span', 'cg-adds', sh.points > 0 ? `+${sh.points}` : String(sh.points));
    adds.classList.toggle('minus', sh.points < 0);
    if (sh.points < 0) adds.title = T.allCombined;
    const total = make('strong', 'cg-total', String(g.scores[sh.seat]));
    total.setAttribute('aria-label', `${T.colTotal}: ${g.scores[sh.seat]} / ${LIMIT}`);
    top.append(adds, total);
    const cards = make('div', 'cg-line-cards');
    for (const m of sh.melds) cards.append(group(sortedHand(m), 'gold', T.colCombos));
    if (sh.laid.length) cards.append(group(sh.laid, 'laid', T.colLaid));
    if (sh.left.length) cards.append(group(sortedHand(sh.left), 'loose', T.colLoose));
    line.append(top, cards);
    return line;
  }));
  const prize = $('prize');
  prize.textContent = g.over ? prizeLine : '';
  prize.hidden = !prize.textContent;
}


function showResult() {
  if (!view?.game.hand.over || resultReady) return;
  resultReady = true;
  draw();
  if (usedKeys && !menuOpen() && !atTitle()) focusPlay();
}


let dealNo = 0;
let dealtKey = '';
async function dealIn() {
  dealNo += 1;
  const mine = dealNo;
  playEl.classList.remove('dealing');
  if (reducedMotion()) return;
  playEl.classList.add('dealing');   
  await new Promise((r) => { afterBoot(r); });
  await new Promise((r) => { whenPlaying(r); });
  if (mine !== dealNo) return;
  playEl.classList.remove('dealing');
  const stock = rectOf(centreEl.querySelector('.cg-stock .cg-card'));
  if (!stock) return;
  
  const fans = [...[...seatsEl.querySelectorAll('.cg-backs')].map((b) => [...b.children]), [...handEl.querySelectorAll('.cg-card')]];
  const cards = Array.from({ length: HAND_SLOTS }, (_, k) => fans.map((f) => f[k])).flat().filter(Boolean);
  await Promise.all(cards.map((el, k) => {
    const r = rectOf(el);
    if (!r) return null;
    const dx = stock.x + stock.w / 2 - (r.x + r.w / 2);
    const dy = stock.y + stock.h / 2 - (r.y + r.h / 2);
    return el.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(7deg)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 },
    ], { duration: 320, delay: k * (cards.length > 16 ? 34 : 55), easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }).finished.catch(() => {})
      .then(() => { if (k % 4 === 0) sfx.play('card'); });
  }));
}

function dealIfNew() {
  const h = view?.game.hand;
  const key = h ? `${gameRound}/${view.game.handNo}` : '';
  if (key === dealtKey) return null;
  dealtKey = key;
  
  if (!h || h.over || h.turns > 0 || h.phase !== 'draw') { dealNo += 1; playEl.classList.remove('dealing'); return null; }
  return dealIn().catch(() => {});
}

function statusText() {
  if (!view) return settings.mode === 'room' && room.active ? T.waitingHost : '';
  const g = view.game;
  
  
  if (watcher() && !g.over) return T.watching;
  if (settings.mode === 'room' && view.seats.includes('')) return T.waiting;
  if (g.over) {
    if (view.you < 0) return fill(T.winsGame, { who: seatName(g.winner) });
    return g.winner === view.you ? T.youWinGame : T.youLoseGame;
  }
  const h = g.hand;
  if (h.over) return fill(T.handOver, { n: g.handNo + 1 });
  if (view.you >= 0 && g.out[view.you]) return T.youOut;
  if (h.turn === view.you) {
    if (h.phase === 'draw') return T.yourTurnDraw;
    return myCut() ? T.yourTurnDiscard : T.yourTurnDiscardNoCut;
  }
  return fill(T.turnOf, { who: seatName(h.turn) });
}

function draw() {
  
  const at = document.activeElement;
  tableFocus = [handEl, centreEl, actionsEl].some((el) => el.contains(at)) || (tableFocus && usedKeys && (!at || at === document.body));
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === settings.mode));
  for (const b of document.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === settings.size));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === settings.level));
  reengEl.checked = settings.reenganche;
  roomEl.hidden = settings.mode !== 'room';
  $('room-start').hidden = room.active;
  $('room-live').hidden = !room.active;
  document.getElementById('new-room-code')?.toggleAttribute('hidden', !(room.active && net?.hosting));
  $('room-code').textContent = room.code ?? '-';
  const watching = watcher();
  reengEl.disabled = isGuest() || watching;
  
  $('copy-link').hidden = watching;
  const watchersEl = $('watchers');
  watchersEl.textContent = watchingLabel(T.watchers, room.active ? (net?.watchers ?? 0) : 0);
  watchersEl.hidden = !watchersEl.textContent;
  
  handEl.hidden = watching;
  actionsEl.hidden = watching;
  statusEl.textContent = statusText();
  
  $('new-game').hidden = watching;
  again.update(!!view?.game.over && !watching);
  drawProgress();
  measure();
  drawHeads();
  drawSeats();
  drawCentre();
  drawHand();
  drawActions();
  drawMate();
  drawResult();
  const h = view?.game.hand;
  nextEl.hidden = !(view && h && h.over && !view.game.over && !isGuest() && !watching);
  if (tableFocus && document.activeElement === document.body && myTurn() && !menuOpen() && !atTitle()) focusPlay();
  fit.refit();
}



function drawProgress() {
  const solo = settings.mode === 'bot';
  $('goal').hidden = !solo;
  const tips = solo ? helpLines(PW, record, settings.level) : [];
  const tipEl = $('tip');
  tipEl.hidden = tips.length === 0 || !view?.game.over;
  tipEl.textContent = tips.join(' ');
  if (!solo) return;
  $('goal-line').textContent = nextGoal(PW, record);
  const f = goalFill(PW, record);
  $('goal-fill').style.width = `${Math.round(f.share * 100)}%`;
  $('goal-count').textContent = f.text;
  const btn = $('prizes-btn');
  btn.textContent = prizesOpen ? PW.close : PW.open;
  btn.setAttribute('aria-expanded', String(prizesOpen));
  $('prizes').hidden = !prizesOpen;
  $('prize-list').replaceChildren(...prizeLines(PW, record).map((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    return li;
  }));
}


function finished() {
  if (!view || finishedRound === gameRound) return;
  finishedRound = gameRound;
  const g = view.game;
  const me = view.you;
  if (me < 0) return;
  const result = g.winner === me ? 'won' : 'lost';
  sfx.play(result === 'won' ? 'win' : 'lose');
  const turn = reportGate.take();
  if (turn) {
    const n = g.opts.players;
    
    const oppSeat = g.winner !== null && g.winner !== me ? g.winner : (me + 1) % n;
    const arg = twoSeatMatch({
      game: GAME_ID, seats: [view.seats[me], view.seats[oppSeat]], me: view.seats[me], result,
      isBot: (id) => isBot(id) || !id, cardFor: (id) => CARDS.get(id), online: settings.mode === 'room',
      startSeats: turn.startSeats ? [turn.startSeats[me], turn.startSeats[oppSeat]] : undefined,
      myDev: deviceId(), hosting: !!net?.hosting, seconds: (Date.now() - startedAt) / 1000,
    });
    if (arg) reportMatch(arg).catch(() => {});
    
    
    if (settings.mode === 'bot' && view.seats.some((s) => isBot(s)) && !cheatDeal) {
      const before = record;
      record = recordAfter(record, { result, level: settings.level, clean: cleanThisGame });
      save(RECORD_KEY, record);
      prizeLine = newPrizes(PW, before, record).map((name) => fill(PW.newPrize, { name })).join(' ');
      draw();
    }
  }
  const conga = (g.events || []).some((e) => e.kind === 'conga');
  trackEvent('conga_finished', {
    mode: settings.mode, players: g.opts.players, level: settings.level, reenganche: g.opts.reenganche,
    result, conga, score: g.scores[me], hands: g.handNo + 1,
  });
}


function restartSolo() {
  if (settings.mode === 'room') return;
  newMatch();
}

for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', () => {
    const mode = b.dataset.mode;
    if (mode === settings.mode) return;
    ui.play('toggleOn');
    if (settings.mode === 'room') leaveRoom();
    if (mode === 'bot') { backToComputer(); return; }
    soloKept = match ? { match, setup: setupKey() } : null;
    settings.mode = mode;
    stopTimers();
    match = null;
    view = null;
    draw();
  });
}
for (const b of document.querySelectorAll('[data-size]')) {
  b.addEventListener('click', () => {
    if (room.active) return;
    settings.size = Number(b.dataset.size);
    persist();
    ui.play('toggleOn');
    if (settings.mode === 'bot') restartSolo(); else draw();
  });
}
for (const b of document.querySelectorAll('[data-level]')) {
  b.addEventListener('click', () => {
    settings.level = b.dataset.level;
    persist();
    ui.play('toggleOn');
    if (settings.mode === 'bot') restartSolo();
    else if (match && !isGuest()) {
      
      match = { ...match, seats: match.seats.map((s) => (isBot(s) ? `bot:${settings.level}#${s.split('#')[1]}` : s)) };
      refresh();
    }
  });
}
reengEl.addEventListener('change', () => {
  settings.reenganche = reengEl.checked;
  persist();
  ui.play(reengEl.checked ? 'toggleOn' : 'toggleOff');
  if (settings.mode === 'bot') restartSolo(); else if (room.active && net?.hosting) newMatch();
});
nextEl.addEventListener('click', () => { if (!isGuest()) dealNext(); });
$('new-game').addEventListener('click', () => {
  if (watcher()) return;
  ui.play('tap');
  if (isGuest()) { net.propose({ type: 'rematch' }); closeMenu(); return; }
  if (match && settings.mode === 'room') { nextGame(); closeMenu(); return; }
  if (settings.mode === 'room') { flash(T.waiting); return; }
  newMatch();
  closeMenu();
});
window.addEventListener('resize', () => draw());
$('goal-head').textContent = PW.goal;
$('prizes-head').textContent = PW.prizes;
$('prizes-btn').addEventListener('click', () => { prizesOpen = !prizesOpen; ui.play(prizesOpen ? 'toggleOn' : 'toggleOff'); drawProgress(); });


const codeOf = (id) => String(id ?? '').replace(/^fcg-/i, '').toUpperCase();
const freshMatch = (m) => m.game.handNo === 0 && m.game.hand.turns === 0 && m.game.hand.phase === 'draw';

function onProposal(action, from) {
  if (!match) return;
  if (action.type === 'rematch') {
    if (match.game.over) { nextGame(); }
    else net?.publish();
    return;
  }
  const r = act(match, from, action);
  
  
  if (r.error) { net?.refuse(from); return; }
  match = r.match;
  sounds(match.game.events, match.game.over);
  noteEvents(match.game.events);
  refresh();
}

function onView(v, meta = {}) {
  
  const before = confirmedView ?? view;
  const echoed = confirmedView ? view.echo : null;
  clearEcho();
  waitingAnswer = false;
  view = v;
  if (echoed && meta?.nack) rollBack();
  
  
  settings.size = v.game.opts.players;
  settings.reenganche = v.game.opts.reenganche;
  if (!before || (v.game.handNo === 0 && before.game.handNo > 0) || (before.game.over && !v.game.over)) {
    gameRound += 1;
    reportGate.begin(v.seats);
    startedAt = Date.now();
  }
  if (!before || v.game.handNo !== before.game.handNo) lastFlash = '';
  noteEvents(v.game.events);
  
  const last = v.game.events[v.game.events.length - 1];
  const heard = echoed && !meta?.nack && last && last.seat === v.you && last.kind === echoed.type;
  if (before && !heard && JSON.stringify(before.game.events) !== JSON.stringify(v.game.events)) sounds(v.game.events, v.game.over);
  draw();
  dealIfNew();
  
  if (!before && !$('options').hidden) closeMenu(false);
  if (v.game.hand.over) {
    const hand = v.game.handNo;
    setTimeout(() => { if (view?.game.hand.over && view.game.handNo === hand) showResult(); }, 700);
  }
  if (v.game.over) finished();
}

function startNet() {
  if (net) return net;
  net = createNet({
    
    
    viewFor: (peer) => (match ? viewForPeer(match, peer) : null),
    onView,
    
    save: () => ({ state: { match, view: confirmedView ?? view, startedAt }, over: !!view?.game.over }),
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
      
      if (match.seats.includes(who)) { net?.publish(); return; }
      if (freshMatch(match)) {
        const seats = seatsWith(match.seats, who, false);
        if (seats !== match.seats) {
          stopTimers();
          begin(createMatch({ seats, reenganche: match.game.opts.reenganche, seed: freshSeed() }));
          return;
        }
      } else if (match.seats.includes('') && match.game.opts.players === 2) {
        
        stopTimers();
        begin(createMatch({ seats: seatsWith(match.seats, who, false), reenganche: match.game.opts.reenganche, seed: freshSeed() }));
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
        begin(createMatch({ seats, reenganche: match.game.opts.reenganche, seed: freshSeed() }));
        return;
      }
      seats[k] = `bot:${settings.level}#${k}`;
      match = { ...match, seats };
      refresh();
    },
    onStatus: (kind, detail) => {
      if (kind === 'open') flash(T.waiting, 4000);
      else if (kind === 'joined' && !room.watching) { flash(T.joined); if (net?.hosting && !$('options').hidden) closeMenu(false); }
      else if (kind === 'failed') flash(T.badCode, 4000);
      else if (kind === 'away') flash(awayWords(lang), 6000);
      
      else if (kind === 'host' && detail && !detail.iAmHost && match) { match = null; stopTimers(); }
      else if (kind === 'host' && detail?.iAmHost && view && !match) {
        
        
        
        const seats = view.seats.map((s, i) => (s === detail.previousHost || !s ? `bot:${settings.level}#${i}` : s));
        settings.size = seats.length;
        flash(T.hostLeft, 5000);
        begin(createMatch({ seats, reenganche: view.game.opts.reenganche, seed: freshSeed() }));
        return;
      }
      draw();
    },
  });
  return net;
}

function openRoom() {
  if (!canPlayTogether()) { flash(T.noRooms, 4000); return; }
  room.active = true;
  settings.mode = 'room';
  const seats = settings.size === 2 ? [HOST, ''] : botSeats(settings.size, settings.level, HOST);
  begin(createMatch({ seats, reenganche: settings.reenganche, seed: freshSeed() }));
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


function resumeRoom(rec) {
  const saved = rec.state;
  if (!canPlayTogether() || !saved || (rec.hosting && !saved.match)) return false;
  stopTimers();
  settings.mode = 'room';
  room.active = true;
  room.me = rec.id;
  room.watching = rec.watch === true;
  room.code = codeOf(rec.hosting ? rec.id : rec.hostId);
  
  const done = rec.over ? gameRound + 1 : null;
  if (done !== null) finishedRound = done;
  startNet().resume(rec);
  if (rec.hosting) {
    begin(saved.match);
  } else {
    match = null;
    view = saved.view;
    gameRound += 1;
    if (view) reportGate.begin(view.seats);
    draw();
    dealIfNew();
    showResult();
  }
  startedAt = saved.startedAt ?? startedAt;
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
  const link = shareLinkFor(base, net.hosting ? net.id : `fcg-${room.code}`, {});
  shareLink({ link, gameName: GAME_NAME, code: room.code })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.copied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});



$('watch-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = `${location.origin}${location.pathname}`;
  const link = watchLinkFor(base, net.hosting ? net.id : `fcg-${room.code}`);
  shareLink({ link, gameName: GAME_NAME, code: room.code, text: fill(T.watchInvite, { game: GAME_NAME }) })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.watchCopied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});






const titleEl = $('title');

const SHEETS = ['menu', 'options'];
const mainEl = document.querySelector('main.cg');
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;
let usedKeys = false;
let menuReturn = null;         
function atTitle() { return document.body.classList.contains('at-title'); }
function openSheet() { return SHEETS.map($).find((el) => !el.hidden) ?? null; }
function menuOpen() { return !!openSheet(); }
const focusEl = (node) => node?.focus({ preventScroll: true });
const cursorEl = () => handEl.querySelector('button[tabindex="0"]') || handEl.querySelector('button[data-i]');

const focusPlay = () => focusEl(cursorEl() || centreEl.querySelector('button.can') || (!nextEl.hidden && nextEl)
  || (!again.el.hidden && again.el) || $('menu-btn'));


let heldPlay = [];
function whenPlaying(f) { if (atTitle() || menuOpen()) heldPlay.push(f); else f(); }
function resumePlay() { if (atTitle() || menuOpen()) return; const q = heldPlay; heldPlay = []; for (const f of q) f(); }

function showTitle() {
  document.body.classList.remove('title-leaving');
  document.body.classList.add('at-title');
  closeMenu(false);
  titleEl.hidden = false;
  mainEl.inert = true;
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
    resumePlay();
  };
  if (reducedMotion()) { done(); return; }
  document.body.classList.add('title-leaving');
  setTimeout(done, TITLE_OUT_MS);
}

function showSheet(id) {
  if (!menuOpen()) menuReturn = document.activeElement;
  for (const other of SHEETS) $(other).hidden = other !== id;
  mainEl.inert = id === 'menu';
  playEl.inert = id !== 'menu';
}
function openOptions() {
  showSheet('options');
  ui.play(menuCue('menu-options'));
  focusEl($('options').querySelector('[data-mode][aria-pressed="true"]'));
}
function openMenu() {
  if (menuOpen() || atTitle()) return;
  showSheet('menu');
  ui.play('open');
  focusEl($('menu-resume'));
}
function closeMenu(restore = true) {
  if (!menuOpen()) return;
  for (const id of SHEETS) $(id).hidden = true;
  mainEl.inert = false;
  playEl.inert = false;
  
  if (settings.mode === 'room' && !room.active) backToComputer();
  if (restore) {
    
    if (menuReturn && menuReturn !== document.body && document.contains(menuReturn) && menuReturn.getClientRects().length) focusEl(menuReturn);
    else focusPlay();
  }
  if (!atTitle()) resumePlay();
}



$('start').addEventListener('click', () => { ui.play(menuCue('start')); leaveTitle(() => { if (usedKeys || !coarse()) focusPlay(); }); });
$('see-options').addEventListener('click', () => leaveTitle(openOptions));
$('menu-btn').addEventListener('click', openMenu);
$('menu-resume').addEventListener('click', () => { ui.play(menuCue('menu-resume')); closeMenu(); });
$('menu-new').addEventListener('click', () => { closeMenu(false); $('new-game').click(); focusPlay(); });
$('menu-options').addEventListener('click', openOptions);
$('options-close').addEventListener('click', () => { ui.play('back'); closeMenu(); });
$('menu-title').addEventListener('click', () => { ui.play(menuCue('menu-title')); showTitle(); });

for (const id of SHEETS) $(id).addEventListener('click', (ev) => { if (ev.target === $(id)) { ui.play('back'); closeMenu(); } });


function navList() {
  if (atTitle()) return TITLE_BUTTONS.map($);
  if (!$('menu').hidden) return MENU_BUTTONS.map($);
  return [...(openSheet() ?? playEl).querySelectorAll('button, select, input, summary')]
    .filter((b) => !b.disabled && b.getClientRects().length && b.tabIndex >= 0);
}

document.addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (/^(Arrow|Tab$|Enter$|Escape$| $)/.test(ev.key)) usedKeys = true;
  if (ev.defaultPrevented) return;
  if (ev.key === 'Escape') {
    if (atTitle()) return;
    ev.preventDefault();
    if (menuOpen()) { ui.play('back'); closeMenu(); return; }
    openMenu();
    return;
  }
  const word = navKey(ev.key);
  if (!word) return;
  const t = ev.target;
  if (t?.tagName === 'SELECT' || t?.tagName === 'INPUT') return;
  ev.preventDefault();
  
  if (handEl.contains(t) && t.dataset?.i !== undefined && !menuOpen()) {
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
  usedKeys = true;
  let t = document.activeElement;
  if (!t || t === document.body) {
    if (atTitle()) focusEl($('start'));
    else if (!$('menu').hidden) focusEl($('menu-resume'));
    else if (menuOpen()) focusEl($('options-close'));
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


function fillTitleFan() {
  const run = $('title-run');
  if (!run || !atlas || run.childElementCount) return;
  CONGA_CARDS.forEach((id, i) => {
    const el = makeCard(document, atlas, id, { width: 52, className: 'cg-title-c' });
    el.style.setProperty('--i', String(i));
    run.append(el);
  });
}



wireMusicButton({ music, sound: () => ui.play(music.isOn() ? 'toggleOn' : 'toggleOff') });
wireTrackButton({ music, names: MUSIC_NAMES, lang });
mountLevelChip(document.querySelector('.studio-bar'), { share: 'Congawise' });



const linkRoom = roomFromHref(location.href);
const seatBefore = savedSeat();


afterBoot(() => countPlay('conga', { isHost: !linkRoom && !seatBefore }));



const atlasReady = loadAtlas(DECK_URL).then((a) => { atlas = a; draw(); fillTitleFan(); }).catch(() => {  });
Promise.race([atlasReady, new Promise((r) => { setTimeout(r, 4000); })]).then(() => { fit.refit({ grow: true }); bootDone(); });

function boot() {
  
  
  
  const framed = document.documentElement.classList.contains('framed');
  if (showsTitle(params, { linkRoom: !!linkRoom || !!seatBefore, framed })) showTitle();
  else { document.body.classList.remove('at-title'); titleEl.hidden = true; }
  if (seatBefore && resumeRoom(seatBefore)) return;
  if (linkRoom) {
    settings.mode = 'room';
    if (!joinRoom(linkRoom.code, { watch: linkRoom.role === ROLE.WATCH })) { settings.mode = 'bot'; newMatch({ cheats: true }); }
    return;
  }
  if (params.get('mode') === 'room') { settings.mode = 'room'; draw(); showSheet('options'); return; }
  newMatch({ cheats: true });
}
boot();



afterBoot(() => {
  if (atTitle() && (usedKeys || !coarse()) && document.activeElement === document.body) focusEl($('start'));
});

trackEvent('game_start', { game: GAME_ID, mode: settings.mode, players: settings.size });



globalThis.congawise = Object.freeze({
  ready: () => !!view,
  mode: () => settings.mode,
  size: () => (view ? view.game.opts.players : settings.size),
  view: () => (view ? JSON.parse(JSON.stringify(view)) : null),
  myTurn: () => myTurn(),
  canCut: () => !!myCut(),
  status: () => statusEl.textContent,
  flash: () => flashEl.textContent,
  scores: () => (view ? view.game.scores.slice() : null),
  over: () => !!view?.game.over,
  atlas: () => !!atlas,
  room: () => ({ ...room, hosting: !!net?.hosting, seats: view ? view.seats.slice() : [], watchers: net?.watchers ?? 0, watcher: watcher() }),
  act: (a) => doAction(a),
  deal: () => { if (!isGuest()) dealNext(); },
});
