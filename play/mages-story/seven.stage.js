

import * as I from './ink.js';
import { rgb } from './gl.js';
const { CYAN, GREEN, VIOLET, PALE, WARM, GOLD, GREY } = I, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pulse = (t, k = 1) => .5 + .5 * Math.sin(t * k);
const over = a => a.state === 'hurt' || a.state === 'gone', NIGHT = [.01, .015, .04];


export const PART = { eye: [], cog: [], flame: [[430, 410, 90], [510, 480, 90]], moon: [[480, 520, 70], [575, 580, 70]], rib: [[880, 210, 200], [660, 210, 190]], wing: [], sun: [] };

export const POSE = {
  eye: a => ({ shift: a.state === 'open' ? [0, 26] : [0, 0], swell: { tell: .10, look: .15, open: -.04 }[a.state] || 0, own: a.state === 'open' ? .5 : a.state === 'look' ? 1.3 : 1 }),
  cog: a => ({ shift: [0, a.state === 'open' ? 60 : a.state === 'blow' ? 170 : 0], swell: a.state === 'open' ? .14 : 0 }),
  flame(a) {
    if (a.state === 'rest' || over(a)) return { shift: [0, 0] };
    const down = a.state !== 'tell', x = a.aim;
    return { shift: [clamp((x - 470) * .75, -200, 330), down ? 30 : -50], to: [[x - 38, down ? 690 : 330], [x + 42, down ? 700 : 370]], own: a.state === 'open' ? .3 : 1 };
  },
  moon(a) {
    if (a.state === 'hang') return { shift: [0, -40], own: 0 };
    if (a.state === 'rest' || over(a)) return { shift: [0, 0] };
    const down = a.state === 'blow', x = a.aim; return { shift: [clamp((x - 530) * .8, -160, 260), down ? 70 : -30], to: down ? [[x - 48, 690], [x + 48, 700]] : [] };
  },
  rib: a => ({ shift: [0, a.state === 'tell' ? 46 : 0], to: a.state === 'blow' ? [[500, 690], [610, 660]] : [], own: a.state === 'tell' ? .45 : 1, swell: a.state === 'tell' ? -.12 : 0 }),
  wing: a => ({ shift: a.state === 'gone' ? [0, 0] : [clamp(a.hx - 700 - a.dir * 140, ...(a.dir > 0 ? [-570, 125] : [-380, 315])), 0], face: -a.dir }),      
  sun: a => ({ shift: [0, 0], swell: { tell: .13, open: .07, hold: .10 }[a.state] || 0, own: ['tell', 'hold', 'open'].includes(a.state) ? 1.25 : 1 }),
};
export const FAST = { eye: [], cog: ['blow'], flame: ['fall', 'blow'], moon: ['blow'], rib: ['blow'], wing: ['tell', 'lead'], sun: [] };



const pour = (i, h, c) => { for (let n = 0; n < 200; n++) { const y = h * Math.random() ** .8; i.dot(I.bell(5 + y * .06), y, i.tint(n, y, { colors: c }), I.rand(.4, 1.2), I.rand(.15, .7), y / h * .9, [I.bell(4), 0]); } };
const dust = (i, w, c) => { for (let n = 0; n < 420; n++) { const x = I.rand(-w / 2, w / 2); i.dot(x * 1.15, -Math.abs(I.bell(44)), i.tint(x, n, { colors: c }), I.rand(.5, 1.6), I.rand(.2, 1.1), Math.random() * .3, [x, 0]); } };
const line = (i, w, c = WARM) => i.path([[-w / 2, 0], [w / 2, 0]], c, 1.8, .8, 1, 1.4, .6);

const TEAR = I.bend([[0, -40], [-10, -10], [-17, 10], [0, 26], [17, 10], [10, -10], [0, -40]]);
const OWLS = [CYAN, CYAN, VIOLET, GOLD];

function owl(i, pts, m) {
  for (let n = 0; n < pts.length; n += 3) {
    const x = pts[n] / 10, y = pts[n + 1] / 10 * (m < 0 ? -.52 : 1), gold = pts[n + 2] === 3;
    i.dot(x + (m < 0 ? I.bell(.4) : 0), y, rgb(OWLS[pts[n + 2]]), I.rand(.45, .95) * (gold ? 1.2 : 1), I.rand(.2, .75) * (gold ? 1.7 : 1) * (m < 0 ? .8 : 1));
  }
}
const STANDS = I.bend([[-2, -118], [-14, -108], [-13, -68], [-19, -32], [-27, 0], [-13, 0], [-2, -44], [11, 0], [26, 0], [13, -32], [13, -70], [15, -106], [5, -118]], 5);
const KNEELS = I.bend([[-4, -78], [-18, -70], [-16, -42], [-36, -36], [-39, -4], [-48, 0], [-26, 0], [-24, -22], [-4, -18], [4, 0], [42, 0], [43, -6], [17, -13], [17, -44], [14, -70], [5, -78]], 5);

function fallen(i, kneels) {
  const c = { colors: [CYAN, VIOLET, VIOLET], span: 60 }, [x, y] = kneels ? [-12, -87] : [-4, -130], body = kneels ? KNEELS : STANDS;
  i.fill(body, 240, c, .55); i.path(body, c, 1.7, .7, .9, .5, .6); i.path(I.bend([[x - 9, y + 5], [x - 10, y - 5], [x, y - 11], [x + 10, y - 5], [x + 9, y + 8], [x - 3, y + 9]]), PALE, 1.5, .7, 1, .3, .8);
  i.path(I.bend([[x - 7, y - 11], [x + 2, y - 19], [x + 14, y - 14], [x + 20, y + 2]]), GOLD, 1.5, .8, 1.1, .8, .7);      
  const s = kneels ? -46 : -26, top = kneels ? -146 : -170; i.path([[s, 2], [s, top]], PALE, 1.9, .6, .8, .3, .5); i.path([[s, top - 20], [s - 6, top], [s + 6, top], [s, top - 20]], PALE, 1.3, .7, 1.2, .2, .9); i.path([[-13, y + 34], [s, y + 40]], c, 1.6, .7, .9, .4, .5);
}


export const DRAW = {
  eye({ v, act, put, on, moving, to, ticks }) {
    const sunk = act.stones.map((_, i) => act.down.includes(i) ? 1 : 0); let look = 0;
    ticks.push(dt => { act.stones.forEach((_, i) => { if (act.down.includes(i)) sunk[i] = moving() ? Math.min(1, sunk[i] + dt / 1.1) : 1; }); look = to(look, on('look') ? 1 : 0, dt, on('look') ? 14 : 4); });
    v.ink(i => { i.fill(TEAR, 420, { colors: [CYAN, PALE] }, 1.2); i.path(TEAR, PALE, 1.6, .8, 1.3, .4, .9); }, () => { const f = clamp(act.t / .55); return put(615 + ((act.tear ?? 615) - 615) * f, 440 + 235 * f * f, { alpha: on('open') ? 1.3 : 0, s: 1 + (moving() ? .08 * Math.sin(v.age * 5) : 0) }); });
    for (const [i, s] of act.stones.entries()) v.ink(n => dust(n, 130, [PALE, GREEN]), () => put(s, 736, { t: sunk[i] * 1.2, alpha: sunk[i] < 1 && sunk[i] > 0 ? 1.4 * (1 - sunk[i]) : 0 }));
    return { ground(g) {
      const edge = act.state === 'look' || act.state === 'open' ? Math.max(-120, act.state === 'open' ? -120 : act.front) : 1300, low = 615 + (edge - 615) / .852, warn = on('tell') ? .4 * clamp(act.t) : 0;
      sunk.forEach((n, i) => { if (n) { g.patch(i, clamp(n * 4)); g.piece(i, 250 * n * n, 1); } });
      g.beam([603, 627, 290], [low, 1330, 800], [.62, .95, .42], .42 * look, { soft: 26, fade: [1, .7], ends: [.12, .3] }); g.beam([low, 1330, 690], [low, 1330, 832], [.75, 1, .5], .34 * look, { soft: 40, ends: [.4, .5] });
      g.beam([-140, act.cobra + 2, 655], [-140, act.cobra + 34, 840], [.01, .05, .02], Math.max(warn, .74 * look), { dark: true, soft: 60, ends: [.45, .3] });      
      act.stones.forEach((s, i) => { if (!act.down.includes(i)) { g.beam([s - 58, s + 58, 704], [s - 78, s + 78, 826], [.01, .05, .02], Math.max(warn, .74 * look), { dark: true, soft: 10, ends: [.1, .5] }); if (look > .02) g.piece(i, 0, look); } });
    } };
  },
  cog({ v, act, put, on, moving }) {
    for (const p of act.pipes) v.ink(i => { for (let n = 0; n < 520; n++) { const k = n % 7, h = (k + 1) / 7, a = I.rand(0, 6.28), r = (10 + 30 * h) * Math.random() ** .3, x = 16 * h * Math.sin(k * 2.4) + r * Math.cos(a); i.dot(x, -150 * h + r * .8 * Math.sin(a), i.tint(x, n, { colors: [PALE, CYAN, PALE] }), I.rand(.4, 1.1), I.rand(.15, .8) * (1.2 - h), h * .8, [I.bell(7), 0]); } },
      () => { const b = on('rest') ? act.beat : 9; return put(p, 702, { t: clamp(b / .22), alpha: b < .6 ? 1.2 * clamp((.6 - b) / .4) : 0 }); });
    v.ink(i => i.path(I.arc(0, 0, 200), { colors: [GOLD, WARM, CYAN], span: 90 }, 1.6, .8, 1, 2, .6), () => { const b = on('rest') ? act.beat : 9; return put(605, 420, { s: .9 + b * .8, alpha: b < .7 ? 1 - b / .7 : 0 }); });      
    v.ink(i => line(i, 300), () => put(550, 712, { alpha: act.clear && !over(act) ? .5 + .9 * pulse(act.t, moving() ? 14 : 0) : 0 }));
    v.ink(i => dust(i, 320, [GOLD, PALE, CYAN]), () => put(550, 712, { t: clamp(act.t / .4), alpha: on('blow') ? 1.5 * clamp(1 - act.t / .7) : 0 }));
    return { swell: () => on('rest') && moving() ? .075 * Math.exp(-act.beat * 5) : 0, ground(g) {
      const b = on('rest') ? act.beat : 9;
      if (b < 1.1) for (const p of act.pipes) for (let k = 0; k < 7; k++) {
        const t = clamp(b / .95 - k * .055), r = 16 + 44 * t + 5 * (k % 3); if (t <= 0) continue;
        g.glow(p + 22 * t * Math.sin(k * 2.4 + t * 2), 700 - (175 - 17 * k) * Math.sqrt(t), r * 1.5, r * 1.3, rgb('#cfe6f2'), .42 * (1 - t) * Math.min(1, t * 8));
      }
      g.beam([420, 680, 694], [390, 710, 744], NIGHT, act.clear && !over(act) ? .7 : 0, { dark: true, soft: 24, ends: [.3, .3] }); } };
  },
  flame({ v, act, put, on, moving, ring, ticks }) {
    const top = [485, 515, 480], order = act.hard ? [0, 2, 0] : [2, 0, 1], used = () => [3, 2, 1].filter(l => l > act.life).map(l => order[l - 1]).filter(i => !order.slice(0, act.life).includes(i)), sunk = act.stones.map((_, i) => used().includes(i) ? 1 : 0);
    ticks.push(dt => used().forEach(i => { sunk[i] = moving() ? Math.min(1, sunk[i] + dt / 1.1) : 1; }));
    const ready = i => !over(act) && !on('open', 'blow') && act.stones[i] === act.ready, turn = k => moving() ? (v.age * .75 + k) % 1 : .7;
    act.stones.forEach((x, n) => {
      for (const k of [0, .5]) v.ink(i => pour(i, 700 - top[n], [WARM, GREY, '#ff9d5c']), () => { const t = turn(k); return put(x - 26, top[n], { t: t * 1.6, alpha: ready(n) ? 1.5 * Math.sin(Math.PI * t) : 0 }); });
      v.ink(i => dust(i, 150, [GREY, WARM]), () => put(x, 736, { t: sunk[n] * 1.2, alpha: sunk[n] < 1 && sunk[n] > 0 ? 1.5 * (1 - sunk[n]) : 0 }));
    });
    ring(() => act.aim, () => act.from);
    
    v.ink(i => { for (let n = 0; n < 1500; n++) { const a = I.rand(0, 6.28), r = Math.random() ** .5; i.dot(190 * r * Math.cos(a), 150 * r * Math.sin(a), i.tint(n, 0, { colors: [GREY, PALE, GREY, '#b08d78'] }), I.rand(.8, 2.2), I.rand(.03, .22), Math.random() * .4, [I.bell(30), -260]); } }, () => put(act.aim, 560, { t: clamp(act.t / .5), alpha: on('open') ? .95 * clamp((act.stays - act.t) / .6) : 0 }));
    v.ink(i => dust(i, 220, ['#ff9d5c', WARM]), () => put(act.aim, 735, { t: clamp(act.t / .35), alpha: on('blow') ? 1.5 * clamp(1 - act.t / .7) : 0 }));
    return { ground(g) {
      sunk.forEach((n, i) => { if (n) { g.patch(i, clamp(n * 4)); g.piece(i, 270 * n * n, 1); } });
      act.stones.forEach((x, i) => { if (ready(i)) g.glow(x, 610, 130, 190, rgb('#ff8a3c'), .30 + .22 * pulse(v.age, moving() ? 3 : 0)); });
      if (on('open')) g.beam([act.aim - 120, act.aim + 120, 330], [act.aim - 190, act.aim + 190, 760], [.05, .04, .05], .72, { dark: true, soft: 110, ends: [.35, .15] });
    } };
  },
  moon({ v, act, put, on, moving, ring, owl: pts }) {
    act.owls.forEach((x, n) => {
      const mine = () => act.true === n, float = () => moving() ? 9 * Math.sin(v.age * 1.1 + n * 2) : 0, there = () => on('hang') ? clamp(act.t * 2.2) : on('tell') ? clamp(1 - act.t * 3) : 0;
      v.ink(i => owl(i, pts, 1), () => put(x, 420 + float(), { alpha: 1.15 * there() }));
      v.ink(i => owl(i, pts, -1), () => put(x + (moving() ? 2.5 * Math.sin(v.age * 2.3) : 0), 750 - float() * .2, { alpha: mine() && act.flat ? 1.5 * clamp((act.t - act.still) * 2.5) : 0 }));
      for (const k of [0, .5]) v.ink(i => i.path(I.arc(0, 0, 1).map(([a, b]) => [a * 100, b * 15]), { colors: [PALE, CYAN], span: 60 }, 1.8, .8, 1, 1, .7), () => { const t = moving() ? (v.age * .9 + k) % 1 : k; return put(x, 758, { s: .25 + 1.1 * t, alpha: on('hang') && !act.flat ? 1.3 * Math.sin(Math.PI * t) : 0 }); });      
    });
    ring(() => act.aim, () => act.from);
    v.ink(i => dust(i, 220, [PALE, CYAN]), () => put(act.aim, 730, { t: clamp(act.t / .35), alpha: on('blow') ? 1.5 * clamp(1 - act.t / .7) : 0 }));
    return { ground(g) { if (on('hang')) for (const [n, x] of act.owls.entries()) { g.glow(x, 420, 130, 120, rgb('#b9c9ff'), .18); if (act.flat && act.true === n) g.beam([x - 62, x + 62, 722], [x - 62, x + 62, 782], NIGHT, .6, { dark: true, soft: 26, ends: [.3, .3] }); } } };
  },
  rib({ v, act, put, on, moving, fade }) {
    const [a, b] = act.strip, mid = (a + b) / 2;
    act.waits.forEach((_, n) => {
      const sway = () => moving() ? Math.abs(Math.sin(v.age * 8)) * 4 : 0, led = () => act.with === n;
      v.ink(i => fallen(i, true), () => put(act.waits[n] ?? 0, 730, { alpha: act.waits[n] !== null && !led() ? 1.1 : 0 }));
      v.ink(i => fallen(i, false), () => led() ? put(act.comp, 728 - sway(), { alpha: 1.3 }) : { ...put(330 - 62 * act.home.indexOf(n), 722), alpha: act.home.includes(n) ? 1 : 0 });
    });
    v.ink(i => { for (let n = 0; n < 1300; n++) { const x = I.rand(20, 1200); if (x > a - 6 && x < b + 6) continue; i.dot(x, 738 + I.bell(9), i.tint(x, n, { colors: [PALE, GREY, VIOLET] }), I.rand(.5, 1.5), I.rand(.1, .8)); } }, () => put(0, 0, { alpha: on('gone') ? .3 : .8 }));      
    for (const x of [a, b]) v.ink(i => i.path([[0, -14], [0, 26]], WARM, 1.6, .8, 1, 1, .7), () => put(x, 732, { alpha: on('tell') ? .5 + pulse(act.t, moving() ? 14 : 0) : .25 }));
    v.ink(i => dust(i, 190, [PALE, VIOLET]), () => put(mid, 738, { t: clamp(act.t / .35), alpha: on('blow') ? 1.7 * clamp(1 - act.t / .7) : 0 }));
    for (const k of [1, .7]) v.ink(i => i.path(I.arc(0, 0, 1).map(([x, y]) => [x * 82 * k, y * 24 * k]), { colors: [GOLD, WARM], span: 60 }, 1.5, .9, 1.2, 1.2, .8), () => put(act.mast, 736, { alpha: on('gone') ? 0 : on('open') ? 1.7 : act.with !== null ? .7 : .2, s: on('open') && moving() ? 1 + .08 * Math.sin(v.age * 6) : 1 }));
    return { ground(g) {
      g.beam([a, b, 716], [a - 8, b + 8, 766], NIGHT, on('tell') ? .2 + .4 * clamp(act.t / 1.2) : .22 * (on('gone') ? 0 : 1), { dark: true, soft: 30, ends: [.4, .4] });
      if (on('blow')) g.beam([620, 980, 240], [a, b, 745], [.62, .45, 1], .6 * clamp(1 - act.t / .55), { soft: 60, fade: [.1, 1], ends: [.4, .05] });
      if (on('open')) g.beam([act.mast - 8, act.mast + 8, 60], [act.mast - 70, act.mast + 70, 752], [1, .82, .45], .34, { soft: 26, fade: [.3, 1], ends: [.1, .1] });
    } };
  },
  wing({ v, act, on, put, to, moving, ticks }) {
    let shut = 0, x = act.hx; ticks.push(dt => { shut = to(shut, on('gone') ? 0 : clamp(act.out / 3), dt, 6); x = to(x, act.hx, dt, 12); });
    for (const k of [1, .72]) v.ink(i => i.path(I.arc(0, 0, 1).map(([a, b]) => [a * act.wide * k, b * 20 * k]), { colors: [GOLD, WARM, GREEN], span: 80 }, 1.9, .8, 1, 1.6, .6), () => put(x, 716, { alpha: on('gone') ? 0 : k === 1 ? 1 : .5 }));
    
    v.ink(i => { for (let n = 0; n < 90; n++) { const s = n / 89 * 150; i.dot(s, I.bell(3), i.tint(s, 0, { colors: [GOLD, WARM] }), I.rand(.5, 1.3), 1 - s / 170, s / 150); } }, () => ({ ...put(x + act.dir * act.wide, 716, { turn: act.dir > 0 ? 0 : Math.PI }), alpha: on('tell', 'lead') ? .9 : 0, t: moving() ? (v.age * .8) % 1.6 : 1 }));
    return { ground(g) {
      const w = act.wide, live = on('gone') ? 0 : 1; g.beam([x - 34, x + 34, 440], [x - w, x + w, 748], [1, .84, .42], .30 * live, { soft: 34, fade: [.5, 1], ends: [.1, .12] }); g.glow(x, 720, w * 1.35, 54, rgb('#ffd98a'), .5 * live);
      for (const m of [-1, 1]) g.beam(m < 0 ? [-300, x - w * .55, -200] : [x + w * .55, 1600, -200], m < 0 ? [-300, x - w, 900] : [x + w, 1600, 900], NIGHT, (.22 + .68 * shut) * live, { dark: true, soft: 90 });
    } };
  },
  sun({ v, act, put, on, moving, to, ticks }) {
    const done = act.faces.map((_, i) => i < act.turned ? 1 : 0), lit = act.faces.map(() => 0); let dark = 0;
    ticks.push(dt => {
      act.faces.forEach((x, i) => { done[i] = to(done[i], i < act.turned ? 1 : 0, dt, 2.2); lit[i] = to(lit[i], on('open', 'hold') && x !== act.dark ? 1 : on('tell') && x !== act.dark ? .22 : 0, dt, 9); }); dark = to(dark, on('tell') ? .55 : on('open', 'hold') ? .88 : 0, dt, 9);
    });
    act.faces.forEach((x, n) => { for (const k of [0, .5]) v.ink(i => pour(i, 744 - act.high[n] - 40, [PALE, GREY, WARM]), () => { const t = moving() ? (v.age * .8 + k) % 1 : .7; return put(x + 14, act.high[n] + 40, { t: t * 1.6, alpha: !over(act) && !on('open') && act.faces[Math.min(2, act.turned)] === x ? 1.2 * Math.sin(Math.PI * t) : 0 }); }); });
    return { ground(g) {
      done.forEach((n, i) => g.patch(i, n)); const much = .5 + .5 * act.life / 3;
      act.faces.forEach((x, i) => { g.beam([640, 696, 370], [x - 122, x + 122, 806], [1, .74, .32], .46 * much * lit[i], { soft: 26, fade: [.35, 1], ends: [.3, .25] }); g.glow(x, 760, 170, 60, rgb('#ffc36a'), .5 * lit[i] * much); });
      if (!over(act)) g.beam([act.dark - 92, act.dark + 92, 694], [act.dark - 116, act.dark + 116, 822], [.05, .02, .07], .82 * dark, { dark: true, soft: 24, ends: [.4, .45] });
    } };
  },
};
