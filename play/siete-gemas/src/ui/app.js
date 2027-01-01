
import { newDuel } from '../rules/duel.js';
import { SET } from '../rules/cards.js';
import { newPurse, mendPurse, settleDuel, buyPack, openPack, readyDeck, rivalDeck, rivalAt, slackOf, given, arrives, turns, takeCard, ROAD, PACK, DRY } from '../rules/purse.js';
import { GUESTS } from '../rules/guests.js';
import { duelScreen } from './duel-screen.js';
import { make, place, sharp } from './card.js';
import * as FX from './fx.js';
import * as Sound from './sound.js';
import { voice } from './cues.js';
import { ready } from './ready.js';
import { calm as calmFinish, wear, bag } from './finish.js';
import { UI, BOSS, GUEST, NAME, WHO, LESSON, GUIDE } from './text.js';
import { newHelp, offerPack, learn } from './guide.js';
import { newTale, before, during, after, tell, chapters, untold, SCENES } from './story.js';
import { scene, SEAT } from './scene.js';
import { brand } from './brand.js';
import { line } from './line.js';
import { intro, fetchIntro } from './intro.js';
import { prize } from './prize.js';
import { seats } from './seats.js';
import { LORE } from './lore.js';

const $ = id => document.getElementById(id), stage = $('stage'), root = $('screen'), top = $('top'), KEY = 'siete-gemas-1', Q = new URLSearchParams(location.search);
let W = 390, H = 844, help = newHelp(), tale = newTale(), purse, duel = null, seat = null, tables = {}, redo = null, live = null;
const el = (cls, html = '', css = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; e.style.cssText = css; return e; };
const button = (t, css, fn, cls = '') => { const b = el('slab ' + cls, t, css, 'button'); b.onclick = fn; return b; }, slab = (...a) => { const b = button(...a); root.append(b); return b; };
const { say, sing } = Sound, wait = ms => new Promise(r => setTimeout(r, ms));

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.purse) { purse = mendPurse(d.purse); duel = d.duel; help = d.help || help; tale = d.tale || tale; tables = d.tables || tables; return; } } catch {  }
  purse = newPurse();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ purse, duel, help, tale, tables })); } catch {  } };
function fit(wide = false) { 
  const w = innerWidth, h = innerHeight, k = Math.min(w / 390, h / 640); H = Math.min(860, h / k); W = wide && w / h > 1.25 ? Math.min(1500, w / k) : 390;
  stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = `translateX(${-W / 2 * k}px) scale(${k})`; stage.style.top = (h - H * k) / 2 + 'px';
  FX.size(W, H, Math.min(3, (devicePixelRatio || 1) * k));
}
let visit = 0;
function clean() { visit++; live?.stop(); live = null; Sound.still(); root.innerHTML = ''; top.innerHTML = ''; stage.classList.remove('his'); if (W !== 390) fit(); }
function coins(css) { const c = el('coins', `<i class="coin"></i><span>${purse.coins}</span>`, css); root.append(c); return c; }


async function told(names) {
  const here = visit; for (const n of names) { tell(tale, n); save(); await scene(n, { top, H, slab: button, gone: () => here !== visit }); if (here !== visit) return false; }
  return true;
}

async function middle(score) {
  let changed = false; redo = () => { changed = true; };
  if (!await told(during(tale, duel.boss, score))) return;
  redo = fight; if (changed) fight();
}
async function fight() {
  if (purse.offer) return beaten(); const again = seat !== null, stop = seat ?? purse.stop, { boss, guest } = rivalAt(stop), old = again ? tables[stop] : duel, fresh = !old || old.phase === 'over';
  if (fresh && stop >= ROAD.length) return tableau(); 
  clean(); redo = () => {}; 
  if (fresh) { sing('duel', boss); if (!again && !await told(before(tale, boss, guest))) return; }
  redo = fight; const now = fresh ? Object.assign(newDuel({ seed: +Q.get('seed') || Date.now() % 2 ** 31, decks: [readyDeck(purse), rivalDeck(stop, Math.random, again)], first: stop === 0 && !again ? 0 : Math.random() < .5 ? 0 : 1, boss }), { guest, again }) : old;
  const keep = d => { if (!again) duel = d; else if (d) tables[stop] = d; else delete tables[stop]; }; keep(now);
  sing('duel', now.boss); live = duelScreen({ root, top, stage, H, state: now, slack: slackOf(now), likes: GUESTS[now.guest]?.likes, name: GUEST[now.guest] || BOSS[now.boss], save, help, leave: again ? tableau : title, between: again ? null : middle, done: async won => {
    redo = () => {}; keep(null); const got = settleDuel(purse, won, { guest: now.guest, lit: now.players[1].score, seat: again ? stop : null }); save();
    if (again || await told(after(tale, now.boss, won, now.guest))) purse.offer ? beaten() : result(won, got);
  } });
}
const begin = () => untold(tale) ? story(fight) : fight();

const onward = () => seat === null ? fight() : tableau();

function tableau() {
  clean(); sing('title'); redo = tableau; seat = null; root.append(el('veil', '', 'opacity:.75'), el('tag', UI.table, 'left:195px;top:24px;font-size:20px')); slab(UI.back, 'left:12px;top:10px;width:110px;height:50px', title); coins('right:16px;top:22px');
  seats({ root, H, purse, el, held: n => tables[n], sit: n => { say('start'); seat = n; begin(); } });
}

function road(y, from = 35, step = 40, comes = null, over = [0, 0]) {
  ROAD.forEach((b, i) => {
    const x = from + i * step, done = i < purse.stop, now = i === purse.stop;
    if (done && b) { root.append(el(`gem left ${b === comes ? 'comes' : ''}`, '', `--dx:${over[0] - x}px;--dy:${over[1] - y}px;left:${x}px;top:${y}px;background-image:url(${brand(`cost-${SEAT[b][0]}`)})`)); if (b !== comes) return; } 
    root.append(el(`gem ${now ? 'idle' : ''}`, `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="#110d07"/><circle cx="15" cy="15" r="12.5" fill="${b ? '#ffd76a' : '#a88238'}"/><circle cx="15" cy="15" r="9.5" fill="#110d07"/><circle cx="15" cy="15" r="8" fill="${done && !b ? '#1fc4bd' : now ? '#dffffa' : '#263036'}"/></svg>`, `left:${x}px;top:${y}px;${b ? 'scale:1.45' : ''}`));
  });
  const { boss, guest } = rivalAt(purse.stop), who = BOSS[boss] || GUEST[guest]; if (!who) return;
  const t = el('tag', who, `top:${y + 26}px`), at = from + purse.stop * step; root.append(t); const half = t.offsetWidth / 2, left = from - 21; t.style.left = Math.max(left + half, Math.min(left + step * 8 + 42 - half, at)) + 'px'; 
}
function title() {
  clean(); redo = title; seat = null; fit(true); sing('title');
  const wide = W > 390, x = wide ? W * .24 - 195 : 0, mid = wide ? W * .69 : 195, size = wide ? 1.42 : Math.min(1, H / 730), y = H * (wide ? .52 : .463), days = given(purse), open = days.length === 3;
  const news = arrives(purse), comes = document.body.classList.contains('calm') ? null : news, opens = open && comes; if (news) save(); 
  if (comes && days.length > 1) root.append(el(`days ${days.at(-2)} goes`, '<i></i><i></i><i></i>'));
  if (days.length) root.append(el(`days ${days.at(-1)} ${comes ? 'dawns' : ''}`, '<i></i><i></i><i></i>'));
  if (comes) say(`gem-${[3, 5, 7][days.length - 1]}`, { after: 1.5 });
  const h = el('name', 'Siete<br>Gemas', `left:${x}px;width:390px;top:${H * (wide ? .1 : .06)}px;${wide ? 'font-size:84px' : ''}`, 'h1'); root.append(h);
  [['knight', -99, -11], ['wolf', 99, 11], ...open && !opens ? [] : [['queen', 0, 0]]].forEach(([k, dx, r]) => { const top = k === 'queen', c = make(k, top); root.append(c); place(c, mid + dx * size * (wide ? 1.25 : 1), y + Math.abs(r), (top ? 178 : 146) * size, r, top ? 3 : 2); c.querySelector('.words').remove(); if (top && opens) { c.classList.add('parts'); setTimeout(() => c.remove(), 3400); } if (dx > 0) c.querySelector('.cost').remove(); });
  if (open) { 
    const a = el(`arch ${opens ? 'opens' : ''}`, '<i></i>', `left:${mid}px;top:${y}px;width:${196 * size}px;height:${268 * size}px`, 'button'); a.setAttribute('aria-label', WHO.beatriz); root.append(a);
    a.onclick = () => { const here = visit; scene('final', { top, H, slab: button, only: SCENES.final.length - 1, gone: () => here !== visit }); };
  }
  const quiet = Sound.speaker(el('slab', '', 'left:14px;top:12px;width:48px;height:48px;padding:0', 'button')); root.append(quiet);
  slab('?', 'left:14px;top:68px;width:48px;height:48px;padding:0;font-size:22px', lesson).setAttribute('aria-label', UI.rules);
  road(H * (wide ? .47 : .688), x + (wide ? 63 : 35), wide ? 33 : 40, comes, [mid, y]); coins('right:16px;top:22px');
  const met = purse.stop > 0, high = `height:74px;top:${H * (wide ? .6 : .755)}px`; slab(duel ? UI.resume : UI.play, `left:${x + (met ? 10 : 65)}px;width:${met ? 236 : 260}px;${high}${duel && met ? ';font-size:20px' : ''}`, () => { say('start'); begin(); }, 'big go').dataset.said = 1;
  if (met) slab(UI.table, `left:${x + 254}px;width:126px;padding:0;${high}`, tableau);
  if (untold(tale)) fetchIntro();
  const low = `height:58px;top:${H * (wide ? .78 : .89)}px;padding:0;white-space:nowrap;`;
  slab(UI.story, `left:${x + 10}px;width:130px;${low}`, () => chapters(tale, purse.stop).length > 1 ? tales() : story(title)); slab(UI.cards, `left:${x + 148}px;width:106px;${low}`, album); slab(purse.packs ? `${UI.packs} · ${purse.packs}` : UI.packs, `left:${x + 262}px;width:118px;${low}`, packs, purse.packs || purse.coins >= PACK ? 'go' : '');
}
function result(won, got) {
  say(won ? 'win' : 'loss'); say('coins', { after: won ? 1.6 : 1.9 }); clean(); sing('title'); redo = title; root.append(el('veil')); const h = el('', won ? UI.won : UI.lost, `top:${H * (H < 760 ? .09 : .16)}px;font-size:${won ? 48 : 44}px`, 'h1'); root.append(h);
  const c = make(won ? 'stag' : 'moth', won); root.append(c); place(c, 195, H * .43, Math.min(170, H * .22)); c.querySelector('.words').remove(); FX.play(won ? 'stag' : 'moth', c.pos, { gold: won, n: 3 });
  coins(`left:195px;translate:-50% 0;top:${H * .645}px;font-size:28px`).querySelector('span').textContent = `+${got.coins}`;
  if (got.pack || purse.packs) slab(UI.open, `left:65px;width:260px;height:70px;top:${H * .72}px`, packs, 'big go'); else if (purse.coins >= PACK) slab(UI.buy, `left:65px;width:260px;height:70px;top:${H * .72}px`, packs, 'go'); else slab(UI.next, `left:65px;width:260px;height:70px;top:${H * .72}px`, won ? onward : fight, 'go');
  slab(UI.back, `left:115px;width:160px;height:56px;top:${H * .85}px`, title);
}

function beaten(fresh = true) {
  const { coins: paid } = purse.offer; if (fresh) { say('win'); say('coins', { after: 1.6 }); } clean(); sing('title'); redo = () => beaten(false); const up = Math.round((H - 640) * .42);
  root.append(el('veil'), el('', UI.won, `top:${up + 18}px;font-size:44px`, 'h1')); coins(`left:195px;translate:-50% 0;top:${up + 66}px;font-size:22px`).querySelector('span').textContent = `+${paid}`;
  prize({ root, H, offer: purse.offer, el, slab, say, taken: i => { const got = takeCard(purse, i); save(); redo = title; return got; }, then: low => {
    const rich = purse.packs || purse.coins >= PACK; slab(UI.next, `left:65px;width:260px;height:66px;top:${low - 54}px`, onward, 'go'); slab(UI.back, `left:${rich ? 30 : 115}px;width:160px;height:54px;top:${low + 20}px`, title); if (rich) slab(UI.packs, `left:200px;width:160px;height:54px;top:${low + 20}px`, packs, 'go');
  } });
}
function packs() {
  clean(); sing('title'); redo = packs; root.append(el('veil', '', 'opacity:.75')); coins('right:16px;top:14px'); slab(UI.back, 'left:12px;top:10px;width:110px;height:50px', title);
  const P = Math.round(Math.min(290, H * .36)), where = `width:${P}px;height:${Math.round(P * 1.4615)}px;left:${(390 - P) / 2}px;top:${Math.round(H * .17)}px`, shine = p => wear(p, bag('assets/cards/queen.webp'), p);
  if (!purse.packs) {
    const p = el('pack idle', '<div class="body" style="clip-path:none"></div><div class="seal"></div>', where); root.append(p); shine(p);
    slab(`${UI.buy} · ${PACK} <i class="coin"></i>`, `left:45px;width:300px;height:70px;top:${H * .8}px`, () => { say('coins'); buyPack(purse); save(); packs(); }, purse.coins >= PACK ? 'go' : 'off'); return odds();
  }
  const p = el('pack idle', '<div class="body"></div><div class="lid"></div><div class="cut"></div><div class="seal"></div>', where); root.append(p); shine(p); odds();
  if (offerPack(help, 'pack')) { p.classList.add('told'); root.append(Sound.voiced(line(GUIDE.pack, `top:${Math.round(H * .17 + P * 1.4615) + 22}px`), 'guide-pack')); Sound.fetchLines(['guide-golden']); }
  let from = null, done = false; const cut = p.querySelector('.cut'), seal = p.querySelector('.seal'), lid = p.querySelector('.lid');
  const set = t => { cut.style.setProperty('--p', t * 100 + '%'); seal.style.left = -14 + t * (P - 16) + 'px'; lid.style.transform = `rotate(${t * 7}deg)`; };
  p.style.touchAction = 'none'; p.onpointerdown = e => { if (done) return; from = e.clientX; p.setPointerCapture(e.pointerId); p.classList.remove('idle'); };
  p.onpointermove = e => { if (from === null || done) return; const t = Math.max(0, Math.min(1, (e.clientX - from) / (P * .65 * stage.getBoundingClientRect().width / 390))); set(t); if (t >= 1) tear(); };
  p.onpointerup = () => { if (from !== null && !done) { from = null; set(0); p.classList.add('idle'); } };
  p.tabIndex = 0; p.setAttribute('role', 'button'); p.setAttribute('aria-label', UI.open); p.onkeydown = e => { if (e.key === 'Enter' && !done) tear(); };
  async function tear() {
    done = true; Sound.still(); learn(help, 'pack'); root.querySelector('.says')?.remove(); say('pack-tear'); sing('pack'); const got = openPack(purse); save(); set(1); lid.style.transition = 'transform .5s ease-in, opacity .5s'; lid.style.transform = 'translate(150px,-190px) rotate(50deg)'; lid.style.opacity = 0; seal.style.opacity = 0; cut.style.opacity = 0;
    FX.play('leaf', { x: 195, y: H * .28, w: 200, h: 60 }, { n: 1 }); await wait(450); reveal(got, p);
  }
  function odds() { root.append(el('count', UI.odds(purse.sure ? 1 : DRY - purse.dry), `left:195px;width:340px;white-space:normal;text-align:center;top:${H * .925}px`)); }
}
async function reveal(got, p) {
  root.querySelectorAll('.slab,.count').forEach(e => e.remove());
  const spots = [[105, .3], [285, .3], [105, .67], [285, .67]], W = Math.min(156, H * .2), cards = got.map(g => { const c = make(g.card, g.gold); c.classList.add('flip', 'turn'); root.append(c); place(c, 195, H * .45, 130); return c; });
  await wait(60); say('pack-out'); p.style.transition = 'transform .5s ease-in, opacity .5s'; p.style.transform = 'translateY(300px)'; p.style.opacity = 0;
  cards.forEach((c, i) => setTimeout(() => place(c, spots[i][0], H * spots[i][1] + 14, W), i * 110)); await wait(620); p.remove(); let left = got.length; const begun = new Set();
  cards.forEach((c, i) => {
    if (got[i].gold) c.classList.add('hum'); c.tabIndex = 0;
    const touch = () => { 
      if (!begun.has(i)) { turns(got, i, purse.opened).filter(k => !begun.has(k)).forEach((k, n) => { begun.add(k); setTimeout(() => turn(k), n * 420); }); return; }
      if (c.classList.contains('flip')) return;
      if (got[i].gold) { Sound.still(); learn(help, 'golden'); save(); c.classList.remove('told'); root.querySelector('.says')?.remove(); } look(got[i]);
    };
    c.onclick = touch; c.onkeydown = e => { if (e.key === 'Enter') touch(); };
  });
  async function turn(i) {
      const g = got[i], c = cards[i]; if (!c.isConnected) return; 
      if (g.gold) { say('flip-gold'); const v = el('veil', '', 'opacity:0;transition:opacity .4s;z-index:40'); root.append(v); v.getBoundingClientRect(); v.style.opacity = 1; place(c, 195, H * .45, 250, 0, 45); await wait(480); sharp(c); c.classList.remove('flip', 'hum'); await wait(260); say(voice(g.card)); await FX.play(g.card, c.pos, { gold: true }); await wait(700); v.style.opacity = 0; sharp(c, false); place(c, spots[i][0], H * spots[i][1] + 14, W); setTimeout(() => v.remove(), 400);
        if (offerPack(help, 'golden') && !root.querySelector('.says')) { c.classList.add('told'); root.append(Sound.voiced(line(GUIDE.golden, `top:${H * .3 + 14 - W * .725 - 74}px`), 'guide-golden')); } }
      else { say('flip'); c.classList.remove('flip'); await wait(200); say(voice(g.card)); FX.play(g.card, c.pos); await wait(200); }
      if (g.melted) { say('melt'); say('coins', { after: .5 }); } else if (g.first) say('new'); root.append(el('tag', g.melted ? `${UI.melted} +${g.melted}` : g.first ? UI.fresh : g.gold ? UI.golden : NAME[g.card], `left:${spots[i][0]}px;top:${H * spots[i][1] + 14 + W * .725 + 7}px;${g.first || g.gold || g.melted ? '' : 'color:#f6ecd2;'}font-size:${g.first || g.gold || g.melted ? 14 : 11}px`));
      if (!--left) slab(purse.packs ? UI.open : UI.save, `left:85px;width:220px;height:58px;top:${H * .905}px`, purse.packs ? packs : title, 'go');
  }
}
function look({ card, gold, tale }) { 
  const v = el(tale ? 'veil spread' : 'veil'), c = make(card, gold), wide = tale ? Math.min(300, (H - 176) / 1.45) : 300, down = Math.max(0, (H - 664) / 2); v.append(c); top.append(v); place(c, 195, tale ? 26 + down + wide * .725 : H * .45, wide); if (tale) v.append(el('lore', LORE[card], `top:${Math.round(44 + down + wide * 1.45)}px`, 'p')); sharp(c); say('look'); say(voice(card, gold), { after: .12 }); FX.play(card, c.pos, { gold, above: true }); v.onclick = () => { v.remove(); FX.stop(); Sound.hush(); };
}
function story(then) {
  clean(); sing('title'); redo = () => story(then); live = intro({ root, H, done: () => { tell(tale, 'intro'); save(); then(); } });
}

function tales() {
  clean(); sing('title'); redo = tales; root.append(el('veil')); slab(UI.back, 'left:12px;top:10px;width:110px;height:50px', title);
  const open = chapters(tale, purse.stop), step = Math.min(96, (H - 110) / 5);
  open.forEach(([name, scenes, who = 'alfonso'], i) => { root.append(el('', '', `position:absolute;left:24px;width:68px;height:68px;top:${90 + i * step}px;background:url(${brand(`cost-${SEAT[who][0]}`)}) 50%/contain no-repeat`)); slab(name, `left:104px;width:250px;height:68px;top:${90 + i * step}px`, scenes ? () => again(scenes) : () => story(tales), 'go'); });
}
async function again(names) {
  clean(); redo = () => {}; sing('duel', 'tide'); const here = visit;
  for (const n of names) { const left = await scene(n, { top, H, slab: button, gone: () => here !== visit }); if (here !== visit) return; if (left) break; }
  tales();
}
function lesson() {
  clean(); sing('title'); redo = lesson; root.append(el('veil')); slab(UI.back, 'left:12px;top:10px;width:110px;height:50px', title);
  const no = '#263036', foe = '#a35cff';
  const g = (x, y, r, c = '#1fc4bd') => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c79c48"/><circle cx="${x}" cy="${y}" r="${r - 2}" fill="#110d07"/><circle cx="${x}" cy="${y}" r="${r - 3.5}" fill="${c}"/>`;
  const c = (x, y, k = '#1fc4bd', r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-10" y="-14" width="20" height="28" rx="3" fill="#110d07" stroke="#d9b45c" stroke-width="2"/><rect x="-6" y="-10" width="12" height="13" fill="${k}"/></g>`;
  const s = (x, k = '#7a6a45', w = 34) => `<path d="M${x + 6} 8H${x + w - 6}L${x + w} 14V46L${x + w - 6} 52H${x + 6}L${x} 46V14z" fill="#0a0f12" stroke="${k}" stroke-width="2.5"/>`;
  const arrow = x => `<path transform="translate(${x} 30)" d="M-9-3H1V-8L10 0 1 8V3H-9z" fill="#dffffa"/>`;
  const PIC = {
    gem: [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * .898 - 1.57; return g(37 + Math.cos(a) * 21, 30 + Math.sin(a) * 21, 8, i < 5 ? undefined : no); }).join(''),
    play: g(12, 18, 8) + g(12, 41, 8) + arrow(34) + c(59, 30),
    move: c(12, 30, '#5fce4a') + arrow(33) + s(44, '#dffffa', 29) + c(58, 30, '#5fce4a', 14),
    take: s(3, '#35e0d2') + c(20, 30) + arrow(49) + g(66, 30, 8),
    fight: s(12, '#ffd76a', 50) + c(26, 32) + c(48, 28, foe) + '<path d="M29 20L45 40M45 20L29 40" stroke="#ff6a4a" stroke-width="4"/>',
    last: s(1, '#35e0d2', 24) + s(49, '#35e0d2', 24) + g(37, 30, 10, '#fff'),
    break: c(16, 30) + arrow(39) + '<path d="M58 18l-6 8 4 5-4 5 6 8zM62 18l8 8v11l-8 7-4-9 4-5-4-5z" fill="#1fc4bd"/>',
  };
  const step = Math.min(98, (H - 84) / LESSON.length);
  LESSON.forEach(([k, t], i) => root.append(el('lesson', `<svg viewBox="0 0 74 60">${PIC[k]}</svg><span>${t}</span>`, `top:${74 + i * step}px;height:${step}px`)));
}
function album() {
  clean(); sing('title'); redo = album; root.append(el('veil', '', 'opacity:.6')); const from = 68, s = el('scroll', '', `top:${from}px`), step = 178;  root.append(s); s.append(el('', '', `height:${84 - from + Math.ceil(SET.length / 3) * step + 20}px`));
  SET.forEach((k, i) => {
    const o = purse.cards[k], gold = o.gold > 0, c = make(k, gold), x = 74 + (i % 3) * 121, y = 84 - from + Math.floor(i / 3) * step + 76; s.append(c); place(c, x, y, 97); if (!o.normal && !gold) c.classList.add('tired');
    c.onclick = () => look({ card: k, gold, tale: o.normal > 0 || gold }); s.append(el('count', `${o.normal}/2 · <em>${o.gold}/2</em>`, `left:${x}px;top:${y + 80}px`));
  });
  slab(UI.back, 'left:12px;top:10px;width:110px;height:50px', title); coins('right:16px;top:22px');
}

load();
if (Q.has('new')) { purse = newPurse(); duel = null; help = newHelp(); tale = newTale(); tables = {}; } if (Q.get('help') === '0') help.on = false; for (const k of ['stop', 'coins', 'packs', 'sure']) if (Q.has(k)) { purse[k] = +Q.get(k); duel = null; } if (Q.has('stop') && !Q.has('comes')) arrives(purse);

const SPOTS = [['.card:not(.flip) .cost, .card:not(.flip) .might', .5, .84], ['.card.big:not(.flip) .words, .card.small:not(.tiny):not(.flip) h3', 0, 1], ['.slab, .tag, .count, .coins, h1', 0, 1]];
function spots() {
  const o = stage.getBoundingClientRect(), k = o.width / W, L = [];
  for (const [q, r, part] of SPOTS) for (const e of document.querySelectorAll(q)) { const b = e.getBoundingClientRect(); if (b.width > 0) L.push({ x: (b.x + b.width / 2 - o.x) / k, y: (b.y + b.height / 2 - o.y) / k, w: b.width / k * part, h: b.height / k * part, r: r ? b.width / k * part * r : 6 }); }
  return L;
}
FX.mount($('fx'), spots); { const less = matchMedia('(prefers-reduced-motion: reduce)'), obey = () => { FX.calm(less.matches); calmFinish(less.matches); document.body.classList.toggle('calm', less.matches); }; obey(); less.addEventListener('change', obey); } 
Sound.start(); 
addEventListener('click', e => { const b = e.target.closest?.('button.slab'); if (b && !b.dataset.said) say(b.textContent === UI.back || b.textContent === '‹' ? 'back' : 'button'); }, true);
fit(); let was = [innerWidth, innerHeight];
addEventListener('resize', () => { if (was[0] === innerWidth && Math.abs(was[1] - innerHeight) < 2) return; was = [innerWidth, innerHeight]; fit(); redo?.(); });
await ready(stage);
({ duel: fight, pack: packs, cards: album, table: tableau, rules: lesson, story: () => { clean(); sing('duel', 'tide'); return scene(Q.get('scene'), { top, H, slab: button }).then(title); }, won: () => result(true, { coins: 60, pack: true }) }[Q.get('go')] || (purse.offer ? () => beaten(false) : title))();
globalThis.game = { get duel() { return live?.state; }, get purse() { return purse; } };
