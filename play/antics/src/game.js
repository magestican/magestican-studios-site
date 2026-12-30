
import { addModule, giveLeaf, giveWater, queenAt, roomFill, rub, STEP, step, takeEvents, tap, tidy } from './sim/colony.js';
import { gardenAt, holeAt, MODULE, openPlaces } from './sim/home.js';
import { LEAVES } from './sim/species.js';
import { putQueen, waitsForQueen } from './sim/founding.js';
import { dark } from './sim/hours.js';
import { openMouths } from './sim/places.js';
import { chooseSister, closed, crumbsIn, helpPlug, raining } from './sim/year.js';
import { onSister, rowOf, sistersOnScreen } from './view/year.js';
import { care, cheatHome, cheats, dishFor, dishNow, foundHome, homes, keep, nextHome, reasonOf, refill, reopen, starAnt, WORDS } from './keeper.js';
import { mountSoundToggle, readMuted, writeMuted } from '../../shared/ui/muteButton.js';
import { CALL_MS, pageSound } from './sound.js';
import { aside, closeShot, freeTop, isStrip, joinedView, joinShot, leafView, moduleAt, moduleView, moundOf, moveView, pickNearest, project, restShot, sightView, steady, tankBox, tidyView, turnView, viewOf, wholeView } from './view/layout.js';
import { BIT, paintLeaf, UI } from './view/standins.js';
import { Tank } from './view/tank.js';
import { firstLight } from './view/torch.js';
import { loadModels } from './view/models.js';
import { loadPictures, signUrls, urlOf } from './view/pictures.js';
import { astray, drums, homeward, leftAlone, lost, offered, oneCare, REACH, roomAt, rubs, signs as signsFor, tapMeans, turnedAway } from './kid.js';
import { cloth, createBlind, hourWith, pull, tick } from './blind.js';
import { again, BETWEEN, cheer, createTeacher, HANDS_OFF, introOf, LINES, look, more, morningOf, nearOf, nightOpens, taughtList, tell, tellAgain } from './teacher.js';
import { means as fingerOn, pointing, spotOf, Twig } from './view/drTwig.js';
import { atWork, help } from './sim/help.js';
import { buzzing, createPlay, foundList, IDS, leads, queenSpot, shoo, spoken, tapped, think, want, rights } from './play.js';
import { begin, createWalk, invites, sheSays, keepUp, rightOnes, shine } from './night.js';
import { Flies } from './view/flies.js';
import { Moths } from './view/moths.js';
import { Water } from './view/water.js';
import { WarmLamp } from './view/warmLamp.js';
import { branchPicture, NightBranch } from './view/nightBranch.js';
import { branchKind, canBranch, giveBranch, keepBranch } from './sim/branch.js';
import { Dots, FLIES } from './view/dots.js';
import { canPaint, DOTS, dotOf, mineOf, nextMine, paintDot } from './sim/mine.js';
import { Trouble } from './view/trouble.js';
import { helpTrouble, taken, troubled, troubleSpot, tuftAt } from './sim/trouble.js';
import { giveWarmth } from './sim/warm.js';
import { FOG, foggy, liftOut, oldLeaves, onPane, wipe } from './sim/clean.js';
import { Fog } from './view/fog.js';
import { wearOf, wornSpot } from './view/leafWear.js';
import { boxOnStage, flight, stickerSpot, toStage } from './view/stage.js';

const $ = (id) => document.getElementById(id), canvas = $('tank');

const finger = (e) => toStage(canvas.getBoundingClientRect(), e.clientX, e.clientY);
const boxOf = (el) => boxOnStage(canvas.getBoundingClientRect(), el.getBoundingClientRect());
const q = cheats(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const store = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; } })();

const opened = q.any ? cheatHome(q) : reopen(store, Date.now(), (Date.now() % 1e6) + 1);
const colony = opened.colony;
const FRONT = { x: 0, y: 0, zoom: 1, yaw: 0, tilt: 0.2 };
const FAR = 13;
const DEEP = new Set(['ride', 'watch', 'join', 'pause', 'album']); 
const g = {
  mode: opened.given === 0 ? 'title' : 'home', 
  given: opened.given, dish: dishNow(colony, opened.given), blind: createBlind(), blinded: false, care: {}, ride: 0,
  view: { ...FRONT }, far: true, rest: null, tank: [0, 0], near: null, off: false, flew: -1e9, 
  spin: 0, slide: 0, drag: null, fingers: new Map(), shot: 0, quiet: 0, turned: 0, from: 0, line: null, touched: 0, opened: 0, show: null, showEnds: 0, lead: null, calm: 0, flying: 0,
  warmed: -1e9, helped: false, helpedOn: 0, beat: 0, wanted: 0, missed: 9, rubHeard: 0, tidied: 0, tidying: null, asked: false, 
  homes: q.any ? 1 : homes(store), moved: false, leaving: false, shimmer: 0, visited: false, 
};
await Promise.all([loadModels(), loadPictures()]);
const tank = new Tank(canvas, { still: still.matches });
const walk = createWalk(), play = createPlay({ found: opened.found }), flies = new Flies(tank.scene); 
const fog = new Fog(tank.scene), trouble = new Trouble(tank.scene), warmLamp = new WarmLamp(tank.scene), drops = new Water(tank.scene), moths = new Moths(tank.scene), dots = new Dots(tank.scene), nightBranch = new NightBranch(tank.scene);
const sound = pageSound({ read: () => readMuted('antics.muted'), write: (m) => writeMuted('antics.muted', m), first: opened.given === 0 && !opened.taught.includes('intro') ? 'introHello' : 'leaf', founded: opened.founded });
const teacher = createTeacher({ taught: opened.taught, morning: morningOf(colony, opened.news, opened.founded), intro: opened.given === 0 ? introOf(colony) : null }), twig = new Twig($('twig'), $('say'), boxOf);




for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => { if (sound.touched()) firstWords(); g.touched = performance.now(); }, { capture: true, passive: true });

function firstWords() {
  const { line } = teacher, say = () => { if (teacher.line === line) again(teacher, performance.now() / 1000); };
  if (!opened.founded) { say(); return; }
  sound.play('founded'); setTimeout(say, CALL_MS);
}

for (const own of [{ host: $('ear'), className: 'tag', id: 'speaker', label: () => '' }, { host: $('ears'), className: 'plate', id: 'sound' }]) {
  mountSoundToggle({ ...own, sound: () => sound.press('toggle'), isMuted: () => sound.isMuted(), setMuted: (m) => sound.setMuted(m) });
}

function heard(e) {
  const her = colony.flight?.all.find((o) => o.id === e.id), p = e.type === 'love' ? spotOf(colony, { leaf: e.id }) : her ? { x: her.x, y: her.h + 0.6, z: her.y } : tank.find(e.id), s = p && tank.onScreen(p.x, p.y, p.z), a = e.type === 'cut' ? colony.ants.find((o) => o.id === e.id) : null;
  return { seen: !!s && s.z > 0 && s.x > 0 && s.x < innerWidth && s.y > 0 && s.y < innerHeight, span: span(), leaf: a?.leaf };
}
function span() { const o = tank.orbit; if (!o) return 90; const k = Math.abs(tank.onScreen(o.x + 1, o.y).x - tank.onScreen(o.x, o.y).x) / Math.max(0.3, Math.abs(Math.cos(o.yaw))); return innerWidth / Math.max(1, k); }
const air = () => sound.air({ ants: colony.ants.length, span: span(), deep: (tank.orbit?.y ?? 0) < 0, hour: hourNow(), wet: tank.wet, carrying: colony.ants.filter((a) => a.carry).length });



for (const [name, url] of Object.entries({ ...UI, ...signUrls() })) document.documentElement.style.setProperty(`--ui-${name}`, url);
const leafArt = Object.fromEntries(Object.keys(LEAVES).map((k) => [k, paintLeaf(k, 192).toDataURL()]));
leafArt.queen = urlOf('queen'); 
const highOf = (kind) => (kind === 'queen' ? 2.4 : kind === 'branch' ? 3.4 : LEAVES[kind].size), tiltOf = (kind) => (kind === 'queen' || kind === 'branch' ? 0 : -24);
const LEAF_NAME = { queen: 'The queen', branch: 'A branch for the night', bramble: 'Bramble leaf', rose: 'Rose leaf', oak: 'Oak leaf', petal: 'Petal', mint: 'Mint leaf', orange: 'Slice of orange' };

function drawDish() {
  $('dish').replaceChildren(...g.dish.map((kind, i) => {
    const b = document.createElement('button');
    b.className = kind === 'queen' || kind === 'branch' ? `leaf ${kind}` : 'leaf'; b.type = 'button'; b.dataset.slot = i; b.dataset.kind = kind; b.setAttribute('aria-label', LEAF_NAME[kind]);
    const img = new Image(); img.src = leafArt[kind]; img.alt = ''; img.draggable = false;
    b.append(img);
    return b;
  }));
  $('dish').classList.toggle('one', g.dish.length === 1);
}

function setMode(mode, push = true) {
  if (mode === g.mode) return;
  if (push && DEEP.has(mode) && !DEEP.has(g.mode)) history.pushState({ tank: mode }, '');
  const was = g.mode;
  g.mode = mode;
  if (was === 'ride') { if (!g.off) stay(); g.off = false; } 
  if (mode !== 'ride') g.ride = 0;
  g.spin = 0; g.slide = 0; if (mode === 'join') g.from = middle();
  tank.nest.table.visible = mode !== 'join'; 
  tank.places.show(mode === 'join' ? openPlaces(colony.modules) : null);
  if (mode === 'watch') { g.shot = 0; g.quiet = 0; }
  document.body.dataset.mode = mode;
  if (mode === 'album') { drawBook(); $('shut').focus({ preventScroll: true }); } else if (was === 'album') $('album').focus({ preventScroll: true });
  if (mode === 'pause') $('go').focus({ preventScroll: true }); else if (was === 'pause') $('menu').focus({ preventScroll: true });
  awake(mode === 'watch');
}

const leave = () => { if (history.state?.tank) history.back(); else setMode('home'); };
addEventListener('popstate', () => { if (DEEP.has(g.mode)) setMode('home', false); });

let lock = null;
async function awake(on) {
  try {
    if (on && !lock) { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); if (g.mode !== 'watch') lock?.release(); }
    if (!on && lock) await lock.release();
  } catch {  }
}



function give(slot, at) {
  put(take(slot), at);
}

function take(slot) {
  const kind = g.dish[slot];
  if (kind === 'queen') { g.dish = []; drawDish(); return kind; }
  if (kind !== 'branch') g.given++; g.dish = refill(g.dish, slot, g.given, 3, colony.loves); drawDish();
  return kind;
}
function put(kind, at) {
  if (kind === 'branch') { layBranch(at); return; }
  if (kind === 'queen') { if (putQueen(colony, at.x, at.y)) { const p = colony.founding.put; tank.ring(p.x, 1, p.y, 3); remember(); } return; }
  const leaf = giveLeaf(colony, kind, at.x, at.y);
  tank.ring(leaf.x, LEAVES[kind].size, leaf.y, LEAVES[kind].size);
  follow(leaf); 
  document.body.classList.add('fed'); remember();
}

function layBranch(at) {
  const b = giveBranch(colony, at.x);
  if (!b) return; 
  tank.ring(b.x, 2, b.y, 6.2); follow(b); sound.play('leafdown'); g.line = cheer(teacher, clock(), 'feast', scene(), () => ({ at: { x: b.x, y: 2.4, z: b.y, size: 8.2 } })); remember();
}
const mayBranch = () => g.given > 0 && colony.delivered > 2 && nightOpens(teacher, clock()) && canBranch(colony);

function branchInDish() {
  keepBranch(colony);
  const has = g.dish.indexOf('branch'), may = mayBranch();
  if (may === has >= 0 || g.drag || g.flying || g.dish.length < 3) return;
  if (may) { leafArt.branch = branchPicture(branchKind(colony)); g.dish = g.dish.with(0, 'branch'); } else g.dish = refill(g.dish, has, g.given, 3, colony.loves);
  drawDish();
}

function follow(it) {
  const s = tank.onScreen(it.x, 2, it.y);
  if ((!g.far || g.rest) && (s.z < 0 || s.x < inset.left + 12 || s.x > innerWidth - inset.right - 12 || s.y < 0 || s.y > innerHeight - inset.bottom)) { if (g.rest) g.rest = tankOf({ x: it.x, y: 0 }); else g.view = leafView(colony.home, lens(), g.view, it.x); }
}

function send(slot, at) {
  const img = $('dish').children[slot]?.firstChild, to = at && tank.onScreen(at.x, 2, at.y);
  if (!img) return;
  if (still.matches || !(to?.z >= 0)) { give(slot, at); return; }
  const b = boxOf(img), fly = $('ghost').cloneNode(), px = (x, y) => `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%) rotate(${tiltOf(g.dish[slot])}deg)`;
  const from = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const kind = g.dish[slot];
  fly.removeAttribute('id'); fly.className = kind === 'queen' || kind === 'branch' ? `fly ${kind}` : 'fly'; fly.hidden = false; fly.src = leafArt[kind]; document.body.append(fly); g.flying++; document.body.classList.add('flying'); take(slot);
  const land = () => { fly.remove(); if (!--g.flying) document.body.classList.remove('flying'); put(kind, at); };
  fly.animate([{ transform: px(from.x, from.y) }, { transform: px((from.x + to.x) / 2, Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.25) }, { transform: px(to.x, to.y) }], { duration: 480, easing: 'ease-in-out', fill: 'forwards' }).onfinish = land;
}

function openPlace() { return { x: Math.max(colony.home.x0, Math.min(colony.home.x1, middle() + (waitsForQueen(colony) || g.rest ? 8 : FAR) * Math.cos(g.view.yaw))), y: 0.4 }; }

const ghost = $('ghost');

function leafUnder(e) {
  const p = finger(e), all = [...$('dish').children], on = all.indexOf(e.target.closest('.leaf'));
  return on >= 0 ? on : pickNearest(all.map((c, id) => { const r = boxOf(c); return { id, x: r.x + r.width / 2, y: r.y + r.height / 2, z: 1 }; }), p.x, p.y, 120)?.id ?? -1;
}
$('dish').addEventListener('pointerdown', (e) => {
  const slot = leafUnder(e);
  if (slot < 0) return;
  e.preventDefault();
  if (g.drag && e.isPrimary) drop({ pointerId: g.drag.id }); 
  const b = $('dish').children[slot]; 
  if (g.drag) { send(Number(b.dataset.slot), openPlace()); return; } 
  const p = finger(e);
  g.drag = { id: e.pointerId, slot: Number(b.dataset.slot), kind: b.dataset.kind, x0: p.x, y0: p.y, far: false, b };
  b.setPointerCapture(e.pointerId);
});
addEventListener('pointermove', (e) => {
  const d = g.drag;
  if (!d || e.pointerId !== d.id) return;
  const p = finger(e);
  if (!d.far && Math.hypot(p.x - d.x0, p.y - d.y0) > 8) { d.far = true; ghost.src = leafArt[d.kind]; ghost.className = d.kind === 'queen' || d.kind === 'branch' ? d.kind : ''; ghost.hidden = false; d.b.classList.add('lifted'); document.body.classList.add('dragging'); }
  if (!d.far) return;
  const lift = e.pointerType === 'mouse' ? 0 : 46; 
  ghost.style.transform = `translate(${p.x}px, ${p.y - lift}px) translate(-50%, -50%) rotate(${tiltOf(d.kind)}deg)`;
  const o = boxOf($('dish')), over = p.x > o.x && p.x < o.x + o.width && p.y > o.y;
  d.at = !over ? tank.dropAt(p.x, p.y - lift) : null; 
  tank.showTarget(d.at, highOf(d.kind));
});


function drop(e) {
  const d = g.drag;
  if (!d || e.pointerId !== d.id) return;
  g.drag = null; ghost.hidden = true; d.b.classList.remove('lifted'); document.body.classList.remove('dragging'); tank.showTarget(null);
  if (d.at) give(d.slot, d.at); else send(d.slot, openPlace());
}
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
$('dish').addEventListener('click', (e) => { 
  const b = e.target.closest('.leaf');
  if (b && e.detail === 0) { give(Number(b.dataset.slot), openPlace()); $('dish').children[Number(b.dataset.slot)]?.focus(); }
});



$('mist').onclick = () => { const s = colony.spring; water(s.x, s.y); };

function water(x, y) {
  const d = giveWater(colony, x, y);
  if (!d) { sound.press('tap'); return; }
  tank.nest.mist(); tank.ring(d.x, 1.5, d.y, 2); follow(d); puff('mist', d); remember();
}

$('lamp').onclick = () => {
  redLight(!tank.redOn); sound.press('toggle');
  if (tank.redOn) { tank.torch.put(...firstLight(tank.onScreen(holeAt(holeInView()), 0, 0), innerWidth, innerHeight), true); if (begin(walk, colony)) { play.ask = null; g.sought = null; } }
  const now = performance.now() / 1000;
  if (tank.redOn && now - (teacher.last.red ?? -Infinity) > 60) { g.line = cheer(teacher, now, 'red', scene()); } 
};

$('blind').onclick = () => { pull(g.blind); g.blinded = true; sound.press('toggle'); };
$('warm').onclick = () => warm();

function warm(id) {
  const room = giveWarmth(colony, id);
  if (!room) { sound.press('tap'); return; }
  sound.press('start'); tank.ring(room.x, room.y + room.h / 2, 0, 4); g.warmed = performance.now(); g.bears = false; remember();
}
function redLight(on) { tank.redOn = on; g.dims = 0; $('lamp').setAttribute('aria-pressed', on); }


const walking = () => tank.redOn && walk.going && g.mode === 'home', HINT = 14; 

const rounds = () => walking() || (tank.redOn && !!g.dims);

function onLight(x, y) { const { torch } = tank; return tank.redOn && g.mode === 'home' && Math.hypot(torch.x - x, torch.y - y) < torch.r ? { x: torch.x - x, y: torch.y - y } : null; }

function walkAsk() {
  if (!walk.ask || shining() || ['red', 'foundHer'].includes(g.line?.id)) return null;
  return { id: walk.ask, now: true, spoken: g.sought === walk.ask, find: () => (clock() - g.soughtAt > HINT && g.sought === walk.ask ? hinted() : null) };
}
function hinted() { 
  const all = rightOnes(walk, colony), same = all.find((o) => o.ant === g.hinted) ?? all.find(sees) ?? null;
  g.hinted = same?.ant; return same;
}

const shining = () => onShow() && !!g.glow && g.lead === g.glow;
function shineAlong() {
  if (!g.glow) return;
  if (!tank.redOn || (!shining() && (!walk.ask || (g.sought === walk.ask && (g.lit > g.soughtAt || clock() - g.soughtAt > 2))))) { g.glow = null; return; } 
  const p = spot(g.glow.follow()), s = p && tank.onScreen(p.x, p.y, p.z);
  if (s?.z > 0) tank.torch.put(s.x, s.y);
  for (const f of g.fingers.values()) if (f.light) f.light = { x: 0, y: 0 }; 
}

function goRound(dt) {
  keepUp(walk, colony, dt); if (g.sought !== walk.ask) g.sought = null; 
  if (g.mode === 'ride' && tank.redOn) { const p = tank.find(g.ride), s = p && tank.onScreen(p.x, p.y, p.z); if (s?.z > 0) tank.torch.put(s.x, s.y); } 
  shineAlong(); if (g.dims && clock() > g.dims) redLight(false);
  if (!walking() || !walk.ask || g.sought !== walk.ask || !(g.lit > g.soughtAt)) return; 
  const { torch } = tank, far = (p) => Math.hypot(p.x - torch.x, p.y - torch.y), s = queenSpot(colony);
  const got = shine(walk, colony, { ants: tank.antsOnScreen(colony).filter((a) => torch.on(a)).sort((a, b) => far(a) - far(b)).map((a) => a.id), queen: !!s && torch.on(tank.onScreen(s.x, s.y + 0.6, s.z)) }, dt);
  if (!got) return;
  const at = spot(got.at);
  g.sought = null; sound.play('found'); if (at) tank.ring(at.x, at.y, at.z, Math.max(at.size, 34 / tank.cm())); if (got.at.ant) tank.hop(got.at.ant);
  const go = (g.far || onShow()) && !turnedAway(g.view.yaw) ? { follow: () => got.at, near: nearOf(colony, got.at) } : null;
  g.line = cheer(teacher, clock(), got.last ? 'goodNight' : 'foundHer', scene(), () => got.at, go);
  if (go) { goSee(go); g.glow = go; }
  if (got.id !== 'mine') { play.found.add(got.id); prize(got, torch.x, torch.y); }
  else setTimeout(() => { const o = spot(got.at), s = o && tank.onScreen(o.x, o.y, o.z); if (s) heartsAt({ ...s, y: s.y - 34 }, 3); }, go && !still.matches ? 1200 : 0); 
  if (got.last) g.dims = clock() + 7; 
  remember();
}
$('brush').onclick = () => {
  tidy(colony); puff('brush'); remember();
};
function puff(kind, at) { 
  const { home, rooms } = colony, near = middle();
  const r = at ? null : rooms.map((id) => home.room(id)).filter((o) => o.kind === (kind === 'brush' ? 'waste' : 'garden')).sort((a, b) => Math.abs(a.x - near) - Math.abs(b.x - near))[0] ?? home.rooms[0];
  if (r) tank.ring(r.x, r.y + 2, 0, 4);
  const el = $('tool'), p = at ? tank.onScreen(at.x, 2, at.y) : tank.onScreen(r.x, r.y + 2);
  el.className = kind; el.style.setProperty('--x', `${Math.max(50, Math.min(innerWidth - 50, p.x))}px`); el.style.setProperty('--y', `${Math.max(90, Math.min(innerHeight - 170, p.y))}px`);
  void el.offsetWidth; el.classList.add('go');
}

const RUB = 2, trashAt = (at) => roomAt(colony.home, colony.rooms, at); 

function rubTo(f, x, y) {
  const a = tank.under(f.x, f.y), b = tank.under(x, y);
  if (!f.rubbed && Math.hypot(x - f.x0, y - f.y0) <= 8) return;
  f.rubbed = true;
  const el = $('tool'), now = performance.now();
  el.className = 'brush rub'; el.style.setProperty('--x', `${x + 30}px`); el.style.setProperty('--y', `${y - 34}px`); el.style.setProperty('--sway', `${Math.max(-16, Math.min(16, (x - f.x) * 2))}deg`);
  if (!a || trashAt(b)?.kind !== 'waste') return;
  const off = rub(colony, RUB * Math.hypot(b.x - a.x, b.y - a.y));
  if (!off) return;
  tank.crumbs(b.x, b.y, Math.min(5, off));
  if (!colony.waste) tank.ring(b.x, b.y, 0, 4); else if (now - g.rubHeard > 250) { g.rubHeard = now; sound.play('brush'); }
}
function rubbed() { $('tool').className = ''; g.spin = 0; remember(); }



const MOULD = ['#49cfae', '#1f8f8c'], AID = 1.2; 
const PRAISE = { mould: 'mouldOff', cave: 'dugFree', lost: 'smells' };

function troubleAt(x, y) {
  const t = colony.trouble, s = troubleSpot(colony);
  if (!s || (t.kind === 'lost' && t.helped) || !g.given || (g.mode !== 'home' && g.mode !== 'ride')) return null;
  const all = s.ant ? [tank.find(s.ant)] : t.kind === 'mould' ? t.spots.map((o) => tuftAt(colony, t, o)) : [s];
  const far = (p) => { const q = tank.onScreen(p.x, p.y, p.z); return q.z > 0 ? Math.hypot(q.x - x, q.y - y) : Infinity; };
  const on = all.filter(Boolean).map((p) => ({ p, d: far(p) })).reduce((a, b) => (b.d < a.d ? b : a), { d: Infinity });
  return on.d < Math.max(REACH, t.kind === 'cave' ? s.size * tank.cm() : 0) ? on.p : null;
}

const troubleFind = () => { const s = troubleSpot(colony); return !s ? null : s.ant ? { ant: s.ant } : { at: s }; };

function troubleView(holds) {
  const s = troubleSpot(colony);
  return s && { ...(s.ant ? { follow: troubleFind, near: 1 } : { ...s, near: 0.85 }), holds };
}
function aid(p) {
  const t = colony.trouble, first = troubled(colony), last = troubleFind(), kind = helpTrouble(colony, p.x, p.z);
  if (!kind) return;
  tank.ring(p.x, p.y, p.z, kind === 'cave' ? 2.2 : 1.2); sound.play(kind === 'lost' ? 'scout' : 'crumb');
  if (kind === 'lost') tank.hop(t.ant);
  if (!first) return;
  const on = () => colony.trouble === t, go = g.mode === 'home' && (g.far || onShow()) && !turnedAway(g.view.yaw) ? troubleView(on) : null; 
  g.line = cheer(teacher, clock(), PRAISE[kind], scene(), () => (on() && troubleFind()) || last, go);
  if (go) goSee(go);
  remember();
}

function aidTo(f, x, y) {
  if (!f.aided && Math.hypot(x - f.x0, y - f.y0) <= 8) return;
  const a = tank.under(f.x, f.y), b = tank.under(x, y);
  f.done = (f.aided ? f.done : AID) + (a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0); f.aided = true;
  const p = f.done >= AID && troubleAt(x, y);
  if (p) { f.done = 0; aid(p); }
}



const mayClean = () => g.given > 0 && (g.mode === 'home' || g.mode === 'ride');

function fogAt(x, y, where = foggy) { const at = colony.fog && mayClean() && !turnedAway(g.view.yaw) && tank.under(x, y); return !!at && at.zone === 'nest' && where(colony, at.x, at.y); }
function wipeAt(at, r) {
  const f = colony.fog, now = performance.now();
  if (!f) return;
  if (wipe(colony, at.x, at.y, r)) { sound.play('delivered'); g.line = cheer(teacher, clock(), 'clear', scene()); remember(); } else if (now - g.rubHeard > 250) { g.rubHeard = now; sound.play('brush'); }
}

function wipeTo(f, x, y) {
  if (!f.wiped && Math.hypot(x - f.x0, y - f.y0) <= 8) return;
  const a = f.wiped ? tank.under(f.x, f.y) : tank.under(f.x0, f.y0), b = tank.under(x, y); f.wiped = true;
  if (!a || !b || a.zone !== 'nest' || b.zone !== 'nest') return;
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 1.5));
  for (let i = 1; i <= n; i++) wipeAt({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }, FOG.stroke);
}

function oldAt(x, y) {
  if (!mayClean()) return null;
  const all = oldLeaves(colony).map((l) => ({ l, at: wornSpot(l) })).map(({ l, at }) => ({ l, ...tank.onScreen(at.x, at.y, at.z), half: Math.abs(tank.onScreen(l.x, 0, l.y).y - tank.onScreen(l.x, 4, l.y).y) / 2 })).filter((p) => p.z > 0).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.y - y) }));
  const p = all.reduce((a, b) => (a && a.d <= b.d ? a : b), null);
  if (!p || p.d > Math.max(REACH, p.half)) return null;
  const ant = g.line?.id !== 'old' && pickNearest(tank.antsOnScreen(colony), x, y, REACH), her = ant && tank.antsOnScreen(colony).find((o) => o.id === ant.id);
  return her && p.d > p.half && Math.hypot(her.x - x, her.y - y) < p.d ? null : p;
}

function takeOld({ l, half }, x, y) {
  if (!liftOut(colony, l.id)) return null;
  const el = $('ghost').cloneNode(), size = Math.max(0.35, Math.min(1.7, (half * 2.2) / 104)), w = wearOf(1);
  el.removeAttribute('id'); el.className = 'fly old'; el.hidden = false; el.src = leafArt[l.kind]; document.body.append(el);
  const held = { el, x, y, at: (px, py, turn = -14) => `translate(${Math.round(px)}px, ${Math.round(py)}px) translate(-50%, -50%) rotate(${turn}deg) scale(${size * w.wide}, ${size})` };
  el.style.transform = held.at(x, y); sound.play('leafdown');
  return held;
}
function pullTo(f, x, y) {
  if (!f.pulled && Math.hypot(x - f.x0, y - f.y0) <= 8) return;
  f.pulled ??= takeOld(f.pull, x, y);
  if (!f.pulled) { f.pull = null; return; } 
  Object.assign(f.pulled, { x, y }); f.pulled.el.style.transform = f.pulled.at(x, y);
}

function letGo({ pulled: p }) {
  g.spin = 0;
  if (!p) return;
  const { el, x, y, at } = p, over = () => el.remove();
  if (still.matches) over(); else el.animate([{ transform: at(x, y) }, { transform: at(x + 26, y - 46, 12), offset: 0.3 }, { transform: at(x - 20, -120, -30) }], { duration: 900, easing: 'ease-in', fill: 'forwards' }).onfinish = over;
  g.line = cheer(teacher, clock(), 'lifted', scene()); remember();
}



const lens = () => { if (framed !== colony.modules.length) clearOf(); return tank.lens(inset); };
const went = (view, near) => { g.view = view; g.near = near; g.far = false; g.flew = performance.now(); };
const fly = (x, y, zoom) => went(viewOf(colony.home, lens(), g.view, x, y, zoom), moduleAt(colony.modules, { x, y, zone: y < 0 ? 'nest' : 'arena' }));
const ahead = () => ({ ...FRONT, yaw: Math.round(g.view.yaw / (2 * Math.PI)) * 2 * Math.PI }); 

function nearer([c, r]) { const { home } = colony, to = moduleView(home, lens(), ahead(), c, r); return colony.modules.length > 1 && to.zoom > wholeView(home, lens(), ahead()).zoom * 1.15 ? to : null; }
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (g.mode === 'title') return;
  canvas.setPointerCapture(e.pointerId);
  g.spin = 0; g.touched = performance.now();
  if (e.isPrimary) g.fingers.clear(); 
  const { x, y } = finger(e), free = !sisterAt(x, y); 
  g.fingers.set(e.pointerId, { x, y, x0: x, y0: y, move: e.button === 2 || e.shiftKey, t: performance.now(), light: free && onLight(x, y), aid: free && !!troubleAt(x, y), wipe: free && fogAt(x, y, onPane), pull: free && oldAt(x, y), rub: free && rubs({ mode: g.mode, care: g.care, room: trashAt(tank.under(x, y)) }) });
  g.pinched = g.fingers.size > 1;
});
canvas.addEventListener('pointermove', (e) => {
  const f = g.fingers.get(e.pointerId);
  if (!f || g.mode === 'watch') return;
  const { x, y } = finger(e), dx = x - f.x, dy = y - f.y, home = colony.home, o = [...g.fingers].find(([id]) => id !== e.pointerId)?.[1];
  if (g.mode === 'join') g.slide -= dx * 0.4;
  else if (f.light && !f.move && !o) { if (f.lit || Math.hypot(x - f.x0, y - f.y0) > 8) { f.lit = true; tank.torch.put(x + f.light.x, y + f.light.y); g.lit = clock(); } }
  else if (f.wipe && !f.move) wipeTo(f, x, y);
  else if (f.pull && !f.move) pullTo(f, x, y);
  else if (o && g.mode === 'ride') stepOff();
  else if (o && g.mode === 'home') {
    zoomBy(Math.hypot(x - o.x, y - o.y) / Math.max(20, Math.hypot(f.x - o.x, f.y - o.y)));
    if (!g.far) g.view = moveView(home, lens(), g.view, dx / 2, dy / 2);
  } else if (f.aid && !f.move) aidTo(f, x, y);
  else if (f.rub && !f.move) rubTo(f, x, y);
  else if (f.far || Math.hypot(x - f.x0, y - f.y0) > 8) {
    f.far = true;
    if (f.move && g.mode === 'home') { g.view = moveView(home, lens(), g.view, dx, dy); g.far = false; g.near = null; }
    else {
      const was = g.view.yaw, now = performance.now();
      g.view = turnView(home, lens(), g.view, dx, dy); g.turned += Math.abs(g.view.yaw - was);
      g.spin = 0.6 * g.spin + 0.4 * ((g.view.yaw - was) / Math.max(0.004, (now - f.t) / 1000)); f.t = now;
    }
  }
  f.x = x; f.y = y;
});
canvas.addEventListener('pointerup', (e) => {
  const f = g.fingers.get(e.pointerId);
  g.fingers.delete(e.pointerId);
  if (!f) return;
  if (f.aided) { g.spin = 0; return; }
  if (f.lit) { g.spin = 0; return; }
  if (f.wiped) { g.spin = 0; return; }
  if (f.pulled) { letGo(f); return; }
  if (f.rubbed) { rubbed(); return; }
  if (performance.now() - f.t > 80 || still.matches) g.spin = 0; 
  const { x, y } = finger(e);
  if (!g.pinched && Math.hypot(x - f.x0, y - f.y0) <= 10) { g.spin = 0; touchTank(x, y); }
});
canvas.addEventListener('pointercancel', (e) => { const f = g.fingers.get(e.pointerId); if (f?.rubbed) rubbed(); if (f?.pulled) letGo(f); g.fingers.delete(e.pointerId); g.spin = 0; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const p = finger(e); if (g.mode === 'ride') stepOff(); else if (g.mode === 'home') zoomBy(Math.exp(-e.deltaY * 0.0012), p.x, p.y); }, { passive: false });
function zoomBy(k, px, py) { 
  const at = px === undefined ? null : tank.under(px, py), was = g.view.zoom, o = tank.orbit;
  g.view = tidyView(colony.home, lens(), { ...g.view, zoom: was * k });
  g.near = g.rest = null; g.far = k < 1 && g.view.zoom <= wholeView(colony.home, lens(), g.view).zoom * 1.02; 
  const got = 1 - was / g.view.zoom;
  if (at && got) g.view = tidyView(colony.home, lens(), { ...g.view, x: g.view.x + (at.x - middle()) * got, y: g.view.y + (at.y - o.y) * got });
}
function touchTank(x, y) {
  if (g.mode === 'watch') { sound.press('back'); leave(); return; }
  if (g.mode === 'join') { joinAt(x, y); return; }
  const now = performance.now(), home = g.mode === 'home', drumming = drums(g.flew, now);
  if (now - g.opened < 600) return; 
  const sister = sisterAt(x, y);
  if (sister) { pickSister(sister); g.flew = now; return; }
  const buzz = pickNearest(flies.onScreen(play, tank), x, y, 34);
  if (buzz) { shooOff(buzz.id); return; }
  if (foundAt(x, y)) return;
  const ill = troubleAt(x, y);
  if (ill) { aid(ill); return; }
  if (fogAt(x, y)) { wipeAt(tank.under(x, y), FOG.tap); return; }
  const old = oldAt(x, y);
  if (old) { letGo({ pulled: takeOld(old, x, y) }); return; }
  if (tank.redOn && home) { tank.torch.put(x, y); g.lit = clock(); if (walk.going) return; } 
  const at = tank.under(x, y);
  if (play.ask?.spoken && home && !drumming && g.view.zoom < 1.6 && at) { sound.press('tap'); fly(at.x, at.y, NEAR); return; } 
  const her = g.mode === 'ride' && !drumming && colony.ants.find((o) => o.id === g.ride), it = her && tank.find(her.id), p = it && tank.onScreen(it.x, it.y, it.z);
  if (p && (Math.hypot(p.x - x, p.y - y) < 60 || Math.hypot(innerWidth / 2 - x, innerHeight / 2 - y) < 60)) { helpHer(her, it); return; }
  const bulb = home && !drumming && colony.warm && warmLamp.at && tank.onScreen(warmLamp.at.x, warmLamp.at.y, warmLamp.at.z);
  if (bulb && bulb.z > 0 && Math.hypot(bulb.x - x, bulb.y - y) < REACH) { warm(); return; }
  const ant = pickNearest(tank.antsOnScreen(colony), x, y, REACH), o = tank.orbit;
  const off = g.mode === 'ride' && !drumming && !ant;
  if (off) stepOff(); 
  const room = home || off ? roomAt(colony.home, colony.rooms, at) : null;
  const there = home && at && moduleAt(colony.modules, at), here = g.far ? g.rest : g.near ?? moduleAt(colony.modules, { x: o.x, y: o.y, zone: 'nest' });
  const to = there && String(there) !== String(here) ? nearer(there) : null;
  const hole = home && colony.rain && holeUnder(x, y);
  const means = tapMeans({ hole: !!hole, given: g.given, care: home || off ? g.care : {}, room, ground: at?.zone === 'arena', ant, elsewhere: !!to, drumming, inRoom: g.view.zoom > 2 && Math.abs(o.x - room?.x) < 3 });
  if (means === 'hole') { helpPlug(colony, hole.id); sound.play('knock'); tank.ring(holeAt(hole), 0, 0, 2.4); g.flew = now; return; }
  if (means === 'leaf' && g.dish.length) { send(0, tank.dropAt(x, y) ?? openPlace()); return; }
  if (means === 'mist' && at.zone === 'arena') { const p = tank.dropAt(x, y); water(p?.x, p?.y); return; }
  if (means === 'warm') { warm(room.id); return; }
  if (means === 'mist' || means === 'brush') { $(means).click(); return; }
  if (drumming) g.flew = now; 
  if (means === 'ride') { rideWith(ant.id); g.flew = now; return; }
  if (means === 'tank') { g.tank = there; went(to, there); }
  if (means === 'room') fly(room.x, room.y + room.h * 0.4, 3);
  if (off) { sound.press('back'); return; }
  if (at) { sound.play('knock'); tap(colony, at.zone, at.x, at.y); tank.jolt(at.x, at.y); tank.ring(at.x, at.y, 0, 3); }
}


function sisterAt(x, y) { return (g.mode === 'home' || g.mode === 'ride') && colony.flight ? pickNearest(sistersOnScreen(colony, tank), x, y, REACH * 1.3) : null; }
function pickSister({ id }) {
  const p = onSister(colony, colony.flight.all.find((o) => o.id === id));
  if (g.mode === 'ride') stepOff();
  sound.press('tap'); tank.ring(p.x, p.y, p.z, 2.6); chooseSister(colony, id);
}

function holeUnder(x, y) {
  const far = (m) => { const p = tank.onScreen(holeAt(m), -0.3, 0); return p.z > 0 ? Math.hypot(p.x - x, p.y - y) : Infinity; };
  const m = openMouths(colony).reduce((p, q) => (!p || far(q) < far(p) ? q : p), null);
  return m && far(m) < REACH ? m : null;
}

const holeInView = () => { const x = middle(); return openMouths(colony).reduce((p, q) => (!p || Math.abs(q.x - x) < Math.abs(p.x - x) ? q : p), null); };


const clock = () => performance.now() / 1000;

function foundAt(x, y) {
  if (!play.ask) return false;
  const near = tank.antsOnScreen(colony).map((a) => ({ id: a.id, d: a.z > 0 ? Math.hypot(a.x - x, a.y - y) : Infinity })).filter((a) => a.d < REACH).sort((a, b) => a.d - b.d).map((a) => a.id);
  const s = queenSpot(colony), q1 = tank.onScreen(s.x, s.y, s.z), q2 = tank.onScreen(s.x, s.y + s.size, s.z), at = tank.under(x, y);
  const room = at && colony.rooms.find((id) => { const r = colony.home.room(id); return Math.abs(at.x - r.x) < r.hw && at.y > r.y - 0.5 && at.y < r.y + r.h; });
  const got = tapped(play, colony, { ants: near, queen: q1.z > 0 && Math.hypot(q1.x - x, q1.y - y) < Math.max(REACH, Math.abs(q2.y - q1.y)), room });
  if (!got) return false;
  sound.play('found');
  const go = g.mode === 'home' && (g.far || onShow()) && !turnedAway(g.view.yaw) ? { follow: () => got.at, near: nearOf(colony, got.at) } : null; 
  g.line = cheer(teacher, clock(), got.id === 'garden' ? 'foundIt' : 'foundHer', scene(), () => got.at, go);
  if (go) goSee(go);
  prize(got, x, y); remember();
  return true;
}
const NEAR = 2.4; 


function comeNear() {
  if (!play.ask?.now || !play.ask.spoken || play.ask.shown || g.mode !== 'home' || g.fingers.size || g.drag || g.touched > g.wanted) return;
  const all = rights(play, colony), near = !all[0]?.ant || g.view.zoom > 1.6;
  if (!all.length) return;
  if (near && all.some(sees)) { g.missed = 0; return; }
  if (++g.missed < 3) return; 
  g.missed = 0;
  const x = middle(), at = all.map(spot).filter(Boolean).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (at) fly(at.x + (colony.delivered % 2 ? 1.2 : -1.2), at.y, Math.max(NEAR, g.view.zoom));
}

function boxOfFind(at, x, y) {
  const r = at.room && colony.home.room(at.room), s = r ? { x: r.x, y: r.y + r.h / 2, z: 0 } : spot(at);
  if (!s) return { x, y, rx: 30, ry: 30 };
  const cam = onShow() && steady(restShot(colony.home, lens(), g.show), tankBox(colony.home)), on = (y) => (cam ? project([s.x, y, s.z], cam, lens()) : tank.onScreen(s.x, y, s.z)); 
  const p = on(s.y), px = Math.abs(on(s.y + 1).y - p.y), own = Math.max(rounds() ? tank.torch.r : 26, (s.size ?? 0) * px); 
  return r ? { x: p.x, y: p.y, rx: r.hw * px, ry: (r.h / 2) * px } : { x: p.x, y: p.y, rx: own, ry: own };
}

function prize({ id, at: found }, x, y) {
  const el = $('prize'), b = boxOf($('album')), { x: X, y: Y } = stickerSpot(boxOfFind(found, x, y), { w: innerWidth, h: innerHeight, top: Math.min(inset.top, 76) - 8, bottom: inset.bottom });
  const to = b.width ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : { x: X, y: Y }, at = (p, k) => `translate(${p.x}px, ${p.y}px) scale(${k})`, here = { x: X, y: Y };
  el.style.setProperty('--icon', `var(--ui-find_${id})`);
  el.animate(still.matches ? [{ transform: at(here, 1), opacity: 1 }, { transform: at(here, 1), opacity: 1, offset: 0.9 }, { transform: at(here, 1), opacity: 0 }]
    : [{ transform: at(here, 0.3), opacity: 0 }, { transform: at(here, 1.15), opacity: 1, offset: 0.14 }, { transform: at(here, 1), opacity: 1, offset: 0.62 }, { transform: at(to, 0.5), opacity: 1, offset: 0.96 }, { transform: at(to, 0.5), opacity: 0 }], { duration: 2400, easing: 'ease-in-out' });
  setTimeout(() => { const a = $('album'); a.classList.remove('new'); void a.offsetWidth; a.classList.add('new'); }, 2300);
}
function helpHer(a, at) {
  const what = help(colony, a), cue = { cut: 'snip', bite: 'crumb', act: 'greet' }[what];
  g.helped = true; g.helpedOn = a.id;
  sound.press('tap'); if (cue) sound.play(cue);
  tank.hop(a.id); tank.ring(at.x, at.y, at.z, at.size * 0.7);
}
function shooOff(id) {
  const p = flies.at.get(id), left = shoo(play, id);
  sound.press('tap'); sound.play('shoo'); tank.ring(p.x, p.y, p.z, 1.6);
  if (left === 'all') { g.line = cheer(teacher, clock(), 'shooed', scene()); sound.play('delivered'); }
}
function drawBook() {
  $('sheet').replaceChildren(...IDS.map((id) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `tag sticker${play.found.has(id) ? ' got' : ''}`; b.style.setProperty('--icon', `var(--ui-find_${id})`);
    b.setAttribute('aria-label', LINES[`find${id[0].toUpperCase()}${id.slice(1)}`].text);
    b.onclick = () => { if (want(play, colony, id)) { g.wanted = performance.now(); g.missed = 9; sound.press('start'); leave(); return; } sound.press('tap'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }; 
    return b;
  }), $('shut'));
}
$('album').onclick = () => { sound.press('tap'); setMode('album'); };
$('shut').onclick = () => { sound.press('back'); leave(); };
$('book').onclick = (e) => { if (e.target === $('book')) $('shut').click(); }; 


function joinAt(x, y) {
  const spots = openPlaces(colony.modules).map(([c, r]) => ({ c, r, ...tank.onScreen(c * MODULE.w, -(r + 0.5) * MODULE.h) }));
  const p = pickNearest(spots, x, y, Math.max(60, (tank.onScreen(MODULE.w, 0).x - tank.onScreen(0, 0).x) * 0.62));
  if (!p) { sound.play('knock'); for (const s of spots.slice(0, 6)) tank.ring(s.c * MODULE.w, -(s.r + 0.5) * MODULE.h, 0, 6); return; } 
  if (!addModule(colony, p.c, p.r)) return;
  leave();
  went(joinedView(colony.home, lens(), { ...FRONT }, p.c, p.r), [p.c, p.r]);
  remember();
}
function rideWith(id) { sound.press('ride'); setMode('ride'); g.ride = id; }

$('dot').onclick = () => {
  const id = g.ride; if (g.mode !== 'ride' || !paintDot(colony, id)) return;
  const at = tank.find(id), p = at && tank.onScreen(at.x, at.y, at.z), b = boxOf($('dot')); sound.press('tap');
  if (p && !still.matches) { 
    const el = document.body.appendChild(document.createElement('i')), go = (x, y, k) => `translate(${x}px, ${y}px) scale(${k})`, x = b.x + b.width * 0.35, y = b.y + b.height * 0.65;
    el.className = 'paint'; el.style.setProperty('--dot', dotOf(colony, id)); el.setAttribute('aria-hidden', 'true');
    el.animate([{ transform: go(x, y, 0.7) }, { transform: go((x + p.x) / 2, Math.min(y, p.y) - 30, 1.2), offset: 0.5 }, { transform: go(p.x, p.y, 0.6) }], { duration: FLIES * 1000, easing: 'ease-in' }).onfinish = () => el.remove();
  }
  setTimeout(() => { const her = tank.find(id); sound.play('delivered'); tank.hop(id); if (her) { tank.ring(her.x, her.y, her.z, her.size * 0.7); heartsAt(tank.onScreen(her.x, her.y + 0.6, her.z), 3); } }, still.matches ? 0 : FLIES * 1000);
  g.line = cheer(teacher, clock(), 'mine', scene(), () => ({ ant: id })); remember();
};

$('mine').onclick = () => { const m = nextMine(colony, g.ride); if (m) { g.visited = true; rideWith(m.id); } };


const BESIDE = 3.6; 
const stay = () => { const her = tank.find(g.ride), room = her && roomAt(colony.home, colony.rooms, { zone: her.y < 0 ? 'nest' : 'arena', x: her.x, y: her.y }); if (her) fly(room ? (her.x + room.x) / 2 : her.x, her.y, Math.max(BESIDE, g.view.zoom)); };
function stepOff() {
  if (g.off || g.mode !== 'ride') return; 
  g.off = true; stay(); leave();
}
$('next').onclick = () => { const a = starAnt(colony, g.ride); if (a) { sound.press('ride'); g.ride = a.id; } };

const whole = () => { g.spin = 0; g.far = true; g.rest = null; g.near = null; g.view = wholeView(colony.home, lens(), ahead()); };

const rests = () => { whole(); if (isStrip(colony.home, lens())) { g.rest = colony.modules.find((m) => String(m) === String(g.tank)) ?? [0, 0]; g.view = resting(ahead()); } };
const resting = (v) => (g.rest ? moduleView(colony.home, lens(), v, ...g.rest) : wholeView(colony.home, lens(), v));
$('home').onclick = () => { sound.press('back'); if (g.mode === 'ride') { stepOff(); return; } if (onShow() || g.rest) g.calm = performance.now() + 20e3; whole(); if (DEEP.has(g.mode)) leave(); };
$('module').onclick = () => { sound.press('tap'); setMode('join'); };
$('menu').onclick = () => { sound.press('tap'); setMode('pause'); };
$('go').onclick = () => { sound.press('back'); leave(); };
$('tell').onclick = () => { sound.press('tap'); whole(); leave(); tellAgain(teacher, colony); }; 
$('pause').onclick = (e) => { if (e.target === $('pause')) $('go').click(); }; 
$('watch').onclick = () => { sound.press('tap'); setMode('watch'); };
$('start').onclick = () => { sound.press('start'); g.opened = performance.now(); setMode('home'); intoDish(); $('dish').querySelector('button')?.focus({ preventScroll: true }); };

function intoDish() {
  const star = $('star'), img = $('dish').querySelector('.queen img');
  if (!waitsForQueen(colony) || !img || still.matches) return;
  const a = boxOf(star), b = boxOf(img), slid = new DOMMatrix(getComputedStyle($('bar')).transform), fly = $('ghost').cloneNode(), px = (o, k) => `translate(${o.x + o.width / 2}px, ${o.y + o.height / 2}px) translate(-50%, -50%) scale(${k})`;
  if (!a.width || !b.width) return;
  b.x -= slid.e; b.y -= slid.f; 
  fly.removeAttribute('id'); fly.className = 'fly queen'; fly.hidden = false; fly.decoding = 'sync'; fly.src = leafArt.queen; document.body.append(fly); img.style.visibility = 'hidden'; star.style.visibility = 'hidden';
  const own = fly.offsetWidth || 150;
  fly.animate([{ transform: px(a, a.width / own) }, { transform: px(b, b.width / own) }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { fly.remove(); img.style.visibility = ''; };
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (DEEP.has(g.mode)) { sound.press('back'); leave(); } else if (g.mode === 'home') $('menu').click(); }
  const turn = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
  if (turn && (g.mode === 'home' || g.mode === 'ride')) { e.preventDefault(); g.view = turnView(colony.home, lens(), g.view, ...turn); }
  if (['+', '=', '-'].includes(e.key) && g.mode === 'home') zoomBy(e.key === '-' ? 0.8 : 1.25);
  if (e.key === 'f' && g.mode !== 'title') { const a = starAnt(colony, g.ride); if (a) rideWith(a.id); }
});



let inset = { left: 8, right: 8, top: 20, bottom: 118 }, framed = 0, signs = 0; 

const middle = () => tank.under((inset.left + innerWidth - inset.right) / 2, innerHeight / 2)?.x ?? tank.orbit?.x ?? 0;
function resize() {
  tank.resize(innerWidth, innerHeight, devicePixelRatio); clearOf();
}
function clearOf() {
  framed = colony.modules.length;
  
  const own = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  const bar = $('bar').offsetHeight || 110, band = own('--band'), beside = own('--beside'); 
  const sign = beside ? boxOf(document.querySelector('#title h1')) : null; signs = sign ? sign.x + sign.width : 0;
  inset = beside ? { left: $('twig').offsetLeft + beside, right: innerWidth - boxOf($('dish')).x + 8, top: 20, bottom: 16 } : { left: 8, right: 8, top: 20, bottom: bar + 6 + band };
  const top = $('top'), tag = parseFloat(getComputedStyle($('menu')).width);
  if (beside) { inset.over = top.offsetTop + tag; return; } 
  const row = { wide: top.offsetLeft + 4 * tag + 3 * own('--gap'), down: top.offsetTop + tag + 8 }; 
  inset.top = innerHeight > innerWidth ? row.down : freeTop(colony.home, tank.lens(inset), row); 
}
addEventListener('resize', resize);

function shot(t) {
  const { home } = colony, queen = queenAt(colony);
  if (g.mode === 'title' && waitsForQueen(colony)) return aside(lens(), closeShot(home, home.mouths[0].x, innerWidth > innerHeight ? 4.2 : 5.6, innerWidth > innerHeight ? 20 : 30, still.matches ? 0 : Math.sin(t * 0.12) * 0.3), signs / 2); 
  if (g.mode === 'title') return aside(lens(), closeShot(home, queen.x + 3 * queen.m, queen.y + 3.8, innerWidth > innerHeight ? 16 : 22,  still.matches ? 0 : Math.sin(t * 0.12) * 0.3), signs / 2);
  if (g.mode === 'ride') { const a = colony.ants.find((o) => o.id === g.ride), r = a && tank.ride(a, g.view.yaw, g.line?.close); if (r) return r; }
  if (g.mode === 'join') return joinShot(home, lens(), Math.round(g.view.yaw / (2 * Math.PI)) * 2 * Math.PI, g.slide, g.from);
  if (g.mode === 'watch') return watchShot(t);
  const show = g.line?.id === 'turn' && g.far && !still.matches && !g.fingers.size ? 0.35 * Math.sin(t * 1.6) : 0; 
  return { ...restShot(home, lens(), show ? { ...g.view, yaw: g.view.yaw + show } : g.view), with: onShow() ? g.lead?.follow?.()?.ant : undefined, seen: onShow() ? g.lead?.who : undefined };
}

function watchShot(t) {
  const { home } = colony, move = still.matches ? 0 : 1, turn = move ? Math.floor(g.shot / 24) % 4 : 0;
  if (turn === 1) {
    const now = colony.ants.find((a) => a.id === g.star), a = now && (now.carry || now.zone !== 'nest') ? now : starAnt(colony), r = a && (a.zone !== 'nest' || a.carry) && tank.ride(a, 0.2);
    if (r) { g.star = a.id; return r; }
  } else g.star = 0;
  if (turn === 3) { const r = home.room(colony.rooms[Math.floor(g.shot / 96) % colony.rooms.length]); return closeShot(home, r.x, r.y + 2.4, 20, Math.sin(t * 0.05) * 0.35); }
  const zoom = 1 + move * (0.04 + Math.sin(t * 0.03) * 0.04); 
  const wide = tank.lens({ left: 8, right: 8, top: 16, bottom: 16 }), all = wholeView(home, wide, FRONT);
  return restShot(home, wide, { x: all.x + move * Math.sin(t * 0.021) * 1.4, y: all.y + move * Math.sin(t * 0.017) * 0.8, zoom: all.zoom * zoom, yaw: move * Math.sin(t * 0.045) * 0.6, tilt: 0.12 });
}




const hourNow = () => hourWith(g.blind, realHour());
const realHour = () => { if (q.hour !== null) return q.hour; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const mine = () => ({ given: g.given, taught: taughtList(teacher), found: foundList(play) }); 
function remember() { if (!q.any && !g.leaving) keep(store, colony, mine(), Date.now()); }

function move(go) {
  if (q.any || g.leaving || !go()) return false;
  g.leaving = true; document.body.classList.add('leaving'); 
  setTimeout(() => location.reload(), still.matches ? 0 : 650);
  return true;
}
$('homes').onclick = () => { sound.press('tap'); g.moved = true; teacher.taught.add('homes'); move(() => nextHome(store, colony, mine(), Date.now())); };
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  sound.hidden(document.hidden);
  if (document.hidden) { remember(); hiddenAt = Date.now(); return; }
  if (g.mode === 'watch') awake(true);
  if (hiddenAt && Date.now() - hiddenAt > 60e3 && !q.any) location.reload(); 
});
addEventListener('pagehide', remember);
setInterval(remember, 15000);

function news({ ants, rooms }) { 
  if (!ants && !rooms) return;
  $('newsAnts').textContent = `+${ants}`; $('news').hidden = !ants;
  setTimeout(() => { $('news').hidden = true; }, 7000);
}

let last = 0, owed = 0, shown = {};
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016), t = ms / 1000;
  const was = last; last = ms;
  if (g.mode === 'pause' || g.mode === 'album') { talk(t, dt); tank.aim(shot(t), dt, 4.2); tank.draw(); g.frames++; return; } 
  tank.took((ms - was) / 1000);
  owed = Math.min(owed + dt * q.speed, 1.5);
  while (owed >= STEP) { tank.before(colony); step(colony); owed -= STEP; }
  for (const e of takeEvents(colony)) react(e);
  think(play, colony, dt, { mode: g.mode, down: g.fingers.size > 0 || !!g.drag || walking(), sees: (a) => !walking() && overAnt(a), shows: sees }); 
  if (sees({ flies: true })) sound.play('buzz'); 
  tank.rain(colony, dt); tank.sync(colony, owed / STEP, dt); flies.draw(play, tank, dt, still.matches);
  nightBranch.draw(colony, dt, still.matches, g.frames < 3); drops.draw(colony, dt, still.matches, tank); warmLamp.draw(colony, dt, still.matches, t, tank.cm()); fog.draw(colony, dt, still.matches, dark(hourNow()), Math.cos(g.view.yaw) > 0); trouble.draw(colony, dt, still.matches, t, tank.camera.quaternion); moths.draw(colony.home, dark(realHour()) - tank.red, dt, still.matches, tank); dots.draw(colony, tank, dt, still.matches, dark(hourNow()));
  goRound(dt);
  if (g.mode === 'watch') g.shot += dt;
  if (g.spin && !g.fingers.size) { g.view = { ...g.view, yaw: g.view.yaw + g.spin * dt }; g.spin *= Math.exp(-dt * 3); if (Math.abs(g.spin) < 0.02) g.spin = 0; }
  tank.aim(shot(t), dt, g.mode === 'ride' ? 3.2 : g.mode === 'watch' ? 0.7 : g.fingers.size ? 14 : onShow() ? 2 : 4.2); 
  if (tick(g.blind, dt)) { tank.cloth = cloth(g.blind); colony.hour = hourNow(); tank.daylight(colony.hour); } 
  if (Math.floor(t) !== shown.sec) { shown.sec = Math.floor(t); colony.hour = hourNow(); tank.daylight(colony.hour); air(); comeNear(); }
  controls();
  talk(t, dt);
  tank.draw();
  g.frames = (g.frames ?? 0) + 1;
}

const hearts = (leaf, many) => heartsAt(leaf && tank.onScreen(leaf.x, LEAVES[leaf.kind].size, leaf.y), many);
function heartsAt(p, many) {
  if (!p || p.z < 0 || p.x < 0 || p.x > innerWidth || p.y < 0 || p.y > innerHeight) return;
  for (let i = document.querySelectorAll('.heart').length, n = 0; i < 3 && n < (still.matches ? 1 : many); i++, n++) {
    const el = document.body.appendChild(document.createElement('i')), at = (x, y, k) => `translate(${p.x + x}px, ${p.y + y}px) scale(${k})`, side = [0, -26, 24][n];
    el.className = 'heart'; el.setAttribute('aria-hidden', 'true');
    el.animate(still.matches ? [{ transform: at(0, -14, 1), opacity: 1 }, { transform: at(0, -14, 1), opacity: 1, offset: 0.8 }, { transform: at(0, -14, 1), opacity: 0 }]
      : [{ transform: at(side * 0.3, 0, 0.3), opacity: 0 }, { transform: at(side, -22, 1.15), opacity: 1, offset: 0.2 }, { transform: at(side * 0.8, -48, 1), opacity: 1, offset: 0.7 }, { transform: at(side * 1.2, -78, 0.8), opacity: 0 }],
    { duration: 2200, delay: n * 260, easing: 'ease-out', fill: 'backwards' }).onfinish = () => el.remove();
  }
}

function ringBorn(e) {
  const r = colony.home.room(colony.ants.find((a) => a.id === e.id)?.room) ?? colony.home.rooms[0];
  tank.ring(e.x, r.y + gardenAt(r, e.x, e.z, roomFill(colony, r.id)) + 0.3, e.z, 1.2);
}
function react(e) {
  sound.event(e, heard(e));
  tell(teacher, e, performance.now() / 1000);
  if (e.type === 'love') hearts(colony.leaves.find((l) => l.id === e.id), 3);
  if (e.type === 'cut') { const l = colony.leaves.find((o) => o.id === colony.ants.find((a) => a.id === e.id)?.leaf); if (l?.loved && l.kind === colony.loves) hearts(l, 1); }
  if (e.type === 'born') {
    ringBorn(e);
    if (colony.ants.length === 1) sound.play('hatch'); 
    if (!g.dish.length) { g.dish = dishFor(g.given, 3, colony.loves); drawDish(); remember(); } 
  }
  if (e.type === 'hatch') ringBorn(e);
  if (e.type === 'carried') g.bears = true;
  if (e.type === 'rain') { if (onShow()) { whole(); g.show = null; } g.line = cheer(teacher, clock(), 'rain', scene()); } 
  if (e.type === 'shutting' || e.type === 'rainover') { 
    const m = holeInView(), at = { x: holeAt(m), y: -1.3, z: 0, size: 2.2 }, closing = e.type === 'shutting', done = () => !colony.rain || (closing ? closed(colony, m.id) || !raining(colony) : !crumbsIn(colony, m.id));
    const go = g.mode === 'home' && (g.far || onShow()) && !turnedAway(g.view.yaw) ? { x: at.x, y: -1.2, near: 1, wide: 11, until: done } : null;
    g.line = cheer(teacher, clock(), closing ? 'shut' : 'open', scene(), () => ({ at }), go);
    if (go) goSee(go);
  }
  if (e.type === 'sisters' || e.type === 'wings') { 
    const f = colony.flight, first = e.type === 'sisters', s = f.all[0], at = first ? { x: f.hole, y: 0, z: 0, size: 2.4 } : { ...onSister(colony, s), size: 2.4 };
    const go = first && g.mode === 'home' && (g.far || onShow()) && !turnedAway(g.view.yaw) ? { x: f.mid, y: 2.4, near: 1, wide: 22, until: () => !colony.flight } : null;
    g.line = cheer(teacher, clock(), first ? 'winged' : 'pick', scene(), () => (colony.flight?.chosen === null ? { at } : null), go);
    if (go) goSee(go);
  }
  if (e.type === 'away') g.line = cheer(teacher, clock(), 'bye', scene());
  if (e.type === 'flown' && e.chosen) move(() => foundHome(store, colony, mine(), Date.now(), (Date.now() % 1e6) + 1)); 
  if (e.type === 'plucked') tank.crumbs(e.x, e.y, 5, MOULD);
  if (e.type === 'rolls') tank.roll(e.x, e.y);
  if (e.type === 'freed') tank.crumbs(e.x, e.y, 3 + e.n * 2, [BIT.earth, BIT.dust]);
  if (e.type === 'mended' && e.helped) sound.play('delivered');
  if (e.type === 'room') { const r = colony.home.room(e.id); tank.ring(r.x, r.y + r.h / 2, 0, 4); }
  if (e.type === 'delivered') { const a = colony.ants.find((o) => o.id === e.id); if (a) tank.ring(a.x, a.y + 0.6, a.z, 0.9); }
}



const LIT = 2200, SOON = 20e3; 
function alongWithBaby() { 
  const since = performance.now() - g.warmed, a = g.bears && since > LIT && since < SOON && colony.ants.find((o) => o.load === 'baby');
  if (!a) return;
  const find = () => ({ ant: a.id }), go = g.mode === 'home' && (g.far || onShow()) && !turnedAway(g.view.yaw) ? { follow: find, near: 1.5 } : null;
  g.warmed = -1e9; g.line = cheer(teacher, clock(), 'baby', scene(), find, go);
  if (go) goSee(go);
}


const spot = (found) => (found?.ant ? tank.find(found.ant) : found?.queen ? queenSpot(colony) : found?.flies ? swarmSpot() : spotOf(colony, found));

const overAnt = (a) => [-4, 5.5].every((d) => { const p = tank.onScreen(a.x + d, 4, a.y); return p.z > 0 && p.x > 14 && p.x < innerWidth - 14 && p.y > 76 && p.y < innerHeight - inset.bottom; }); 
const swarmSpot = () => { const p = flies.at.get(buzzing(play)[0]?.id); return p ? { x: p.x, y: p.y, z: p.z, size: 1.4 * p.size } : null; };

function sees(found) {
  const at = spot(found), p = at && tank.onScreen(at.x, at.y, at.z);
  return !!p && p.z > 0 && p.x > inset.left + 4 && p.x < innerWidth - inset.right - 4 && p.y > 60 && p.y < innerHeight - inset.bottom;
}

const knows = () => g.helped || teacher.taught.has('help');
function scene() {
  const quiet = (performance.now() - g.touched) / 1000, led = onShow(), idle = isIdle(), near = !g.far && !led; 
  const home = g.mode === 'home', away = home && astray({ given: g.given, mode: g.mode, far: g.far, yaw: g.view.yaw });
  return { colony, led, mode: g.mode, ride: g.ride, given: g.given, care: rounds() ? {} : g.care, branch: g.dish.includes('branch') && !walking(), walk: invites(walk, colony) && !tank.redOn && nightOpens(teacher, clock()), speech: sound.speech(), touch: g.touched, near, turned: g.turned > 0.5, lost: lost(away && !led, quiet), quiet, whole: home && !away, afar: home && (g.far || led || idle),
    troubled: troubled(colony), trouble: () => ({ find: troubleFind, go: troubleView() }),
    own: ((near || (turnedAway(g.view.yaw) && !led)) && !idle) || performance.now() < g.calm || atHole() || walking(), hole: atHole(), down: g.fingers.size > 0 || !!g.drag, sees,
    ask: walking() ? walkAsk() : play.ask && { ...play.ask, find: () => leads(play, colony) }, red: tank.redOn, blind: !!shown.blind && !g.blind.down && !g.blind.k, blinded: g.blinded, flies: buzzing(play).length, helped: g.helped, homes: g.homes, moved: g.moved, mine: mineOf(colony).length, visited: g.visited, paints: canPaint(colony, g.ride) && knows(), helpable: atWork(colony.ants.find((o) => o.id === g.ride) ?? {}) };
}

const atHole = () => onShow() && !!g.lead?.until && !g.lead.until();

function onShow() { return !!g.show && g.view === g.show; }

function trashRoom() {
  const x = middle(), r = colony.rooms.map((id) => colony.home.room(id)).filter((o) => o.kind === 'waste').sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  return r ? { x: r.x, y: r.y + r.h * 0.4, z: 0, size: 3, wide: 2 * r.hw + 3 } : null;
}
const tidying = () => onShow() && g.tidying === g.show;

const alone = () => ({ far: g.far, quiet: (performance.now() - g.touched) / 1000, asked: teacher.last.whole * 1000 > g.touched });
const isIdle = () => g.mode === 'home' && !onShow() && !g.fingers.size && leftAlone(alone());


function lead(line, t, fresh) {
  tank.nest.clearing = (onShow() && g.show.clear) || rowOf(colony);
  if (g.mode !== 'home') return;
  const trash = line?.id === 'brush' && g.care.brush && trashRoom();
  if (onShow() && g.lead?.intro && !line?.go && !g.fingers.size) { whole(); g.show = null; } 
  if (line?.go) {
    g.showEnds = 0;
    if (fresh && (onShow() || isIdle() || (line.go.takes && !g.fingers.size) || (g.far && (!turnedAway(g.view.yaw) || line.go.sure)))) goSee(line.go);
  } else if (trash) { 
    g.showEnds = 0;
    if (g.tidied !== line.said && (g.far || onShow() || isIdle()) && !g.fingers.size && performance.now() - g.touched > HANDS_OFF * 1000) { g.tidied = line.said; goSee(trash); g.tidying = g.show; }
  } else if (onShow()) {
    if (atHole()) g.showEnds = 0; 
    g.showEnds ||= t + (g.lead?.follow ? LINGER : BETWEEN + 1); 
    if (t > g.showEnds && !g.fingers.size && performance.now() - g.touched > HANDS_OFF * 1000) { rests(); g.show = null; }
    else if (t > g.showEnds && shining()) { rests(); g.show = null; } 
  }
  const p = onShow() && g.lead?.follow && (!g.fingers.size || shining()) && spot(g.lead.follow()); 
  if (p) { g.view = g.show = showing(p, g.lead); if (g.lead.clear) g.show.clear = { x: p.x, wide: 9 };  g.near = tankOf(p); } 
}
const LINGER = 3; 
const showing = (p, go) => sightView(colony.home, lens(), ahead(), p.x, p.y, go.near, go.follow ? p.z : 0, go.wide), tankOf = (p) => moduleAt(colony.modules, { x: p.x, y: p.y, zone: 'nest' });
function goSee(go) {
  const p = go.follow ? spot(go.follow()) : go;
  if (!p) return;
  g.lead = go; g.show = showing(p, go); if (go.clear) g.show.clear = { x: p.x, wide: go.wide ?? 9 }; g.showEnds = 0; went(g.show, tankOf(p));
}
const controlOf = (name) => (name === 'branch' ? $('dish').querySelector('.branch') ?? $('dish') : name === 'dish' ? $('dish').querySelector('.leaf:not(.branch)') : $(name));
function talk(t, dt) {
  alongWithBaby();
  const line = g.line = look(teacher, t, scene()), found = line?.find(), at = spot(found);
  sheSays(walk, line?.id ?? null);
  if (line?.seek) { if (walking()) { if (g.sought !== walk.ask && line.seek === walk.ask) { g.sought = walk.ask; g.soughtAt = clock(); } } else spoken(play); }
  if (opened.news && !teacher.morning.length) { news(opened.news); opened.news = null; } 
  let to = null;
  if (at) to = tank.onScreen(at.x, at.y, at.z);
  else if (found?.control && controlOf(found.control)) {
    const b = boxOf(controlOf(found.control));
    if (b.width) to = { x: b.x + b.width / 2, y: b.y + b.height / 2, z: 1 };
  }
  
  
  if (line && to?.z > 0 && shown.mute !== line.said) {
    const p = pointing(boxOf($('twig')), to), there = ['home', 'dot', 'mine', ...(g.mode === 'home' ? ['mist', 'brush', 'warm', 'module'] : [])];
    if (there.some((id) => id !== found.control && !$(id).hidden && fingerOn(p, boxOf($(id))))) shown.mute = line.said;
  }
  if (line && shown.mute === line.said) to = null;
  lead(line, t, shown.said !== (line?.said ?? 0));
  if (shown.said !== (line?.said ?? 0)) { shown.said = line?.said ?? 0; sound.say(line?.id ?? null); }
  twig.show(line, to?.z > 0 ? to : null, dt, sound.speech());
  const asked = found?.control ?? ''; 
  if (shown.asked !== asked) { shown.asked = asked; for (const k of ['mist', 'brush', 'warm', 'module', 'home', 'blind', 'lamp', 'homes', 'dot', 'mine']) $(k).classList.toggle('asked', k === asked); }
  const ill = !at && g.given && troubled(colony) ? spot(troubleFind()) : null; 
  const round = at ?? ill ?? (line?.id === 'brush' && tidying() ? trashRoom() : null); 
  const beside = g.mode === 'ride' ? tank.whichOne(g.ride, found?.ant === g.ride) : null, marked = g.mode === 'home' ? round : beside;
  tank.mark(marked, marked?.size, dt); 
  const her = g.mode === 'ride' && g.helpedOn !== g.ride && t > g.beat && colony.ants.find((o) => o.id === g.ride), work = her && atWork(her) && tank.find(her.id);
  if (g.mode === 'home' && colony.flight?.ready && colony.flight.chosen === null && t > g.shimmer) { 
    const { all } = colony.flight, s = all[Math.floor(t / 1.1) % all.length]; g.shimmer = t + 1.1; if (s.phase === 'ready') tank.ring(s.x, 0.6, s.y, 2.2);
  }
  if (work && !beside) { g.beat = t + 1.8; tank.ring(work.x, work.y, work.z, work.size); } 
}
$('twig').onclick = () => {
  sound.press('tap'); const me = $('twig'); me.classList.remove('tickled'); void me.offsetWidth; me.classList.add('tickled');
  if (sound.speech() === 'on') return; if (teacher.intro && colony.founding) { again(teacher, performance.now() / 1000); return; } 
  const now = performance.now() / 1000, was = teacher.line?.said;
  if (more(teacher, now, scene())?.said === was) again(teacher, now);
};
$('say').onclick = () => { 
  if (g.line?.kind === 'intro') return; 
  const found = g.line?.find(), at = spot(found);
  sound.press('tap');
  if (sound.speech() !== 'on') again(teacher, performance.now() / 1000); 
  if (g.line?.seek && walking()) { g.soughtAt = -1e9; return; } 
  if (g.line?.seek && play.ask) { play.ask.shown = true; const way = spot(leads(play, colony)); if (way) fly(way.x, way.y, Math.max(3, g.view.zoom)); return; }
  if (found?.control) { const b = controlOf(found.control); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); b.addEventListener('animationend', () => b.classList.remove('no'), { once: true }); return; }
  if (g.mode !== 'home') return;
  if (found?.ant) rideWith(found.ant); else if (g.line?.go) goSee(g.line.go); else if (at) fly(at.x, at.y, 3);
};

const STRIP = 8000; 
function controls() { 
  branchInDish();
  g.care = oneCare(care(colony, g.care), g.care, g.given, taken(colony));
  const tools = offered(g.care, { sight: !!g.line?.go, shown: onShow() || rounds(), asked: rounds() ? '' : shown.asked, tidying: tidying() }); 
  const set = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
  set('waits', waitsForQueen(colony), (v) => document.body.classList.toggle('waits', v));
  const night = dark(hourNow()) > 0.5, top = signsFor({ given: g.given, delivered: colony.delivered, night, blind: g.blind.down || g.blind.k > 0, asked: g.asked ||= !!play.ask?.spoken || play.found.size > 0 });
  if (!night && tank.redOn) redLight(false); 
  set('homes', g.homes > 1, (v) => { $('homes').hidden = !v; });
  for (const k of ['blind', 'lamp', 'menu', 'watch', 'album']) set(k, top[k], (v) => { $(k).hidden = !v; });
  set('pulled', g.blind.down, (v) => { $('blind').setAttribute('aria-pressed', v); $('blind').setAttribute('aria-label', v ? 'Pull the blind up' : 'Pull the blind down'); });
  set('mist', tools.mist, (v) => { $('mist').hidden = !v; });
  set('brush', tools.brush, (v) => { $('brush').hidden = !v; });
  set('warm', tools.warm, (v) => { $('warm').hidden = !v; });
  set('module', tools.module, (v) => { $('module').hidden = !v; });
  const own = nextMine(colony, g.mode === 'ride' ? g.ride : 0), paints = g.mode === 'ride' && knows() && canPaint(colony, g.ride);
  set('dot', paints ? DOTS.find((d) => !mineOf(colony).some((m) => m.dot === d)) : '', (v) => { $('dot').hidden = !v; if (v) $('dot').style.setProperty('--dot', v); });
  set('mine', own && !(g.mode === 'ride' && own.id === g.ride) ? own.dot : '', (v) => { $('mine').hidden = !v; if (v) for (const k of ['mine', 'say']) $(k).style.setProperty('--dot', v); });
  if (g.far && !g.fingers.size) g.view = resting(g.view); 
  if (g.mode === 'home' && !g.fingers.size && homeward({ ...alone(), yaw: g.view.yaw })) rests();
  if (g.mode === 'home' && g.far && !g.rest && !g.fingers.size && !g.drag && !g.line  && !teacher.intro && performance.now() > Math.max(g.calm, g.touched + STRIP) && isStrip(colony.home, lens())) rests();
  if (!g.fingers.size && !g.drag) set('astray', astray({ given: g.given, mode: g.mode, far: g.far && !g.rest, yaw: g.view.yaw }), (v) => { $('home').hidden = !v; document.body.classList.toggle('astray', v); }); 
  const a = g.ride && colony.ants.find((o) => o.id === g.ride);
  
  const now = performance.now();
  if (g.whose !== g.ride || now - g.whyAt > 1400) set('job', a ? reasonOf(a) : '', (v) => {
    g.whyAt = now; g.whose = g.ride;
    const [text, mark] = WORDS[v] ?? ['', 'ant'];
    $('why').textContent = text; $('mark').style.setProperty('--icon', `var(--ui-${mark})`);
  });
}

document.body.dataset.mode = g.mode; colony.hour = hourNow();
document.body.classList.toggle('fed', g.given > 0);
drawDish(); resize();
if (q.tank) setMode('watch');
{ 
  const hint = $('hint'); let trip = null, way = '';
  $('star').src = leafArt.queen;
  setInterval(() => {
    const queen = waitsForQueen(colony), leaf = g.given || g.drag || g.mode !== 'home' || still.matches || (queen ? g.line?.id !== 'introPut' : teacher.intro) ? null : $('dish').querySelector('.leaf');
    if (!leaf) { trip?.cancel(); trip = null; way = ''; return; }
    const b = boxOf(leaf), keys = flight({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, tank.onScreen(queen ? 8 : FAR, 2), queen ? 0 : -24), now = JSON.stringify(keys);
    if (now === way) return;
    way = now; hint.src = queen ? leafArt.queen : leafArt.bramble; hint.className = queen ? 'queen' : '';
    if (trip) trip.effect.setKeyframes(keys); else trip = hint.animate(keys, { duration: 3200, delay: 1200, iterations: Infinity });
  }, 250);
}
requestAnimationFrame(frame);
globalThis.__antics = { colony, tank, g, q, sound, play, teacher, flies, drops, moths, warmLamp, trouble, fog, dots, walk }; 
