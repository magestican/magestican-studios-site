







import { createBattle, step, order, alive, beaconsOf, saveBattle, loadBattle, fingerprint, ready, suits, using, unseen } from './sim/battle.js';
import { think } from './sim/brain.js';
import { FIELDS, DANGERS, fieldOf, waveAt, sightOf } from './sim/fields.js';
import { forceOf, mostOf } from './sim/force.js';
import { placeOf } from './places.js';
import { berth } from './berths.js';
import { missionOf, spots, tell as goalOf, useful, MISSIONS } from './sim/missions.js';
import { createRadio, introduces, linesFor, nameOn, voicesFor } from './radio.js';
import { createTalk } from './talk.js';
import { createOfficer } from './officer.js';
import { createCalls } from './calls.js';
import { createStart, secondsLeft } from './start.js';
import { placing, zoneOf, nearest } from './sim/setup.js';
import { createWay, reason } from './wayThere.js';
import { createOpening, frameAt } from './opening.js';
import { TICKS, sec, FIELD_W, FIELD_H, BEACON_FULL, BEACON_R, PULL_BACK_AT, CHASSIS, SKILLS } from './sim/data.js';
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
import { createAnswers, answersFor } from './answers.js';
import { abilities, footfall } from './soundPlan.js';
import { DOES, doers, foresee, kindFor, pictureOf, tip, tips, waitFor } from './ability.js';
import { createThumb } from './thumb.js';
import { shareLink } from '../../../web-engine/share/shareInvite.js';

const $ = (q) => document.querySelector(q);
const url = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('#field');
const view = createView(canvas, { still, step: (foot) => { if (!film && (!playing || !battle)) return; const s = footfall(foot, (film ? film.b : battle).beacons, view.look.get()); if (s) sound.field(s.name, s); } });
const sound = createSound({ phone: matchMedia('(pointer: coarse)').matches });
sound.switches($('#setSound'));
const FACES = Object.fromEntries(Object.keys(CHASSIS).map((c) => [c, view.face({ chassis: c })]));

const camp = war.keptOrNew(() => localStorage, (Date.now() % 100000) + 1);
const save = () => { try { localStorage.setItem(war.SAVE_KEY, JSON.stringify(camp)); } catch {  } };
if (url.has('rich')) camp.credits = 900;

let marked; let battle; let playing = false; let paused = false; let province = -1; let endAt = 0;
let chosen = new Set(); let marker = null; let clock = 0; let last = 0;
let crew = []; 
let me = 0; 
let run = null; 
const mine = () => battle.units.filter((u) => u.cmd === me);

const give = (o) => { if (run) run.issue({ o }); else order(battle, me, o); };
const picked = () => mine().filter((u) => alive(u) && chosen.has(u.id)).map((u) => u.id);


const screens = ['#title', '#opening','#friends', '#missions', '#fields', '#way', '#world', '#hangar', '#report', '#settings', '#pause'];
let guarded = false; 
function open(id) {
  for (const s of screens) $(s).hidden = s !== id;
  $('#hud').hidden = !playing;
  if (id === '#title') $('#carry').hidden = !kept();
  if (!playing && id !== '#report') sound.rest('map');
  if (id !== '#way' && way.on) way.stop();
  if (id !== '#opening' && film) { film.stop(); film = null; view.setBattle(battle); view.remember(); } 
  if (id !== '#pause') { scene?.clear(); scene = null; } if (id && id !== '#pause') officer.stop(); 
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
  if (first) { quiet(); said.list.unshift(m); } else said.list.push(m);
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
function quiet() { said.list.length = 0; said.on = null; clearTimeout(said.timer); said.timer = 0; $('#say').hidden = true; }
function hush() { quiet(); radio.clear(); }
$('#say').onclick = () => { const act = said.on?.act; if (act) { act(); speak(); } };


function called(l, id) {
  if (introduces(l) && !camp.met.includes(l[0])) { camp.met.push(l[0]); save(); }
  return nameOn(l, id, camp.met);
}

const machine = (chassis) => view.face({ chassis, foe: true });
const officer = createOfficer({ sound, still });
const plate = createTalk($('#radio'), { called, officer, machine, mission: () => battle.mission?.id });
const GIANTS = linesFor('war', 'giants')[0]; 
const radio = createRadio((l, ...more) => { if (l === GIANTS) { marked = [0, 1].map((side) => { const [x, z] = berth(battle, side); return { x: x * 1000, y: z * 1000, at: performance.now() }; }); } plate(l, ...more); }, { speaking: () => officer.speaking, share: () => officer.share });

let toldOf = ''; const scenes = {};
for (const at of ['#mLines', '#after']) { scenes[at] = createRadio(createTalk($(at), { called, officer, machine, mission: () => toldOf }), { speaking: () => officer.speaking, share: () => officer.share, stays: true }); $(at).onclick = () => scenes[at].skip(); }
let scene = null;
function tellOf(at, id, lines) { scene?.clear(); toldOf = id; scene = scenes[at]; scene.say(lines); }


const turns = {};
function tells(part, grave = false) {
  const turn = turns[part] ?? camp.battles;
  if (!radio.call(linesFor('war', part, turn)[0], grave)) return false;
  turns[part] = turn + 1; return true;
}
$('#radio').onclick = () => radio.skip();
marked = []; 
const calls = createCalls({
  say: (part, grave) => { const said = tells(part, grave); if (said && part === 'animal') { camp.animal = true; save(); } return said; },
  strange: () => !camp.animal,
  mark(x, y) { marked = [...marked.slice(-2), { x, y, at: performance.now() }]; },
  seen(x, y) { const [sx, sy] = px({ x, y }); return sx > 0 && sy > 0 && sx < innerWidth && sy < innerHeight; },
});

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


const wayTalk = createRadio(createTalk($('#wayLines'), { called, officer, machine, mission: () => toldOf }), { speaking: () => officer.speaking, share: () => officer.share });
let bound = null; 
const way = createWay({ talk: wayTalk, still, arrive() { const { go, rest } = bound; $('#haze').style.opacity = 1; go(rest); lifted = 3; } });
let lifted = 0; 
function travel(id, holders, lines, story, from, go) {
  hush(); for (const t of turning) clearTimeout(t);
  turning = []; toldOf = story; map().hold(holders); map().choose([id], id); const [ours, theirs] = war.tally(holders);
  $('#wayTally').innerHTML = `<b>Greenport ${ours}</b><i style="--p:${(ours / (ours + theirs)) * 100}%"></i><b>Redcliff ${theirs}</b>`;
  $('#wayName b').textContent = place(id); $('#haze').className = ''; $('#haze').style.opacity = 0;
  bound = { id, go, rest: [], back: from }; open('#way'); officer.load(); sound.voicesAhead(lines.map((l) => l[2]).filter(Boolean)); way.begin(lines);
}
$('#wayLines').onclick = () => wayTalk.skip();
$('#land').onclick = () => { bound.rest.push(...way.land()); };
$('#wayBack').onclick = () => { way.stop(); bound.back(); };

const once = (what) => { if (camp[what]) return false; camp[what] = true; save(); return true; };

function setOut(id, orders, from) {
  const at = MISSIONS.findIndex((m) => m.id === id); const why = once('why') || at === 0 ? linesFor('war', 'why') : [];
  travel(war.provinceOf(id), war.storyMap(at), [...orders, ...why, ...linesFor(id, 'map')], id, from, (rest) => embark(id, rest));
}

function attack(id) {
  const to = war.front(camp).includes(id) ? id : war.bestFront(camp); const why = once('why') ? linesFor('war', 'why') : [];
  travel(to, camp.map, [...why, ...linesFor('war', reason(war.stake(camp, to)), camp.battles)], '', world, () => deploy(to));
}

let film = null; let filmClock = 0;
const openTalk = createRadio(createTalk($('#openLines'), { called, officer, machine, mission: () => 'gullhome' }), { speaking: () => officer.speaking, share: () => officer.share });

function showOpening(then) {
  hush(); const lines = linesFor('gullhome', 'orders'); officer.load(); sound.voicesAhead(lines.map((l) => l[2]).filter(Boolean));
  const next = createOpening({ talk: openTalk, lines, arrive(rest) { const h = $('#haze'); h.className = ''; h.style.opacity = 1; h.getBoundingClientRect(); then(rest); h.className = 'lifts'; h.style.opacity = 0; } });
  open('#opening'); film = next; filmClock = 0; view.setBattle(film.b); view.remember();
}
$('#openLines').onclick = () => openTalk.skip();
$('#openSkip').onclick = () => film?.skip();
function drawOpening(dt) {
  openTalk.tick(dt * 1000); film.tick(dt); if (!film) return; 
  filmClock += dt * TICKS; while (filmClock >= 1) { filmClock -= 1; view.remember(); film.step(); news(film.b.events); film.b.events.length = 0; }
  $('#haze').style.opacity = film.haze; view.draw(dt, Math.min(1, filmClock), { film: frameAt(film.t, innerHeight > innerWidth) });
}

function drawWay(dt) {
  wayTalk.tick(dt * 1000); way.tick(dt); if (!way.on) return;
  const foot = $('#wayFoot'); const top = $('#way .head').offsetTop + $('#way .head').offsetHeight + 6; const beside = foot.offsetWidth < innerWidth * 0.5 && innerHeight < 521;
  const free = beside ? { left: 8, top, right: innerWidth - foot.offsetWidth - 20, bottom: innerHeight - 8 } : { left: 5, top, right: innerWidth - 5, bottom: innerHeight - wayFloor(foot) };
  const eye = way.eye; map().lay(free); map().near(bound.id, eye, free);
  const w = map().where(bound.id); const tag = $('#wayName'); const edge = tag.offsetWidth / 2 + 8; tag.style.transform = `translate(${Math.max(edge, Math.min(innerWidth - edge, w.x)).toFixed(1)}px,${w.name.toFixed(1)}px) translate(-50%,-10%)`;
  const home1 = war.GATES[0]; const g = map().where(home1); const route = $('#route'); const shown = bound.id !== home1 && eye < 1; route.style.opacity = shown ? 1 - eye : 0;
  if (shown) { const side = w.x >= g.x ? 1 : -1; const bow = Math.hypot(w.x - g.x, w.y - g.y) * 0.18 * side; for (const p of route.children) p.setAttribute('d', `M${g.x} ${g.y}Q${(g.x + w.x) / 2 + bow} ${(g.y + w.y) / 2} ${w.x} ${w.y}`); }
  $('#haze').style.opacity = way.haze; map().draw(dt);
}
let floor1 = 0; 
const wayFloor = (foot) => { if (way.eye === 0 && !wayTalk.on) floor1 = Math.min(floor1, foot.offsetHeight + 18); floor1 = Math.max(floor1, foot.offsetHeight + 18); return floor1; };


function deploy(id, field = '') {
  forget(); me = 0; run = null; crew = camp.squad.map((m) => m.name);
  const open1 = war.front(camp);
  province = field ? -1 : open1.includes(id) ? id : war.bestFront(camp);
  const seed = Number(url.get('seed')) || camp.seed * 31 + camp.battles * 7 + province;
  battle = createBattle({ seed, squad: war.muster(camp), foe: war.foe(camp, province), foeSquads: forceOf(war.force(camp, province)), field: url.get('field') || field || war.PROVINCES[province].field, from: province < 0 ? null : war.approach(camp.map, province), setup: stage() });
  view.setBattle(battle);
  const skip = Number(url.get('skip')) || 0;
  battle.commanders[0].isPlayer = false;
  for (let i = 0; i < skip * TICKS && !battle.over; i += 1) { step(battle, think); battle.events.length = 0; }
  battle.commanders[0].isPlayer = true;
  enter();
  opening();
  welcome();
}

const stage = () => (url.has('skip') || url.has('now') ? false : camp.placed ? true : sec(38));
const pilot = (part) => { const turn = turns[part] ?? camp.battles; turns[part] = turn + 1; return linesFor('war', part, turn); };

const howTo = () => (battle.setup && once('placed') ? linesFor('war', 'place') : []);


function welcome() {
  const sides = battle.beacons.map((k) => k.gate).filter((g) => g >= 0); const ground = war.groundOf({ west: sides[0] ?? -1, east: sides[1] ?? -1 }); const hides = battle.place?.danger === 'hides';
  radio.say([...howTo(), ...(ground ? pilot(ground) : hides ? [] : pilot('drop')), ...(hides ? pilot('dangerHides') : [])]); giants();
}

const giants = () => { if (once('giants')) radio.say([GIANTS]); };

function embark(id, orders = linesFor(id, 'orders')) {
  forget(); me = 0; run = null; province = -1;
  crew = camp.squad.slice(0, missionOf(id).size).map((m) => m.name);
  battle = createBattle({ seed: Number(url.get('seed')) || camp.seed * 31 + camp.battles * 7, squad: war.muster(camp), mission: id, setup: stage() });
  view.setBattle(battle);
  const skip = Number(url.get('skip')) || 0; battle.commanders[0].isPlayer = false;
  for (let i = 0; i < skip * TICKS && !battle.over; i += 1) { step(battle, think); battle.events.length = 0; }
  battle.commanders[0].isPlayer = true;
  enter(); opening();
  const [first, ...more] = linesFor(id, 'landed'); radio.say([...orders, first, ...howTo(), ...more].filter(Boolean)); giants(); 
}

function onwards() {
  const m = war.nextMission(camp); const back = () => open('#title');
  if (m && !camp.story && !camp.battles && !still && once('opening')) { showOpening((rest) => setOut(m.id, rest, back)); return; }
  if (m) setOut(m.id, linesFor(m.id, 'orders'), back); else attack(-1);
}

const farOf = () => (innerHeight > innerWidth ? 150 : 104); let eyeBack = false;

function enter() {
  chosen = new Set(mine().map((u) => u.id));
  view.remember();
  playing = true; paused = false; endAt = 0; clock = 0; measured = still ? null : [];
  eyeBack = placing(battle); 
  view.look.far(farOf() * (eyeBack && !flat() ? 1.3 : 1), true); view.look.low(0);
  hush(); calls.clear(); marked = []; asked = 0; follow = false; heading = null;
  buildHud(); drawHud(); 
  start.look(battle); ran = performance.now(); follow = false;
  answers.clear(); sound.voicesAhead(answersFor(mine().map((u) => u.chassis)));
  officer.load(); sound.voicesAhead(voicesFor(battle.mission?.id));
  if (start.holds) { news(battle.events); battle.events.length = 0; } 
  open(null);
}

const start = createStart((v) => {
  const s = $('#start'); s.hidden = !v; if (!v) return;
  s.textContent = v === 'go' ? 'Go' : v; s.className = v === 'go' ? 'go' : '';
  s.style.animation = 'none'; s.getBoundingClientRect(); s.style.animation = ''; 
  if (v === 'go') sound.menu('deploy'); else sound.field('order_hold', { db: 3 });
});

function finish() {
  playing = false; hush(); forget(); start.clear();
  const together = !!run;
  const story = battle.mission?.id; const r = story ? war.finishMission(camp, battle, crew) : war.finishBattle(camp, battle, province, me, crew);
  if (story) looked = r.won ? Math.min(MISSIONS.length - 1, r.at + 1) : r.at;
  const beside = !story && !together && province < 0; 
  after = beside ? fields : !story || r.end ? world : r.won ? missions : () => embark(story, []);
  sound.rest(r.won ? 'won' : 'lost');
  save();
  run = null;
  if (together) net.finished();
  $('#spend').hidden = together; const next = camp.squad.find(war.waiting); $('#spend').innerHTML = next ? `${art(next)}<span>Upgrade ${next.name}</span>` : `${bargain()}<span>Hangar, ${camp.credits} credits</span>`;
  $('#onward').textContent = together ? 'Back to the room' : beside ? 'Battlefields' : !story || r.end ? 'War map' : r.won ? 'Next mission' : 'Try again';
  $('#report').classList.toggle('story', !!story); $('#held').hidden = !!story; $(story ? '#report .head' : '#report .row').append($('#pay'));
  moved = province >= 0 ? r : null;
  $('#report').classList.toggle('lost', !r.won);
  $('#verdict').textContent = story ? `${missionOf(story).name} is ${r.won ? 'won' : 'lost'}` : r.ended ? 'The far gate is ours' : r.fallen ? 'Our gate has fallen' : r.won ? `${place()} is ours` : r.draw ? `Nobody holds ${place()}` : `${place()} stays with Redcliff`;
  const { held } = battle.over; const lamp = (n, side) => `<span class="lamp"><i data-side="${side}" style="--p:${side === '' ? 0 : 100}%"></i></span>`.repeat(n);
  $('#held').innerHTML = lamp(held[0], 0) + lamp(battle.beacons.length - held[0] - held[1], '') + lamp(held[1], 1);
  $('#held').setAttribute('aria-label', `Beacons ${held[0]} to ${held[1]}`);
  $('#pay').textContent = `+${r.credits} credits`;
  $('#rank').hidden = !r.up; $('#rank').textContent = `Commander level ${r.level}`;
  const kills = (n) => `${n} kill${n === 1 ? '' : 's'}`; const pct = (v) => `${(v * 100).toFixed(1)}%`;
  const cell = (m, best) => `<div class="card plate ${best ? 'on best' : ''}">${art(m)}<span class="did"><b>${m.name}</b><span>${kills(m.kills)}</span></span>
    <${m.up ? 'em' : 'small'}>Level ${m.level}</${m.up ? 'em' : 'small'}>${m.choice ? '<i class="wait"></i>' : ''}<span class="bar"><i style="width:${pct(m.from)}"></i><i class="more" style="left:${pct(m.from)};width:${pct(m.to - m.from)}"></i></span></div>`;
  $('#rows').innerHTML = [r.rows[r.best], ...r.rows.filter((_, i) => i !== r.best)].map((m, i) => cell(m, i === 0)).join('');
  open('#report'); if (story) tellOf('#after', story, linesFor(story, r.won ? 'won' : 'lost', camp.battles));
}


const bargain = () => { const [c] = Object.keys(war.PRICE).filter((k) => !war.locked(camp, k)).sort((a, b) => war.PRICE[b] - war.PRICE[a]); return c ? art({ chassis: c }) : ''; };
const place = (id = province) => (id < 0 ? battle.place?.name || 'The province' : war.PROVINCES[id].name);
let target = -1; const aim = () => (war.front(camp).includes(target) ? target : war.bestFront(camp)); 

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
    $('#news').textContent = m.ended ? 'The war is won. A new one begins, and your squad stays with you.' : m.fallen ? 'Our gate has fallen. A new war begins, and your squad stays with you.' : m.moves.map((k) => (k.to ? `Redcliff took ${place(k.id)}.` : `${place(k.id)} is ours.`)).join(' ');
    const now = [...m.before]; map().hold(now);
    if (m.ended || m.fallen) turning.push(setTimeout(() => map().hold(camp.map, true), 900));
    else m.moves.forEach((k, i) => turning.push(setTimeout(() => { now[k.id] = k.to; map().hold(now, true); }, 900 + i * 1700)));
  } else map().hold(camp.map);
  drawWorld(); home = world;
  FIELDS.forEach((f) => { (ahead[f.id] ??= new Image()).src = `./assets/fields/${f.id}.webp`; }); 
  open('#world');
}
function drawWorld() {
  const options = war.front(camp);
  target = aim();
  map().choose(options, target);
  $('#provinces').innerHTML = war.PROVINCES.map((p) => {
    const can = options.includes(p.id); const tag = can ? 'button' : 'span'; const gate = war.GATES.includes(p.id);
    return `<${tag} class="prov ${p.id === target ? 'picked' : ''} ${gate ? 'gate' : ''}" data-id="${p.id}" ${can ? `aria-pressed="${p.id === target}"` : ''}><b>${p.name}</b></${tag}>`;
  }).join('');
  const s = war.stake(camp, target); const [ours, theirs] = war.tally(camp.map);
  $('#tally').innerHTML = `<span>Ours ${ours}</span><i style="--p:${(ours / (ours + theirs)) * 100}%"></i><span>Redcliff ${theirs}</span>`;
  $('#goal').textContent = place(target);
  $('#stake').textContent = s.gate ? 'Their gate. Take it and the war is won.' : s.opens.length ? `Opens the way to ${list(s.opens)}.` : `Redcliff strikes ${list(s.shields)} from here.`;
  const f = fieldOf(war.PROVINCES[target].field); $('#ground').innerHTML = `${photo(f)}<span><b>${f.name}</b>${DANGERS[f.danger]}</span>${plan(f, war.approach(camp.map, target))}${facing(war.force(camp, target))}`;
  $('#purse').innerHTML = `<span class="wide">Commander level ${war.levelOf(camp.xp)}, </span>${camp.credits} credits`;
}


const facing = (lean) => `<span class="facing" role="img" aria-label="Redcliff has ${mostOf(lean).map((k) => `${k.count} ${CHASSIS[k.chassis].name}s`).join(', ')}"><i>Redcliff</i>${mostOf(lean).map((k) => `<span>${art({ chassis: k.chassis, foe: true })}${k.count}<small>${CHASSIS[k.chassis].name}s</small></span>`).join('')}</span>`;

function plan(f, from) {
  const w = FIELD_W / 1000; const h = FIELD_H / 1000; const tone = (side) => (side < 0 ? '#8d8676' : HOUSES[side].css);
  const spot = (k) => { const side = k.side >= 0 || k.x === FIELD_W / 2 ? k.side : k.x < FIELD_W / 2 ? from.west : from.east; return `<circle cx="${k.x / 1000}" cy="${k.y / 1000}" r="34" fill="${tone(side)}" ${side < 0 ? 'fill-opacity=".45"' : ''}/>`; };
  const down = (side) => { const x = w / 2 + from.lands[side] * 105; const y = side ? 34 : h - 34; const d = side ? 1 : -1; return `<path d="M${x - 40} ${y - d * 22}h80l-40 ${d * 48}z" fill="${tone(side)}"/>`; };
  const whose = ['west', 'east'].map((s) => `${s} beacon ${from[s] < 0 ? 'asleep' : from[s] ? 'Redcliff' : 'ours'}`).join(', ');
  return `<svg class="plan" viewBox="0 0 ${w} ${h}" role="img" aria-label="${whose}">${f.beacons.map(spot).join('')}${down(0)}${down(1)}</svg>`;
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


const photo = (f) => `<img src="./assets/fields/${f.id}.webp" width="560" height="350" alt="" decoding="sync" draggable="false">`;
const ahead = {}; 
function fields() {
  $('#fieldCards').innerHTML = FIELDS.map((f) => `<button class="card plate" data-f="${f.id}" data-sound="deploy">${photo(f)}<b>${f.name}</b><span>${DANGERS[f.danger]}</span></button>`).join('');
  home = fields; open('#fields');
}
$('#fieldCards').onclick = (e) => { const b = e.target.closest('button'); if (b) deploy(-1, b.dataset.f); };
$('#toFields').onclick = () => fields();
$('#fdBack').onclick = () => open('#title');


let looked = Math.min(camp.story, MISSIONS.length - 1); 
let after = world; let home = world; 
function missions() { drawMissions(); home = missions; open('#missions'); brief(); }
const brief = () => { const { id } = MISSIONS[looked]; tellOf('#mLines', id, linesFor(id, 'orders')); };
function drawMissions() {
  $('#mList').innerHTML = MISSIONS.map((m, i) => {
    const can = war.canPlay(camp, i);
    return `<button class="card plate ${i === looked ? 'on' : ''} ${can ? '' : 'shut'}" data-i="${i}" aria-pressed="${i === looked}" ${can ? '' : 'disabled'}>${i < camp.story ? '<span class="lamp"><i data-side="0" style="--p:100%"></i></span>' : `<span class="num">${i + 1}</span>`}<b>${m.name}</b></button>`;
  }).join('');
  const m = MISSIONS[looked]; $('#mName').textContent = m.name;
  $('#purse3').textContent = `${camp.credits} credits`;
}
$('#mList').onclick = (e) => { const b = e.target.closest('button'); if (b) { looked = Number(b.dataset.i); menus.keep(drawMissions); brief(); } };
$('#mGo').onclick = () => setOut(MISSIONS[looked].id, looked < camp.story ? [] : scenes['#mLines'].rest, missions); 
$('#mBack').onclick = () => open('#title');
$('#toMissions').onclick = missions;
$('#toOpening').hidden = still; $('#toOpening').onclick = () => showOpening(missions);


const bay = () => view.bay({ hear: (events, run) => sound.tick(events, { unit: (id) => run.b.units[id - 1], me: run.u.cmd, eye: { x: run.u.x / 1000, z: run.u.y / 1000 } }) });
const shop = createHangar({ camp, ahead: () => (home === world ? `<b>${place(aim())}</b>${facing(war.force(camp, aim()))}` : ''), faces: FACES, view, bay, sound, save, $, show: () => { if ($('#hangar').hidden) open('#hangar'); }, keep: (draw) => menus.keep(draw) });
const hangar = () => shop.reset();

$('#deploy').onclick = onwards;
$('#toWorld').onclick = world;
$('#attack').onclick = () => attack(target);
$('#toHangar').onclick = hangar;
$('#spend').onclick = hangar;
$('#fromHangar').onclick = () => home();
$('#onward').onclick = () => { if (net.state.active) open('#friends'); else after(); };
$('#toTitle').onclick = () => open('#title');
$('#carry').onclick = carryOn;
$('#leave').onclick = () => { paused = true; officer.hold(); if (!run) sound.calm(); keepBattle(); open('#pause'); };
$('#resume').onclick = () => { paused = false; officer.go(); open(null); };
$('#quit').onclick = () => { hush(); start.clear(); forget(); playing = false; paused = false; const together = !!run; const story = !!battle.mission; run = null; if (together) net.leave(); backdrop(); if (together) open('#title'); else if (story) missions(); else if (province < 0) fields(); else world(); };
$('#provinces').onclick = (e) => { const g = e.target.closest('button'); if (g) { target = Number(g.dataset.id); menus.keep(drawWorld); } };
$('#titleHangar').onclick = hangar;

const touch = matchMedia('(pointer: coarse)').matches;
const HOW = touch
  ? [['Draw from the squad', 'it goes along your line'], ['Draw from a key', 'only those machines go'], ['Tap an enemy', 'the squad shoots it'], ['Tap the ground', 'the squad goes there'], ['Drag anywhere else', 'look around'], ['Two fingers', 'closer or further away']]
  : [['Click the ground', 'the squad goes there'], ['Click an enemy', 'the squad shoots it'], ['Drag a box, or 1 to 8', 'only those listen'], ['W A S D', 'look around'], ['Wheel', 'closer or further away'], ['Space', 'back to the squad']];
$('#how').innerHTML = HOW.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
const ORDERS = [['all', 'Q', 'The whole squad listens'], ['take', 'E', 'To the nearest beacon'], ['', 'F', touch ? 'What only some can do. Hold it to see' : 'What only that machine can do'], ['hold', 'H', 'Stand and shoot'], ['back', 'R', 'To the dropship for repair']];
$('#howOrders').innerHTML = ORDERS.slice(touch ? 1 : 0).map(([pic, key, says]) => `<div><img src="./assets/ui/${pic || 'do-bastion'}.webp" alt=""><span>${says}</span>${touch ? '' : `<em>${key}</em>`}</div>`).join('');
let from = '#title';
const settings = () => { from = $('#pause').hidden ? '#title' : '#pause'; open('#settings'); };
$('#toSettings').onclick = settings;
$('#pauseSettings').onclick = settings;
$('#setBack').onclick = () => open(from);

const net = createNet({
  squad: () => war.muster(camp),
  force: (field) => war.force(camp, war.frontOn(camp, field, target)),
  onRoom: () => { if (!$('#friends').hidden) menus.keep(drawRoom); },
  onStart(o) {
    hush();
    me = o.seat; crew = camp.squad.map((m) => m.name);
    province = o.hosting ? o.province : -1; 
    battle = createBattle({ seed: o.seed, squads: o.squads, foe: o.foe, foeSquads: forceOf(o.force), field: o.field, from: o.from, setup: true });
    view.setBattle(battle);
    run = netBattle({
      battle, transport: o.transport, peers: o.peers, localSeat: o.seat,
      onTick: news,
      onStall: (seats) => { waiting = seats; },
      onDrop: (seat) => { net.dropped(seat); tells('left', true); },
      onVersionMismatch: () => { over('Your pages are not the same version. Reload both.'); },
      onResync: () => view.setBattle(battle),
    });
    enter();
    opening();
    welcome();
  },
  onLost: () => over('The connection was gone too long. The others fight on.'),
});
let waiting = []; let trouble = '';

function over(why) {
  hush(); start.clear(); run = null; playing = false; paused = false; trouble = why;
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
  const on = room?.field || FIELDS[0].id; 
  $('#fField').hidden = !room && !opening; $('#fWhere').innerHTML = `<b>${fieldOf(on).name}</b>${DANGERS[fieldOf(on).danger]}${facing(room?.force)}`;
  $('#fPick').innerHTML = FIELDS.map((f) => `<button class="card plate ${f.id === on ? 'on' : ''}" data-f="${f.id}" aria-label="${f.name}" aria-pressed="${f.id === on}" ${hosting && room && !room.fighting ? '' : 'disabled'}>${photo(f)}</button>`).join('');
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
$('#fDeploy').onclick = () => { trouble = ''; const id = war.frontOn(camp, net.state.room.field, target); net.deploy({ province: id, foe: war.foe(camp, id), from: id < 0 ? null : war.approach(camp.map, id), seed: Number(url.get('seed')) || (camp.seed * 31 + camp.battles * 7 + id) | 0 }); };
$('#fNew').textContent = newCodeWords().label; $('#fNew').title = newCodeWords().title;
$('#fNew').onclick = () => net.newCode();
$('#fPick').onclick = (e) => { const b = e.target.closest('button'); if (b) net.choose(b.dataset.f); };
$('#fLeave').onclick = () => { net.leave(); open('#title'); };
$('#fShare').onclick = (e) => shareLink({ link: `${location.origin}${location.pathname}?join=${net.state.room.code}`, gameName: 'Tidebreach', code: net.state.room.code, button: e.currentTarget, field: $('#fType') });
$('#fJoin').onsubmit = (e) => { e.preventDefault(); friends($('#fType').value); };


let cards = []; let lamps = [];
function buildHud() {
  $('#lamps').innerHTML = battle.beacons.map((k) => `<button class="lamp" data-k="${k.id}" aria-label="Go to beacon ${k.id + 1}"><i></i></button>`).join('');
  lamps = [...document.querySelectorAll('.lamp')];
  $('#cards').innerHTML = mine().map((u, i) => `<button class="card plate" data-u="${u.id}">${art(u)}<span class="n"></span><b>${crew[i]}</b><span class="hp"><i></i></span><i class="skill"></i></button>`).join('');
  $('#orders [data-do="beacon"] span').innerHTML = battle.mission ? '<i class="wide">To the </i>goal' : '<i class="wide">Take </i>beacon';
  cards = [...document.querySelectorAll('#cards .card')].map((el) => ({ el, fill: el.querySelector('.hp i'), n: el.querySelector('.n') }));
  thumb.build();
}

const GOAL = { hold: () => 'Hold the beacon', take: () => 'Take the gate beacon', light: (g) => `${g.n} of ${g.of} awake`, fetch: (g) => `${g.n} of ${g.of} crew rescued`, break: (g) => `${g.n} of ${g.of} guns broken`, topple: (g) => `${g.n} of ${g.of} legs broken`, escort: (g) => `${g.n} of ${g.need} carts safe`, meet: () => 'Reach Captain Reyes', out: () => 'Bring Captain Reyes south' };
function drawHud() {
  const goal = battle.mission && goalOf(battle);
  const early = secondsLeft(battle); const waits = early !== null && battle.setup.ready.includes(me);
  const left = early ?? Math.max(0, Math.ceil((goal ? goal.left : battle.ends - battle.tick) / TICKS));
  $('#clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; $('#clock').hidden = !!goal && !left;
  $('#count').hidden = !goal && early === null; if (early !== null) $('#count').textContent = waits ? 'Wait for friends' : 'Place your squad'; else if (goal) $('#count').textContent = GOAL[goal.goal](goal);
  if (early === null || waits) radio.unsay(linesFor('war', 'place')); 
  $('#hud').classList.toggle('placing', early !== null); $('#placing').hidden = early === null; $('#orders').hidden = early !== null; $('#fight').disabled = waits; $('#orders').classList.toggle('not', start.holds);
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
    c.n.textContent = here ? '' : battle.tick >= battle.closes ? 'X' : Math.ceil((u.returnAt - battle.tick) / TICKS);
  });
  if (byThumb()) thumb.tick();
  drawSkill();
  if (said.on?.act && said.on.valid && !said.on.valid()) speak(); 
  const cv = $('#map canvas'); const g = cv.getContext('2d'); const k = cv.width / FIELD_W;
  
  const [earth, stone, water] = placeOf(battle).map;
  g.fillStyle = earth; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#0c100f'; g.fillRect(0, 0, cv.width, 7); g.fillRect(0, 0, 4, cv.height); g.fillRect(cv.width - 4, 0, 4, cv.height);
  const disc = (p, r, tone) => { g.fillStyle = tone; g.beginPath(); g.arc(p.x * k, p.y * k, r * k, 0, 7); g.fill(); };
  if (battle.place?.beds) for (const p of battle.danger.places) disc(p, p.r, '#5d6b22'); 
  g.fillStyle = stone;
  for (const r of battle.rocks) g.fillRect((r.x - r.r / 2) * k, (r.y - r.r / 2) * k, r.r * k, r.r * k);
  for (const p of battle.deep) disc(p, p.r, water);
  if (battle.place?.mouths) for (const p of battle.danger.places) disc(p, 7000, '#c8501a');
  for (const b of battle.beacons) {
    if (b.seen === false) continue; 
    g.globalAlpha = 0.45; g.fillStyle = b.side < 0 ? '#fff' : HOUSES[b.side].css;
    g.beginPath(); g.arc(b.x * k, b.y * k, BEACON_R * k, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  for (const u of battle.units) if (alive(u) && !hides(u)) { const s = u.cmd === me ? 5 : 3; g.fillStyle = u.cmd === me ? '#fff' : HOUSES[u.side].css; g.fillRect(u.x * k - s / 2, u.y * k - s / 2, s, s); if (u.cmd === me) { g.strokeStyle = '#0b0a09'; g.strokeRect(u.x * k - s / 2, u.y * k - s / 2, s, s); } }
  if (battle.danger && !battle.over) { 
    const { strikes, wave } = battle.danger; const tone = '#ffdf3a'; g.strokeStyle = tone; g.lineWidth = 2;
    for (const s of strikes) { g.beginPath(); g.arc(s.x * k, s.y * k, Math.max(5, s.r * k), 0, 7); g.stroke(); }
    const x = waveAt(battle); if (x !== null) { g.fillStyle = '#bcd6cf'; g.fillRect(x * k - 2, 7, 4, cv.height); } else if (wave) { g.fillStyle = tone; g.fillRect(wave.dir > 0 ? 0 : cv.width - 8, 7, 8, cv.height); }
    if (sightOf(battle) < 100) { g.fillStyle = 'rgba(240, 232, 214, 0.35)'; g.fillRect(0, 0, cv.width, cv.height); } g.lineWidth = 1;
  }
  if (early !== null) { const z = zoneOf(battle, me); const r = [z.x0 * k, z.y0 * k, (z.x1 - z.x0) * k, (z.y1 - z.y0) * k]; g.fillStyle = 'rgba(127, 227, 181, 0.22)'; g.fillRect(...r); g.strokeStyle = HOUSES[0].css; g.lineWidth = 2; g.strokeRect(...r); g.lineWidth = 1; }
  if (battle.mission && !battle.over) { g.strokeStyle = '#f3d08a'; g.lineWidth = 2; for (const p of spots(battle)) { g.beginPath(); g.arc(p.x * k, p.y * k, 7, 0, 7); g.stroke(); } g.lineWidth = 1; }
  
  marked = marked.filter((m) => performance.now() - m.at < 6000);
  for (const m of marked) {
    const beat = still ? 0.5 : ((performance.now() - m.at) % 1500) / 1500;
    g.strokeStyle = '#ffd36b'; g.lineWidth = 3; g.beginPath(); g.arc(m.x * k, m.y * k, 26 - 18 * beat, 0, 7); g.stroke(); g.lineWidth = 1;
  }
  
  g.strokeStyle = '#d9cfb8'; g.beginPath(); for (const [x, y] of [[-1, -1], [1, -1], [1, 0.4], [-1, 0.4]]) { const p = view.ground(x, y); if (p) g.lineTo(p.x * 1000 * k, p.z * 1000 * k); } g.closePath(); g.stroke();
}


const hides = (u) => u.side === 1 && unseen(battle, u);



const listening = () => { const l = mine().filter((u) => alive(u) && u.order !== 'back'); const c = l.filter((u) => chosen.has(u.id)); return c.length ? c : l; };
const skill = { el: $('#orders [data-do="skill"]'), kind: null, face: null, word: null, hint: null, rests: 0, over: false, long: false, until: 0, tips: tips() };
skill.img = skill.el.querySelector('img'); skill.text = skill.el.querySelector('span');
const RESTS = 260; 
camp.knows ??= []; 
function drawSkill() {
  const l = listening(); const s = skill; const now = performance.now(); if (!l.length) { s.hint = null; $('#does').hidden = true; return; }
  if (!s.rests) s.kind = kindFor(battle, l, s.kind); 
  const { kind } = s; const them = l.filter((u) => u.chassis === kind); const who = doers(battle, l, kind);
  const on = !who.length && them.some((u) => using(battle, u)); const wait = who.length || on || !them.length ? 0 : waitFor(battle, l, kind);
  const word = wait > 0 ? `${SKILLS[kind].name} ${wait}` : SKILLS[kind].name;
  if (kind !== s.face) { s.face = kind; s.img.src = pictureOf(kind); $('#does').innerHTML = `${art(them[0] || { chassis: kind })}<span>${DOES[kind]}</span>`; }
  if (word !== s.word) { s.word = word; s.text.textContent = word; }
  s.el.classList.toggle('spent', !who.length && !on); s.el.classList.toggle('on', on);
  const told = tip(s.tips, kind, { news: who.length > 0 && !camp.knows.includes(kind) && battle.tick > 6 * TICKS && !battle.over, quiet: $('#radio').hidden && $('#say').hidden, now });
  const shows = s.over || (s.rests && now - s.rests > RESTS) || now < s.until || told;
  $('#does').hidden = !shows; s.hint = shows && who.length ? { kind, who: foresee(battle, l, kind) } : null; s.el.classList.toggle('tells', !!s.hint);
}

function overDoers() {
  const at = $('#doers'); const list = skill.hint && !paused ? skill.hint.who : []; at.hidden = !list.length; if (!list.length) return;
  while (at.children.length < list.length) at.insertAdjacentHTML('beforeend', '<img alt="">');
  [...at.children].forEach((e, i) => {
    e.hidden = !list[i]; if (!list[i]) return;
    const src = pictureOf(skill.hint.kind); if (e.getAttribute('src') !== src) e.src = src;
    const [x, y] = px(battle.units[list[i].id - 1]); e.style.transform = `translate(${(x - 21).toFixed(1)}px, ${(y - 84).toFixed(1)}px)`;
  });
}
skill.el.onpointerdown = () => { skill.rests = performance.now(); skill.long = false; };
skill.el.onpointerenter = (e) => { if (e.pointerType === 'mouse') skill.over = true; };
skill.el.onpointerleave = () => { skill.over = false; skill.rests = 0; };
const letGo = () => {
  if (!skill.rests) return;
  skill.long = !skill.over && performance.now() - skill.rests > RESTS * 1.6; if (skill.long) skill.until = performance.now() + 2500; skill.rests = 0;
};
skill.el.onpointerup = letGo; skill.el.onpointercancel = letGo;
$('#orders').oncontextmenu = (e) => e.preventDefault(); 


const byThumb = () => document.body.classList.contains('thumb');


const hand = (e) => [e.clientX, e.clientY - canvas.getBoundingClientRect().top];
const spotOf = (q) => { const r = $(q).getBoundingClientRect(); return new DOMRect(r.x, r.y - canvas.getBoundingClientRect().top, r.width, r.height); };

const lowest = () => spotOf(byThumb() ? '#teams' : '#cards').top;
const shade = () => 1 - lowest() / innerHeight;

const flat = () => innerHeight < 520;
const lid = () => (flat() && !$('#radio').hidden ? spotOf('#radio').bottom / innerHeight : 0);


function opening() {
  const m = mine(); const x = m.reduce((s, u) => s + u.x, 0) / m.length; const y = m.reduce((s, u) => s + u.y, 0) / m.length;
  const goal = (battle.mission ? [...spots(battle)] : battle.beacons.filter((k) => k.side !== 0)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (!goal) { toSquad(true); return; }
  if (flat() && placing(battle)) { toSquad(true); return; }
  const { far } = view.look.get();
  
  const lean = innerHeight > innerWidth ? 5000 : 40000; const dx = Math.max(-lean, Math.min(lean, (goal.x - x) * 0.4));
  view.look.to((x + dx) / 1000, y / 1000 - (0.8 - 2 * shade()) * far * 0.36, true);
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
  if (now < asked || battle.setup || battle.over || battle.tick >= battle.closes || said.on?.act) return;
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
  if (thumb.drawing) return; 
  const field = mine().filter((u) => alive(u) && u.order !== 'back' && (!chosen.size || chosen.has(u.id)));
  if (!field.length) return;
  
  const mid = (key) => field.map((u) => u[key]).sort((a, b) => a - b)[field.length >> 1];
  const x = mid('x'); const y = mid('y');
  
  const dx = heading ? heading.x - x : 0; const dy = heading ? heading.y - y : 0; const k = Math.min(0.5, 45000 / (Math.hypot(dx, dy) || 1));
  view.look.to((x + dx * k) / 1000, (y + dy * k) / 1000 - 8 + (shade() - lid()) * view.look.get().far * 0.4);
}


const answers = createAnswers();
function answer(how, ids) {
  const kinds = [...ids].map((id) => battle.units[id - 1]).filter((u) => u.cmd === me && alive(u) && u.order !== 'back').map((u) => u.chassis);
  const id = answers[how](kinds, performance.now() / 1000, officer.speaking || radio.busy); if (id) sound.answer(id);
}
function toSquad(now) {
  if (thumb.drawing) return;
  const field = mine().filter((u) => alive(u) && (!chosen.size || chosen.has(u.id)));
  const list = field.length ? field : mine();
  view.look.to(list.reduce((s, u) => s + u.x, 0) / list.length / 1000, list.reduce((s, u) => s + u.y, 0) / list.length / 1000 - 8 + (shade() - lid()) * view.look.get().far * 0.4, now);
}

function putDown(x, y, ids = null) {
  if (!ids) { ids = picked(); if (!ids.length) { chosen = new Set(mine().map((u) => u.id)); ids = picked(); } }
  const p = nearest(zoneOf(battle, me), x, y); sound.field('order_move'); follow = true; heading = null;
  give({ ids, type: 'place', x: p.x, y: p.y, target: 0 }); marker = { x: p.x / 1000, z: p.y / 1000, t: 0 };
}

const SPOT = { left: (z) => z.x0 + Math.round((z.x1 - z.x0) / 6), middle: (z) => Math.round((z.x0 + z.x1) / 2), right: (z) => z.x1 - Math.round((z.x1 - z.x0) / 6) };
const toSide = (word) => { const z = zoneOf(battle, me); putDown(SPOT[word](z), z.line); };
const fight = () => { if (!battle.setup.ready.includes(me)) { sound.menu('deploy'); give({ ids: [], type: 'ready' }); } };
function send(type, x, z, foe) {
  if (placing(battle)) { if (type === 'go') putDown(Math.round(x * 1000), Math.round(z * 1000)); return; }
  if (battle.setup) { sound.menu('refuse'); return; } 
  let ids = picked();
  if (!ids.length) { chosen = new Set(mine().map((u) => u.id)); ids = picked(); }
  if (!ids.length) return;
  if (type !== 'skill') sound.field(`order_${{ go: 'move', focus: 'attack', hold: 'hold', back: 'back' }[type]}`);
  give({ ids, type, x: Math.round(x * 1000), y: Math.round(z * 1000), target: foe ? foe.id : 0 });
  if (type === 'go' || type === 'focus') { marker = { x: foe ? foe.x / 1000 : x, z: foe ? foe.y / 1000 : z, foe: !!foe, t: 0 }; answer('sent', ids); }
}

function toGoal() {
  if (battle.over) return;
  const to = new Map();
  for (const id of picked()) { const p = useful(battle, battle.units[id - 1]); if (!p) continue; const key = `${p.x} ${p.y}`; if (!to.has(key)) to.set(key, { p, ids: [] }); to.get(key).ids.push(id); }
  for (const { p, ids } of to.values()) { give({ ids, type: p.home ? 'move' : 'go', x: p.x, y: p.y, target: 0 }); marker = { x: p.x / 1000, z: p.y / 1000, t: 0 }; heading = p; }
  if (to.size) { sound.field('order_move'); follow = true; answer('sent', picked()); }
}
const act = (word) => { if (battle.setup && word !== 'all') { sound.menu('refuse'); return; } DO[word](); };
const DO = {
  all() { chosen = new Set(mine().map((u) => u.id)); follow = true; answer('picked', chosen); },
  hold() { send('hold', 0, 0); },
  skill() { 
    const l = listening(); if (!l.length) { sound.menu('refuse'); return; }
    const kind = l.some((u) => u.chassis === skill.kind) ? skill.kind : kindFor(battle, l); const users = doers(battle, l, kind);
    if (users.length) {
      for (const s of abilities(users)) sound.field(s.name, s);
      chosen = new Set([...chosen, ...l.map((u) => u.id)]); give({ ids: users.map((u) => u.id), type: 'skill', x: 0, y: 0, target: 0 });
      skill.until = camp.knows.includes(kind) ? 0 : performance.now() + 2500; if (!camp.knows.includes(kind)) { camp.knows.push(kind); save(); }
      return;
    }
    sound.menu('refuse');
    if (!l.some((u) => u.chassis === kind && ready(battle, u))) return; 
    tells({ prowler: 'nomark', kestrel: battle.tick >= battle.closes ? 'gone' : 'nolift' }[kind] || 'nouse', true);
  },
  back() { if (battle.tick >= battle.closes) tells('gone', true); else send('back', 0, 0); },
  beacon() { 
    if (battle.mission) { toGoal(); return; }
    const e = mine().find((u) => alive(u) && chosen.has(u.id)) || mine()[0];
    const [k] = battle.beacons.filter((b) => b.side !== 0 || b.contested || b.hold < BEACON_FULL).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y));
    if (k) { send('go', k.x / 1000, k.y / 1000); heading = k; follow = true; }
  },
};
$('#orders').onclick = (e) => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'skill' && skill.long) { skill.long = false; return; } act(b.dataset.do); }; 
$('#placing').onclick = (e) => { const b = e.target.closest('button'); if (!b || !placing(battle)) return; const { p } = b.dataset; if (p === 'fight') fight(); else if (p === 'all') act('all'); else toSide(p); };
$('#lamps').onclick = (e) => { const b = e.target.closest('.lamp'); if (b) { const k = battle.beacons[b.dataset.k]; if (k.seen === false) return; follow = false; view.look.to(k.x / 1000, k.y / 1000); } };
$('#cards').onclick = (e) => {
  const id = Number(e.target.closest('.card')?.dataset.u);
  if (!id) return;
  if (e.shiftKey) { if (!chosen.delete(id)) chosen.add(id); } else if (chosen.size === 1 && chosen.has(id)) toSquad(); else chosen = new Set([id]);
  if (chosen.has(id)) answer('picked', [id]);
};
const mapTo = (e) => { if (e.buttons || e.type === 'pointerdown') { const r = e.target.getBoundingClientRect(); follow = false; view.look.to(((e.clientX - r.left) / r.width) * FIELD_W / 1000, ((e.clientY - r.top) / r.height) * FIELD_H / 1000); } };
$('#map canvas').onpointerdown = mapTo;
$('#map canvas').onpointermove = mapTo;


const nd = (x, y) => [(x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2];
const px = (u) => { const v = view.onScreen(u); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; };
const fingers = new Map(); let drag = null;
const inField = (v, most) => Math.max(0, Math.min(most, Math.round(v * 1000)));
const beaconAt = (x, z) => battle.beacons.find((b) => Math.hypot(b.x / 1000 - x, b.y / 1000 - z) < BEACON_R / 1000);
const thumb = createThumb({
  battle: () => battle, hand, mine, alive, hides, px, art, look: view.look, low: lowest, floor: () => spotOf('#orders').top, able: (u) => suits(battle, u),
  chosen: () => chosen, choose(set, tapped) { chosen = set; answer('picked', tapped); },
  ground: (x, y) => view.ground(...nd(x, y)),
  top: () => spotOf('#score').bottom,
  plates: () => ['#map', '#radio', '#say', '#leave'].filter((q) => !$(q).hidden).map(spotOf),
  away: (l) => (battle.tick >= battle.closes ? 'X' : Math.ceil((Math.min(...l.map((u) => u.returnAt)) - battle.tick) / TICKS)),
  lookAt(x, z) { follow = false; view.look.to(x, z); },
  send(ids, goal, way) {
    if (battle.setup) { if (placing(battle)) putDown(inField(goal.x, FIELD_W), inField(goal.z, FIELD_H), ids); else sound.menu('refuse'); return; }
    const k = beaconAt(goal.x, goal.z); const x = k ? k.x : inField(goal.x, FIELD_W); const y = k ? k.y : inField(goal.z, FIELD_H);
    sound.field('order_move'); heading = { x, y };
    give({ ids, type: 'go', x, y, target: 0, path: way.map((p) => [inField(p.x, FIELD_W), inField(p.z, FIELD_H)]) });
    marker = { x: x / 1000, z: y / 1000, t: 0 }; answer('sent', ids);
  },
}, { keys: $('#teams'), edge: $('#edge'), line: $('#line'), still });
document.body.classList.toggle('thumb', touch);

if (!touch) addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('thumb'); else if (e.target === canvas) document.body.classList.remove('thumb'); }, true);
canvas.addEventListener('pointerdown', (e) => {
  if (!playing || paused) return;
  canvas.setPointerCapture(e.pointerId); const [x, y] = hand(e);
  fingers.set(e.pointerId, [x, y]);
  if (fingers.size === 2) { if (drag?.draw) thumb.lift(true); const [a, b] = [...fingers.values()]; drag = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]) }; } else drag = { x, y, far: false, look: e.pointerType === 'touch' || e.button === 1, right: e.button === 2, draw: byThumb() && e.pointerType === 'touch' && thumb.grab(x, y) };
});
canvas.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId);
  if (!was || !drag) return;
  const [x, y] = hand(e); fingers.set(e.pointerId, [x, y]);
  if (drag.pinch) {
    if (fingers.size < 2) return;
    const [a, b] = [...fingers.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    view.look.zoom(drag.pinch / d); drag.pinch = d;
    return;
  }
  if (Math.hypot(x - drag.x, y - drag.y) > 9) drag.far = true;
  if (!drag.far) return;
  if (drag.draw) { thumb.move(x, y); return; }
  if (drag.look) {
    const a = view.ground(...nd(...was)); const b = view.ground(...nd(x, y));
    follow = false;
    if (a && b) view.look.move(a.x - b.x, a.z - b.z);
  } else {
    const s = $('#box').style; $('#box').hidden = false;
    s.left = `${Math.min(drag.x, x)}px`; s.top = `${Math.min(drag.y, y)}px`;
    s.width = `${Math.abs(x - drag.x)}px`; s.height = `${Math.abs(y - drag.y)}px`;
  }
});
const lift = (e) => {
  fingers.delete(e.pointerId);
  const d = drag; const [hx, hy] = hand(e);
  $('#box').hidden = true;
  if (fingers.size || !d) return;
  drag = null;
  if (d.draw) thumb.lift(e.type === 'pointercancel' || !playing || paused);
  if (d.pinch || e.type === 'pointercancel' || !playing || paused) return;
  if (!d.far) { tap(hx, hy, d.right); return; }
  if (d.look || d.draw) return;
  const inside = mine().filter((u) => { if (!alive(u)) return false; const [x, y] = px(u); return x > Math.min(d.x, hx) && x < Math.max(d.x, hx) && y > Math.min(d.y, hy) && y < Math.max(d.y, hy); });
  if (inside.length) { chosen = new Set(inside.map((u) => u.id)); answer('picked', chosen); }
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (playing) { e.preventDefault(); view.look.zoom(e.deltaY > 0 ? 1.12 : 0.89); } }, { passive: false });

function tap(x, y, right) {
  let best = null; let bestD = byThumb() ? 44 : 30;
  for (const u of battle.units) {
    if (!alive(u) || hides(u) || (u.side === 0 && (u.cmd !== me || right))) continue;
    const [ux, uy] = px(u); const d = Math.hypot(ux - x, uy - y);
    if (d < bestD) { best = u; bestD = d; }
  }
  if (best && best.cmd === me) { if (byThumb()) thumb.pick(best.id); else { chosen = new Set([best.id]); answer('picked', chosen); } return; }
  if (best && !battle.setup) { send('focus', 0, 0, best); return; }
  const g = view.ground(...nd(x, y));
  if (!g || g.x < 0 || g.z < 0 || g.x > FIELD_W / 1000 || g.z > FIELD_H / 1000) return;
  
  const k = battle.setup ? null : beaconAt(g.x, g.z);
  send('go', k ? k.x / 1000 : g.x, k ? k.y / 1000 : g.z);
}

const keys = new Set();
addEventListener('keydown', (e) => {
  if (!playing) return;
  if (e.key === 'Escape') { if (paused) $('#resume').click(); else $('#leave').click(); return; }
  if (paused || e.ctrlKey || e.metaKey) return;
  const n = Number(e.key);
  if (n >= 1 && n <= 8) { cards[n - 1]?.el.click(); return; }
  if (e.key === 'Enter') { if (placing(battle)) fight(); else $('#say').click(); return; }
  const side = { z: 'left', x: 'middle', c: 'right' }[e.key.toLowerCase()]; if (side) { if (placing(battle)) toSide(side); return; }
  const word = { q: 'all', e: 'beacon', f: 'skill', h: 'hold', r: 'back' }[e.key.toLowerCase()];
  if (word) act(word);
  else if (e.code === 'Space') { e.preventDefault(); toSquad(); } else keys.add(e.key.toLowerCase());
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());


const fit = () => view.resize(innerWidth, innerHeight, devicePixelRatio);
addEventListener('resize', fit);
function tell(events) {
  for (const e of events) {
    if (e.kind === 'radio') radio.say(linesFor(battle.mission.id, e.part));
    else if (e.kind === 'closed' && battle.mission) tells('gone', true);
    else if (e.kind === 'over') {
      hush(); calls.clear(); endAt = performance.now() + 5200;
      if (battle.mission) radio.say(linesFor(battle.mission.id, e.side ? 'lost' : 'won', camp.battles + 1).slice(0, 1));
      else tells(e.side === 0 ? 'won' : e.side < 0 ? 'even' : 'lost', true);
      return;
    }
  }
  calls.tick(events, battle, me);
}

function news(events) {
  if (film) { const { x, z } = view.look.get(); sound.tick(events, { unit: (id) => film.b.units[id - 1], me: -1, eye: { x, z } }); }
  if (playing) { tell(events); const { x, z } = view.look.get(); sound.tick(events, { unit: (id) => battle.units[id - 1], me, eye: { x, z } }); }
  view.show(events);
}


function together(now) {
  clock = Math.min(40, clock + ((Math.max(0, Math.min(2000, now - ran)) * speed) / 1000) * TICKS);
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
  if (film) { drawOpening(dt); return; }
  const onMap = !$('#world').hidden; const onWay = !$('#way').hidden; const inBay = !$('#hangar').hidden;
  if (run) together(now);
  else if (!paused && !onMap && !onWay && !inBay) {
    clock += dt * speed * (thumb.drawing ? 0.3 : 1) * TICKS; 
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
  if (playing && eyeBack && !placing(battle)) { eyeBack = false; view.look.far(farOf()); } 
  if (playing) start.look(battle); else scene?.tick(dt * 1000);
  if (thumb.drawing && (!playing || paused)) thumb.lift(true);
  if (playing && !paused) {
    const go = dt * view.look.get().far * 0.75;
    const held = (...k) => k.some((q) => keys.has(q));
    if (held('a', 'd', 's', 'w', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright')) follow = false;
    view.look.move((held('d', 'arrowright') - held('a', 'arrowleft')) * go, (held('s', 'arrowdown') - held('w', 'arrowup')) * go);
    radio.tick(dt * 1000 * speed);
    if ((slow += dt) > 0.1) { slow = 0; drawHud(); warn(now); if (!battle.over) sound.battle(battle.tick / TICKS, battle); knock(); if (follow) stay(); }
    if (endAt && now > endAt) { endAt = 0; finish(); }
  } else if (!playing && !still) view.look.to(212 + Math.sin(now / 21000) * 16, 330 + Math.cos(now / 27000) * 14);
  if (onMap) { layWorld(); map().draw(dt); return; }
  if (onWay) { drawWay(dt); return; }
  if (inBay) { shop.frame(dt); return; }
  if (lifted && --lifted === 0) { $('#haze').className = 'lifts'; $('#haze').style.opacity = 0; }
  if (!playing && battle.over && $('#report').hidden) backdrop(); 
  view.draw(paused && !run ? 0 : dt, battle.over ? 1 : Math.min(1, clock), { chosen: thumb.who || chosen, mine: playing ? me : -1, marker, quiet: byThumb(), hint: playing ? skill.hint : null, zone: playing && placing(battle) ? zoneOf(battle, me) : null });
  if (playing) overDoers();
  if (playing && byThumb()) thumb.paint(paused ? 0 : dt);
}
const menus = installMenus({
  pan(x, y, dt) { if (playing) { follow = false; const go = dt * view.look.get().far * 0.9; view.look.move(x * go, y * go); } },
  battle(word) {
    if (!playing) return;
    const side = placing(battle) && { x: 'left', y: 'middle', b: 'right' }[word]; const order1 = { lb: 'all', x: 'beacon', y: 'hold', b: 'back', lt: 'skill' }[word];
    if (side) toSide(side); else if (placing(battle) && word === 'rt') fight(); else if (order1) act(order1);
    else if (word === 'a') tap(innerWidth / 2, innerHeight * 0.42);
    else if (word === 'rt') $('#say').click();
    else if (word === 'start') $('#leave').click();
    else if (word === 'rb') { 
      const list = mine().filter(alive);
      const at = chosen.size === 1 ? list.findIndex((u) => chosen.has(u.id)) : -1;
      if (list.length) { chosen = new Set([list[(at + 1) % list.length].id]); toSquad(); answer('picked', chosen); }
    }
  },
});
fit();
backdrop();
const want = url.get('screen');
if (isOldInvite(url.get('join'))) { $('#moved').textContent = OLD_INVITE; $('#moved').hidden = false; open('#title'); } else if (url.has('join')) friends(url.get('join'));
else if (url.has('play')) deploy(-1);
else if (missionOf(url.get('mission'))) embark(url.get('mission'));
else if (want === 'missions') missions();
else if (want === 'fields') fields();
else if (want === 'world') world();
else if (want === 'hangar') hangar();
else if (want === 'friends') friends();
else if (want === 'settings') settings();
else if (want === 'report') { deploy(-1); while (!battle.over) { battle.commanders[0].isPlayer = false; step(battle, think); } battle.commanders[0].isPlayer = true; battle.events.length = 0; finish(); } else open('#title');
requestAnimationFrame(frame);
window.tidebreach = { finish, officer, get battle() { return battle; }, camp, view, beaconsOf, net, fingerprint, get me() { return me; }, get run() { return run; }, get film() { return film; }, sound, get tier() { return tier; }, start };
