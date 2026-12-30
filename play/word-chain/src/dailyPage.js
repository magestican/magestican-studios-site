












import { defaultLink, LANGS } from '../../../web-engine/wordchain/wordchainLang.js';
import { needed } from '../../../web-engine/wordchain/wordchainRules.js';
import { trackEvent } from '../../../web-engine/visits/visits.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';
import {
  RIDE_SECONDS, dayNumber, openingDay, nextTrainIn, newRide, rideState, secondsLeft, tryWord, uncouple, readPace,
  carriagesAt, shareQuery, cleanBook, rideOf, withRide, streak, splitWord,
} from './daily.js';
import { fill } from './strings.js';
import { dailyStrings } from './dailyStrings.js';

const BOOK_KEY = 'relaywise-daily-v1';
const LAST_SECONDS = 5;
const PICTURE_MAX = 24;      














export function createDaily({ lang, words, gameName, params, wordLang, getDict, sfx, ui, onNormal, onClose }) {
  const D = dailyStrings(lang);
  const $ = (id) => document.getElementById(id);
  const root = $('daily');
  const openEl = $('daily-open');
  const trainEl = $('daily-train');
  const friendEl = $('daily-friend');
  const inputEl = $('daily-word');
  const flashEl = $('daily-flash');
  const formEl = $('daily-form');
  const departEl = $('daily-depart');
  const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;

  for (const node of root.querySelectorAll('[data-d]')) node.textContent = D[node.dataset.d];
  
  const about = root.querySelector('[data-d="about"]');
  about.textContent = about.textContent.replace(/([.。])\s*(?=\S)/g, '$1\n');
  $('daily-open-name').textContent = D.today;
  inputEl.setAttribute('aria-label', words.inputLabel);
  $('daily-back').setAttribute('aria-label', D.back);
  trainEl.setAttribute('aria-label', D.yourTrain);

  
  
  let book = readBook();
  function readBook() {
    try { return cleanBook(JSON.parse(localStorage.getItem(BOOK_KEY))); } catch { return cleanBook(null); }
  }
  function keep(ride) {
    book = withRide(book, ride);
    try { localStorage.setItem(BOOK_KEY, JSON.stringify(book)); } catch {  }
  }
  const today = () => dayNumber(new Date());
  const linkDay = params.get('day');
  const fromLink = linkDay !== null;
  const linkLang = LANGS.includes(params.get('wl')) ? params.get('wl') : null;

  let day = today();
  let words8 = wordLang();     
  let friend = null;           
  let hasLeft = false;         
  let dict = null;
  let timer = null;
  let lastTick = null;
  let drawnFriend = -1;
  let pushed = false;
  let afterClose = null;

  const ride = () => rideOf(book, words8, day);
  const isOpen = () => !root.hidden;
  function step() {
    const r = ride();
    if (!r) return 'platform';
    return secondsLeft(r, Date.now()) > 0 ? 'running' : 'arrived';
  }
  const count = (n) => (n === 1 ? D.one : fill(D.many, { n }));

  
  function carriage({ text }, k) {
    const li = document.createElement('li');
    li.className = `wcd-car skin-parchment-plaque${k ? '' : ' is-engine is-on'}`;
    li.lang = words8;
    const [head, middle, tail] = splitWord(words8, defaultLink(words8), text);
    const join = (s, on) => (on && s ? Object.assign(document.createElement('b'), { textContent: s }) : document.createTextNode(s));
    
    li.append(join(head, k > 0), document.createTextNode(middle), join(tail, true));
    return li;
  }

  function drawTrain({ chain }, grown) {
    trainEl.replaceChildren(...chain.map(carriage));
    trainEl.classList.toggle('has-shove', grown);
    if (grown) trainEl.lastElementChild.classList.add('is-new');
    
    trainEl.scrollLeft = trainEl.scrollWidth;
  }

  function drawFriend(second) {
    friendEl.hidden = !friend;
    if (!friend) return;
    const n = carriagesAt(friend, second);
    if (n === drawnFriend) return;
    drawnFriend = n;
    $('daily-friend-count').textContent = count(n);
    const cars = $('daily-friend-train');
    while (cars.children.length > n + 1) cars.lastElementChild.remove();
    while (cars.children.length < n + 1) cars.append(document.createElement('li'));
    cars.scrollLeft = cars.scrollWidth;
  }

  function drawSign(game) {
    const sign = $('daily-next');
    sign.lang = words8;
    sign.textContent = needed(dict, game).join(' / ');
    inputEl.placeholder = fill(D.ph, { x: sign.textContent });
  }

  function drawClock(left) {
    const secs = Math.ceil(left);
    const clock = $('daily-clock');
    clock.textContent = String(secs);
    clock.setAttribute('aria-label', fill(D.seconds, { n: secs }));
    $('daily-clock-bar').style.transform = `scaleX(${left / RIDE_SECONDS})`;
    root.classList.toggle('is-late', left > 0 && secs <= LAST_SECONDS);
  }

  let shownStep = null;
  function draw({ grown = false } = {}) {
    if (!isOpen()) return;
    const now = step();
    root.dataset.step = now;
    $('daily-number').textContent = fill(D.number, { n: day });
    for (const part of root.querySelectorAll('[data-step-of]')) part.hidden = part.dataset.stepOf !== now;
    const r = ride();
    if (now === 'platform') {
      trainEl.replaceChildren();
      $('daily-left').hidden = !hasLeft;
      drawFriend(RIDE_SECONDS);
      drawClock(RIDE_SECONDS);
    } else if (dict) {
      const state = rideState(dict, r);
      const n = state.chain.length - 1;
      drawTrain(state, grown);
      $('daily-count').textContent = count(n);
      $('daily-uncouple').disabled = n < 1;
      drawFriend(RIDE_SECONDS - secondsLeft(r, Date.now()));
      drawClock(secondsLeft(r, Date.now()));
      drawSign(state.game);
      if (now === 'arrived') drawArrival(n);
    }
    if (now !== shownStep) { shownStep = now; fit(); focusStep(now); }
  }

  function drawArrival(n) {
    $('daily-total').textContent = count(n);
    const versus = $('daily-versus');
    versus.hidden = !friend;
    if (friend) {
      const d = n - friend.length;
      versus.textContent = d === 0 ? D.level : fill(d > 0 ? D.ahead : D.behind, { n: Math.abs(d) });
    }
    const row = streak(book, today());
    $('daily-streak').hidden = row < 2;
    $('daily-streak').textContent = fill(D.streak, { n: row });
    $('daily-wait').textContent = fill(D.nextTrain, nextTrainIn(new Date()));
  }

  function focusStep(now) {
    if (now === 'running') inputEl.focus({ preventScroll: true });
    else if (now === 'platform' && !coarse()) departEl.focus({ preventScroll: true });
    else if (now === 'arrived') { inputEl.blur(); if (!coarse()) $('daily-share').focus({ preventScroll: true }); }
  }

  
  function drawTitleButton() {
    if (isOpen()) return;
    const l = wordLang();
    const r = rideOf(book, l, today());
    const done = !!r && secondsLeft(r, Date.now()) <= 0;
    openEl.classList.toggle('skin-parchment-button_primary', !done);
    openEl.classList.toggle('skin-parchment-button_secondary', done);
    $('start').classList.toggle('skin-parchment-button_primary', done);
    $('start').classList.toggle('skin-parchment-button_secondary', !done);
    const sub = $('daily-open-sub');
    sub.textContent = fill(D.number, { n: today() });
    if (done) getDict(l).then((d) => { sub.textContent = `${fill(D.number, { n: r.day })} · ${count(rideState(d, r).chain.length - 1)}`; }, () => {});
  }

  
  function run() {
    if (!timer) timer = setInterval(beat, 200);
  }
  function rest() {
    if (timer) clearInterval(timer);
    timer = null;
  }
  function beat() {
    const r = ride();
    if (!r || r.done) { rest(); return; }
    const left = secondsLeft(r, Date.now());
    if (left <= 0) { arrive(); return; }
    if (!isOpen()) return;
    drawClock(left);
    drawFriend(RIDE_SECONDS - left);
    const secs = Math.ceil(left);
    if (secs <= LAST_SECONDS && secs !== lastTick) { lastTick = secs; ui.play('tick'); }
  }

  
  function arrive() {
    rest();
    const r = ride();
    if (!dict || !r || r.done) return;
    keep({ ...r, done: true });
    const n = rideState(dict, r).chain.length - 1;
    trackEvent('daily_finished', { day, words: words8, carriages: n, friend: friend ? friend.length : -1 });
    if (isOpen()) sfx.play('win');
    draw();
    drawTitleButton();
  }

  async function depart() {
    if (step() !== 'platform') { draw(); return; }
    departEl.disabled = true;
    try {
      dict = await getDict(words8);
    } catch {
      return; 
    } finally {
      departEl.disabled = false;
    }
    ui.play('open');
    lastTick = null;
    keep(newRide({ day, lang: words8, now: Date.now() }));
    trackEvent('daily_started', { day, words: words8, friend: friend ? friend.length : -1 });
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
    const { game } = rideState(dict, ride());
    switch (code) {
      case 'dead': return D.dead;
      case 'shape': return words8 === 'vi' ? words.errShapeVi : words8 === 'ja' ? words.errShapeJa : words8 === 'ko' ? words.errShapeKo : words.errShape;
      case 'notWord': return words.errNotWord;
      case 'link': return fill(words.errLink, { x: needed(dict, game).join(' / ') });
      case 'used': return words.errUsed;
      default: return '';
    }
  }

  function send() {
    const text = inputEl.value;
    if (!text.trim() || step() !== 'running' || !dict) return;
    const res = tryWord(dict, ride(), text, Date.now());
    if (res.error === 'over') { arrive(); return; }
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
    draw({ grown: true });
  }

  function takeOff() {
    if (step() !== 'running' || !dict) return;
    const next = uncouple(dict, ride(), Date.now());
    if (next === ride()) return;
    keep(next);
    ui.play('toggleOff');
    flash('');
    draw();
  }

  function share() {
    const r = ride();
    if (!dict || !r) return;
    const n = rideState(dict, r).chain.length - 1;
    const page = params.get('lang') ? `&lang=${encodeURIComponent(params.get('lang'))}` : '';
    const picture = `\u{1F682}${'\u{1F683}'.repeat(Math.min(n, PICTURE_MAX))}`;
    ui.play('tap');
    
    shareLink({
      link: `${location.origin}${location.pathname}?${shareQuery(dict, r)}${page}`,
      gameName,
      text: `${D.today} · ${fill(D.number, { n: r.day })}\n${picture} ${count(n)}\n${D.invite}`,
      button: $('daily-share'),
    }).then((res) => {
      if (res?.via !== 'cancelled') trackEvent('daily_shared', { day: r.day, words: r.lang, carriages: n, via: res?.via });
    }, () => {});
  }

  
  function open({ link = false } = {}) {
    if (isOpen()) return;
    day = today();
    words8 = wordLang();
    friend = null;
    hasLeft = false;
    if (link) {
      day = openingDay(linkDay, today());
      words8 = linkLang ?? words8;
      hasLeft = String(day) !== linkDay;
      
      if (!hasLeft) friend = readPace(params.get('f'));
      if (friend) trackEvent('daily_friend_opened', { day, words: words8, carriages: friend.length });
    }
    drawnFriend = -1;
    shownStep = null;
    lastTick = null;
    dict = null;
    root.hidden = false;
    document.body.classList.add('at-daily');
    $('title').inert = true;
    history.pushState({ relaywiseDaily: true }, '');
    pushed = true;
    draw();
    getDict(words8).then((d) => {
      dict = d;
      if (!isOpen()) return;
      const r = ride();
      if (r && step() === 'arrived' && !r.done) arrive();
      else if (r && !r.done) run();
      shownStep = null;
      draw();
    }, () => {});
  }

  function close() {
    if (!isOpen()) return;
    root.hidden = true;
    pushed = false;
    document.body.classList.remove('at-daily');
    $('title').inert = false;
    drawTitleButton();
    const then = afterClose;
    afterClose = null;
    if (then) then();
    else onClose();
  }
  function back(then = null) {
    afterClose = then;
    if (pushed) history.back();
    else close();
  }

  
  const vv = globalThis.visualViewport;
  function fit() {
    if (!isOpen()) return;
    const riding = root.dataset.step === 'running';
    root.style.top = riding && vv ? `${vv.offsetTop}px` : '';
    root.style.height = riding && vv ? `${vv.height}px` : '';
    root.style.bottom = riding && vv ? 'auto' : '';
    trainEl.scrollLeft = trainEl.scrollWidth;
  }
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);

  
  openEl.addEventListener('click', () => { ui.play('tap'); open(); });
  departEl.addEventListener('click', depart);
  formEl.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  inputEl.addEventListener('keydown', (e) => {
    
    if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
  });
  $('daily-uncouple').addEventListener('click', takeOff);
  for (const id of ['daily-send', 'daily-uncouple']) $(id).addEventListener('pointerdown', (e) => e.preventDefault());
  $('daily-share').addEventListener('click', share);
  $('daily-normal').addEventListener('click', () => back(onNormal));
  $('daily-back').addEventListener('click', () => { ui.play('back'); back(); });
  globalThis.addEventListener('popstate', close);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    beat();
    draw();
    drawTitleButton();
  });

  drawTitleButton();

  return {
    isOpen,
    back: () => { ui.play('back'); back(); },
    refresh: drawTitleButton,
    
    resume() {
      const r = rideOf(book, wordLang(), today());
      if (fromLink) open({ link: true });
      else if (r && secondsLeft(r, Date.now()) > 0) open();
    },
    controls: () => [...root.querySelectorAll('button, input')].filter((b) => !b.disabled && b.getClientRects().length),
    
    view: () => ({ step: step(), day, words: words8, friend: friend ? [...friend] : null, chain: dict && ride() ? rideState(dict, ride()).chain.map((c) => c.text) : [] }),
  };
}
