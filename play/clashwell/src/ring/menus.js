





import { fighterOf } from '../../../../web-engine/clashwell/duel/cast.js';
import { GAP } from './layout.js';
import { drawFighter, blend, lookOf, numbersOf, POSES } from './fighters.js';
import { figureFor } from './figures.js';
import { drawAlive, drawFloor, drawPlace, gold } from './places.js';
import { burst, drawLogo, GOLD, logoUrl, namePlate, word } from './lettering.js';
import { beam, down, drawSparks, glow, kept } from './light.js';
import { createSparks } from './sparks.js';
import { COLOUR } from './well.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (q) => 1 - (1 - q) ** 3;
export const LEAST_STAGE = 190;






export function posterLayout(width, height, below, scene) {
  
  const side = (height < 430 && width > height) || (scene === 'select' && width >= 900);
  const wide = !side && width >= 700;
  const stageH = side ? height : Math.max(LEAST_STAGE, Math.round(height - below));
  const w = side ? width / 2 : width;
  const size = clamp(Math.min(w * 0.15, stageH * 0.22), 34, 108);
  const top = Math.round(size * (wide ? 1.5 : 1.25));
  
  
  const room = stageH - top - 14 - (scene === 'title' ? size * 0.35 : 0);
  const reach = scene === 'end' ? 1.3 : 1.12;
  const H = Math.min(room / (reach + 0.17), w * { select: 0.62, end: 0.56 }[scene] || w * 0.46, scene === 'select' ? 520 : 400);
  const floor = stageH - 10 - H * 0.17;
  return {
    kind: side ? 'side' : (wide ? 'wide' : 'tall'), width, height, stageH,
    stage: { x: 0, y: 0, w: width, h: side || wide ? height : stageH },
    under: side ? Math.max(0, Math.round((height - below) / 2)) : stageH, mid: w / 2, floor, H, half: w / 2,
    title: { x: w / 2, y: top, size, most: w - 32 },
  };
}






export const roomFor = (screen, pageTop, bodyTop) => Math.max(320, screen - (pageTop - bodyTop));

const bodyOf = (pose, more = {}) => ({ now: numbersOf(pose), face: POSES[pose].face, pose, shown: pose, since: 99, sweat: false, ...more });

export const JAB_AT = 12;
const JAB_ENDS = 34;

export function createSpar({ reduced = false, gap = GAP } = {}) {
  let bodies; let from = null; let n = 0; let rest = 0;
  const set = (seat, pose) => { const b = bodies[seat]; if (b.pose === pose) return; Object.assign(b, { pose, shown: pose, face: POSES[pose].face, since: 0 }); };
  const api = {
    get bodies() { return bodies; },
    
    get hit() { return from !== null && n >= JAB_AT ? { from, t: n - JAB_AT } : null; },
    reset() { bodies = [bodyOf('guard'), bodyOf('guard')]; from = null; n = 0; rest = 0; },
    jab(seat) { if (from !== null) return false; from = seat; n = 0; return true; },
    tick() {
      if (from !== null) {
        n += 1;
        set(from, n < 7 ? 'ready' : (n < JAB_ENDS ? 'jab' : 'guard'));
        if (n >= JAB_AT) set(1 - from, n < JAB_ENDS + 6 ? 'hitHigh' : 'guard');
        if (n > JAB_ENDS + 30) { from = null; rest = 0; }
      } else if (!reduced) {
        
        rest += 1;
        const at = rest % 420;
        const who = Math.floor(rest / 420) % 2;
        if (at === 300) set(who, 'ready');
        if (at === 350) set(who, 'guard');
      }
      bodies.forEach((b, seat) => {
        const step = b.pose === 'jab' ? gap * 2 - 0.2 - POSES.jab.hit[0] : 0;
        b.now = blend(b.now, b.pose, reduced ? 1 : 0.3, step);
        b.since += 1;
      });
    },
  };
  api.reset();
  return api;
}


export const podium = ({ fighters, winner }) => ({ winner: fighters[winner], loser: fighters[1 - winner] });

export function createMenus({ T, reduced = false, picture, sheets, pages, onJab = () => {} }) {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'ring-poster' });
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d');
  
  const columns = Object.fromEntries(Object.entries(pages).map(([name, page]) => {
    const column = Object.assign(document.createElement('div'), { className: 'ring-below' });
    column.append(...page.childNodes);
    page.append(column);
    page.classList.add('ring-page');
    return [name, column];
  }));
  const logo = Object.assign(new Image(), { src: logoUrl() });
  const spar = createSpar({ reduced, gap: 0.5 });
  const sparks = createSparks({ reduced });
  const keep = {};
  let scene = null; let layout = null; let t = 0; let last = 0; let entered = 0; let paper = 0; let struck = false;
  let show = { arena: 'fair', me: 'rosie', rival: 'marlo', result: null };

  function place(name) {
    const page = pages[name];
    const column = columns[name];
    const fold = column.querySelector('details[open] .cw-fold-body');
    const below = column.offsetHeight - (fold?.offsetHeight ?? 0);
    const width = page.clientWidth;
    const height = roomFor(innerHeight, page.getBoundingClientRect().top, document.body.getBoundingClientRect().top);
    const made = posterLayout(width, height, below, name);
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (layout?.name !== name || layout.width !== width || layout.height !== height || layout.under !== made.under || layout.ratio !== ratio) {
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      canvas.style.height = `${height}px`;
      column.style.marginTop = `${made.under}px`;
      page.dataset.kind = made.kind;
      layout = { ...made, name, ratio };
    }
  }

  function drawHouse(k) {
    const { stage: s, floor, H, mid, half } = layout;
    drawPlace(k, show.arena, picture(show.arena), s, { mid, dark: scene === 'title' || scene === 'end' ? [0.4, 0.04, 0.3] : [0.3, 0.04, 0.3], sides: 0.3, quiet: scene === 'title' || scene === 'end' || layout.kind === 'tall' });
    if (layout.kind === 'tall') {
      k.fillStyle = down(k, layout.stageH, layout.height, [[0, '#2c1470'], [1, '#12062f']]); k.fillRect(0, layout.stageH, layout.width, layout.height - layout.stageH);
      k.fillStyle = gold(k, 0, layout.width); k.fillRect(0, layout.stageH - 1, layout.width, 3);
    } else if (layout.kind === 'wide') {
      k.fillStyle = down(k, floor, layout.height, [[0, 'rgba(18,6,47,0)'], [0.3, 'rgba(18,6,47,.72)'], [1, 'rgba(18,6,47,1)']]); k.fillRect(0, floor, layout.width, layout.height - floor);
    } else {
      const l = k.createLinearGradient(layout.width * 0.44, 0, layout.width * 0.58, 0); l.addColorStop(0, 'rgba(18,6,47,0)'); l.addColorStop(1, 'rgba(18,6,47,.88)');
      k.fillStyle = l; k.fillRect(layout.width * 0.44, 0, layout.width, layout.height);
    }
    drawFloor(k, { mid, floor, H, rx: Math.min(half * 0.94, H * (scene === 'select' ? 0.8 : 1.3)) });
  }

  function lamp(x, on, H = layout.H) {
    beam(g, layout.mid + (x - layout.mid) * 1.6, -H * 0.1, x, layout.floor + H * 0.05, H * 0.55, '#ffeec4', on * (reduced ? 0.6 : 0.55 + 0.07 * Math.sin(t / 95 + x)));
    glow(g, x, layout.floor, H * 0.46, H * 0.1, '#ffe9b8', on * 0.8);
  }

  function figure(id, x, dir, b, H = layout.H, y = layout.floor) {
    drawFighter(g, id, { x, y, H, dir, b, t, still: reduced, sheet: sheets[id] });
  }

  
  function drawDuel() {
    const { mid, H, floor } = layout;
    const q = reduced ? 1 : ease(clamp((t - entered) / 15, 0, 1));
    const off = (1 - q) * layout.width * 0.5;
    const at = (seat) => mid + (seat ? 1 : -1) * (H * 0.5 + off);
    lamp(at(0), 0.9); lamp(at(1), 0.9);
    const { hit } = spar;
    if (hit) {
      const [x, y] = [mid + (hit.from ? -1 : 1) * (H * 0.3), floor - H * 0.6];
      if (!struck) { struck = true; sparks.hit({ x, y, dir: hit.from ? -1 : 1, H, blow: 1 }); }
      const fade = clamp((20 - hit.t) / 8, 0, 1);
      if (fade > 0) {
        const open = ease(clamp(hit.t / 6, 0, 1));
        glow(g, x, y, H * 0.5 * open, H * 0.5 * open, '#ff9a30', fade * 0.8);
        g.globalAlpha = fade; burst(g, x, y, H * 0.2 * open, ['#ff7a2f', '#ffc928', '#ffffff'], 1); g.globalAlpha = 1;
      }
    } else struck = false;
    const front = spar.hit?.from ?? 0;
    for (const seat of [1 - front, front]) figure(seat ? show.rival : show.me, at(seat), seat ? -1 : 1, spar.bodies[seat]);
    drawSparks(g, sparks.list, 'stage', COLOUR);
  }

  function drawPick() {
    const { mid, H, title } = layout;
    lamp(mid, 1.1);
    const q = reduced ? 1 : ease(clamp((t - entered) / 12, 0, 1));
    figure(show.me, mid - H * 0.06 - (1 - q) * H * 0.3, 1, bodyOf('guard', { since: t - entered }));
    word(g, fighterOf(show.me).name, title.x, title.y, title.size, GOLD, q, title.most);
  }

  function drawResult() {
    const { mid, H, floor, title, stage, half } = layout;
    const { result } = show;
    if (!result) return;
    const { winner, loser } = podium(result);
    const small = H * 0.6;
    const [wx, lx] = [mid - H * 0.2, Math.min(mid + H * 0.78, mid + half - small * 0.64)];
    if (!paper && t - entered > 12) { paper = 1; if (result.won) sparks.confetti({ x: mid - half, y: stage.y, w: half * 2, h: H * 1.7 }); }
    g.save(); g.beginPath(); g.rect(stage.x, stage.y, layout.kind === 'tall' ? stage.w : layout.width, stage.h); g.clip(); drawSparks(g, sparks.list, 'behind', COLOUR); g.restore();
    lamp(wx, 1.25);
    const q = reduced ? 1 : ease(clamp((t - entered) / 14, 0, 1));
    figure(loser, lx, -1, bodyOf('sit', { since: 99 }), small, floor - H * 0.035);
    figure(winner, wx - (1 - q) * H * 0.4, 1, bodyOf('win', { since: t - entered }));
    const plate = Math.max(20, title.size * 0.42);
    word(g, result.title, title.x, title.y, title.size, GOLD, 1, title.most);
    if (result.score) {
      
      const w = plate * 3.6;
      namePlate(g, { x: Math.min(mid + H * 0.62, mid + half - w / 2 - 12) - w / 2, y: title.y + title.size * 0.3, w, h: plate }, lookOf(winner).plate, result.score);
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!layout || (scene !== 'title' && scene !== 'room')) return;
    const x = e.clientX - canvas.getBoundingClientRect().left;
    const seat = x < layout.mid ? 0 : 1;
    if (spar.jab(seat)) onJab(seat);
  });

  return {
    canvas,
    
    set(what) { show = { ...show, ...what }; },
    
    open(name) {
      scene = pages[name] ? name : null;
      if (!scene) return;
      pages[name].prepend(canvas);
      spar.reset(); sparks.reset(); entered = t; paper = 0; struck = false;
    },
    
    again() { entered = t; },
    paint(now) {
      if (!scene) { last = now; return; }
      const ticks = clamp(Math.round((now - last) / 16.7), 0, 4);
      if (ticks) last = now;
      for (let i = 0; i < ticks; i += 1) { t += 1; spar.tick(); sparks.tick(); }
      place(scene);
      const { width, height, ratio, stage, H, mid } = layout;
      const img = picture(show.arena);
      const ready = img.complete && img.naturalWidth > 0;
      const house = kept(keep, [scene, show.arena, ready, width, height, layout.under, ratio].join('|'), width, height, ratio, drawHouse);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.drawImage(house, 0, 0, width, height);
      drawAlive(g, show.arena, img, stage, { H, t: reduced ? 0 : t, mid, dim: 0.9, lampsTo: layout.kind === 'side' ? layout.width * 0.46 : Infinity }); 
      if (scene === 'select') drawPick();
      else if (scene === 'end') drawResult();
      else {
        drawDuel();
        if (scene === 'title') drawLogo(g, logo, layout.title.x, layout.title.y, layout.title.size * 1.15, layout.title.most);
        else word(g, T.roomH, layout.title.x, layout.title.y, layout.title.size * 0.8, GOLD, 1, layout.title.most);
      }
    },
  };
}


export function portrait(id, sheet, size = 128) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size, className: 'ring-face' });
  canvas.setAttribute('aria-hidden', 'true');
  const draw = () => {
    const g = canvas.getContext('2d');
    const fig = figureFor(id, 'guard', sheet);
    const look = lookOf(id);
    g.clearRect(0, 0, size, size);
    g.fillStyle = down(g, 0, size, [[0, look.plate], [1, '#1a0d3a']]); g.fillRect(0, 0, size, size);
    glow(g, size / 2, size * 0.4, size * 0.6, size * 0.6, '#ffe9b8', 0.45);
    
    const H = (size * 1.42) / look.size;
    drawFighter(g, id, { x: size * 0.45, y: size * 0.06 + H * look.size * 1.0, H, dir: 1, b: bodyOf('guard'), still: true, sheet: fig ? sheet : null });
  };
  draw();
  if (!sheet.complete || !sheet.naturalWidth) sheet.addEventListener('load', draw, { once: true });
  return canvas;
}
