







import { emptyPose, sampleClip } from './xanderPose.js';
import { BONE, anklesOf, palmOf, palmTo, solveBody } from './xanderSkeleton.js';


export const RUNG = 0.34;

export const AHEAD = 0.45;
export const WIDE = 0.48;
export const BEHIND = 0.12;
const APART = 0.19;                              
const REACH = 1.63;                              
const GRAB = Object.freeze([5 / 24, 17 / 24]);   
const GRIP = 14 / 24;                            


export const BEAT = 0.34;
export const FIRST = 0.3;

export const THERE = 0.22;
const ON = 0.16;                                 
const TAKES = REACH + 0.03;                      


const HANGS = Object.freeze([[-0.1, 0.35, -1], [-0.1, -0.35, -1]]);

const STEPS = Object.freeze([[0, 0.18], [0.16, 0.4]]);
const STANDS = 0.16;                             


export function rungsOf(height) {
  const low = TAKES - 4 * RUNG;
  return Array.from({ length: Math.floor((height - 0.1 - low) / RUNG) + 1 }, (_, k) => low + k * RUNG);
}

export const grabsBefore = (until) => Array.from({ length: Math.ceil((until - FIRST) / BEAT) }, (_, k) => FIRST + k * BEAT);


const upAt = (phase) => Math.max(0, TAKES - REACH + (phase - GRAB[0]) * 2 * RUNG);



export function climbAt(t) {
  if (t < ON) return null;
  const beats = (t - FIRST) / BEAT;
  return { phase: GRAB[0] + beats / 2, y: upAt(GRAB[0] + beats / 2) };
}


const since = (i, phase) => (((phase - GRAB[i]) % 1) + 1) % 1;

export const grips = (i, phase) => since(i, phase) <= GRIP;
const rungAt = (i, u) => [AHEAD, i ? -APART : APART, REACH - 2 * RUNG * u];


export function createClimb(S, clip) {
  const acted = emptyPose();
  const miss = (i, u) => {
    solveBody(S, sampleClip(clip, GRAB[i] + u, acted));
    const p = palmOf(S, i); return rungAt(i, u).map((v, k) => v - p[k]);
  };
  const off = [0, 1].map((i) => ({ leaves: miss(i, GRIP), takes: miss(i, 0) }));
  const smooth = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
  
  const boots = (P, phase) => {
    const own = anklesOf(S, P); solveBody(S, P);
    return own.map((a, i) => {
      const k = smooth((phase - STEPS[i][0]) / (STEPS[i][1] - STEPS[i][0])); const ball = S.place[BONE.toe0 + i]; const ankle = S.place[BONE.foot0 + i];
      const floor = [STANDS, S.J.ball[i][1], S.J.ball[i][2] - upAt(phase)].map((v, n) => v + ankle[n] - ball[n]);
      return a.map((v, n) => floor[n] + (v - floor[n]) * k);
    });
  };
  return (phase) => {
    const P = sampleClip(clip, ((phase % 1) + 1) % 1, acted);
    solveBody(S, P, phase < STEPS[1][1] ? { ankles: boots(P, phase) } : {});
    return [0, 1].map((i) => {
      const u = since(i, phase);
      if (u <= GRIP) { palmTo(S, i, rungAt(i, u), HANGS[i]); return 1; }
      const k = (u - GRIP) / (1 - GRIP); const { leaves, takes } = off[i];
      const to = palmOf(S, i).map((v, a) => v + leaves[a] * (1 - k) + takes[a] * k);
      
      to[1] = rungAt(i, 0)[1];
      palmTo(S, i, to, HANGS[i]);
      return 1 - 0.6 * Math.sin(Math.PI * k);
    });
  };
}
