







import { emptyPose, sampleShot } from './xanderPose.js';
import { layPalm, palmOf, solveBody } from './xanderSkeleton.js';


export const HATCH = 0.95;
export const CLEAR = 0.95;

export const RIM = HATCH / 2 - CLEAR;

export const HINGE_Z = 0.03;
export const LID = 1.75;
const THROWN = 0.35;                             

const smooth = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

export const lidAt = (s) => LID * smooth(s / THROWN);

const LOW = 0.5;                                 
const UP = 0.3;                                  
const WAIT = 0.1;                                
const ACTS = 1.25;                               
const TO = 45 / 30;                              

const SLOW = Object.freeze({ at: 0.79, over: 0.7, by: 0.02 });
const clipAt = (s) => {
  const u = Math.min(1, Math.max(0, (s - WAIT) / ACTS)); const v = Math.min(1, Math.max(0, (s - SLOW.at) / SLOW.over + 0.5));
  return TO * u + SLOW.by * Math.sin(2 * Math.PI * v) * Math.sin(Math.PI * v) ** 2;
};

const when = (f) => { let a = WAIT; let b = WAIT + ACTS; for (let n = 0; n < 24; n += 1) { const m = (a + b) / 2; if (clipAt(m) < f / 30) a = m; else b = m; } return a; };

export const hatchY = (s) => -LOW * (1 - smooth(s / UP));

const PALM = Object.freeze({ x: RIM + 0.21, y: 0.27, z: 0.045 });   
const ON = Object.freeze([0.42, 0.36]);          
const OFF = Object.freeze([when(21), when(19)]);   
const GONE = 0.22;                      
const PUSH = 0.55;                               
const LETS_GO = 0.2;                             
const UNDER = 0.07;                              
const OVER = 0.1;                                

const ELBOW = Object.freeze([-0.85, 0.35, 0.1]);
const BACK = 0.07;                               
const CLOSER = Object.freeze([when(20.5), when(28)]);      
const FLAT = Object.freeze({ down: [0, 0, -1], fingers: [1, 0, 0] });


export const onDeck = (i, s) => s >= ON[i] && s <= OFF[i];


export function createHatchOut(S, clip) {
  const acted = emptyPose();
  const solve = (s) => {
    solveBody(S, sampleShot(clip, clipAt(s), acted));
    const back = BACK * (1 - smooth((s - CLOSER[0]) / (CLOSER[1] - CLOSER[0])));
    if (back) for (const p of S.place) p[0] -= back;
  };
  const side = (i) => (i ? -1 : 1);
  const elbow = [0, 1].map((i) => [ELBOW[0], ELBOW[1] * side(i), ELBOW[2]]);
  
  const deck = (i) => [PALM.x, side(i) * PALM.y, PALM.z];
  const miss = [0, 1].map((i) => { solve(OFF[i]); const p = palmOf(S, i); return deck(i).map((v, n) => v - p[n]); });
  
  const under = (i, s, hinge) => {
    if (side(i) !== hinge) return [RIM - 0.14, side(i) * PALM.y, HINGE_Z - 0.09];
    const a = lidAt(s);
    return [RIM - 0.14, hinge * (HATCH / 2 - PUSH * Math.cos(a) - UNDER * Math.sin(a)), HINGE_Z + PUSH * Math.sin(a) - UNDER * Math.cos(a)];
  };
  const comes = (i, s, hinge) => {
    const to = deck(i); const k = smooth((s - LETS_GO) / (ON[i] - LETS_GO));
    const at = under(i, Math.min(s, LETS_GO), hinge).map((v, n) => v + (to[n] - v) * k);
    at[2] += OVER * Math.sin(Math.PI * k) - hatchY(s);
    layPalm(S, i, at, elbow[i], { ...FLAT, k });
  };
  const goes = (i, s) => {
    const k = 1 - smooth((s - OFF[i]) / GONE);
    if (k > 0) layPalm(S, i, palmOf(S, i).map((v, n) => v + miss[i][n] * k), elbow[i], { ...FLAT, k });
  };
  return (s, hinge) => {
    solve(s);
    for (const i of [0, 1]) {
      if (onDeck(i, s)) layPalm(S, i, deck(i).map((v, n) => (n === 2 ? v - hatchY(s) : v)), elbow[i], FLAT);
      else if (s < ON[i]) comes(i, s, hinge);
      else goes(i, s);
    }
    return 0.35 * smooth((s - OFF[0]) / 0.4);
  };
}
