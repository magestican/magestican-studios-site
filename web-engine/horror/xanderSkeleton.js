












import { BEND, bendShare } from './xanderBend.js';
import { spotAt, turnAt } from './xanderPose.js';

const X = [1, 0, 0];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => mul(a, 1 / (len(a) || 1));
const mid = (a, b) => mul(add(a, b), 0.5);
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qrot = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, mul(t, q[3])), cross(q, t)); };
const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
const about = (yaw) => [0, 0, Math.sin(yaw / 2), Math.cos(yaw / 2)];
const qmix = (a, b, t) => {
  const s = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) < 0 ? -t : t;
  const q = a.map((v, i) => v * (1 - t) + b[i] * s); const n = Math.hypot(...q) || 1;
  return q.map((v) => v / n);
};

const between = (a, b) => {
  const u = unit(a); const v = unit(b); const c = cross(u, v); const w = 1 + dot(u, v);
  if (w < 1e-6) return [0, 0, 1, 0];
  const n = Math.hypot(c[0], c[1], c[2], w);
  return [c[0] / n, c[1] / n, c[2] / n, w / n];
};

const fromAxes = (a, side) => {
  const x = unit(a); const y = unit(sub(side, mul(x, dot(side, x)))); const z = cross(x, y);
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
  const t = m[0] + m[4] + m[8];
  let q;
  if (t > 0) q = [m[7] - m[5], m[2] - m[6], m[3] - m[1], 1 + t];
  else if (m[0] > m[4] && m[0] > m[8]) q = [1 + m[0] - m[4] - m[8], m[1] + m[3], m[2] + m[6], m[7] - m[5]];
  else if (m[4] > m[8]) q = [m[1] + m[3], 1 - m[0] + m[4] - m[8], m[5] + m[7], m[2] - m[6]];
  else q = [m[2] + m[6], m[5] + m[7], 1 - m[0] - m[4] + m[8], m[3] - m[1]];
  const n = Math.hypot(...q);
  return q.map((v) => v / n);
};

export const BONE = Object.freeze({
  hips: 0, chest: 1, head: 2, upperArm0: 3, upperArm1: 4, foreArm0: 5, foreArm1: 6,
  thigh0: 7, thigh1: 8, shin0: 9, shin1: 10, foot0: 11, foot1: 12, toe0: 13, toe1: 14, hand0: 15, hand1: 16,
});
const N_BONES = 17;
const SIDE = ['L', 'R'];

const ANKLE = 0.039;

const BALL = 0.045;

const HAND_ROLL = 1.4;

const ARM_IN = 0.08;


export function jointsOf(K, spans, { scale, lo }) {
  const at = (v, y = 0) => [v[0] * scale, y * scale, (v[1] - lo) * scale];
  const two = (f) => [f(0, 1), f(1, -1)];
  const hw = spans.hip * 0.5; const sw = spans.shoulder * 0.5;
  return {
    hip: two((i, s) => at(K.hip[i], s * hw)),
    knee: two((i, s) => at(K.kne[i], s * hw)),
    ankle: two((i, s) => at([K.feet[i][0], K.feet[i][1] + ANKLE], s * hw)),
    ball: two((i, s) => at([K.feet[i][0] + BALL, K.feet[i][1]], s * hw)),
    shoulder: two((i, s) => at(K.sh[i], s * sw)),
    elbow: two((i, s) => at(K.elb[i], s * sw)),
    wrist: two((i, s) => at(K.hands[i], s * sw)),
    neck: at(K.neck),
  };
}


function weightsOf(name, v, J) {
  const B = BONE; const i = /1/.test(name) ? 1 : 0;
  const one = (b) => [b, b, 0];
  if (/^(torso|pelvis|trapezius)/.test(name)) {
    const hip = J.hip[0][2]; const tall = J.shoulder[0][2] - hip;
    return [B.hips, B.chest, smooth(hip + tall * 0.05, hip + tall * 0.62, v[2])];
  }
  if (/^hair/.test(name)) return one(B.head);
  if (/^neck/.test(name)) return [B.chest, B.head, smooth(J.neck[2] - 0.02, J.neck[2] + 0.10, v[2])];
  if (/^shoulder/.test(name)) return [B.chest, B[`upperArm${i}`], 0.2];
  if (/^elbow/.test(name)) return [B[`upperArm${i}`], B[`foreArm${i}`], 0.5];
  if (/^(wrist|hand)/.test(name)) return one(B[`hand${i}`]);
  if (/^foreArm/.test(name)) return [B[`foreArm${i}`], B[`upperArm${i}`], bendShare('elbow', J.elbow[i][2] - v[2])];
  if (/^upperArm/.test(name) && v[2] - J.elbow[i][2] < BEND.elbow.reach) {
    return [B[`upperArm${i}`], B[`foreArm${i}`], bendShare('elbow', v[2] - J.elbow[i][2])];
  }
  
  if (/^upperArm/.test(name)) return [B.chest, B[`upperArm${i}`], 0.15 + 0.85 * smooth(-0.04, 0.19, J.shoulder[i][2] - v[2])];
  if (/^hip/.test(name)) return [B.hips, B[`thigh${i}`], 0.5];
  
  
  if (/^thigh/.test(name)) {
    const mid_ = (J.hip[i][2] + J.knee[i][2]) / 2;
    if (v[2] > mid_) return [B[`thigh${i}`], B.hips, bendShare('hip', J.hip[i][2] - v[2])];
    return [B[`thigh${i}`], B[`shin${i}`], bendShare('knee', v[2] - J.knee[i][2])];
  }
  if (/^knee/.test(name)) return [B[`thigh${i}`], B[`shin${i}`], 0.5];
  if (/^shin/.test(name)) return [B[`shin${i}`], B[`thigh${i}`], bendShare('knee', J.knee[i][2] - v[2])];
  if (/^footCuff/.test(name)) return [B[`shin${i}`], B[`foot${i}`], 0.5];
  if (/^foot/.test(name)) return [B[`foot${i}`], B[`toe${i}`], smooth(J.ball[i][0] - 0.03, J.ball[i][0] + 0.03, v[0])];
  throw new Error(`xanderSkeleton: no bone for the part ${name}`);
}






const SLOPE = 0.62;
function sloped(name, v, J) {
  if (!/^(upperArm|shoulder)/.test(name)) return v;
  const i = /1/.test(name) ? 1 : 0; const side = Math.sign(J.shoulder[i][1]); const in_ = Math.abs(J.shoulder[i][1]) - 0.03;
  const u = smooth(-0.11, 0.05, v[2] - J.shoulder[i][2]); const out = Math.abs(v[1]) - in_; const ball = /^shoulder/.test(name) ? 0.68 : 1;
  if (out <= 0) return v;
  return [v[0], side * (in_ + out * ball * (1 - SLOPE * u)), v[2] - 0.02 * u * smooth(0.02, 0.09, out)];
}







export function bindSkeleton(mesh, J, rest) {
  const n = mesh.positions.length / 3;
  const boneA = new Uint8Array(n); const boneB = new Uint8Array(n); const share = new Float32Array(n);
  const offA = new Float32Array(n * 3); const offB = new Float32Array(n * 3);
  const hips = mid(J.hip[0], J.hip[1]);
  
  const trunk = (rest['spine.003'][2] - rest['thigh.L'][2]) / (rest['upper_arm.L'][2] - rest['thigh.L'][2]);
  const chest = add(hips, mul(sub(mid(J.shoulder[0], J.shoulder[1]), hips), trunk));
  const base = [hips, chest, J.neck, ...J.shoulder, ...J.elbow, ...J.hip, ...J.knee, ...J.ankle, ...J.ball, ...J.wrist];
  for (const p of mesh.parts) {
    for (let i = p.start; i < p.start + p.count; i += 1) {
      const v = [mesh.positions[i * 3], mesh.positions[i * 3 + 1], mesh.positions[i * 3 + 2]];
      const [a, b, w] = weightsOf(p.name, v, J); const to = sloped(p.name, v, J);
      boneA[i] = a; boneB[i] = b; share[i] = w;
      offA.set(sub(to, base[a]), i * 3); offB.set(sub(to, base[b]), i * 3);
    }
  }
  
  const hands = !mesh.fist ? [] : mesh.parts.filter((p) => /^hand/.test(p.name)).map((p) => {
    const at = base[BONE[p.name.slice(0, 5)]]; const a = p.start * 3; const b = a + p.count * 3;
    return {
      a, side: Number(p.name[4]), grip: 0,
      at: [offA.slice(a, b), ...(mesh.half ? [mesh.half] : []), mesh.fist].map((s, j) => (j ? s.positions.slice(a, b).map((v, k) => v - at[k % 3]) : s)),
      turned: [mesh, ...(mesh.half ? [mesh.half] : []), mesh.fist].map((s) => s.normals.slice(a, b)),
    };
  });
  const legOf = (h, k, a) => len(sub(k, h)) + len(sub(a, k));
  const lineUp = (from, to, a, b) => SIDE.map((s, i) => qmul(
    between(sub(J[to][i], J[from][i]), sub(rest[`${b}.${s}`], rest[`${a}.${s}`])),
    [Math.sin((i ? 1 : -1) * ARM_IN / 2), 0, 0, Math.cos(ARM_IN / 2)],
  ));
  const legBind = (from, to) => [0, 1].map((i) => inv(fromAxes(sub(J[to][i], J[from][i]), X)));
  return {
    hands,
    n, boneA, boneB, share, offA, offB, normals: Float32Array.from(mesh.normals), base, J, rest,
    scale: legOf(J.hip[0], J.knee[0], J.ankle[0]) / legOf(rest['thigh.L'], rest['shin.L'], rest['foot.L']),
    armTurn: lineUp('shoulder', 'elbow', 'upper_arm', 'forearm'), foreTurn: lineUp('elbow', 'wrist', 'forearm', 'hand'),
    handTurn: [1, -1].map((side, i) => {
      const d = mul(unit(sub(J.wrist[i], J.elbow[i])), side * Math.sin(HAND_ROLL / 2)); return [...d, Math.cos(HAND_ROLL / 2)];
    }),
    thighBind: legBind('hip', 'knee'), shinBind: legBind('knee', 'ankle'),
    thighLen: len(sub(J.knee[0], J.hip[0])), shinLen: len(sub(J.ankle[0], J.knee[0])),
    
    place: Array.from({ length: N_BONES }, () => [0, 0, 0]), turn: Array.from({ length: N_BONES }, () => [0, 0, 0, 1]),
    mats: new Float32Array(N_BONES * 12),
  };
}

const spot = (P, name) => { const i = spotAt[name]; return [P[i], P[i + 1], P[i + 2]]; };
const turnOf = (P, name) => { const i = turnAt[name]; return [P[i], P[i + 1], P[i + 2], P[i + 3]]; };


export function anklesOf(S, P) {
  return SIDE.map((s, i) => {
    const a = spot(P, `foot.${s}`);
    return [a[0] * S.scale, a[1] * S.scale, S.J.ankle[i][2] + (a[2] - S.rest[`foot.${s}`][2]) * S.scale];
  });
}





export function solveBody(S, P, o = {}) {
  const { J, scale: k, base, place, turn } = S; const B = BONE;
  const h = spot(P, 'hips'); const h0 = mid(S.rest['thigh.L'], S.rest['thigh.R']);
  const hips = [h[0] * k, h[1] * k, base[B.hips][2] + (h[2] - h0[2]) * k];
  
  const waist = o.waist || 0; const round = about(waist);
  const qHips = waist ? qmul(about(waist * 0.25), turnOf(P, 'spine')) : turnOf(P, 'spine');
  const back = (o.kick || 0) * -0.06; const lift = o.raise || 0; const nod = (v) => [0, Math.sin(v / 2), 0, Math.cos(v / 2)];
  
  const qChest = qmul(round, qmul(nod(back - lift * 0.2), turnOf(P, 'spine.003'))); const thrown = qmul(round, nod(back * 3.3 - lift));   
  const shoved = qmul(round, nod(back * -2.2 - lift));   
  const ankles = o.ankles || anklesOf(S, P);
  const reach = (S.thighLen + S.shinLen) * 0.998;
  const hipAt = (i) => add(hips, qrot(qHips, sub(J.hip[i], base[B.hips])));
  
  for (let i = 0; i < 4; i += 1) {
    const d = sub(hipAt(i % 2), ankles[i % 2]); const flat = Math.hypot(d[0], d[1]);
    if (len(d) > reach && flat < reach) hips[2] -= d[2] - Math.sqrt(reach * reach - flat * flat);
  }
  place[B.hips] = hips; turn[B.hips] = qHips; turn[B.chest] = qChest;
  place[B.chest] = add(hips, qrot(qmix(qHips, qChest, 0.5), sub(base[B.chest], base[B.hips])));
  
  const flat = !waist ? place[B.chest] : add(hips, qrot(qmix(turnOf(P, 'spine'), qmul(nod(back - lift * 0.2), turnOf(P, 'spine.003')), 0.5), sub(base[B.chest], base[B.hips])));
  S.waist = { turn: waist, at: place[B.chest], flat };
  const inChest = (v) => add(place[B.chest], qrot(qChest, sub(v, base[B.chest])));
  place[B.head] = inChest(J.neck);
  turn[B.head] = qmul(nod(lift * -0.5), qmul(turnOf(P, 'spine.006'), about(o.look || 0)));
  for (let i = 0; i < 2; i += 1) {
    const s = SIDE[i];
    const up = qmul(shoved, qmul(turnOf(P, `upper_arm.${s}`), S.armTurn[i]));
    place[B.upperArm0 + i] = inChest(J.shoulder[i]); turn[B.upperArm0 + i] = up;
    place[B.foreArm0 + i] = add(place[B.upperArm0 + i], qrot(up, sub(J.elbow[i], J.shoulder[i])));
    turn[B.foreArm0 + i] = qmul(thrown, qmul(turnOf(P, `forearm.${s}`), S.foreTurn[i]));
    place[B.hand0 + i] = add(place[B.foreArm0 + i], qrot(turn[B.foreArm0 + i], sub(J.wrist[i], J.elbow[i])));
    turn[B.hand0 + i] = qmul(turn[B.foreArm0 + i], S.handTurn[i]);
    
    const from = hipAt(i); const d = sub(ankles[i], from); const L = Math.min(len(d), reach); const dir = unit(d);
    const yaw = (o.footTurn && o.footTurn[i]) || 0;
    let face = qrot(qmul(about(yaw * 0.5), turnOf(P, `thigh.${s}`)), X);
    face = unit(sub(face, mul(dir, dot(face, dir))));
    const a = (S.thighLen ** 2 - S.shinLen ** 2 + L * L) / (2 * L);
    const knee = add(add(from, mul(dir, a)), mul(face, Math.sqrt(Math.max(0, S.thighLen ** 2 - a * a))));
    const ankle = add(from, mul(dir, L));
    place[B.thigh0 + i] = from; turn[B.thigh0 + i] = qmul(fromAxes(sub(knee, from), face), S.thighBind[i]);
    place[B.shin0 + i] = knee; turn[B.shin0 + i] = qmul(fromAxes(sub(ankle, knee), face), S.shinBind[i]);
    const foot = qmul(about(yaw), turnOf(P, `foot.${s}`));
    place[B.foot0 + i] = ankle; turn[B.foot0 + i] = foot;
    place[B.toe0 + i] = add(ankle, qrot(foot, sub(J.ball[i], J.ankle[i])));
    turn[B.toe0 + i] = qmul(about(yaw), turnOf(P, `toe.${s}`));
  }
  if (o.blade) bladed(S, o.blade, stoop(o.blade, lift));
  return S;
}







export const BLADE = Object.freeze({ turn: -0.5, out: 0.06 });






export const STOOP = Object.freeze({ from: 0.3, full: 0.7, bow: 0.36, out: 0.25, up: 0.04 });

export const stoop = (blade, raise) => blade * Math.min(1, Math.max(0, (-raise - STOOP.from) / (STOOP.full - STOOP.from)));
function bladed(S, share, low = 0) {
  const B = BONE; const c = S.place[B.chest]; const gunWay = (S.waist && S.waist.turn) || 0;
  const q = qmul(qmul(about(gunWay), qmul([0, Math.sin(STOOP.bow * low / 2), 0, Math.cos(STOOP.bow * low / 2)], about(-gunWay))), about(BLADE.turn * share));
  
  const side = qrot(about(gunWay), [STOOP.out * low, -BLADE.out * share, STOOP.up * low]);
  const held = [0, 1].map((i) => add(palmOf(S, i), side));
  S.turn[B.chest] = qmul(q, S.turn[B.chest]);
  S.place[B.head] = add(c, qrot(q, sub(S.place[B.head], c)));   
  for (let i = 0; i < 2; i += 1) {
    for (const b of [B.upperArm0 + i, B.foreArm0 + i, B.hand0 + i]) { S.place[b] = add(c, qrot(q, sub(S.place[b], c))); S.turn[b] = qmul(q, S.turn[b]); }
    palmTo(S, i, held[i]);
  }
}





export function unturn(S, v, back = false) {
  const { turn, at, flat } = S.waist; if (!turn) return [...v];
  return back ? add(at, qrot(about(turn), sub(v, flat))) : add(flat, qrot(about(-turn), sub(v, at)));
}


export function turnBody(S, yaw) {
  const q = about(yaw);
  for (let i = 0; i < S.place.length; i += 1) { S.place[i] = qrot(q, S.place[i]); S.turn[i] = qmul(q, S.turn[i]); }
}


export const carriedBy = (S, bone, v) => add(S.place[bone], qrot(S.turn[bone], sub(v, S.base[bone])));

export function palmOf(S, i) {
  const w = S.J.wrist[i]; const d = unit(sub(w, S.J.elbow[i]));
  return carriedBy(S, BONE.hand0 + i, add(w, mul(d, 0.055)));
}




export function palmTo(S, i, to, elbowTo = null) {
  const B = BONE; const up = B.upperArm0 + i; const fore = B.foreArm0 + i; const hand = B.hand0 + i;
  const from = S.place[up]; const elbow = S.place[fore]; const palm = palmOf(S, i);
  const a = len(sub(elbow, from)); const b = len(sub(palm, elbow));
  const way = sub(to, from); const L = Math.max(Math.abs(a - b) * 1.001, Math.min(len(way), (a + b) * 0.998)); const dir = unit(way);
  const was = sub(elbow, from); const side = elbowTo || was; const out = unit(sub(side, mul(dir, dot(side, dir))));
  const k = (a * a - b * b + L * L) / (2 * L);
  const bend = add(from, add(mul(dir, k), mul(out, Math.sqrt(Math.max(0, a * a - k * k)))));
  const end = add(from, mul(dir, L));
  const qUp = between(was, sub(bend, from)); const qFore = between(sub(palm, elbow), sub(end, bend));
  const wrist = sub(S.place[hand], elbow);
  S.turn[up] = qmul(qUp, S.turn[up]); S.turn[fore] = qmul(qFore, S.turn[fore]); S.turn[hand] = qmul(qFore, S.turn[hand]);
  S.place[fore] = bend; S.place[hand] = add(bend, qrot(qFore, wrist));
}





export function layPalm(S, i, to, elbowTo, { down, fingers, k = 1 }) {
  const fore = BONE.foreArm0 + i; const hand = BONE.hand0 + i;
  const along = sub(S.J.wrist[i], S.J.elbow[i]);   
  const laid = qmul(fromAxes(fingers, down), inv(fromAxes(along, X)));
  let ask = to;
  for (let n = 0; n < 5; n += 1) {
    palmTo(S, i, ask, elbowTo);
    S.turn[hand] = qmix(qmul(S.turn[fore], S.handTurn[i]), laid, k);
    ask = add(ask, sub(to, palmOf(S, i)));
  }
}
export const wristOf = (S, i) => carriedBy(S, BONE.foreArm0 + i, S.J.wrist[i]);


export function gripBody(S, to) {
  const both = Array.isArray(to) ? to : [to, to];
  for (const h of S.hands) {
    const u = both[h.side];
    if (Math.abs(u - h.grip) < 0.004) continue;
    h.grip = u;
    
    const legs = h.at.length - 1; const j = Math.min(legs - 1, Math.floor(u * legs)); const w = u * legs - j;
    const [p, q, n, o] = [h.at[j], h.at[j + 1], h.turned[j], h.turned[j + 1]];
    for (let k = 0; k < p.length; k += 1) {
      const v = p[k] + (q[k] - p[k]) * w;
      S.offA[h.a + k] = v; S.offB[h.a + k] = v; S.normals[h.a + k] = n[k] + (o[k] - n[k]) * w;
    }
  }
}


export function drawBody(S, pos, nor) {
  const m = S.mats;
  for (let b = 0; b < N_BONES; b += 1) {
    const [x, y, z, w] = S.turn[b]; const p = S.place[b]; const o = b * 12;
    m[o] = 1 - 2 * (y * y + z * z); m[o + 1] = 2 * (x * y - z * w); m[o + 2] = 2 * (x * z + y * w); m[o + 3] = p[0];
    m[o + 4] = 2 * (x * y + z * w); m[o + 5] = 1 - 2 * (x * x + z * z); m[o + 6] = 2 * (y * z - x * w); m[o + 7] = p[1];
    m[o + 8] = 2 * (x * z - y * w); m[o + 9] = 2 * (y * z + x * w); m[o + 10] = 1 - 2 * (x * x + y * y); m[o + 11] = p[2];
  }
  const { offA: A, offB: C, normals: N } = S;
  for (let i = 0; i < S.n; i += 1) {
    const k = i * 3; const w = S.share[i]; const u = 1 - w;
    for (let r = 0; r < 3; r += 1) {
      const a = S.boneA[i] * 12 + r * 4; const b = S.boneB[i] * 12 + r * 4;
      pos[k + r] = u * (m[a] * A[k] + m[a + 1] * A[k + 1] + m[a + 2] * A[k + 2] + m[a + 3])
        + w * (m[b] * C[k] + m[b + 1] * C[k + 1] + m[b + 2] * C[k + 2] + m[b + 3]);
      nor[k + r] = (u * m[a] + w * m[b]) * N[k] + (u * m[a + 1] + w * m[b + 1]) * N[k + 1] + (u * m[a + 2] + w * m[b + 2]) * N[k + 2];
    }
  }
}
