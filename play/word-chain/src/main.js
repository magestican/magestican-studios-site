



















import './lang.js';
import { LANGS, LINKS, defaultLink, isLink } from '../../../web-engine/wordchain/wordchainLang.js';
import { loadDict, display } from '../../../web-engine/wordchain/wordchainDict.js';
import { needed, winner } from '../../../web-engine/wordchain/wordchainRules.js';
import { chooseWord, LEVELS, seededRng } from '../../../web-engine/wordchain/wordchainBot.js';
import {
  SOLO, TIMERS, DEFAULT_TIMER, createMatch, replayMatch, applyAction, withToken, seatsWith,
  rematch, isMyTurn, seatOf, sanitiseMatch,
} from '../../../web-engine/wordchain/wordchainMatch.js';
import { applyGameName, gameLang, localGameName } from '../../../web-engine/i18n/gameNames.js';
import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { startVersionChecker } from '../../../web-engine/updater/versionChecker.js';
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
import { foldSetup } from '../../shared/ui/setupFold.js';
import { mountPlayAgain } from '../../shared/ui/playAgain.js';
import { fitScreen, bootDone, afterBoot } from '../../shared/ui/fitScreen.js';
import { mountLevelScene } from '../../shared/ui/levelScene.js';
import { wireMusicButton } from '../../shared/ui/musicButton.js';
import { mountLevelChip } from '../../../web-engine/progress/levelChip.js';
import { countPlay } from '../../../web-engine/stats/firebaseLeaderboard.js';
import { stringsFor, fill, EXAMPLES, LANG_NAMES } from './strings.js';
import { createDaily } from './dailyPage.js';
import { createNet, canPlayTogether } from './net.js';
import { forgetRoomCode, savedSeat } from './net.js';
import { awayWords } from '../../../web-engine/net/roomSeat.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import {
  progressWords, nextGoal, goalFill, prizeLines, newPrizes, recordAfter, helpLines, cleanRecord, earnedPrizes, PRIZES,
} from './progress.js';
import {
  showsTitle, TITLE_BUTTONS, MENU_BUTTONS, navKey, stepFocus, STEP, resumeDeadline, canPauseClock, padHeld,
  padPresses, PAD_KEY, MENU_CUES, MENU_GAINS, menuCue, TITLE_OUT_MS,
} from './menuNav.js';

const GAME_ID = 'word-chain';
const SETTINGS_KEY = 'relaywise-settings-v1';

const RECORD_KEY = 'relaywise-record-v1';
const BOT = 'bot';
const GUEST = 'guest';        
const HOST = 'host';          
const GUEST_GRACE_MS = 1500;  
const TICK_FROM = 5;      

const lang = gameLang();








const MUSIC_NAMES = {
  main: { ja: 'ジャズ', ko: '재즈', default: 'Jazz' }, local: { ja: 'ボレロ', ko: '볼레로', default: 'Bolero' },
};
const music = createTrackMusic({
  game: 'word-chain', lang, homeLang: 'vi',
  manifestUrl: new URL('../assets/music/music.json', import.meta.url),
});

const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), ['word', 'wordThem', 'win', 'lose']);



const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), MENU_CUES, {}, Math.random, MENU_GAINS);
const T = stringsFor(lang);
applyGameName(GAME_ID);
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
const clockBar = $('clock-bar');
const wordLangEl = $('word-lang');
const linkEl = $('link');
const timerEl = $('timer');
const newGameEl = $('new-game');
const again = mountPlayAgain({ anchor: statusEl, source: newGameEl });


mountLevelScene({ levels: ['easy', 'medium', 'hard'] });
const giveUpEl = $('give-up');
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
for (const el of document.querySelectorAll('[data-t-aria]')) el.setAttribute('aria-label', T[el.dataset.tAria]);
$('rules-link').href = T.rules;
const GAME_NAME = localGameName(GAME_ID, lang);
const P = progressWords(lang, T);


const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {  } };

const params = new URLSearchParams(location.search);
const saved = load(SETTINGS_KEY, {});
const pick = (v, list, d) => (list.includes(v) ? v : d);
const pageWords = LANGS.includes(lang) ? lang : 'en';
const timerParam = params.get('timer') === null ? NaN : Number(params.get('timer'));
const settings = {
  mode: pick(params.get('mode'), ['bot', 'local'], pick(saved.mode, ['bot', 'local'], 'bot')),
  level: pick(params.get('level'), LEVELS, pick(saved.level, LEVELS, 'medium')),
  wordLang: pick(params.get('wl'), LANGS, pick(saved.wordLang, LANGS, pageWords)),
  link: null,
  timer: pick(timerParam, TIMERS, pick(saved.timer, TIMERS, DEFAULT_TIMER)),
};
settings.link = isLink(settings.wordLang, params.get('link')) ? params.get('link')
  : (isLink(settings.wordLang, saved.links?.[settings.wordLang]) ? saved.links[settings.wordLang] : defaultLink(settings.wordLang));

let wordLangChosen = LANGS.includes(saved.wordLang);
const linksChosen = { ...(saved.links ?? {}) };
const persist = () => save(SETTINGS_KEY, {
  mode: settings.mode === 'room' ? 'bot' : settings.mode,
  level: settings.level,
  timer: settings.timer,
  ...(wordLangChosen ? { wordLang: settings.wordLang } : {}),
  links: linksChosen,
});

let record = cleanRecord(load(RECORD_KEY, {}));

let afterLines = [];
function drawGoal() {
  $('goal-text').textContent = nextGoal(P, record);
  const f = goalFill(P, record);
  $('goal-fill').style.width = `${Math.round(f.share * 100)}%`;
  $('goal-count').textContent = f.text;
  const earned = earnedPrizes(record);
  $('prizes-list').replaceChildren(...prizeLines(P, record).map((line, i) => {
    const li = document.createElement('li');
    li.textContent = line;
    li.classList.toggle('is-yours', earned.includes(PRIZES[i].id));
    return li;
  }));
}
$('goal-head').textContent = P.goal;
$('prizes-head').textContent = P.prizes;
const seeEl = $('see-prizes');
seeEl.textContent = P.open;
seeEl.addEventListener('click', () => {
  const open = $('prizes').hidden;
  $('prizes').hidden = !open;
  seeEl.setAttribute('aria-expanded', String(open));
  seeEl.textContent = open ? P.close : P.open;
  ui.play('tap');
});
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





function keepInputInView() {
  const vv = globalThis.visualViewport;
  const input = document.getElementById('word');
  if (!vv || !input) return;
  const settle = () => {
    if (document.activeElement !== input) return;
    const card = document.querySelector('.wc-play') ?? input;
    const top = card.getBoundingClientRect().top - vv.offsetTop;
    const inputBottom = input.getBoundingClientRect().bottom - vv.offsetTop;
    if (top < 8 || inputBottom > vv.height - 8) window.scrollBy(0, top - 12);
  };
  vv.addEventListener('resize', settle);
  input.addEventListener('focus', () => { setTimeout(settle, 350); });
}
let dict = null;
let loading = false;
let net = null;
let botTimer = null;
let botBlanked = false;




let echo = null;
const ECHO_TIMEOUT_MS = 8000;         

const room = { active: false, me: null, peers: [], code: null, watching: false };



const presence = roomPresence({
  game: 'wordchain',
  net: () => net,
  players: () => new Set([room.me, ...room.peers].filter(Boolean)).size || 1,
  ids: () => [room.me, ...room.peers].filter(Boolean),
});
const reportGate = createReportGate();
let startedAt = Date.now();

const me = () => (settings.mode === 'room' ? (room.me ?? HOST) : SOLO);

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
  state = replayMatch(dict, match);
}

async function begin(m) {
  match = m;
  botBlanked = false;
  afterLines = [];
  await rederive();
  reportGate.begin(match.seats);
  startedAt = Date.now();
  clearEcho();
}

async function newMatch() {
  stopBot();
  await begin(createMatch({ seats: seatsForMode(), lang: settings.wordLang, link: settings.link, timer: settings.timer }));
}


function nameOfSeat(seat) {
  
  if (settings.mode === 'local' || (settings.mode === 'room' && room.watching)) return seat === 0 ? T.p1 : T.p2;
  const id = state.seats[seat];
  if (settings.mode === 'bot') return id === BOT ? T.bot : T.you;
  return id === me() ? T.you : T.friendName;
}

function statusText() {
  if (loading || !state) return T.loading;
  const { game } = state;
  if (settings.mode === 'room') {
    if (!room.active) return '';
    if (!room.me) return T.connecting;
  }
  if (game.over) {
    const w = winner(game);
    const loserName = nameOfSeat(game.loser);
    let why = '';
    if (game.reason === 'timeout') why = fill(T.whyTimeout, { who: loserName });
    else if (game.reason === 'n') why = fill(T.whyN, { who: loserName });
    else if (settings.mode === 'bot' && state.seats[game.loser] === BOT && botBlanked) why = T.botBlank;
    else why = fill(T.whyResign, { who: loserName });
    let head;
    if (settings.mode === 'local' || seatOf(state, me()) < 0) head = fill(T.wins, { who: nameOfSeat(w) });
    else head = state.seats[w] === me() ? T.youWin : T.youLose;
    return [head, why, ...afterLines].filter(Boolean).join(' ');
  }
  if (settings.mode === 'local') return fill(T.turnOf, { who: nameOfSeat(game.turn) });
  if (settings.mode === 'bot') return isMyTurn(state, SOLO) ? T.yourTurn : T.botThinking;
  if (room.watching) return T.watching;
  if (state.seats.includes(GUEST)) return T.waiting;
  if (seatOf(state, me()) < 0) return T.watching;
  
  
  
  if (echo) return T.checking;
  return isMyTurn(state, me()) ? T.yourTurn : T.theirTurn;
}

function drawNeed() {
  needEl.replaceChildren();
  if (!state || loading) return;
  const need = needed(dict, state.game);
  if (!need.length) { needEl.textContent = T.anyWord; return; }
  const [before, after = ''] = T.startsWith.split('{x}');
  needEl.append(document.createTextNode(before));
  need.forEach((x, k) => {
    if (k) needEl.append(document.createTextNode(' / '));
    const chip = document.createElement('span');
    chip.className = 'wc-link';
    chip.lang = state.game.lang;
    chip.textContent = x;
    needEl.append(chip);
  });
  needEl.append(document.createTextNode(after));
}

function drawChain() {
  chainEl.replaceChildren();
  if (!state) return;
  const { game } = state;
  countEl.textContent = game.chain.length ? `(${fill(T.wordCount, { n: game.chain.length })})` : '';
  if (echo) {
    
    const li = document.createElement('li');
    li.className = `p${game.chain.length % 2} wc-checking`;
    li.setAttribute('aria-busy', 'true');
    const word = document.createElement('span');
    word.lang = game.lang;
    word.textContent = echo.entry !== undefined ? display(dict, echo.entry) : echo.text;
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = T.checking;
    li.append(word, who);
    chainEl.append(li);
  }
  for (let k = game.chain.length - 1; k >= 0; k--) {
    const li = document.createElement('li');
    const seat = k % 2;
    li.className = `p${seat}`;
    const word = document.createElement('span');
    word.lang = game.lang;
    word.textContent = display(dict, game.chain[k]);
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = nameOfSeat(seat);
    li.append(word, who);
    chainEl.append(li);
  }
}

let flashTimer = null;
function flash(text, ms = 2600) {
  flashEl.textContent = text;
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { flashEl.textContent = ''; }, ms);
}

function drawControls() {
  for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === settings.mode));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === settings.level));
  $('bot-row').hidden = settings.mode !== 'bot';
  const lockSettings = settings.mode === 'room' && (!net?.hosting || (state?.game.chain.length ?? 0) > 0);
  const shown = match ?? settings;
  wordLangEl.value = match?.lang ?? settings.wordLang;
  fillLinks(match?.lang ?? settings.wordLang);
  linkEl.value = match?.link ?? settings.link;
  timerEl.value = String(shown.timer);
  wordLangEl.disabled = lockSettings;
  linkEl.disabled = lockSettings;
  timerEl.disabled = lockSettings;
  roomEl.hidden = settings.mode !== 'room';
  $('room-start').hidden = room.active;
  $('room-live').hidden = !room.active;
  document.getElementById('new-room-code')?.toggleAttribute('hidden', !(room.active && net?.hosting));
  $('room-code').textContent = room.code ?? '-';
  
  $('copy-link').hidden = room.watching;
  const watchersEl = $('watchers');
  watchersEl.textContent = watchingLabel(T.watchers, room.active ? (net?.watchers ?? 0) : 0);
  watchersEl.hidden = !watchersEl.textContent;
  const over = !!state?.game.over;
  const watcher = settings.mode === 'room' && room.watching;
  newGameEl.textContent = settings.mode === 'room' ? T.rematch : T.newGame;
  
  newGameEl.hidden = watcher;
  giveUpEl.hidden = watcher;
  $('word-form').hidden = watcher;
  document.querySelector('.wc-foot').hidden = watcher;
  newGameEl.disabled = settings.mode === 'room' && (room.watching || !room.active || (!over && !(net?.hosting && !state?.game.chain.length)));
  again.update(over && !watcher);
  giveUpEl.disabled = !canType();
  inputEl.disabled = !canType();
  sendEl.disabled = !canType();
  inputEl.lang = match?.lang ?? settings.wordLang;
  const wl = match?.lang ?? settings.wordLang;
  $('example').textContent = EXAMPLES[wl];
  $('example').lang = wl;
  $('n-loses').hidden = wl !== 'ja';
}

function draw() {
  statusEl.textContent = statusText();
  
  statusEl.classList.toggle('is-on', statusEl.textContent === T.yourTurn);
  drawNeed();
  drawChain();
  drawControls();
  fit?.refit();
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
  const frac = Math.max(0, Math.min(1, left / clock.total));
  clockBar.style.transform = `scaleX(${frac})`;
  clockEl.classList.toggle('low', left < TICK_FROM * 1000);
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
  if (settings.mode === 'bot') return isMyTurn(state, SOLO) && !botTimer;
  if (room.watching) return false;
  
  if (echo) return false;
  return room.active && !!room.me && isMyTurn(state, me()) && !state.seats.includes(GUEST);
}

function errorText(code, need) {
  switch (code) {
    case 'shape': return state.game.lang === 'vi' ? T.errShapeVi : state.game.lang === 'ja' ? T.errShapeJa : state.game.lang === 'ko' ? T.errShapeKo : T.errShape;
    case 'notWord': return T.errNotWord;
    case 'link': return fill(T.errLink, { x: need.join(' / ') });
    case 'used': return T.errUsed;
    case 'killer': return T.errKiller;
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
  const res = applyAction(dict, state, { kind: 'word', text, by: seatOwner() });
  if (res.error) {
    ui.play('error');
    flash(errorText(res.error, needed(dict, state.game)));
    inputEl.select();
    return;
  }
  inputEl.value = '';
  flashEl.textContent = '';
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
    afterLines = [
      ...newPrizes(P, before, record).map((name) => P.newPrize.replace('{name}', name)),
      ...(settings.mode === 'bot' && result !== 'won' ? helpLines(P, record) : []),
    ];
    drawGoal();
    draw();
  }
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


function fillLinks(wl) {
  const want = LINKS[wl].join(',');
  if (linkEl.dataset.for !== want) {
    linkEl.replaceChildren(...LINKS[wl].map((l) => new Option(T[`link_${l}`] ?? l, l)));
    linkEl.dataset.for = want;
  }
  $('link-wrap').hidden = LINKS[wl].length < 2;
}
wordLangEl.replaceChildren(...LANGS.map((l) => new Option(LANG_NAMES[l], l)));
timerEl.replaceChildren(...TIMERS.map((n) => new Option(n ? fill(T.seconds, { n }) : T.timerOff, String(n))));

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
linkEl.addEventListener('change', () => {
  settings.link = linkEl.value;
  linksChosen[settings.wordLang] = settings.link;
  ui.play('toggleOn');
  settingsChanged();
});
timerEl.addEventListener('change', () => {
  settings.timer = Number(timerEl.value);
  ui.play('toggleOn');
  settingsChanged();
});
for (const b of document.querySelectorAll('[data-mode]')) {
  b.addEventListener('click', async () => {
    const mode = b.dataset.mode;
    if (mode === settings.mode) return;
    ui.play('toggleOn');
    if (settings.mode === 'room') leaveRoom();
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
  ui.play('tap');
  if (settings.mode === 'room') {
    if (net?.hosting) {
      await begin(state.game.chain.length || state.game.over ? rematch(match) : match);
      net.publish();
      afterChange();
    } else if (state.game.over) {
      net?.propose({ kind: 'rematch' });
    }
    return;
  }
  await newMatch();
  afterChange();
});
giveUpEl.addEventListener('click', () => {
  if (!canType()) return;
  ui.play('toggleOff');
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
    if (fresh && (before?.log?.length || !before)) { reportGate.begin(match.seats); startedAt = Date.now(); }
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
    onStatus: (kind) => {
      if (kind === 'open') flash(T.waiting);
      else if (kind === 'joined' && !room.watching) flash(T.joined);
      else if (kind === 'failed') flash(T.badCode, 4000);
      else if (kind === 'away') flash(awayWords(lang), 6000);
      
      else if (kind === 'host' && net?.hosting && echo && state) {
        const was = echo;
        clearEcho();
        const check = applyAction(dict, state, { kind: 'word', text: was.text, by: me() });
        if (check.error) rollBack(was);
        else { commit(check.token); return; }
      }
      if (state) afterChange();
    },
  });
  return net;
}

async function openRoom() {
  if (!canPlayTogether()) { flash(T.noRooms, 4000); return; }
  room.active = true;
  await begin(createMatch({ seats: [HOST, GUEST], lang: settings.wordLang, link: settings.link, timer: settings.timer }));
  startNet().host();
  afterChange();
}

async function joinRoom(code, { watch = false } = {}) {
  if (!canPlayTogether()) { flash(T.noRooms, 4000); return false; }
  const out = startNet().join(code, { watch });
  if (out?.error) { net = null; flash(T.badCode, 4000); return false; }
  room.active = true;
  room.watching = watch;
  room.code = codeOf(code);
  await begin(createMatch({ seats: [GUEST, GUEST], lang: settings.wordLang, link: settings.link, timer: settings.timer }));
  afterChange();
  return true;
}


async function resumeRoom(rec) {
  if (!canPlayTogether() || !rec.state?.match) return false;
  const saved = sanitiseMatch(rec.state.match);
  if (saved.seats.length !== 2) return false;
  settings.mode = 'room';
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
  Object.assign(room, { active: false, me: null, peers: [], code: null, watching: false });
}

$('create-room').addEventListener('click', () => { ui.play('tap'); openRoom(); });
$('join-form').addEventListener('submit', (e) => {
  e.preventDefault();
  ui.play('tap');
  joinRoom($('join-code').value.trim());
});
$('leave-room').addEventListener('click', async () => {
  ui.play('toggleOff');
  leaveRoom();
  await newMatch();
  afterChange();
});


newCodeButton($('copy-link'), {
  lang,
  onReset: () => { forgetRoomCode(); leaveRoom(); openRoom(); },
});
$('copy-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = `${location.origin}${location.pathname}`;
  const link = shareLinkFor(base, net.hosting ? net.id : `fwc-${room.code}`, {});
  
  shareLink({ link, gameName: GAME_NAME, code: room.code })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.copied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});


$('watch-link').addEventListener('click', () => {
  if (!net?.id) return;
  const base = `${location.origin}${location.pathname}`;
  const link = watchLinkFor(base, net.hosting ? net.id : `fwc-${room.code}`);
  shareLink({ link, gameName: GAME_NAME, code: room.code, text: fill(T.watchInvite, { game: GAME_NAME }) })
    .then((res) => {
      if (res?.via === 'clipboard') flash(T.watchCopied);
      else if (res?.via === 'manual') flash(res.url, 8000);
    }, () => flash(link, 8000));
});






const titleEl = $('title');
const menuEl = $('menu');
const mainEl = document.querySelector('main.wc');
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;
let usedKeys = false;
let setupFold = null;          
let menuReturn = null;         
const atTitle = () => !titleEl.hidden;
const menuOpen = () => !menuEl.hidden;
const focusEl = (node) => node?.focus({ preventScroll: true });


const focusPlay = () => { if (!inputEl.disabled) focusEl(inputEl); };


function drawTitleRelay() {
  const words = String(EXAMPLES[settings.wordLang] || EXAMPLES.en).split('·')[0].split('→').map((w) => w.trim()).filter(Boolean).slice(0, 3);
  const ol = $('title-relay');
  ol.lang = settings.wordLang;
  ol.replaceChildren(...words.map((w) => Object.assign(document.createElement('li'), { textContent: w })));
}

function showTitle() {
  closeMenu(false, false);
  holdClock();
  drawTitleRelay();
  daily.refresh();
  document.body.classList.remove('title-leaving');
  document.body.classList.add('at-title');
  titleEl.hidden = false;
  mainEl.inert = true;
  if (usedKeys || !coarse()) focusEl($(TITLE_BUTTONS[0]));
}
function leaveTitle(then) {
  if (!atTitle()) { then?.(); return; }
  mainEl.inert = false;
  const done = () => {
    document.body.classList.remove('at-title', 'title-leaving');
    titleEl.hidden = true;
    fit?.refit({ grow: true });
    then?.();
  };
  if (reduced()) { done(); return; }
  document.body.classList.add('title-leaving');
  setTimeout(done, TITLE_OUT_MS);
}
function openOptions() {
  if (setupFold) setupFold.open = true;
  ui.play(menuCue('menu-options'));
  const first = document.querySelector('[data-mode][aria-pressed="true"]') || document.querySelector('[data-mode]');
  focusEl(first);
  first?.scrollIntoView?.({ block: 'nearest' });
}
function openMenu() {
  if (menuOpen() || atTitle()) return;
  menuReturn = document.activeElement;
  holdClock();
  menuEl.hidden = false;
  mainEl.inert = true;
  ui.play('open');
  focusEl($('menu-resume'));
}

function closeMenu(restore = true, release = true) {
  if (!menuOpen()) return;
  menuEl.hidden = true;
  mainEl.inert = false;
  if (release) releaseClock();
  if (!restore) return;
  if (menuReturn && menuReturn !== document.body && document.contains(menuReturn) && !menuReturn.disabled) focusEl(menuReturn);
  else focusPlay();
}


const daily = createDaily({
  lang, words: T, gameName: GAME_NAME, params, getDict, sfx, ui,
  wordLang: () => settings.wordLang,
  onNormal: () => $('start').click(),
  onClose: () => { if (usedKeys || !coarse()) focusEl($(TITLE_BUTTONS[0])); },
});

$('start').addEventListener('click', () => {
  ui.play(menuCue('start'));
  
  leaveTitle(() => { releaseClock({ fresh: true }); focusPlay(); });
});
$('see-options').addEventListener('click', () => leaveTitle(() => { releaseClock({ fresh: true }); openOptions(); }));
$('menu-btn').addEventListener('click', openMenu);
$('menu-resume').addEventListener('click', () => { ui.play(menuCue('menu-resume')); closeMenu(); });
$('menu-new').addEventListener('click', () => { closeMenu(false); newGameEl.click(); focusPlay(); });
$('menu-options').addEventListener('click', () => { closeMenu(false); openOptions(); });
$('menu-title').addEventListener('click', () => { ui.play(menuCue('menu-title')); showTitle(); });

menuEl.addEventListener('click', (ev) => { if (ev.target === menuEl) { ui.play('back'); closeMenu(); } });


function navList() {
  if (daily.isOpen()) return daily.controls();
  if (atTitle()) return TITLE_BUTTONS.map($);
  if (menuOpen()) return MENU_BUTTONS.map($);
  return [...mainEl.querySelectorAll('button, select, input, summary')]
    .filter((b) => !b.disabled && b.getClientRects().length);
}

document.addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (/^(Arrow|Tab$|Enter$|Escape$| $)/.test(ev.key)) usedKeys = true;
  if (ev.defaultPrevented || ev.isComposing) return;
  if (ev.key === 'Escape' && daily.isOpen()) { ev.preventDefault(); daily.back(); return; }
  if (ev.key === 'Escape') {
    if (atTitle()) return;
    ev.preventDefault();
    if (menuOpen()) { ui.play('back'); closeMenu(); } else openMenu();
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
  usedKeys = true;
  let t = document.activeElement;
  if (!t || t === document.body) {
    if (daily.isOpen()) focusEl(daily.controls()[0]);
    else if (atTitle()) focusEl($(TITLE_BUTTONS[0]));
    else if (menuOpen()) focusEl($('menu-resume'));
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




wireMusicButton({ music, sound: () => ui.play(music.isOn() ? 'toggleOn' : 'toggleOff') });
wireTrackButton({ music, names: MUSIC_NAMES, lang });

setupFold = foldSetup();
mountLevelChip(document.querySelector('.studio-bar'), { share: 'Relaywise' });






const seatBefore = savedSeat();
afterBoot(() => countPlay('word-chain', { isHost: !roomFromHref(location.href) && !seatBefore }));





const chainBox = document.getElementById('chain');
fit = fitScreen({
  last: () => [document.querySelector('.wc-play'), document.querySelector('.wc-foot')],
  apply: (k) => { chainBox.style.maxHeight = `${Math.round(Math.max(96, (innerHeight || 600) * 0.46 * k))}px`; },
  min: 0.1,
});
keepInputInView();

async function boot() {
  if (seatBefore && await resumeRoom(seatBefore)) return;
  const linkRoom = roomFromHref(location.href);
  if (linkRoom) {
    settings.mode = 'room';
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
  afterChange();
}



if (showsTitle(params, { linkRoom: !!roomFromHref(location.href) || !!seatBefore, framed: document.documentElement.classList.contains('framed') })) {
  showTitle();
  daily.resume(); 
}


afterBoot(() => {
  if (atTitle() && !daily.isOpen() && (usedKeys || !coarse()) && document.activeElement === document.body) focusEl($(TITLE_BUTTONS[0]));
});
boot().catch(() => { statusEl.textContent = T.loading; })
  
  .finally(() => { fit.refit({ grow: true }); bootDone(); });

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
  daily: () => daily.view(),
  room: () => ({ ...room, hosting: !!net?.hosting, seats: state ? [...state.seats] : [], watchers: net?.watchers ?? 0 }),
});
