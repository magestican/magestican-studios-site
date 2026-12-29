

import * as I from './ink.js';
import * as SEVEN from './seven.stage.js';
const { CYAN, GREEN, VIOLET, PALE, WARM } = I, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const FLOOR = 735, HANG = 526;                                                 


const PART = { tree: [[440, 450, 120], [600, 480, 120]], web: [[235, 490, 120], [323, 591, 80]], wave: [], ...SEVEN.PART };
const WHALE = { rest: [200, -20], tell: [170, -90], blow: [60, -70], open: [330, 225] };

const POSE = {
  ...SEVEN.POSE,
  wave: a => ({ shift: WHALE[a.state] || WHALE.rest, to: [] }),
  tree(a) {
    if (['rest', 'hurt', 'gone'].includes(a.state)) return { shift: [0, 0], to: [null, null] };
    const fell = a.state !== 'tell', high = i => [a.hands[i] + (i ? 150 : -90), i ? 372 : 400], low = i => [a.hands[i], FLOOR], shift = [clamp((a.ring - 380) * .6, -160, 260), 0];
    if (!a.turn) return { shift, to: [0, 1].map(fell ? low : high) };
    return { shift, to: a.part ? [low(0), fell ? low(1) : high(1)] : [fell ? low(0) : high(0), [a.ring + 230, 300]] };      
  },
  web(a) {
    if (['stab', 'open', 'blow'].includes(a.state)) return { shift: [clamp((a.at - 330) * .8, -150, 400), 40], to: [[a.at, 715], null] };
    return { shift: [0, 0], to: [a.state === 'tell' || a.state === 'listen' ? [265, 380] : null, null] };
  },
};
const FAST = { ...SEVEN.FAST, wave: [], tree: ['fall', 'blow'], web: ['stab', 'blow'] };
const THREADS = [[116, 643, 168, 226], [217, 617, 205, 35], [278, 738, 26, 335], [356, 643, 417, 0], [507, 695, 698, 0], [596, 747, 808, 0], [747, 730, 1016, 96]];

const FINGER = [[-46, 6, 62, -14], [-17, 14, 84, -5], [14, 14, 80, 6], [43, 4, 58, 17]];      
function hand(i, m) {                                                          
  const c = { colors: [GREEN, GREEN, CYAN], span: 80 }, palm = I.bend([[-30, -96], [-44, -60], [-62, -20], [-60, 10], [0, 24], [58, 10], [60, -20], [44, -60], [30, -96]]);
  i.fill(palm, 900, c, .9); i.path(palm, c, 1.5, .8, 1.2, .8, .6);
  for (const [x, y, l, b] of FINGER) {                                         
    const f = I.bend([[x - 13, y - 12], [x - 14 + b * .4, y + l * .34], [x - 10 + b, y + l * .66], [x - 2 + b * 1.5, y + l], [x + 10 + b * 1.2, y + l * .66], [x + 14 + b * .4, y + l * .34], [x + 13, y - 12]]);
    i.fill(f, 300, c, 1.1); i.path(f, { colors: [PALE, GREEN], span: 40 }, 1.5, .8, 1.2, .5, .6); for (const t of [.34, .66]) i.path([[x - 10 + b * t, y + l * t - 2], [x + b * t, y + l * t + 3], [x + 10 + b * t, y + l * t - 2]], PALE, 1.6, .7, 1, .4, .7);
    i.path(I.bend([[x * .55, -78], [x * .8, -34], [x, y - 8]]), PALE, 2, .7, .8, .8, .5);
  }
  const thumb = I.bend([[m * 44, -62], [m * 76, -44], [m * 96, -8], [m * 92, 24], [m * 80, 6], [m * 66, -14], [m * 52, -18]]); i.fill(thumb, 260, c, 1.1); i.path(thumb, { colors: [PALE, GREEN], span: 40 }, 1.5, .8, 1.2, .5, .6);
}
function arm(i) {                                                              
  const c = { colors: [GREEN, CYAN, GREEN, VIOLET], span: 90 }, w = x => 46 - 18 * Math.sin(Math.PI * x / 300) - x * .03, edge = m => Array.from({ length: 31 }, (_, n) => [n * 10, m * w(n * 10)]);
  i.fill([...edge(1), ...edge(-1).reverse()], 1500, c, .75); for (const m of [1, -1]) i.path(edge(m), c, 1.8, .8, 1.1, 1.2, .5);
  for (let r = 0; r < 4; r++) i.path(Array.from({ length: 61 }, (_, n) => [n * 5, .8 * w(n * 5) * Math.sin(n * .11 + r * 1.57)]), { colors: [PALE, GREEN], span: 70 }, 2.2, .8, .8, .7, .4);
}

const BACK = I.bend([[720, 0], [560, -26], [400, -66], [250, -112], [120, -152], [30, -172], [-50, -166], [-108, -134], [-132, -88], [-122, -56]]), FACE = I.bend([[-122, -56], [-104, -88], [-70, -108], [-30, -104], [4, -78], [14, -44], [0, -16], [-30, 0]]);
function crest(i, m) {                                                         
  const c = { colors: [CYAN, GREEN, CYAN, PALE], span: 150 }, p = a => a.map(([x, y]) => [x * m, y]), at = (l, t) => l[Math.min(l.length - 1, Math.round(t * (l.length - 1)))];
  i.fill(p([...BACK, ...FACE]), 5200, c, .95, (x, y) => .25 + .75 * Math.min(1, -y / 120));
  i.path(p(BACK), { colors: [PALE, CYAN], span: 90 }, 1.4, 1, 1.3, 1.6, .8); i.path(p(FACE), PALE, 1.4, .9, 1.2, .8, .8);
  for (let r = 1; r < 8; r++) { const k = r / 8; i.path(p(I.bend(Array.from({ length: 12 }, (_, n) => { const t = n / 11, a = at(BACK, 1 - t), b = at(FACE, t); return [a[0] + (b[0] + 60 * t - a[0]) * k * (1 - .75 * t), a[1] + (b[1] * (1 - t) - a[1]) * k]; }))), c, 2.4, .7, .9, .8, .4); }      
  for (let n = 0; n < 9; n++) { const q = at(BACK, .74 + .26 * n / 8), l = 16 + 16 * Math.random(); i.path(p(I.bend([q, [q[0] - l * .8, q[1] + 2], [q[0] - l * 1.1, q[1] + l * .8], [q[0] - l * .5, q[1] + l]])), PALE, 1.5, .9, 1.4, .6, .8); }      
  for (let n = 0; n < 420; n++) i.dot((-96 + I.bell(44)) * m, -140 + I.bell(30), i.tint(n, 0, { colors: [PALE, CYAN] }), I.rand(.5, 1.6), I.rand(.3, 1.1)); for (let n = 0; n < 500; n++) i.dot((-10 + I.bell(60)) * m, -Math.abs(I.bell(13)), i.tint(n, 0, { colors: [PALE] }), I.rand(.5, 1.4), I.rand(.2, .9));
}


export function stageAct(v, nation, act, F, { cam, moving, feet, bundle, owl }) {
  const part = PART[nation], on = (...s) => s.includes(act.state), S = { calm: 1 }, lean = nation === 'tree' ? .22 : 1, ticks = []; let fade = 0, more = null, was = act.state, since = 9;
  const put = (x, y, { s = 1, turn = 0, t = 1, alpha = 1 } = {}) => { const c = cam(); return { x: c.x + x * c.s, y: c.y + y * c.s, s: c.s * s, turn, t, alpha }; };
  const want = () => { const { shift: s, to = [], swell = 0, own = 1, face = 1 } = POSE[nation](act), p = { shift: s, to }; return [...p.shift, ...part.flatMap(([x, y], i) => p.to[i] || [x + p.shift[0], y + p.shift[1]]), swell, own, face]; };
  const to = (x, goal, dt, speed) => moving() ? x + (goal - x) * (1 - Math.exp(-dt * speed)) : goal;
  act.pose ||= want();
  S.tick = dt => {
    const w = want(), speed = FAST[nation].includes(act.state) ? 22 : 5; act.pose = act.pose.map((p, i) => to(p, w[i], dt, speed));
    for (const f of ticks) f(dt); since += dt; if (act.state !== was) { was = act.state; since = 0; }
    fade = to(fade, on('rest', 'hurt', 'gone') ? 0 : 1, dt, 6); S.calm = to(S.calm, nation === 'web' && on('listen') ? 0 : 1, dt, 7);
  };
  S.fight = freed => {
    const [sx, sy, ...ends] = act.pose, [swell, own, face] = act.pose.slice(-3);
    return { beast: [...F.mouth, F.reach, swell + (more?.swell?.() || 0)], own, face, mid: F.mid, lunge: [0, 0, freed], bare: 1, shift: [sx, sy],
      pull: part.length ? part.flat() : [0, 0, 1, 0, 0, 1], by: part.length ? part.flatMap(([x, y], i) => [ends[2 * i] - x - sx, ends[2 * i + 1] - y - sy].map(n => n * lean)) : [0, 0, 0, 0] };
  };

  const loop = k => i => i.path(I.arc(0, 0, 1).map(([x, y]) => [x * 100 * k, y * 22 * k]), { colors: [GREEN, PALE], span: 60 }, 1.5, .9, 1.2, 1.2, .8);
  
  const ring = (x, from) => { for (const k of [1, .66]) v.ink(loop(k), () => { const still = act.t >= from() || on('fall'); return put(x(), feet(x()) + 9, { s: still || !moving() ? 1 : 1 + .12 * Math.sin(act.t * 14 + k * 5), alpha: on('tell', 'fall') ? (still ? 1.5 : .6 * clamp(act.t * 5)) : 0 }); }); };
  more = SEVEN.DRAW[nation]?.({ v, act, put, on, moving, feet, to, ring, ticks, owl, fade: () => fade }) || null; if (more?.ground) S.ground = more.ground;

  if (nation === 'wave') {
    v.ink(i => i.path(Array.from({ length: 60 }, (_, n) => { const x = 318 + 212 * n / 59; return [x, feet(x) + 3]; }), { colors: [PALE, WARM], span: 90 }, 1.8, .8, 1, 1, .7), () => put(0, 0, { alpha: on('tell', 'blow') ? .35 + .9 * fade : .35 }));
    for (const m of [1, -1]) {
      const mine = () => (act.part ? -1 : 1) === m;
      v.ink(i => crest(i, m), () => put(act.front, FLOOR + 74 * clamp(1.5 - Math.abs(act.front - 424) / 120), { alpha: on('blow') && mine() ? 1 : 0 }));
      
      v.ink(i => { for (let n = 0; n < 90; n++) { const x = I.rand(-60, 900), y = I.rand(672, 790), l = I.rand(30, 110); i.path([[x, y], [x + l, y + I.rand(-2, 2)]], CYAN, 3, .7, I.rand(.4, 1), .6, .3); } },
        () => { const t = clamp(act.t / act.tell); return put(m * 320 * t * t, 0, { alpha: on('tell') && mine() ? .9 * Math.sin(Math.PI * (t * .92 + .04)) : 0 }); });
    }
  }

  if (nation === 'tree') {
    ring(() => act.ring ?? 0, () => act.from); v.ink(loop(1), () => put(act.ring ?? 0, FLOOR, { s: 1 + since * 3, alpha: on('blow') ? 1.6 * clamp(1 - since / .5) : 0 }));      
    for (const n of [0, 1]) {
      const end = () => [act.pose[2 + 2 * n] + (act.turn ? 0 : (n ? 34 : -34) * fade), act.pose[3 + 2 * n]], root = () => [[540, 330], [690, 350]][n].map((p, i) => p + act.pose[i]);
      v.ink(arm,
        () => { const [x, y] = root(), [a, b] = end(), dx = a - x, dy = b - 130 - y; return put(x, y, { s: Math.hypot(dx, dy) / 300, turn: Math.atan2(dy, dx), alpha: .8 * fade }); });
      v.ink(i => hand(i, n ? -1 : 1), () => put(end()[0], end()[1] - 40, { s: .86, alpha: .95 * fade }));
    }
  }

  if (nation === 'web') {
    THREADS.forEach(([x, y, a, b], n) => v.ink(i => i.path([[0, 0], [a - x, b - y]], { colors: [VIOLET, PALE, VIOLET, CYAN], span: 160, seed: n }, 4, .6, .8, .8, .35),
      () => put(x, y, { turn: moving() ? S.calm * .016 * Math.sin(v.age * (.7 + n * .11) + n) : 0, alpha: on('gone') ? .5 * clamp(1 - since) : on('listen') ? 1.7 : .5 })));
    
    v.ink(i => { for (const [x, y, a, b] of THREADS) for (let n = 0; n < 260; n++) { const t = n / 260, X = x + (a - x) * t + I.bell(.4), Y = y + (b - y) * t; i.dot(X, Y, i.tint(X, Y, { colors: [WARM, PALE] }), I.rand(.4, .9), .9, t, [X, Y]); } },
      () => { const t = act.caught && on('stab', 'blow') ? act.t + (on('blow') ? .3 : 0) : 9; return put(0, 0, { t: clamp(t / .45), alpha: 1.1 * clamp(1.8 - t * 1.8) }); });
    const shape = i => { i.path(I.arc(0, 0, 1).map(([x, y]) => [x * 32, y * 54]), VIOLET, 1.8, .8, 1, 1, .6); for (let r = -3; r < 4; r++) { const w = 32 * Math.sqrt(1 - (r / 4) ** 2); i.path([[-w, r * 13 - 5], [0, r * 13 + 5], [w, r * 13 - 3]], PALE, 2.4, .6, .8, .8, .5); } };
    const told = () => on('listen') && !act.turn, sway = () => !moving() ? 0 : told() ? 16 * Math.sin(act.t * 7) : 3 * S.calm * Math.sin(v.age * .8);
    const lies = () => act.fallen !== null && !on('rest', 'hurt', 'gone'), drop = () => { const t = on('listen') ? clamp(act.t / .35) : 1; return -200 + (FLOOR - 55 + 200) * t * t; };
    const cut = (x, y) => { const c = cam(); return [bundle(), [c.x + (393 + x) * c.s, c.y + y * c.s, 69 * c.s, 615 * c.s], {}]; };
    v.pics.push(() => cut(sway(), 0), () => lies() ? cut(act.fallen - 427, drop() - HANG) : null);
    v.ink(shape, () => put(427 + sway(), HANG, { alpha: told() ? 1.5 : .35 })); v.ink(shape, () => put(act.fallen ?? 0, drop(), { alpha: lies() ? 1.5 : 0 }));
  }
  return S;
}
