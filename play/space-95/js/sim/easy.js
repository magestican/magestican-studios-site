











import { onBark } from './climb.js';
import { STEP } from './constants.js';
import { raftById } from './raft.js';


export const WALL_TURN = 0.8;

const STUCK_DX = 0.002;

const RAFT_RIM = 0.45;


export function createEasy(dir = 1) {
  return { dir: dir < 0 ? -1 : 1, against: 0, lastX:  (null), steered: false, jumpWas: false, hopped: false };
}






export function easyInput(e, s, raw) {
  const tapped = !!raw.jump && !e.jumpWas;
  e.jumpWas = !!raw.jump;
  if (s.train || s.plane) return raw;
  const p = s.player;
  if (raw.x !== 0) {
    
    e.dir = raw.x < 0 ? -1 : 1;
    e.against = 0;
    e.lastX = p.x;
    return raw;
  }
  
  if (s.dead > 0 || s.pitFall > 0 || s.dunk > 0 || s.punt > 0 || s.hitstop > 0 || s.cleared || s.calm) {
    e.against = 0;
    e.lastX = null;
    return { ...raw, x: e.dir };
  }
  
  
  const raft = p.grounded && p.raft !== null ? raftById(s.rafts, p.raft) : null;
  if (raft && e.dir * (p.x - raft.x) >= raft.w / 2 - RAFT_RIM) {
    e.against = 0;
    e.lastX = p.x;
    return { ...raw, x: 0 };
  }
  const moved = e.lastX === null ? 1 : Math.abs(p.x - e.lastX);
  e.lastX = p.x;
  
  
  
  if (moved < STUCK_DX && !p.climbing) {
    e.against += STEP;
    if (e.against >= WALL_TURN - 1e-9 && p.grounded) {
      e.dir = -e.dir;
      e.against = 0;
    }
  } else e.against = 0;
  
  
  
  
  const touching = onBark(s.world, p);
  if (p.climbing && tapped) e.hopped = true;
  else if (p.grounded || !touching) e.hopped = false;
  const up = !!raw.up || (p.climbing && !e.hopped) || (!p.grounded && touching && !e.hopped);
  
  
  return { ...raw, x: p.climbing && !tapped ? 0 : e.dir, up };
}
