













import { needed } from '../../../web-engine/wordchain/wordchainRules.js';
import { defaultLink } from '../../../web-engine/wordchain/wordchainLang.js';
import { trackEvent } from '../../../web-engine/visits/visits.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import {
  LANG, STEPS, DEAD_ENDS, deadSyllables, leadsTo, trapQuery, readTrap, trapKey, newTrapRide, pageToMove, carriagesPast, showsHint,
  turnLeft, trapState, playTrapWord, pageAnswers, standStill, savingWord, cleanTraps, withThree, withLaid, withTrapRide, trapRideOf, howItWent,
} from './deadEnd.js';
import { DEAD_STRINGS as K } from './deadEndStrings.js';
import { dayNumber } from './daily.js';
import { fill } from './strings.js';
import { dailyStrings } from './dailyStrings.js';
import { trapBase } from './shareBase.js';
import { createMeant } from './meant.js';
import { cheer } from './cheer.js';
import { setClock, toLastCar, trainCars } from './stage.js';

const BOOK_KEY = 'relaywise-trap-v1';
const LAST_SECONDS = 5;
const THINKS = [900, 1400];  
const COUPLES = 750;         
const STANDS = 1500;         
const D = dailyStrings(LANG);
const STAKES = [K.stake0, K.stake1, K.stake2, K.stake3];
const DEEDS = [K.deed0, K.deed1, K.deed2, K.deed3];

const betLine = (line, bet) => (bet === null ? '' : fill(line, { b: DEEDS[bet] }));
const counted = (bet) => (bet === null ? 0 : bet + 1); 

















export function createDeadEnd({ words, gameName, params, timer, getDict, rng, sfx, ui, onOpen, onDraw, onCouple, onClose, onToday }) {
  const $ = (id) => document.getElementById(id);
  const root = $('dead');
  const trainEl = $('dead-train');
  const threeEl = $('dead-three');
  const betsEl = $('dead-bets');
  const inputEl = $('dead-word');
  const flashEl = $('dead-flash');
  const departEl = $('dead-depart');
  const meant = createMeant();
  const clockEl = $('dead-clock');
  const sendEl = $('dead-share');
  const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;

  for (const node of root.querySelectorAll('[data-k]')) node.textContent = fill(K[node.dataset.k], { n: STEPS });
  for (const node of root.querySelectorAll('[data-d]')) node.textContent = D[node.dataset.d];
  $('dead-stop').textContent = words.giveUp;
  root.setAttribute('aria-label', K.name);
  threeEl.setAttribute('aria-label', K.choose);
  betsEl.setAttribute('aria-label', K.loser);
  inputEl.setAttribute('aria-label', words.inputLabel);

  
  let book = readBook();
  function readBook() {
    try { return cleanTraps(JSON.parse(localStorage.getItem(BOOK_KEY))); } catch { return cleanTraps(null); }
  }
  function save(next) {
    book = next;
    try { localStorage.setItem(BOOK_KEY, JSON.stringify(book)); } catch {  }
  }
  const keep = (ride) => save(withTrapRide(book, ride));

  const link = readTrap(params);
  let laying = false;
  let chosen = null;     
  let bet = 0;           
  let how = null;        
  let own = false;       
  let shown = null;      
  let dict = null;
  let clock = null;
  let lastTick = null;
  let pushed = false;
  let afterClose = null;
  let shownStep = null;
  let door = null;       

  const ride = () => (link ? trapRideOf(book, link) : null);
  const isOpen = () => !root.hidden;
  function step() {
    if (laying || !link) return 'lay';
    const r = ride();
    if (!r) return 'platform';
    return r.end && shown === null ? 'end' : 'ride';
  }

  
  function bufferStop() {
    const li = Object.assign(document.createElement('li'), { className: 'rw-stop rk-buffer_stop' });
    li.append(Object.assign(document.createElement('span'), { className: 'visually-hidden', textContent: K.deadEnd }));
    return li;
  }
  function putTrain(cars, { grown = false, waits = false } = {}) {
    trainEl.replaceChildren(...cars);
    trainEl.classList.toggle('is-waiting', waits);
    trainEl.classList.toggle('has-shove', grown);
    toLastCar(trainEl);
  }
  const link1 = defaultLink(LANG);

  function drawRideTrain(r, grown) {
    const all = trapState(dict, r).chain;
    const chain = shown === null ? all : all.slice(0, shown);
    const last = chain.length - 1;
    const cars = trainCars({ words: chain.map((c) => c.text), lang: LANG, link: link1, look: (k) => ({ page: 'car_friend', dead: 'car_new' }[chain[k].who] ?? (k === last ? 'car_new' : 'car')) });
    if (grown) { cars[last].classList.add('is-new'); onCouple(); }
    if (chain[last].who === 'dead') cars.push(bufferStop());
    putTrain(cars, { grown });
  }

  function drawBets() {
    $('dead-bet').textContent = betLine(K.bet, bet) || K.noBet;
    betsEl.replaceChildren(...STAKES.map((name, k) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: `rw-ticket rk-ticket_small${name.length > 4 ? ' is-long' : ''}`, textContent: name });
      b.setAttribute('aria-pressed', String(k === bet));
      b.addEventListener('click', () => {
        ui.play('tap');
        bet = k === bet ? null : k; 
        drawBets();
        betsEl.children[k].focus({ preventScroll: true });
      });
      return b;
    }));
  }

  function drawLay() {
    drawBets();
    $('dead-choose').textContent = own ? K.own : K.choose;
    sendEl.disabled = !dict || !chosen;
    if (!dict) { putTrain([bufferStop()]); return; }
    threeEl.replaceChildren(...book.three.map((t) => {
      const word = DEAD_ENDS[t.dead];
      const b = Object.assign(document.createElement('button'), { type: 'button', className: `rw-ticket rk-ticket_small${word.length > 4 ? ' is-long' : ''}`, textContent: word });
      b.setAttribute('aria-pressed', String(trapKey(t) === trapKey(chosen)));
      b.addEventListener('click', () => {
        ui.play('tap');
        chosen = t;
        own = false;
        draw({ grown: true });
        [...threeEl.children].find((x) => x.getAttribute('aria-pressed') === 'true')?.focus({ preventScroll: true });
      });
      return b;
    }));
    const cars = trainCars({ words: [leadsTo(dict, chosen.dead), DEAD_ENDS[chosen.dead]], lang: LANG, link: link1, engine: false, look: (k) => (k ? 'car_new' : 'car') });
    cars[1].classList.add('is-new');
    putTrain([...cars, bufferStop()], { grown: shownStep === 'lay' });
  }

  function drawPlatform() {
    putTrain([...trainCars({ words: ['?'], lang: LANG, link: 'letter' }), bufferStop()], { waits: true });
    const answer = $('dead-answer');
    answer.hidden = !link.how;
    if (link.how) answer.textContent = fill({ trap: K.answerTrap, through: K.answerThrough, late: K.answerLate }[link.how.end], { n: link.how.n, w: DEAD_ENDS[link.how.dead] });
    
    if (link.how && link.how.bet !== null) answer.textContent += `\n${betLine(link.how.end === 'through' ? K.iPay : K.friendPays, link.how.bet)}`;
    $('dead-stake').closest('.rw-sign').hidden = link.bet === null;
    $('dead-stake').textContent = link.bet === null ? '' : DEEDS[link.bet];
  }

  function drawSign(r) {
    
    const mine = !r.end && !pageToMove(r);
    const sign = $('dead-next');
    sign.textContent = mine ? needed(dict, trapState(dict, r).game).join(' / ') : '· · ·';
    inputEl.placeholder = mine ? fill(D.ph, { x: sign.textContent }) : '';
    const avoid = $('dead-avoid');
    const wasHidden = avoid.hidden;
    avoid.hidden = !showsHint(r);
    if (!avoid.hidden) avoid.lastElementChild.textContent = fill(K.avoid, { x: deadSyllables(dict, r.dead).map((s) => `"${s}"`).join(', ') });
    return wasHidden !== avoid.hidden;
  }

  function drawClock() {
    const r = ride();
    const seconds = r ? r.timer : timer();
    const el = clockEl;
    const now = step();
    el.hidden = !seconds || !!r?.end || !['platform', 'ride'].includes(now);
    if (el.hidden) return;
    const left = (r && turnLeft(r, Date.now())) ?? seconds;
    const secs = Math.ceil(left);
    el.setAttribute('aria-label', fill(D.seconds, { n: secs }));
    setClock(el, left, { late: left > 0 && secs <= LAST_SECONDS });
  }

  function drawEnd(r) {
    const n = carriagesPast(r);
    const total = $('dead-total');
    total.textContent = { trap: DEAD_ENDS[r.dead], through: fill(K.steps, { n, all: STEPS }), late: n === 1 ? D.one : fill(D.many, { n }) }[r.end];
    $('dead-verdict').textContent = { trap: K.deadEnd, through: K.through, late: K.stopped }[r.end];
    $('dead-said').textContent = { trap: K.saidTrap, through: K.saidThrough, late: K.saidLate }[r.end];
    const pays = $('dead-pays');
    pays.hidden = link.bet === null;
    pays.textContent = betLine(r.end === 'through' ? K.friendPays : K.iPay, link.bet);
    const saving = r.end === 'through' ? null : savingWord(dict, r);
    $('dead-more').textContent = [saving && fill(K.saving, { w: saving }), r.end !== 'trap' && fill(K.was, { w: DEAD_ENDS[r.dead] })].filter(Boolean).join('\n');
  }

  function draw({ grown = false } = {}) {
    if (!isOpen()) return;
    const now = step();
    root.dataset.step = now;
    for (const part of root.querySelectorAll('[data-step-of]')) part.hidden = !part.dataset.stepOf.split(' ').includes(now);
    const r = ride();
    let moved = now !== shownStep;
    if (now === 'lay') drawLay();
    else if (now === 'platform') drawPlatform();
    else if (dict) {
      drawRideTrain(r, grown);
      if (drawSign(r)) moved = true;
      $('dead-stop').disabled = !!r.end || pageToMove(r);
      if (now === 'end') drawEnd(r);
    }
    drawClock();
    onDraw();
    const fresh = now !== shownStep;
    shownStep = now;
    if (moved) onOpen();
    if (fresh) focusStep(now);
  }

  function focusStep(now) {
    if (now === 'ride') { inputEl.focus({ preventScroll: true }); return; }
    if (now === 'end') inputEl.blur();
    if (!coarse()) ({ lay: sendEl, platform: departEl, end: $('dead-back') })[now].focus({ preventScroll: true });
  }

  
  function run() { clock ??= setInterval(beat, 200); }
  function rest() { clearInterval(clock); clock = null; }
  function beat() {
    const r = ride();
    if (!r || r.end) { rest(); return; }
    const left = turnLeft(r, Date.now());
    if (left === 0) { stopHere(); return; }
    if (!isOpen() || left === null) return;
    drawClock();
    const secs = Math.ceil(left);
    if (secs > LAST_SECONDS) lastTick = null;
    else if (secs !== lastTick) { lastTick = secs; ui.play('tick'); }
  }

  
  function finish() {
    rest();
    const r = ride();
    shown = null;
    if (!r.done) {
      keep({ ...r, done: true });
      trackEvent('trap_finished', { end: r.end, carriages: carriagesPast(r), bet: counted(link.bet) });
    }
    draw();
  }

  
  function stopHere() {
    const r = ride();
    if (!r || r.end || pageToMove(r)) return;
    keep(standStill(r));
    flash('');
    if (isOpen()) sfx.play('lose');
    finish();
  }

  
  function playOut(r) {
    rest();
    const all = trapState(dict, r).chain.length;
    const later = (ms, then) => setTimeout(() => { if (shown !== null) then(); }, ms);
    if (r.end === 'through') {
      shown = all;
      draw({ grown: true });
      later(COUPLES, () => { if (isOpen()) sfx.play('win'); finish(); if (isOpen()) cheer(root, trainEl); });
      return;
    }
    shown = all - 1;
    draw({ grown: true });
    later(COUPLES, () => {
      shown = all;
      if (isOpen()) sfx.play('wordThem');
      draw({ grown: true });
      later(STANDS, () => { if (isOpen()) sfx.play('lose'); finish(); });
    });
  }

  function pageTurn(ms) {
    setTimeout(() => {
      const r = ride();
      if (!r || !pageToMove(r)) return;
      keep(pageAnswers(dict, r, Date.now(), rng));
      lastTick = null;
      if (isOpen()) sfx.play('wordThem');
      draw({ grown: true });
    }, ms);
  }

  async function depart() {
    if (!meant()) return;
    if (step() !== 'platform') { draw(); return; }
    departEl.disabled = true;
    try {
      dict = await getDict(LANG);
    } catch {
      return; 
    } finally {
      departEl.disabled = false;
    }
    if (step() !== 'platform') return;
    sfx.play('depart');
    lastTick = null;
    keep(newTrapRide({ dead: link.dead, first: link.first, timer: timer(), now: Date.now() }));
    run();
    draw();
  }

  let flashTimer = null;
  function flash(text) {
    clearTimeout(flashTimer);
    flashEl.textContent = text;
    if (text) flashTimer = setTimeout(() => { flashEl.textContent = ''; }, 2600);
  }
  function errorText(code) {
    switch (code) {
      case 'dead': return D.dead;
      case 'shape': return words.errShapeKo;
      case 'notWord': return words.errNotWord;
      case 'link': return fill(words.errLink, { x: needed(dict, trapState(dict, ride()).game).join(' / ') });
      case 'used': return words.errUsed;
      default: return '';
    }
  }

  function send() {
    const text = inputEl.value;
    const r = ride();
    
    if (!text.trim() || step() !== 'ride' || !dict || r.end || pageToMove(r)) return;
    const res = playTrapWord(dict, r, text, Date.now());
    if (res.error === 'over') { stopHere(); return; }
    if (res.error) {
      ui.play('error');
      flash(errorText(res.error));
      root.classList.remove('is-refused');
      void root.offsetWidth; 
      root.classList.add('is-refused');
      inputEl.select();
      return;
    }
    inputEl.value = '';
    
    setTimeout(() => { if (inputEl.value && text.endsWith(inputEl.value)) inputEl.value = ''; }, 0);
    flash('');
    keep(res.ride);
    sfx.play('word');
    if (res.ride.end) { playOut(res.ride); return; }
    draw({ grown: true });
    pageTurn(THINKS[0] + rng() * (THINKS[1] - THINKS[0]));
  }

  
  function lay() {
    laying = true;
    if (dict) {
      save(withThree(dict, book, dayNumber(new Date()), rng));
      chosen ??= book.three[0];
    }
    draw();
  }

  function share() {
    if (!dict || !chosen) return;
    const trap = chosen;
    const wager = bet;
    const answers = how;
    const said = answers ? fill({ trap: K.mineTrap, through: K.mineThrough, late: K.mineLate }[answers.end], { n: answers.n }) : fill(K.invite, { n: STEPS });
    const settled = answers ? betLine(answers.end === 'through' ? K.mineWon : K.mineLost, answers.bet) : '';
    const cars = '\u{1F683}'.repeat(answers ? answers.n : 1);
    const picture = `\u{1F682}${cars}${answers ? (answers.end === 'trap' ? '\u{1F6A7}' : '') : '\u{2753}\u{1F6A7}'}`;
    ui.play('tap');
    
    
    shareLink({
      link: `${trapBase(location.href)}?${trapQuery({ ...trap, bet: wager, how: answers })}&lang=${LANG}`,
      gameName,
      text: [K.name, picture, settled, said, betLine(K.bet, wager)].filter(Boolean).join('\n'),
      button: sendEl,
    }).then((res) => {
      if (res?.via === 'cancelled') return;
      save(withLaid(book, trap));
      trackEvent('trap_laid', { via: res?.via, door, bet: counted(wager) });
      if (answers) trackEvent('trap_answered', { end: answers.end, carriages: answers.n, bet: counted(answers.bet) });
    }, () => {});
  }

  
  function open({ fromLink = false, from = 'link' } = {}) {
    if (isOpen()) return;
    meant();
    door = from;
    if (!fromLink) trackEvent('trap_board', { door });
    laying = !fromLink;
    how = null;
    bet = 0;
    own = false;
    chosen = null;
    shown = null;
    shownStep = null;
    lastTick = null;
    if (fromLink) {
      const key = trapKey(link);
      if (book.laid.includes(key) && !ride()) {
        own = true;
        laying = true;
        chosen = { dead: link.dead, first: link.first };
        how = link.how;
        bet = link.bet;
      } else if (!ride() && book.ridden.includes(key)) laying = true; 
      else if (!ride()) trackEvent('trap_opened', { answer: link.how ? 1 : 0, bet: counted(link.bet) });
    }
    root.hidden = false;
    onOpen();
    history.pushState({ relaywiseDead: true }, '');
    pushed = true;
    
    
    const drawn = !!dict && laying;
    if (drawn) lay(); else draw();
    getDict(LANG).then((d) => {
      dict = d;
      if (!isOpen() || drawn) return;
      if (laying) { lay(); return; }
      const r = ride();
      if (r?.end) { finish(); return; }
      if (r) { run(); if (pageToMove(r)) pageTurn(0); }
      shownStep = null;
      draw();
    }, () => {});
  }

  function close() {
    if (!isOpen()) return;
    root.hidden = true;
    pushed = false;
    
    if (shown !== null) finish();
    const then = afterClose;
    afterClose = null;
    (then ?? onClose)();
  }
  function back(then = null) {
    afterClose = then;
    if (pushed) history.back();
    else close();
  }

  
  departEl.addEventListener('click', depart);
  $('dead-form').addEventListener('submit', (e) => { e.preventDefault(); send(); });
  inputEl.addEventListener('keydown', (e) => {
    
    if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
  });
  $('dead-stop').addEventListener('click', stopHere);
  for (const id of ['dead-send', 'dead-stop']) $(id).addEventListener('pointerdown', (e) => e.preventDefault());
  sendEl.addEventListener('click', share);
  $('dead-back').addEventListener('click', () => { ui.play('open'); how = howItWent(ride(), link.bet); bet = link.bet ?? 0; lay(); });
  $('dead-today').addEventListener('click', () => back(onToday));
  globalThis.addEventListener('popstate', close);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });

  return {
    isOpen,
    open: (from) => { ui.play('open'); open({ from }); },
    
    async front() {
      dict = await getDict(LANG);
      save(withThree(dict, book, dayNumber(new Date()), rng));
      $('dead-front-word').textContent = DEAD_ENDS[book.three[0].dead];
    },
    back: () => { ui.play('back'); back(); },
    
    heading() {
      const r = ride();
      const riding = ['ride', 'end'].includes(step()) && dict;
      return [K.name, ...(riding ? [Object.assign(document.createElement('small'), { textContent: fill(K.steps, { n: carriagesPast(r), all: STEPS }) })] : [])];
    },
    
    resume() {
      if (link) open({ fromLink: true });
      return !!link;
    },
    controls: () => [...root.querySelectorAll('button, input')].filter((b) => !b.disabled && b.getClientRects().length),
    
    view: () => ({ step: step(), how, chosen, bet, ride: ride(), three: book.three, chain: dict && ride() ? trapState(dict, ride()).chain : [] }),
  };
}
