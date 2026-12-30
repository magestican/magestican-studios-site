











































































































import { elbow, knee } from '../ps1/limbSolve.mjs';













export const SOURCE_RIG = Object.freeze({
  shoulderX: 0.101,
  shoulderZ: 0.691,
  hipX: 0.061,
  hipZ: 0.473,
  upperArm: 0.170,
  foreArm: 0.165,
  thigh: 0.262,
  shin: 0.246,
  neckZ: 0.735,
  headR: 0.118,
});















export const XANDER_RIG = Object.freeze({
  
  shoulderZ: 0.818,
  
  hipZ: 0.530,
  
  neckZ: 0.858,
  














  headZ: 0.943,
  











  headR: 0.0580,
  
  upperArm: 0.186,
  
  foreArm: 0.146,
  
















  thigh: 0.245,
  shin: 0.288,
});








































export const XANDER_SPANS = Object.freeze({ shoulder: 0.240, hip: 0.108 });



















export const XANDER_DEPTHS = Object.freeze({ chest: 0.150, waist: 0.120, pelvis: 0.140 });





























































export const XANDER_SEG = Object.freeze({
  upperArm: [0.071, 0.071],
  foreArm: [0.058, 0.058],
  thigh: [0.110, 0.124],
  shin: [0.096, 0.112],
  neck: [0.058, 0.061],
});
















export const XANDER_FOOT = Object.freeze({
  long: 1.34,
  








  wide: 1.12,
  tall: 1.12,
  



















































  cuff: Object.freeze({
    rings: Object.freeze([
      Object.freeze([0.050, 0.0330]),
      Object.freeze([0.034, 0.0348]),
      Object.freeze([0.018, 0.0318]),
    ]),
    








    depth: 0.95,
    at: 0,
    

















    pitchShare: 0,
  }),
});


















































































































export const HEM_T = 0.86;
export const XANDER_LIMB_PROFILE = Object.freeze({
  
  
  upperArm: Object.freeze([
    Object.freeze([-0.05, 0.62, 0.50, 0.00, 0.45]),
    Object.freeze([0.05, 0.98, 0.94, 0.00, 0.12]),
    Object.freeze([0.20, 1.04, 1.04, 0.04, 0.00]),
    Object.freeze([1.00, 0.84, 0.88, -0.04, 0.00]),
    Object.freeze([0.97, 0.60, 0.62, -0.04, 0.00]), 
  ]),
  
  foreArm: Object.freeze([
    Object.freeze([0.00, 0.78, 0.78, 0.00, 0.00]),
    Object.freeze([0.24, 0.96, 0.95, 0.08, 0.00]),
    Object.freeze([1.00, 0.61, 0.66, 0.00, 0.00]),   
  ]),
  thigh: Object.freeze([
    Object.freeze([0.00, 0.80, 0.82, 0.08, 0.22]),  
    Object.freeze([0.10, 0.98, 0.99, 0.10, 0.22]),  
    Object.freeze([0.20, 1.00, 1.02, 0.08, 0.20]),  
    Object.freeze([0.45, 0.94, 0.96, 0.00, 0.17]),  
    Object.freeze([1.00, 0.84, 0.86, -0.05, 0.13]), 
  ]),
  shin: Object.freeze([
    Object.freeze([0.00, 0.96, 0.95, -0.05, 0.14]),
    Object.freeze([0.14, 0.96, 0.94, 0.08, 0.13]),
    Object.freeze([0.30, 0.99, 0.93, 0.20, 0.11]),  
    Object.freeze([0.55, 0.92, 0.90, 0.12, 0.07]),
    Object.freeze([HEM_T, 0.88, 0.90, 0.00, 0.03]), 
    Object.freeze([HEM_T - 0.03, 0.70, 0.66, 0.00, 0.00]), 
  ]),
});






































const HIP_BALL = Object.freeze({
  k: 0.80,
  along: 0.75,
  ball: Object.freeze({ sides: 6, squash: 1, rings: Object.freeze([0.60, 0, -0.60]) }),
});








const HIP_BREADTH = 0.204;








const TRUNK_RINGS = Object.freeze({
  ringW: Object.freeze({ 3: 0.182, 4: HIP_BREADTH, 5: 0.150, 6: 0.040 }),
  ringD: Object.freeze({ 5: 0.100, 6: 0.050 }),
});
export const xanderTorso = (box) => ({ ...box, topW: XANDER_SPANS.shoulder * 1.04, bottomW: HIP_BREADTH, ...TRUNK_RINGS });

const SHOULDER_BALL = Object.freeze({ sides: 6, squash: 0.90, rings: Object.freeze([0.62, 0.05]) });

const ELBOW_BALL = Object.freeze({ sides: 6, squash: 0.92 });










const setIn = (j, name, ring) => {
  const [, , , , medial] = XANDER_LIMB_PROFILE[name][ring];
  return [0, -Math.sign(j.centre[1]) * medial * (XANDER_SEG[name][1] / 2), 0];
};

export function xanderJoints(list) {
  const out = [];
  for (const j of list) {
    if (/^ankle\d$/.test(j.part)) continue;
    if (/^hip\d$/.test(j.part)) out.push({ ...j, shift: setIn(j, 'thigh', 0), r: j.r * HIP_BALL.k, along: HIP_BALL.along, ball: HIP_BALL.ball });
    
    else if (/^knee\d$/.test(j.part)) out.push({ ...j, shift: setIn(j, 'shin', 0), r: j.r * (0.46 / 0.64) });
    
    else if (/^shoulder\d$/.test(j.part)) out.push({ ...j, r: j.r * 0.66, along: 0.45, ball: SHOULDER_BALL });
    
    else if (/^elbow\d$/.test(j.part)) out.push({ ...j, r: j.r * 0.64, ball: ELBOW_BALL });
    
    else if (/^wrist\d$/.test(j.part)) out.push({ ...j, r: j.r * 0.72 });
    else out.push(j);
  }
  return out;
}














export const FOOT_LEVER = Object.freeze({
  toe: 0.062 * 1.34,
  heel: 0.042 * 1.34,
});





















export const GIRDLE_TURN = Object.freeze({ shoulder: 0.072, hip: 0.055 });

const mid = (a, b) => (a + b) / 2;














export function humanise(K, o = {}) {
  const R = o.rig || XANDER_RIG;
  const S = o.source || SOURCE_RIG;
  const turn = o.turn || GIRDLE_TURN;

  
  
  
  
  
  
  const dSh = R.shoulderZ - S.shoulderZ;
  const dHip = R.hipZ - S.hipZ;

  
  
  
  
  
  
  
  
  
  
  
  
  const tw = Math.max(-1, Math.min(1, K.twist || 0));
  const shX = mid(K.sh[0][0], K.sh[1][0]);
  const hipX = mid(K.hip[0][0], K.hip[1][0]);
  const sTurn = tw * turn.shoulder;
  const hTurn = -tw * turn.hip;

  const sh = [
    [shX - sTurn, K.sh[0][1] + dSh],
    [shX + sTurn, K.sh[1][1] + dSh],
  ];
  const hip = [
    [hipX - hTurn, K.hip[0][1] + dHip],
    [hipX + hTurn, K.hip[1][1] + dHip],
  ];

  
  
  
  
  
  
  
  
  
  
  
  const sideIn = o.handsSide || [0, 0];
  const handSide = [0, 0];
  const elbSide = [0, 0];
  const elb = [0, 1].map((i) => {
    let s = sideIn[i] || 0;
    if (!s) return elbow(sh[i], K.hands[i], R.upperArm, R.foreArm);
    const reach = (R.upperArm + R.foreArm) * 0.998;
    const d2 = Math.hypot(K.hands[i][0] - sh[i][0], K.hands[i][1] - sh[i][1]);
    const room = Math.sqrt(Math.max(0, reach * reach - d2 * d2));
    if (Math.abs(s) > room) s = Math.sign(s) * room;
    const t = R.upperArm / (R.upperArm + R.foreArm);
    handSide[i] = s;
    elbSide[i] = s * t;
    const up = Math.sqrt(R.upperArm * R.upperArm - (s * t) ** 2);
    const fo = Math.sqrt(R.foreArm * R.foreArm - (s * (1 - t)) ** 2);
    return elbow(sh[i], K.hands[i], up, fo);
  });
  const kne = [
    knee(hip[0], K.feet[0], R.thigh, R.shin),
    knee(hip[1], K.feet[1], R.thigh, R.shin),
  ];

  const shMidX = mid(sh[0][0], sh[1][0]);
  const shMidZ = mid(sh[0][1], sh[1][1]);
  
  
  const neckZ = shMidZ + (R.neckZ - R.shoulderZ);
  const headZ = shMidZ + (R.headZ - R.shoulderZ);

  return {
    ...K,
    sh,
    hip,
    elb,
    kne,
    
    ...(o.handsSide ? { handSide, elbSide } : {}),
    neck: [shMidX + tw * 0.012, neckZ],
    head: [shMidX + tw * 0.020, headZ],
    chest: [shMidX * 0.66 + hipX * 0.34, shMidZ + (mid(hip[0][1], hip[1][1]) - shMidZ) * 0.34],
    waist: [shMidX * 0.22 + hipX * 0.78, shMidZ + (mid(hip[0][1], hip[1][1]) - shMidZ) * 0.78],
  };
}













export function proportionsOf(parts, K) {
  let lo = Infinity;
  let hi = -Infinity;
  let headLo = Infinity;
  let headHi = -Infinity;
  for (const p of parts) {
    const isHead = p.name === 'head' || p.name === 'hair';
    for (let i = 2; i < p.mesh.positions.length; i += 3) {
      const z = p.mesh.positions[i];
      if (z < lo) lo = z;
      if (z > hi) hi = z;
      if (isHead) {
        if (z < headLo) headLo = z;
        if (z > headHi) headHi = z;
      }
    }
  }
  const H = hi - lo;
  const headH = headHi - headLo;
  const f = (z) => (z - lo) / H;
  return {
    height: H,
    headHeight: headH,
    headsTall: headH > 0 ? H / headH : 0,
    shoulder: f(mid(K.sh[0][1], K.sh[1][1])),
    hip: f(mid(K.hip[0][1], K.hip[1][1])),
    knee: f(mid(K.kne[0][1], K.kne[1][1])),
    wrist: f(mid(K.hands[0][1], K.hands[1][1])),
    chin: f(headLo),
  };
}
