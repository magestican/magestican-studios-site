

import { actor, TRUCO_CALLS } from '../../../web-engine/truco-rules/trucoRules.js';
import { openFace } from './camera.js';
import { createFaceReader } from './face.js';
import { createFace, loadPeople } from './people.js';
import { MATE_MS } from './rival.js';
import { cardsOf, signOf, SIGNS, signsIn } from './signs.js';
import { createEngine, createTableSound } from './sound.js';
import { BAZA_MS, createTable, NAMES, RUBEN, TAP_MS, TERESA, YOU } from './table.js';
import { pick, WORDS } from './words.js';

const $ = (id) => document.getElementById(id);
const lang = pick(navigator.languages);
const W = WORDS[lang];
document.documentElement.lang = lang;
for (const el of document.querySelectorAll('[data-w]')) el.textContent = W[el.dataset.w];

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
let winkAt = performance.now() + 2500;


const put = (key) => {
  if (key === line) return;
  line = key;
  $('line').textContent = key ? W[key] : '';
  sound.say(key);
};

const say = (key, ms, times = Infinity) => {
  if ((told[key] ?? 0) >= times) return;
  told[key] = (told[key] ?? 0) + 1;
  lineUntil = clock() + ms;
  put(key);
};

const standing = () => {
  const eye = document.body.dataset.camera;
  if (eye === 'coming') return 'loading';
  if (eye === 'lost') return 'noFace';
  if (eye === 'on' && !reader.rest) return 'learning';
  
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
const seatOf = (seat) => document.querySelector(`.seat[data-seat="${seat}"]`);
const clearRow = () => {
  for (const el of document.querySelectorAll('.seat')) { el.classList.remove('won', 'beaten'); el.lastElementChild.classList.remove('fell'); setCard(el.lastElementChild, null); }
};
const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

const called = (seat, text) => {
  const el = document.querySelector(`.said[data-seat="${seat}"]`);
  if (seat !== RUBEN) for (const other of document.querySelectorAll('.said:not([data-seat="3"])')) other.classList.remove('now'); 
  el.textContent = text;
  again(el, 'now');
};

const later = (ms, fn) => { const { hands } = table; setTimeout(() => { if (table.hands === hands) fn(); }, ms); };


const people = await loadPeople(new URL('../assets/people/', import.meta.url));
const teresa = createFace($('teresa'), 'teresa', people, { still });
const ruben = createFace($('ruben'), 'ruben', people, { still });
const signButtons = SIGNS.map((sign, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.sign = sign;
  b.setAttribute('aria-label', W[sign.replace(/-(\w)/, (_, c) => c.toUpperCase())]);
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

const signsReady = loadPeople(new URL('../assets/signs/', import.meta.url), people)
  .then(() => { for (const b of signButtons) teresa.still(`sign-${b.dataset.sign}`, b.firstChild, SIGN_BOX); })
  .catch((e) => console.warn('te-vi signs:', e.message));


const eyesBack = () => { if (table.eyes === 'glass') ruben.go('glass'); };


const deal = ({ mine, muestra }) => {
  dealt = mine;
  row = 0;
  ended = false;
  tray = null;
  clearRow();
  for (const el of document.querySelectorAll('.said')) el.classList.remove('now', 'stays');
  teresa.reset();
  ruben.reset();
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
  const el = seatOf(seat).lastElementChild;
  setCard(el, c);
  again(el, 'fell');
  sound.card();
  if (seat === YOU) { const mine = $('mine').children[dealt.indexOf(c)]; mine.classList.remove('lit'); setCard(mine, null); }
};

const spoke = ({ who, seat, say: what }) => {
  let lead = 0;
  
  if (seat === TERESA) lead = teresa.play('say');
  if (seat === RUBEN && table.eyes === 'you') lead = ruben.play('say');
  called(seat, WORDS.es[what === 'contraflor-resto' ? 'contraflorResto' : what]);
  sound.call(who, what, lead);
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
  down() { ruben.go('glass'); },
  up() { ruben.go('rest'); },
  tells() { say('mine', 9000, 2); }, 
  rests() { teresa.go('rest'); if (line === 'mine') lineUntil = 0; },
  nod() { teresa.play('nod'); sound.passed(); },
  doubt() { teresa.play('doubt'); },
  caught() { teresa.play('caught'); say('caught', 4200, 1); },
  tilt() { teresa.play('tilt'); say('tilt', 3200); },
  'te-vi'() { sound.teVi(ruben.play('te-vi')); called(RUBEN, 'Te vi.'); eyesBack(); },
  signs({ seat, sign }) {
    if (seat === TERESA) { teresa.play(`sign-${sign}`); } else { ruben.play(`sign-${sign}`); say('his', MATE_MS, 3); }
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
    again(el, 'up');
  },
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
const refresh = () => {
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
  $('switch').textContent = name === 'signs' ? W.showCalls : W.showSigns;
  for (const b of signButtons) { b.disabled = !open; b.classList.toggle('made', made?.sign === b.dataset.sign); }
  for (const el of document.querySelectorAll('.seat')) el.classList.toggle('acts', Number(el.dataset.seat) === seat);
  [...$('mine').children].forEach((el, i) => { el.disabled = !moves.some((a) => a.type === 'play' && a.card === dealt[i]); });
  if (name === 'calls') {
    $('calls').replaceChildren(...calls.map((a) => {
      const b = document.createElement('button');
      const key = callName(a);
      b.type = 'button';
      b.textContent = W[key];
      b.dataset.call = key;
      b.classList.toggle('quiet', key === 'noquiero' || key === 'mazo');
      b.addEventListener('click', () => happen(table.act(clock(), a)));
      return b;
    }));
  }
};


const frame = () => {
  requestAnimationFrame(frame);
  const ms = clock();
  if (table) {
    happen(table.tick(ms));
    if (made && ms > made.until) made = null;
    if (ms >= lineUntil) put(standing());
    refresh();
  } else if (ms > winkAt) { teresa.play('wink'); winkAt = ms + 5200; } 
  teresa.draw(ms);
  ruben.draw(ms);
};
requestAnimationFrame(frame);


function makeSign(s) { return table?.sign(s) ?? false; }


const firstHand = () => {
  const [a, b, c] = Object.keys(SUITS).sort(() => Math.random() - 0.5);
  const low = () => 4 + Math.floor(Math.random() * 3);
  const hand = [`11${a}`, `${low()}${b}`, `${low()}${c}`].sort(() => Math.random() - 0.5);
  return { fixedHand: hand, fixedMuestra: `7${a}` };
};

const start = (way) => {
  how = 'tap';
  document.body.classList.add('in');
  table = createTable(clock(), { match: firstHand() });
  told = {};
  say('sit', 1700);
  if (way === 'face') void withFace();
};

async function withFace() {
  document.body.dataset.camera = 'coming';
  try {
    camera = await openFace($('mirror'), {
      onFace(there) {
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
  } catch (e) {
    console.warn('te-vi:', e.message);
    delete document.body.dataset.camera;
    say(e.stage === 'camera' ? 'noCamera' : 'noReader', 5000);
  }
}


const showSound = () => {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('sound').setAttribute('aria-label', sound.on ? W.soundOn : W.soundOff);
};
showSound();
$('sound').addEventListener('click', () => { sound.toggle(); showSound(); });
document.addEventListener('visibilitychange', () => {
  sound.hidden(document.hidden);
  if (document.hidden) left = performance.now();
  else if (left) { away += performance.now() - left; left = 0; }
});
addEventListener('click', (e) => { 
  const b = e.target.closest?.('button');
  if (!b || b.id === 'sound') return;
  sound.start();
  if (!b.dataset.sign && b.id !== 'catch' && !b.classList.contains('card')) sound.press();
}, { capture: true });

$('by-face').addEventListener('click', () => start('face'));
$('by-tap').addEventListener('click', () => start('tap'));
$('go').addEventListener('click', () => table.go(clock()));
$('switch').addEventListener('click', () => {
  tray = { turn: turnNow(), name: document.body.dataset.tray === 'signs' ? 'calls' : 'signs' };
});
$('again').addEventListener('click', () => {
  if (table.game.over) for (const id of ['us', 'them']) $(id).lastElementChild.textContent = '0';
  sound.hush();
  table.next(clock());
  lineUntil = 0;
});
$('catch').addEventListener('click', () => {
  if (!table?.catch()) return;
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


window.__teVi = { get table() { return table; }, get shown() { return { line, tray: document.body.dataset.tray, may: document.body.dataset.may }; }, sound, engine, teresa, ruben, reader, signsReady, NAMES, BAZA_MS, clock };
document.body.dataset.ready = '1';
