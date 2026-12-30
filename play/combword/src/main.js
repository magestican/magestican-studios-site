




import { hintGrid, isPangram } from '../../../web-engine/words/beeRules.js';
import { saveKey } from '../../../web-engine/words/puzzlePick.js';
import {
  SAYINGS, MAX_PLAYERS, cleanName, creditFor, colourFor, displayName, isRace, joinIdFrom, makeMove, mergeMoves, MODES, movesForBoard, namesAfter, nextSeq,
  orderMoves, puzzleFrom, puzzleKey, shareLinkFor, spokenCode,
} from '../../../web-engine/words/coop.js';
import { applyGameName, gameLang } from '../../../web-engine/i18n/gameNames.js';
import { initAnalytics, trackEvent } from '../../../web-engine/visits/visits.js';
import { startVersionChecker } from '../../../web-engine/updater/versionChecker.js';
import { setUiSound, uiSoundOn } from '../../../web-engine/brand/uiSound.js';
import { reportMatch } from '../../../web-engine/progress/report.js';
import { mountLevelChip } from '../../../web-engine/progress/levelChip.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createTrackMusic } from '../../shared/audio/trackMusic.js';
import { wireMusicButton } from '../../shared/ui/musicButton.js';
import { mountLiveBadge } from '../../shared/ui/liveBadge.js';
import { roomPresence } from '../../shared/net/roomPresence.js';
import { HIVE_LANGS, hiveGame, hiveLang, loadHives, refusal, written } from './hives/hives.js';
import { keyOf } from './hives/hiveWords.js';
import { combPlaces, hivePlaces, tableLayout, titleComb } from './tableLayout.js';
import { canPlayTogether, createNet, forgetRoomCode, isHiveGame, savedSeat } from './net.js';
import { nearest, newPrizes, prizes, recordAfter } from './record.js';
import { fill, stringsFor } from './strings.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {  } },
};
const LANG_KEY = 'combword.hives'; const AT_KEY = (lang) => `combword.at.${lang}`; const RECORD_KEY = 'combword.record';
const NAME_KEY = 'farmy-crosswords:v2:name';                    
const PAID_KEY = 'magestican.crosswords.reported.v1';           

const page = gameLang();
const T = stringsFor(page);
const t = (k, vars) => fill(T[k], vars);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let set = null; let index = 0; let found = []; let typed = ''; let ring = []; let note = null; let fresh = null; let layout = null;
const hive = () => set.hives[index];
const list = () => hive().answers;
const wanted = () => found.filter((w) => list().includes(w));
const seven = (w) => isPangram(w, hive().letters);


const sfx = createGameSfx(new URL('../assets/sfx/', import.meta.url), ['type', 'trail', 'word', 'special', 'reject', 'win'],
  { type: 4, trail: 4, word: 2, special: 2, reject: 2 });
const ui = createGameSfx(new URL('../assets/ui/', import.meta.url), ['tap', 'back', 'toggleOn', 'toggleOff', 'open', 'focus']);
const music = createTrackMusic({ game: 'combword', manifestUrl: new URL('../assets/music/music.json', import.meta.url).href, trackIds: ['main'] });
const hear = (kit, name, rate) => { if (uiSoundOn()) kit.play(name, rate); };


const room = { me: null, peers: [], rows: [], names: {}, moves: [], mode: MODES.TOGETHER, status: null };
const inRoom = () => net.active;
const myKey = () => puzzleKey(hiveGame(set.lang), index);
const myName = () => { try { return cleanName(localStorage.getItem(NAME_KEY)); } catch { return null; } };
const nameOf = (id) => (id === room.me ? t('you') : displayName(id, room.names));
const net = createNet({
  snapshot: () => ({ game: hiveGame(set.lang), index, moves: room.moves, mode: room.mode, done: wanted().length, total: list().length, name: myName() }),
  onMoves: (moves) => { const had = new Set(room.moves.map((m) => m.id)); room.moves = moves; roomFound(moves.filter((m) => !had.has(m.id))); },
  onPeers: (peers, me) => { room.peers = peers; room.me = me; if (peers.length) presence.sync(); presence.refresh(); drawSheet(); },
  onRows: (rows) => { room.rows = rows; room.names = namesAfter(room.names, rows); if (layout) drawList(); drawSheet(); },
  onHive: async (game, i, moves) => {
    const lang = game.split('-')[1] ?? 'en';
    if (lang !== set.lang) set = await loadHives(lang);
    
    room.moves = mergeMoves(moves, room.moves, puzzleKey(game, i));
    openHive(i, { mine: false });
  },
  onMode: (mode) => { room.mode = mode; if (layout) { roomFound([]); drawSheet(); } },
  onOtherGame: (game, hostId) => {
    const door = { wordle: 'guesswise', connections: 'groupseek', strands: 'gridseek' }[game];
    if (door) location.assign(`/play/${door}/?join=${encodeURIComponent(hostId)}`);
  },
  onSay: ({ say, by }) => toast(`${nameOf(by)}: ${t(`say_${say}`)}`),
  onStatus: (kind) => {
    room.status = kind;
    if (kind === 'gone' || kind === 'failed') { presence.withdraw(); room.moves = []; room.rows = []; room.mode = MODES.TOGETHER; openHive(index); }
    if (kind === 'open') { room.moves = found.map((w, n) => makeMove({ by: room.me, seq: n + 1, kind: 'word', value: w, key: myKey() })); draw(); }
    toast(t(`s_${kind}`)); drawSheet();
  },
  save: () => (set ? { state: { lang: set.lang, index, moves: room.moves, mode: room.mode }, over: false } : null),
});
const everybody = () => [...new Set([room.me, ...room.peers].filter(Boolean))];
const presence = roomPresence({ game: 'crosswords', net: () => net, players: () => everybody().length || 1, ids: everybody });

const looking = () => inRoom() && [...room.rows].sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0)).slice(MAX_PLAYERS).some((r) => r.by === room.me);


function roomFound(news) {
  const before = wanted().length;
  found = [...new Set(orderMoves(movesForBoard(room.moves, { mode: room.mode, me: room.me })).filter((m) => m.kind === 'word').map((m) => m.value))];
  const theirs = news.filter((m) => m.by !== room.me && m.kind === 'word');
  const last = theirs.at(-1);
  if (last && theirs.length < 3) {
    if (!isRace(room.mode)) { fresh = last.value; toast(t('findBy', { who: nameOf(last.by), w: written(hive(), last.value) })); }
    hear(sfx, 'word', 0.9);
  }
  
  if (theirs.length && before < list().length && wanted().length === list().length) full();
  draw();
  net.here();
}


function openHive(i, { mine = true } = {}) {
  index = Math.max(0, Math.min(set.hives.length - 1, i));
  const saved = [...new Set(store.get(saveKey(hiveGame(set.lang), index))?.found ?? [])].map(keyOf);
  if (mine) {
    store.set(AT_KEY(set.lang), index);
    found = saved;
    if (inRoom()) { room.moves = saved.map((w, n) => makeMove({ by: room.me, seq: n + 1, kind: 'word', value: w, key: myKey() })); net.resync(); }
  } else found = movesForBoard(room.moves, { mode: room.mode, me: room.me }).map((m) => m.value);
  ring = hive().letters.filter((c) => c !== hive().centre);
  typed = ''; note = null; fresh = null;
  size(); draw();
}

async function openLang(lang, at = null) {
  set = await loadHives(lang);
  let r = store.get(RECORD_KEY);
  for (const [i, h] of set.hives.entries()) {
    const words = store.get(saveKey(hiveGame(set.lang), i))?.found;
    if (words?.length) r = recordAfter(r, puzzleKey(hiveGame(set.lang), i), h, words.map(keyOf));
  }
  if (r) store.set(RECORD_KEY, r);
  openHive(at ?? store.get(AT_KEY(set.lang)) ?? 0);
}


function size() {
  const box = $('frame').getBoundingClientRect();
  layout = tableLayout({ w: box.width, h: box.height, words: list().length });
  $('frame').dataset.mode = layout.mode;
  for (const [k, v] of Object.entries(layout)) if (typeof v === 'number') $('frame').style.setProperty(`--${k}`, `${v}px`);
  
  const from = $('hive-no').getBoundingClientRect().left; const menu = $('menu-btn').getBoundingClientRect();
  Object.assign($('toast').style, { left: `${from - box.left}px`, top: `${menu.top - box.top}px`, minHeight: `${menu.height}px`, maxWidth: `${menu.left - from - 10}px` });
  const comb = titleComb({ w: box.width, h: box.height }, T.rows);
  $('title').dataset.side = comb.side;
  $('title').style.setProperty('--n', `${comb.size}px`); $('title').style.setProperty('--from', `${comb.from}px`);
  let i = 0;
  $('name').innerHTML = comb.cells.map((c) => `<i${c.ch ? ` class="on" style="left:${c.x}px;top:${c.y}px;--i:${i++}"` : ` style="left:${c.x}px;top:${c.y}px"`}>${c.ch}</i>`).join('');
}


function drawHive() {
  const at = hivePlaces(layout); const letters = [hive().centre, ...ring];
  const box = $('hive');
  while (box.children.length < 7) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cw-cell'; b.append(document.createElement('span'));
    b.addEventListener('click', (e) => { if (e.detail === 0) add(b.dataset.c); });    
    box.append(b);
  }
  const free = [...box.children].filter((b) => !letters.includes(b.dataset.c));
  for (const [i, c] of letters.entries()) {
    const b = [...box.children].find((x) => x.dataset.c === c) ?? free.shift();
    b.dataset.c = c; b.firstChild.textContent = c;
    b.classList.toggle('mid', i === 0);
    b.style.left = `${at[i].x}px`; b.style.top = `${at[i].y}px`;
  }
  box.classList.toggle('won', wanted().some(seven));
}

function drawComb() {
  const mine = wanted(); const big = mine.find(seven); const rest = mine.filter((w) => w !== big);
  $('comb').replaceChildren(...combPlaces(layout, list().length).map((p, i) => {
    const c = document.createElement('i'); const w = p.big ? big : rest[i - 1];
    c.style.left = `${p.x}px`; c.style.top = `${p.y}px`;
    c.classList.toggle('big', Boolean(p.big));
    c.classList.toggle('full', Boolean(w));
    c.classList.toggle('new', Boolean(w) && w === fresh);
    return c;
  }));
}

function drawWord() {
  const el = $('word');
  el.className = 'cw-word';
  el.style.fontSize = '';
  if (typed) {
    el.replaceChildren(Object.assign(document.createElement('span'), { innerHTML: [...typed].map((c) => (c === hive().centre ? `<b>${c}</b>` : c)).join('') }));
    if (typed.length > 9) el.style.fontSize = `${Math.floor((layout.col / typed.length) * 1.25)}px`;
  } else {
    el.textContent = note?.text ?? '';
    el.classList.add(note ? (note.word ? 'got' : 'say') : 'idle');
    if (note?.bad) el.classList.add('no');
  }
}


const credit = (w) => {
  const by = inRoom() && !isRace(room.mode) ? creditFor(room.moves, 'word', w) : null;
  return by ? `<i class="by ${colourFor(by, room.peers)}" role="img" aria-label="${esc(nameOf(by))}" title="${esc(nameOf(by))}"></i>` : '';
};
const peopleHtml = () => (inRoom() && room.rows.length > 1
  ? `<ul class="cw-people">${room.rows.map((r) => `<li class="${colourFor(r.by, room.peers)}">${esc(nameOf(r.by))}<b>${isRace(room.mode) ? `${r.done ?? 0} / ${list().length}` : room.moves.filter((m) => m.by === r.by).length}</b></li>`).join('')}</ul>` : '');

function wordsHtml() {
  const words = [...found].sort((a, b) => a.localeCompare(b));
  const by = {};
  for (const w of list()) if (!found.includes(w)) by[w.length] = (by[w.length] ?? 0) + 1;
  const left = Object.entries(by).map(([k, n]) => `<span>${t('leftOne', { n, k })}</span>`).join(', ');
  return `${peopleHtml()}<h2>${t('found')}</h2>${words.length ? `<ul class="cw-words">${words.map((w) => `<li${seven(w) ? ' class="seven"' : ''}>${credit(w)}${written(hive(), w)}</li>`).join('')}</ul>` : `<p>${t('none')}</p>`}
    ${left ? `<p class="cw-left">${t('left', { list: left })}</p>` : ''}`;
}
function drawList() { if (layout.mode === 'wide') $('list').innerHTML = `${wordsHtml()}${wanted().length < list().length ? `<div class="cw-row"><button class="cw-pill soft" data-go="hints" type="button">${t('hints')}</button></div>` : ''}`; }

function draw() {
  $('hive-no').textContent = t('hive', { n: index + 1 });
  $('count').textContent = `${wanted().length} / ${list().length}`;
  $('comb').setAttribute('aria-label', t('count', { n: wanted().length, m: list().length }));
  drawHive(); drawComb(); drawWord(); drawList();
}

let toastTimer = 0;
function toast(text) {
  $('toast').textContent = text; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3600);
}


function add(c, step = 0) {
  if (typed.length >= 15) return;
  typed += c; note = null; drawWord();
  if (step) hear(sfx, 'trail', 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(step, 7)] / 12)); else hear(sfx, 'type');
}

function keep(w) {
  const key = saveKey(hiveGame(set.lang), index); const saved = store.get(key);
  const mine = [...new Set([...(saved?.found ?? []), w])];
  store.set(key, { ...saved, found: mine });
  const before = store.get(RECORD_KEY); const after = recordAfter(before, myKey(), hive(), mine.map(keyOf));
  store.set(RECORD_KEY, after);
  const [won] = newPrizes(before, after);
  if (won) toast(t('newPrize', { w: t(`p_${won}`) }));
}


function finished() {
  const paid = store.get(PAID_KEY) ?? [];
  if (looking() || paid.includes(myKey())) return;
  store.set(PAID_KEY, [...paid, myKey()].slice(-3000));
  trackEvent('puzzle_finished', { game: 'bee', won: 1 });
  reportMatch({ game: 'farmy-hive', outcome: 'done', mode: inRoom() ? 'online' : 'solo' });
}

function full() {
  note = { text: t('done') };
  hear(sfx, 'win'); finished();
  setTimeout(() => { if (wanted().length === list().length) openSheet('full'); }, 900);
}

function enter() {
  if (!typed || looking()) return;
  const w = typed; typed = '';
  const why = refusal(w, hive(), new Set(found), set.accepted);
  if (why) { note = { bad: true, text: t(why, { w: written(hive(), w), c: hive().centre }) }; hear(sfx, 'reject'); } else {
    fresh = w;
    if (inRoom()) {
      const move = makeMove({ by: room.me, seq: nextSeq(room.moves), kind: 'word', value: w, key: myKey() });
      room.moves = orderMoves([...room.moves, move]); net.share(move);
    }
    found.push(w);
    keep(w);
    if (inRoom()) net.here();
    const last = list().includes(w) && wanted().length === list().length;
    note = seven(w) ? { text: t('seven', { w: written(hive(), w) }) } : { word: true, text: written(hive(), w) };
    if (last) full(); else hear(sfx, seven(w) ? 'special' : 'word');
  }
  $('say').textContent = note.text;
  draw();
}

function rub() { if (typed) { typed = typed.slice(0, -1); hear(ui, 'back'); drawWord(); } }
function mix() {
  for (let i = ring.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [ring[i], ring[j]] = [ring[j], ring[i]]; }
  hear(ui, 'open'); drawHive();
}


let drag = null;
$('hive').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.cw-cell'); if (!b) return;
  drag = { id: e.pointerId, at: b, step: 0 }; add(b.dataset.c);
});
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.cw-cell');
  if (!b || b === drag.at) return;
  const r = b.getBoundingClientRect();
  if (Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) > r.width * 0.34) return;
  drag.at = b; drag.step += 1; add(b.dataset.c, drag.step);
});
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { drag = null; });


const names = { en: 'English', es: 'Español' };
const pill = (go, text, cls = '') => `<button class="cw-pill ${cls}" type="button" data-go="${go}">${text}</button>`;
const mayChoose = () => !inRoom() || net.hosting;
const SHEETS = {
  menu: () => `<div class="cw-turn">${mayChoose() ? `<button class="cw-pill" type="button" data-go="prev" aria-label="${t('prev')}">&larr;</button>` : ''}<h2>${t('hive', { n: index + 1 })} / ${set.hives.length}</h2>${mayChoose() ? `<button class="cw-pill" type="button" data-go="next" aria-label="${t('next')}">&rarr;</button>` : ''}</div>
    <div class="cw-row two">${canPlayTogether() ? pill('together', t('together'), 'wide') : ''}${pill('hints', t('hints'), 'soft')}${pill('prizes', t('prizes'), 'soft')}${pill('how', t('howTitle'), 'soft')}${pill('sound', `${t('sound')}: ${t(uiSoundOn() ? 'on' : 'off')}`, 'soft')}</div>
    ${mayChoose() ? `<p class="cw-label">${t('language')}</p><div class="cw-row two">${HIVE_LANGS.map((l) => `<button class="cw-pill" type="button" data-lang="${l}" aria-pressed="${l === set.lang}">${names[l]}</button>`).join('')}</div>` : ''}
    <div class="cw-row two foot">${pill('title', t('title'), 'soft')}${pill('close', t('close'))}</div>`,
  how: () => `<h2>${t('howTitle')}</h2><p>${t('how')}</p><p>${t('howFill')}</p><p>${t('howBig')}</p><div class="cw-row">${pill('close', t('close'))}</div>`,
  words: () => `${wordsHtml()}<div class="cw-row two foot">${pill('hints', t('hints'), 'soft')}${pill('close', t('close'))}</div>`,
  hints: () => `<h2>${t('hints')}</h2><p>${t('hintsHow')}</p><ul class="cw-pairs">${hintGrid(hive(), found).pairs.map((p) => `<li>${p.pair}<b>${p.count}</b></li>`).join('')}</ul><div class="cw-row">${pill('close', t('close'))}</div>`,
  prizes: () => `<h2>${t('prizes')}</h2><ul class="cw-prizes">${prizes(store.get(RECORD_KEY)).map((p) => `<li class="${p.have >= p.need ? 'won' : ''}"><i></i>${t(`p_${p.id}`)}<b>${p.have >= p.need ? '' : `${p.have} / ${p.need}`}</b></li>`).join('')}</ul><div class="cw-row">${pill('close', t('close'))}</div>`,
  full: () => `<h2>${t('done')}</h2>${peopleHtml()}<div class="cw-row">${mayChoose() ? pill('next', t('next')) : pill('close', t('close'))}</div>`,
  together: () => (!inRoom()
    ? `<h2>${t('together')}</h2><p>${t('togetherHow')}</p><div class="cw-row">${pill('open', t('open'))}</div>
      <form class="cw-join" id="join"><input id="code" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="${t('code')}" aria-label="${t('code')}"><button class="cw-pill soft" type="submit">${t('join')}</button></form>`
    : `<h2 class="cw-code">${spokenCode(net.hostId) || t(`s_${room.status}`)}</h2>${peopleHtml()}
      <div class="cw-row two">${pill('share', t('share'), 'wide')}${net.hosting ? `<button class="cw-pill" type="button" data-mode-is="${MODES.TOGETHER}" aria-pressed="${!isRace(room.mode)}">${t('shared')}</button><button class="cw-pill" type="button" data-mode-is="${MODES.RACE}" aria-pressed="${isRace(room.mode)}">${t('race')}</button>` : ''}</div>
      <div class="cw-says">${SAYINGS.map((s) => `<button type="button" data-say="${s.id}">${esc(t(`say_${s.id}`))}</button>`).join('')}</div>`)
    + `<label class="cw-join">${t('yourName')}<input id="my-name" maxlength="14" autocomplete="off" value="${esc(myName() ?? '')}"></label>
      <div class="cw-row two foot">${inRoom() ? pill('leave', t('leave'), 'soft') : ''}${pill('close', t('close'), inRoom() ? '' : 'wide')}</div>`,
};
let sheet = null;
function openSheet(name) {
  if (sheet !== name) hear(ui, 'open');
  sheet = name; $('sheet').innerHTML = SHEETS[name](); $('sheet').hidden = false; $('play').inert = true;
  if (name === 'together' && inRoom()) {
    newCodeButton($('sheet').querySelector('[data-go="leave"]'), { lang: page, onReset: () => { forgetRoomCode(); net.leave(); net.host(); } }).show(net.hosting);
  }
  $('sheet').querySelector('button')?.focus({ preventScroll: true });
}
function closeSheet() { sheet = null; $('sheet').hidden = true; $('play').inert = !$('title').hidden; $('menu-btn').focus({ preventScroll: true }); }

function drawSheet() { if (sheet === 'together' && document.activeElement?.tagName !== 'INPUT') openSheet('together'); }

const GO = {
  close: closeSheet, title: () => { closeSheet(); showTitle(true); },
  next: () => { openHive((index + 1) % set.hives.length); if (sheet === 'full') closeSheet(); else openSheet('menu'); },
  prev: () => { openHive((index || set.hives.length) - 1); openSheet('menu'); },
  sound: () => { setUiSound(!uiSoundOn()); openSheet('menu'); },
  open: () => net.host(),
  leave: () => net.leave(),
  share: (b) => shareLink({ link: shareLinkFor(location.href, net.hostId, { game: 'bee', index }), gameName: 'Combword', code: spokenCode(net.hostId), button: b }),
};
function pressed(e) {
  const b = e.target.closest('button'); if (!b || b.type === 'submit') return;
  const { go, lang, modeIs, say } = b.dataset;
  if (go) hear(ui, go === 'close' || go === 'leave' ? 'back' : go === 'sound' ? 'toggleOn' : 'tap');
  if (GO[go]) GO[go](b); else if (go) openSheet(go);
  if (lang && lang !== set.lang) openLang(lang).then(() => { store.set(LANG_KEY, set.lang); 
    hear(ui, 'toggleOn'); openSheet('menu'); });
  if (modeIs) { room.mode = modeIs; hear(ui, 'toggleOn'); net.resync(); roomFound([]); openSheet('together'); }
  if (say) { net.say(say); toast(`${t('you')}: ${t(`say_${say}`)}`); closeSheet(); }
}
$('sheet').addEventListener('click', pressed);
$('list').addEventListener('click', pressed);
$('sheet').addEventListener('submit', (e) => {
  e.preventDefault();
  document.activeElement?.blur();
  if (net.join($('code').value)) { showTitle(false); openSheet('together'); } else toast(t('badCode'));
});
$('sheet').addEventListener('change', (e) => {
  if (e.target.id !== 'my-name') return;
  const name = cleanName(e.target.value);
  try { if (name) localStorage.setItem(NAME_KEY, name); else localStorage.removeItem(NAME_KEY); } catch {  }
  net.resync();
});

function showTitle(on) { $('title').hidden = !on; $('play').inert = on || Boolean(sheet); (on ? $('start') : $('hive').firstChild)?.focus({ preventScroll: true }); }


const root = document.documentElement;
const byKeys = (on) => { if (on) root.dataset.keys = ''; else delete root.dataset.keys; };
addEventListener('pointerdown', () => byKeys(false), true);
function walk(way) {
  byKeys(true);
  const layer = !$('sheet').hidden ? $('sheet') : !$('title').hidden ? $('title') : $('play');
  const all = [...layer.querySelectorAll('button, input')].filter((b) => b.offsetParent);
  const mid = (b) => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const at = document.activeElement;
  const to = layer.contains(at) && at !== layer ? nearest(mid(at), all.map(mid), way) : 0;
  if (to >= 0) { all[to].focus({ preventScroll: true }); all[to].scrollIntoView({ block: 'nearest' }); hear(ui, 'focus'); }
}
function back() { if (!$('sheet').hidden) { hear(ui, 'back'); closeSheet(); } else if ($('title').hidden) openSheet('menu'); }
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { byKeys(true); back(); return; }
  if (e.key === 'Tab') { byKeys(true); return; }
  if (e.target.tagName === 'INPUT') return;
  if (e.key.startsWith('Arrow')) { e.preventDefault(); walk(e.key.slice(5).toLowerCase()); return; }
  if (!$('title').hidden || !$('sheet').hidden) return;
  if (e.key === 'Backspace') { e.preventDefault(); rub(); }
  else if (e.key === 'Enter' && typed) { e.preventDefault(); enter(); }
  else if (e.key === ' ' && !root.hasAttribute('data-keys')) { e.preventDefault(); mix(); }
  else if (e.key.length === 1 && /\p{L}/u.test(e.key)) add(keyOf(e.key));
});
const PAD = { 0: () => document.activeElement?.click?.(), 1: rub, 2: enter, 3: mix, 9: back, 12: () => walk('up'), 13: () => walk('down'), 14: () => walk('left'), 15: () => walk('right') };
let padHeld = new Set();
function pad() {
  const g = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
  if (!g) return;
  const now = new Set(Object.keys(PAD).filter((b) => g.buttons[b]?.pressed));
  const [x, y] = g.axes; if (Math.abs(x) > 0.6) now.add(x < 0 ? '14' : '15'); if (Math.abs(y) > 0.6) now.add(y < 0 ? '12' : '13');
  for (const b of now) if (!padHeld.has(b)) { byKeys(true); if (b === '1' && !$('sheet').hidden) back(); else PAD[b](); }
  padHeld = now;
  requestAnimationFrame(pad);
}
addEventListener('gamepadconnected', () => requestAnimationFrame(pad));

document.documentElement.lang = page;
for (const el of document.querySelectorAll('[data-t]')) el.textContent = T[el.dataset.t];
$('start').addEventListener('click', () => { hear(ui, 'tap'); showTitle(false); trackEvent('game_start', { game: 'combword' }); });
$('del').addEventListener('click', rub);
$('mix').addEventListener('click', mix);
$('enter').addEventListener('click', enter);
$('menu-btn').addEventListener('click', () => openSheet('menu'));
$('hive-no').addEventListener('click', () => openSheet('menu'));
$('comb').addEventListener('click', () => openSheet('words'));
addEventListener('resize', () => { if (set) { size(); draw(); } });

applyGameName('farmy-hive');
initAnalytics({ page: 'farmy-crosswords' });
startVersionChecker({ versionUrl: './version.json', label: 'A new version of Combword is available.' });
wireMusicButton({ music, sound: () => hear(ui, music.isOn() ? 'toggleOn' : 'toggleOff') });
mountLevelChip(document.querySelector('.studio-bar'), { share: 'Combword' });

const link = puzzleFrom(location.href); const code = joinIdFrom(location.href); const seat = savedSeat();
if (seat?.state && isHiveGame(hiveGame(seat.state.lang))) {
  room.moves = seat.state.moves ?? []; room.mode = seat.state.mode ?? MODES.TOGETHER; room.me = seat.id;
  set = await loadHives(seat.state.lang);
  openHive(seat.state.index, { mine: false });
  showTitle(false);
  net.rejoin(seat);
} else {
  await openLang(hiveLang(store.get(LANG_KEY), page), link.index);
  if (code && net.join(code)) { showTitle(false); openSheet('together'); } else showTitle(link.index === null);
}
if (page === 'en') mountLiveBadge({ 
  host: document.querySelector('.studio-bar'), mine: () => net.id,
  onJoin: (r) => { if (r.game !== 'crosswords') return false; showTitle(false); net.join(r.code); openSheet('together'); return true; },
});
globalThis.combword = { add, enter, openSheet, room, net, view: () => ({ lang: set.lang, hive: hive(), index, found, typed, note }) };
