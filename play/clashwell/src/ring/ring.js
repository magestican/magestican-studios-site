




import * as rules from '../../../../web-engine/clashwell/duel/match.js';
import * as brains from '../../../../web-engine/clashwell/duel/cpu.js';
import { CAST, FIGHTER_IDS, fighterOf, rivalFor } from '../../../../web-engine/clashwell/duel/cast.js';
import { FLAT, HEIGHT, WIDTH } from '../../../../web-engine/clashwell/duel/well.js';
import { ringLayout, trayRow, GAP } from './layout.js';
import { drawFighter, hitOf, lookOf, POSES } from './fighters.js';
import { FIGURES, sheetUrl } from './figures.js';
import { createDirector, CAP_TICKS, FLIGHT_TICKS } from './director.js';
import { COLOUR, createWatch, drawNext, drawWell } from './well.js';
import { createEar, cuesFor, menuCue, oldEvents } from './cues.js';
import { createBand, MUSIC_MANIFEST } from './sounds.js';
import { beam, down, drawSparks, glow, kept, lit, shade, sheen } from './light.js';
import { FONT, INK, burst, namePlate, word } from './lettering.js';
import { PLACES, createPictures, drawAlive, drawFloor, drawPlace, gold, placeUrl } from './places.js';
import { createMenus, portrait } from './menus.js';
import { wordsFor } from './words.js';
import { createSparks } from './sparks.js';

export { wordsFor, placeUrl, createMenus, portrait, rules, brains, CAST, FIGHTER_IDS, rivalFor, createBand, MUSIC_MANIFEST, createEar, cuesFor, menuCue, oldEvents };

const TAU = Math.PI * 2;
const PANEL = 'rgba(24,16,48,.92)';
const EDGES = ['#ff8fb1', '#7cc4ff'];
const NEXT_EDGE = '#ffd98a';
const ORB_TICKS = 24;


export function dress() {
  document.body.classList.add('ring-on');
  const sheets = ['./ring.css', './kit.css'].map((file) => new Promise((ok) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(file, import.meta.url).href });
    link.onload = () => ok(frames(link)); link.onerror = ok; document.head.append(link);
  }));
  
  const type = Promise.race([document.fonts?.load('900 20px Nunito').catch(() => {}), new Promise((ok) => { setTimeout(ok, 1500); })]);
  return Promise.race([Promise.all([...sheets, type]), new Promise((ok) => { setTimeout(ok, 5000); })]);
}


function frames(link) {
  const urls = new Set([...link.sheet.cssRules].flatMap((r) => [...r.cssText.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => new URL(m[1], link.href).href)));
  return Promise.all([...urls].map((src) => new Promise((ok) => { const img = new Image(); img.onload = ok; img.onerror = ok; img.src = src; keep.push(img); })));
}
const keep = [];

export const CHEATS = Object.freeze(['tall', 'chain', 'clash', 'ko', 'over']);


export function applyCheat(match, state) {
  const [a, b] = match.players;
  const rows = (list) => Array.from({ length: WIDTH }, (_, x) => list.map((r) => Number(r[x])).filter(Boolean));
  const CHAIN = ['110332', '433114', '442244', '213311', '213320', '044100'];
  if (state === 'tall') { a.well = rows(['999999', '121212', '343434', '212121', '434343', '121212', '343434', '212121', '434340']); b.well = rows(['121299', '343499', '212199', '434399']); }
  if (state === 'chain') a.well = rows(CHAIN);
  if (state === 'clash') { a.well = rows(['110111', '220222', '330333', '440444']); match.attacks = [{ from: 1, stones: 6, left: 900 }]; }
  if (state === 'ko') b.well = rows(['121212', '343434', '212121', '434343', '121212', '343434', '212121', '434343', '121212', '343434', '212121', '430043']);
  if (state === 'over') { match.wins = [1, 0]; applyCheat(match, 'ko'); }
  return match;
}

function flat(g, x, y, s) {
  const c = COLOUR[FLAT][0];
  g.fillStyle = down(g, y, y + s, [[0, lit(c, 0.35)], [0.5, c], [1, shade(c, 0.35)]]); g.strokeStyle = INK; g.lineWidth = Math.max(1.5, s * 0.14);
  g.beginPath(); g.roundRect(x, y, s, s, s * 0.32); g.fill(); g.stroke();
  sheen(g, x + s * 0.18, y + s * 0.13, s * 0.64, s * 0.24, 0.5);
}

const ease = (q) => 1 - (1 - q) ** 3;

export function createRing({ T, reduced = false }) {
  const picture = createPictures(placeUrl, Object.keys(PLACES));

  const sheets = Object.fromEntries(FIGURES.map((id) => { const img = new Image(); img.src = sheetUrl(id); return [id, img]; }));

  let cast = ['rosie', 'marlo'];
  const director = createDirector({ reduced, fighters: () => cast });
  const watches = [createWatch({ reduced }), createWatch({ reduced })];
  const keeps = [{}, {}];
  const nextKeeps = [{}, {}];
  const stageKeep = {};
  const sparks = createSparks({ reduced });
  
  const struck = new WeakSet();
  const landed = new WeakMap();
  const flown = [0, 0];
  
  const lamps = { on: [0.5, 0.5], dim: 0 };
  let orbs = [];
  let layout = null;
  let cheer = 0;

  const words = {
    hit: (blow, seat) => (blow >= rules.SPECIAL ? `${fighterOf(cast[seat]).special}!` : (blow > 1 ? T.heavy : T.light)),
    clash: T.clash, even: T.draw, ko: T.ko,
  };
  
  const sideOf = (seat) => (seat === (layout?.left ?? 0) ? 0 : 1);
  const lookDir = (seat) => (sideOf(seat) === 0 ? 1 : -1);
  
  const midX = () => layout.mid + director.state.slide * lookDir(0) * layout.fighter;
  const homeX = (seat) => midX() - lookDir(seat) * GAP * layout.fighter;

  function throwOrbs(e) {
    if (reduced || !layout) return;
    const w = layout.wells[e.player];
    const every = Math.max(1, Math.ceil(e.cells.length / 9));
    e.cells.forEach(([x, y, v], i) => {
      if (i % every) return;
      orbs.push({ x: w.x + (x + 0.5) * w.cell, y: w.y + (HEIGHT - 0.5 - y) * w.cell, to: e.player, v, t: -i * 0.35, bend: (i % 2 ? 1 : -1) * 26 });
    });
  }

  
  function contactOf(b) {
    const { fighter: H, floor } = layout;
    const dir = lookDir(b.from);
    if (b.block) return { x: homeX(b.from) + dir * H * 0.3, y: floor - H * 0.62 };
    const [hx, hy] = hitOf(b.move) ?? [0.5, -0.6];
    const body = director.state.bodies[b.from];
    if (body.shown === b.move) landed.set(b, body.now.x + hx);
    return { x: homeX(b.from) + dir * (landed.get(b) ?? GAP * 2 - 0.2) * H, y: floor + H * hy };
  }

  
  function drawHouse(g, view, img) {
    const { stage: s, fighter: H, floor, mid } = layout;
    
    drawPlace(g, view.arena, img, s, { mid, quiet: true, sides: layout.kind === 'tall' ? 0.3 : 0.62 });
    g.save();
    g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    drawFloor(g, { mid, floor, H, rx: Math.min(layout.half * 0.97, H * 1.32) });
    g.restore();
    if (layout.kind === 'tall') {
      
      const y = s.y + s.h;
      g.fillStyle = down(g, y, layout.height, [[0, 'rgba(26,10,78,.55)'], [1, 'rgba(8,2,36,.8)']]); g.fillRect(0, y, layout.width, layout.height - y);
      g.fillStyle = gold(g, mid - layout.half, mid + layout.half); g.fillRect(0, y - 1, layout.width, 3);
    }
  }

  function drawArena(g, view, ratio) {
    const { stage: s, fighter: H, floor, mid } = layout;
    const img = picture(view.arena);
    const ready = img.complete && img.naturalWidth > 0;
    const house = kept(stageKeep, `${view.arena}|${ready}|${layout.width}|${layout.height}|${layout.left}|${ratio}`, layout.width, layout.height, ratio, (k) => drawHouse(k, view, img));
    g.drawImage(house, 0, 0, layout.width, layout.height);
    const { state } = director;
    drawAlive(g, view.arena, img, s, { H, t: reduced ? 0 : state.t, mid, dim: 1 - lamps.dim });
    g.save();
    g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    if (lamps.dim > 0.01) { g.fillStyle = `rgba(10,2,40,${lamps.dim})`; g.fillRect(s.x, s.y, s.w, s.h); }
    
    const big = state.bursts.find((b) => b.special);
    const rays = state.ko && state.ko.winner !== null ? 0.5 * Math.min(1, state.ko.t / 24) : (big && big.t > 0 ? 0.55 * Math.min(1, big.t / 8) * Math.min(1, (40 - big.t) / 14) : 0);
    if (rays > 0) {
      const far = Math.max(s.w, s.h) * 0.75;
      g.save();
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = rays;
      g.translate(mid, floor - H * 0.55); g.rotate(reduced ? 0 : (state.ko ? state.ko.t / 420 : big.t / 160));
      const l = g.createRadialGradient(0, 0, H * 0.1, 0, 0, far); l.addColorStop(0, 'rgba(255,233,160,0)'); l.addColorStop(0.2, 'rgba(255,225,140,.8)'); l.addColorStop(0.5, 'rgba(255,170,60,.5)'); l.addColorStop(1, 'rgba(255,120,60,0)');
      g.fillStyle = l;
      for (let i = 0; i < 14; i += 1) { const a = (i / 14) * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, far, a, a + (i % 2 ? 0.14 : 0.26)); g.closePath(); g.fill(); }
      g.restore();
    }
    for (const seat of [0, 1]) {
      const x = homeX(seat) + state.bodies[seat].now.x * lookDir(seat) * H;
      const on = lamps.on[seat];
      beam(g, mid - lookDir(seat) * H * 1.05, s.y - H * 0.1, x, floor + H * 0.06, H * 0.52, '#ffeec4', on * 0.62);
      glow(g, x, floor, H * 0.46, H * 0.1, '#ffe9b8', on * 0.75);
    }
    
    if (!reduced) {
      for (let i = 0; i < 8; i += 1) {
        const up = (state.t / (900 + i * 130) + i * 0.37) % 1;
        glow(g, mid + (((i * 0.618) % 1) * 2 - 1) * H * 0.95 + Math.sin(state.t / 90 + i * 2) * H * 0.05, floor - up * H * 1.25, H * 0.022, H * 0.022, '#fff2c0', Math.sin(up * Math.PI) * 0.8);
      }
    }
    
    g.beginPath(); g.ellipse(mid, floor, Math.min(layout.half * 0.97, H * 1.32), H * 0.095, 0, 0, TAU); g.clip();
    g.beginPath(); g.rect(s.x, floor, s.w, H * 0.1); g.clip();
    g.translate(0, floor * 2); g.scale(1, -1); g.globalAlpha = 0.34;
    for (const seat of [0, 1]) drawFighter(g, cast[seat], { x: homeX(seat), y: floor, H, dir: lookDir(seat), b: state.bodies[seat], t: state.t, still: reduced, mirror: true, sheet: sheets[cast[seat]] });
    g.restore();
  }

  
  function drawBursts(g) {
    const { fighter: H, floor, stage: s } = layout;
    const mid = midX();
    const { state } = director;
    if (state.clash) {
      const q = state.clash.t;
      const on = Math.min(1, q / 8);
      const r = H * (0.3 + 0.05 * Math.sin(q / 5)) * on;
      
      for (const seat of [0, 1]) glow(g, mid - lookDir(seat) * H * 0.34, floor - H * 0.5, H * 0.72, H * 0.42, lookOf(cast[seat]).glove, on * 0.9);
      glow(g, mid, floor - H * 0.5, H * 0.5, H * 0.66, '#ffffff', on * 0.35);
      burst(g, mid, floor - H * 0.5, r, ['#7b2ff0', '#ffc928', '#ffffff'], reduced ? 0 : q / 40);
    }
    for (const b of state.bursts) {
      if (b.t < 0) continue;
      const at = contactOf(b);
      const q = b.t / (b.special ? 40 : 22);
      const size = b.block ? 0.17 : 0.16 + b.blow * 0.05;
      const fade = Math.min(1, (1 - q) * 2.2);
      const open = ease(Math.min(1, b.t / 6));
      glow(g, at.x, at.y, H * size * 2.5 * open, H * size * 2.5 * open, b.block ? '#58b4ff' : '#ff9a30', fade * 0.8);
      g.globalAlpha = fade;
      burst(g, at.x, at.y, H * size * open, b.block ? ['#2f9bff', '#b5dcff', '#ffffff'] : ['#ff7a2f', '#ffc928', '#ffffff'], b.blow);
      
      for (let i = 0; i < (b.block || b.blow < 3 ? 0 : (b.special ? 2 : 1)); i += 1) {
        const far = Math.max(0, q - i * 0.16);
        g.globalAlpha = (1 - far) * 0.75; g.lineWidth = H * 0.035 * (1 - far); g.strokeStyle = i ? '#ffd76a' : '#ffffff';
        g.beginPath(); g.ellipse(at.x, at.y, H * (0.16 + ease(far) * b.blow * 0.1), H * (0.16 + ease(far) * b.blow * 0.1), 0, 0, TAU); g.stroke();
      }
      g.globalAlpha = 1;
    }
    
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); drawSparks(g, sparks.list, 'behind', COLOUR); g.restore();
  }

  function drawFight(g) {
    const { fighter: H, floor, stage: s } = layout;
    const { state } = director;
    
    const front = [0, 1].find((n) => POSES[state.bodies[n].pose].hit) ?? 0;
    for (const seat of [1 - front, front]) {
      drawFighter(g, cast[seat], { x: homeX(seat), y: floor, H, dir: lookDir(seat), b: state.bodies[seat], t: state.t, still: reduced, sheet: sheets[cast[seat]] });
    }
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    drawSparks(g, sparks.list, 'stage', COLOUR);
    g.restore();
  }

  
  function flyOn() {
    if (!layout) return;
    const { fighter: H, floor, stage: s } = layout;
    const { state } = director;
    for (const b of state.bursts) {
      if (b.t < 0 || struck.has(b)) continue;
      struck.add(b);
      sparks.hit({ ...contactOf(b), dir: lookDir(b.from), H, blow: b.blow });
    }
    if (state.clash && state.clash.t > 6) sparks.grind({ x: midX(), y: floor - H * 0.5, H });
    state.bodies.forEach((b, seat) => {
      if (b.now.air > 0.03) flown[seat] = Math.max(flown[seat], b.now.air);
      else { if (flown[seat] > 0.08) sparks.dust({ x: homeX(seat) + b.now.x * lookDir(seat) * H, y: floor, H, fall: flown[seat] }); flown[seat] = 0; }
    });
    if (state.ko?.t === 40 && state.ko.winner !== null) sparks.confetti({ x: layout.mid - layout.half, y: s.y, w: layout.half * 2, h: Math.min(s.h, H * 2.1) });
    sparks.tick();
    const special = state.bursts.find((b) => b.special);
    let to = [0.5, 0.5]; let dim = 0;
    if (state.ko && state.ko.winner !== null) { to = [0, 1].map((n) => (n === state.ko.winner ? 1.25 : 0.15)); dim = 0.42; } else if (state.clash) { to = [0.9, 0.9]; dim = 0.36; } else if (special) { to = [0, 1].map((n) => (n === special.from ? 1.1 : 0.3)); dim = 0.4; }
    lamps.dim += (dim - lamps.dim) * 0.1;
    lamps.on = lamps.on.map((n, i) => n + (to[i] - n) * 0.1);
  }

  function drawPlate(g, view, seat) {
    const side = sideOf(seat);
    const b = layout.plates[side];
    const look = lookOf(cast[seat]);
    namePlate(g, b, look.plate);
    const caps = b.h * 1.5;
    const { ko } = director.state;
    const wins = view.wins[seat] - (ko?.winner === seat && ko.t < CAP_TICKS ? 1 : 0);
    g.fillStyle = '#ffffff'; g.textAlign = side ? 'right' : 'left'; g.textBaseline = 'middle';
    g.font = `900 ${b.h * 0.5}px ${FONT}`;
    const said = [fighterOf(cast[seat]).name, side ? b.x + b.w - b.h * 0.45 : b.x + b.h * 0.45, b.y + b.h * 0.54, b.w - caps - b.h * 0.8];
    g.lineJoin = 'round'; g.lineWidth = b.h * 0.13; g.strokeStyle = shade(look.plate, 0.62); g.strokeText(...said); g.fillText(...said);
    g.textBaseline = 'alphabetic';
    for (let i = 0; i < 2; i += 1) {
      const x = side ? b.x + b.h * (0.52 + i * 0.68) : b.x + b.w - b.h * (0.52 + i * 0.68);
      g.beginPath(); g.arc(x, b.y + b.h / 2, b.h * 0.26, 0, TAU);
      const won = i < wins;
      const y = b.y + b.h / 2; const r = b.h * 0.26;
      g.fillStyle = won ? down(g, y - r, y + r, [[0, '#fffbe0'], [0.4, '#ffd93b'], [1, '#b87400']]) : 'rgba(0,0,0,.45)'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      if (won) sheen(g, x - r * 0.55, y - r * 0.72, r * 1.1, r * 0.5, 0.95);
    }
    g.textAlign = 'left';
  }

  function drawTray(g, view, seat) {
    const n = director.trayShown(seat, rules.trayOf(view, seat));
    const side = sideOf(seat);
    const b = layout.trays[side];
    const s = b.h;
    if (n > 0 && !director.state.ko) {
      const row = trayRow(layout, side, n);
      
      const due = view.attacks.some((a) => a.from !== seat && a.left > 0 && a.left < 60);
      const nod = due && !reduced ? Math.sin(director.state.t / 6) * s * 0.12 : 0;
      for (let i = 0; i < row.shown; i += 1) flat(g, row.left + i * row.step, b.y + (i % 2 ? nod : -nod), s);
      if (row.number !== null) word(g, String(n), row.number, b.y + s * 0.95, s * 1.05);
    }
    const drop = director.state.drops[seat];
    if (drop > 0 && !reduced) {
      const q = 1 - drop / 20;
      const w = layout.wells[seat];
      const from = trayRow(layout, side, n + 5);
      for (let i = 0; i < 5; i += 1) {
        const x0 = from.left + Math.min(i, from.shown - 1) * from.step; 
        const x1 = w.x + w.w * (0.1 + i * 0.2);
        flat(g, x0 + (x1 - x0) * q, b.y + (w.y - b.y) * q * q, s);
      }
    }
  }

  function drawFlying(g, view) {
    for (const f of director.state.flights) {
      if (f.t < 0) continue;
      const q = ease(f.t / FLIGHT_TICKS);
      const side = sideOf(1 - f.from);
      const to = layout.trays[side];
      const row = trayRow(layout, side, director.trayShown(1 - f.from, rules.trayOf(view, 1 - f.from)) + f.stones);
      const x0 = midX(); const y0 = layout.floor - layout.fighter * 0.6;
      const s = to.h;
      for (let i = 0; i < Math.min(6, f.stones); i += 1) {
        const x1 = row.left + Math.min(i, row.shown - 1) * row.step;
        flat(g, x0 + (x1 - x0) * q, y0 + (to.y - y0) * q - Math.sin(q * Math.PI) * layout.fighter * 0.16, s);
      }
    }
    for (const o of orbs) {
      if (o.t < 0) continue;
      const q = o.t / ORB_TICKS;
      const p = q * q;
      const x1 = homeX(o.to) + lookDir(o.to) * layout.fighter * 0.2; const y1 = layout.floor - layout.fighter * 0.45;
      const r = layout.fighter * 0.03;
      const x = o.x + (x1 - o.x) * p + Math.sin(q * Math.PI) * o.bend; const y = o.y + (y1 - o.y) * p;
      glow(g, x, y, r * 3, r * 3, COLOUR[o.v][0], 0.9 * (1 - q * 0.5));
      g.globalAlpha = 0.95 * (1 - q * 0.5); g.fillStyle = COLOUR[o.v][1];
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.4, 0, TAU); g.fill();
      g.globalAlpha = 1;
    }
  }

  return {
    director, picture, sheets,
    get layout() { return layout; },
    get cast() { return cast; },
    layoutFor(size, mine, touch) { layout = ringLayout(size.width, size.height, { mine, touch }); director.state.half = layout.half / layout.fighter; return layout; },
    reset() { director.reset(); watches.forEach((w) => w.reset()); orbs = []; sparks.reset(); },
    on(e) {
      if (e.type === 'start') watches.forEach((w) => w.reset());
      if (e.type === 'pop') {
        throwOrbs(e);
        const w = layout?.wells[e.player];
        if (w) sparks.pop({ seat: e.player, c: w.cell, blow: rules.blowOf(e.step, e.cells.length), cells: e.cells.map(([x, y, v]) => [w.x + (x + 0.5) * w.cell, w.y + (HEIGHT - 0.5 - y) * w.cell, v]) });
      }
      director.on(e, words);
    },
    cheer() { cheer = 90; },
    tick(view) {
      cast = view.fighters ?? cast;
      view.players.forEach((p, i) => watches[i].tick(p));
      director.tick(view);
      flyOn();
      for (const o of orbs) o.t += 1;
      orbs = orbs.filter((o) => o.t < ORB_TICKS);
      cheer = Math.max(0, cheer - 1);
    },
    paint(g, size, view, { mine }) {
      cast = view.fighters ?? cast;
      const { state } = director;
      g.clearRect(0, 0, size.width, size.height);
      drawArena(g, view, size.ratio);
      
      drawBursts(g);
      for (const seat of [0, 1]) drawPlate(g, view, seat);
      drawFight(g);
      for (const seat of [0, 1]) drawTray(g, view, seat);
      drawFlying(g, view);
      view.players.forEach((p, seat) => {
        const own = mine === null || seat === mine;
        drawWell(g, p, layout.wells[seat], {
          watch: watches[seat], edge: EDGES[sideOf(seat)], ground: PANEL, keep: keeps[seat], ratio: size.ratio, mine: own && view.phase === rules.PHASE.PLAY, t: reduced ? null : state.t, chain: state.chains[seat], lost: p.dead, word,
        });
        if (layout.nexts[seat]) drawNext(g, layout.nexts[seat], p.next, NEXT_EDGE, PANEL, nextKeeps[seat], size.ratio);
      });
      
      for (const seat of [0, 1]) {
        const b = layout.wells[seat];
        g.save(); g.beginPath(); g.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); g.clip();
        drawSparks(g, sparks.list, `well${seat}`, COLOUR);
        g.restore();
      }
      const w = state.word;
      if (w) {
        const pop = reduced ? 1 : Math.min(1, w.t / 7);
        const size1 = layout.word.size * (state.ko && w.big ? (layout.kind === 'tall' ? 1.5 : 1.9) : (w.big ? 1.3 : 1)) * (0.7 + 0.3 * ease(pop));
        const x = w.big || w.side === null || layout.kind === 'tall' ? layout.word.x : layout.word.x - lookDir(w.side) * layout.fighter * 0.12;
        if (w.big) glow(g, x, layout.word.y - size1 * 0.35, size1 * 3, size1 * 1.3, '#ffa52e', 0.5 * Math.min(1, w.t / 12) * Math.min(1, (w.ticks - w.t) / 10));
        word(g, w.text, x, layout.word.y, size1, w.big ? '#ffd93b' : '#ffffff', Math.min(1, (w.ticks - w.t) / 10), layout.word.most);
      } else if (cheer) word(g, T.cheered, layout.word.x, layout.word.y, layout.word.size, '#7ad7ff', Math.min(1, cheer / 12));
    },
  };
}





export function createPause({ host, T, soundText, onSound, onQuit, onStop }) {
  host.classList.add('ring');
  const make = (tag, props, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
  const open = make('button', { type: 'button', id: 'ring-pause', className: 'ring-pause' });
  open.setAttribute('aria-haspopup', 'dialog');
  const back = make('button', { type: 'button', id: 'ring-back', className: 'cw-go', textContent: T.back });
  const sound = make('button', { type: 'button', id: 'ring-sound', className: 'cw-btn' });
  const quit = make('button', { type: 'button', id: 'ring-quit', className: 'cw-btn', textContent: T.quit });
  const panel = make('div', { id: 'ring-menu', className: 'ring-menu', hidden: true }, make('div', { className: 'ring-card' }, back, sound, quit));
  panel.setAttribute('role', 'dialog');
  host.append(open, panel);
  const label = () => { sound.textContent = soundText(); open.setAttribute('aria-label', `${soundText()}, ${T.quit}`); panel.setAttribute('aria-label', `${soundText()}, ${T.quit}`); };
  const api = {
    get open() { return !panel.hidden; },
    get buttons() { return [back, sound, quit]; },
    show() { label(); panel.hidden = false; back.focus({ preventScroll: true }); },
    hide() { panel.hidden = true; document.activeElement?.blur?.(); },
    toggle() { if (panel.hidden) api.show(); else api.hide(); onStop(api.open); },
    place(box) { open.style.left = `${box.x}px`; open.style.top = `${box.y}px`; },
  };
  open.addEventListener('click', () => api.toggle());
  back.addEventListener('click', () => api.toggle());
  sound.addEventListener('click', () => { onSound(); label(); });
  quit.addEventListener('click', () => { api.hide(); onQuit(); });
  label();
  return api;
}


export function placeButtons(pad, layout) {
  [...pad.querySelectorAll('button')].forEach((b, i) => {
    const at = layout.buttons?.[i];
    if (at) Object.assign(b.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px` });
  });
}
