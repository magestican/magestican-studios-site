


import { PICTURES } from './pictures.js';
import { createHuntView } from './huntView.js';
import { isHit, ringOf } from './hit.js';
import { HUNT_MS, LOCK_MS } from './room.js';
import { LOOK_MS, SAY_MS, createGuest, createHost, createSolo } from './session.js';
import { canLink, codeFromTyping, joinCodeFrom, linkFor, seat, shownCode } from './net.js';
import { say } from './words.js';
import { pageSound, PIN_MS } from './sound.js';
import { newCodeButton } from '../../../web-engine/net/stickyRoomCode.js';
import { shareInvite } from '../../../web-engine/share/shareInvite.js';
import { cleanName } from '../../../web-engine/words/coop.js';

const $ = (id) => document.getElementById(id);
const byId = new Map(PICTURES.map((p) => [p.id, p]));
const SCREENS = ['title', 'door', 'room', 'hunt', 'final'];
const keep = {
  read(k, other) { try { return JSON.parse(localStorage.getItem(`right-there:${k}`)) ?? other; } catch { return other; } },
  write(k, v) { try { localStorage.setItem(`right-there:${k}`, JSON.stringify(v)); } catch {  } },
};
const seenStore = { read: () => keep.read('seen', []), write: (v) => keep.write('seen', v) };
const sound = pageSound({ read: () => keep.read('sound', true), write: (v) => keep.write('sound', v) });
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const PLACES = ['', '1st', '2nd', '3rd'];
const solo = () => document.body.classList.contains('solo');
const place = (n) => PLACES[n] ?? `${n}th`;
const seconds = (ms) => `${(Math.round(ms / 10) / 100).toFixed(2)}\u00a0s`;

let session = null;
let code = null;

const mySeat = seat();

let here = { round: -1, phase: '', image: null, shownAt: 0, found: false, foundAt: 0, lockedUntil: 0 };
let soloTimes = [];

function screen(name) {
  if (name !== 'hunt') sound.scene(name); 
  for (const s of SCREENS) $(s).hidden = s !== name;
  document.body.dataset.screen = name; 
}

function handOver(id) { $(id).focus({ preventScroll: true }); }
const note = (id, text) => { $(id).textContent = text; };



const images = new Map();

function picture(id) {
  if (!images.has(id)) {
    const load = async (tries) => {
      const im = new Image();
      im.src = `./assets/photos/${id}.webp`;
      try { await im.decode(); return im; } catch (e) {
        if (tries <= 0) { images.delete(id); throw e; }
        await new Promise((r) => { setTimeout(r, 800); });
        return load(tries - 1);
      }
    };
    images.set(id, load(6));
    
    while (images.size > 2) images.delete(images.keys().next().value);
  }
  return images.get(id);
}



let toastTimer = 0;
function toast(text, ms = 1800) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, ms);
}

const view = createHuntView($('view'), {
  onLook() { if (!keep.read('zoomed', false)) keep.write('zoomed', true); },
  onPoint(p) {
    const now = performance.now();
    if (!session || here.phase !== 'hunt' || here.found || now < here.lockedUntil) return;
    const pic = byId.get(session.view.pic);
    
    if (isHit(pic.outline, p.x, p.y, p.margin)) {
      here.found = true;
      here.foundAt = now;
      view.ring(pic.outline);
      view.pointing(false);
      sound.cue('found');
      offerWords();
    } else {
      here.lockedUntil = now + LOCK_MS;
      view.miss(p.x, p.y);
      sound.cue('miss');
      toast(say('notThere'), LOCK_MS);
      view.pointing(false);
      setTimeout(() => { if (here.phase === 'hunt' && !here.found) view.pointing(true); }, LOCK_MS);
    }
    session.tap({ round: session.view.round, ...p, ms: now - here.shownAt });
  },
});

function onTapped(m) {
  if (m.round !== here.round) return;
  if (m.hit) {
    toast(say('foundIt', { time: seconds(m.ms) }), 4000);
    const mine = here;
    if (!solo()) setTimeout(() => { if (here === mine && here.phase === 'hunt' && session?.view.seats.some((s) => s.playing && !s.away && s.found === null)) toast(say('watching'), 4000); }, 4000);
  }
  else if (here.found) unfind();
}
function unfind() { here.found = false; $('says').hidden = true; view.unring(); view.pointing(here.phase === 'hunt'); }

function newRound(v) {
  here = { round: v.round, phase: '', image: null, shownAt: 0, found: false, foundAt: 0, lockedUntil: 0 };
  view.clear();
  view.pointing(false);
  $('toast').hidden = true;
  $('says').hidden = true;
  $('said').replaceChildren();
  const mine = here;
  const pic = byId.get(v.pic);
  if (!pic) return;
  picture(v.pic).then((im) => {
    if (here !== mine) return;
    here.image = im;
    session?.ready(v.round);
    if (here.phase === 'hunt') appear();
    else if (here.phase === 'reveal') { view.show(im); view.reveal(pic.outline); }
  }).catch(() => toast(say('noPicture'), 6000));
}


function offerWords() {
  const pic = byId.get(session.view.pic);
  $('hunt').classList.toggle('low', ringOf(pic.outline).y > (here.image.naturalHeight / here.image.naturalWidth) * 0.45);
  $('says').hidden = solo();
}


function appear() {
  view.show(here.image);
  sound.cue('look');
  const v = session.view;
  const now = performance.now();
  
  here.shownAt = v.mine?.late || (v.mine?.loaded && v.elapsed > 2500) ? session.viewAt - v.elapsed : now;
  if (v.mine?.ms != null) { here.found = true; offerWords(); view.ring(byId.get(v.pic).outline); }
  view.pointing(!here.found);
  if (v.mine?.late && !here.found) toast(say('joinNow'), 4000);
}



const nameOf = (n) => session?.view?.seats.find((s) => s.seat === n)?.name ?? '';
function onSaid(m) {
  if (here.phase !== 'hunt') return;
  if (m.n < 0) { 
    const t = document.querySelector(`#tabs [data-seat="${m.seat}"]`);
    t?.classList.remove('missed');
    if (t) { void t.offsetWidth; t.classList.add('missed'); }
    return;
  }
  const line = $('says').querySelectorAll('button')[m.n]?.textContent;
  if (!line || !nameOf(m.seat)) return;
  const li = document.createElement('li');
  const who = document.createElement('b');
  who.textContent = nameOf(m.seat);
  li.append(who, line);
  $('said').append(li);
  while ($('said').children.length > 3) $('said').firstChild.remove();
  setTimeout(() => li.remove(), 2600);
}
function onLooks(all) {
  if (here.phase === 'hunt' && here.found) view.looks(all.map(([n, ...at]) => ({ seat: n, name: nameOf(n), at })));
}
[...$('says').querySelectorAll('button')].forEach((b, n, all) => {
  b.onclick = () => {
    if (!session?.say(n)) return;
    onSaid({ seat: session.view.you, n });
    for (const o of all) o.disabled = true;
    setTimeout(() => { for (const o of all) o.disabled = false; }, SAY_MS);
  };
});

setInterval(() => {
  if (!session?.online || here.phase !== 'hunt' || here.found || !here.image || !session.view.watch) return;
  const at = view.lookNow();
  if (String(at) === here.looked) return;
  here.looked = String(at);
  session.look(at);
}, LOOK_MS);

const paper = (kind) => { const i = document.createElement('i'); i.className = `k-${kind}`; return i; };
let gone = new Set(); 
function tabs(v) {
  const el = $('tabs');
  if (v.seats.every((s) => s.found === null)) gone = new Set();
  el.replaceChildren(...v.seats.filter((s) => s.playing && !s.away).map((s) => {
    const t = document.createElement('span');
    const name = document.createElement('b');
    name.textContent = s.name;
    name.style.fontSize = `${Math.min(15, 104 / s.name.length)}px`; 
    t.append(paper('tab'), name);
    t.dataset.seat = s.seat;
    t.title = say(s.found === null ? 'stillLooking' : 'hasFound', { name: s.name });
    if (s.seat === v.you) t.classList.add('you');
    if (s.found !== null) {
      view.lookGone(s.seat);
      t.classList.add('torn');
      t.append(paper('tab-gone'));
      if (!gone.has(s.seat)) {
        t.classList.add('now');
        if (s.seat !== v.you) sound.cue('rip'); 
      }
      gone.add(s.seat);
    }
    return t;
  }));
}
let tabsKey = '';

function peopleRow(cells, you) {
  const li = document.createElement('li');
  if (you) li.className = 'you';
  li.append(...cells.map(([tag, text]) => { const c = document.createElement(tag); c.textContent = text; return c; }));
  return li;
}

const STROKE_MS = 1360; 

function pinUp(rows, after) {
  [...$('rows').children].forEach((li, i) => {
    const ms = still() ? 0 : after + (rows.length - 1 - i) * PIN_MS;
    li.style.animationDelay = `${ms}ms`;
    if (rows[i].ms !== null) sound.cue('rip', ms);
  });
}

function showReveal(v) {
  const pic = byId.get(v.pic);
  const me = v.rows.find((r) => r.seat === v.you);
  const alone = document.body.classList.contains('solo');
  const names = Object.fromEntries(v.seats.map((s) => [s.seat, s.name]));
  const nobody = v.rows.every((r) => r.ms === null);
  if (alone) {
    const best = keep.read('best', {});
    const old = best[pic.id];
    if (me?.ms != null && (old === undefined || me.ms < old)) keep.write('best', { ...best, [pic.id]: me.ms });
    soloTimes[v.round] = me?.ms ?? null;
    const time = me?.ms == null ? '' : seconds(me.ms);
    note('reveal-title', !time ? say('timeUp') : old === undefined ? say('foundIt', { time }) : me.ms < old ? say('foundBest', { time }) : say('foundOld', { time, best: seconds(old) }));
    $('rows').replaceChildren();
  } else {
    note('reveal-title', nobody ? say('nobody') : me?.place ? say(me.points === 1 ? 'youWereOne' : 'youWere', { place: place(me.place), n: me.points }) : say(me ? 'timeUp' : 'watched'));
    $('rows').replaceChildren(...v.rows.map((r) => {
      const li = peopleRow([['span', r.place ? place(r.place) : '-'], ['b', names[r.seat] ?? ''], ['span', r.ms === null ? say('notFound') : seconds(r.ms)], ['span', r.points ? `+${r.points}` : '0']], r.seat === v.you);
      const wrong = v.misses?.[r.seat] ?? [];
      if (wrong.length) { li.style.cursor = 'pointer'; li.onclick = () => { sound.press(); view.marks(wrong); }; }
      return li;
    }));
  }
  note('reveal-how', !alone && Object.values(v.misses ?? {}).some((m) => m.length) ? say('seeTaps') : '');
  const late = me?.ms === null;
  if (late) sound.cue('timeup');
  if (here.image && !here.found) sound.cue('stroke', still() ? 0 : STROKE_MS);
  if (!alone) pinUp(v.rows, late ? 1000 : 300);
  if (here.image) { if (!here.shownAt) view.show(here.image); view.reveal(pic.outline); }
  view.pointing(false);
  note('next-word', say(v.round + 1 < v.rounds ? 'nextPicture' : alone ? 'seeAlone' : 'seeOrder'));
  if (v.next) picture(v.next).catch(() => {});
}

function showFinal(v) {
  const alone = document.body.classList.contains('solo');
  const names = Object.fromEntries(v.seats.map((s) => [s.seat, s.name]));
  if (alone) {
    const found = soloTimes.filter((t) => t != null);
    note('final-title', say('aloneFound', { n: found.length, all: v.rounds }));
    $('order').replaceChildren(...soloTimes.map((t, i) => peopleRow([['span', `${i + 1}`], ['b', byId.get(here.pics[i])?.lost ?? ''], ['span', t == null ? say('notFound') : seconds(t)]], false)));
  } else {
    const first = v.order.filter((o) => o.place === 1).map((o) => names[o.seat]);
    const n = v.order[0]?.score ?? 0;
    note('final-title', !n ? say('nobodyWins') : first.length > 1 ? say('winTogether', { names: `${first.slice(0, -1).join(', ')} and ${first.at(-1)}`, n }) : say('wins', { name: first[0], n }));
    $('order').replaceChildren(...v.order.map((o) => {
      const best = v.best?.[o.seat];
      return peopleRow([['span', place(o.place)], ['b', names[o.seat]], ['span', best ? say('fastest', { time: seconds(best.ms) }) : ''], ['span', `${o.score}`]], o.seat === v.you);
    }));
  }
}

const dealtPics = [];
let ranBy = null; 
function onView(v) {
  document.body.classList.toggle('host', session?.host ?? true);
  if (ranBy !== null && ranBy !== v.host && !solo()) toast(v.host === v.you ? say('youHost') : say('newHost', { name: v.seats.find((s) => s.seat === v.host)?.name ?? '' }), 4000);
  ranBy = v.host;
  if (v.phase === 'lobby') { screen('room'); showRoom(v); here.round = -1; here.phase = 'lobby'; return; }

  if (v.round !== here.round) { if (v.round === 0) { soloTimes = []; dealtPics.length = 0; } newRound(v); }
  dealtPics[v.round] = v.pic;
  here.pics = dealtPics;
  const was = here.phase;
  here.phase = v.phase;
  const pic = byId.get(v.pic);

  if (v.phase !== was) {
    if (v.phase !== 'final') sound.scene(v.phase, pic?.ground);
    screen(v.phase === 'final' ? 'final' : 'hunt');
    $('notice').hidden = v.phase !== 'notice';
    $('reveal').hidden = v.phase !== 'reveal';
    if (v.phase !== 'hunt') { $('says').hidden = true; $('said').replaceChildren(); }
    $('tabs').parentElement.hidden = v.phase === 'reveal' || document.body.classList.contains('solo');
    if (pic) note('wanted', v.phase === 'reveal' ? say('hereItIs') : say('find', { lost: pic.lost }));
    if (v.phase === 'notice') {
      sound.cue('notice');
      note('notice-n', say(v.worth > 1 && !solo() ? 'pictureLast' : 'pictureOf', { n: v.round + 1, all: v.rounds }));
      note('notice-thing', pic?.lost ?? '');
      note('notice-where', pic?.where ?? '');
      note('notice-how', keep.read('zoomed', false) ? '' : matchMedia('(pointer: coarse)').matches ? say('howTouch') : say('howMouse'));
    }
    if (v.phase === 'hunt') { handOver('view'); if (here.image) appear(); }
    if (v.phase === 'reveal') { showReveal(v); handOver('next-btn'); }
    if (v.phase === 'final') { sound.cue('final'); showFinal(v); handOver('again-btn'); }
  }
  if (v.phase === 'hunt') {
    const key = v.seats.map((s) => `${s.seat}${s.name}${s.playing}${s.away}${s.found !== null}`).join('|');
    if (key !== tabsKey) { tabsKey = key; tabs(v); }
    
    if (here.found && v.mine && v.mine.ms === null && performance.now() - here.foundAt > 2500) unfind();
  }
  if (v.phase === 'reveal') $('hold-btn').hidden = v.held;
}


setInterval(() => {
  const v = session?.view;
  if (!v || v.left === null) { $('clock').hidden = true; return; }
  const left = Math.max(0, v.left - (performance.now() - session.viewAt));
  $('clock').hidden = v.phase !== 'hunt'; 
  if (v.phase === 'hunt') {
    const n = Math.ceil(left / 1000);
    $('clock').querySelector('b').textContent = n;
    if (n <= 10 && n > 0 && n !== here.ticked) { here.ticked = n; sound.cue('tick'); }
    $('clock').querySelector('span').style.width = `${(100 * left) / HUNT_MS}%`;
  } else if (v.phase === 'notice') note('notice-count', left > 0 ? say('startsIn', { n: Math.ceil(left / 1000) }) : say(solo() ? 'waitAlone' : 'waitAll'));
}, 100);



const fresh = newCodeButton($('share-btn'), { onReset: () => session?.newCode?.() });

function showRoom(v) {
  note('room-count', v.seats.length === 1 ? say('onePerson') : say('people', { n: v.seats.length }));
  const key = v.seats.map((s) => s.seat + s.name + s.away).join('|');
  if ($('room-names').dataset.key !== key) {
    const old = new Set([...$('room-names').children].map((li) => li.textContent));
    $('room-names').dataset.key = key;
    $('room-names').replaceChildren(...v.seats.map((s) => {
      const li = document.createElement('li');
      li.textContent = s.name;
      if (s.seat === v.you) li.className = 'you';
      li.classList.toggle('away', s.away);
      if (old.has(s.name)) li.style.animation = 'none'; else if (!solo()) sound.cue('name'); 
      return li;
    }));
  }
  const host = v.seats.find((s) => s.seat === v.host);
  note('room-wait', host ? say('hostStarts', { name: host.name }) : '');
  const picked = document.querySelector(`#plans [value="${v.plan}"]`);
  if (picked) picked.checked = true;
}

let screenLock = null;

async function stayAwake() { try { screenLock = await navigator.wakeLock?.request('screen'); } catch {  } }
document.addEventListener('visibilitychange', () => { if (session && document.visibilityState === 'visible') stayAwake(); });

function begin(kind) {
  document.body.className = kind;
  here = { round: -1, phase: '' };
  ranBy = null;
  stayAwake();
}
function home() {
  session?.leave();
  session = null;
  code = null;
  mySeat.clear();
  document.body.className = '';
  view.clear();
  screenLock?.release?.().catch(() => {});
  if (new URLSearchParams(location.search).has('join')) history.replaceState(null, '', location.pathname);
  fresh.show(false);
  screen('title');
}

function playAlone() {
  begin('solo');
  session = createSolo({ pictures: PICTURES, name: 'You', onView, onTapped, seenStore });
  session.setPlan(keep.read('soloPlan', 'mixed'));
  session.start();
}

function myName() {
  const name = cleanName($('name').value);
  if (name) keep.write('name', name);
  return name;
}


function openRoom({ resume = null, code: fixed = null, heir = null, until } = {}) {
  if (!canLink()) { note('door-note', say('cannotOpen')); return; }
  begin('host');
  session = createHost({
    pictures: PICTURES, name: (resume ? keep.read('name', null) : myName()) ?? (resume ? null : 'Host'), onView, onTapped, onSaid, onLooks, seenStore, resume, code: fixed ?? undefined,
    onReplaced: (c) => { session?.leave(); joinRoom(c, { heir, until }); }, 
    onCode(c, state) {
      code = c;
      note('room-code', c ? shownCode(c) : '......');
      fresh.show(!!c);
      note('room-note', c ? say('giveCode') : /^trouble/.test(state) ? say('openTrouble') : say('opening'));
    },
  });
  session.show();
}


function joinRoom(c, back = null) {
  if (!canLink()) { note('door-note', say('cannotJoin')); return; }
  begin('guest');
  code = c;
  note('room-code', shownCode(c));
  note('room-note', '');
  note('door-note', say('joining'));
  const words = { failed: say('noRoom'), full: say('full'), closed: say('closed'), taken: say('otherTab') };
  session = createGuest(c, {
    name: back ? keep.read('name', null) : myName(),
    back,
    onView,
    onTapped,
    onSaid,
    onLooks,
    onTakeOver: ({ state, age, until, heir }) => openRoom({ resume: { state: { ...state, elapsed: state.elapsed + age }, from: state.from }, code: c, heir, until }),
    onState(s) {
      if (s === 'in') $('toast').hidden = true;
      if (s === 'back') toast(say('lostLine'), 30000);
      if (!words[s]) return;
      home();
      openDoor(c);
      $('door-host').hidden = false; 
      note('door-note', words[s]);
    },
  });
}

function openDoor(joinCode = null) {
  $('name').value = keep.read('name', '');
  $('code').value = joinCode ? shownCode(joinCode) : '';
  $('door-host').hidden = !!joinCode;
  note('door-title', say(joinCode ? 'doorJoin' : 'doorOpen'));
  note('door-note', '');
  screen('door');
}

$('play-btn').onclick = playAlone;
$('friends-btn').onclick = () => openDoor();
$('host-btn').onclick = () => openRoom();
$('door-form').onsubmit = (e) => {
  e.preventDefault();
  if (!$('code').value.trim() && !$('door-host').hidden) { openRoom(); return; }
  const c = codeFromTyping($('code').value);
  if (c) joinRoom(c);
  else note('door-note', say('badCode'));
};
$('start-btn').onclick = () => session?.start();
$('again-btn').onclick = () => session?.again();
$('next-btn').onclick = () => { session?.hold(true); session?.hold(false); };
$('hold-btn').onclick = () => session?.hold(true);
$('plans').onchange = (e) => { sound.press('flip'); session?.setPlan?.(e.target.value); };

const give = async (what, said, nav) => {
  const { via } = await shareInvite(what, nav);
  if (via === 'clipboard') { sound.press('stamp'); note('room-note', said); } else if (via === 'manual') note('room-note', what.url);
};
const copyOnly = { clipboard: navigator.clipboard };
$('code-btn').onclick = () => code && give({ url: shownCode(code) }, say('codeCopied'), copyOnly);

$('share-btn').onclick = () => code && give({ title: 'Right There', url: linkFor(code) }, say('linkCopied'), matchMedia('(pointer: coarse)').matches ? navigator : copyOnly);
for (const b of document.querySelectorAll('[data-home]')) b.onclick = home;




for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.touched(), true);
document.addEventListener('visibilitychange', () => sound.hidden(document.hidden));
const switches = document.querySelectorAll('.sound');
const showSwitch = () => { for (const b of switches) b.setAttribute('aria-pressed', String(sound.isOn())); };
for (const b of switches) b.onclick = () => { sound.turn(!sound.isOn()); showSwitch(); };
showSwitch();

addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) { if (!b.matches('.sound, #code-btn, #share-btn')) sound.press(b.matches('[data-home]') ? 'back' : 'press'); return; }
  const sheet = e.target.closest('.sheet')?.getBoundingClientRect();
  if (!sheet || e.target.closest('input, label')) return;
  const x = (e.clientX - sheet.left) / sheet.width;
  if ((e.clientY - sheet.top) / sheet.width < 0.12 && (x < 0.2 || x > 0.76)) sound.cue('staple');
}, true);


addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('door').hidden) { sound.press('back'); home(); handOver('friends-btn'); } });


mySeat.track(() => {
  if (!session?.online || !code) return null;
  return { id: code, hostId: code, hosting: session.host, peers: [], state: session.host ? session.save() : null };
});
const asked = joinCodeFrom(location.search);
const was = canLink() ? mySeat.saved() : null;
if (was?.hosting && was.state) openRoom({ resume: { state: { ...was.state, elapsed: was.state.elapsed + (Date.now() - was.at) } }, code: was.hostId });
else if (was) { openDoor(was.hostId); joinRoom(was.hostId, {}); } else if (asked) openDoor(asked); else screen('title');
