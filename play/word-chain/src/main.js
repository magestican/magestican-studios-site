





















import { pageLang } from './lang.js';
import { LANGS, LINKS, defaultLink, isLink } from '../../../web-engine/wordchain/wordchainLang.js';
import { loadDict, display } from '../../../web-engine/wordchain/wordchainDict.js';
import { needed, winner } from '../../../web-engine/wordchain/wordchainRules.js';
import { chooseWord, LEVELS, seededRng } from '../../../web-engine/wordchain/wordchainBot.js';
import {
  SOLO, TIMERS, DEFAULT_TIMER, createMatch, replayMatch, applyAction, withToken, seatsWith,
  rematch, isMyTurn, seatOf, sanitiseMatch,
} from '../../../web-engine/wordchain/wordchainMatch.js';
import { applyGameName, localGameName } from '../../../web-engine/i18n/gameNames.js';
import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { startVersionChecker } from '../../../web-engine/updater/versionChecker.js';
import { reportMatch, PROGRESS_EVENT } from '../../../web-engine/progress/report.js';
import { CARDS, deviceId } from '../../../web-engine/progress/peerCards.js';
import { twoSeatMatch, createReportGate } from '../../../web-engine/progress/matchArgs.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import { shareLinkFor } from '../../../web-engine/words/coop.js';
import { shareBase } from './shareBase.js';
import { ROLE, roomFromHref, watchLinkFor, watchingLabel } from '../../../web-engine/net/watchers.js';
import { roomPresence } from '../../shared/net/roomPresence.js';
import { createTrackMusic, MUSIC_KEY } from '../../shared/audio/trackMusic.js';
import { t as sharedWords } from '../../../web-engine/i18n/tr.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { uiSoundOn } from '../../../web-engine/brand/uiSoundPref.js';
import { wireTrackButton } from '../../shared/ui/trackButton.js';
import { mountPlayAgain } from '../../shared/ui/playAgain.js';
import { fitScreen, bootDone, afterBoot } from '../../shared/ui/fitScreen.js';
import { wireMusicButton } from '../../shared/ui/musicButton.js';
import { mountLevelChip } from '../../../web-engine/progress/levelChip.js';
import { countPlay } from '../../../web-engine/stats/firebaseLeaderboard.js';
import { stringsFor, fill, TITLE_TRAIN, LANG_NAMES, PLACE_NAMES } from './strings.js';
import { createDaily } from './dailyPage.js';
import { dailyStrings } from './dailyStrings.js';
import { createDeadEnd } from './deadEndPage.js';
import { DEAD_STRINGS } from './deadEndStrings.js';
import { dayNumber } from './daily.js';
import { createStage, setClock, toLastCar, trainCars } from './stage.js';
import { createTravel } from './travel.js';
import { AWAY, RING, STOP_WORDS, computerWord, gameOf, hookOn, judgeRide, newRide, openRide, pack, placeOf, rideKey, stopOf, wishLine, wordFor } from './ride.js';
import { createPlaceSound } from './placeSound.js';
import { MUSIC_NAMES, trackAt, startWithFirstPress } from './music.js';
import { wordThatFitted } from './lastWord.js';
import { asked, createAsk } from './meant.js';
import { placeFor, placesIn } from './places.js';
import { createNet, canPlayTogether, fetchPeer } from './net.js';
import { forgetRoomCode, savedSeat } from './net.js';
import { friendGone, wonByLeaving, greeting } from './roomEnd.js';
import { cheer } from './cheer.js';
import { awayWords } from '../../../web-engine/net/roomSeat.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import {
  progressWords, nextGoal, goalFill, prizeCount, prizeLines, newPrizes, recordAfter, helpLines, cleanRecord, earnedPrizes, PRIZES,
} from './progress.js';
import {
  showsTitle, TITLE_BUTTONS, MENU_BUTTONS, navKey, stepFocus, STEP, resumeDeadline, canPauseClock, padHeld,
  padPresses, PAD_KEY, MENU_CUES, MENU_GAINS, menuCue, screenOf, oneBack,
} from './menuNav.js';

const GAME_ID = 'word-chain';
const SETTINGS_KEY = 'relaywise-settings-v1';

const RECORD_KEY = 'relaywise-record-v1';

const RIDE_KEY = 'relaywise-ride-v1';
const BOT = 'bot';
const GUEST = 'guest';        
const HOST = 'host';          
const GUEST_GRACE_MS = 1500;  
const TICK_FROM = 5;      

const lang = pageLang();
const siteLang = lang === 'zh' ? 'zh-Hans' : lang; 

const music = createTrackMusic({
  game: 'word-chain', lang, homeLang: 'ko', trackIds: ['main', 'local', 'snow'],
  manifestUrl: new URL('../assets/music/music.json', import.meta.url),
});

const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), ['word', 'wordThem', 'depart', 'arrive', 'win', 'lose'], { word: 4, wordThem: 4 });



const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES, {}, Math.random, MENU_GAINS);
const T = stringsFor(lang);
applyGameName(GAME_ID, document, siteLang);
initAnalytics({ page: GAME_ID });
startVersionChecker({ versionUrl: './version.json', label: 'A new version of Relaywise is available.' });

const $ = (id) => document.getElementById(id);
const statusEl = $('status');
const needEl = $('need');
const flashEl = $('flash');
const chainEl = $('chain');
const countEl = $('count');
const inputEl = $('word');
const sendEl = $('send');
const formEl = $('word-form');
const clockEl = $('clock');
const signEl = $('sign');
const wordLangEl = $('word-lang');
const linkEl = $('link');
const timerEl = $('timer');
const newGameEl = $('new-game');

const again = mountPlayAgain({ anchor: statusEl, source: newGameEl, scroll: false });
const giveUpEl = $('give-up');

const running = () => !!state && !state.game.over && wordsNow() > 0;
const ask = { newGame: createAsk({ risks: running }), giveUp: createAsk({ risks: running }) };


document.documentElement.lang = lang === 'pt' ? 'pt-BR' : siteLang;
for (const el of document.querySelectorAll('[data-t]')) {
  const v = T[el.dataset.t];
  if (v) el.textContent = v;
}
for (const el of document.querySelectorAll('[data-t-ph]')) {
  const v = T[el.dataset.tPh];
  if (v) { el.placeholder = v; el.setAttribute('aria-label', v); }
}
for (const el of document.querySelectorAll('[data-t-aria]')) el.setAttribute('aria-label', T[el.dataset.tAria]);
$('rules-link').href = T.rules;
const GAME_NAME = localGameName(GAME_ID, siteLang);
const P = progressWords(lang, T);
const D = dailyStrings(lang); 
$('sign-strip').textContent = D.nextStop;


const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {  } };

const params = new URLSearchParams(location.search);
const saved = load(SETTINGS_KEY, {});
const pick = (v, list, d) => (list.includes(v) ? v : d);
const pageWords = LANGS.includes(lang) ? lang : 'en';
const timerParam = params.get('timer') === null ? NaN : Number(params.get('timer'));
const settings = {
  mode: pick(params.get('mode'), ['bot', 'local', 'ride'], pick(saved.mode, ['bot', 'local', 'ride'], 'bot')),
  level: pick(params.get('level'), LEVELS, pick(saved.level, LEVELS, 'medium')),
  wordLang: pick(params.get('wl'), LANGS, pick(saved.wordLang, LANGS, pageWords)),
  link: null,
  timer: pick(timerParam, TIMERS, pick(saved.timer, TIMERS, DEFAULT_TIMER)),
};
settings.link = isLink(settings.wordLang, params.get('link')) ? params.get('link')
  : (isLink(settings.wordLang, saved.links?.[settings.wordLang]) ? saved.links[settings.wordLang] : defaultLink(settings.wordLang));

let wordLangChosen = LANGS.includes(saved.wordLang);
const linksChosen = { ...(saved.links ?? {}) };

let ownMode = settings.mode;
function intoRoomMode() {
  if (settings.mode !== 'room') ownMode = settings.mode;
  settings.mode = 'room';
  
  
  clockHeld = null;
}
const persist = () => save(SETTINGS_KEY, {
  mode: settings.mode === 'room' ? ownMode : settings.mode,
  level: settings.level,
  timer: settings.timer,
  ...(wordLangChosen ? { wordLang: settings.wordLang } : {}),
  links: linksChosen,
});

let record = cleanRecord(load(RECORD_KEY, {}));

let afterLines = [];

let afterStamps = new Map();

const stampOf = (i) => {
  const el = document.createElement('i');
  el.className = 'rw-ink';
  el.style.setProperty('--n', i);
  el.setAttribute('aria-hidden', 'true');
  return el;
};
function drawGoal() {
  $('goal-text').textContent = nextGoal(P, record);
  $('goal-fill').style.width = `${Math.round(goalFill(P, record).share * 100)}%`;
  $('prizes-open').textContent = prizeCount(P, record);
  const earned = earnedPrizes(record);
  const lines = prizeLines(P, record); 
  $('prizes-list').replaceChildren(...PRIZES.map(({ id }, i) => {
    const li = document.createElement('li');
    li.append(stampOf(i), P.names[i]);
    li.setAttribute('aria-label', lines[i]);
    li.classList.toggle('is-yours', earned.includes(id));
    return li;
  }));
}
$('goal-head').textContent = P.goal;
$('prizes-head').textContent = P.prizes;
drawGoal();

const seedParam = params.get('seed');
const rng = seedParam !== null ? seededRng(Number(seedParam) || 1) : Math.random;


const dicts = new Map();
function getDict(l) {
  if (!dicts.has(l)) dicts.set(l, loadDict(l).catch((e) => { dicts.delete(l); throw e; }));
  return dicts.get(l);
}


let match = null;
let state = null;
let fit = null; 


const stage = createStage();

let stops = 0;
const placeNow = (now = new Date()) => placeFor({ lang, day: dayNumber(now), month: now.getMonth() + 1, stops });
let trackBtn = null;
const musicOfPlace = (place = placeNow()) => {
  const next = trackAt({ lang, place, track: music.track() });
  if (next === music.track()) return; 
  music.setTrack(next);
  trackBtn?.refreshTrack();
};
const nextStop = () => { stops += 1; travel.leave(); stage.goTo(placeNow()); musicOfPlace(); };


const placeSound = createPlaceSound({ manifestUrl: new URL('../assets/ambience/places.json', import.meta.url), musicOn: () => music.isOn(), silenced: () => !uiSoundOn() });
const tunnelSfx = createGameSfx(new URL('../assets/ambience/', import.meta.url), ['tunnel'], { tunnel: 4 });
const travel = createTravel({ stage, line: () => (ride ? [...RING] : placesIn(new Date().getMonth() + 1)), hear: placeSound.hear, onTunnel: () => { if (placeSound.isOn()) tunnelSfx.play('tunnel'); } });
const placeShown = () => document.documentElement.dataset.place;
const byWords = (carriages, from = placeShown()) => { stage.jolt(); travel.start('words', from).then(() => travel.couple(carriages)); };
let dict = null;
let loading = false;
let net = null;
let botTimer = null;
let botBlanked = false;




let echo = null;
const ECHO_TIMEOUT_MS = 8000;         

const room = { active: false, me: null, peers: [], code: null, watching: false, gone: null };



const presence = roomPresence({
  game: 'wordchain',
  net: () => net,
  players: () => new Set([room.me, ...room.peers].filter(Boolean)).size || 1,
  ids: () => [room.me, ...room.peers].filter(Boolean),
});
const reportGate = createReportGate();
let startedAt = Date.now();

const me = () => (settings.mode === 'room' ? (room.me ?? HOST) : SOLO);


let ride = null;              
let rideFrom = null;          
let rideSaved = true;         
const rides = { ...load(RIDE_KEY, {}) };

const wordsNow = () => ride?.n ?? state?.game.chain.length ?? 0;
const rideState = () => ({ seats: [SOLO, BOT], game: gameOf(ride), broke: null });
function openTheRide() {
  ride = openRide(dict, match.link, rides[rideKey(match.lang, match.link)], rng) ?? newRide(dict, { link: match.link, rng });
  rideSaved = true;
  rideShown();
}

function rideShown() { state = rideState(); drawnWords = ride.n; }

function toRidePlace() {
  rideFrom = { n: stopOf(ride) * STOP_WORDS, place: placeOf(ride) };
  travel.leave();
  stage.goTo(rideFrom.place);
  musicOfPlace(rideFrom.place);
}
function rideOn({ ride: next, events }, own) {
  stopBot();
  ride = next;
  state = rideState();
  if (rideSaved) { rides[rideKey(ride.lang, ride.link)] = pack(dict, ride); save(RIDE_KEY, rides); }
  sfx.play(own ? 'word' : 'wordThem');
  if (events.stamped) ui.play('toggleOn'); 
  if (events.arrived) { sfx.play('arrive'); musicOfPlace(events.arrived); }
  afterChange();
  if (events.round) flash(T.rideRound, 6000);
  else if (events.stamped && !events.arrived) flash(T.rideDone, 3200);
}

function rideBot() {
  if (botTimer || ride.turn === 0 || screen() !== 'game') return;
  const answers = ride.own.at(-1) === true;
  botTimer = setTimeout(() => {
    botTimer = null;
    if (ride && ride.turn === 1 && screen() === 'game') rideOn(computerWord(dict, ride, { rng }), false);
  }, answers ? 700 + Math.floor(rng() * 800) : 450);
  draw();
}

function seatsForMode() {
  if (settings.mode === 'local') return [SOLO, SOLO];
  if (settings.mode === 'room') return [room.me ?? HOST, GUEST];
  return [SOLO, BOT];
}


const seatOwner = () => (state.seats[0] === state.seats[1] ? null : me());


async function rederive() {
  if (!dict || dict.lang !== match.lang) {
    loading = true;
    draw();
    try {
      dict = await getDict(match.lang);
    } finally {
      loading = false;
    }
  }
  if (settings.mode === 'ride') openTheRide(); else state = replayMatch(dict, match);
}

async function begin(m) {
  const rode = !!ride;
  ride = null;
  match = m;
  botBlanked = false;
  afterLines = [];
  await rederive();
  reportGate.begin(match.seats);
  startedAt = Date.now();
  clearEcho();
  if (titleOn) return;
  if (ride) toRidePlace();
  else if (rode) { travel.leave(); stage.goTo(placeNow()); musicOfPlace(); }
}

async function newMatch() {
  stopBot();
  await begin(createMatch({ seats: seatsForMode(), lang: settings.wordLang, link: settings.link, timer: settings.mode === 'ride' ? 0 : settings.timer }));
}


function nameOfSeat(seat) {
  
  if (settings.mode === 'local' || (settings.mode === 'room' && room.watching)) return seat === 0 ? T.p1 : T.p2;
  const id = state.seats[seat];
  if (settings.mode === 'bot' || ride) return id === BOT ? T.bot : T.you;
  return id === me() ? T.you : T.friendName;
}


const wordsSoFar = (n) => (n === 1 ? T.wordOne : fill(T.wordCount, { n }));


function resultHead() {
  const w = winner(state.game);
  if (settings.mode === 'local' || seatOf(state, me()) < 0) return fill(T.wins, { who: nameOfSeat(w) });
  return state.seats[w] === me() ? T.youWin : T.youLose;
}

let lastLines = [];

function resultLines(why) {
  const mineToKnow = settings.mode === 'local' || state.seats[state.game.loser] === me();
  const word = mineToKnow ? wordThatFitted(dict, state.game) : null;
  lastLines = [why, word && fill(T.couldPlay, { w: word }), ...afterLines].filter(Boolean);
  return lastLines;
}

function statusText() {
  if (loading || !state) return T.loading;
  const { game } = state;
  if (settings.mode === 'room') {
    if (!room.active) return '';
    if (!room.me) return T.connecting;
  }
  if (game.over) {
    
    const loserName = nameOfSeat(game.loser);
    const mine = loserName === T.you;
    let why = '';
    if (game.reason === 'left') why = T.friendLeft;
    else if (game.reason === 'timeout') why = mine ? T.myTimeout : fill(T.whyTimeout, { who: loserName });
    else if (game.reason === 'n') why = mine ? T.myN : fill(T.whyN, { who: loserName });
    else if (settings.mode === 'bot' && state.seats[game.loser] === BOT && botBlanked) why = T.botBlank;
    else why = mine ? T.myResign : fill(T.whyResign, { who: loserName });
    
    return [resultHead(), ...resultLines(why)].join(' ');
  }
  if (settings.mode === 'local') return fill(T.turnOf, { who: nameOfSeat(game.turn) });
  if (settings.mode === 'bot' || ride) return isMyTurn(state, SOLO) ? T.yourTurn : T.botThinking;
  if (room.watching) return T.watching;
  if (state.seats.includes(GUEST)) return T.waiting;
  if (seatOf(state, me()) < 0) return T.watching;
  
  
  
  if (echo) return T.checking;
  return isMyTurn(state, me()) ? T.yourTurn : T.theirTurn;
}


function drawStatus() {
  const text = statusText();
  const head = state?.game.over && !loading ? resultHead() : '';
  if (!head || !text.startsWith(head)) { statusEl.textContent = text; return; }
  statusEl.replaceChildren(Object.assign(document.createElement('span'), { className: 'rw-verdict', textContent: head }),
    ...lastLines.flatMap((line) => {
      const el = Object.assign(document.createElement('span'), { className: 'rw-line-of', textContent: line });
      if (afterStamps.has(line)) { el.classList.add('is-prize'); el.prepend(stampOf(afterStamps.get(line))); }
      return [' ', el];
    }));
}


function drawNeed() {
  needEl.replaceChildren();
  $('sign-strip').textContent = D.nextStop;
  needEl.classList.remove('is-long');
  if (!state || loading) return;
  if (state.game.over) {
    needEl.textContent = resultHead();
    needEl.classList.add('is-long');
    $('sign-strip').textContent = wordsSoFar(state.game.chain.length);
    return;
  }
  const need = needed(dict, state.game);
  needEl.classList.toggle('is-long', !need.length);
  if (!need.length) { needEl.textContent = T.anyWord; return; }
  signEl.setAttribute('aria-label', fill(T.startsWith, { x: need.join(' / ') }));
  need.forEach((x, k) => {
    if (k) needEl.append(document.createTextNode('/'));
    const chip = document.createElement('span');
    chip.className = 'wc-link';
    chip.lang = state.game.lang;
    chip.textContent = x;
    needEl.append(chip);
  });
}


let drawnWords = 0;
function drawChain() {
  if (!state) return;
  const { game } = state;
  const n = game.chain.length;
  const mineSeat = settings.mode === 'local' ? 0 : Math.max(0, seatOf(state, me()));
  const words = game.chain.map((entry) => display(dict, entry));
  const cars = trainCars({
    words: n ? words : ['?'], lang: game.lang, link: game.link,
    engine: !ride || ride.n === n || !n, 
    look: (k) => (k === n - 1 ? 'car_new' : (ride ? ride.own[k] : k % 2 === mineSeat) ? 'car' : 'car_friend'),
  });
  words.forEach((_, k) => cars[k].append(Object.assign(document.createElement('span'), { className: 'who', textContent: nameOfSeat(ride ? (ride.own[k] ? 0 : 1) : k % 2) })));
  if (echo) {
    
    const [li] = trainCars({ words: [echo.entry !== undefined ? display(dict, echo.entry) : echo.text], lang: game.lang, link: game.link, engine: false });
    li.classList.add('wc-checking');
    li.setAttribute('aria-busy', 'true');
    li.append(Object.assign(document.createElement('span'), { className: 'who', textContent: T.checking }));
    cars.push(li);
  }
  const count = wordsNow();
  const grown = count === drawnWords + 1;
  chainEl.replaceChildren(...cars);
  if (count !== drawnWords) chainEl.classList.toggle('has-shove', grown && n > 1);
  if (grown && n > 1) cars[n - 1].classList.add('is-new');
  if (ride && grown) byWords(count - rideFrom.n, rideFrom.place);
  else if (grown && n > 1) byWords(n - 1);
  drawnWords = count;
  toLastCar(chainEl);
}


const SHORT_NAME = { ko: '끝말잇기', ja: 'しりとり', vi: 'Nối từ', zh: '成语接龙' };

function drawBar() {
  const at = screen();
  const small = (text) => Object.assign(document.createElement('small'), { textContent: text });
  const n = wordsNow();
  const bar = $('bar-title');
  if (at === 'settings') bar.replaceChildren(T.options);
  else if (at === 'pause') bar.replaceChildren(T.menu);
  else if (at === 'room') bar.replaceChildren(T.friend);
  else if (at === 'prizes') bar.replaceChildren(P.prizes, small(`${earnedPrizes(record).length}/${PRIZES.length}`));
  else if (at === 'daily' || at === 'dead') bar.replaceChildren(...overTitle().heading());
  else if (state?.game.over) bar.replaceChildren(SHORT_NAME[lang] ?? 'Relaywise'); 
  
  else bar.replaceChildren(statusText(), ...(n && statusText() !== T.botThinking ? [small(wordsSoFar(n))] : []));
}

let flashTimer = null;

function flash(text, ms = 2600) {
  const roomFlash = $('room-flash');
  const here = screen() === 'room' ? roomFlash : flashEl;
  for (const el of [flashEl, roomFlash]) if (el !== here) el.textContent = '';
  here.textContent = text;
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { here.textContent = ''; }, ms);
}


function chineseFaces(...langs) {
  if (!langs.includes('zh') || document.getElementById('fonts-zh')) return;
  document.head.append(Object.assign(document.createElement('link'), { id: 'fonts-zh', rel: 'stylesheet', href: new URL('./fonts-zh.css', import.meta.url).href }));
}

function drawControls() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === settings.mode));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === settings.level));
  $('bot-row').hidden = settings.mode !== 'bot';
  const lockSettings = settings.mode === 'room' && (!net?.hosting || (state?.game.chain.length ?? 0) > 0);
  const shown = match ?? settings;
  wordLangEl.value = shown.lang ?? settings.wordLang;
  wordLangEl.lang = wordLangEl.value;
  fillLinks(wordLangEl.value);
  drawCredit(wordLangEl.value);
  for (const [row, value] of [[linkEl, shown.link], [timerEl, shown.timer]]) {
    for (const b of row.querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.value === String(value)));
      b.disabled = lockSettings;
    }
  }
  wordLangEl.disabled = lockSettings;
  
  $('mode-row').hidden = settings.mode === 'room';
  timerEl.hidden = settings.mode === 'ride';
  $('menu-room').hidden = settings.mode !== 'room';
  $('room-start').hidden = room.active;
  $('room-live').hidden = !room.active;
  document.getElementById('new-room-code')?.toggleAttribute('hidden', !(room.active && net?.hosting));
  drawFlaps(room.code ?? '-');
  $('room-wait').textContent = room.active ? statusText() : '';
  
  $('copy-link').hidden = room.watching;
  const watchersEl = $('watchers');
  watchersEl.textContent = watchingLabel(T.watchers, room.active ? (net?.watchers ?? 0) : 0);
  watchersEl.hidden = !watchersEl.textContent;
  const over = !!state?.game.over;
  const watcher = settings.mode === 'room' && room.watching;
  const newWord = settings.mode === 'ride' ? T.rideNew : settings.mode !== 'room' ? T.newGame : isFriendGone() ? T.createRoom : T.rematch;
  newGameEl.textContent = ask.newGame.asking() ? asked(newWord, lang) : newWord;
  giveUpEl.textContent = ask.giveUp.asking() ? asked(T.giveUp, lang) : T.giveUp;
  
  newGameEl.hidden = watcher;
  giveUpEl.hidden = watcher || settings.mode === 'ride'; 
  $('word-form').hidden = watcher;
  newGameEl.disabled = settings.mode === 'room' && (room.watching || !room.active || (!over && !(net?.hosting && !state?.game.chain.length)));
  again.update(over && !watcher);
  if (over && newWord === T.createRoom) again.el.textContent = newWord; 
  giveUpEl.disabled = !canType();
  inputEl.disabled = !canType();
  sendEl.disabled = !canType();
  inputEl.lang = match?.lang ?? settings.wordLang;
  chineseFaces(lang, inputEl.lang);
  const wl = match?.lang ?? settings.wordLang;
  
  $('help').hidden = watcher || over || !state || wordsNow() > 0;
  $('help-text').textContent = ride ? T.rideHelp : T.help;
  $('n-loses').hidden = wl !== 'ja' || !!ride; 
  document.body.classList.toggle('is-over', over);
  document.body.classList.toggle('is-watching', watcher);
}


function drawRide() {
  $('ride-row').hidden = !ride;
  if (!ride) return;
  const here = stopOf(ride) % RING.length;
  const has = (k) => ride.stamps.includes(k) || (k === here && ride.done);
  $('ride-place').textContent = (PLACE_NAMES[lang] ?? PLACE_NAMES.en)[placeOf(ride)];
  const stamps = $('ride-stamps');
  if (!stamps.children.length) stamps.append(...RING.map(() => document.createElement('i')));
  stamps.setAttribute('aria-label', fill(T.rideStamps, { n: RING.filter((_, k) => has(k)).length, all: RING.length }));
  [...stamps.children].forEach((el, k) => { el.classList.toggle('is-here', k === here); el.classList.toggle('is-stamped', has(k)); });
  const [key, vars] = wishLine(ride);
  const wish = $('ride-wish');
  const text = fill(T[key], vars);
  if (wish.textContent !== text) wish.textContent = text;
  $('ride-count').textContent = ride.ask.kind === 'avoid' && !ride.done ? `${AWAY - ride.ask.n}/${AWAY}` : '';
  $('ride-row').classList.toggle('is-met', ride.done);
  $('ride-pass').disabled = !canType();
}


function drawFlaps(code) {
  const out = $('room-code');
  if (out.dataset.code === code) return;
  out.dataset.code = code;
  out.classList.toggle('is-many', code.length > 6);
  out.replaceChildren(...[...code].map((c, i) => {
    const s = Object.assign(document.createElement('span'), { className: 'rk-flap', textContent: c });
    s.style.setProperty('--n', i);
    return s;
  }));
}

function draw() {
  drawStatus();
  drawNeed();
  drawChain();
  drawControls();
  drawRide();
  drawBar();
  fit?.refit();
  stage.lay();
}



let clock = { key: null, deadline: 0, total: 0, lastTick: null };
let clockTimer = null;

function clockKey() { return state ? `${match.log.length}|${state.seats.join(',')}|${match.timer}` : null; }

function moverIsTimed() {
  const { game } = state;
  if (game.over || !match.timer || loading) return false;
  if (settings.mode === 'bot') return state.seats[game.turn] !== BOT;
  if (settings.mode === 'room') return room.active && !!room.me && !state.seats.includes(GUEST);
  return true;
}

function restartClock() {
  const key = clockKey();
  if (!moverIsTimed()) { clock.key = null; clockEl.hidden = true; return; }
  clockEl.hidden = false;
  if (clock.key === key) return;
  clock = { key, deadline: Date.now() + match.timer * 1000, total: match.timer * 1000, lastTick: null };
  if (!clockTimer) clockTimer = setInterval(tickClock, 100);
  tickClock();
}





let clockHeld = null;
function holdClock() {
  if (clockHeld || !canPauseClock(settings.mode)) return;
  clockHeld = { key: clock.key, left: clock.key !== null ? clock.deadline - Date.now() : null };
}
function releaseClock({ fresh = false } = {}) {
  const held = clockHeld;
  clockHeld = null;
  if (!held) return;
  const at = fresh ? null : resumeDeadline(held, clockKey(), Date.now());
  if (at !== null && clock.key === held.key) {
    clock.deadline = at;
    clock.lastTick = null;
    tickClock();
    return;
  }
  clock.key = null;
  if (state) restartClock();
}

function tickClock() {
  if (clockHeld) return;
  if (!state || clock.key === null || clock.key !== clockKey() || !moverIsTimed()) {
    clockEl.hidden = !state || !moverIsTimed();
    return;
  }
  const left = clock.deadline - Date.now();
  setClock(clockEl, left / 1000, { late: left < TICK_FROM * 1000 });
  const mine = settings.mode === 'local' || isMyTurn(state, me());
  const secs = Math.ceil(left / 1000);
  if (mine && secs <= TICK_FROM && secs > 0 && secs !== clock.lastTick) { clock.lastTick = secs; ui.play('tick'); }
  if (left > 0) return;
  
  
  if (settings.mode === 'room') {
    if (!net?.hosting) return;
    const moverIsMe = state.seats[state.game.turn] === me();
    if (!moverIsMe && left > -GUEST_GRACE_MS) return;
  }
  clock.key = null;
  commit('!timeout');
}


function canType() {
  if (!state || loading || state.game.over) return false;
  if (settings.mode === 'local') return true;
  if (settings.mode === 'bot' || ride) return isMyTurn(state, SOLO) && !botTimer;
  if (room.watching) return false;
  
  if (echo) return false;
  return room.active && !!room.me && isMyTurn(state, me()) && !state.seats.includes(GUEST);
}

function errorText(code, need) {
  switch (code) {
    case 'shape': return state.game.lang === 'vi' ? T.errShapeVi : state.game.lang === 'ja' ? T.errShapeJa : state.game.lang === 'ko' ? T.errShapeKo : state.game.lang === 'zh' ? T.errShapeZh : T.errShape;
    case 'notWord': return T.errNotWord;
    case 'link': return fill(T.errLink, { x: need.join(' / ') });
    case 'used': return T.errUsed;
    case 'killer': return T.errKiller;
    case 'dead': return T.rideDead;
    case 'turn': return T.errTurn;
    default: return '';
  }
}


async function commit(token) {
  stopBot();
  
  
  const mine = settings.mode === 'local' || isMyTurn(state, me());
  match = withToken(match, token);
  await rederive();
  if (!token.startsWith('!')) sfx.play(mine ? 'word' : 'wordThem');
  if (net?.hosting) net.publish();
  afterChange();
}

function submitWord() {
  if (!canType()) return;
  const text = inputEl.value;
  if (!text.trim()) return;
  const res = ride ? judgeRide(dict, ride, text) : applyAction(dict, state, { kind: 'word', text, by: seatOwner() });
  if (res.error) {
    ui.play('error');
    flash(errorText(res.error, needed(dict, state.game)));
    inputEl.select();
    return;
  }
  inputEl.value = '';
  flashEl.textContent = '';
  if (ride) { rideOn(hookOn(dict, ride, res.entry, { own: true, rng }), true); return; }
  if (settings.mode === 'room' && !net?.hosting) {
    
    
    echo = {
      text: res.token, typed: text, entry: res.entry, index: match.log.length,
      timer: setTimeout(echoTimedOut, ECHO_TIMEOUT_MS),
    };
    sfx.play('word');
    net?.propose({ kind: 'word', text: res.token });
    draw();
    return;
  }
  commit(res.token);
}

function clearEcho() {
  if (echo?.timer) clearTimeout(echo.timer);
  echo = null;
}


function rollBack(was) {
  ui.play('error');
  flash(T.refused, 3200);
  if (was && !inputEl.value) { inputEl.value = was.typed; handedBack = was; }
}


let handedBack = null;

function echoTimedOut() {
  if (!echo) return;
  const was = echo;
  clearEcho();
  rollBack(was);
  draw();
}

function afterChange() {
  draw();
  if (state.game.over) { stopClock(); finished(); return; }
  restartClock();
  maybeBot();
  if (canType() && document.activeElement !== inputEl && settings.mode !== 'room') inputEl.focus({ preventScroll: true });
}

function stopClock() {
  clock.key = null;
  clockEl.hidden = true;
}

function finished() {
  const { game } = state;
  const w = winner(game);
  const mine = seatOf(state, me());
  const result = state.seats[w] === me() ? 'won' : 'lost';
  if (settings.mode !== 'local' && mine >= 0) sfx.play(result === 'won' ? 'win' : 'lose');
  else sfx.play('win');
  const cheers = settings.mode === 'local' || result === 'won';
  const turn = seatOwner() && mine >= 0 ? reportGate.take() : null;
  if (turn) {
    const arg = twoSeatMatch({
      game: GAME_ID, seats: state.seats, me: me(), result,
      isBot: (id) => id === BOT, cardFor: (id) => CARDS.get(id), online: settings.mode === 'room',
      startSeats: turn.startSeats, myDev: deviceId(), hosting: !!net?.hosting,
      seconds: (Date.now() - startedAt) / 1000,
    });
    if (arg) reportMatch(arg).catch(() => {});
    
    
    const before = record;
    record = recordAfter(record, {
      won: result === 'won', vsBot: settings.mode === 'bot', level: settings.level, length: game.chain.length,
    });
    save(RECORD_KEY, record);
    afterStamps = new Map(newPrizes(P, before, record).map((name) => [P.newPrize.replace('{name}', name), P.names.indexOf(name)]));
    afterLines = [
      ...afterStamps.keys(),
      ...(settings.mode === 'bot' && result !== 'won' ? helpLines(P, record) : []),
    ];
    drawGoal();
    draw();
  }
  if (cheers) cheer($('game'), chainEl); 
  trackEvent('word_chain_finished', {
    mode: settings.mode, level: settings.level, words: game.lang, link: game.link,
    timer: match.timer, result, reason: game.reason, length: game.chain.length,
  });
}

function stopBot() {
  if (botTimer) clearTimeout(botTimer);
  botTimer = null;
}

function maybeBot() {
  if (ride) { rideBot(); return; }
  if (settings.mode !== 'bot' || state.game.over || botTimer) return;
  if (state.seats[state.game.turn] !== BOT) return;
  
  
  
  
  
  const delay = 900 + Math.floor(rng() * 1100) + Math.min(1200, state.game.chain.length * 60);
  botTimer = setTimeout(() => {
    botTimer = null;
    if (settings.mode !== 'bot' || state.game.over) return;
    const p = chooseWord(dict, state.game, { level: settings.level, rng });
    if (p === null) { botBlanked = true; commit('!resign'); return; }
    commit(dict.words[p]);
  }, delay);
  draw();
}


formEl.addEventListener('submit', (e) => { e.preventDefault(); submitWord(); });
inputEl.addEventListener('keydown', (e) => {
  
  if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
});


$('ride-pass').addEventListener('click', () => {
  if (!ride || !canType()) return;
  inputEl.value = '';
  flashEl.textContent = '';
  rideOn(computerWord(dict, ride, { rng }), false);
});



function tickets(row, choices, onPick) {
  for (const b of row.querySelectorAll('button')) b.remove();
  row.append(...choices.map(([value, label]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'rw-ticket rk-ticket_small', textContent: label });
    b.dataset.value = String(value);
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      ui.play('toggleOn');
      onPick(value);
    });
    return b;
  }));
}
function fillLinks(wl) {
  const want = LINKS[wl].join(',');
  if (linkEl.dataset.for !== want) {
    tickets(linkEl, LINKS[wl].map((l) => [l, T[`link_${l}`] ?? l]), (l) => {
      settings.link = l;
      linksChosen[settings.wordLang] = l;
      settingsChanged();
    });
    linkEl.dataset.for = want;
  }
  linkEl.hidden = LINKS[wl].length < 2;
}

function drawCredit(wl) {
  const el = $('credit');
  el.textContent = wl === 'zh' ? T.credit_zh : [T.credit_wiki, wl === 'ko' ? T.credit_ko : ''].join(' ').trim();
  el.href = wl === 'zh' ? 'https://github.com/pwxcoo/chinese-xinhua' : 'https://creativecommons.org/licenses/by-sa/4.0/';
}
wordLangEl.replaceChildren(...LANGS.map((l) => new Option(LANG_NAMES[l], l)));
tickets(timerEl, TIMERS.map((n) => [n, n ? fill(T.seconds, { n }) : T.timerOff]), (n) => {
  settings.timer = n;
  settingsChanged();
});

async function settingsChanged() {
  persist();
  if (settings.mode === 'room') {
    if (!net?.hosting || state.game.chain.length) return;
    match = { ...match, lang: settings.wordLang, link: settings.link, timer: settings.timer };
    await rederive();
    net.publish();
    afterChange();
    return;
  }
  await newMatch();
  afterChange();
}

wordLangEl.addEventListener('change', () => {
  settings.wordLang = wordLangEl.value;
  wordLangChosen = true;
  settings.link = isLink(settings.wordLang, linksChosen[settings.wordLang]) ? linksChosen[settings.wordLang] : defaultLink(settings.wordLang);
  ui.play('toggleOn');
  settingsChanged();
});
for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', async () => {
    const mode = b.dataset.mode;
    if (mode === settings.mode) return;
    ui.play('toggleOn');
    settings.mode = mode;
    persist();
    await newMatch();
    afterChange();
  });
}
for (const b of document.querySelectorAll('[data-level]')) {
  b.addEventListener('click', async () => {
    if (b.dataset.level === settings.level) return;
    ui.play('toggleOn');
    settings.level = b.dataset.level;
    persist();
    await newMatch();
    afterChange();
  });
}
newGameEl.addEventListener('click', async () => {
  if (!ask.newGame.press()) { ask.giveUp.forget(); ui.play('tap'); drawControls(); return; }
  ui.play('tap');
  closeBoards();
  if (settings.mode === 'room') {
    
    if (isFriendGone()) { leaveRoom(); openBoard('room', { under: 'title' }); openRoom(); return; }
    if (net?.hosting) {
      if (state.game.chain.length) nextStop();
      await begin(state.game.chain.length || state.game.over ? rematch(match) : match);
      sfx.play('depart');
      net.publish();
      afterChange();
    } else if (state.game.over) {
      net?.propose({ kind: 'rematch' });
    }
    return;
  }
  if (ride) { delete rides[rideKey(ride.lang, ride.link)]; save(RIDE_KEY, rides); } 
  else if (state?.game.chain.length) nextStop();
  await newMatch();
  sfx.play('depart');
  afterChange();
});
giveUpEl.addEventListener('click', () => {
  if (!canType()) return;
  if (!ask.giveUp.press()) { ask.newGame.forget(); ui.play('tap'); drawControls(); return; }
  ui.play('toggleOff');
  closeBoards();
  if (settings.mode === 'room' && !net?.hosting) { net?.propose({ kind: 'resign' }); return; }
  commit('!resign');
});


const codeOf = (id) => String(id ?? '').replace(/^fwc-/i, '').toUpperCase();

let adopting = Promise.resolve();
function adopt(incoming, meta = {}) {
  
  
  adopting = adopting.then(async () => {
    if (!incoming.seats.length) return;
    
    
    
    let rolledBack = null;
    if (echo) {
      const was = echo;
      if (incoming.log.length > was.index) {
        if (incoming.log[was.index] !== was.text) rolledBack = was;
        clearEcho();
      } else if (meta?.nack) {
        rolledBack = was;
        clearEcho();
      } else if (incoming.log.length < was.index) clearEcho();
    }
    if (rolledBack) rollBack(rolledBack);
    else if (handedBack && incoming.log.includes(handedBack.text)) {
      if (inputEl.value === handedBack.typed) inputEl.value = '';
      handedBack = null;
    }
    const fresh = incoming.log.length === 0;
    const before = match;
    match = incoming;
    await rederive();
    if (fresh && (before?.log?.length || !before)) { reportGate.begin(match.seats); startedAt = Date.now(); sfx.play('depart'); }
    else if (fresh) reportGate.begin(match.seats);
    settings.wordLang = match.lang;
    settings.link = match.link;
    settings.timer = match.timer;
    
    
    if (incoming.log.length && before && incoming.log.length > before.log.length
      && !String(incoming.log[incoming.log.length - 1]).startsWith('!') && isMyTurn(state, me())) sfx.play('wordThem');
    afterChange();
  }).catch(() => {});
}

function onProposal(action, from) {
  if (action.kind === 'rematch') {
    if (state.game.over) { begin(rematch(match)).then(() => { net.publish(); afterChange(); }); }
    return;
  }
  const check = applyAction(dict, state, action);
  
  
  if (check.error) { net?.refuse(from); return; }
  commit(check.token);
}

const isFriendGone = () => settings.mode === 'room' && friendGone({ ...room, seats: match?.seats, hosting: !!net?.hosting });




function afterFriendLeft() {
  if (!state || !isFriendGone()) return;
  if (state.game.over) { flash(T.friendLeft, 5000); return; }
  if (!state.game.chain.length) {
    leaveRoom();
    newMatch().then(() => { openBoard('room', { under: 'title' }); afterChange(); flash(T.friendLeft, 5000); });
    return;
  }
  clearEcho();
  closeBoards();
  state = { ...state, game: wonByLeaving(state.game, seatOf(state, me())) };
}

function startNet() {
  if (net) return net;
  net = createNet({
    snapshot: () => match,
    save: () => ({ state: { match, startedAt }, over: !!state?.game.over }),
    onMatch: (m, meta) => adopt(sanitiseMatch(m), meta),
    onProposal,
    onPeers: (peers, id) => {
      room.peers = peers;
      
      presence.sync();
      if (id) room.me = id;
      if (id && net?.hosting) room.code = codeOf(id);
      if (net?.hosting && room.me && match.seats[0] === HOST && !match.log.length) {
        
        
        match = { ...match, seats: [room.me, match.seats[1]] };
        state = replayMatch(dict, match);
        reportGate.begin(match.seats);
      }
      afterChange();
    },
    onArrival: (who) => {
      toTheGame(); 
      const seats = seatsWith(match.seats, who, match.log.length > 0);
      if (seats !== match.seats) {
        match = { ...match, seats };
        state = replayMatch(dict, match);
        reportGate.begin(match.seats);
        startedAt = Date.now();
      }
    },
    
    
    onUnseat: (who) => {
      if (match.log.length || !match.seats.includes(who)) return;
      match = { ...match, seats: match.seats.map((s) => (s === who ? GUEST : s)) };
      state = replayMatch(dict, match);
      reportGate.begin(match.seats);
    },
    onStatus: (kind, detail) => {
      if (kind === 'left' && detail) room.gone = detail;
      if (kind === 'open' && screen() !== 'room') flash(T.waiting); 
      else if (kind === 'joined' && !room.watching) flash(T[greeting(match)]); 
      else if (kind === 'failed') {
        
        leaveRoom();
        newMatch().then(() => { openBoard('room', { under: 'title' }); afterChange(); flash(T.badCode, 4000); });
        return;
      }
      else if (kind === 'away') flash(awayWords(lang), 6000);
      
      else if (kind === 'host' && net?.hosting && echo && state) {
        const was = echo;
        clearEcho();
        const check = applyAction(dict, state, { kind: 'word', text: was.text, by: me() });
        if (check.error) rollBack(was);
        else { commit(check.token); return; }
      }
      if (kind === 'left' || kind === 'host') afterFriendLeft();
      if (state) afterChange();
    },
  });
  return net;
}



let asking = false;
async function mayOpenRoom({ onBoard }) {
  if (asking) return false;
  asking = true;
  const can = await canPlayTogether();
  asking = false;
  if (onBoard && screen() !== 'room') return false;
  if (!can) flash(T.noRooms, 4000);
  return can;
}

async function openRoom() {
  if (!await mayOpenRoom({ onBoard: true })) return;
  room.active = true;
  intoRoomMode();
  await begin(createMatch({ seats: [HOST, GUEST], lang: settings.wordLang, link: settings.link, timer: settings.timer }));
  startNet().host();
  afterChange();
}

async function joinRoom(code, { watch = false, onBoard = false } = {}) {
  if (!await mayOpenRoom({ onBoard })) return false;
  const out = startNet().join(code, { watch });
  if (out?.error) { net = null; flash(T.badCode, 4000); return false; }
  room.active = true;
  room.watching = watch;
  intoRoomMode();
  room.code = codeOf(code);
  await begin(createMatch({ seats: [GUEST, GUEST], lang: settings.wordLang, link: settings.link, timer: settings.timer }));
  toTheGame();
  afterChange();
  return true;
}


async function resumeRoom(rec) {
  if (!rec.state?.match || !await canPlayTogether()) return false;
  const saved = sanitiseMatch(rec.state.match);
  if (saved.seats.length !== 2) return false;
  intoRoomMode();
  room.active = true;
  room.me = rec.id;
  room.watching = rec.watch === true;
  room.code = codeOf(rec.hosting ? rec.id : rec.hostId);
  settings.wordLang = saved.lang;
  settings.link = saved.link;
  settings.timer = saved.timer;
  await begin(saved);
  startedAt = rec.state.startedAt ?? startedAt;
  
  if (rec.over) reportGate.settle();
  startNet().resume(rec);
  afterChange();
  return true;
}

function leaveRoom() {
  presence.withdraw();
  try { net?.leave(); } catch {  }
  net = null;
  Object.assign(room, { active: false, me: null, peers: [], code: null, watching: false, gone: null });
  if (settings.mode === 'room') settings.mode = ownMode;
}

$('create-room').addEventListener('click', () => { ui.play('tap'); openRoom(); });
$('join-form').addEventListener('submit', (e) => {
  e.preventDefault();
  ui.play('tap');
  joinRoom($('join-code').value.trim(), { onBoard: true });
});
$('leave-room').addEventListener('click', async () => {
  ui.play('toggleOff');
  leaveRoom();
  await newMatch();
  openBoard('room', { under: 'title' });
  afterChange();
});


newCodeButton($('watch-link'), {
  lang,
  onReset: () => { forgetRoomCode(); leaveRoom(); openRoom(); },
});
$('copy-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = shareBase(location.href, lang);
  const link = shareLinkFor(base, net.hosting ? net.id : `fwc-${room.code}`, {});
  
  shareLink({ link, gameName: GAME_NAME, code: room.code })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.copied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});


$('watch-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = shareBase(location.href, lang);
  const link = watchLinkFor(base, net.hosting ? net.id : `fwc-${room.code}`);
  shareLink({ link, gameName: GAME_NAME, code: room.code, text: fill(T.watchInvite, { game: GAME_NAME }) })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.watchCopied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});




const titleEl = $('title');
const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;
let usedKeys = false;          

function keysUsed() { usedKeys = true; document.documentElement.classList.add('has-keys'); }
let titleOn = false;
let daily = null;
let dead = null;               
let boards = [];               
const atTitle = () => titleOn;
const focusEl = (node) => node?.focus({ preventScroll: true });

const focusPlay = () => { if (!inputEl.disabled) focusEl(inputEl); };
function screen() { return screenOf({ dead: dead?.isOpen(), daily: daily?.isOpen(), boards, title: titleOn }); }

const overTitle = () => [dead, daily].find((p) => p?.isOpen());


function show() {
  const at = screen();
  for (const id of ['title', 'daily', 'dead', 'game', 'settings', 'pause', 'room', 'prizes']) $(id).hidden = id !== at;
  if (at === 'title') { 
    travel.leave();
    stage.goTo(placeNow());
    if (ride) musicOfPlace();
    drawRideTicket();
  }
  document.body.dataset.screen = at;
  document.documentElement.dataset.screen = at; 
  $('bar-back').hidden = at === 'title';
  $('menu-btn').hidden = at !== 'game';
  if (at === 'pause' || at === 'prizes') for (const ol of document.querySelectorAll('[data-copy] .is-running')) ol.replaceChildren(...[...copySource().children].map((li) => li.cloneNode(true)));
  $('settings-go').textContent = boards.length > 1 ? T.resumeMenu : T.start;
  drawBar();
  fit?.refit({ grow: true });
  stage.lay();
  if (at === 'game' && ride) rideBot(); 
}

function drawRideTicket() {
  const n = rides[rideKey(settings.wordLang, settings.link)]?.n;
  $('ride-open-sub').textContent = Number.isSafeInteger(n) && n > 0 ? wordsSoFar(n) : '';
}

const copySource = () => (state?.game.chain.length ? chainEl : $('title-train'));


function drawTitleTrain() {
  const wl = settings.wordLang;
  const words = TITLE_TRAIN[wl] ?? TITLE_TRAIN.en;
  const cars = trainCars({ words: [fill(D.number, { n: dayNumber(new Date()) }), ...words], lang: wl, link: defaultLink(wl), look: (k) => (k === words.length ? 'car_new' : 'car') });
  cars[0].lang = lang;
  cars[1].querySelector('i')?.replaceWith(cars[1].querySelector('i').textContent); 
  $('title-train').replaceChildren(...cars);
  for (const ol of document.querySelectorAll('#room [data-copy] ol')) ol.replaceChildren(...trainCars({ words: [T.you], lang, link: 'letter' }));
}

function showTitle() {
  holdClock();
  boards = [];
  titleOn = true;
  drawTitleTrain();
  daily.refresh();
  show();
  if (usedKeys || !coarse()) focusEl($(TITLE_BUTTONS[0]));
}

function toTheGame() {
  const wasTitle = titleOn;
  boards = [];
  titleOn = false;
  if (wasTitle && ride) toRidePlace();
  show();
}
function openBoard(name, { under = null } = {}) {
  if (under === 'title') { boards = []; titleOn = true; }
  if (boards.includes(name)) return;
  holdClock();
  boards = [...boards, name];
  if (name === 'settings') collectExtras();
  ask.newGame.forget();
  ask.giveUp.forget();
  drawControls();
  show();
  if (usedKeys || !coarse()) focusEl($(name).querySelector('button:not([disabled])'));
}

function closeBoard() {
  boards = boards.slice(0, -1);
  if (!boards.length && !titleOn) releaseClock();
  show();
  if (screen() === 'game') focusPlay();
}
function closeBoards() {
  if (!boards.length) return;
  boards = [];
  show();
  if (!titleOn) releaseClock();
}
function openMenu() {
  if (screen() !== 'game') return;
  holdClock();
  ui.play('open');
  openBoard('pause');
}


document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen() === 'game' && state && !state.game.over && settings.timer && canPauseClock(settings.mode)) openBoard('pause');
});

function stepBack() {
  const to = oneBack(screen());
  if (to === 'daily' || to === 'dead') { overTitle().back(); return; }
  if (to === 'none') return;
  ui.play('back');
  if (to === 'board') closeBoard(); else showTitle();
}

function collectExtras() {
  for (const el of document.querySelectorAll('.studio-bar > .studio-track, .studio-bar > .mg-share-game, .studio-bar > .mg-level-chip')) $('extras').append(el);
}

async function playMode(mode) {
  if (!state) { 
    clockEl.hidden = true;
    toTheGame();
    await booted;
    if (!state) await newMatch();
    if (screen() !== 'game') return; 
  }
  const other = settings.mode !== mode;
  if (other && settings.mode === 'room') leaveRoom();
  if (other || state?.game.over) {
    settings.mode = mode;
    persist();
    await newMatch();
    afterChange();
  }
  toTheGame();
  releaseClock({ fresh: true });
  if (!wordsNow()) sfx.play('depart');
  focusPlay();
}


function followRide() {
  const step = daily?.view()?.step;
  if (step === 'running') travel.start('ride', placeShown());
  else if (step === 'arrived') travel.brake();
}

daily = createDaily({
  lang, words: T, gameName: GAME_NAME, params, getDict, sfx, ui,
  wordLang: () => settings.wordLang,
  onNormal: () => $('start').click(),
  onOpen: () => { show(); followRide(); },
  onDraw: drawBar,
  onCouple: () => { stage.jolt(); travel.couple((daily.view().chain?.length ?? 1) - 1); },
  onClose: () => { show(); if (usedKeys || !coarse()) focusEl($(TITLE_BUTTONS[0])); },
});


if (lang === 'ko') {
  dead = createDeadEnd({
    words: T, gameName: GAME_NAME, params, getDict, rng, sfx, ui,
    timer: () => settings.timer,
    onOpen: show,
    onDraw: drawBar,
    onCouple: () => byWords((dead.view().chain?.length ?? 1) - 1),
    onClose: () => { show(); if (usedKeys || !coarse()) focusEl(navList()[0]); },
    onToday: next(() => $('daily-open').click()),
  });
  
  $('dead-front').textContent = DEAD_STRINGS.front;
  for (const id of ['dead-from-result', 'dead-from-daily']) $(id).textContent = DEAD_STRINGS.lay;
  for (const [id, open] of [['dead-from-title', () => dead.open('title')], ['dead-from-result', () => dead.open('result')], ['dead-from-daily', () => daily.leaveFor(next(() => dead.open('daily')))]]) {
    $(id).hidden = false;
    $(id).addEventListener('click', open);
  }
}

function next(open) { return () => setTimeout(open, 0); }

$('start').addEventListener('click', () => { ui.play(menuCue('start')); playMode('bot'); });
$('ride-open').addEventListener('click', () => { ui.play(menuCue('ride-open')); playMode('ride'); });
$('friend-open').addEventListener('click', () => {
  fetchPeer();
  ui.play(menuCue('friend-open'));
  if (settings.mode === 'room' && room.active && !state?.seats.includes(GUEST)) toTheGame(); else openBoard('room');
});
$('prizes-open').addEventListener('click', () => { ui.play(menuCue('prizes-open')); openBoard('prizes'); });
$('settings-open').addEventListener('click', () => { ui.play(menuCue('settings-open')); openBoard('settings'); });
$('settings-go').addEventListener('click', () => {
  ui.play(menuCue('settings-go'));
  if (titleOn) playMode(settings.mode); else { closeBoards(); focusPlay(); }
});
$('bar-back').addEventListener('click', stepBack);
$('menu-btn').addEventListener('click', openMenu);
$('menu-resume').addEventListener('click', () => { ui.play(menuCue('menu-resume')); closeBoard(); });
$('menu-room').addEventListener('click', () => { ui.play('open'); openBoard('room'); });
$('menu-options').addEventListener('click', () => { ui.play(menuCue('menu-options')); openBoard('settings'); });
for (const id of ['menu-title', 'result-title']) $(id).addEventListener('click', () => { ui.play(menuCue('menu-title')); showTitle(); });


function navList() {
  if (overTitle()) return overTitle().controls();
  return [...$(screen()).querySelectorAll('button, select, input, a')].filter((b) => !b.disabled && b.getClientRects().length);
}

document.addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (/^(Arrow|Tab$|Enter$|Escape$| $)/.test(ev.key)) keysUsed();
  if (ev.defaultPrevented || ev.isComposing) return;
  if (ev.key === 'Escape') {
    ev.preventDefault();
    if (screen() === 'game') openMenu(); else stepBack();
    return;
  }
  const word = navKey(ev.key);
  if (!word) return;
  const t = ev.target;
  
  if (t?.tagName === 'SELECT' || t?.tagName === 'INPUT') return;
  ev.preventDefault();
  const list = navList();
  if (!list.length) return;
  const next = list[stepFocus(list.indexOf(document.activeElement), STEP[word], list.length)];
  if (next && next !== document.activeElement) { focusEl(next); ui.play('focus'); }
});


function pressKey(key) {
  keysUsed();
  let t = document.activeElement;
  if (!t || t === document.body) {
    if (overTitle()) focusEl(overTitle().controls()[0]);
    else if (atTitle()) focusEl($(TITLE_BUTTONS[0]));
    else if (boards.length) focusEl(navList()[0]);
    else focusPlay();
    t = document.activeElement;
    if (key !== 'Escape') return; 
  }
  if (key === 'Enter' && t?.tagName === 'INPUT' && t.form) { t.form.requestSubmit(); return; }
  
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




const savedMusic = () => { try { return localStorage.getItem(MUSIC_KEY); } catch { return null; } };

function drawMusicSwitch() {
  const btn = $('music-btn');
  const does = music.isOn() ? sharedWords('Stop the music') : sharedWords('Play music');
  btn.setAttribute('aria-pressed', String(music.isOn()));
  btn.setAttribute('aria-label', does);
  btn.title = does;
}
startWithFirstPress(music, { lang, saved: savedMusic(), isSwitch: (ev) => !!ev.target?.closest?.('#music-btn, .studio-track'), after: () => { drawMusicSwitch(); placeSound.fit(); } });
wireMusicButton({ music, sound: () => { ui.play(music.isOn() ? 'toggleOn' : 'toggleOff'); placeSound.fit(); } });
placeSound.install();
const placeSoundEl = $('place-sound');
const drawPlaceSound = () => placeSoundEl.setAttribute('aria-pressed', String(placeSound.isOn()));
placeSoundEl.addEventListener('click', () => { ui.play(placeSound.setOn(!placeSound.isOn()) ? 'toggleOn' : 'toggleOff'); drawPlaceSound(); });
drawPlaceSound();
trackBtn = wireTrackButton({ music, names: MUSIC_NAMES, lang });
musicOfPlace();
mountLevelChip(document.querySelector('.studio-bar'), { share: GAME_NAME, shareLink: shareBase(location.href, lang) });

function nameLevelChip() {
  const chip = document.querySelector('.mg-level-chip');
  const n = chip?.textContent.match(/\d+/)?.[0];
  if (!n) return;
  chip.title = fill(T.chip, { n });
  chip.setAttribute('aria-label', chip.title);
}
nameLevelChip();
document.addEventListener(PROGRESS_EVENT, nameLevelChip);






const seatBefore = savedSeat();




fit = fitScreen({
  
  last: () => [...document.querySelectorAll('.rw-screen:not([hidden]) :is(.rw-hung, .rw-panel, .rw-choices)')].filter((el) => el.offsetParent).map((el) => ({
    getClientRects: () => [1],
    getBoundingClientRect: () => ({ height: el.offsetHeight, bottom: el.offsetParent.getBoundingClientRect().top + el.offsetTop + el.offsetHeight - stage.top() }), 
  })),
  apply: (k) => { document.documentElement.style.setProperty('--k', String(k)); },
  min: 0.74,
});


const cardOff = () => { fit.refit({ grow: true }); bootDone(); lettersAhead(); platesAhead(); };





function lettersAhead() {
  if (lang === 'ko') for (const face of ['Relay Big', 'Relay']) document.fonts?.load(`48px '${face}'`, '\ubba4').catch(() => {});
}




const PLATES = ['panel', 'board_navy', 'hanger', 'sign', 'slot', 'primary', 'primary_down', 'primary_small', 'ticket', 'ticket_on', 'ticket_small', 'ticket_small_on'];
const plates = [];
function platesAhead() {
  for (const p of PLATES) { const i = new Image(); i.src = new URL(`../assets/kit/${p}.webp`, import.meta.url).href; plates.push(i); }
}

function firstLook() {
  const logo = new Image();
  logo.src = getComputedStyle($('title-logo')).backgroundImage.slice(5, -2);
  const seen = Promise.allSettled([document.querySelector('#place img').decode(), logo.decode(), document.fonts.ready]);
  return Promise.race([seen, new Promise((r) => { setTimeout(r, 1500); })]);
}

async function boot() {
  if (seatBefore || roomFromHref(location.href)) fetchPeer(); 
  if (seatBefore && await resumeRoom(seatBefore)) return;
  const linkRoom = roomFromHref(location.href);
  if (linkRoom) {
    await newMatch();
    if (!(await joinRoom(linkRoom.code, { watch: linkRoom.role === ROLE.WATCH }))) draw();
    return;
  }
  await newMatch();
  
  const cheat = (params.get('words') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const text of cheat) {
    const r = applyAction(dict, state, { kind: 'word', text });
    if (r.error) break;
    match = withToken(match, r.token);
    state = replayMatch(dict, match);
  }
  if (cheat.length) reportGate.settle();
  
  const at = Math.min(Number(params.get('at')) || 0, 400);
  if (ride && at > 0) {
    ride = newRide(dict, { link: match.link, rng });
    while (ride.n < at) {
      const mine = ride.turn === 0 ? wordFor(dict, ride, rng) : null;
      ({ ride } = mine === null ? computerWord(dict, ride, { rng }) : hookOn(dict, ride, mine, { own: true, rng }));
    }
    rideSaved = false;
    rideShown();
    toRidePlace();
  }
  afterChange();
}



if (showsTitle(params, { linkRoom: !!roomFromHref(location.href) || !!seatBefore, framed: document.documentElement.classList.contains('framed') })) {
  showTitle();
  
  if (!dead?.resume()) daily.resume();
  
  
  if (!overTitle()) firstLook().then(cardOff);
}
else show();


afterBoot(() => {
  if (atTitle() && !overTitle() && (usedKeys || !coarse()) && document.activeElement === document.body) focusEl($(TITLE_BUTTONS[0]));
});
const booted = boot().catch(() => { statusEl.textContent = T.loading; drawBar(); })
  
  .finally(cardOff);

booted.then(() => afterBoot(() => { if (dead && settings.wordLang === 'ko') setTimeout(() => dead.front().catch(() => {}), 200); }));
booted.then(() => afterBoot(() => countPlay('word-chain', { isHost: !roomFromHref(location.href) && !seatBefore })));

trackEvent('game_start', { game: GAME_ID, mode: settings.mode, words: settings.wordLang });



globalThis.relaywise = Object.freeze({
  mode: () => settings.mode,
  wordLang: () => match?.lang ?? null,
  link: () => match?.link ?? null,
  chain: () => (state ? state.game.chain.map((i) => dict.words[i]) : []),
  need: () => (state ? needed(dict, state.game) : []),
  over: () => !!state?.game.over,
  winner: () => (state?.game.over ? nameOfSeat(winner(state.game)) : null),
  status: () => statusEl.textContent,
  ready: () => !!state && !loading,
  dictSize: () => dict?.words.length ?? 0,
  ride: () => ride && { ...ride, used: ride.used.size, place: placeOf(ride), chain: ride.chain.map((i) => dict.words[i]) },
  daily: () => daily.view(),
  travel: () => travel.view(),
  placeSound: () => placeSound.view(),
  dead: () => dead?.view() ?? null,
  room: () => ({ ...room, hosting: !!net?.hosting, seats: state ? [...state.seats] : [], watchers: net?.watchers ?? 0 }),
});
