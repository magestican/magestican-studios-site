

import { FRIENDS, FRONT, COLOURS } from './friends.js';
import { STONES, clearX, detour, floorAt, floorUnder, nearWay, placeAt, riverAt, rock } from './world.js';
import { leapAfter, place as berth, room, school } from './school.js';
import { ROUND, WELCOME, ending, gather, leads, roundAt, setOut } from './together.js';
import { AGAIN, FINDS, HOOPS, homeOf, nearestFind, through } from './finds.js';

export const SONG_SPEED = 900;      
export const NEAR_STONE = 420;       
export const PULL = 320;            
export const WAKE = 430;            
export const COUNT_GAP = 1.0;       
const SWIM = 430, GRAVITY = 800, SING_REST = 0.45, HELP_AFTER = 10, HELP_AGAIN = 8, REACH = 78;
export const BELL_REST = 6;         


export const FINDS_A_LEG = 4, ROAM_LEAST = 45, ROAM_MOST = 120, LOST = 9, BESIDE = 200;      
const AGAIN_PLAY = 5, ROW_REST = 5;
const GATHER = 2.4, JOY = 3, FILLED = 1.7, QUIET = 3;      

export const echoDelay = (dist) => 2 * dist / SONG_SPEED;
export const wanted = (g) => g.pearls.filter((p) => p.wanted && !p.taken);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const mix = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);


export const asleep = (g) => g.phase === 'seek' || g.phase === 'roam';


function dice(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export function newSea({ seed = 1, done = 0, x = null, y = -330, stones = [], found = [], roam = false } = {}) {
  if (x === null) x = done > 0 && done < FRIENDS.length ? clearX(FRIENDS[done].at[0] - 1000) : 500;      
  const g = {
    t: 0, rand: dice(seed), done, phase: 'seek', since: 0, still: 0, helps: 0, sang: -9, rang: -9,
    d: { x, y, vx: 40, vy: 0, a: 0, flip: 0, air: false }, trail: [], run: 0,
    who: null, friend: null, pod: [], pearls: [], held: [], counted: 0, saidAt: -9, rings: [], echoes: [], due: [], events: [], stones: new Set(stones), riding: false,
    found: new Set(found), open: new Set(), leg: 0, played: {}, popped: {}, chain: { row: -1, n: 0, at: -9 },
  };
  for (let i = 0; i < 260; i++) g.trail.push({ x: x - i * 12, y: y - Math.sin(i * .06) * 30 });
  for (let k = 0; k < done; k++) g.pod.push(berth(g, k));
  g.lit = done >= FRIENDS.length; if (g.lit) g.phase = 'free'; else { place(g); if (roam) wander(g); }
  return g;
}

export { room };

const flukes = (g) => { if (g.who.id !== 'whale') return null; const h = g.who.size / 2; return { p: { x: g.friend.x - .88 * h * Math.cos(g.friend.yaw || 0), y: g.friend.y + .44 * h }, rx: .27 * h, ry: .33 * h }; };

export const HER = 46, WIDE = 96;      
const beside = (rx) => (rx > 300 ? WIDE : HER);
export const spine = (d) => [-74, 0, 74].map((s) => ({ x: d.x + Math.cos(d.a) * s, y: d.y + Math.sin(d.a) * s }));


const nearest = (d, p) => { const c = Math.cos(d.a), s = Math.sin(d.a), u = clamp((p.x - d.x) * c + (p.y - d.y) * s, -74, 74); return { x: d.x + c * u, y: d.y + s * u }; };


function apart(a, b, sx, sy) {
  let u = (b.x - a.x) / sx, v = (b.y - a.y) / sy; const m = Math.hypot(u, v); if (m >= 1) return null;
  if (m < .01) { u = .3; v = .95; } else { u /= m; v /= m; } return { x: u * (1 - m) * sx, y: v * (1 - m) * sy };
}

function place(g) {
  const f = g.who = FRIENDS[g.done]; g.friend = { x: nearWay(f.at[0], g.d.x), y: f.at[1] };
  g.pearls = []; g.held = []; g.counted = 0; g.helps = 0; g.still = 0; g.phase = 'seek'; g.since = 0;
}



function wander(g) { for (const i of g.open) if (dist(homeOf(FINDS[i], g.d.x), g.d) > 1200) g.open.delete(i); g.phase = 'roam'; g.since = 0; g.still = 0; g.leg = 0; }

function call(g) { g.phase = 'seek'; g.since = 0; g.still = 0; g.helps = 0; g.rings.push({ x: g.friend.x, y: g.friend.y, r: 0, own: false }); answer(g, g.friend, dist(g.friend, g.d)); say(g, 'call', { id: g.who.id }); }


function scatter(g) {
  const f = g.who, others = f.colour === 'white' ? 0 : Math.min(3, 1 + (f.n >> 2)), names = Object.keys(COLOURS).filter((c) => c !== 'white' && c !== f.colour);
  const wide = Math.min(f.id === 'whale' ? 420 : 560, 170 + 38 * (f.n + others)), high = f.id === 'whale' ? 560 : 330, own_ = room(f);
  const lo = g.friend.y - high, hi = Math.min(-90, g.friend.y + high);
  for (let i = 0; i < f.n + others; i++) {
    let best = null, most = -1;
    for (let k = 0; k < 40; k++) {
      const p = { x: g.friend.x + (g.rand() * 2 - 1) * wide, y: lo + g.rand() * (hi - lo) };
      const room = Math.min(260, ...g.pearls.map((q) => dist(p, q)), ...(apart(g.friend, p, own_.rx + 110, own_.ry + 90) ? [1] : []));
      if (p.y < floorAt(p.x) + 90 || rock(p.x, p.y, 66, 66)) continue;
      if (room > most) { most = room; best = p; }
    }
    const own = i < f.n; g.pearls.push({ ...best, wanted: own, colour: own ? f.colour : names[Math.floor(g.rand() * names.length)], taken: false, vx: 0, vy: 0, hush: 0, seed: g.rand() });
  }
}

const say = (g, kind, more = {}) => g.events.push({ kind, ...more });

const hushed = (g) => { if (g.t - g.rang < BELL_REST) return true; g.rang = g.t; return false; };


export function sing(g) {
  if (g.t - g.sang < SING_REST) return false;
  g.sang = g.t; const d = g.d;
  if (!d.air) STONES.forEach((s, i) => { const far = dist(d, { x: nearWay(s.x, d.x), y: s.y }); if (far < NEAR_STONE) g.due.push({ at: g.t + far / SONG_SPEED, stone: i }); });
  if (!d.air && open(g)) FINDS.forEach((f, i) => { const far = dist(d, homeOf(f, d.x)); if (far < f.heard) g.due.push({ at: g.t + far / SONG_SPEED, find: i }); });
  if (d.air) { if (!d.flip) d.flip = .001; say(g, 'flip'); return true; }
  g.rings.push({ x: d.x + Math.cos(d.a) * 90, y: d.y + Math.sin(d.a) * 90, r: 0, own: true });
  say(g, 'song');
  const to = calling(g); if (to) { const far = dist(to, d); g.due.push({ at: g.t + far / SONG_SPEED, to, far, wake: to === g.friend && (g.phase === 'roam' || far < WAKE) }); }
  return true;
}


export function calling(g) {
  if (g.phase === 'seek') return g.friend;
  if (g.phase === 'roam') return dist(g.friend, g.d) < room(g.who).rx + BESIDE ? g.friend : nearestFind(g.open, g.d, 1500);
  if (g.phase !== 'count') return null;
  return wanted(g).sort((a, b) => dist(a, g.d) - dist(b, g.d))[0] || null;
}


function ringStone(g, i) {
  const s = STONES[i], x = nearWay(s.x, g.d.x); if (g.stones.has(i)) { say(g, 'chime', { i, x, y: s.y, note: s.note, quiet: hushed(g) }); return; }
  g.stones.add(i); g.rings.push({ x, y: s.y, r: 0, own: false }); say(g, 'stone', { i, x, y: s.y, note: s.note }); if (stonesIn(g, s.place) === 3) say(g, 'bloom', { place: s.place, x, y: s.y });
}

const open = (g) => !g.idle && (asleep(g) || g.phase === 'quiet' || g.phase === 'free');

function find(g, i) {
  if (!open(g)) return; const f = FINDS[i], at = homeOf(f, g.d.x), again = g.open.has(i), fresh = !g.found.has(i); if (again && g.t - (g.played[i] ?? -99) < AGAIN_PLAY) return; g.played[i] = g.t;
  if (again) { say(g, 'again', { i, ...at, quiet: hushed(g) }); return; }
  g.open.add(i); g.found.add(i); g.leg++; g.still = 0; g.rings.push({ ...at, r: 0, own: false }); say(g, 'find', { i, find: f.kind, ...at, n: g.leg, fresh });
}

function explore(g, was) {
  if (!open(g)) return; const d = g.d; g.close ||= new Set();
  FINDS.forEach((f, i) => { const by = dist(d, homeOf(f, d.x)); if (by < f.touch) { if (!g.close.has(i)) { g.close.add(i); find(g, i); } } else if (by > f.touch + 120) g.close.delete(i); });
  HOOPS.forEach((h, i) => {
    if (g.t - (g.popped[i] ?? -99) < AGAIN || !through(h, was, d)) return; g.popped[i] = g.t; g.still = 0;
    const c = g.chain, on = c.row === h.row && g.t - c.at < ROW_REST; g.chain = { row: h.row, n: on ? c.n + 1 : 1, at: g.t }; say(g, 'hoop', { i, x: nearWay(h.x, d.x), y: h.y, a: h.a, n: g.chain.n }); if (g.chain.n === 5) say(g, 'row', { x: d.x, y: d.y });
  });
}
export const stonesIn = (g, place) => { let n = 0; for (const i of g.stones) if (STONES[i].place === place) n++; return n; };

export const lightOf = (g, place) => (g.lit ? 1.4 : 0) || Math.min(1.4, .62 + .03 * FINDS.filter((f, i) => f.place === place && g.found.has(i)).length + .21 * stonesIn(g, place) + .12 * FRIENDS.filter((f, k) => k < g.done && placeAt(f.at[0]) === place).length);

function answer(g, to, far, help = false) { g.echoes.push({ help, x: to.x, y: to.y, fx: to.x, fy: to.y, t: 0, dur: Math.max(.15, far / SONG_SPEED) }); }

function swim(g, input, dt) {
  const d = g.d;
  if (d.air) {
    d.vy -= GRAVITY * dt; if (d.flip) d.flip = Math.min(1, d.flip + dt / .75);
  } else {
    if (input) {
      input = way(g, input); const dx = input.x - d.x, dy = input.y - d.y, far = Math.hypot(dx, dy) || 1, v = SWIM * (input.fast || 1) * (input.on ? 1 : clamp((far - 20) / 130, 0, 1)), k = 1 - Math.exp(-dt * 3.2);
      d.vx += (dx / far * v - d.vx) * k; d.vy += (dy / far * v - d.vy) * k;
    } else { const k = Math.exp(-dt * .75); d.vx *= k; d.vy *= k; }
    const low = floorUnder(d.x, 74) + 130 - d.y; if (low > 0) d.vy += low * 9 * dt + Math.max(0, -d.vy) * Math.min(1, dt * 8);
  }
  const was = d.y; d.x += d.vx * dt; d.y += d.vy * dt; ride(g, input, dt); d.y = Math.max(d.y, floorAt(d.x) + 40);
  if (!d.air && was <= 0 && d.y > 0) {      
    d.air = true; d.vy = clamp(d.vy * 1.35, 540, 800); if (Math.abs(d.vx) < 200) d.vx = (d.vx < 0 ? -1 : 1) * 200; if (g.riding) { d.vy = 800; d.vx = 420; g.riding = false; } say(g, 'leap', { x: d.x, v: d.vy }); leapAfter(g, g.phase === 'finale');
  } else if (d.air && d.y <= 0) { d.air = false; d.flip = 0; say(g, 'splash', { x: d.x, v: -d.vy }); d.vy *= .72; d.y = -.5; }
  if (g.friend && !asleep(g)) { const own = room(g.who), her = beside(own.rx); for (const at of spine(d)) { const by = apart(g.friend, at, own.rx + her, own.ry + her); if (by) { const far = Math.hypot(by.x, by.y), k = Math.min(1, 620 * dt / far); d.x += by.x * k; d.y += by.y * k; if (input && !d.air && (input.x - d.x) * (g.friend.x - d.x) > 0) { const way = input.y < g.friend.y - own.ry * .6 ? -1 : 1; d.y += way * 210 * dt; if (d.vy * way < 120) d.vy = way * 120; } } } if (!d.air) d.y = clamp(d.y, floorAt(d.x) + 40, was <= 0 ? 0 : 1e9); }
  if (!d.air) for (const at of spine(d)) { const by = rock(at.x, at.y, HER, HER); if (!by) continue; const most = Math.max(620, Math.hypot(d.vx, d.vy) * 1.2) * dt; d.x += clamp(by.x, -most, most); d.y += clamp(by.y, -most, most); if (by.y * d.vy < 0) d.vy *= 1 - Math.min(1, dt * 9); if (by.x * d.vx < 0) d.vx *= 1 - Math.min(1, dt * 9); }
  const v = Math.hypot(d.vx, d.vy); if (v > 26) { let turn = Math.atan2(d.vy, d.vx) - d.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const by = turn * (1 - Math.exp(-dt * (d.air ? 9 : 5.5))); d.a += by; d.turn = by / dt; } else d.turn = 0;
  const last = g.trail[0], gone = dist(last, d); if (gone > 12) { g.trail.unshift({ x: d.x, y: d.y }); if (g.trail.length > 260) g.trail.pop(); g.run += gone; }
}


const way = (g, input) => { const c = detour(g.d, input, HER); return c ? { ...input, ...c, on: true } : input; };



function ride(g, input, dt) {
  const d = g.d, r = d.air || g.join || g.phase === 'finale' || (input && input.x < d.x - (input.on ? 0 : 40)) ? null : riverAt(d.x), much = r ? r.much * Math.exp(-(((d.y - r.y) / 120) ** 2)) : 0;
  if (much < .08) { g.riding = false; return; } if (!g.riding && much > .3) { g.riding = true; say(g, 'ride', { x: d.x, y: d.y }); }
  d.x += PULL * much * dt; d.y += (r.steep * PULL * 1.15 + (r.y - d.y) * (input ? .5 : 1.4)) * much * dt;
}


function others(g, dt) {
  const w = g.friend, d = g.d; if (w) { if (asleep(g)) w.look = w.yaw = 0; else { if (Math.abs(d.x - w.x) > 60) w.look = d.x < w.x && !FRONT.includes(g.who.id) ? Math.PI : 0; w.yaw = mix(w.yaw || 0, w.look || 0, 1 - Math.exp(-dt * 2)); } }      
  g.awake = w && !asleep(g) ? { x: w.x, y: w.y, ...room(g.who) } : null; const tail = g.awake && flukes(g), wide = (a) => (a.rx > 300 ? WIDE : HER);
  const j = g.join; return [{ she: true, vx: d.vx, vy: d.vy, near: (a) => ({ ...nearest(d, a), rx: wide(a), ry: wide(a) }) }, ...(g.awake ? [g.awake] : []), ...(j ? [{ not: j.k, x: j.x, y: j.y, rx: j.rx * .9, ry: j.ry * .9 }] : []), ...(tail ? [{ ...tail.p, rx: tail.rx, ry: tail.ry }] : [])];
}

export function step(g, input, dt) {
  g.events = []; g.t += dt; g.since += dt;
  const led = g.phase === 'finale', was = { x: g.d.x, y: g.d.y }; swim(g, g.join ? { ...roundAt(g.join, 0, g.join.t + .35), fast: 1.6 } : led && g.end ? leads(g) : g.phase === 'joy' && dist(g.d, g.friend) > room(g.who).rx + 260 ? { x: g.friend.x + Math.sign(g.d.x - g.friend.x) * (room(g.who).rx + 190), y: g.friend.y, fast: 1.5 } : input, dt); explore(g, was);      
  if (asleep(g)) g.friend.x = nearWay(g.friend.x, g.d.x);      
  for (const r of g.rings) r.r += SONG_SPEED * dt; g.rings = g.rings.filter((r) => r.r < 1900);
  g.due = g.due.filter((e) => { if (g.t < e.at) return true; if (e.stone !== undefined) ringStone(g, e.stone); else if (e.find !== undefined) find(g, e.find); else if (e.wake && asleep(g)) { if (g.unmade) return true; begin(g); } else if (!e.wake) answer(g, e.to, e.far); return false; });
  g.echoes = g.echoes.filter((e) => { e.t += dt; const u = Math.min(1, e.t / e.dur); e.x = e.fx + (g.d.x - e.fx) * u; e.y = e.fy + (g.d.y - e.fy) * u; if (u < 1) return true; say(g, 'echo', { x: e.fx, y: e.fy, quiet: e.help || hushed(g) }); return false; });

  if (g.phase === 'roam') g.still += dt;
  if (g.phase === 'seek' || g.phase === 'count') {
    g.still += dt;
    if (g.still > HELP_AFTER) { g.still = HELP_AFTER - HELP_AGAIN; g.helps++; const to = calling(g); if (to) { g.rings.push({ x: to.x, y: to.y, r: 0, own: false }); answer(g, to, dist(to, g.d), true); say(g, 'hum', { x: to.x, y: to.y, first: g.helps === 1 }); } }
  }
  school(g, dt, others(g, dt));
  if (g.phase === 'seek') { if (!g.idle && dist(g.d, g.friend) < room(g.who).rx + 150) begin(g); }
  else if (g.phase === 'roam') { if (!g.idle && ((g.leg >= FINDS_A_LEG && g.since > ROAM_LEAST) || g.since > ROAM_MOST)) call(g); }
  else if (g.phase === 'gather') { if (g.since > GATHER) { g.phase = 'count'; g.since = 0; g.still = 0; scatter(g); say(g, 'ask', { id: g.who.id, n: g.who.n, colour: g.who.colour }); } }
  else if (g.phase === 'count') count(g, dt);
  else if (g.phase === 'joy') { if (!g.filled && g.since > FILLED) { g.filled = true; say(g, 'filled', { x: g.friend.x, y: g.friend.y }); } if (g.since > JOY) join(g); }
  else if (g.phase === 'join') { const j = g.join; j.t += dt; if (j.t > ROUND && !j.met) { j.met = true; g.pod[j.k].new = 1.5; say(g, 'joined', { id: g.who.id, n: g.done }); } if (j.t > ROUND + WELCOME) { g.join = null; g.phase = 'quiet'; g.since = 0; } }
  else if (g.phase === 'quiet') { if (g.since > QUIET) { place(g); wander(g); say(g, 'sleeper', { id: g.who.id }); } }
  else if (g.phase === 'finale') { if (!g.end) gather(g); if (ending(g, say)) { g.end = null; g.phase = 'free'; g.since = 0; say(g, 'free'); } }
  return g;
}


function join(g) {
  const k = g.done; const way = Math.cos(g.friend.yaw || 0) < 0 ? -1 : 1; g.pod[k] = { x: g.friend.x, y: g.friend.y, vx: 0, vy: 0, way, turn: way }; g.done++; g.pearls = []; g.friend = null; g.filled = false; g.since = 0; say(g, 'join', { id: g.who.id, k });
  if (g.done >= FRIENDS.length) { g.phase = 'finale'; g.pod[k].new = 3; say(g, 'finale'); } else { g.phase = 'join'; g.join = setOut(g, k, room(g.who, g.who.pod)); }
}


function begin(g) { if (g.unmade) return; g.phase = 'gather'; g.since = 0; g.still = 0; g.helps = 0; say(g, 'gather', { id: g.who.id }); }

function count(g, dt) {
  const d = g.d, nose = { x: d.x + Math.cos(d.a) * 60, y: d.y + Math.sin(d.a) * 60 };
  for (const p of g.pearls) {
    if (p.taken) continue; p.hush -= dt;
    p.x += p.vx * dt; p.y = clamp(p.y + p.vy * dt, floorAt(p.x) + 80, -70); { const by = rock(p.x, p.y, 40, 40); if (by) { p.x += by.x; p.y += by.y; } } p.vx *= Math.exp(-dt * 2); p.vy *= Math.exp(-dt * 2);
    const near = Math.min(dist(p, d), dist(p, nose));
    if (p.wanted) {
      if (g.helps > 2) { const far = dist(p, d) || 1; p.x += (d.x - p.x) / far * 70 * dt; p.y += (d.y - p.y) / far * 70 * dt; }      
      if (near < REACH) { p.taken = true; g.held.push(p); g.still = 0; g.helps = 0; say(g, 'take', { x: p.x, y: p.y }); }
    } else if (near < REACH) {
      const dx = p.x - d.x, dy = p.y - d.y, far = Math.hypot(dx, dy) || 1; p.vx = dx / far * 330; p.vy = dy / far * 330 + 20;
      if (p.hush <= 0) { p.hush = 2.5; say(g, 'other', { colour: p.colour, x: p.x, y: p.y }); }
    }
  }
  if (g.held.length && g.t - g.saidAt >= COUNT_GAP) {
    const p = g.held.shift(); p.counted = ++g.counted; g.saidAt = g.t; g.still = 0; say(g, 'count', { n: g.counted, of: g.who.n, x: p.x, y: p.y, colour: p.colour });
    if (g.counted >= g.who.n) { g.phase = 'joy'; g.since = 0; say(g, 'awake', { id: g.who.id }); }
  }
}
