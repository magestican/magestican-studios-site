










import { HEIGHT, WIDTH, STONE, baseColour } from '../../../web-engine/clashwell/well.js';
import { GEM, INK, LEMON, CLOUD, TANGERINE, STONE_FILL, CANDY, ROUNDED } from './palette.js';








export const MAX_PARTICLES = 420;

export const POSE_TICKS = Object.freeze({ fire: 18, strike: 24, hit: 30, clash: 34, cheer: Infinity, ko: Infinity });




export const CLOSING_TICKS = 24;

const CHAIN_STEP_TICKS = 14;
const WORD_TICKS = 70;
const SEAL_WORD_TICKS = 100;
const KO_WORD_TICKS = 170;

export function createFx({ seed = 1, reduced = false } = {}) {
  let s;
  let rand = seed >>> 0;
  let nextId = 0;

  const next = () => {
    rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0;
    return rand / 4294967296;
  };
  const between = (a, b) => a + next() * (b - a);

  const idle = () => ({ pose: 'idle', kind: null, left: 0, total: 0 });
  function pose(seat, name, kind = null) {
    const ticks = POSE_TICKS[name];
    s.fighters[seat] = { pose: name, kind, left: ticks, total: ticks };
  }

  function reset() {
    s = {
      tick: 0,
      particles: [],
      rings: [],
      words: [],
      ko: null,
      fighters: [idle(), idle()],
      
      still: reduced,
    };
  }
  reset();

  const amount = (n) => (reduced ? Math.max(1, Math.round(n * 0.3)) : n);

  function particle(frame, kind, u, v, o) {
    s.particles.push({
      id: (nextId += 1), frame, kind, u, v, vx: 0, vy: 0, g: 0, drag: 0.97, rot: next() * 6.28, spin: 0, size: 0.2, left: 30, total: 30, wait: 0, ...o,
    });
  }

  function cap() {
    if (s.particles.length > MAX_PARTICLES) s.particles.splice(0, s.particles.length - MAX_PARTICLES);
  }

  function burst(frame, u, v, n, { speed = 0.25, colour = CLOUD, size = 0.12, life = 26, g = 0.012, wait = 0, kind = 'spark' } = {}) {
    for (let i = 0, count = amount(n); i < count; i += 1) {
      const angle = next() * Math.PI * 2;
      const pace = speed * between(0.35, 1);
      const left = Math.round(life * between(0.7, 1.2));
      particle(frame, kind, u, v, {
        vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace, g, size: size * between(0.7, 1.3), colour, left, total: left, wait,
      });
    }
  }

  function shards(frame, x, y, gem, n, { wait = 0, lift = 0.1, speed = 0.14 } = {}) {
    for (let i = 0; i < n; i += 1) {
      const left = Math.round(between(30, 52));
      particle(frame, 'shard', x + between(-0.4, 0.4), y + between(-0.4, 0.4), {
        gem, vx: between(-speed, speed), vy: between(-speed - lift, speed * 0.3 - lift), g: 0.016, size: between(0.2, 0.42), spin: between(-0.3, 0.3), left, total: left, wait,
      });
    }
  }

  const ring = (frame, u, v, r, grow, colour, life, wide = 0.18, wait = 0) => s.rings.push({ frame, u, v, r, grow, colour, left: life, total: life, wide, wait });
  const fighter = (seat) => `fighter${seat}`;

  function word(text, frame, { colour = CLOUD, size = 1, seal = false, life = seal ? SEAL_WORD_TICKS : WORD_TICKS, wait = 0 } = {}) {
    s.words.push({ text, frame, colour, size, seal, left: life, total: life, wait });
  }

  const rowOf = (y) => HEIGHT - 1 - y + 0.5;

  function onLock(e, words) {
    const seat = e.player;
    for (const [x, y] of e.placed ?? []) {
      if (y < HEIGHT) burst(seat, x + 0.5, rowOf(y) + 0.45, 2, { speed: 0.06, colour: CLOUD, size: 0.1, life: 14, g: -0.001, kind: 'dust' });
    }
    e.steps.forEach((step, i) => {
      const wait = i * CHAIN_STEP_TICKS;
      let [sumX, sumY] = [0, 0];
      const rows = new Map();
      for (const [x, y, gem] of step.cleared) {
        sumX += x;
        sumY += y;
        if (y >= HEIGHT) continue;
        shards(seat, x + 0.5, rowOf(y), baseColour(gem), reduced ? 1 : 2 + Math.min(i, 2), { wait });
        rows.set(y, (rows.get(y) ?? 0) + 1);
      }
      for (const [y, n] of rows) {
        if (n === WIDTH) particle(seat, 'band', WIDTH / 2, rowOf(y), { left: 12, total: 12, wait, size: 1 });
      }
      const n = step.cleared.length || 1;
      const [cx, cy] = [sumX / n + 0.5, rowOf(sumY / n)];
      ring(seat, cx, cy, 0.5, 0.18 + i * 0.05, i ? LEMON : CLOUD, 20 + i * 4, 0.16 + i * 0.05, wait);
      if (i > 0) {
        burst(seat, cx, cy, 8 + i * 6, { speed: 0.26 + i * 0.05, colour: LEMON, wait });
        word(words.chain(i + 1), seat, { colour: LEMON, size: 1 + i * 0.25, wait, seal: i >= 2 });
      }
    });
  }

  
  
  function onFire(e) {
    const heavy = e.kind === 'heavy';
    const colour = heavy ? TANGERINE : LEMON;
    pose(e.from, 'fire', e.kind);
    burst(fighter(e.from), 0.3, -0.55, heavy ? 10 : 5, { speed: 0.05, colour, life: 22, size: 0.03, g: 0.002 });
  }

  
  
  function onLand(e, words) {
    const heavy = e.kind === 'heavy';
    const weight = Math.min(1, 0.25 + e.stones * 0.1 + (heavy ? 0.2 : 0));
    pose(e.from, 'strike', e.kind);
    pose(e.to, 'hit', e.kind);
    burst(fighter(e.to), 0, -0.6, 6 + Math.round(weight * 8), { speed: 0.05, colour: CLOUD, life: 22, size: 0.03, g: 0.002 });
    burst(fighter(e.to), 0, -0.6, 3 + Math.round(weight * 5), { speed: 0.04, colour: heavy ? TANGERINE : LEMON, life: 26, size: 0.035, g: 0.002 });
    ring(fighter(e.to), 0, -0.6, 0.12, 0.04, CLOUD, 16, 0.05);
    word(words.hit, fighter(e.to), { colour: CLOUD, size: heavy ? 0.9 : 0.75 });
  }

  
  
  function onRise() {}

  
  
  function onClash(e, words) {
    pose(0, 'clash');
    pose(1, 'clash');
    ring('fight', 0, -0.55, 0.15, 0.05, CLOUD, 22, 0.05);
    for (const colour of [LEMON, CLOUD]) burst('fight', 0, -0.55, 6, { speed: 0.06, colour, life: 26, size: 0.03, g: 0.002 });
    word(e.winner === null ? words.draw : words.clash, 'fight', { colour: CLOUD, size: 0.8 });
  }

  function onRound(e, view, words) {
    if (e.winner === null) return;
    const loser = 1 - e.winner;
    s.ko = loser;
    pose(loser, 'ko');
    pose(e.winner, 'cheer');
    const well = view.players[loser].well;
    let gems = 0;
    for (let y = 0; y < HEIGHT; y += 1) for (const c of well[y]) if (c) gems += 1;
    const each = reduced || gems > 110 ? 1 : 2;
    for (let y = 0; y < HEIGHT; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) {
        const c = well[y][x];
        if (c) shards(loser, x + 0.5, rowOf(y), baseColour(c), each, { lift: 0.12, speed: 0.24, wait: reduced ? 0 : Math.floor(y * 0.8) });
      }
    }
    
    
    for (let i = 0, n = amount(26); i < n; i += 1) {
      const angle = next() * Math.PI * 2;
      const pace = between(0.08, 0.5);
      particle(loser, 'ink', WIDTH / 2, HEIGHT * 0.45, { vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace, drag: 0.92, g: 0.003, size: between(0.05, 0.16), left: 90, total: 90, colour: CANDY });
    }
    ring(loser, WIDTH / 2, HEIGHT / 2, 1, 0.9, CANDY, 40, 0.5);
    word(words.ko, fighter(loser), { seal: true, size: 1, life: KO_WORD_TICKS });
  }

  
  function onSqueeze(e, words) {
    word(words.squeeze, 'fight', { colour: TANGERINE });
  }

  
  
  function onMega(e) {
    for (let x = 0; x < WIDTH; x += 1) burst(e.player, x + 0.5, HEIGHT - 0.4, 3, { speed: 0.12, colour: LEMON, size: 0.14, life: 34, g: -0.004 });
    ring(e.player, WIDTH / 2, 0.6, 0.6, 0.18, LEMON, 30);
  }

  function onTwist(e) {
    for (const seat of [0, 1]) {
      for (const colour of [LEMON, CANDY, CLOUD]) burst(seat, WIDTH / 2, 3, 5, { speed: 0.22, colour, life: 40, size: 0.12, g: 0.006 });
    }
    
    
    if (e.kind !== 'firefly') return;
    (e.lit ?? []).forEach((cells, seat) => {
      for (const [x, y] of cells) {
        ring(seat, x + 0.5, rowOf(y), 0.3, 0.03, LEMON, 60, 0.18);
        burst(seat, x + 0.5, rowOf(y), 4, { speed: 0.08, colour: LEMON, life: 40, size: 0.1, g: -0.002 });
      }
    });
  }

  function on(e, view, words) {
    if (e.type === 'mega') onMega(e);
    else if (e.type === 'twist') onTwist(e);
    if (e.type === 'lock') onLock(e, words);
    else if (e.type === 'fire') onFire(e, words);
    else if (e.type === 'land') onLand(e, words);
    else if (e.type === 'rise') onRise(e);
    else if (e.type === 'clash') onClash(e, words);
    else if (e.type === 'round') onRound(e, view, words);
    else if (e.type === 'squeeze') onSqueeze(e, words);
    else if (e.type === 'start') {
      s.ko = null;
      s.fighters = [idle(), idle()];
    }
    cap();
  }

  
  function age(list, move) {
    let keep = 0;
    for (const item of list) {
      if (item.wait > 0) {
        item.wait -= 1;
      } else {
        item.left -= 1;
        if (item.left <= 0) continue;
        move?.(item);
      }
      list[keep] = item;
      keep += 1;
    }
    list.length = keep;
  }


  function moveParticle(p) {
    p.vy += p.g;
    p.vx *= p.drag;
    p.u += p.vx;
    p.v += p.vy;
    p.rot += p.spin;
  }

  function step(ticks = 1) {
    for (let i = 0; i < ticks; i += 1) {
      s.tick += 1;
      age(s.particles, moveParticle);
      age(s.rings, (r) => { r.r += r.grow; r.grow *= 0.95; });
      age(s.words);
      s.fighters.forEach((f, seat) => {
        if (f.pose === 'idle' || f.left === Infinity) return;
        f.left -= 1;
        if (f.left <= 0) s.fighters[seat] = idle();
      });
    }
  }

  return {
    on,
    step,
    reset,
    word,
    get state() { return s; },
  };
}







export function fightPlaces(layout) {
  const box = layout.stage;
  if (!box) return null;
  const pad = Math.max(6, Math.min(12, box.h * 0.06));
  const barH = Math.max(14, Math.min(22, box.h * 0.12));
  const barsRoom = barH + pad;
  
  
  const share = box.w < 200 && box.h > box.w * 1.5 ? 0.46 : 0.34;
  const height = Math.max(16, Math.min((box.h - pad * 2 - barsRoom) / 1.15, box.w * share));
  const ground = box.y + box.h - pad;
  const left = layout.wells[0].x <= layout.wells[1].x ? 0 : 1;
  const xs = [];
  xs[left] = box.x + box.w * 0.27;
  xs[1 - left] = box.x + box.w * 0.73;
  return { box, pad, barH, height, ground, xs, left, centre: box.x + box.w / 2 };
}


const facing = (places, seat) => (seat === places.left ? 1 : -1);

function frameOf(layout, frame) {
  const places = fightPlaces(layout);
  if (frame === 'fight' && places) return { x: places.centre, y: places.ground, scale: places.height };
  if (typeof frame === 'string' && frame.startsWith('fighter') && places) {
    const seat = Number(frame.slice(7));
    return { x: places.xs[seat], y: places.ground, scale: places.height };
  }
  
  if (typeof frame === 'string') return null;
  const box = layout.wells[frame];
  return { x: box.x, y: box.y, scale: box.cell };
}


const SUIT = ['#ff6fa8', '#17a398'];
const SKIN = '#ffe2c4';


function stepOf(f) {
  const t = f.total === Infinity || !f.total ? 1 : 1 - f.left / f.total;
  const out = (peak) => Math.sin(Math.min(1, t) * Math.PI) * peak;
  if (f.pose === 'strike') return out(0.55);
  if (f.pose === 'clash') return out(0.62);
  if (f.pose === 'hit') return -out(0.22);
  if (f.pose === 'fire') return out(0.08);
  return 0;
}






function drawChibi(ctx, x, ground, h, dir, f, seat, tick, still) {
  const pose = f.pose;
  const breathe = still || pose !== 'idle' ? 0 : Math.sin(tick / 22 + seat * 2) * h * 0.012;
  const sit = pose === 'ko';
  const headR = h * 0.21;
  const bodyH = h * 0.3;
  const lean = pose === 'hit' ? -0.22 * dir : pose === 'strike' || pose === 'clash' ? 0.12 * dir : 0;
  const line = Math.max(1.5, h * 0.035);
  ctx.save();
  ctx.translate(x, ground);
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  
  ctx.fillStyle = 'rgba(11,15,28,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, h * 0.26, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(lean);
  const hip = sit ? -h * 0.1 : -h * 0.2;
  
  ctx.fillStyle = INK;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    if (sit) ctx.ellipse(dir * h * (0.12 + side * 0.06), -h * 0.05, h * 0.08, h * 0.05, 0, 0, Math.PI * 2);
    else ctx.ellipse(side * h * 0.08, -h * 0.05, h * 0.07, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  
  const bodyTop = hip - bodyH + breathe;
  ctx.fillStyle = SUIT[seat];
  ctx.beginPath();
  ctx.roundRect(-h * 0.14, bodyTop, h * 0.28, hip - bodyTop + h * 0.04, h * 0.1);
  ctx.fill();
  ctx.stroke();
  
  const headY = bodyTop - headR * 0.85;
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  
  ctx.fillStyle = SUIT[seat];
  ctx.beginPath();
  ctx.arc(0, headY, headR, Math.PI * 1.05, Math.PI * 1.95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  
  const eyeX = dir * headR * 0.32;
  ctx.fillStyle = INK;
  for (const off of [-headR * 0.22, headR * 0.22]) {
    if (pose === 'hit' || sit) {
      ctx.beginPath();
      ctx.moveTo(eyeX + off - headR * 0.09, headY + headR * 0.1);
      ctx.lineTo(eyeX + off + headR * 0.09, headY + headR * 0.1);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(eyeX + off, headY + headR * 0.08, headR * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  const shoulder = bodyTop + bodyH * 0.25;
  const glove = h * 0.1;
  const gloves = {
    idle: [[0.2, -0.02], [0.08, 0.04]],
    windup: [[-0.16, -0.08], [0.12, 0.02]],
    fire: [[0.42, -0.02], [0.08, 0.04]],
    strike: [[0.5, -0.04], [0.1, 0.04]],
    hit: [[0.12, -0.12], [-0.04, -0.06]],
    clash: [[0.4, -0.04], [0.36, 0.06]],
    cheer: [[0.12, -0.42], [-0.12, -0.42]],
    ko: [[0.2, 0.14], [-0.16, 0.14]],
  }[pose] ?? [[0.2, -0.02], [0.08, 0.04]];
  for (const [gx, gy] of gloves) {
    ctx.fillStyle = '#e8384f';
    ctx.beginPath();
    ctx.arc(dir * gx * h, shoulder + gy * h, glove, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (pose === 'windup' && !still) {
    
    ctx.strokeStyle = f.kind === 'heavy' ? TANGERINE : LEMON;
    ctx.globalAlpha = 0.5 + Math.sin(tick / 5) * 0.25;
    ctx.beginPath();
    ctx.arc(dir * gloves[0][0] * h, shoulder + gloves[0][1] * h, glove * 1.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (sit) {
    
    ctx.fillStyle = LEMON;
    for (let i = 0; i < 3; i += 1) {
      const a = (still ? 0 : tick / 18) + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * headR * 1.1, headY - headR * 0.9 + Math.sin(a) * headR * 0.25, headR * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}





function drawIncoming(ctx, places, attack, slot, labels, windup) {
  const target = 1 - attack.from;
  const w = Math.min(places.box.w * 0.44, places.height * 1.4);
  const x = Math.max(places.box.x + places.pad, Math.min(places.box.x + places.box.w - places.pad - w, places.xs[target] - w / 2));
  const y = places.box.y + places.pad + slot * (places.barH + 4);
  if (y + places.barH > places.ground - places.height) return;
  const total = windup(attack.kind);
  const done = Math.max(0, Math.min(1, 1 - attack.left / total));
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(x, y, w, places.barH, places.barH / 2);
  ctx.fill();
  const closing = attack.left < CLOSING_TICKS &&Math.floor(attack.left / 4) % 2 === 0;
  ctx.fillStyle = closing ? CLOUD : attack.kind === 'heavy' ? TANGERINE : LEMON;
  
  const fill = (w - 4) * done;
  const fromLeft = places.xs[attack.from] < places.xs[target];
  const fillX = fromLeft ? x + 2 : x + w - 2 - fill;
  ctx.beginPath();
  ctx.roundRect(fillX, y + 2, fill, places.barH - 4, (places.barH - 4) / 2);
  ctx.fill();
  if (labels) {
    ctx.font = `800 ${Math.round(places.barH * 0.62)}px ${ROUNDED}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.fillStyle = CLOUD;
    const text = `${attack.kind === 'heavy' ? labels.heavy : labels.light} ${attack.stones}`;
    ctx.strokeText(text, x + w / 2, y + places.barH / 2 + 1, w - 8);
    ctx.fillText(text, x + w / 2, y + places.barH / 2 + 1, w - 8);
  }
}





export function drawFighters(ctx, layout, state, match, labels = null, { still = false, windup = (kind) => (kind === 'heavy' ? 150 : 90) } = {}) {
  const places = fightPlaces(layout);
  if (!places) return;
  const slots = [0, 0];
  for (const attack of match.attacks ?? []) {
    const target = 1 - attack.from;
    drawIncoming(ctx, places, attack, slots[target], labels, windup);
    slots[target] += 1;
  }
  for (const seat of [0, 1]) {
    let f = state.fighters[seat];
    const winding = (match.attacks ?? []).find((a) => a.from === seat);
    if (f.pose === 'idle' && winding) f = { ...f, pose: 'windup', kind: winding.kind };
    const dir = facing(places, seat);
    const x = places.xs[seat] + dir * stepOf(f) * places.height;
    drawChibi(ctx, x, places.ground, places.height, dir, f, seat, state.tick, still);
  }
}

function drawParticle(ctx, layout, p) {
  const f = frameOf(layout, p.frame);
  if (!f) return;
  const x = f.x + p.u * f.scale;
  const y = f.y + p.v * f.scale;
  const size = p.size * f.scale;
  const life = p.left / p.total;
  ctx.globalAlpha = Math.min(1, life * 2.2);
  if (p.kind === 'shard') {
    const gem = p.gem === STONE ? null : GEM[p.gem];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    ctx.fillStyle = gem ? gem.fill : STONE_FILL;
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.6);
    ctx.lineTo(size * 0.9, -size * 0.8);
    ctx.lineTo(size * 0.5, size * 0.8);
    ctx.lineTo(-size * 0.7, size * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-size * 0.4, -size * 0.45, size * 0.6, size * 0.28);
    ctx.restore();
  } else if (p.kind === 'band') {
    const box = layout.wells[p.frame];
    ctx.fillStyle = CLOUD;
    ctx.fillRect(box.x, y - (f.scale * life) / 2, box.w, f.scale * life);
  } else if (p.kind === 'ink') {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.min(0.85, life * 1.6);
    ctx.beginPath();
    
    ctx.ellipse(x, y, size * 1.7, size * 0.7, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'dust') {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, size * (1.6 - life)), 0, Math.PI * 2);
    ctx.fill();
  } else {
    
    ctx.strokeStyle = p.colour;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, size);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - p.vx * f.scale * 2.2, y - p.vy * f.scale * 2.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawRing(ctx, layout, r) {
  const f = frameOf(layout, r.frame);
  if (!f) return;
  const life = r.left / r.total;
  ctx.globalAlpha = Math.min(1, life * 1.5);
  ctx.strokeStyle = r.colour;
  ctx.lineWidth = Math.max(1, r.wide * f.scale * life);
  ctx.beginPath();
  ctx.arc(f.x + r.u * f.scale, f.y + r.v * f.scale, r.r * f.scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

const STAMP_FONT = `900 {s}px ${ROUNDED}`;


function drawWord(ctx, size, layout, w, slot) {
  const fight = typeof w.frame === 'string';
  const places = fight ? fightPlaces(layout) : null;
  if (fight && !places) return;
  const box = fight ? places.box : layout.wells[w.frame];
  const f = fight ? frameOf(layout, w.frame) : null;
  
  const point = fight
    ? { x: f.x, y: places.ground - places.height * (w.seal ? 0.55 : 1.05) }
    : { x: box.x + box.w / 2, y: box.y + box.h * 0.32 };
  const seen = Math.min(w.total - w.left, 8) / 8;
  
  const slam = fight ? 0.85 + seen * 0.15 : 1 + (1 - seen) * 0.8;
  
  const px = (fight ? Math.min(26, box.h * 0.15, box.w / 7) : Math.min(36, box.w / 5.5)) * w.size * (w.seal ? 1 : 0.8);
  ctx.save();
  ctx.font = STAMP_FONT.replace('{s}', Math.round(px));
  const textW = ctx.measureText(w.text).width;
  const halfW = textW / 2 + px * 0.42;
  
  const x = Math.max(box.x + halfW + 4, Math.min(box.x + box.w - halfW - 4, point.x));
  const y = point.y + slot * px * 1.3 - (w.seal ? 0 : (1 - w.left / w.total) * px * 0.7);
  ctx.translate(x, y);
  ctx.scale(slam, slam);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = Math.min(1, (w.left / w.total) * 4);
  if (w.seal) {
    ctx.rotate(-0.05);
    ctx.fillStyle = CANDY;
    ctx.beginPath();
    ctx.roundRect(-halfW, -px * 0.78, halfW * 2, px * 1.56, px * 0.78);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(3, px * 0.1);
    ctx.stroke();
    
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-halfW + px * 0.62, -px * 0.4, px * 0.32, px * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, px / 6);
    ctx.strokeText(w.text, 0, px * 0.04);
    ctx.fillStyle = CLOUD;
    ctx.fillText(w.text, 0, px * 0.04);
  } else {
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, px / 5);
    ctx.strokeStyle = INK;
    ctx.fillStyle = w.colour;
    ctx.strokeText(w.text, 0, 0);
    ctx.fillText(w.text, 0, 0);
  }
  ctx.restore();
}


export function drawFx(ctx, size, layout, state) {
  for (const r of state.rings) if (!r.wait) drawRing(ctx, layout, r);
  for (const p of state.particles) if (!p.wait) drawParticle(ctx, layout, p);
  const slots = new Map();
  for (const w of state.words) {
    if (w.wait) continue;
    const slot = slots.get(w.frame) ?? 0;
    slots.set(w.frame, slot + 1);
    drawWord(ctx, size, layout, w, slot);
  }
}
