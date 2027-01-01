

import { act, legal, toAct, clone, at, might, costOf, unit } from '../rules/duel.js';
import { choose } from '../rules/rival.js';
import { CARDS, GOAL, MAX_GEMS, MAX_SWAP } from '../rules/cards.js';
import { make, place, sharp, box, CH, CW } from './card.js';
import * as FX from './fx.js';
import { say, hush, voiced, fetchLines, still, speaker } from './sound.js';
import * as Cue from './cues.js';
import { UI, GUIDE } from './text.js';
import * as Guide from './guide.js';
import { line } from './line.js';

const ME = 0, FOE = 1;
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const oct = (r, c = 15) => [...Array(8)].map((_, i) => `${(c + Math.cos(i * .785 + .39) * r).toFixed(1)},${(c + Math.sin(i * .785 + .39) * r).toFixed(1)}`).join(' ');
const GEM = { off: ['#20262b', '#333c42'], me: ['#12b3a8', '#a8fff4'], foe: ['#7a35e0', '#d3b3ff'], spent: ['#0d4a48', '#1a6a66'] };
export const gemSvg = k => `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="14.5" fill="#110d07"/><circle cx="15" cy="15" r="13" fill="#c79c48"/><circle cx="15" cy="15" r="10.5" fill="#110d07"/><polygon points="${oct(9.6)}" fill="${GEM[k][0]}"/><polygon points="${oct(5.4)}" fill="${GEM[k][1]}"/>${k === 'me' || k === 'foe' ? '<path d="M9 9L15 7L13 11z" fill="#fff"/>' : ''}</svg>`;
const MARK = {
  tide: '<path d="M4 26c6-14 18-16 22-6 2-6-4-10-8-8M4 34c8-5 14 5 22 0s10-3 14 0" />', clock: '<circle cx="22" cy="22" r="15"/><path d="M22 12v10l8 5M22 3v4M22 37v4M3 22h4M37 22h4"/>', hollow: '<path d="M6 32L10 12l7 9 5-13 5 13 7-9 4 20z"/><path d="M14 38h16"/>',
};

export function slots(H) { 
  const u = Math.max(0, H - 664), low = Math.max(0, 664 - H), handW = 94 + u * .15 - low * .58, w = 54 + Math.min(2, u * .02) - low * .08, h = w * CH / CW, top = 48 + u * .1;
  const baseH = 46 * CH / CW, row1 = top + baseH + 10 + u * .06 + h / 2, row2 = row1 + h + 12 + u * .05, base = row2 + h / 2 + 14 + u * .1 + h / 2, score = base + h / 2 + 24 + u * .06;
  return { w, h, foeBase: top + baseH / 2, row: [row2, row1], base, score, energy: score + 31, handW, hand: H - handW * .725 - 14, sx: [100, 290] };
}

export function duelScreen({ root, top, stage, H, state: s, slack = .3, likes = {}, name = '', dice = Math.random, save = () => {}, help = { on: false, seen: [] }, between = null, done, leave }) { 
  const S = slots(H), cards = new Map(), zone = {};
  let busy = true, sel = null, hurry = false, dead = false, halt = null, asked = null, swapping = [];
  root.innerHTML = ''; top.innerHTML = '';
  const hold = ms => new Promise(r => { const t0 = performance.now(), f = () => dead || !halt && (hurry || performance.now() - t0 >= ms) ? r() : setTimeout(f, 30); f(); });

  
  const shrineTop = S.row[1] - S.h / 2 - 7, shrineH = S.row[0] + S.h / 2 + 7 - shrineTop;
  const cut = (w, h, c = 16) => `M${c} 0H${w - c}L${w} ${c}V${h - c}L${w - c} ${h}H${c}L0 ${h - c}V${c}z`;
  for (const i of [0, 1]) {
    const z = zone[i] = el('shrine zone', `<svg viewBox="0 0 180 ${shrineH}"><path class="ring" d="${cut(180, shrineH)}"/><path class="line" d="M14 ${shrineH / 2}H166"/></svg>`);
    z.style.cssText = `left:${S.sx[i] - 90}px;top:${shrineTop}px;height:${shrineH}px`; root.append(z);
  }
  zone.base = el('base zone', `<svg viewBox="0 0 374 ${S.h + 10}"><path class="ring" d="${cut(374, S.h + 10, 12)}"/></svg>`);
  zone.base.style.cssText = `top:${S.base - S.h / 2 - 5}px;height:${S.h + 10}px`; root.append(zone.base);
  const gems = { [ME]: [], [FOE]: [] }, energy = [];
  for (let i = 0; i < GOAL; i++) { put(gems[FOE], 96 + i * 33, name ? 19 : 24, ''); put(gems[ME], 25 + i * 33, S.score, ''); }
  for (let i = 0; i < MAX_GEMS; i++) put(energy, 20 + i * 22.6, S.energy, 'small');
  function put(list, x, y, cls) { const g = el('gem ' + cls); g.style.left = x + 'px'; g.style.top = y + 'px'; root.append(g); list.push(g); }
  const paint = (g, k) => { if (g.k !== k) { g.k = k; g.innerHTML = gemSvg(k); } };
  const foeHand = el('hand2'); foeHand.style.cssText = 'right:10px;top:13px'; root.append(foeHand);
  const out = el('slab', '<svg viewBox="0 0 16 16" width="16" style="display:block;margin:auto"><path d="M3 2h3v12H3zM10 2h3v12h-3z" fill="#f2fbfb"/></svg>', 'button'); out.style.cssText = 'left:6px;top:4px;width:44px;height:44px;min-height:44px;padding:0'; out.setAttribute('aria-label', UI.pause); out.onclick = pause; root.append(out);
  const btn = el('slab', '', 'button'); btn.style.cssText = `right:8px;top:${S.score - 17}px;width:126px;height:66px`; root.append(btn);
  if (name) { const n = el('tag sits', name); n.style.cssText = 'left:195px;top:34px'; root.append(n); } 
  let mark = null;
  if (s.boss) { mark = el('mark', `<svg viewBox="0 0 44 44" fill="none" stroke="#110d07" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${MARK[s.boss]}</svg><svg viewBox="0 0 44 44" style="position:absolute;inset:0" fill="none" stroke="#ff7a86" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${MARK[s.boss]}</svg>`); mark.style.cssText = `left:195px;top:${S.foeBase}px`; root.append(mark); }

  
  const view = { zone: new Map(), hand: [], foe: 0 };
  const E = id => cards.get(id);
  function ensure(id, card, gold, owner) {
    let e = E(id);
    if (e && (e.dataset.card !== card || !!e.dataset.gold !== !!gold)) { e.remove(); e = null; }
    if (!e) {
      e = make(card, gold); e.uid = id; cards.set(id, e); root.append(e);
      place(e, owner === ME ? 372 : 340, owner === ME ? H - 60 : -40, 40); e.getBoundingClientRect();
    }
    e.owner = owner; e.classList.toggle('his', owner === FOE);
    return e;
  }
  function drop(id) { const e = E(id); if (!e) return; cards.delete(id); view.zone.delete(id); view.hand = view.hand.filter(h => h !== id); e.classList.add('gone'); setTimeout(() => e.remove(), 320); }
  function layout() {
    const n = view.hand.length, step = Math.min(66, (346 - S.handW) / Math.max(1, n - 1)); 
    view.hand.forEach((id, i) => { const e = E(id), k = i - (n - 1) / 2; if (!e || e.held) return; place(e, 195 + k * step, S.hand + Math.abs(k) ** 1.6 * 3, S.handW, k * Math.min(4, 14 / n), 20 + i); });
    for (const z of ['base', 0, 1]) for (const o of [ME, FOE]) {
      const list = [...view.zone].filter(([id, v]) => v === z && E(id)?.owner === o).map(([id]) => id), w = z === 'base' && o === FOE ? 46 : S.w;
      const gap = z === 'base' ? Math.min(w + 7, 300 / Math.max(1, list.length - 1)) : w + 3;
      list.forEach((id, i) => { const e = E(id); if (e.held) return; place(e, (z === 'base' ? 195 : S.sx[z]) + (i - (list.length - 1) / 2) * gap + (z === 'base' && o === FOE && mark ? (i < list.length / 2 ? -30 : 30) : 0), z === 'base' ? (o === ME ? S.base : S.foeBase) : S.row[o], w, 0, 5); });
    }
    foeHand.innerHTML = '<i></i>'.repeat(Math.min(8, view.foe));
  }
  function numbers() {
    for (const o of [ME, FOE]) gems[o].forEach((g, i) => paint(g, i < s.players[o].score ? (o === ME ? 'me' : 'foe') : 'off'));
    energy.forEach((g, i) => paint(g, i < s.players[ME].ready ? 'me' : i < s.players[ME].gems ? 'spent' : 'off'));
    s.shrines.forEach((h, i) => { zone[i].classList.toggle('me', h.owner === ME); zone[i].classList.toggle('foe', h.owner === FOE); });
    if (mark) mark.classList.toggle('near', s.boss === 'hollow' || (s.bossTurns + 1) % 3 === 0);
  }
  
  function price(e, n) { const t = e.querySelector('.cost'), own = CARDS[e.dataset.card].cost; t.querySelector('text').textContent = n; t.classList.toggle('less', n < own); t.classList.toggle('dear', n > own); }
  function sync() {
    const keep = new Set(), me = s.players[ME];
    view.zone = new Map(s.units.map(u => [u.id, u.at])); view.hand = me.hand.map(c => c.id); view.foe = s.players[FOE].hand.length;
    for (const u of s.units) {
      keep.add(u.id); const e = ensure(u.id, u.card, u.gold, u.owner), m = might(u), t = e.querySelector('.might');
      t.querySelector('text').textContent = m; t.classList.toggle('up', m > CARDS[u.card].might); t.classList.toggle('down', m < CARDS[u.card].might || u.damage > 0);
      e.classList.toggle('tired', !u.ready || !!u.asleep);
    }
    for (const c of me.hand) { keep.add(c.id); const e = ensure(c.id, c.card, c.gold, ME); price(e, costOf(s, ME, c)); e.classList.remove('tired'); }
    for (const id of [...cards.keys()]) if (!keep.has(id)) drop(id);
    numbers(); layout();
  }

  
  const fx = (name, b, o = {}) => { FX.play(name, b, o); return hold(FX.time(name, o)); }; 
  const side = who => ({ x: 195, y: who === ME ? S.base : S.foeBase, w: S.w, h: S.h }), hand = who => who === ME ? { x: 195, y: S.hand - 30 } : { x: 330, y: 22 };
  
  function deed(v, i, events) {
    const who = E(v.id)?.owner, B = id => id != null && E(id) ? [box(E(id))] : [], after = events.slice(i + 1), hits = after.filter(x => x.type === 'hit'), u = unit(s, v.id);
    switch (v.card) {
      case 'wolf': return { to: hits.flatMap(x => B(x.id)) };
      case 'stag': return { n: u ? u.plus : 1, to: after[0]?.type === 'grow' ? B(after[0].id) : [] };
      case 'jelly': return { to: [-1, 1].map(k => ({ ...side(who), x: 195 + k * (S.w / 2 + 4) })) };
      case 'knight': return { n: v.n, to: B(v.target) };
      case 'moth': return { to: v.gold ? side(who) : hand(who) };
      case 'bell': { const k = after.findIndex(x => x.type !== 'draw'); return { n: k < 0 ? after.length : k, to: hand(who) }; }
      case 'bolt': { const next = hits.find(x => x.id !== v.target); return { to: [...B(v.target), ...B(next?.id)], n: next?.n }; }
      case 'eclipse': return { to: [middle(v.target), ...(v.gold ? s.units.filter(x => x.at === v.target && x.owner === who && E(x.id)).map(x => follow(E(x.id))) : [])] };
      case 'ferry': return { n: who === FOE && v.back != null ? 1 : 0, to: [hand(who), ...(v.gold && who === ME ? [0, 1].map(k => energy[s.players[ME].ready - 1 - k]).filter(Boolean).map(spot) : [])] };
      case 'thread': return { to: E(v.target) ? [follow(E(v.target)), side(who)] : [] };
      case 'rose': { const k = after.find(x => x.type === 'set')?.n, g = who === ME && energy[s.players[ME].gems - 1]; return { n: k, to: [...B(v.target), g ? spot(g) : hand(who)] }; }
      default: return { to: B(v.target) };
    }
  }
  const spot = g => ({ x: parseFloat(g.style.left), y: parseFloat(g.style.top) });
  
  function along(v) {
    const when = { thread: .62, rose: .5, basilisk: .62 }[v.card]; if (!when || v.target == null) return;
    setTimeout(() => { if (dead || !E(v.target)) return; if (v.card === 'thread') { view.zone.set(v.target, 'base'); layout(); } else E(v.target).classList.add('apart'); }, FX.time(v.card, { gold: v.gold }) / .72 * when);
  }
  
  const riddle = (e, at) => at !== 'base' && e?.dataset.card === 'sphinx' ? (say(Cue.rule(e.dataset.card, !!e.dataset.gold)), fx('sphinx', follow(e), { to: hand(e.owner === ME ? FOE : ME), gold: !!e.dataset.gold })) : null;
  
  const follow = e => { const at = () => { const r = e.getBoundingClientRect(), S = stage.getBoundingClientRect(), k = S.width / 390; return [(r.x + r.width / 2 - S.x) / k, (r.y + r.height / 2 - S.y) / k]; }; return { w: e.pos.w, h: e.pos.h, get x() { return at()[0]; }, get y() { return at()[1]; } }; };
  const middle = z => ({ x: S.sx[z], y: (S.row[0] + S.row[1]) / 2, w: 120, h: shrineH });
  const float = (b, t) => { const n = el('num', t); n.style.left = b.x + 'px'; n.style.top = b.y + 'px'; top.append(n); setTimeout(() => n.remove(), 850); };
  const flick = (e, c, ms = 450) => { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); };
  const who = v => E(v.id)?.owner;
  async function show(events) {
    let from = null;
    for (let i = 0; i < events.length && !dead; i++) {
      const v = events[i], e = v.id !== undefined ? E(v.id) : null;
      switch (v.type) {
        case 'turn': say(Cue.turn(v.who === ME)); stage.classList.toggle('his', v.who === FOE); for (const c of cards.values()) if (c.salt && c.owner === v.who && !--c.salt) say('giant-wake'), FX.play('giant', follow(c), { n: 1, gold: !!c.dataset.gold }); await hold(420); break;
        case 'set': for (let k = 0; v.who === ME && k < v.n; k++) { const g = energy[s.players[ME].gems - v.n + k]; if (g) { say('energy'); paint(g, 'me'); flick(g, 'pop', 500); await hold(110); } } break;
        case 'draw': say('card-draw', { soft: v.who === ME ? 1 : .5 }); if (v.who === ME) { ensure(v.id, v.card, v.gold, ME); if (!view.hand.includes(v.id)) view.hand.push(v.id); } else view.foe++; layout(); await hold(190); break;
        case 'play': {
          view.hand = view.hand.filter(h => h !== v.id); if (v.who === FOE) view.foe--;
          const c = ensure(v.id, v.card, v.gold, v.who); c.held = true; price(c, v.cost);
          if (v.who === FOE) { say('look'); place(c, 195, H * .45, 190, 0, 50); layout(); await hold(1250); }
          else if (CARDS[v.card].type !== 'unit') { place(c, 195, CARDS[v.card].target?.startsWith('own') && v.card !== 'root' ? H - 112 : S.base + 20, 130, 0, 50); layout(); await hold(240); } 
          c.held = false; break;
        }
        case 'arrive': { const c = ensure(v.id, v.card, e?.dataset.gold, v.who); view.zone.set(v.id, v.at); layout(); await hold(260); say(Cue.arrive(v.card, !!c.dataset.gold)); FX.play(v.card === 'bud' ? 'bud' : 'land', follow(c), { of: v.card, n: CARDS[v.card].might }); if (v.card === 'wolf') await fx('wolf', box(c), { gold: !!c.dataset.gold }); await riddle(c, v.at); break; }
        case 'move': from = view.zone.get(v.units[0]); for (const id of v.units) view.zone.set(id, v.to); say('card-move'); layout(); await hold(380); for (const id of v.units) await riddle(E(id), v.to); break;
        case 'home': { view.zone.set(v.id, 'base'); say('card-move', { soft: .7 }); layout(); await hold(330); break; }
        case 'rule': {
          const t = v.target != null && E(v.target) ? box(E(v.target)) : null, two = v.card === 'weaver' ? [e, E(v.target)] : []; let ends;
          if (two[0] && two[1]) { const was = view.zone.get(v.target); view.zone.set(v.target, from); layout(); ends = two.map(box); view.zone.set(v.target, was); layout(); } 
          for (const c of two) c?.classList.add('apart');
          const own = e ? box(e) : v.card === 'basilisk' && t; 
          if (own) { say(Cue.rule(v.card, v.gold)); along(v); await fx(v.card, own, { ...deed(v, i, events), gold: v.gold, ends }); }
          if (two.length) { view.zone.set(v.target, from); layout(); void stage.offsetWidth; for (const c of two) c?.classList.remove('apart'); await hold(250); }
          if (v.n && t) float(t, '−' + v.n);
          if (CARDS[v.card].type !== 'unit') drop(v.id);
          if (v.back != null) { 
            const c = s.players[who(v)].hand.find(c => c.id === v.back);
            say('card-draw'); if (who(v) === FOE) view.foe++; else if (c) { const e = ensure(c.id, c.card, c.gold, ME), a = hand(ME); e.style.transition = 'none'; place(e, a.x, a.y, 34); void e.offsetWidth; e.style.transition = ''; price(e, costOf(s, ME, c)); view.hand.push(c.id); } layout(); await hold(260);
          }
          break;
        }
        case 'hit': if (e) { say('hit'); float(box(e), v.n); flick(e, 'hurt', 300); await hold(280); } break;
        case 'grow': say('grow'); if (e) float(box(e), '+1'); break;
        case 'showdown': say('showdown'); flick(zone[v.shrine], 'turning', 600); await hold(420); break;
        case 'strike': say('strike', { after: .14 }); for (const [id] of view.zone) if (view.zone.get(id) === v.shrine) flick(E(id), E(id).owner === ME ? 'lunge-up' : 'lunge-down'); await hold(190); for (const [id, n] of v.hits) if (E(id)) { float(box(E(id)), n); flick(E(id), 'hurt', 300); } await hold(520);
          for (const [id, z] of view.zone) if (z === v.shrine && E(id)?.dataset.card === 'giant' && unit(s, id)) { E(id).salt = 2; say('giant-rest', { after: .3 }); FX.play('giant', follow(E(id)), { gold: !!E(id).dataset.gold }); } 
          break;
        case 'fall': { const r = events[i + 1]; if (e && r?.type === 'rule' && r.id === v.id) { e.classList.add('apart'); say(Cue.rule(r.card, r.gold)); along(r); await fx(r.card, box(e), { ...deed(r, i + 1, events), gold: r.gold }); i++; } else if (e) say(Cue.fall(v.card)); drop(v.id); layout(); await hold(260); break; }
        case 'take': say(Cue.take(v.who === ME)); zone[v.shrine].classList.remove('me', 'foe'); zone[v.shrine].classList.add(v.who === ME ? 'me' : 'foe'); flick(zone[v.shrine], 'turning', 600); await hold(320); break;
        case 'gem': { const g = gems[v.who][v.score - 1]; if (v.shrine !== null) await beam(middle(v.shrine), g, v.who); say(Cue.gem(v.who === ME, v.score)); paint(g, v.who === ME ? 'me' : 'foe'); flick(g, 'pop', 500); await hold(420); break; }
        case 'notyet': say('notyet'); flick(gems[v.who][GOAL - 1], 'pop', 500); await hold(500); break;
        case 'break': say('energy-break', { soft: v.who === ME ? 1 : .6 }); if (v.who === ME) for (let k = 0; k < v.n; k++) flick(energy[s.players[ME].gems + k], 'fall', 620); await hold(450); break;
        case 'boss': say(Cue.boss(v.boss)); flick(mark, 'near', 900); if (v.boss === 'tide') await fx('queen', { x: 195, y: H + 20, w: 200, h: 100 }, { to: { x: 195, y: shrineTop + shrineH / 2, w: 300, h: shrineH } }); if (v.boss === 'clock') { for (const [id, z] of view.zone) if (z !== 'base') view.zone.set(id, 1 - z); flick(zone[0], 'turning', 600); flick(zone[1], 'turning', 600); layout(); await hold(700); } if (e) float(box(e), '+1'); break;
      }
    }
    if (!dead) sync();
  }
  function beam(b, g, who) { 
    const d = el('gem'); d.innerHTML = gemSvg(who === ME ? 'me' : 'foe'); d.style.cssText = `left:${b.x}px;top:${b.y}px;transition:left .36s ease-in,top .36s ease-in;z-index:75`; top.append(d); d.getBoundingClientRect();
    d.style.left = g.style.left; d.style.top = g.style.top; return hold(360).then(() => d.remove());
  }

  
  const all = () => busy || toAct(s) !== ME ? [] : legal(s);
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  function options() {
    if (!sel) return [];
    if (sel.card) return all().filter(a => (a.type === 'play' || a.type === 'lay') && a.card === sel.card && (sel.to === undefined || a.to === sel.to));
    return all().filter(a => a.type === 'move' && same(a.units, sel.units));
  }
  function light() {
    const L = all(), O = options(), d = sel?.card && CARDS[E(sel.card).dataset.card];
    for (const e of cards.values()) e.classList.remove('lit', 'chosen', 'crack', 'dim');
    for (const z of Object.values(zone)) z.classList.remove('on');
    if (s.phase === 'swap' && !busy) for (const id of swapping) E(id)?.classList.add('dim');
    if (!sel) {
      for (const a of L) { if (a.type === 'play' || a.type === 'lay') E(a.card)?.classList.add('lit'); if (a.type === 'move') for (const id of a.units) E(id)?.classList.add('lit'); }
    } else {
      for (const id of sel.units || []) E(id).classList.add('chosen');
      for (const a of O) {
        if (a.type === 'move') { if (a.swap != null) E(a.swap).classList.add('lit'); else { zone[a.to].classList.add('on'); forecast(a); } }
        else if (d.type === 'unit' && sel.to === undefined) zone[a.to].classList.add('on');
        else if (d.target === 'shrine') zone[a.target].classList.add('on');
        else if (a.target != null) E(a.target)?.classList.add('lit');
      }
      if (sel.units) for (const a of L) if (a.type === 'move' && a.units.length === sel.units.length + 1 && sel.units.every(i => a.units.includes(i))) for (const id of a.units) if (!sel.units.includes(id)) E(id).classList.add('lit');
    }
    button(); guide(L);
  }
  
  if (help.on) fetchLines(Guide.DUEL.filter(k => !help.seen.includes(k)).map(k => `guide-${k}`));
  let word = null; const spoken = new Set(); 
  function guide(L) {
    const o = L.length ? Guide.offer(help, s, L) : null; for (const e of root.querySelectorAll('.told')) e.classList.remove('told');
    root.classList.toggle('guided', !!o && o.step !== 'done'); root.classList.toggle('pick', !!o?.cards.some(id => view.hand.includes(id))); if (word && (o?.step !== word.step || sel?.card)) { if (o?.step !== word.step) still(); word.remove(); word = null; } if (!o) return still(); 
    for (const id of o.cards) E(id)?.classList.add('told'); for (const z of o.zones) zone[z].classList.add('told');
    if (o.button) btn.classList.add('told'); if (o.energy) energy.slice(0, s.players[ME].gems).forEach(g => g.classList.add('told')); if (o.last) gems[ME][GOAL - 1].classList.add('told');
    if (!word && !sel?.card) { root.append(word = line(GUIDE[o.step], `bottom:${H - S.hand + S.handW * CH / CW / 2 + 7}px`)); word.step = o.step; if (!spoken.has(o.step)) { spoken.add(o.step); voiced(word, `guide-${o.step}`); } } 
  }
  function forecast(a) { 
    if (a.to === 'base' || !at(s, a.to, FOE).length) return;
    const c = clone(s); act(c, a); while (c.phase === 'showdown') act(c, { type: 'pass' });
    for (const u of [...at(s, a.to), ...a.units.map(id => unit(s, id))]) if (!unit(c, u.id) || (unit(c, u.id).ash && !u.ash)) E(u.id)?.classList.add('crack');
  }
  function button() {
    const mine = !busy && toAct(s) === ME; let t = UI.rival, on = false;
    if (mine) { on = true; t = s.phase === 'swap' ? (swapping.length ? `${UI.swap} ${swapping.length}` : UI.keep) : s.phase === 'showdown' ? UI.pass : s.phase === 'choose' ? UI.lay : UI.end; }
    btn.textContent = t; btn.classList.toggle('off', !on || s.phase === 'choose');
    btn.classList.toggle('go', mine && s.phase !== 'choose' && all().every(a => ['end', 'pass', 'swap'].includes(a.type)));
    btn.style.visibility = sel?.card ? 'hidden' : '';
  }
  btn.onclick = () => { if (busy || toAct(s) !== ME || s.phase === 'choose') return; clear(); const a = s.phase === 'swap' ? { type: 'swap', cards: swapping } : { type: s.phase === 'showdown' ? 'pass' : 'end' }; swapping = []; go(a); };
  function clear() { if (sel?.card && E(sel.card)) E(sel.card).held = false; sel = null; layout(); light(); }
  function hold1(id) { clear(); say('look'); sel = { card: id }; const e = E(id); e.held = true; place(e, 195, H - 151, 200, 0, 55); light(); }
  function tryPlay(z, target) { 
    const O = options(); if (!O.length) return false;
    if (sel.units) { const a = O.find(a => a.swap != null && a.swap === target) || O.find(a => a.swap == null && a.to === z); if (!a) return false; go(a); return true; }
    const d = CARDS[E(sel.card).dataset.card];
    if (d.type === 'unit') {
      if (sel.to === undefined) {
        const P = O.filter(a => a.to === z); if (!P.length) return false;
        if (P.length === 1) { go(P[0]); return true; }
        sel.to = z; const e = E(sel.card); place(e, 330, H - 84, 100, 5, 55); light(); return true;
      }
      const a = O.find(a => a.target === target); if (!a) return false; go(a); return true;
    }
    const a = O.find(a => a.target === (d.target === 'shrine' ? z : target)); if (!a) return false; go(a); return true;
  }
  const point = ev => { const r = stage.getBoundingClientRect(), k = r.width / 390; return { x: (ev.clientX - r.left) / k, y: (ev.clientY - r.top) / k }; };
  const inside = (p, e, m = 0) => { const b = e.pos; return Math.abs(p.x - b.x) <= b.w / 2 + m && Math.abs(p.y - b.y) <= b.h / 2 + m; };
  function find(p) { 
    const c = [...cards.values()].filter(e => inside(p, e, 2)).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
    let z = null; if (p.y > shrineTop - 4 && p.y < shrineTop + shrineH + 4) z = p.x < 195 ? 0 : 1; else if (Math.abs(p.y - S.base) < S.h / 2 + 9) z = 'base';
    return { c, z };
  }
  let press = null;
  const rest = () => stage.querySelectorAll('.nears').forEach(e => e.classList.remove('nears')); 
  function down(ev) {
    if (ev.target.closest('button')) return;
    if (halt) return; if (asked) { closeLook(); return; }
    const p = point(ev), { c } = find(p); hurry = busy;
    press = { p, c, id: ev.pointerId, t: setTimeout(() => { rest(); if (press && !press.drag && c && !c.held) { look(c); press = null; } }, 380) }; if (c && !c.held) c.classList.add('nears');
  }
  function moved(ev) {
    if (!press || ev.pointerId !== press.id) return; const p = point(ev);
    if (!press.drag && Math.hypot(p.x - press.p.x, p.y - press.p.y) > 9) {
      clearTimeout(press.t); rest(); const id = press.c?.uid, L = all();
      if (id === undefined) { press = null; return; }
      const canCard = L.some(a => (a.type === 'play' || a.type === 'lay') && a.card === id), canUnit = L.some(a => a.type === 'move' && a.units.includes(id));
      if (!canCard && !canUnit) { press = null; return; }
      if (canCard) { if (sel?.card !== id || sel.to !== undefined) { clear(); sel = { card: id }; } } else if (!sel?.units?.includes(id)) { clear(); sel = { units: [id] }; }
      press.drag = press.c; press.c.held = true; press.c.classList.add('drag'); light();
    }
    if (press?.drag) place(press.drag, p.x, p.y - 34, 96, 0, 58);
  }
  function up(ev) {
    if (!press || ev.pointerId !== press.id) return; clearTimeout(press.t); rest();
    const { drag, c: started } = press, p = point(ev); press = null;
    if (drag) {
      drag.classList.remove('drag'); drag.held = false; drag.pos = { x: -999, y: -999, w: 0, h: 0 };
      const { c, z } = find(p); if (s.phase === 'choose' && sel?.card) { go({ type: 'lay', card: sel.card }); return; }
      if (!tryPlay(z, c?.uid)) { const f = find({ x: p.x, y: p.y - 34 }); if (!tryPlay(f.z, f.c?.uid)) { say(z !== null ? 'no' : 'card-move'); clear(); } }
      return;
    }
    if (busy) return;
    const { c, z } = find(p); if (c !== started && started) return;
    if (toAct(s) !== ME) return;
    if (s.phase === 'swap') { if (c && view.hand.includes(c.uid)) { swapping = (say('button'), swapping.includes(c.uid)) ? swapping.filter(i => i !== c.uid) : [...swapping, c.uid].slice(-MAX_SWAP); light(); } return; }
    if (sel?.card) { 
      if (c?.uid === sel.card) { const O = options(); if (O.length === 1) go(O[0]); else if (O.some(a => a.to === 'base' && a.target == null) && CARDS[c.dataset.card].type === 'unit') tryPlay('base'); else clear(); return; }
      if (!tryPlay(z, c?.uid)) { say(z !== null ? 'no' : 'card-move'); clear(); } return;
    }
    if (c && view.hand.includes(c.uid)) { hold1(c.uid); return; }
    if (sel?.units && tryPlay(z, c?.uid)) return;
    const mine = c && all().some(a => a.type === 'move' && a.units.includes(c.uid));
    if (mine) {
      const u = sel?.units || [], next = u.includes(c.uid) ? u.filter(i => i !== c.uid) : [...u, c.uid]; say('button');
      sel = next.length ? { units: all().some(a => a.type === 'move' && same(a.units, next)) ? next : [c.uid] } : null; light(); return;
    }
    if (c) look(c); else clear();
  }
  function look(e) { say('look'); asked = el('veil'); const c = make(e.dataset.card, !!e.dataset.gold); asked.append(c); place(c, 195, H * .44, 290); sharp(c); c.querySelector('.might text')?.replaceChildren(e.querySelector('.might text').textContent); top.append(asked); if (e.dataset.gold) FX.play('leaf', c.pos, { above: true }); }
  function closeLook() { asked.remove(); asked = null; FX.stop(); }
  const on = [['pointerdown', down], ['pointermove', moved], ['pointerup', up], ['pointercancel', () => { if (press) { clearTimeout(press.t); rest(); press.drag?.classList.remove('drag'); press = null; clear(); } }]];
  for (const [k, f] of on) stage.addEventListener(k, f);
  
  function pause() {
    if (halt || dead) return; if (asked) closeLook(); clear(); still(); halt = el('veil'); const p = el('plate', `<h2>${UI.pause}</h2>`); p.style.top = H * .46 - 165 + 'px'; halt.append(p); top.append(halt);
    for (const [t, cls, f] of [[UI.stay, 'big go', resume], [UI.leave, '', () => { stop(); leave(); }]]) { const b = el('slab ' + cls, t, 'button'); b.onclick = f; p.append(b); }
    const g = el('slab help', '', 'button'), name = () => { g.textContent = help.on ? UI.guideOff : UI.guideOn; }; name(); p.querySelector('.big').after(g); p.append(speaker(el('slab sound', '', 'button')));
    g.onclick = () => { Guide.flip(help); spoken.clear(); save(s); name(); light(); };
    p.querySelector('button').focus({ preventScroll: true });
  }
  function resume() { halt?.remove(); halt = null; }
  function stop() { dead = true; hush(); FX.stop(); stage.classList.remove('his'); for (const [k, f] of on) stage.removeEventListener(k, f); }

  
  async function go(a) {
    if (busy) return; busy = true; hurry = false; for (const e of cards.values()) e.held = false; sel = null; light();
    Guide.did(help, s, a); const ev = act(s, a); save(s); await show(ev); await next();
  }
  async function next() {
    while (!dead && s.phase !== 'over') {
      const who = toAct(s); hurry = false;
      if (who === ME) { if (between && s.phase === 'main') { await between(s.players[ME].score); if (dead) return; } if (s.phase === 'showdown' && legal(s).length === 1) { await hold(350); await show(act(s, { type: 'pass' })); save(s); continue; } busy = false; light(); return; }
      button(); await hold(s.phase === 'swap' ? 100 : 520); if (dead) return;
      const ev = act(s, choose(s, slack, dice, likes)); save(s); await show(ev);
    }
    if (!dead && between && s.winner === ME) await between(s.players[ME].score);
    if (!dead) { await hold(900); stop(); done(s.winner === ME); }
  }
  stage.classList.toggle('his', s.phase !== 'swap' && s.active === FOE); sync(); light();
  hold(400).then(next);
  return { stop, state: s };
}
