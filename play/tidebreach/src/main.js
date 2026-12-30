





import { createBattle, step, order, alive, beaconsOf, saveBattle, loadBattle, fingerprint, ready, able, suits, using, unseen } from './sim/battle.js';
import { think } from './sim/brain.js';
import { TICKS, BATTLE_TICKS, LANDING_CLOSES, FIELD_W, FIELD_H, BEACON_FULL, BEACON_R, PULL_BACK_AT, CHASSIS, SKILLS } from './sim/data.js';
import { createView } from './view.js';
import { HOUSES } from './machines.js';
import * as war from './campaign.js';
import { createHangar } from './hangar.js';
import { installMenus } from './menuInput.js';
import { createNet , OLD_INVITE, isOldInvite } from './net.js';
import { netBattle } from './netBattle.js';
import { MAX_FRIENDS } from './room.js';
import { newCodeWords } from '../../../web-engine/net/stickyRoomCode.js';
import { SETTINGS, MEASURE_MS, decideTier } from './quality.js';
import { createSound } from './sound.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';

const $ = (q) => document.querySelector(q);
const url = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('#field');
const view = createView(canvas, { still });
const sound = createSound({ phone: matchMedia('(pointer: coarse)').matches });
sound.switches($('#setSound'));
const FACES = Object.fromEntries(Object.keys(CHASSIS).map((c) => [c, view.face({ chassis: c })]));

const camp = war.keptOrNew(() => localStorage, (Date.now() % 100000) + 1);
const save = () => { try { localStorage.setItem(war.SAVE_KEY, JSON.stringify(camp)); } catch {  } };
if (url.has('rich')) camp.credits = 900;

let battle; let playing = false; let paused = false; let province = -1; let endAt = 0;
let chosen = new Set(); let marker = null; let clock = 0; let last = 0;
let crew = []; 
let me = 0; 
let run = null; 
const mine = () => battle.units.filter((u) => u.cmd === me);

const give = (o) => { if (run) run.issue({ o }); else order(battle, me, o); };
const picked = () => mine().filter((u) => alive(u) && chosen.has(u.id)).map((u) => u.id);


const screens = ['#title', '#friends', '#world', '#hangar', '#report', '#settings', '#pause'];
let guarded = false; 
function open(id) {
  for (const s of screens) $(s).hidden = s !== id;
  $('#hud').hidden = !playing;
  if (id === '#title') $('#carry').hidden = !kept();
  if (!playing && id !== '#report') sound.rest('map');
  if (id !== '#title' && !guarded) { guarded = true; history.pushState({ tidebreach: 1 }, ''); }
}

addEventListener('popstate', () => {
  guarded = false;
  const top = menus.top();
  if (top === 'title') { history.back(); return; }
  if (top) menus.back(); else $('#leave').click();
  if (menus.top() !== 'title' && !guarded) { guarded = true; history.pushState({ tidebreach: 1 }, ''); }
});
const speed = Number(url.get('speed')) || 1;


const GAP = 900;
const said = { list: [], timer: 0, on: null };
function say(text, { ms = 3200, act = null, still: valid = null, first = false } = {}) {
  const m = { text, ms, act, valid };
  if (first) { hush(); said.list.unshift(m); } else said.list.push(m);
  if (said.list.length > 3) said.list.pop();
  if (!said.timer) speak();
}
function speak() {
  clearTimeout(said.timer); said.timer = 0;
  if (said.on) { said.on = null; $('#say').hidden = true; said.timer = setTimeout(speak, GAP / speed); return; }
  while (said.list.length && said.list[0].valid && !said.list[0].valid()) said.list.shift();
  const m = said.list.shift();
  if (!m) return;
  said.on = m;
  const s = $('#say');
  s.textContent = m.text; if (m.act) s.insertAdjacentHTML('afterbegin', '<kbd data-key="Enter" data-pad="RT"></kbd>'); s.disabled = !m.act; s.classList.toggle('ask', !!m.act); s.hidden = false;
  said.timer = setTimeout(speak, m.ms / speed);
}
function hush() { said.list.length = 0; said.on = null; clearTimeout(said.timer); said.timer = 0; $('#say').hidden = true; }
$('#say').onclick = () => { const act = said.on?.act; if (act) { act(); speak(); } };

for (const f of ['button', 'button-on', 'go', 'go-on', 'ask', 'card', 'card-on', 'card-hurt', 'lamp-0', 'lamp-1', 'pill', 'panel']) new Image().src = `./assets/ui/${f}.webp`;
const art = (m) => `<img class="pic" src="${view.face(m)}" alt="" draggable="false">`;


const KEPT = 'tidebreach-battle-v1';
const kept = () => { try { return localStorage.getItem(KEPT); } catch { return null; } };
const forget = () => { try { localStorage.removeItem(KEPT); } catch {  } };
function keepBattle() {
  if (!playing || run || battle.over) return;
  try { localStorage.setItem(KEPT, JSON.stringify({ province, crew, battle: saveBattle(battle) })); } catch {  }
}
function carryOn() {
  let old = null;
  try { old = JSON.parse(kept()); old.battle = loadBattle(old.battle); } catch { old = null; }
  forget();
  if (!old) { deploy(-1); return; }
  battle = old.battle; province = old.province; crew = old.crew || camp.squad.map((m) => m.name); me = 0; run = null;
  view.setBattle(battle);
  enter();
  toSquad(true);
}

function backdrop() { 
  battle = createBattle({ seed: Number(url.get('seed')) || 4 });
  battle.commanders[0].isPlayer = false;
  view.setBattle(battle);
  for (let i = 0; i < 45 * TICKS; i += 1) { step(battle, think); battle.events.length = 0; }
  view.remember();
  view.look.to(210, 340, true);
  view.look.far(138, true); view.look.low(Infinity);
}

function deploy(id) {
  forget(); me = 0; run = null; crew = camp.squad.map((m) => m.name);
  const open1 = war.front(camp);
  province = open1.includes(id) ? id : open1[0];
  const seed = Number(url.get('seed')) || camp.seed * 31 + camp.battles * 7 + province;
  battle = createBattle({ seed, squad: war.muster(camp), foe: war.foe(camp, province) });
  view.setBattle(battle);
  const skip = Number(url.get('skip')) || 0;
  battle.commanders[0].isPlayer = false;
  for (let i = 0; i < skip * TICKS && !battle.over; i += 1) { step(battle, think); battle.events.length = 0; }
  battle.commanders[0].isPlayer = true;
  enter();
  opening();
  say(`${war.PROVINCES[province].name}: hold more beacons than Ember`, { ms: 4200 });
}

function enter() {
  chosen = new Set(mine().map((u) => u.id));
  view.remember();
  playing = true; paused = false; endAt = 0; clock = 0; measured = still ? null : [];
  const tall = innerHeight > innerWidth;
  view.look.far(tall ? 150 : 104, true); view.look.low(0);
  hush(); asked = 0; follow = false; heading = null;
  buildHud(); drawHud(); 
  open(null);
}

function finish() {
  playing = false; hush(); forget();
  const together = !!run;
  const r = war.finishBattle(camp, battle, province, me, crew);
  sound.rest(r.won ? 'won' : 'lost');
  save();
  run = null;
  if (together) net.finished();
  $('#spend').hidden = together; const next = camp.squad.find(war.waiting); $('#spend').innerHTML = next ? `${art(next)}<span>Upgrade ${next.name}</span>` : `${bargain()}<span>Hangar, ${camp.credits} credits</span>`;
  $('#onward').textContent = together ? 'Back to the room' : 'War map';
  moved = province >= 0 ? r : null;
  $('#report').classList.toggle('lost', !r.won);
  $('#verdict').textContent = r.ended ? 'The far gate is ours' : r.fallen ? 'Our gate has fallen' : r.won ? `${place()} is ours` : r.draw ? 'Nobody holds the province' : `${place()} stays Ember`;
  const { held } = battle.over; const lamp = (n, side) => `<span class="lamp"><i data-side="${side}" style="--p:${side === '' ? 0 : 100}%"></i></span>`.repeat(n);
  $('#held').innerHTML = lamp(held[0], 0) + lamp(battle.beacons.length - held[0] - held[1], '') + lamp(held[1], 1);
  $('#held').setAttribute('aria-label', `Beacons ${held[0]} to ${held[1]}`);
  $('#pay').textContent = `+${r.credits} credits`;
  $('#rank').hidden = !r.up; $('#rank').textContent = `Commander level ${r.level}`;
  const kills = (n) => `${n} kill${n === 1 ? '' : 's'}`; const pct = (v) => `${(v * 100).toFixed(1)}%`;
  const cell = (m, best) => `<div class="card plate ${best ? 'on best' : ''}">${art(m)}<span class="did"><b>${m.name}</b><span>${kills(m.kills)}</span></span>
    <${m.up ? 'em' : 'small'}>Level ${m.level}</${m.up ? 'em' : 'small'}>${m.choice ? '<i class="wait"></i>' : ''}<span class="bar"><i style="width:${pct(m.from)}"></i><i class="more" style="left:${pct(m.from)};width:${pct(m.to - m.from)}"></i></span></div>`;
  $('#rows').innerHTML = [r.rows[r.best], ...r.rows.filter((_, i) => i !== r.best)].map((m, i) => cell(m, i === 0)).join('');
  open('#report');
}


const bargain = () => { const [c] = Object.keys(war.PRICE).filter((k) => !war.locked(camp, k)).sort((a, b) => war.PRICE[b] - war.PRICE[a]); return c ? art({ chassis: c }) : ''; };
const place = (id = province) => (id < 0 ? 'The province' : war.PROVINCES[id].name);
let target = -1;

let moved = null; 
let turning = [];
const map = () => view.warMap({ provinces: war.PROVINCES, neighbours: war.neighbours, gates: war.GATES });
const list = (ids) => ids.map((id) => war.PROVINCES[id].name).join(', ').replace(/, ([^,]*)$/, ' and $1');
function world() {
  for (const t of turning) clearTimeout(t);
  turning = [];
  const m = moved; moved = null;
  $('#news').hidden = !m || !(m.ended || m.fallen || m.moves.length);
  if (m) {
    $('#news').textContent = m.ended ? 'The war is won. A new one begins, and your squad stays with you.' : m.fallen ? 'Our gate has fallen. A new war begins, and your squad stays with you.' : m.moves.map((k) => (k.to ? `Ember took ${place(k.id)}.` : `${place(k.id)} is ours.`)).join(' ');
    const now = [...m.before]; map().hold(now);
    if (m.ended || m.fallen) turning.push(setTimeout(() => map().hold(camp.map, true), 900));
    else m.moves.forEach((k, i) => turning.push(setTimeout(() => { now[k.id] = k.to; map().hold(now, true); }, 900 + i * 1700)));
  } else map().hold(camp.map);
  drawWorld();
  open('#world');
}
function drawWorld() {
  const options = war.front(camp);
  if (!options.includes(target)) [target] = options;
  map().choose(options, target);
  $('#provinces').innerHTML = war.PROVINCES.map((p) => {
    const can = options.includes(p.id); const tag = can ? 'button' : 'span'; const gate = war.GATES.includes(p.id);
    return `<${tag} class="prov ${p.id === target ? 'picked' : ''} ${gate ? 'gate' : ''}" data-id="${p.id}" ${can ? `aria-pressed="${p.id === target}"` : ''}><b>${p.name}</b></${tag}>`;
  }).join('');
  const s = war.stake(camp, target); const [ours, theirs] = war.tally(camp.map);
  $('#tally').innerHTML = `<span>Ours ${ours}</span><i style="--p:${(ours / (ours + theirs)) * 100}%"></i><span>Ember ${theirs}</span>`;
  $('#goal').textContent = place(target);
  $('#stake').textContent = s.gate ? 'Their gate. Take it and the war is won.' : s.opens.length ? `Opens the way to ${list(s.opens)}.` : `Ember strikes ${list(s.shields)} from here.`;
  $('#purse').innerHTML = `<span class="wide">Commander level ${war.levelOf(camp.xp)}, </span>${camp.credits} credits`;
}

function layWorld() {
  const box = (q) => { const e = $(q); return { l: e.offsetLeft, t: e.offsetTop, b: e.offsetTop + e.offsetHeight }; };
  const news = $('#news'); const top = (news.hidden ? box('#world .head') : box('#news')).b + 4; const b = box('#brief');
  map().lay(b.l > innerWidth * 0.4 ? { left: 24, top, right: b.l - 16, bottom: innerHeight - 24 } : { left: 5, top, right: innerWidth - 5, bottom: b.t - 6 });
  for (const e of $('#provinces').children) {
    const w = map().where(Number(e.dataset.id)); const h = Math.max(44, w.name - w.top);
    e.style.cssText = `transform:translate(${(w.x - w.half).toFixed(1)}px,${w.top.toFixed(1)}px);width:${(w.half * 2).toFixed(1)}px;height:${h.toFixed(1)}px`;
  }
}

const shop = createHangar({ camp, faces: FACES, view, sound, save, $, show: () => { if ($('#hangar').hidden) open('#hangar'); }, keep: (draw) => menus.keep(draw) });
const hangar = () => shop.reset();

$('#deploy').onclick = () => deploy(-1);
$('#toWorld').onclick = world;
$('#attack').onclick = () => deploy(target);
$('#toHangar').onclick = hangar;
$('#spend').onclick = hangar;
$('#fromHangar').onclick = world;
$('#onward').onclick = () => { if (net.state.active) open('#friends'); else world(); };
$('#toTitle').onclick = () => open('#title');
$('#carry').onclick = carryOn;
$('#leave').onclick = () => { paused = true; if (!run) sound.calm(); keepBattle(); open('#pause'); };
$('#resume').onclick = () => { paused = false; open(null); };
$('#quit').onclick = () => { hush(); forget(); playing = false; paused = false; const together = !!run; run = null; if (together) net.leave(); backdrop(); if (together) open('#title'); else world(); };
$('#provinces').onclick = (e) => { const g = e.target.closest('button'); if (g) { target = Number(g.dataset.id); menus.keep(drawWorld); } };
$('#titleHangar').onclick = hangar;

const touch = matchMedia('(pointer: coarse)').matches;
const HOW = touch
  ? [['Tap the ground', 'the squad goes there'], ['Tap an enemy', 'the squad shoots it'], ['Tap a machine', 'only that one listens'], ['Drag', 'look around'], ['Two fingers', 'closer or further away']]
  : [['Click the ground', 'the squad goes there'], ['Click an enemy', 'the squad shoots it'], ['Drag a box, or 1 to 8', 'only those listen'], ['W A S D', 'look around'], ['Wheel', 'closer or further away'], ['Space', 'back to the squad']];
$('#how').innerHTML = HOW.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
const ORDERS = [['all', 'Q', 'The whole squad listens'], ['take', 'E', 'To the nearest beacon'], ['', 'F', 'What only that machine can do'], ['hold', 'H', 'Stand and shoot'], ['back', 'R', 'To the dropship for repair']];
$('#howOrders').innerHTML = ORDERS.map(([pic, key, says]) => `<div><img src="${pic ? `./assets/ui/${pic}.webp` : FACES.mauler}" alt=""><span>${says}</span>${touch ? '' : `<em>${key}</em>`}</div>`).join('');
let from = '#title';
const settings = () => { from = $('#pause').hidden ? '#title' : '#pause'; open('#settings'); };
$('#toSettings').onclick = settings;
$('#pauseSettings').onclick = settings;
$('#setBack').onclick = () => open(from);

const net = createNet({
  squad: () => war.muster(camp),
  onRoom: () => { if (!$('#friends').hidden) menus.keep(drawRoom); },
  onStart(o) {
    hush();
    me = o.seat; crew = camp.squad.map((m) => m.name);
    province = o.hosting ? o.province : -1; 
    battle = createBattle({ seed: o.seed, squads: o.squads, foe: o.foe });
    view.setBattle(battle);
    run = netBattle({
      battle, transport: o.transport, peers: o.peers, localSeat: o.seat,
      onTick: news,
      onStall: (seats) => { waiting = seats; },
      onDrop: (seat) => { net.dropped(seat); say(`Commander ${seat + 1} has gone. The computer leads that squad now`, { ms: 4200 }); },
      onVersionMismatch: () => { over('Your pages are not the same version. Reload both.'); },
      onResync: () => view.setBattle(battle),
    });
    enter();
    opening();
    say(`${war.PROVINCES[o.province]?.name || 'This province'}: hold more beacons than Ember`, { ms: 4200 });
  },
  onLost: () => over('The connection was gone too long. The others fight on.'),
});
let waiting = []; let trouble = '';

function over(why) {
  hush(); run = null; playing = false; paused = false; trouble = why;
  net.finished(); backdrop(); drawRoom(); open('#friends');
}
function drawRoom() {
  const { room, me: id, hosting, status, active } = net.state;
  const opening = !room && active && hosting; 
  $('#fRoom').hidden = !room && !opening; for (const b of $('#fRoom').querySelectorAll('button')) b.disabled = !room;
  $('#fCode').textContent = room ? room.code.replace(/^[a-z]+-/, '') : '------';
  $('#fNew').hidden = !hosting;
  const list = room?.members || (opening ? [{ id, squad: war.muster(camp) }] : []);
  $('#fRows').innerHTML = list.length ? Array.from({ length: MAX_FRIENDS }, (_, i) => {
    const m = list[i];
    return m ? `<div class="card plate ${m.id === id ? 'on' : ''}"><b>${m.id === id ? 'You' : `Commander ${i + 1}`}</b><span>${m.squad.map((s) => art(s)).join('')}</span></div>` : `<div class="card plate free"><b>Commander ${i + 1}</b><span>Led by the computer</span></div>`;
  }).join('') : '';
  $('#fStatus').textContent = trouble || status || (room?.fighting ? 'They are fighting. You drop with them next time.' : room && !hosting ? 'Commander 1 deploys all of you.' : '');
  $('#fShare').classList.toggle('go', list.length < 2); $('#fDeploy').classList.toggle('go', list.length > 1); 
  $('#fDeploy').hidden = !hosting; $('#fDeploy').disabled = !room || room.fighting;
  $('#fJoin').hidden = !!room && list.length > 1;
  $('#fLeave').textContent = active ? 'Leave' : 'Back';
}
function friends(code) {
  trouble = '';
  if (code) net.join(code); else if (!net.state.active) net.host();
  drawRoom();
  open('#friends');
}
$('#toFriends').onclick = () => friends();
$('#fDeploy').onclick = () => { trouble = ''; const [p] = war.front(camp); const id = war.front(camp).includes(target) ? target : p; net.deploy({ province: id, foe: war.foe(camp, id), seed: Number(url.get('seed')) || (camp.seed * 31 + camp.battles * 7 + id) | 0 }); };
$('#fNew').textContent = newCodeWords().label; $('#fNew').title = newCodeWords().title;
$('#fNew').onclick = () => net.newCode();
$('#fLeave').onclick = () => { net.leave(); open('#title'); };
$('#fShare').onclick = (e) => shareLink({ link: `${location.origin}${location.pathname}?join=${net.state.room.code}`, gameName: 'Tidebreach', code: net.state.room.code, button: e.currentTarget, field: $('#fType') });
$('#fJoin').onsubmit = (e) => { e.preventDefault(); friends($('#fType').value); };


let cards = []; let lamps = [];
function buildHud() {
  $('#lamps').innerHTML = battle.beacons.map((k) => `<button class="lamp" data-k="${k.id}" aria-label="Go to beacon ${k.id + 1}"><i></i></button>`).join('');
  lamps = [...document.querySelectorAll('.lamp')];
  $('#cards').innerHTML = mine().map((u, i) => `<button class="card plate" data-u="${u.id}">${art(u)}<span class="n"></span><b>${crew[i]}</b><span class="hp"><i></i></span><i class="skill"></i></button>`).join('');
  cards = [...document.querySelectorAll('#cards .card')].map((el) => ({ el, fill: el.querySelector('.hp i'), n: el.querySelector('.n') }));
}
function drawHud() {
  const left = Math.max(0, Math.ceil((BATTLE_TICKS - battle.tick) / TICKS));
  $('#clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  battle.beacons.forEach((k, i) => {
    const bar = lamps[i].firstChild;
    bar.dataset.side = k.taker;
    bar.style.setProperty('--p', `${(k.hold * 100) / BEACON_FULL}%`);
    lamps[i].classList.toggle('fight', k.contested);
  });
  mine().forEach((u, i) => {
    const c = cards[i]; const here = alive(u);
    c.el.classList.toggle('on', here && chosen.has(u.id));
    c.el.classList.toggle('away', !here);
    c.el.classList.toggle('can', ready(battle, u)); c.el.classList.toggle('using', here && using(battle, u));
    c.el.classList.toggle('hurt', here && u.order !== 'back' && u.hp * 100 < u.maxHp * PULL_BACK_AT);
    c.fill.style.width = `${here ? (u.hp / u.maxHp) * 100 : 0}%`;
    c.fill.style.background = u.hp * 3 < u.maxHp ? '#e8c04a' : '#7fe3b5';
    c.n.textContent = here ? '' : battle.tick >= LANDING_CLOSES ? 'X' : Math.ceil((u.returnAt - battle.tick) / TICKS);
  });
  drawSkill();
  if (said.on?.act && said.on.valid && !said.on.valid()) speak(); 
  const cv = $('#map canvas'); const g = cv.getContext('2d'); const k = cv.width / FIELD_W;
  
  g.fillStyle = '#2a251e'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#0c100f'; g.fillRect(0, 0, cv.width, 7); g.fillRect(0, 0, 4, cv.height); g.fillRect(cv.width - 4, 0, 4, cv.height);
  g.fillStyle = '#77705f';
  for (const r of battle.rocks) g.fillRect((r.x - r.r / 2) * k, (r.y - r.r / 2) * k, r.r * k, r.r * k);
  g.fillStyle = '#0f1614';
  for (const p of battle.deep) { g.beginPath(); g.arc(p.x * k, p.y * k, p.r * k, 0, 7); g.fill(); }
  for (const b of battle.beacons) {
    g.globalAlpha = 0.45; g.fillStyle = b.side < 0 ? '#fff' : HOUSES[b.side].css;
    g.beginPath(); g.arc(b.x * k, b.y * k, BEACON_R * k, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  for (const u of battle.units) if (alive(u) && !hides(u)) { const s = u.cmd === me ? 5 : 3; g.fillStyle = u.cmd === me ? '#fff' : HOUSES[u.side].css; g.fillRect(u.x * k - s / 2, u.y * k - s / 2, s, s); if (u.cmd === me) { g.strokeStyle = '#0b0a09'; g.strokeRect(u.x * k - s / 2, u.y * k - s / 2, s, s); } }
  
  g.strokeStyle = '#d9cfb8'; g.beginPath(); for (const [x, y] of [[-1, -1], [1, -1], [1, 0.4], [-1, 0.4]]) { const p = view.ground(x, y); if (p) g.lineTo(p.x * 1000 * k, p.z * 1000 * k); } g.closePath(); g.stroke();
}


const hides = (u) => u.side === 1 && unseen(battle, u);



const listening = () => { const l = mine().filter((u) => alive(u) && u.order !== 'back'); const c = l.filter((u) => chosen.has(u.id)); return c.length ? c : l; };
const oneKind = (l) => (l.length && l.every((u) => u.chassis === l[0].chassis) ? l[0].chassis : null);
const skillButton = { el: $('#orders [data-do="skill"]'), face: null, word: null };
skillButton.img = skillButton.el.querySelector('img'); skillButton.text = skillButton.el.querySelector('span');
function drawSkill() {
  const l = listening(); const kind = oneKind(l); const s = skillButton;
  const now = l.filter((u) => (kind ? able : suits)(battle, u));
  const on = !!kind && l.some((u) => using(battle, u)) && !now.length;
  const wait = kind && !now.length && !on ? Math.ceil((Math.min(...l.map((u) => u.ready)) - battle.tick) / TICKS) : 0;
  const face = kind || (now[0] || l.find((u) => ready(battle, u)) || l[0] || mine()[0]).chassis;
  const word = wait > 0 ? `${SKILLS[kind].name} ${wait}` : kind ? SKILLS[kind].name : 'Abilities';
  if (face !== s.face) { s.face = face; s.img.src = FACES[face]; }
  if (word !== s.word) { s.word = word; s.text.textContent = word; }
  s.el.classList.toggle('spent', !now.length && !on); s.el.classList.toggle('on', on);
}


const shade = () => 1 - $('#cards').getBoundingClientRect().top / innerHeight;


function opening() {
  const m = mine(); const x = m.reduce((s, u) => s + u.x, 0) / m.length; const y = m.reduce((s, u) => s + u.y, 0) / m.length;
  const goal = [...battle.beacons].filter((k) => k.side !== 0).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (!goal) { toSquad(true); return; }
  const { far } = view.look.get();
  view.look.to((x * 0.6 + goal.x * 0.4) / 1000, y / 1000 - (0.8 - 2 * shade()) * far * 0.36, true);
  view.look.low(2.4);
}


const badlyHit = () => mine().filter((u) => alive(u) && u.order !== 'back' && u.hp * 100 < u.maxHp * PULL_BACK_AT);
let beaten = new Set();

function knock() {
  const now = new Set(badlyHit().map((u) => u.id));
  if ([...now].some((id) => !beaten.has(id))) sound.field('hurt');
  beaten = now;
}
let asked = 0; 
function warn(now) {
  if (now < asked || battle.over || battle.tick >= LANDING_CLOSES || said.on?.act) return;
  const hurt = badlyHit();
  if (!hurt.length) return;
  asked = now + 14000 / speed;
  const name = crew[mine().indexOf(hurt[0])];
  say(hurt.length === 1 ? `Pull ${name} back, badly hit` : `Pull ${hurt.length} back, badly hit`, {
    ms: 5000, first: true, still: () => badlyHit().length > 0,
    act: () => give({ ids: badlyHit().map((u) => u.id), type: 'back' }),
  });
}


let follow = false; let heading = null;
function stay() {
  const field = mine().filter((u) => alive(u) && u.order !== 'back' && (!chosen.size || chosen.has(u.id)));
  if (!field.length) return;
  
  const mid = (key) => field.map((u) => u[key]).sort((a, b) => a - b)[field.length >> 1];
  const x = mid('x'); const y = mid('y');
  
  const dx = heading ? heading.x - x : 0; const dy = heading ? heading.y - y : 0; const k = Math.min(0.5, 45000 / (Math.hypot(dx, dy) || 1));
  view.look.to((x + dx * k) / 1000, (y + dy * k) / 1000 - 8 + shade() * view.look.get().far * 0.4);
}

function toSquad(now) {
  const field = mine().filter((u) => alive(u) && (!chosen.size || chosen.has(u.id)));
  const list = field.length ? field : mine();
  view.look.to(list.reduce((s, u) => s + u.x, 0) / list.length / 1000, list.reduce((s, u) => s + u.y, 0) / list.length / 1000 - 8 + shade() * view.look.get().far * 0.4, now);
}
function send(type, x, z, foe) {
  let ids = picked();
  if (!ids.length) { chosen = new Set(mine().map((u) => u.id)); ids = picked(); }
  if (!ids.length) return;
  sound.field(`order_${{ go: 'move', focus: 'attack', hold: 'hold', back: 'back', skill: 'hold' }[type]}`);
  give({ ids, type, x: Math.round(x * 1000), y: Math.round(z * 1000), target: foe ? foe.id : 0 });
  if (type === 'go' || type === 'focus') marker = { x: foe ? foe.x / 1000 : x, z: foe ? foe.y / 1000 : z, foe: !!foe, t: 0 };
}
const DO = {
  all() { chosen = new Set(mine().map((u) => u.id)); follow = true; },
  hold() { send('hold', 0, 0); },
  skill() {
    const l = listening(); const kind = oneKind(l); const can = (u) => (kind ? able : suits)(battle, u);
    if (l.some(can)) { chosen = new Set([...chosen, ...l.map((u) => u.id)]); send('skill', 0, 0); return; }
    sound.menu('refuse');
    if (!l.some((u) => ready(battle, u))) return; 
    say({ prowler: 'No enemy near enough to mark', kestrel: battle.tick >= LANDING_CLOSES ? 'The dropship has gone' : 'Nobody near is badly hit' }[kind] || 'Nobody can use an ability here yet', { ms: 2200, first: true });
  },
  back() { if (battle.tick >= LANDING_CLOSES) say('The dropship has gone', { first: true }); else send('back', 0, 0); },
  beacon() { 
    const e = mine().find((u) => alive(u) && chosen.has(u.id)) || mine()[0];
    const [k] = battle.beacons.filter((b) => b.side !== 0 || b.contested || b.hold < BEACON_FULL).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y));
    if (k) { send('go', k.x / 1000, k.y / 1000); heading = k; follow = true; }
  },
};
$('#orders').onclick = (e) => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); };
$('#lamps').onclick = (e) => { const b = e.target.closest('.lamp'); if (b) { const k = battle.beacons[b.dataset.k]; follow = false; view.look.to(k.x / 1000, k.y / 1000); } };
$('#cards').onclick = (e) => {
  const id = Number(e.target.closest('.card')?.dataset.u);
  if (!id) return;
  if (e.shiftKey) { if (!chosen.delete(id)) chosen.add(id); } else if (chosen.size === 1 && chosen.has(id)) toSquad(); else chosen = new Set([id]);
};
const mapTo = (e) => { if (e.buttons || e.type === 'pointerdown') { const r = e.target.getBoundingClientRect(); follow = false; view.look.to(((e.clientX - r.left) / r.width) * FIELD_W / 1000, ((e.clientY - r.top) / r.height) * FIELD_H / 1000); } };
$('#map canvas').onpointerdown = mapTo;
$('#map canvas').onpointermove = mapTo;


const nd = (x, y) => [(x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2];
const px = (u) => { const v = view.onScreen(u); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; };
const fingers = new Map(); let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!playing || paused) return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]) }; } else drag = { x: e.clientX, y: e.clientY, far: false, look: e.pointerType === 'touch' || e.button === 1, right: e.button === 2 };
});
canvas.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId);
  if (!was || !drag) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (drag.pinch) {
    if (fingers.size < 2) return;
    const [a, b] = [...fingers.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    view.look.zoom(drag.pinch / d); drag.pinch = d;
    return;
  }
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) drag.far = true;
  if (!drag.far) return;
  if (drag.look) {
    const a = view.ground(...nd(...was)); const b = view.ground(...nd(e.clientX, e.clientY));
    follow = false;
    if (a && b) view.look.move(a.x - b.x, a.z - b.z);
  } else {
    const s = $('#box').style; $('#box').hidden = false;
    s.left = `${Math.min(drag.x, e.clientX)}px`; s.top = `${Math.min(drag.y, e.clientY)}px`;
    s.width = `${Math.abs(e.clientX - drag.x)}px`; s.height = `${Math.abs(e.clientY - drag.y)}px`;
  }
});
const lift = (e) => {
  fingers.delete(e.pointerId);
  const d = drag;
  $('#box').hidden = true;
  if (fingers.size || !d) return;
  drag = null;
  if (d.pinch || e.type === 'pointercancel' || !playing || paused) return;
  if (!d.far) { tap(e.clientX, e.clientY, d.right); return; }
  if (d.look) return;
  const inside = mine().filter((u) => { if (!alive(u)) return false; const [x, y] = px(u); return x > Math.min(d.x, e.clientX) && x < Math.max(d.x, e.clientX) && y > Math.min(d.y, e.clientY) && y < Math.max(d.y, e.clientY); });
  if (inside.length) chosen = new Set(inside.map((u) => u.id));
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (playing) { e.preventDefault(); view.look.zoom(e.deltaY > 0 ? 1.12 : 0.89); } }, { passive: false });

function tap(x, y, right) {
  let best = null; let bestD = 30;
  for (const u of battle.units) {
    if (!alive(u) || hides(u) || (u.side === 0 && (u.cmd !== me || right))) continue;
    const [ux, uy] = px(u); const d = Math.hypot(ux - x, uy - y);
    if (d < bestD) { best = u; bestD = d; }
  }
  if (best && best.cmd === me) { chosen = new Set([best.id]); return; }
  if (best) { send('focus', 0, 0, best); return; }
  const g = view.ground(...nd(x, y));
  if (!g || g.x < 0 || g.z < 0 || g.x > FIELD_W / 1000 || g.z > FIELD_H / 1000) return;
  
  const k = battle.beacons.find((b) => Math.hypot(b.x / 1000 - g.x, b.y / 1000 - g.z) < BEACON_R / 1000);
  send('go', k ? k.x / 1000 : g.x, k ? k.y / 1000 : g.z);
}

const keys = new Set();
addEventListener('keydown', (e) => {
  if (!playing) return;
  if (e.key === 'Escape') { if (paused) $('#resume').click(); else $('#leave').click(); return; }
  if (paused || e.ctrlKey || e.metaKey) return;
  const n = Number(e.key);
  if (n >= 1 && n <= 8) { cards[n - 1].el.click(); return; }
  if (e.key === 'Enter') { $('#say').click(); return; }
  const act = { q: 'all', e: 'beacon', f: 'skill', h: 'hold', r: 'back' }[e.key.toLowerCase()];
  if (act) DO[act]();
  else if (e.code === 'Space') { e.preventDefault(); toSquad(); } else keys.add(e.key.toLowerCase());
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());


const fit = () => view.resize(innerWidth, innerHeight, devicePixelRatio);
addEventListener('resize', fit);
function tell(events) {
  for (const e of events) {
    if (e.kind === 'beacon' && e.side >= 0) say(e.side === 0 ? 'Beacon taken' : 'Ember took a beacon', { ms: 2600 });
    else if (e.kind === 'closed') say('Last ninety seconds. Nobody else is landing.', { ms: 5000, first: true });
    else if (e.kind === 'over') { const h = e.held; say(e.side === 0 ? `We hold it, ${h[0]} to ${h[1]}` : e.side < 0 ? 'Even. Nobody holds it.' : `Ember holds it, ${h[1]} to ${h[0]}`, { ms: 6000, first: true }); endAt = performance.now() + 3600; }
  }
}

function news(events) {
  if (playing) { tell(events); const { x, z } = view.look.get(); sound.tick(events, { unit: (id) => battle.units[id - 1], me, eye: { x, z } }); }
  view.show(events);
}


function together(now) {
  clock = Math.min(40, clock + Math.max(0, Math.min(2, (now - ran) / 1000)) * TICKS * speed);
  ran = now;
  waiting = [];
  while (run && clock >= 1) {
    view.remember();
    if (!run.step(1, now)) { clock = Math.min(clock, 1); break; }
    clock -= 1;
  }
  $('#wait').hidden = !waiting.length;
  if (waiting.length) $('#wait').textContent = `Waiting for commander ${waiting.map((s) => s + 1).join(', ')}`;
}
let ran = 0;
setInterval(() => { if (document.hidden && run) together(performance.now()); }, 200);
document.addEventListener('visibilitychange', () => { if (document.hidden) keepBattle(); });
addEventListener('pagehide', keepBattle);

let measured = null; let tier = 'high';
function measure(ms) {
  if (!measured || document.hidden || ms > 250) return;
  measured.push(ms);
  const d = decideTier(measured, measured.length, measured.reduce((s, x) => s + x, 0));
  if (!d) return;
  measured = null;
  const order3 = ['low', 'medium', 'high'];
  if (order3.indexOf(d.tier) < order3.indexOf(tier)) { tier = d.tier; view.quality(SETTINGS[tier]); }
}

let slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  if (playing && !paused && battle.tick > MEASURE_MS / 50) measure(now - last);
  last = now;
  const onMap = !$('#world').hidden;
  if (run) together(now);
  else if (!paused && !onMap) {
    clock += dt * TICKS * speed;
    while (clock >= 1) {
      clock -= 1;
      if (battle.over) continue;
      view.remember();
      step(battle, think);
      news(battle.events);
      battle.events.length = 0;
    }
  }
  if (playing && paused && endAt && now > endAt) { paused = false; endAt = 0; finish(); } 
  if (playing && !paused) {
    const go = dt * view.look.get().far * 0.75;
    const held = (...k) => k.some((q) => keys.has(q));
    if (held('a', 'd', 's', 'w', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright')) follow = false;
    view.look.move((held('d', 'arrowright') - held('a', 'arrowleft')) * go, (held('s', 'arrowdown') - held('w', 'arrowup')) * go);
    if ((slow += dt) > 0.1) { slow = 0; drawHud(); warn(now); if (!battle.over) sound.battle(battle.tick / TICKS); knock(); if (follow) stay(); }
    if (endAt && now > endAt) { endAt = 0; finish(); }
  } else if (!playing && !still) view.look.to(212 + Math.sin(now / 21000) * 16, 330 + Math.cos(now / 27000) * 14);
  if (onMap) { layWorld(); map().draw(dt); return; }
  if (!playing && battle.over && $('#report').hidden) backdrop(); 
  view.draw(paused && !run ? 0 : dt, battle.over ? 1 : Math.min(1, clock), { chosen, mine: playing ? me : -1, marker });
}
const menus = installMenus({
  pan(x, y, dt) { if (playing) { follow = false; const go = dt * view.look.get().far * 0.9; view.look.move(x * go, y * go); } },
  battle(word) {
    if (!playing) return;
    const act = { lb: 'all', x: 'beacon', y: 'hold', b: 'back', lt: 'skill' }[word];
    if (act) DO[act]();
    else if (word === 'a') tap(innerWidth / 2, innerHeight * 0.42);
    else if (word === 'rt') $('#say').click();
    else if (word === 'start') $('#leave').click();
    else if (word === 'rb') { 
      const list = mine().filter(alive);
      const at = chosen.size === 1 ? list.findIndex((u) => chosen.has(u.id)) : -1;
      if (list.length) { chosen = new Set([list[(at + 1) % list.length].id]); toSquad(); }
    }
  },
});
fit();
backdrop();
const want = url.get('screen');
if (isOldInvite(url.get('join'))) { $('#moved').textContent = OLD_INVITE; $('#moved').hidden = false; open('#title'); } else if (url.has('join')) friends(url.get('join'));
else if (url.has('play')) deploy(-1);
else if (want === 'world') world();
else if (want === 'hangar') hangar();
else if (want === 'friends') friends();
else if (want === 'settings') settings();
else if (want === 'report') { deploy(-1); while (!battle.over) { battle.commanders[0].isPlayer = false; step(battle, think); } battle.commanders[0].isPlayer = true; battle.events.length = 0; finish(); } else open('#title');
requestAnimationFrame(frame);
window.tidebreach = { get battle() { return battle; }, camp, view, beaconsOf, net, fingerprint, get me() { return me; }, get run() { return run; }, sound, get tier() { return tier; } };
