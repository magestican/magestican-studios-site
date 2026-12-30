


import { ATTACK, T } from 'duel/data.js';
import { wrap } from 'duel/rules.js';

const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
const LEGS = /^(hips|thigh|shin|foot)/; 

export const FADE = {
  idle: 6, walk_fwd: 9, walk_back: 9, turn: 8, skim_fwd: 9, skim_back: 9, hover: 5, rise: 7, fall: 5,
  soar_fwd: 7, soar_back: 7, soar_left: 7, soar_right: 7, rush: 14, tumble: 9, kneel: 12, vent: 9,
  wind: 18, cut: 34, charge: 34, stagger: 34, land: 26,
};
const LAG = 0.72; 
const AT_ONCE = ['cut', 'charge', 'stagger', 'land', 'wind'];
const SHOTS = ['gun', 'shot', 'racks', 'chest', 'dash'];
export const AIR = 2.5; 

function flight(u, sp) { 
  const go = clamp(sp / 26, 0, 1), a = wrap(Math.atan2(u.vx, u.vz) - u.yaw), c = Math.cos(a), s = Math.sin(a), sum = Math.abs(c) + Math.abs(s), up = clamp(u.vy / 16, -1, 1), out = {};
  const put = (n, v) => { if (v > 1e-3) out[n] = v; };
  put(c > 0 ? 'soar_fwd' : 'soar_back', go * Math.abs(c) / sum); put(s > 0 ? 'soar_left' : 'soar_right', go * Math.abs(s) / sum);
  put(up > 0 ? 'rise' : 'fall', (1 - go) * Math.abs(up)); put('hover', (1 - go) * (1 - Math.abs(up)));
  return out;
}


export function choose(u, m) {
  const sp = Math.hypot(u.vx, u.vz), act = u.act, k = act && act.k, one = n => ({ trunk: { [n]: 1 }, legs: { [n]: 1 } });
  if (u.down) return one(u.air ? 'tumble' : 'kneel');
  const high = u.y > AIR, fly = u.air || u.boosting || sp > 18;
  const legs = high ? flight(u, sp) : fly ? { [m.back ? 'skim_back' : 'skim_fwd']: 1 } : sp > 1.5 ? { [m.back ? 'walk_back' : 'walk_fwd']: 1 } : Math.abs(m.spin) > 12 * RAD ? { turn: 1 } : { idle: 1 };
  let blow = null;
  if (u.stagger > 0 || u.clash < T.clash.from) blow = 'stagger';
  else if (k === 'cut' || k === 'charge' || k === 'rush') blow = act.t < 0 ? 'wind' : k;
  else if (u.vent > 0) blow = 'vent';
  else if (!fly && m.land < 1 && (u.land > 0 || sp < 4)) blow = 'land';
  if (!blow) return { trunk: legs, legs };
  if (blow === 'rush') return one('rush');
  return { trunk: { [blow]: 1 }, legs: high ? legs : { [blow]: 1 } }; 
}



export function sweep(at, steps) {
  const n = at.length, out = []; if (n < 2) return at;
  const curve = (p, q, r, s, t) => { const c = k => .5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t * t * t); return { x: c('x'), y: c('y'), z: c('z') }; };
  const long = at.map(([a, z]) => Math.hypot(z.x - a.x, z.y - a.y, z.z - a.z)), way = at.map(([a, z], i) => ({ x: (z.x - a.x) / (long[i] || 1), y: (z.y - a.y) / (long[i] || 1), z: (z.z - a.z) / (long[i] || 1) }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < steps; j++) {
    const t = j / steps, I = [Math.max(0, i - 1), i, i + 1, Math.min(n - 1, i + 2)], a = curve(...I.map(k => at[k][0]), t), d = curve(...I.map(k => way[k]), t), l = (long[i] + (long[i + 1] - long[i]) * t) / (Math.hypot(d.x, d.y, d.z) || 1);
    out.push([a, { x: a.x + d.x * l, y: a.y + d.y * l, z: a.z + d.z * l }]);
  }
  out.push(at[n - 1]); return out;
}


function around(c, t) {
  const n = c.samples, f = c.loop ? (((t % 1) + 1) % 1) * n : clamp(t, 0, 1) * (n - 1), i = Math.min(Math.floor(f), n - 1);
  return [c.rows[i], c.rows[c.loop ? (i + 1) % n : Math.min(i + 1, n - 1)], f - i];
}

function add(out, o, a, b, i, f, w) {
  const x = a[i] + (b[i] - a[i]) * f, y = a[i + 1] + (b[i + 1] - a[i + 1]) * f, z = a[i + 2] + (b[i + 2] - a[i + 2]) * f, q = a[i + 3] + (b[i + 3] - a[i + 3]) * f;
  const s = out[o] * x + out[o + 1] * y + out[o + 2] * z + out[o + 3] * q < 0 ? -w : w;
  out[o] += x * s; out[o + 1] += y * s; out[o + 2] += z * s; out[o + 3] += q * s;
}
function unit(q, o) { const l = Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]) || 1; for (let i = 0; i < 4; i++) q[o + i] /= l; }

export function mover(table) {
  const C = table.clips, joints = C.idle.joints, N = joints.length, leg = joints.map(j => LEGS.test(j));
  const row = new Float64Array(N * 4 + 3), over = {}; let m, w;
  for (const n of ['guard', 'kick']) over[n] = { joints: C[n].joints, q: new Float64Array(C[n].joints.length * 4) };
  const at = n => { const c = C[n]; return c.by === 'distance' ? m.steps : c.by === 'angle' ? m.turned : c.loop ? m.clock / c.seconds : m.far[n] || 0; };

  function mix() {
    row.fill(0);
    for (const part of ['trunk', 'legs']) for (const n in w[part]) {
      const [a, b, f] = around(C[n], at(n)), v = w[part][n], legs = part === 'legs';
      for (let j = 0; j < N; j++) if (leg[j] === legs) add(row, j * 4, a, b, j * 4, f, v);
      if (legs) for (let i = N * 4; i < N * 4 + 3; i++) row[i] += (a[i] + (b[i] - a[i]) * f) * v;
    }
    for (let j = 0; j < N; j++) unit(row, j * 4);
    for (const [n, t] of [['guard', m.clock / C.guard.seconds], ['kick', m.kick / C.kick.seconds]]) {
      const [a, b, f] = around(C[n], t), q = over[n].q; q.fill(0);
      for (let i = 0; i < q.length; i += 4) { add(q, i, a, b, i, f, 1); unit(q, i); }
    }
  }

  const me = {
    joints, row, over,
    get state() { return m; }, get weights() { return w; },
    
    reset() { m = { back: false, hips: 0, spin: 0, yaw: null, steps: 0, turned: 0, clock: 0, land: 1, was: false, down: 0, kick: 9, far: {} }; w = { trunk: { idle: 1 }, legs: { idle: 1 } }; },
    kick() { m.kick = 0; },
    step(u, dt) {
      const sp = Math.hypot(u.vx, u.vz), way = wrap(Math.atan2(u.vx, u.vz) - u.yaw), act = u.act;
      if (m.yaw === null) m.yaw = u.yaw;
      const by = wrap(u.yaw - m.yaw); m.yaw = u.yaw; m.turned += by / RAD / C.turn.degrees;
      if (dt > 0) m.spin += (by / dt - m.spin) * ease(12, dt);
      if (sp > 1.5) { const a = Math.abs(way) / RAD; if (a > 104) m.back = true; else if (a < 92) m.back = false; } 
      const steps = u.y <= AIR && sp > 1.5 && !u.down && u.stagger <= 0 && (!act || SHOTS.includes(act.k));
      m.hips += ((steps ? clamp(m.back ? wrap(way - Math.PI) : way, -75 * RAD, 75 * RAD) : 0) - m.hips) * ease(7, dt);
      m.steps += sp * dt / C[m.back ? 'walk_back' : 'walk_fwd'].stride; m.clock += dt; m.kick += dt;
      m.land = u.land > 0 && !m.was ? 0 : m.land + dt / C.land.seconds; m.was = u.land > 0;
      m.down = u.down && !u.air ? m.down + dt : 0;
      const want = choose(u, m);
      for (const part of ['trunk', 'legs']) {
        const W = w[part], to = want[part]; let rate = 0, sum = 0; for (const n in to) rate += to[n] * FADE[n];
        const k = ease(rate * (part === 'legs' && !Object.keys(to).some(n => AT_ONCE.includes(n)) ? LAG : 1), dt);
        for (const n in to) if (!(n in W)) W[n] = 0;
        for (const n in W) { W[n] += ((to[n] || 0) - W[n]) * k; if (W[n] < 1e-3 && !to[n]) delete W[n]; else sum += W[n]; }
        for (const n in W) W[n] /= sum;
      }
      
      const F = m.far; F.land = m.land;
      if (act && (act.k === 'cut' || act.k === 'charge') && act.t >= 0) F[act.k] = act.t / ATTACK[act.k].time;
      if (act && act.t < 0) F.wind = 1 + act.t * 60 / Math.max(1, u.cue);
      if (u.stagger > 0) F.stagger = 1 - u.stagger / T.stagger; else if (u.clash < T.clash.from) F.stagger = u.clash / T.clash.from;
      if (u.vent > 0) F.vent = 1 - u.vent / T.vent.time;
      if (u.down) F.kneel = m.down / C.kneel.seconds;
      mix(); return me;
    },
  };
  me.reset(); return me;
}
