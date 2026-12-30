


import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { looksAt, pathAt } from './beatmap.js';
import { landY } from './land.js';
import { bridgeY, groundAt, smooth } from './road.js';
import { AHEAD, EARLY, placeOf, STONE, seenAt, stoneX } from './sim.js';
import { crowd } from './skins.js';
import { createTape } from './tape.js';

const [M, P, Q, S, E] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Euler()];
const put = (
   mesh,
   i,
   p,
   r,
   s,
) => mesh.setMatrixAt(i, M.compose(P.set(p[0], p[1], p[2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), S.set(s[0], s[1], s[2])));

const HOME = 0.42; 

const BEHIND = -0.5;
const SHEET = 0.6; 
const BESIDE = -1.35; 

const SILK = { r: 0.13, gap: 0.7, colors: ['#fffaf0', '#e8564e'] };
const [TAIL, NOSE] = [1.6, 1.6];
const STRANDS = 3; 

const DEEP = { crew: 1.6, sample: 1.9 };

const BOWLED = { lasts: 1.5, ahead: 13, up: 13, turns: 1.6 };
const STONE_R = 0.85;

export const GOLD = '#ffb800';
const PRIZE = 1.3; 
const FADES = 0.25; 


export function createCast(map, { crew, sceneAt }) {
  const { shift, clock, hill, lead } = map;
  const { beat } = clock;
  const group = new THREE.Group();
  
  const rowOf = ( i) => map.finds.findIndex((f) => f.at.includes(i));
  
  const things = [
    ...map.things.map((th, i) => ({ th, i, find: rowOf(i), own: -1, hitAt: -1, gone: false })),
    ...map.finds.flatMap((f, find) => f.things.map((th, own) => ({ th, i: own, find, own, hitAt: -1, gone: false }))),
  ];
  
  const gold = new THREE.Color(GOLD).multiplyScalar(1.6);
  
  let finds = [];
  const goneAt = map.finds.map(() => -1);
  
  const prize = { t: -9, x: 0, y: 0 };
  
  function shine( [x, y, z],  t) {
    const k = (((clock.beatAt(t) + 0.15) % 1) + 1) % 1;
    const r = 0.75 + 0.75 * k;
    show('ringing', [x, y, z - 0.25], [0, 0, k], [r, r, 1 - k], gold);
  }
  const isGold = ( o) => o.find >= 0 && finds[o.find]?.state !== 2;
  const make = ( name,  n, shadow = true, shade = 1, level = 0) => {
    const m = crowd(name, Math.max(1, n), { shade, level });
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = shadow;
    group.add(m);
    return m;
  };
  const isCrew = ( th) => th.kind === 'bug' || th.kind === 'bounce';
  
  const SLOTS = 64;
  
  const ROUND = ['bug', 'bugright', 'bugcase', 'ant'];
  const white = new THREE.Color('#ffffff');
  
  const mesh = {};
  const own = new Set(shift.places.flatMap((p) => [p.block, p.stone]).filter((n) => n !== undefined));
  for (const name of own) mesh[name] = make(name, SLOTS, true, 2);
  for (const name of ['bug', 'bugright', 'bugcase', 'tack', 'bell', 'wings', 'sheet', 'done', 'tray', 'ant', 'tapecase', 'ringing']) {
    mesh[name] = make(name, SLOTS, !['wings', 'ringing'].includes(name), 2, ROUND.includes(name) ? 1 : 0);
  }
  for (const name of shift.samples) mesh[name] = make(name, SLOTS, false);
  for (const m of Object.values(mesh)) m.count = 0;
  
  const show = (
     name,
     p,
     r,
     s,
     tint = white,
  ) => {
    const m = mesh[name];
    if (m.count >= SLOTS) return;
    m.setColorAt(m.count, tint);
    put(m, m.count++, p, r, s);
  };

  
  const standsAt = ( th,  t) => {
    if (th.kind === 'sample') return (th.air ? th.y : (groundAt(map, th.x, t) ?? th.y)) + 0.8;
    if (th.kind === 'bounce') return th.y - 1.18; 
    if (th.air && isCrew(th)) return th.y - 0.1;
    return groundAt(map, th.x, t) ?? th.y;
  };
  
  const dip = (f) => (f < 0 || f > 1 ? 0 : Math.exp(-5 * f) * Math.cos(f * 16));

  
  function coworker( o,  t,  pulse) {
    const { th } = o;
    const golden = isGold(o);
    const tint = golden ? gold : crew[o.i % crew.length];
    const s = 1.2;
    const f = o.hitAt < 0 ? -1 : t - o.hitAt;
    const carries = th.kind === 'bounce';
    const z = th.deep ? DEEP.crew : carries ? -0.4 : BESIDE;
    
    const down = carries ? 0.45 * (dip(f) + 0.6 * dip(t - th.t + lead)) : 0;
    const leaves = carries ? 0 : Math.max(0, f - 0.35);
    const x = seenAt(th) + leaves * 2.4;
    const hop = th.air ? 0.1 * Math.sin(t * 7 + th.x) : 0.16 * pulse + (f > 0 && f < 0.4 ? Math.sin((f / 0.4) * Math.PI) * 0.5 : 0);
    const y = (th.air ? standsAt(th, t) : (groundAt(map, x, t) ?? standsAt(th, t))) + hop - down;
    const faces = leaves > 0 ? Math.PI : 0;
    const fat = [s * (1 + pulse * 0.06), s * (1 - pulse * 0.06), s];
    show(leaves > 0 ? 'bugright' : 'bug', [x, y, z], [0, 0, 0], fat);
    show('bugcase', [x, y, z], [0, faces, 0], fat, tint);
    if (th.air && !th.deep)
      show('wings', [x, y + (carries ? -0.25 : 0), z], [0, faces, 0], [s * 1.3, s * 1.3, s * (1 + 0.5 * Math.sin(t * 40))]);
    if (carries) show('tray', [x + 0.05, y + 0.92, z], [0, 0, 0.03 * Math.sin(t * 5 + th.x)], [1.25, 1, 1]);
    const top = y + (carries ? 1.15 : 0.95);
    if (f < 0) {
      if (golden) shine([x, y + 0.6, z], t);
      if (!carries)
        show(
          'sheet',
          [x - 0.1, top + 0.06 * pulse, z + 0.2],
          [0, 0.12, 0.06 * Math.sin(t * 4 + th.x)],
          [1.15, 1.15, 1.15],
          golden ? gold : white,
        );
      return;
    }
    
    const k = Math.min(1, f / SHEET);
    const up = Math.sin(k * Math.PI);
    const front = th.deep ? 0.7 : -0.3; 
    const big = 1.1 + 1.3 * up;
    show('done', [x + (carries ? 0.6 : 0.2) * up, top + 1.35 * up, z + front], [0, 0, -0.18 * up], [big, big, big]);
  }

  function place(
     o,
     t,
     pulse,
     card,
  ) {
    const { th } = o;
    
    if (o.own >= 0 && o.hitAt < 0 && finds[o.find]?.state === 2 && t > goneAt[o.find] + FADES) return;
    if (isCrew(th)) {
      coworker(o, t, pulse);
      return;
    }
    const y = standsAt(th, t);
    if (th.kind === 'sample') {
      const f = o.hitAt < 0 ? 0 : (t - o.hitAt) / HOME;
      if (o.gone && (f >= 1 || o.hitAt === 0)) return;
      
      const k = f * f;
      const golden = isGold(o);
      const s = ((golden ? 1.7 : 1.25) + 0.15 * pulse) * (1 - 0.6 * k);
      const z = th.deep ? DEEP.sample : BEHIND;
      if (golden && !o.gone) shine([seenAt(th), y, z], t);
      show(
        shift.samples[Math.floor(th.bar / 2) % shift.samples.length],
        [
          seenAt(th) + (card.x - seenAt(th)) * k,
          y + (card.y - y) * k + Math.sin(f * Math.PI) * 0.8,
          z + (card.z - 0.1 - z) * Math.max(0, 2 * f - 1) ** 2,
        ],
        [0, 0.45 * Math.sin(t * 2 + th.x), 0.12 * Math.sin(t * 3 + th.x) + f * 7],
        [s, s, s],
        golden ? gold : white,
      );
    } else if (th.kind === 'bell') {
      const [f, g] = [t - th.t, t - th.t + lead]; 
      const press = 0.3 * Math.max(0, dip(f)) + 0.2 * Math.max(0, dip(g));
      show('bell', [seenAt(th), y, 0], [0, 0, 0.05 * dip(f)], [1.15, 1.15 * (1 - press), 1.15]);
      for (const [a, n] of [
        [f, 3],
        [g, 1],
      ])
        for (let i = 0; i < n; i++) {
          const k = (a - i * 0.12) / 0.7;
          if (k > 0 && k < 1) show('ringing', [seenAt(th), y + 0.5, -0.5], [0, 0, k], [0.6 + 3 * k, 0.6 + 3 * k, 1 - k]);
        }
    } else if (th.kind === 'kick') rolls(o, t);
    else hazard(o, t);
  }

  
  function rolls({ th, hitAt }, t) {
    const name = sceneAt(th.x + 0.1).stone;
    if (!name || (t > hitAt + STONE.rolls * beat + 0.5 && hitAt >= 0)) return;
    const x = hitAt < 0 ? seenAt(th) : stoneX(beat, hitAt, t) + AHEAD.kick + EARLY.kick * RUN_SPEED;
    show(name, [x, hill(x) + STONE_R * 0.95, 0.1], [0, 0, (th.x - x) / STONE_R], [STONE_R, STONE_R, STONE_R]);
  }

  
  function hazard({ th, hitAt }, t) {
    const name = th.kind === 'block' ? (sceneAt(th.x + 0.1).block ?? 'tack') : 'tack';
    const f = hitAt < 0 ? 0 : t - hitAt;
    if (f > BOWLED.lasts) return;
    const x = placeOf(th, hitAt < 0 ? t : hitAt) + AHEAD[th.kind];
    const s = th.kind === 'block' ? 1 : 1.1;
    const z = th.kind === 'block' ? -0.55 : 0; 
    const trot = th.charge ? 0.12 * Math.abs(Math.sin((t / beat) * Math.PI * 2)) : 0;
    const high = f * BOWLED.up - 15 * f * f;
    show(
      name,
      [x + f * BOWLED.ahead, (groundAt(map, x, t) ?? hill(x)) + trot + high, z - f * 2],
      [0, 0, -f * BOWLED.turns * Math.PI * 2],
      [s, s, s],
    );
  }

  
  const bridges = map.bridges.map((b) => {
    if (sceneAt((b.x0 + b.x1) / 2).crossing === 'tape') {
      const tape = createTape(map, b);
      tape.mesh.name = 'road';
      tape.mesh.userData.plain = tape.plain;
      group.add(tape.mesh);
      return { b, tape, links: 0, body:  (null) };
    }
    const links = Math.ceil((b.x1 - b.x0 + TAIL + NOSE) / SILK.gap);
    const body = make('silk', links * STRANDS);
    for (const x of [b.x0 - TAIL, b.x1 + NOSE]) {
      const pin = make('pushpin', 1);
      pin.setColorAt(0, crew[x < b.x0 ? 0 : crew.length - 1]);
      put(pin, 0, [x, hill(x) - 0.25, -0.75], [0.1, 0, x < b.x0 ? 0.3 : -0.3], [2.6, 2.6, 2.6]);
    }
    const [ca, cb] = SILK.colors.map((c) => new THREE.Color(c));
    for (let i = 0; i < links * STRANDS; i++) body.setColorAt(i, i % STRANDS ? ca : cb);
    return { b, tape: null, links, body };
  });

  
  function weave( o,  t,  pulse) {
    const { b, body } = o;
    if (!body) return;
    const line = ( x) =>
      x < b.x0 ? hill(x) + (b.x0 - x) * 0.45 : x > b.x1 ? hill(x) + (x - b.x1) * 0.45 : bridgeY(map, b, x, t);
    const at = ( x,  s) => {
      const a = x * 1.5 + (s * Math.PI * 2) / STRANDS;
      const tie = smooth(0, 1.5, Math.min(x - b.x0 + TAIL, b.x1 + NOSE - x));
      return [x, line(x) - 0.2 + Math.sin(a) * 0.15 * tie, Math.cos(a) * 0.34 * tie - 0.75 * (1 - tie)];
    };
    const fat = SILK.r * (1 + 0.15 * pulse);
    for (let i = 0; i < o.links; i++)
      for (let s = 0; s < STRANDS; s++) {
        const p = at(b.x0 - TAIL + i * SILK.gap, s);
        const q = at(b.x0 - TAIL + (i + 1) * SILK.gap, s);
        const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        const mid = [0, 1, 2].map((k) => (p[k] + q[k]) / 2);
        const turn = [0, -Math.atan2(q[2] - p[2], q[0] - p[0]), Math.atan2(q[1] - p[1], q[0] - p[0])];
        put(body, i * STRANDS + s, mid, turn, [long * 1.12, fat, fat]);
      }
    body.instanceMatrix.needsUpdate = true;
  }
  
  function crewOf(
     b,
     t,
     pulse,
     boltX,
  ) {
    const y = ( x,  z) => landY(map, map.bridges, x, z);
    const busy = boltX > b.x0 && boltX < b.x1 ? 1 : 0;
    const cx = b.x0 - 4.6;
    show('tapecase', [cx, y(cx, -2.6) - 0.1, -2.6], [0, 0, 0.03 * busy * Math.sin(t * 30)], [3, 3, 3]);
    for (const i of [0, 1, 2]) {
      const [xl, xr] = [cx - 2.1 - i * 1.5, b.x1 + 1.6 + i * 1.5];
      const lean = 0.12 + 0.1 * pulse;
      const heave = Math.abs(Math.sin((t / beat + i * 0.33) * Math.PI)) * 0.16;
      show('ant', [xl, y(xl, -2.4) + heave, -2.4 - 0.2 * i], [0, 0, -lean], [1.15, 1.15, 1.15]);
      if (boltX > b.x1) show('ant', [xr, y(xr, -1.9) + heave, -1.9 - 0.2 * i], [0, 0, lean], [1.15, 1.15, 1.15]);
    }
  }

  
  const giants = shift.giants.map(([name, from, to, z, size, speed, tint]) => {
    const m = make(name, 1);
    const tray = name === 'bugright' ? make('tray', 1) : null;
    const shell = make(tray ? 'bugcase' : 'shell', 1); 
    shell.setColorAt(0, new THREE.Color(tint));
    return { m, tray, shell, name, z, size, speed, t0: clock.at(from, 0), t1: clock.at(to, 0) };
  });
  const moths = shift.fliers.map(([from, to, z, high, size, tint]) => {
    const body = make('moth', 1);
    const wing = make('wing', 2);
    for (const i of [0, 1]) wing.setColorAt(i, new THREE.Color(tint).multiplyScalar(i ? 0.72 : 1));
    return { body, wing, z, high, size, t0: clock.at(from, 0), t1: clock.at(to, 0) };
  });
  function moveGiants( t) {
    for (const g of giants) {
      const on = t > g.t0 - 3 && t < g.t1 + 3;
      g.m.visible = on;
      if (g.tray) g.tray.visible = on;
      g.shell.visible = on;
      if (!on) continue;
      
      const mid = (g.t0 + g.t1) / 2;
      const x = RUN_SPEED * mid + (t - mid) * g.speed;
      const y = landY(map, [], x, g.z);
      const lean = Math.atan2(landY(map, [], x + 2, g.z) - landY(map, [], x - 2, g.z), 4);
      const step = Math.sin((t / beat) * Math.PI);
      const foot = y - 0.03 * g.size + (g.tray ? Math.abs(step) * 0.05 * g.size : 0);
      const tall = g.size * (1 - 0.03 * step);
      put(g.m, 0, [x, foot, g.z], [0, 0, lean], [g.size * (1 + 0.03 * step), tall, g.size]);
      g.m.instanceMatrix.needsUpdate = true;
      
      if (g.tray) put(g.shell, 0, [x, foot, g.z], [0, Math.PI, -lean], [g.size * (1 + 0.03 * step), tall, g.size]);
      else put(g.shell, 0, [x, foot, g.z], [0, 0, lean + 0.025 * step], [g.size, tall, g.size]);
      g.shell.instanceMatrix.needsUpdate = true;
      if (g.tray) {
        put(g.tray, 0, [x - 0.05 * g.size, foot + 0.74 * tall, g.z], [0, 0, lean], [g.size * 0.9, g.size * 1.4, g.size * 0.8]);
        g.tray.instanceMatrix.needsUpdate = true;
      }
    }
    for (const h of moths) {
      const on = t > h.t0 && t < h.t1;
      h.body.visible = h.wing.visible = on;
      if (!on) continue;
      const k = (t - h.t0) / (h.t1 - h.t0);
      const x = RUN_SPEED * t + 26 - 52 * k;
      const y = hill(x) + h.high + Math.sin(t * 1.7) * 0.9;
      const flap = Math.sin((t / beat) * Math.PI * 2);
      
      put(h.body, 0, [x, y, h.z], [0, 0.25, 0.14], [h.size, h.size, h.size]);
      for (const i of [0, 1])
        put(h.wing, i, [x, y, h.z], [i ? -0.55 - 0.3 * flap : 0.75 + 0.45 * flap, 0.25, 0.14], [h.size, h.size, h.size]);
      h.body.instanceMatrix.needsUpdate = h.wing.instanceMatrix.needsUpdate = true;
    }
  }

  
  function boltAt(t) {
    const x = RUN_SPEED * (t + lead);
    const end = RUN_SPEED * clock.at(shift.song.bars, 1); 
    const at = Math.min(x, end);
    const y = ( s) => (s < map.length - 0.2 ? pathAt(map, s) : hill(RUN_SPEED * s));
    const [here, soon] = [y(at / RUN_SPEED), y(at / RUN_SPEED + 0.03)];
    
    const f = looksAt(map, t);
    const first = f && (f.things[0] ?? map.things[f.at[0]]);
    const looks = first ? Math.atan2( (first.y) + 0.8 - here, Math.max(1.5, first.x - at)) : null;
    return { x: at, y: here, vy: (soon - here) / 0.03, waits: x > end, looks };
  }

  return {
    group,
    boltAt,
    hit( th,  t) {
      const o =  (things.find((k) => k.th === th));
      o.gone = true;
      o.hitAt = t;
    },
    
    found(x, y, t) {
      Object.assign(prize, { t, x, y });
    },
    
    reset( met,  rows) {
      prize.t = -9;
      for (const o of things) {
        o.gone = (o.own < 0 ? met[o.i] : rows[o.find].met[o.own]) === 1 && !['bell', 'tack', 'block'].includes(o.th.kind);
        o.hitAt = o.gone ? 0 : -1;
      }
    },
    
    update(t, pulse, card, rows) {
      finds = rows;
      rows.forEach((f, i) => {
        if (f.state !== 2) goneAt[i] = t;
      });
      const x = RUN_SPEED * Math.min(t, map.length);
      for (const m of Object.values(mesh)) m.count = 0;
      for (const o of things) if (o.th.x > x - 26 && o.th.x < x + 44) place(o, t, pulse, card);
      const k = (t - prize.t) / PRIZE;
      if (k >= 0 && k < 1) {
        
        const away = smooth(0.55, 1, k);
        const from = [RUN_SPEED * t, prize.y + 2.6 + 0.6 * smooth(0, 0.3, k), 0.6];
        const big = (0.5 + 2 * smooth(0, 0.25, k)) * (1 - 0.7 * away);
        show(
          'done',
          [from[0] + (card.x - from[0]) * away, from[1] + (card.y - from[1]) * away, from[2] + (card.z - 0.1 - from[2]) * away],
          [0, 0, 0.1 * Math.sin(t * 9)],
          [big, big, big],
          gold,
        );
      }
      const bolt = boltAt(t);
      for (const o of bridges) {
        const near = o.b.x1 > x - 40 && o.b.x0 < x + 60;
        if (o.body) o.body.visible = near;
        if (o.tape) o.tape.mesh.visible = near;
        if (!near) continue;
        if (o.tape) {
          o.tape.update(t, bolt.x);
          crewOf(o.b, t, pulse, bolt.x);
        } else weave(o, t, pulse);
      }
      for (const m of Object.values(mesh)) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      moveGiants(t);
    },
  };
}


export const pulseAt = (clock, t) => {
  const b = clock.beatAt(t);
  return Math.exp(-5 * (b - Math.floor(b)));
};
