

import { actor, TRUCO_CALLS } from '../../../web-engine/truco-rules/trucoRules.js';
import { createAir } from './air.js';
import { openFace } from './camera.js';
import { createFaceReader } from './face.js';
import { createFace, loadPeople } from './people.js';
import { MATE_MS } from './rival.js';
import { cardsOf, signOf, SIGNS, signsIn } from './signs.js';
import { createEngine, createTableSound } from './sound.js';
import { BAZA_MS, createTable, MARTA, NAMES, RUBEN, TAP_MS, TERESA, YOU } from './table.js';
import { createLesson, EXERCISES, NEEDED } from './training.js';
import { pick, WORDS } from './words.js';

const $ = (id) => document.getElementById(id);
const lang = pick(navigator.languages, new URLSearchParams(location.search).get('lang'));
const W = WORDS[lang];
document.documentElement.lang = lang;
for (const el of document.querySelectorAll('[data-w]')) el.textContent = W[el.dataset.w];
for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', W[el.dataset.label]);
$('privacy').textContent = W[matchMedia('(pointer: coarse)').matches ? 'privacy' : 'privacyDesk'];

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SUITS = { o: 'oros', c: 'copas', e: 'espadas', b: 'bastos' }; 
const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
const SIGN_BOX = [0.22, 0.24, 0.56]; 
const reader = createFaceReader();
const engine = createEngine(new URL('../assets/', import.meta.url));
const sound = createTableSound(engine);


let away = 0;
let left = 0;
const clock = () => (left || performance.now()) - away;
const stand = () => { left ||= performance.now(); };
const goOn = () => { if (left) { away += performance.now() - left; left = 0; } };
let resting = false;


const KEPT = 'te-vi.game';
const kept = () => { try { const s = JSON.parse(localStorage.getItem(KEPT)); return Array.isArray(s) && s.length === 2 && s.every((n) => Number.isInteger(n) && n >= 0 && n < 40) && (s[0] || s[1]) ? s : null; } catch { return null; } };
const keep = (scores) => { try { if (scores) localStorage.setItem(KEPT, JSON.stringify(scores)); else localStorage.removeItem(KEPT); } catch {  } };
const points = (key, [us, them]) => W[key].replace('{us}', us).replace('{them}', them);

let table = null;
let camera = null;
let how = 'tap';
let dealt = []; 
let row = 0; 
let ended = false; 
let tray = null; 
let made = null; 
let told = {}; 
let line = '';
let lineUntil = 0;
let shown = '';
let held = null; 
let winkAt = performance.now() + 2500;


const put = (key) => {
  if (key === line) return;
  line = key;
  $('line').textContent = key ? W[key].replace('! ', '!\n') : ''; 
  sound.say(key);
};

const say = (key, ms, times = Infinity) => {
  if ((told[key] ?? 0) >= times) return false;
  told[key] = (told[key] ?? 0) + 1;
  lineUntil = clock() + ms;
  put(key);
  return true;
};

const standing = () => {
  const eye = document.body.dataset.camera;
  if (eye === 'coming') return 'loading';
  if (eye === 'lost') return 'noFace';
  if (eye === 'on' && !reader.rest) return 'learning';
  if (table.lesson) return table.line;
  
  if (table.phase !== 'signs' || table.signs.length) return table.hands === 1 && table.moves.some((a) => a.type === 'play') ? 'turn' : '';
  if (table.hands === 1) return how === 'face' ? 'openFace' : 'openTap';
  return table.hands < 4 && table.phase === 'signs' ? 'signs' : '';
};


const setCard = (el, card) => {
  el.classList.toggle('none', !card);
  if (!card) { el.removeAttribute('aria-label'); return; }
  const rank = parseInt(card, 10);
  const suit = card.slice(-1);
  el.style.setProperty('--x', RANKS.indexOf(rank));
  el.style.setProperty('--y', Object.keys(SUITS).indexOf(suit));
  el.setAttribute('aria-label', `${rank} de ${SUITS[suit]}`);
};
const seatCard = (seat) => document.querySelector(`.seat[data-seat="${seat}"] .card`);
const clearRow = () => {
  for (const el of document.querySelectorAll('.seat')) { el.classList.remove('won', 'beaten'); const c = el.querySelector('.card'); c.classList.remove('fell'); setCard(c, null); }
};
const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

const called = (seat, text) => {
  const el = document.querySelector(`.said[data-seat="${seat}"]`);
  if (seat !== RUBEN) for (const other of document.querySelectorAll('.said:not([data-seat="3"])')) other.classList.remove('now'); 
  el.textContent = text;
  again(el, 'now');
};

const later = (ms, fn) => {
  const own = table;
  const { hands } = own;
  const due = clock() + ms;
  const look = () => {
    if (held?.table === own) { setTimeout(look, 300); return; } 
    if (table !== own || own.hands !== hands) return;
     if (clock() < due) setTimeout(look, Math.max(30, due - clock())); else fn();
  };
  setTimeout(look, ms);
};


const PEOPLE = new URL('../assets/people/', import.meta.url);
const people = await loadPeople(PEOPLE, undefined, ['teresa idle', 'teresa blink', 'teresa wink']);
const peopleReady = loadPeople(PEOPLE, people); 
void peopleReady.then(() => { for (const name of ['title_short', 'title_short_wink', 'title_wink', 'button_down', 'start_down']) new Image().src = new URL(`../assets/brand/kit/kit/${name}.webp`, import.meta.url).href; }, () => {}); 
const teresa = createFace($('teresa'), 'teresa', people, { still });
const ruben = createFace($('ruben'), 'ruben', people, { still });

let marta = null;
void peopleReady.then(() => loadPeople(new URL('../assets/marta/', import.meta.url), people)).then(() => { marta = createFace($('marta'), 'marta', people, { still }); marta.go('glass'); }).catch((e) => console.warn('te-vi marta:', e.message));

const air = createAir($('air'), { still, onWipe() { teresa.play('wink'); winkAt = clock() + 5200; } });
for (const [on, act] of [['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up'], ['pointerleave', 'up']]) $('door').addEventListener(on, air.finger[act]);
const nameOf = (sign) => W[sign.replace(/-(\w)/, (_, c) => c.toUpperCase())];
const signButtons = SIGNS.map((sign, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile';
  b.dataset.sign = sign;
  b.setAttribute('aria-label', nameOf(sign));
  b.setAttribute('aria-keyshortcuts', String((i + 1) % 10));
  const face = document.createElement('canvas');
  face.width = face.height = 224;
  const card = document.createElement('i');
  card.className = 'card none';
  b.append(face, card);
  b.addEventListener('click', () => { if (makeSign({ sign, from: clock(), how: 'tap' })) made = { sign, until: clock() + TAP_MS }; });
  $('signs').append(b);
  return b;
});

const signsReady = peopleReady.then(() => loadPeople(new URL('../assets/signs/', import.meta.url), people))
  .then(() => { for (const b of signButtons) teresa.still(`sign-${b.dataset.sign}`, b.firstChild, SIGN_BOX); })
  .catch((e) => console.warn('te-vi signs:', e.message));


const showBook = () => {
  $('book').querySelector('ul').replaceChildren(...signButtons.map((b) => {
    const li = document.createElement('li');
    const tile = document.createElement('i');
    tile.className = 'tile';
    const face = document.createElement('canvas');
    face.width = face.height = b.firstChild.width;
    face.getContext('2d').drawImage(b.firstChild, 0, 0);
    tile.append(face, b.lastChild.cloneNode());
    li.append(tile, nameOf(b.dataset.sign));
    return li;
  }));
};


let signShut = 0;
const signWinks = () => { $('sign').classList.add('wink'); clearTimeout(signShut); signShut = setTimeout(() => $('sign').classList.remove('wink'), 420); };


const eyesBack = () => { if (table.eyes === 'glass') ruben.go('glass'); };


const deal = ({ mine, muestra, lesson = false }) => {
  dealt = mine;
  row = 0;
  ended = false;
  tray = null;
  clearRow();
  for (const el of document.querySelectorAll('.said')) el.classList.remove('now', 'stays');
  if (!lesson) { 
    teresa.reset();
    ruben.reset();
    marta?.reset();
    marta?.go('glass');
  }
  setCard($('muestra'), muestra);
  [...$('mine').children].forEach((el, i) => { setCard(el, mine[i]); el.classList.toggle('lit', Boolean(signOf(mine[i], muestra))); });
  const mySigns = signsIn(mine, muestra);
  for (const b of signButtons) {
    const cards = cardsOf(b.dataset.sign, muestra);
    setCard(b.lastChild, cards.find((c) => mine.includes(c)) ?? cards[0] ?? null);
    b.classList.toggle('true', mySigns.includes(b.dataset.sign));
  }
  again($('hand'), 'dealt');
  sound.deal();
};

const card = ({ seat, card: c, baza }) => {
  if (baza !== row) { clearRow(); row = baza; }
  const el = seatCard(seat);
  setCard(el, c);
  again(el, 'fell');
  sound.card();
  const at = el.getBoundingClientRect();
  air.puff((at.left + at.width / 2) / innerWidth);
  if (seat === YOU) { const mine = $('mine').children[dealt.indexOf(c)]; mine.classList.remove('lit'); setCard(mine, null); }
};

const spoke = ({ who, seat, say: what }) => {
  let lead = 0;
  
  if (seat === TERESA) lead = teresa.play('say');
  if (seat === RUBEN && table.eyes === 'you') lead = ruben.play('say');
  if (seat === MARTA) { lead = marta?.play('say') ?? 0; marta?.go('glass'); }
  else if (seat !== YOU) marta?.play('mate'); 
  else if (marta) { marta.go('rest'); later(1500, () => { if (marta.pose === 'rest') marta.go('glass'); }); }
  called(seat, WORDS.es[what === 'contraflor-resto' ? 'contraflorResto' : what]);
  sound.call(who, what, lead);
  if (TRUCO_CALLS.includes(what)) later(lead + 260, () => { again($('stage'), 'jump'); for (const x of [0.2, 0.5, 0.8]) air.puff(x); });
};

const over = ({ team, game, lied, lastWord }) => {
  
  if (lastWord) document.querySelector(`.said[data-seat="${lastWord}"]`).classList.add('stays');
  later(1500, () => {
    ended = true;
    const won = game === null ? (team === 0 ? 'won' : 'lost') : (game === 0 ? 'wonGame' : 'lostGame');
    document.querySelector('#end h2').textContent = W[won];
    $('again').textContent = game === null ? W.again : W.rematch;
    $('shown').replaceChildren(...[[RUBEN, 'Rubén'], [TERESA, 'Teresa'], [1, 'Marta']].map(([seat, name]) => {
      const box = document.createElement('div');
      const label = document.createElement('small');
      label.textContent = name;
      box.append(label, ...table.game.hand.dealt[seat].map((c) => { const el = document.createElement('i'); el.className = 'card'; el.setAttribute('role', 'img'); setCard(el, c); return el; }));
      return box;
    }));
    if (lied) say('lied', 6000);
    else { lineUntil = 0; put(''); sound.say(won); } 
  });
};

const HAPPENS = {
  deal,
  card,
  say: spoke,
  over,
  chin() { teresa.go('go'); },
  'chin-down'() { teresa.go('rest'); },
  down() { ruben.go('glass'); $('catch').classList.remove('here'); },
  up() { ruben.go('rest'); },
  tells() { say('mine', 9000, 2); }, 
  rests() { teresa.go('rest'); if (line === 'mine') lineUntil = 0; },
  nod() { teresa.play('nod'); signWinks(); sound.passed(); },
  doubt() { teresa.play('doubt'); },
  caught() { teresa.play('caught'); say('caught', 4200, table.lesson ? Infinity : 1); },
  tilt() { teresa.play('tilt'); say('tilt', 3200); },
  'te-vi'() { sound.teVi(ruben.play('te-vi')); called(RUBEN, 'Te vi.'); eyesBack(); },
  signs({ seat, sign }) {
    if (seat === TERESA) { teresa.play(`sign-${sign}`); } else { ruben.play(`sign-${sign}`); marta?.play('mate'); $('catch').classList.toggle('here', say('his', MATE_MS, table.lesson ? Infinity : 3)); }
  },
  points({ seat, points }) { later(900, () => called(seat, String(points))); },
  baza({ seat }) {
    if (seat === null) return;
    later(450, () => { for (const el of document.querySelectorAll('.seat')) el.classList.add(Number(el.dataset.seat) === seat ? 'won' : 'beaten'); });
  },
  score({ team, scores }) {
    const el = $(team === 0 ? 'us' : 'them');
    $('us').lastElementChild.textContent = scores[0];
    $('them').lastElementChild.textContent = scores[1];
    keep(table.game.over ? null : scores);
    again(el, 'up');
  },
  
  question({ ex, mine, muestra, lit }) {
    deal({ mine, muestra, lesson: true });
    for (const el of $('mine').children) el.classList.remove('right', 'wrong');
    if (!lit) for (const el of $('mine').children) el.classList.remove('lit');
    if (ex === 'unseen') return;
    for (const b of signButtons) { b.classList.remove('true'); setCard(b.lastChild, null); } 
  },
  hit({ hits }) { showMarks(hits); },
  lit({ card: c, chosen }) { [...$('mine').children].forEach((el, i) => { el.classList.toggle('right', dealt[i] === c); el.classList.toggle('wrong', dealt[i] === chosen && chosen !== c); }); },
  learned({ ex }) { learn(ex); openTrain(W.learned); },
};
const happen = (events) => {
  for (const e of events ?? []) HAPPENS[e.act]?.(e);
  
  if (events?.some((e) => ['nod', 'doubt', 'caught'].includes(e.act)) && table.open) teresa.go('go');
};


const callName = (a) => {
  if (a.type === 'truco') { const { pending, truco } = table.game.hand; return TRUCO_CALLS[pending?.kind === 'truco' ? pending.level : truco.level]; }
  if (a.type === 'contraflor') return a.resto ? 'contraflorResto' : 'contraflor';
  return a.call ?? a.type;
};

const turnNow = () => {
  const { hands, phase, moves, game: { hand } } = table;
  return [hands, phase, moves.length > 0, Boolean(hand.pending), hand.results.length].join(' ');
};
function turnTray() { tray = { turn: turnNow(), name: document.body.dataset.tray === 'signs' ? 'calls' : 'signs' }; }
const refreshLesson = () => {
  const { lesson, open, may, moves, hits } = table;
  const now = ['lesson', lesson, open, may, moves.length, hits, made?.sign].join('|');
  if (now === shown) return;
  shown = now;
  document.body.dataset.tray = lesson === 'read' ? 'read' : 'signs';
  document.body.dataset.may = may;
  for (const b of signButtons) { b.disabled = !open; b.classList.toggle('made', made?.sign === b.dataset.sign); }
  for (const el of document.querySelectorAll('.seat')) el.classList.remove('acts');
  [...$('mine').children].forEach((el) => { el.disabled = !moves.length; });
  if (may) $('go').textContent = W[{ show: 'showMe', repeat: 'repeat', next: 'next' }[may]];
};
const refresh = () => {
  if (table.lesson) { refreshLesson(); return; }
  const { moves, phase, open, game } = table;
  const mine = moves.length > 0;
  if (tray?.turn !== turnNow()) tray = null;
  const name = ended ? 'end' : mine ? tray?.name ?? (phase === 'play' ? 'calls' : 'signs') : 'signs';
  const may = ended ? '' : mine ? (name === 'signs' ? 'calls' : 'signs') : phase === 'signs' && !table.signs.length ? 'go' : '';
  const calls = moves.filter((a) => a.type !== 'play');
  const seat = phase === 'play' || mine ? actor(game) : null;
  const now = [name, may, open, seat, made?.sign, moves.map((a) => a.card ?? callName(a))].join('|');
  if (now === shown) return;
  shown = now;
  document.body.dataset.tray = name;
  document.body.dataset.may = may;
  document.body.dataset.at = phase;
  for (const b of signButtons) { b.disabled = !open; b.classList.toggle('made', made?.sign === b.dataset.sign); }
  for (const el of document.querySelectorAll('.seat')) el.classList.toggle('acts', Number(el.dataset.seat) === seat);
  [...$('mine').children].forEach((el, i) => { el.disabled = !moves.some((a) => a.type === 'play' && a.card === dealt[i]); });
  if (name === 'calls') {
    document.body.dataset.rows = calls.length > 2 ? 2 : 1;
    $('calls').style.setProperty('--cols', Math.ceil((calls.length + 1) / 2));
    $('calls').toggleAttribute('data-odd', calls.length % 2 === 0);
    const signs = document.createElement('button');
    signs.type = 'button';
    signs.className = 'k btn signs';
    signs.textContent = W.showSigns;
    signs.addEventListener('click', turnTray);
    $('calls').replaceChildren(signs, ...calls.map((a) => {
      const b = document.createElement('button');
      const key = callName(a);
      b.type = 'button';
      b.className = `k ${key === 'quiero' ? 'go' : 'btn'}`;
      b.textContent = W[key];
      b.dataset.call = key;
      b.addEventListener('click', () => happen(table.act(clock(), a)));
      return b;
    }));
  }
};


const frame = () => {
  requestAnimationFrame(frame);
  const ms = clock();
  if (table && !resting) happen(table.tick(ms));
  if (table && !resting) { 
    if (made && ms > made.until) made = null;
    if (ms >= lineUntil) put(standing());
    refresh();
  } else if (!table && ms > winkAt) { teresa.play('wink'); winkAt = ms + 5200; } 
  
  const face = performance.now();
  teresa.draw(face);
  ruben.draw(face);
  marta?.draw(face);
  air.draw(face, table !== null);
};
requestAnimationFrame(frame);


function makeSign(s) { return (!resting && table?.sign(s)) || false; }


const firstHand = () => {
  const [a, b, c] = Object.keys(SUITS).sort(() => Math.random() - 0.5);
  const low = () => 4 + Math.floor(Math.random() * 3);
  const hand = [`11${a}`, `${low()}${b}`, `${low()}${c}`].sort(() => Math.random() - 0.5);
  return { fixedHand: hand, fixedMuestra: `7${a}` };
};

const start = async (way) => {
  how = 'tap';
  document.body.classList.add('in');
  if (way === 'face') void withFace();
  await peopleReady.catch((e) => console.warn('te-vi people:', e.message)); 
  const scores = kept();
  table = createTable(clock(), scores ? { scores } : { match: firstHand() });
  if (scores) [$('us'), $('them')].forEach((el, i) => { el.lastElementChild.textContent = scores[i]; });
  told = {};
  say('sit', 1700);
};

let asking = null; 
async function withFace() {
  if (camera) return;
  const mine = {};
  asking = mine;
  document.body.dataset.camera = 'coming';
  try {
    const opened = await openFace($('mirror'), {
      onFace(there) {
        if (asking !== mine) return;
        document.body.dataset.camera = there ? 'on' : 'lost';
        if (!there) reader.forget();
      },
      onScores(ms, scores) {
        const read = reader.feed(ms, scores);
        if (reader.rest) how = 'face';
        if (!read) return;
        const shift = away; 
        if (makeSign({ ...read, from: read.from - shift, to: read.to - shift, how: 'face' }) && read.sign !== 'unsure') made = { sign: read.sign, until: clock() + TAP_MS };
      },
    });
    if (asking === mine) camera = opened; else opened.stop(); 
  } catch (e) {
    console.warn('te-vi:', e.message);
    if (asking !== mine) return;
    asking = null;
    showFaceSwitch();
    delete document.body.dataset.camera;
    const key = e.stage === 'camera' ? 'noCamera' : 'noReader';
    if ($('train').hidden) say(key, 5000); else $('train-says').textContent = W[key];
  }
}
function noFace() {
  asking = null;
  camera?.stop();
  camera = null;
  reader.forget();
  how = 'tap';
  delete document.body.dataset.camera;
}


const showKept = () => {
  const scores = kept();
  $('saved').hidden = $('fresh').hidden = !scores;
  if (scores) $('saved').textContent = points('saved', scores);
};
showKept();
$('fresh').addEventListener('click', () => { keep(null); showKept(); });


const LEARNED = 'te-vi.learned';
const learned = () => { try { const l = JSON.parse(localStorage.getItem(LEARNED)); return Array.isArray(l) ? l.filter((x) => EXERCISES.includes(x)) : []; } catch { return []; } };
const learn = (ex) => { try { localStorage.setItem(LEARNED, JSON.stringify([...new Set([...learned(), ex])])); } catch {  } };

const showMarks = (hits) => {
  [...$('marks').querySelectorAll('i')].forEach((el, i) => el.classList.toggle('shut', i < hits));
  $('marks').setAttribute('aria-label', `${hits} / ${NEEDED}`);
};
const showFaceSwitch = () => $('with-face').setAttribute('aria-pressed', String(Boolean(asking)));

const onTable = () => [...document.querySelectorAll('.seat, .seat .card, .said, #mine .card, #muestra, #signs .tile, #signs .card, #hand, #go')]
  .map((el) => ({ el, className: el.className, css: el.style.cssText, label: el.getAttribute('aria-label'), text: el.childElementCount ? null : el.textContent }));
const hold = () => {
  held = { table, at: clock(), dom: onTable(), vars: { dealt, row, ended, tray, made, told, lineUntil } };
  goOn(); 
};
const unhold = () => {
  ({ dealt, row, ended, tray, made, told, lineUntil } = held.vars);
  for (const { el, className, css, label, text } of held.dom) {
    el.className = className;
    el.style.cssText = css;
    if (label === null) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', label);
    if (text !== null) el.textContent = text;
  }
  $('hand').classList.remove('dealt'); 
  for (const el of document.querySelectorAll('.said')) el.classList.remove('now');
  for (const f of [teresa, ruben, marta]) f?.reset();
  marta?.go('glass');
  ({ table } = held);
  eyesBack();
  away = performance.now() - held.at;
  left = 0;
  shown = '';
  held = null;
};

function openTrain(says = $('privacy').textContent) {
  $('train-says').textContent = says;
  if (table && !table.lesson) hold();
  table = null;
  made = null;
  resting = false;
  sound.hush();
  put('');
  delete document.body.dataset.lesson;
  document.body.classList.add('in', 'rest');
  $('pause').hidden = true;
  $('train').hidden = false;
  teresa.reset();
  winkAt = performance.now() + 1400;
  const done = learned();
  for (const b of document.querySelectorAll('button[data-lesson]')) b.classList.toggle('learned', done.includes(b.dataset.lesson));
  showFaceSwitch();
  (document.querySelector('button[data-lesson]:not(.learned)') ?? document.querySelector('button[data-lesson]')).focus({ preventScroll: true });
}
const closeTrain = () => {
  if (!held) { location.reload(); return; } 
  $('train').hidden = true;
  unhold();
  rest();
};
const startLesson = async (ex) => {
  const b = document.querySelector(`button[data-lesson="${ex}"]`);
  b.setAttribute('aria-busy', 'true');
  await signsReady; 
  b.removeAttribute('aria-busy');
  if ($('train').hidden) return;
  $('train').hidden = true;
  document.body.classList.remove('rest');
  document.body.dataset.lesson = ex;
  document.body.dataset.at = 'signs';
  for (const el of document.querySelectorAll('.said')) el.classList.remove('now', 'stays');
  for (const f of [teresa, ruben, marta]) f?.reset();
  marta?.go('glass');
  if (ex !== 'unseen') ruben.play('sign-shut'); 
  $('marks').firstElementChild.textContent = W[ex];
  showMarks(0);
  told = {};
  lineUntil = 0;
  shown = '';
  table = createLesson(ex, clock());
};
for (const b of document.querySelectorAll('button[data-lesson]')) b.addEventListener('click', () => startLesson(b.dataset.lesson));
for (const id of ['practice', 'practice-too']) $(id).addEventListener('click', () => openTrain());
$('train-back').addEventListener('click', closeTrain);
$('with-face').addEventListener('click', () => { if (asking) noFace(); else void withFace(); showFaceSwitch(); });
void signsReady.then(() => {
  teresa.still('sign-right', document.querySelector('button[data-lesson="make"] canvas'), SIGN_BOX);
  teresa.still('sign-kiss', document.querySelector('button[data-lesson="read"] canvas'), SIGN_BOX);
  ruben.still('down', document.querySelector('button[data-lesson="unseen"] canvas'), SIGN_BOX);
}).catch((e) => console.warn('te-vi practice:', e.message));


const rest = () => {
  if (table?.lesson) { openTrain(); return; }
  if (!table || resting) return;
  resting = true;
  stand();
  sound.hush();
  document.body.classList.add('rest');
  $('kept').textContent = points('kept', table.game.scores);
  $('pause').hidden = false;
  $('menu').hidden = false;
  $('book').hidden = true;
  teresa.play('sign-shut');
  $('resume').focus({ preventScroll: true });
};
const resume = () => {
  if (!resting) return;
  resting = false;
  goOn();
  document.body.classList.remove('rest');
  $('pause').hidden = true;
  teresa.go(table.chin ? 'go' : 'rest');
};
$('stop').addEventListener('click', rest);
$('resume').addEventListener('click', resume);
$('leave').addEventListener('click', () => { if (!table.game.over) keep(table.game.scores); location.reload(); });
$('list').addEventListener('click', () => { showBook(); $('menu').hidden = true; $('book').hidden = false; });
$('back').addEventListener('click', () => { $('menu').hidden = false; $('book').hidden = true; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.repeat) { if (!$('train').hidden) $('train-back').click(); else if (resting && !$('book').hidden) $('back').click(); else if (resting) resume(); else rest(); } });


const showSound = () => {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('sound').textContent = sound.on ? W.soundOn : W.soundOff;
};
showSound();
$('sound').addEventListener('click', () => { sound.toggle(); showSound(); });
document.addEventListener('visibilitychange', () => {
  sound.hidden(document.hidden);
  if (document.hidden) stand();
  else if (!resting) goOn();
});
addEventListener('click', (e) => { 
  const b = e.target.closest?.('button');
  if (!b || b.id === 'sound') return;
  sound.start();
  if (!b.dataset.sign && b.id !== 'catch' && !b.classList.contains('card')) sound.press();
}, { capture: true });

$('by-face').addEventListener('click', () => start('face'));
$('by-tap').addEventListener('click', () => start('tap'));
$('go').addEventListener('click', () => happen(table.go(clock())));
$('switch').addEventListener('click', turnTray);
$('again').addEventListener('click', () => {
  if (table.game.over) for (const id of ['us', 'them']) $(id).lastElementChild.textContent = '0';
  sound.hush();
  table.next(clock());
  lineUntil = 0;
});
$('catch').addEventListener('click', () => {
  if (!table?.catch(clock())) return;
  $('catch').classList.remove('here');
  ruben.go('rest');
  called(YOU, 'Te vi.');
  sound.press();
});
[...$('mine').children].forEach((el, i) => el.addEventListener('click', () => happen(table.act(clock(), table.moves.find((a) => a.type === 'play' && a.card === dealt[i])))));
addEventListener('pagehide', () => camera?.stop());
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^\d$/.test(e.key)) return;
  sound.start();
  signButtons[(Number(e.key) + 9) % 10].click();
});


window.__teVi = { get table() { return table; }, get shown() { return { line, tray: document.body.dataset.tray, may: document.body.dataset.may }; }, sound, engine, teresa, ruben, get marta() { return marta; }, reader, signsReady, NAMES, BAZA_MS, clock };
document.body.dataset.ready = '1';
