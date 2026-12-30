
























































import { insideLevel, progressAt, runRect } from './level.js';

export const DOLLY = Object.freeze({
  
  
  
  
  
  
  back: 6.8,
  
  
  
  
  
  
  
  eyeH: 2.35,
  
  
  
  targetH: 1.15,
  
  
  
  
  
  closeEyeH: 1.65,
  
  
  closeSide: 0.35,
  
  
  
  
  
  
  
  lead: 1.0,
  
  
  
  
  
  lateral: 0.55,
  
  
  
  
  
  ease: 1.5,
  
  
  
  subjectH: 1.8,
  
  
  
  
  
  minFrameHeight: 0.30,
  
  
  
  
  pinholeMargin: 0.02,
  
  
  
  
  
  
  
  
  
  
  
  fovH: Object.freeze({ desktop: 60, mobile: 68, aim: 44 }),
  aspect: 16 / 9,
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  rates: Object.freeze({ eye: 8, eyeIn: 2.5, target: 6, lead: 4, aim: 10, orbit: 1.5, fov: 10, pull: 14, let: 1.6 }),
  
  
  
  
  
  
  
  
  
  
  
  slack: 0.25,
  
  
  
  
  
  
  
  
  
  
  sightStep: 0.2,
  sightNear: 2.0,
  sightPad: 0.35,
  
  
  
  
  
  
  
  sightAhead: 0.8,
  maxSpeed: 9,
  maxTargetSpeed: 18,
  
  
  
  
  
  
  eyePad: 0.3,
  
  
  
  
  snap: 12,
  walkSpeed: 2.4,
  
  
  roofMargin: 0.4,
  floorMin: 1.0,
  
  
  
  
  
  
  
  
  arena: 'dolly',
  
  
  shutBay: false,
});

export const ORBIT = Object.freeze({
  
  
  step: 0.1,
  
  
  
  clear: 0.6,
});











export const BACK = Object.freeze({
  room: 1.3,      
  soon: 0.25,
  going: 1.2,     
  rate: 4,        
  free: 2.6,      
  freeRate: 8,
  crush: 0.36,    
  crushAhead: 0.28,   
  settle: 3,      
  most: 150,      
  leaf: 0.9, post: 0.3,   
  wide: 0.35,     
  head: 1.8,      
});

const turnFor = (c) => clamp((c + 0.7) / 1.4, 0, 1);
const turned = (d, a) => {
  const c = Math.cos(a); const n = Math.sin(a);
  return { x: d.x * c - d.z * n, z: d.x * n + d.z * c };
};


function keepIn(level, player, more = 0) {
  const cell = cellAt(level, player.x, player.z);
  if (!cell || cell.kind !== 'room') return null;
  const room = level.rooms[cell.i]; const { door } = room;
  const atDoor = (x, z, m = more) => Math.abs(x - door.x) < BACK.leaf + m && Math.abs(z - door.z) < door.w / 2 + BACK.post + m;
  const his = atDoor(player.x, player.z, 0);   
  return (x, z, pad) => inRect(room, x, z, pad) && (his || !atDoor(x, z));
}






function stepFree(level, player, state, cfg, dt) {
  if (Math.hypot(player.vx || 0, player.vz || 0) > 0.3 || !state.eye) { state.free = null; return; }
  const keep = keepIn(level, player);
  const roomAt = (a, within) => clampInsideLevel(level, player,
    { x: player.x - Math.cos(a) * BACK.free, z: player.z - Math.sin(a) * BACK.free }, cfg.eyePad, ORBIT.step, within).dist;
  const now = Math.atan2(state.dir.z, state.dir.x);
  if (!Number.isFinite(state.free)) {
    const goal = state.orbitEye;   
    const f = facingOf(player.yaw); const ahead = f.x * state.dir.x + f.z * state.dir.z > 0.8;
    if (!goal || Math.hypot(goal.x - player.x, goal.z - player.z) >= (ahead ? BACK.crushAhead : BACK.crush)) return;
    const lens = Math.atan2(player.z - state.eye.z, player.x - state.eye.x);
    let best = 0;
    for (const within of keep ? [keep, null] : [null]) {
      for (let i = 0; i < 36 && best < BACK.free - 0.05; i += 1) {
        const a = lens + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 10 * DEG;
        const d = roomAt(a, within);
        if (d > best + 0.05) { best = d; state.free = a; state.keepIn = within; }
      }
      if (best >= BACK.room) break;
    }
    if (!Number.isFinite(state.free)) return;
  }
  const off = Math.atan2(Math.sin(state.free - now), Math.cos(state.free - now));
  const a = now + clamp(off, -BACK.freeRate * dt, BACK.freeRate * dt);
  state.dir = { x: Math.cos(a), z: Math.sin(a) };
}


function stepSwing(level, player, state, cfg, dt, orbit) {
  const was = state.swing || 0;
  if (!cfg.held) {
    if (was) state.dir = turned(state.dir, was);
    state.swing = 0;
    if (orbit) stepFree(level, player, state, cfg, dt);
    return;
  }
  state.free = null;
  const { x, z } = cfg.held; const m = Math.hypot(x, z) || 1;
  let want = 0; state.keepIn = null;
  if (orbit && (was || (x * state.dir.x + z * state.dir.z) / m < -0.3)) {
    const need = BACK.room + BACK.soon * Math.hypot(player.vx || 0, player.vz || 0);
    const find = (within) => {
      const roomAt = (a, from = player) => {
        const d = turned(state.dir, a);
        return clampInsideLevel(level, from, { x: from.x - d.x * need, z: from.z - d.z * need }, cfg.eyePad, ORBIT.step, within).dist;
      };
      
      
      const to = clampInsideLevel(level, player, { x: player.x + x / m * BACK.going, z: player.z + z / m * BACK.going }, cfg.eyePad, ORBIT.step, within);
      const side = Math.sign(was) || (roomAt(Math.PI / 2, to) >= roomAt(-Math.PI / 2, to) ? 1 : -1);
      let best = roomAt(0); let at = 0;
      for (let a = 10; a <= BACK.most && best < need - 0.05; a += 10) {
        const d = roomAt(a * side * DEG);
        if (d > best + 0.05) { best = d; at = a * side * DEG; }
      }
      return { best, at };
    };
    
    
    
    
    const keep = keepIn(level, player);
    let got = keep ? find(keepIn(level, player, BACK.wide)) : null;   
    if (got && got.best >= BACK.room - 0.05) state.keepIn = keep; else got = find(null);
    want = got.at;
  }
  state.swing = was + clamp(want - was, -BACK.rate * dt, BACK.rate * dt);
}






export function stickBasis(live, state) {
  if (!state || !Number.isFinite(state.frame)) return live;
  const fx = Math.sin(state.frame); const fz = Math.cos(state.frame);
  return { fx, fz, rx: -fz, rz: fx };
}
function stepFrame(state, cfg, dt, orbit, passing) {
  if (!cfg.held) { state.frame = null; state.through = null; state.killHeld = null; return; }
  const live = Math.atan2(state.target.x - state.eye.x, state.target.z - state.eye.z) - (state.beastTurn || 0) - (state.foeTurn || 0);   
  const to = orbit ? Math.atan2(state.dir.x, state.dir.z) : live;
  const was = Number.isFinite(state.frame) ? state.frame : live;
  
  
  if (passing) state.through = { ...cfg.held };
  const t = state.through;
  if (t && (passing || (orbit && t.x * cfg.held.x + t.z * cfg.held.z > 0.94 * Math.hypot(t.x, t.z) * Math.hypot(cfg.held.x, cfg.held.z)))) {
    state.frame = was;
    return;
  }
  state.through = null;
  
  
  const h = state.kill > 0 ? cfg.held : null; const w = state.killHeld;
  state.killHeld = h ? { ...h } : null;
  if (h) { state.frame = w && w.x * h.x + w.z * h.z < 0 ? live : was; return; }
  const off = Math.atan2(Math.sin(to - was), Math.cos(to - was));
  state.frame = !orbit && Math.abs(off) < 0.02 ? live : was + off * (1 - Math.exp(-(orbit ? BACK.settle : BACK.settle * 3) * dt));
}



export const AIM = Object.freeze({
  dist: 2.2,          
  shoulder: 0.42,     
  pivotH: 1.52,
  rise: 0.35,         
  ahead: 6.0,         
  
  
  
  
  body: 0.34,         
  side: 1.15,         
  
  
  turn: 1,
  edge: 1.5,          
  hairH: 1.88,
  at: Object.freeze({ d: 5, w: 0.4 }),   
  
  
  
  near: 1,            
  beside: 0.5,        
  choose: 0.4,        
  
  
  
  
  open: Object.freeze({ by: 0.4, more: 0.5, on: Object.freeze([0, 1.5, 3, 4.5, 6]) }),
  swing: 1.4,         
  
  
  
  
  
  
  
  
  tall: Object.freeze({ dist: 4.6, eyeH: 1.3, fov: 32, turn: 1.35 }),   
  
  
  
  third: Object.freeze({ fov: 56, x: 0.75, w: 0.6 }),
  
  
  
  fell: Object.freeze({ w: 0.35, fov: 60, x: 0.8, rate: 8 }),
  
  
  under: 0.15,
  swingMost: 140,     
  swingFar: 5,      
  apart: Object.freeze({ tall: 48, wide: 70 }),   
});








export const HOLD = Object.freeze({ x: 0.78, xTall: 0.55, xPair: 0.9, y: 0.8, headY: 1.6, minDist: 0.25, arrived: 0.05, pass: 1, ride: 0.5 });





export const SWING = Object.freeze({
  x: 0.3,        
  pad: 0.05,     
  slack: 0.35,   
  rate: 9,       
  settled: 6,    
  
  
  near: 2.5, late: 3.4,   
});


export function aimHidden(level, eye, player, d) {
  const f = facingOf(player.yaw);
  const at = clampInsideLevel(level, player, { x: player.x + f.x * d, z: player.z + f.z * d }, SWING.pad, ORBIT.step);
  return clampInsideLevel(level, eye, at, SWING.pad, ORBIT.step).dist < Math.hypot(at.x - eye.x, at.z - eye.z) - SWING.slack;
}
















export const GRAB = Object.freeze({
  dist: 2.6,          
  eyeH: 1.7,          
  fovMax: 85,         
  
  
  fovMaxTall: 105,
  
  
  fovAcrossHalf: 118,
  
  
  
  
  swings: Object.freeze([30, -30, 20, -20, 45, -45, 60, -60, 10, -10, 75, -75, 90, -90, 130, -130, 150, -150]),
  rearPenalty: 0.6,
  
  
  
  sidePenalty: 0.85,
  
  farSide: 0.7,
  
  
  leftSide: 0.6,
  
  
  headOn: 0.8,
  repickBelow: 1.0,   
  rate: 7,            
  
  
  
  
  
  
  
  
  
  hudBand: Object.freeze({ landscape: 0.3, portrait: 0.5 }),
  bandGap: 0.03,      
  topRoom: 0.05,      
  headTop: 1.85,      
  chestH: 1.45,       
  
  
  
  
  footReach: 0.5,
  bodyReach: 0.3,
  
  
  
  
  
  tallFrom: 1.4,
  tallSwings: Object.freeze([
    [85, 1], [-85, 1], [100, 0.98], [-100, 0.98], [115, 0.92], [-115, 0.92], [70, 0.9], [-70, 0.9],
    [130, 0.82], [-130, 0.82], [145, 0.7], [-145, 0.7], [55, 0.6], [-55, 0.6], [40, 0.4], [-40, 0.4]]),
  
  
  tallDist: 1.5,
  tallHat: 0.1,       
  
  
  
  passFar: 2.2, passNear: 1.3,   
  bodyHalf: 0.42,     
  besideGap: 0.02, besideEnd: 0.98,   
});


export function besideTurn(lo, hi, edge, tanAcross) {
  const at = (share) => Math.atan((2 * share - 1) * tanAcross);
  const need = lo - at(edge + GRAB.besideGap);
  return need >= 0 ? 0 : Math.min(0, Math.max(need, hi - at(GRAB.besideEnd)));
}





















export function grabAim(aHead, aLow, band, tMin, tMax, aChest = -Infinity) {
  const b = clamp(band, 0, 0.55);   
  const hi = 1 - 2 * GRAB.topRoom;
  const lo = -1 + 2 * (b + GRAB.bandGap);
  const p = (aHead + aLow) / 2;
  const yh = Math.tan(aHead - p); const yl = Math.tan(aLow - p);
  const t0 = (yh - yl) / (hi - lo);
  if (t0 > tMax) {
    const feet = lo - yl / tMax;
    const s = Number.isFinite(aChest) ? Math.min(feet, hi - Math.tan(aChest - p) / tMax) : feet;
    return { p, t: tMax, s };
  }
  const t = Math.max(t0, tMin);
  return { p, t, s: (hi + lo) / 2 - (yh + yl) / (2 * t) };
}












export const PHONE = Object.freeze({
  band: 0.24,      
  bandNoTouch: 0.1, 
  gap: 0.02,
  topRoom: 0.06,
  down: 0.3,       
  headTop: 1.85,
  
  
  
  footReach: 0.4,
  
  
  
  fovMax: 86,
  
  
  
  knee: 0.55,
});








export const TALL = Object.freeze({ back: 0.8, minFrameHeight: 0.38 });







export const ROOM = Object.freeze({ share: 0.42 });








export const DOORWAY = Object.freeze({ done: 0.93, wide: 0.66, let: 0.5 });
export function lensAt(d, share, least, most) {
  return clamp((2 * Math.atan(PHONE.headTop / (2 * share * Math.max(0.3, d)))) / DEG, least, most);
}


export function phoneLift(placement, player, aspect, band) {
  return phoneFit(placement, player, aspect, band).shift;
}


export function phoneFit(placement, player, aspect, band, share = 1, gun = null) {
  const as = { shift: 0, fov: placement ? placement.fov : 0 };
  if (!(aspect < 1) || !placement || !player) return as;
  const b = clamp(Number.isFinite(band) ? band : PHONE.band, 0, 0.5);
  const flat = { ...placement, shift: 0 };
  let feet = projectPoint(flat, { x: player.x, y: 0, z: player.z }, aspect);
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    const p = projectPoint(flat, { x: player.x + Math.sin(a) * PHONE.footReach, y: 0, z: player.z + Math.cos(a) * PHONE.footReach }, aspect);
    if (p.depth > 0.1 && p.y < feet.y) feet = { ...p };
  }
  if (gun && gun.u > 0) {   
    const knee = projectPoint(flat, { x: player.x, y: PHONE.knee, z: player.z }, aspect);
    const f = facingOf(player.yaw); const near = Math.max(0, gun.d - PHONE.footReach);
    const paws = projectPoint(flat, { x: player.x + f.x * near, y: 0, z: player.z + f.z * near }, aspect);
    if (knee.depth > 0.1 && paws.depth > 0.1) feet = { ...feet, y: lerp(feet.y, Math.max(feet.y, Math.min(knee.y, paws.y)), gun.u) };
  }
  const hat = projectPoint(flat, { x: player.x, y: PHONE.headTop, z: player.z }, aspect);
  if (!(feet.depth > 0.1) || !(hat.depth > 0.1)) return as;
  const floor = -1 + 2 * (b + PHONE.gap); const top = 1 - 2 * PHONE.topRoom;
  
  const t0 = Math.tan((placement.fov * DEG) / 2);
  const t1 = Math.max(t0, Math.min(t0 * ((hat.y - feet.y) / Math.min(top - floor, 2 * share)), Math.tan((PHONE.fovMax * DEG) / 2)));
  const s = t0 / t1;
  return {
    shift: clamp(Math.min(floor - feet.y * s, top - hat.y * s), -PHONE.down, 1),
    fov: t1 > t0 ? (2 * Math.atan(t1)) / DEG : placement.fov,
  };
}







export const MATE = Object.freeze({
  band: 0.14,        
  topRoom: 0.04,
  open: 1.25,        
  near: 0.9,         
  full: 2.2,         
  clear: 0.55,       
  blocked: 0.3,      
});


export function mateFit(placement, player, mate, aspect, band = MATE.band) {
  if (!mate || !Number.isFinite(mate.x) || !Number.isFinite(mate.z)) return placement;
  const ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
  const had = placement.shift || 0;
  const floor = -1 + 2 * band; const top = 1 - 2 * MATE.topRoom;
  
  const man = (p) => {
    const y = (x, h, z) => projectPoint(placement, { x, y: h, z }, aspect);
    const at = y(p.x, 0.95, p.z);
    const w = ease((at.depth - MATE.near) / (MATE.full - MATE.near)) * ease((1.15 - Math.abs(at.x)) / 0.3);
    if (!(w > 0)) return { w: 0, low: Infinity, high: -Infinity };
    
    const ex = placement.eye.x - p.x; const ez = placement.eye.z - p.z; const em = Math.hypot(ex, ez) || 1;
    const reach = Math.min(PHONE.footReach, em / 2);
    return {
      w,
      low: y(p.x + (ex / em) * reach, 0, p.z + (ez / em) * reach).y - had,
      high: y(p.x, PHONE.headTop, p.z).y - had,
    };
  };
  const men = [man(player), man(mate)].filter((m) => m.w > 0);
  const high = Math.max(...men.map((m) => m.high));
  let shift = had; let wide = 1;
  for (const m of men) {
    if (m.low + had >= floor) continue;
    const open = clamp((high - m.low) / (top - floor), 1, MATE.open);
    shift = Math.max(shift, lerp(had, Math.max(had, Math.min(floor - m.low / open, top - high / open)), m.w));
    wide = Math.max(wide, lerp(1, open, m.w));
  }
  if (shift === had && wide === 1) return placement;
  return { ...placement, shift, fov: (2 * Math.atan(Math.tan((placement.fov * DEG) / 2) * wide)) / DEG };
}










export const LOOK = Object.freeze({
  near: 2.5, far: 9.5, gone: 14,
  side: 0.7,       
  aimDist: 5.5,    
  topRoom: 0.03,   
  edge: 0.92,      
  floor: 0.07,     
  waistH: 0.9,     
});


export function lookWeight(player, look, f) {
  if (!look || !Number.isFinite(look.top)) return 0;
  const dx = look.x - player.x; const dz = look.z - player.z;
  const ahead = dx * f.x + dz * f.z;
  if (!(ahead > 0)) return 0;
  const side = Math.abs(dx * f.z - dz * f.x);
  const ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
  return ease(ahead / LOOK.near) * ease((LOOK.gone - ahead) / (LOOK.gone - LOOK.far))
    * ease(2 - side / Math.max(LOOK.near, ahead * LOOK.side));
}


export function lookFit(placement, player, look, aspect, band, edge = LOOK.edge) {
  const f = { x: placement.target.x - placement.eye.x, z: placement.target.z - placement.eye.z };
  const m = Math.hypot(f.x, f.z) || 1;
  const w = lookWeight(player, look, { x: f.x / m, z: f.z / m });
  return w > 0 ? openFor(placement, player, look, () => w, aspect, band, aspect < 1 ? edge : 0) : placement;
}


function openFor(placement, player, look, weigh, aspect, band, edge = 0) {
  const at = (x, y, z) => projectPoint(placement, { x, y, z }, aspect);
  const high = at(look.x, look.top, look.z);
  const ceil = 1 - 2 * LOOK.topRoom;
  const side = edge ? Math.abs(high.x) / edge : 0;   
  if (!(high.depth > 0.5) || (high.y <= ceil && side <= 1)) return placement;
  const s0 = placement.shift || 0;
  
  const feet = at(player.x, 0, player.z).y;
  let low = feet; let floor;
  if (aspect < 1) floor = Math.min(feet, -1 + 2 * (clamp(Number.isFinite(band) ? band : PHONE.band, 0, 0.5) + PHONE.gap));
  else {
    if (feet < -1) low = Math.min(at(player.x, LOOK.waistH, player.z).y, -1);
    floor = Math.min(feet, -1 + 2 * LOOK.floor);
    if (feet < -1) floor = -1 + 2 * LOOK.floor;
  }
  
  const t0 = Math.tan((placement.fov * DEG) / 2);
  const t1 = clamp(t0 * Math.max((high.y - low) / (ceil - floor), side), t0, Math.max(t0, Math.tan((PHONE.fovMax * DEG) / 2)));
  const k = t0 / t1;
  const shift = Math.min(ceil - (high.y - s0) * k, s0);
  const w = weigh(k, high);
  return { ...placement, fov: lerp(placement.fov, (2 * Math.atan(t1)) / DEG, w), shift: lerp(s0, shift, w) };
}







export const SIGN = Object.freeze({ near: 2, full: 3.5, far: 9, gone: 12, edge: 1.1, fade: 0.3 });

export function signFit(placement, player, sign, aspect, band, share = 1) {
  if (!sign || !Number.isFinite(sign.top) || !(share > 0)) return placement;
  return openFor(placement, player, sign, (k, at) => share * (sign.share ?? 1)
    * clamp((at.depth - SIGN.near) / (SIGN.full - SIGN.near), 0, 1)
    * clamp((SIGN.gone - at.depth) / (SIGN.gone - SIGN.far), 0, 1)
    * clamp((SIGN.edge - Math.abs(at.x) * k) / SIGN.fade, 0, 1), aspect, band);
}





const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));






export const facingOf = (yaw) => ({ x: -Math.sin(yaw || 0), z: Math.cos(yaw || 0) });







export const rightOf = (f) => ({ x: -f.z, z: f.x });







export function approach(current, target, rate, dt) {
  if (!(dt > 0)) return current;
  return lerp(current, target, 1 - Math.exp(-rate * dt));
}





const DEG = Math.PI / 180;







export const WIDE = Object.freeze({
  fovMax: 60,       
  down: 20,         
  downNear: 11.5,     
  
  
  near: 2, far: 2.8,
  edge: 3,          
  him: 0.2,         
  pairEdge: 2,      
  share: Object.freeze([0.6, 1]),
});


export function wideFit(shot, player, aspect) {
  if (aspect < 1) return shot;
  const { eye, target } = shot;
  const flat = Math.max(0.5, Math.hypot(player.x - eye.x, player.z - eye.z));
  const tip = lerp(WIDE.downNear, WIDE.down, clamp((flat - WIDE.near) / (WIDE.far - WIDE.near), 0, 1));
  const foot = Math.atan2(eye.y, Math.max(0.4, flat - PHONE.footReach)) / DEG + WIDE.edge;   
  const hair = Math.atan2(eye.y - AIM.hairH, flat) / DEG - WIDE.edge;
  const reach = Math.hypot(target.x - eye.x, target.z - eye.z);
  const was = Math.atan2(eye.y - target.y, reach) / DEG;
  const fov = clamp(Math.max(foot - hair, 2 * (foot - WIDE.downNear)), shot.fov, Math.max(shot.fov, WIDE.fovMax));
  const down = Math.max(was, Math.min(tip, foot - fov / 2));
  return { ...shot, fov, target: { ...target, y: eye.y - Math.tan(down * DEG) * reach } };
}


export function verticalFov(fovH, aspect = DOLLY.aspect) {
  return 2 * Math.atan(Math.tan((fovH * DEG) / 2) / aspect) / DEG;
}













export function frameHeightFraction(subjectH, distance, fovV) {
  return subjectH / (2 * distance * Math.tan((fovV * DEG) / 2));
}


export function maxFovForFrameHeight(subjectH, distance, minFraction) {
  return 2 * Math.atan(subjectH / (2 * distance * minFraction)) / DEG;
}









export function fovFor(cfg, mode = 'dolly') {
  const h = mode === 'aim' ? cfg.fovH.aim : (cfg.mobile ? cfg.fovH.mobile : cfg.fovH.desktop);
  const v = verticalFov(h, cfg.aspect);
  if (mode === 'aim') return v;
  const cap = maxFovForFrameHeight(cfg.subjectH, cfg.back, cfg.minFrameHeight + cfg.pinholeMargin);
  return Math.min(v, cap);
}







export function projectPoint(placement, point, aspect = DOLLY.aspect) {
  const e = placement.eye; const t = placement.target;
  
  let zx = e.x - t.x; let zy = e.y - t.y; let zz = e.z - t.z;
  const zm = Math.hypot(zx, zy, zz) || 1; zx /= zm; zy /= zm; zz /= zm;
  
  let xx = 1 * zz - 0 * zy; let xy = 0 * zx - 0 * zz; let xz = 0 * zy - 1 * zx;
  const xm = Math.hypot(xx, xy, xz) || 1; xx /= xm; xy /= xm; xz /= xm;
  
  const yx = zy * xz - zz * xy; const yy = zz * xx - zx * xz; const yz = zx * xy - zy * xx;
  const vx = point.x - e.x; const vy = point.y - e.y; const vz = point.z - e.z;
  const cx = vx * xx + vy * xy + vz * xz;
  const cy = vx * yx + vy * yy + vz * yz;
  const depth = -(vx * zx + vy * zy + vz * zz);
  const th = Math.tan((placement.fov * DEG) / 2);
  const d = Math.abs(depth) < 1e-9 ? 1e-9 : depth;
  
  return { x: (cx / d) / (th * aspect), y: (cy / d) / th + (placement.shift || 0), depth };
}








const routeCache = new WeakMap();
function routeInfo(level) {
  let info = routeCache.get(level);
  if (info) return info;
  const breaks = [0]; let total = 0;
  for (const q of level.runs) {
    total += Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
    breaks.push(total);
  }
  const w = level.width ?? 3.2;
  
  
  
  
  
  
  
  
  
  
  
  
  let reach = w / 2;
  const arr = (level.bays || []).find((b) => b.kind === 'arrival' && !b.side);
  if (arr && level.runs.length) {
    const q = level.runs[0];
    const len = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) || 1;
    const dx = (q.x1 - q.x0) / len; const dz = (q.z1 - q.z0) / len;
    for (const [cx, cz] of [[arr.x0, arr.z0], [arr.x1, arr.z0], [arr.x0, arr.z1], [arr.x1, arr.z1]]) {
      reach = Math.max(reach, -((cx - q.x0) * dx + (cz - q.z0) * dz));
    }
  }
  info = {
    breaks,
    total,
    
    
    
    
    sMin: -reach + DOLLY.eyePad + 0.05,
    sMax: total + (w / 2) - DOLLY.eyePad - 0.05,
  };
  routeCache.set(level, info);
  return info;
}


export function routePointAt(level, s) {
  const { breaks, sMin, sMax } = routeInfo(level);
  const runs = level.runs;
  const sc = clamp(s, sMin, sMax);
  let i = 0;
  while (i < runs.length - 1 && sc >= breaks[i + 1]) i += 1;
  const q = runs[i];
  const len = breaks[i + 1] - breaks[i];
  const t = len > 0 ? (sc - breaks[i]) / len : 0;
  return { x: q.x0 + (q.x1 - q.x0) * t, z: q.z0 + (q.z1 - q.z0) * t };
}










export function routePoint(level, s, ease = DOLLY.ease) {
  if (!(ease > 0)) return routePointAt(level, s);
  const { breaks, sMin, sMax } = routeInfo(level);
  const a = s - ease; const b = s + ease;
  const cuts = [a];
  for (const c of breaks) if (c > a && c < b) cuts.push(c);
  if (sMin > a && sMin < b) cuts.push(sMin);
  if (sMax > a && sMax < b) cuts.push(sMax);
  cuts.push(b);
  cuts.sort((p, q) => p - q);
  let x = 0; let z = 0;
  for (let i = 1; i < cuts.length; i += 1) {
    const w = cuts[i] - cuts[i - 1];
    if (!(w > 0)) continue;
    const m = routePointAt(level, (cuts[i - 1] + cuts[i]) / 2);
    x += m.x * w; z += m.z * w;
  }
  return { x: x / (b - a), z: z / (b - a) };
}


export function routeTangent(level, s, ease = DOLLY.ease) {
  const h = 0.25;
  const p0 = routePoint(level, s - h, ease);
  const p1 = routePoint(level, s + h, ease);
  const dx = p1.x - p0.x; const dz = p1.z - p0.z;
  const m = Math.hypot(dx, dz);
  if (m > 1e-9) return { x: dx / m, z: dz / m };
  
  const q = level.runs[s < 0 ? 0 : level.runs.length - 1];
  const L = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) || 1;
  return { x: (q.x1 - q.x0) / L, z: (q.z1 - q.z0) / L };
}

const eyeHeight = (level, cfg, want) => clamp(want, cfg.floorMin, (level.height ?? 2.95) - cfg.roofMargin);











export function easedPull(state, key, want, dt, cfg) {
  if (!state || !(dt > 0)) { if (state) state[key] = want; return want; }
  const had = state[key];
  if (!(had > 0)) { state[key] = want; return want; }
  const rate = want < had ? cfg.rates.pull : cfg.rates.let;
  const now = approach(had, want, rate, dt);
  state[key] = now;
  return now;
}


























export function routeProgress(level, x, z) {
  const { breaks } = routeInfo(level);
  const runs = level.runs;
  let first = -1; let last = -1;
  for (let i = 0; i < runs.length; i += 1) {
    const r = runRect(runs[i]);
    if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { if (first < 0) first = i; last = i; }
  }
  if (first < 0) return progressAt(level, x, z);          
  const alongOf = (q) => (q.axis === 'z'
    ? (z - q.z0) * Math.sign(q.z1 - q.z0 || 1)
    : (x - q.x0) * Math.sign(q.x1 - q.x0 || 1));
  if (last === first) {
    const q = runs[first];
    const len = breaks[first + 1] - breaks[first];
    const hi = first === runs.length - 1 ? Infinity : len;
    return breaks[first] + clamp(alongOf(q), 0, hi);
  }
  
  
  const i = first;
  const a = runs[i]; const b = runs[i + 1];
  const la = Math.hypot(a.x1 - a.x0, a.z1 - a.z0) || 1;
  const lb = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) || 1;
  const da = { x: (a.x1 - a.x0) / la, z: (a.z1 - a.z0) / la };
  const db = { x: (b.x1 - b.x0) / lb, z: (b.z1 - b.z0) / lb };
  const hw = (a.w ?? level.width ?? 3.2) / 2;
  
  
  const inner = { x: a.x1 + db.x * hw - da.x * hw, z: a.z1 + db.z * hw - da.z * hw };
  const along = Math.max(0, (x - inner.x) * da.x + (z - inner.z) * da.z);     
  const across = Math.max(0, (inner.x - x) * db.x + (inner.z - z) * db.z);    
  const theta = Math.atan2(along, across);                                     
  return breaks[i + 1] - hw + (2 * hw) * ((2 * theta) / Math.PI);
}





const inRect = (r, x, z, pad) => x >= r.x0 + pad && x <= r.x1 - pad && z >= r.z0 + pad && z <= r.z1 - pad;











export function eyeInside(level, x, z, pad = DOLLY.eyePad) {
  if (!insideLevel(level, x, z, pad)) return false;
  if (level.bays) {
    for (const b of level.bays) {
      if (!b.side || z < b.z0 || z > b.z1) continue;
      if (b.side > 0 ? x > b.x1 - pad : x < b.x0 + pad) return false;
    }
  }
  return true;
}






function stepEye(level, from, dx, dz, pad) {
  const ok = (x, z) => eyeInside(level, x, z, pad);
  if (ok(from.x + dx, from.z + dz)) return { x: from.x + dx, z: from.z + dz };
  if (ok(from.x + dx, from.z)) return { x: from.x + dx, z: from.z };
  if (ok(from.x, from.z + dz)) return { x: from.x, z: from.z + dz };
  return { x: from.x, z: from.z };
}








export function cellAt(level, x, z) {
  for (let i = 0; i < level.rooms.length; i += 1) {
    if (inRect(level.rooms[i], x, z, 0)) return { kind: 'room', i };
  }
  if (level.bays) {
    for (let i = 0; i < level.bays.length; i += 1) {
      const b = level.bays[i];
      
      
      
      if (b.kind === 'arrival' && inRect(b, x, z, 0)) return { kind: 'bay', i };
    }
  }
  return null;
}

const sameCell = (a, b) => (!a && !b) || (!!a && !!b && a.kind === b.kind && a.i === b.i);


export function portalOf(level, cell) {
  if (cell.kind === 'room') {
    const d = level.rooms[cell.i].door;
    return { x: d.x, z: d.z };
  }
  
  
  
  const b = level.bays[cell.i];
  const f = b.car.face || { x: 0, z: -1 };
  const half = f.x !== 0 ? (b.x1 - b.x0) / 2 : (b.z1 - b.z0) / 2;
  return { x: b.car.x + f.x * half, z: b.car.z + f.z * half };
}







const HALL_STEP = 1.5;   
function alongTheHall(level, eye, door, into, cfg) {
  const front = { x: door.x - into.x * 1.2, z: door.z - into.z * 1.2 };
  if (clampInsideLevel(level, front, eye, cfg.eyePad).dist > Math.hypot(eye.x - front.x, eye.z - front.z) - 0.35) return null;
  const s = routeProgress(level, eye.x, eye.z); const to = routeProgress(level, front.x, front.z);
  const at = routePointAt(level, s + clamp(to - s, -HALL_STEP, HALL_STEP));
  return { x: at.x, y: eye.y, z: at.z };
}












export function fixedPlacement(level, cfg = DOLLY) {
  const f = cfg.fixed;
  return {
    eye: { x: f.eye.x, y: eyeHeight(level, cfg, f.eye.y), z: f.eye.z },
    target: { x: f.target.x, y: f.target.y, z: f.target.z },
    fov: f.fov,
    mode: 'fixed',
  };
}



















export function roundHim(level, eye, head, player, clear = ORBIT.clear, pad = DOLLY.eyePad, memo = null) {
  if (Math.hypot(head.x - player.x, head.z - player.z) < clear) return head;
  const dx = head.x - eye.x; const dz = head.z - eye.z;
  const L2 = dx * dx + dz * dz;
  if (L2 < 1e-12) return head;
  const t = ((player.x - eye.x) * dx + (player.z - eye.z) * dz) / L2;
  if (t <= 0 || t >= 1) return head;
  let nx = eye.x + dx * t - player.x; let nz = eye.z + dz * t - player.z;
  let nl = Math.hypot(nx, nz);
  if (nl >= clear) return head;
  if (nl < 1e-6) { const L = Math.sqrt(L2); nx = dz / L; nz = -dx / L; nl = 1; }
  nx /= nl; nz /= nl;
  
  
  
  
  
  
  
  
  
  const ring = alongRing(level, eye, head, player, clear, pad, memo);
  if (ring && ring.long) return ring.at;
  for (const side of [1, -1]) {
    for (const r of [clear * 2, clear * 1.3]) {
      const w = { x: player.x + nx * side * r, y: head.y, z: player.z + nz * side * r };
      if (eyeInside(level, w.x, w.z, pad)) return w;
    }
    
    
    
    if (ring) return ring.at;
  }
  return head;
}







export const PASS = Object.freeze({ rings: Object.freeze([1.2, 1, 0.8]), tall: 1.25, upright: 1.7, fovMax: 88, far: 1.6 });




export function passHim(level, eye, head, player, memo = null, blend = false) {
  const from = Math.atan2(eye.z - player.z, eye.x - player.x);
  const to = Math.atan2(head.z - player.z, head.x - player.x);
  const near = Math.atan2(Math.sin(to - from), Math.cos(to - from)); const far = near - (Math.sign(near) || 1) * 2 * Math.PI;
  const at = (a, r) => ({ x: player.x + Math.cos(a) * r, y: head.y, z: player.z + Math.sin(a) * r });
  const free = (w) => eyeInside(level, w.x, w.z, DOLLY.eyePad);
  const open = (arc, r) => { const n = Math.max(1, Math.ceil(Math.abs(arc) / 0.2)); for (let i = 0; i <= n; i += 1) if (!free(at(from + (arc * i) / n, r))) return false; return true; };
  
  const out = Math.hypot(head.x - player.x, head.z - player.z);
  let arc = near; let ring;
  for (const rings of blend ? [PASS.rings, [ORBIT.clear]] : [PASS.rings]) for (const w of [near, far]) {
    if (!ring) { ring = rings.find((r) => (out >= r || blend) && open(w, r)); arc = w; }
  }
  if (!ring) return roundHim(level, eye, head, player, ORBIT.clear, DOLLY.eyePad, memo);
  
  if ((player.x - eye.x) * (head.x - eye.x) + (player.z - eye.z) * (head.z - eye.z) <= 0 || offSegment(player, eye, head) >= ring) return head;
  
  return at(from + Math.sign(arc) * Math.min(RING_STEP, Math.abs(arc)), ring);
}

export const passLens = (d, aspect) => Math.min(PASS.fovMax, (2 * Math.atan((aspect < 1 ? PASS.upright : PASS.tall) / 2 / Math.max(0.1, d))) / DEG);









const RING_SHORT = 0.8;  
const RING_STEP = 0.9;   
function alongRing(level, eye, head, player, clear, pad, memo) {
  const from = Math.atan2(eye.z - player.z, eye.x - player.x);
  const to = Math.atan2(head.z - player.z, head.x - player.x);
  const off = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const at = (a, r) => ({ x: player.x + Math.cos(a) * r, y: head.y, z: player.z + Math.sin(a) * r });
  const free = (w) => eyeInside(level, w.x, w.z, pad);
  const other = off - (Math.sign(off) || 1) * 2 * Math.PI;
  
  const keep = memo && memo.ringWay;
  
  
  let best = null;
  for (const arc of keep && Math.sign(other) === keep ? [other, off] : [off, other]) {
    const n = Math.max(1, Math.ceil(Math.abs(arc) / 0.2)); let i = 0;
    while (i < n && free(at(from + (arc * (i + 1)) / n, clear))) i += 1;
    const left = Math.abs(arc) * (1 - i / n);
    if (left < RING_SHORT && (!best || left < best.left - 1e-6)) best = { arc, left, go: Math.abs(arc) - left };
    if (!left) break;
  }
  if (!best) return null;
  const a = from + Math.sign(best.arc) * Math.min(RING_STEP, best.go);
  
  const wide = [1.3, 1.2, 1.1].map((k) => at(a, clear * k)).find(free);
  if (memo) memo.ringWay = Math.sign(best.arc);
  return { at: wide || at(a, clear), long: best.arc !== off };
}






export function baseMode(level, player, cfg = DOLLY) {
  if (cellAt(level, player.x, player.z)) return 'orbit';
  if (cfg.shutBay && !level.boss && routeProgress(level, player.x, player.z) < BACK.head) return 'orbit';   
  if (level.boss) return cfg.arena;
  return 'dolly';
}

export function pickMode(level, player, opts = {}) {
  if (opts.aiming) return 'aim';
  return baseMode(level, player, { ...DOLLY, ...opts });
}














export function clampInsideLevel(level, from, eye, pad = DOLLY.eyePad, step = ORBIT.step, within = null) {
  const dx = eye.x - from.x; const dz = eye.z - from.z;
  const L = Math.hypot(dx, dz);
  if (L < 1e-9) return { x: from.x, z: from.z, dist: 0, clamped: false };
  const ux = dx / L; const uz = dz / L;
  let ok = 0;
  const n = Math.ceil(L / step);
  for (let i = 1; i <= n; i += 1) {
    const d = Math.min(L, i * step);
    const px = from.x + ux * d; const pz = from.z + uz * d;
    if (!eyeInside(level, px, pz, pad) || (within && !within(px, pz, pad))) break;
    ok = d;
  }
  return { x: from.x + ux * ok, z: from.z + uz * ok, dist: ok, clamped: ok < L - 1e-9 };
}










const DOOR = Object.freeze({ from: 1.7, wide: 0.3, into: 0.7, deep: 1, past: 1.5, turn: 8, off: 2.4 });
function doorAhead(level, player, past = 0) {
  const vx = player.vx || 0; const speed = Math.hypot(vx, player.vz || 0);
  if (speed < 0.3) return null;
  for (const { door, side } of level.rooms) {
    const deep = (player.x - door.x) * side;
    if (deep > past || deep < -DOOR.from || vx * side < DOOR.into * speed) continue;
    if (Math.abs(player.z - door.z) < door.w / 2 + DOOR.wide) return { x: door.x + side * DOOR.deep, z: door.z, side };
  }
  return null;
}








const LEAVE = Object.freeze({ into: 0.7, clear: 1, back: 0.3, near: 0.3 });
function leaving(level, player, state) {
  const vx = player.vx || 0; const speed = Math.hypot(vx, player.vz || 0); const was = state.leaving || null;
  if (level.boss) return null;
  for (const { door, side } of was ? [was] : level.rooms) {
    const deep = (player.x - door.x) * side;
    if (deep < -LEAVE.clear || Math.abs(player.z - door.z) > door.w / 2 + DOOR.wide) continue;
    if (was) { if (speed < 0.3 || -vx * side > LEAVE.back * speed) return was; continue; }
    const cell = speed < 0.3 || -vx * side < LEAVE.into * speed ? null : cellAt(level, player.x, player.z);
    if (cell?.kind !== 'room' || level.rooms[cell.i].door !== door) continue;
    
    
    const { eye } = state;
    return { door, side, lens: !!eye && (!cellAt(level, eye.x, eye.z) || ((eye.x - door.x) * side < deep - 0.3 && Math.abs(eye.z - door.z) < door.w / 2)) };
  }
  return null;
}


function toTheDoor(level, eye, player) {
  const cell = cellAt(level, player.x, player.z);
  if (!cell || cell.kind !== 'room' || cellAt(level, eye.x, eye.z)) return null;
  const { door, side } = level.rooms[cell.i];
  if (clampInsideLevel(level, eye, player, 0.1, 0.05).dist > Math.hypot(player.x - eye.x, player.z - eye.z) - 0.1) return null;
  const facing = Math.abs(eye.z - door.z) < door.w / 2 - 0.3;
  return { x: door.x + side * (facing ? 0.6 : -DOOR.off), y: eye.y, z: door.z };
}







export function dollyPlacement(level, player, state = null, cfg = DOLLY) {
  const p = routeProgress(level, player.x, player.z);
  
  
  
  
  
  
  const tp = routeTangent(level, p, cfg.ease);
  const along = (player.vx || 0) * tp.x + (player.vz || 0) * tp.z;
  
  let s = Math.max(p + along / cfg.rates.eye - cfg.back,
    cfg.shutBay ? -(level.runs[0].w / 2 - cfg.eyePad) : -Infinity);
  let c; let r; let ex; let ez;
  const s0 = s;
  const him = { x: player.x, z: player.z };
  
  
  const ahead = (() => {
    const a = routePoint(level, p + Math.max(0, along) * (cfg.sightAhead || 0), cfg.ease);
    const b = routePoint(level, p, cfg.ease);
    return { x: him.x + a.x - b.x, z: him.z + a.z - b.z };
  })();
  const out = state && state.leaving && state.leaving.lens ? state.leaving : null;   
  const inside = level.boss ? null : out ? { x: out.door.x, z: out.door.z, side: out.side } : doorAhead(level, player);
  const nearest = out ? LEAVE.near : cfg.sightNear;   
  for (;;) {
    c = routePoint(level, s, cfg.ease);
    r = rightOf(routeTangent(level, s, cfg.ease));
    const l = inside ? Math.abs(cfg.lateral) * (r.x * inside.side > 0 ? -1 : 1) : cfg.lateral;   
    ex = c.x + r.x * l; ez = c.z + r.z * l;
    
    
    if (!cfg.sightStep || s >= p - nearest) break;
    
    
    
    
    const seen = (q) => clampInsideLevel(level, { x: ex, z: ez }, q, cfg.sightPad, 0.1).dist
      >= Math.hypot(q.x - ex, q.z - ez) - 0.3;
    if (seen(him) && seen(ahead) && (!inside || seen(inside))) break;
    s = Math.min(s + cfg.sightStep, p - nearest);
  }
  const lead = state ? state.lead : { x: 0, z: 0 };
  
  
  const sightAdvanced = s > s0 + 1e-9;
  
  
  
  const k = clamp(Math.hypot(ex - player.x, ez - player.z) / cfg.back, 0, 1);
  return {
    eye: { x: ex, y: eyeHeight(level, cfg, cfg.eyeH), z: ez },
    target: {
      x: player.x + (r.x * cfg.lateral + lead.x) * k,
      y: cfg.targetH,
      z: player.z + (r.z * cfg.lateral + lead.z) * k,
    },
    fov: fovFor(cfg, 'dolly'),
    mode: 'dolly',
    sightAdvanced,
  };
}


function leftBehind(level, player, eye) {
  return !!cellAt(level, player.x, player.z) && !cellAt(level, eye.x, eye.z)
    && clampInsideLevel(level, player, eye, 0.1, 0.05).dist < Math.hypot(eye.x - player.x, eye.z - player.z) - 0.1;
}






export function orbitPlacement(level, player, state, cfg = DOLLY, dt = 0) {
  const dir = state && state.dir ? turned(state.dir, state.swing || 0) : facingOf(player.yaw);
  const r = rightOf(dir);
  const lead = state ? state.lead : { x: 0, z: 0 };
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const keep = (state && state.keepIn) || null;   
  const behindShoulder = (l) => {
    const s = clampInsideLevel(level, player, { x: player.x + r.x * l, z: player.z + r.z * l }, cfg.eyePad, ORBIT.step, keep);
    return { s, c: clampInsideLevel(level, s, { x: s.x - dir.x * cfg.back, z: s.z - dir.z * cfg.back }, cfg.eyePad, ORBIT.step, keep) };
  };
  
  
  let { s: shoulder, c } = behindShoulder(cfg.lateral);
  const narrow = Math.min(cfg.lateral, c.dist * cfg.closeSide);
  if (narrow < cfg.lateral) ({ s: shoulder, c } = behindShoulder(narrow));
  
  
  if (shoulder.clamped) {
    const mid = behindShoulder(0);
    if (mid.c.dist > c.dist + 0.3) ({ s: shoulder, c } = mid);
  }
  
  
  if (leftBehind(level, player, c)) ({ s: shoulder, c } = behindShoulder(0));
  
  
  
  
  
  
  
  
  
  
  
  const rawDist = Math.hypot(c.x - shoulder.x, c.z - shoulder.z);
  const dist = easedPull(state, 'orbitPull', rawDist, dt, state && state.swing ? { rates: { pull: cfg.rates.pull, let: cfg.rates.pull } } : cfg);
  c = { ...c, x: shoulder.x - dir.x * dist, z: shoulder.z - dir.z * dist };
  const k = clamp(dist / cfg.back, 0, 1);
  const kh = Math.max(0.5, k);
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let behind = 1; let lensDist = dist;
  if (state && state.eye) {
    const bx = player.x - state.eye.x; const bz = player.z - state.eye.z;
    const bl = Math.hypot(bx, bz);
    behind = bl > 1e-6 ? clamp((bx * dir.x + bz * dir.z) / bl, 0, 1) : 0;
    lensDist = Math.min(dist, bl);
  }
  const close = clamp(1 - lensDist / (cfg.back * 0.5), 0, 1);
  const near = close * behind;
  const far = {
    x: player.x + (r.x * cfg.lateral + lead.x) * k,
    z: player.z + (r.z * cfg.lateral + lead.z) * k,
  };
  const ahead = {
    x: player.x + dir.x * AIM.ahead + r.x * AIM.shoulder,
    z: player.z + dir.z * AIM.ahead + r.z * AIM.shoulder,
  };
  return wideFit({
    eye: { x: c.x, y: eyeHeight(level, cfg, lerp(cfg.targetH + (cfg.eyeH - cfg.targetH) * kh, cfg.closeEyeH, close)), z: c.z },
    target: {
      x: lerp(far.x, ahead.x, near),
      y: lerp(cfg.targetH, AIM.pivotH, close),
      z: lerp(far.z, ahead.z, near),
    },
    fov: fovFor(cfg, 'orbit'),
    mode: 'orbit',
  }, player, cfg.aspect);
}


function besideIt(level, player, f, ux, uz, most, tall) {
  let least = most;
  for (const on of AIM.open.on) {
    const x = player.x + f.x * on; const z = player.z + f.z * on;
    if (!eyeInside(level, x, z, 0.05)) break;   
    least = Math.min(least, clampInsideLevel(level, { x, z }, { x: x + ux * most, z: z + uz * most }, 0.05, 0.05).dist);
    for (const c of tall || []) {   
      const a = (c.x - x) * ux + (c.z - z) * uz;
      if (a > 0 && Math.abs((c.x - x) * f.x + (c.z - z) * f.z) < c.r) least = Math.min(least, Math.max(0, a - c.r));
    }
  }
  return least;
}














function shoulderFor(level, player, r, cfg, state, step, f, back) {
  const room = (k) => clampInsideLevel(level, player,
    { x: player.x + r.x * k * step, z: player.z + r.z * k * step }, cfg.eyePad, 0.03).dist;
  
  const choosing = !(state && state.aimT > AIM.choose);
  const upright = cfg.aspect < 1 && !cfg.half;
  const was = state && state.shoulderLeft ? -1 : 1;
  const mine = room(was); const other = room(-was);
  const hides = (k) => offSegment(player, { x: player.x - f.x * back + r.x * k * step, z: player.z - f.z * back + r.z * k * step }, cfg.beside) < AIM.beside;
  if (upright && choosing && was < 0 && other >= step - 0.02) { if (state) state.shoulderLeft = false; return other; }
  const swap = cfg.beside && !upright && choosing && other >= step - 0.02 && hides(was) && !hides(-was);
  let open = false;
  if (!upright && !cfg.beside && choosing && other >= step - 0.02) {
    const most = step + AIM.open.by + AIM.open.more; const free = (k) => besideIt(level, player, f, r.x * k, r.z * k, most, cfg.tall);
    const here = free(was); open = here < step + AIM.open.by && free(-was) >= here + AIM.open.more;
  }
  const side = swap || open || (mine < step - 0.02 && other > mine + 0.05) ? -was : was;
  if (state) state.shoulderLeft = side < 0;
  return side * (side === was ? mine : other);
}





function openSide(level, player, f, want, cfg) {
  const room = (side) => clampInsideLevel(level, player,
    { x: player.x + side * f.z * AIM.swingFar, z: player.z - side * f.x * AIM.swingFar }, cfg.eyePad, ORBIT.step).dist;
  const more = room(1) - room(-1);
  if (Math.abs(more) > 0.5) return Math.sign(more);
  return (want.x - player.x) * f.z - (want.z - player.z) * f.x < 0 ? -1 : 1;
}












function swingFor(level, player, want, cfg, state) {
  const full = Math.hypot(want.x - player.x, want.z - player.z);
  const straight = clampInsideLevel(level, player, want, cfg.eyePad, ORBIT.step);
  if (straight.dist >= Math.min(AIM.swing, full - 1e-6)) { if (state) state.aimSide = 0; return { ...want, dist: straight.dist }; }
  const f = facingOf(player.yaw); const it = cfg.aimAt;
  const d = it ? Math.max(AIM.near, it.d) : 0; const most = cfg.aspect < 1 ? AIM.apart.tall : AIM.apart.wide;
  const first = (state && state.aimSide) || openSide(level, player, f, want, cfg);
  let best = { ...want, dist: straight.dist, side: first, apart: Infinity };
  for (let a = 10; a <= AIM.swingMost; a += 10) {
    for (const side of [first, -first]) {
      const c = Math.cos(a * side * DEG); const n = Math.sin(a * side * DEG);
      const ux = -f.x * c + f.z * n; const uz = -f.x * n - f.z * c;
      const at = (k) => ({ x: player.x + ux * k, z: player.z + uz * k });
      const room = clampInsideLevel(level, player, at(it ? AIM.swingFar : full), cfg.eyePad, ORBIT.step).dist;
      
      const apart = (k) => (it ? Math.atan2(d * Math.sin(a * DEG), k + d * Math.cos(a * DEG)) / DEG : 0);
      let k = Math.min(room, full);
      while (k < room && apart(k) > most) k = Math.min(room, k + ORBIT.step);
      
      if (it && (k * d * Math.sin(a * DEG)) / Math.hypot(k * Math.sin(a * DEG), d + k * Math.cos(a * DEG)) < AIM.body) continue;
      const roomy = k >= AIM.swing; const here = { ...at(k), dist: k, side, apart: apart(k) };
      if (roomy && here.apart <= most) { if (state) state.aimSide = side; return here; }
      if (best.dist >= AIM.swing ? roomy && here.apart < best.apart - 2 : k > best.dist + 0.05) best = here;
    }
  }
  if (state) state.aimSide = best.side;
  return best;
}






function aimStand(it, d, dist = AIM.dist) {
  const h = it.w / 2; let back = dist; let step = AIM.side;
  for (let i = 0; i < 4; i += 1) {
    const lean = 1 + (Math.hypot(step, d + back) / (d + back) - 1) * clamp(2 - d, 0, 1);   
    back = Math.min(dist, ((AIM.side / lean - AIM.body) * d) / (AIM.body + h));
    step = clamp((lean * (AIM.body * (d + back) + h * back)) / d, AIM.shoulder, AIM.side);
  }
  return { back, step };
}






export function aimPlacement(level, player, cfg = DOLLY, state = null, dt = 0) {
  const f = facingOf(player.yaw);
  const r = rightOf(f);
  const rock = lookWeight(player, cfg.look, f);
  const it = cfg.aimAt || AIM.at; const d = Math.max(AIM.near, it.d);
  const upright = cfg.aspect < 1 && !cfg.half;
  let stand = aimStand(it, d, upright ? AIM.tall.dist : AIM.dist);
  if (upright) {   
    const room = clampInsideLevel(level, player, { x: player.x - f.x * stand.back, z: player.z - f.z * stand.back }, cfg.eyePad, ORBIT.step).dist;
    if (room < stand.back) stand = aimStand(it, d, Math.max(AIM.dist, room));
    if (state) state.fell = cfg.fell ? (dt > 0 ? approach(state.fell || 0, 1, AIM.fell.rate, dt) : 1) : 0;   
    if (cfg.fell) stand = { back: lerp(stand.back, AIM.tall.dist, state?.fell ?? 1), step: lerp(stand.step, AIM.side, state?.fell ?? 1) };   
  }
  const back = lerp(stand.back, LOOK.aimDist, rock);   
  const step = lerp(stand.step, AIM.shoulder, rock);
  const shoulder = shoulderFor(level, player, r, cfg, state, step, f, back);
  const want = swingFor(level, player, {
    x: player.x - f.x * back + r.x * shoulder,
    z: player.z - f.z * back + r.z * shoulder,
  }, cfg, state);
  
  
  
  const dWant = Math.hypot(want.x - player.x, want.z - player.z) || 1;
  const used = easedPull(state, 'aimPull', want.dist, dt, cfg);
  const ux = (want.x - player.x) / dWant; const uz = (want.z - player.z) / dWant;
  const e = { x: player.x + ux * used, z: player.z + uz * used };
  const y = eyeHeight(level, cfg, lerp(upright ? AIM.tall.eyeH : AIM.pivotH + AIM.rise, AIM.pivotH + AIM.rise, rock));
  const look = shoulder * lerp(1 - (upright ? AIM.tall.turn : AIM.turn), 1, rock);
  const target = { x: player.x + f.x * AIM.ahead + r.x * look, y: AIM.pivotH, z: player.z + f.z * AIM.ahead + r.z * look };
  let fov = upright ? lerp(AIM.tall.fov, fovFor(cfg, 'aim'), rock) : fovFor(cfg, 'aim');
  if (!(cfg.aspect < 1) && !(rock > 0)) {
    
    const foot = Math.atan2(y, Math.hypot(e.x - player.x - f.x * d, e.z - player.z - f.z * d)) / DEG;
    const hair = Math.atan2(y - AIM.hairH, Math.max(0.5, used)) / DEG;
    fov = Math.max(fov, (foot - hair + AIM.edge) / (1 - AIM.under));
    const reach = Math.hypot(target.x - e.x, target.z - e.z);
    const down = Math.max(Math.atan2(y - AIM.pivotH, reach) / DEG, foot + AIM.under * fov - fov / 2);
    target.y = y - Math.tan(down * DEG) * reach;
  }
  const pair = cfg.aimAt && !(rock > 0)
    ? pairFit(e, player, { x: player.x + f.x * d, z: player.z + f.z * d, w: it.w }, target, fov, cfg.aspect) : { fov, tight: false };
  if (upright && cfg.beside && cfg.aimAt && !(rock > 0) && thirdFit(e, player, f, cfg.beside, target, pair, cfg.aspect)) pair.tight = true;
  if (upright && cfg.fell && !(rock > 0) && fellFit(e, player, cfg.fell, target, pair, cfg.aspect, state?.fell ?? 1)) pair.tight = true;
  return { eye: { x: e.x, y, z: e.z }, target, fov: pair.fov, tight: pair.tight, mode: 'aim' };
}


function thirdFit(e, player, f, it, target, pair, aspect) {
  const far = Math.hypot(it.x - e.x, it.z - e.z);
  if ((it.x - player.x) * f.x + (it.z - player.z) * f.z <= 0 || far < 0.5) return false;   
  const him = Math.atan2(player.x - e.x, player.z - e.z);
  const now = wrapA(Math.atan2(target.x - e.x, target.z - e.z) - him); const s = Math.sign(now) || 1;
  const edge = s * wrapA(Math.atan2(it.x - e.x, it.z - e.z) - him) + Math.atan(AIM.third.w / far);
  const halfOf = (fov) => Math.atan(Math.tan((fov * DEG) / 2) * aspect);
  const most = (fov) => Math.atan(Math.tan(halfOf(fov)) * AIM.third.x);
  if (edge <= Math.abs(now) + halfOf(pair.fov)) return false;   
  while (pair.fov < AIM.third.fov && edge > most(pair.fov) + halfOf(pair.fov)) pair.fov = Math.min(AIM.third.fov, pair.fov + 0.25);
  const a = him + s * Math.max(Math.abs(now), Math.min(most(pair.fov), edge - halfOf(pair.fov)));
  const reach = Math.hypot(target.x - e.x, target.z - e.z);
  target.x = e.x + Math.sin(a) * reach; target.z = e.z + Math.cos(a) * reach;
  return Math.abs(wrapA(a - him)) > Math.atan(Math.tan(halfOf(pair.fov)) * HOLD.xTall);
}


function fellFit(e, player, places, target, pair, aspect, u) {
  const him = Math.atan2(player.x - e.x, player.z - e.z); let lo = Infinity; let hi = -Infinity;
  for (const q of places) {
    const a = wrapA(Math.atan2(q.x - e.x, q.z - e.z) - him); const w = Math.atan(AIM.fell.w / Math.max(0.5, Math.hypot(q.x - e.x, q.z - e.z)));
    lo = Math.min(lo, a - w); hi = Math.max(hi, a + w);
  }
  const halfOf = (fov, x) => Math.atan(Math.tan((fov * DEG) / 2) * aspect * x);
  const fits = (fov) => Math.max(hi, -lo) <= halfOf(fov, AIM.fell.x) + halfOf(fov, 1) && hi - lo <= 2 * halfOf(fov, 1);
  while (pair.fov < AIM.fell.fov && !fits(pair.fov)) pair.fov = Math.min(AIM.fell.fov, pair.fov + 0.25);
  const half = halfOf(pair.fov, 1); const most = halfOf(pair.fov, AIM.fell.x);
  const now = wrapA(Math.atan2(target.x - e.x, target.z - e.z) - him);
  const a = lerp(now, clamp(clamp(now, hi - half, Math.max(hi - half, lo + half)), -most, most), u);
  const reach = Math.hypot(target.x - e.x, target.z - e.z);
  target.x = e.x + Math.sin(him + a) * reach; target.z = e.z + Math.cos(him + a) * reach;
  return Math.abs(a) > halfOf(pair.fov, HOLD.xTall);
}









function pairFit(e, player, it, target, fov, aspect) {
  const to = (q, half) => {
    const far = Math.hypot(q.x - e.x, q.z - e.z);
    return { a: Math.atan2(q.x - e.x, q.z - e.z), w: Math.atan(half / Math.max(0.5, far)) + WIDE.pairEdge * DEG };
  };
  const him = to(player, WIDE.him); const beast = to(it, it.w / 2);
  const apart = wrapA(beast.a - him.a); const s = Math.sign(apart) || 1;
  const need = Math.abs(apart) + him.w + beast.w;
  const u = clamp((Math.hypot(player.x - e.x, player.z - e.z) - WIDE.share[0]) / (WIDE.share[1] - WIDE.share[0]), 0, 1);
  const tall = aspect < 1;
  const open = lerp(fov, Math.max(fov, Math.min(tall ? PHONE.fovMax : WIDE.fovMax, verticalFov(Math.min(need / DEG, 150), aspect))), u);
  const half = Math.atan(Math.tan((open * DEG) / 2) * aspect);
  const reach = Math.hypot(target.x - e.x, target.z - e.z);
  
  const least = Math.abs(apart) + beast.w - half; const most = tall ? Math.atan(Math.tan(half) * HOLD.xPair) : half - him.w;
  const now = s * wrapA(Math.atan2(target.x - e.x, target.z - e.z) - him.a);
  const a = him.a + s * lerp(now, Math.min(most, Math.max(least, now)), u);
  target.x = e.x + Math.sin(a) * reach; target.z = e.z + Math.cos(a) * reach;
  return { fov: open, tight: tall && least > Math.atan(Math.tan(half) * HOLD.xTall) };
}


function offSegment(p, a, b) {
  const dx = b.x - a.x; const dz = b.z - a.z;
  const u = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u);
}


function grabOpen(cfg) {
  const T = (deg) => Math.tan((deg * DEG) / 2);
  if (cfg.aspect < 1) return T(GRAB.fovMaxTall);
  return cfg.half ? clamp(T(GRAB.fovAcrossHalf) / cfg.aspect, T(GRAB.fovMax), T(GRAB.fovMaxTall)) : T(GRAB.fovMax);
}









export function grabPlacement(level, player, grab, cfg = DOLLY, state = null, dt = 0) {
  let dx = grab.x - player.x; let dz = grab.z - player.z;
  let L = Math.hypot(dx, dz);
  if (L < 1e-3) { const f = facingOf(player.yaw); dx = f.x; dz = f.z; L = 1; }
  const tall = grab.h >= GRAB.tallFrom;
  const a0 = Math.atan2(dz / L, dx / L);
  const at = state && state.eye;
  const lensSide = at ? Math.sign((dx * (at.z - player.z) - dz * (at.x - player.x))) : 0;
  const beside = (deg) => GRAB.sidePenalty * (lensSide && Math.sign(deg) !== lensSide ? GRAB.farSide : 1);
  const probe = (deg, weight = 1) => {
    const a = a0 + deg * DEG;
    const want = { x: player.x + Math.cos(a) * GRAB.dist, z: player.z + Math.sin(a) * GRAB.dist };
    const c = clampInsideLevel(level, player, want, cfg.eyePad, ORBIT.step);
    
    const clear = !cfg.mate
      || offSegment(cfg.mate, player, { x: player.x + Math.cos(a) * c.dist, z: player.z + Math.sin(a) * c.dist }) > MATE.clear;
    const score = (tall ? Math.min(c.dist, GRAB.tallDist) * weight
      : Math.min(c.dist, GRAB.dist) * (Math.abs(deg) > 90 ? GRAB.rearPenalty : Math.abs(deg) > 60 ? beside(deg) : Math.abs(deg) <= 10 ? GRAB.headOn : deg < 0 ? GRAB.leftSide : 1)) * (clear ? 1 : MATE.blocked);
    return { deg, want, c, clear, score };
  };
  let pick = null;
  
  
  if (state && state.grabTall !== tall) { state.grabTall = tall; state.grabSwing = null; }
  if (state && state.grabSwing != null) {
    const kept = probe(state.grabSwing);
    if (kept.c.dist >= GRAB.repickBelow && kept.clear) pick = kept;
  }
  if (!pick) {
    for (const side of tall ? GRAB.tallSwings : GRAB.swings) {
      const p = tall ? probe(side[0], side[1]) : probe(side);
      if (!pick || p.score > pick.score + 1e-6) pick = p;
    }
  }
  if (state) state.grabSwing = pick.deg;
  const used = easedPull(state, 'grabPull', pick.c.dist, dt, cfg);
  const ux = (pick.want.x - player.x) / GRAB.dist; const uz = (pick.want.z - player.z) / GRAB.dist;
  const eye = { x: player.x + ux * used, y: eyeHeight(level, cfg, GRAB.eyeH), z: player.z + uz * used };
  return { eye, ...grabFraming(eye, player, grab, cfg), mode: 'grab' };
}


export function grabFraming(eye, player, grab, cfg = DOLLY, face = false) {
  const tall = grab.h >= GRAB.tallFrom;
  
  
  
  const mid = tall ? 0.5 : 0.4;
  const tx = player.x + (grab.x - player.x) * mid; const tz = player.z + (grab.z - player.z) * mid;
  
  
  
  
  const d = Math.max(0.3, Math.hypot(eye.x - tx, eye.z - tz));
  const dh = Math.max(0.3, Math.hypot(eye.x - player.x, eye.z - player.z));
  const dc = Math.max(0.3, Math.hypot(eye.x - grab.x, eye.z - grab.z));
  const aHis = Math.atan2(GRAB.headTop - eye.y, dh);
  const aHead = tall ? Math.max(aHis, Math.atan2(grab.h + GRAB.tallHat - eye.y, dc)) : aHis;
  const aLow = Math.min(Math.atan2(-eye.y, Math.max(0.3, dh - GRAB.footReach)), Math.atan2(-eye.y, Math.max(0.3, dc - GRAB.bodyReach)));
  const band = Number.isFinite(cfg.hudBand) ? cfg.hudBand : (cfg.aspect < 1 ? GRAB.hudBand.portrait : GRAB.hudBand.landscape);
  const tMin = Math.tan((fovFor(cfg, 'dolly') * DEG) / 2);
  
  
  const aChest = tall || face ? aHead : Math.atan2(GRAB.chestH - eye.y, dh);
  const { p, t, s } = grabAim(aHead, aLow, band, tMin, grabOpen(cfg), aChest);
  const target = { x: tx, y: eye.y + Math.tan(p) * d, z: tz };
  const fov = 2 * Math.atan(t) / DEG;
  if (Number.isFinite(cfg.promptEdge)) {
    const fx = (tx - eye.x) / d; const fz = (tz - eye.z) / d;
    const off = (q, side) => {   
      const x = q.x - eye.x; const z = q.z - eye.z;
      return Math.atan2(-x * fz + z * fx, x * fx + z * fz) + side * Math.asin(Math.min(0.9, GRAB.bodyHalf / Math.max(0.5, Math.hypot(x, z))));
    };
    const turn = besideTurn(Math.min(off(player, -1), off(grab, -1)), Math.max(off(player, 1), off(grab, 1)), cfg.promptEdge, t * (cfg.frameAspect || cfg.aspect));
    const c = Math.cos(turn); const q = Math.sin(turn);
    target.x = eye.x + (fx * c - fz * q) * d; target.z = eye.z + (fz * c + fx * q) * d;
  }
  return { target, fov, shift: s };
}








export function grabPassing(shot, player, grab, hold, cfg = DOLLY) {
  const d = Math.hypot(shot.eye.x - player.x, shot.eye.z - player.z);
  const k = clamp((GRAB.passFar - d) / (GRAB.passFar - GRAB.passNear), 0, 1);
  const face = k * k * (3 - 2 * k); const share = clamp(hold, 0, 1);
  if (share <= 0) return shot;
  const mix = (a, b, u) => ({ target: { x: lerp(a.target.x, b.target.x, u), y: lerp(a.target.y, b.target.y, u), z: lerp(a.target.z, b.target.z, u) },
    fov: lerp(a.fov, b.fov, u), shift: lerp(a.shift || 0, b.shift, u) });
  const whole = grabFraming(shot.eye, player, grab, cfg);
  return { ...shot, ...mix(shot, face > 0 ? mix(whole, grabFraming(shot.eye, player, grab, cfg, true), face) : whole, share) };
}


















export const KILL = Object.freeze({
  back: 5.5, lateral: 1.0, eyeH: 2.35,
  turn: 3.4,        
  ease: 5,          
  blend: 2.5,       
  target: 12,       
  repick: 1.5,      
  band: 0.17,       
  rockR: 0.85, horseR: 1.5, himR: 0.45,
  sideRoom: 0.92,   
  near: 0.4,        
  wrong: 1.4,       
});

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));


function killGoal(level, player, goal, cfg, state, dt, band) {
  const on = !!cfg.kill;
  if (on) state.lastKill = { ...cfg.kill, horse: { ...cfg.kill.horse } };
  const k = state.lastKill;
  if (!k) return goal;
  const fromHim = (e) => Math.atan2(e.z - player.z, e.x - player.x);
  if (!(state.kill > 0)) {
    state.kill = 0; state.killA = fromHim(goal.eye);
    state.killEnd = 0; state.killLat = 0; state.killTurn = 0; state.killPull = 0;
  }
  
  const t = routeTangent(level, routeProgress(level, k.x, k.z), cfg.ease);
  const r = rightOf(t);
  const past = (player.x - k.x) * t.x + (player.z - k.z) * t.z;
  if (!state.killEnd || past * state.killEnd < -KILL.repick) state.killEnd = past < 0 ? -1 : 1;
  
  const off = (player.x - k.x) * r.x + (player.z - k.z) * r.z;
  if (!state.killLat || off * state.killLat > 0.6) state.killLat = off > 0 ? -1 : 1;
  const al = state.killEnd * KILL.back; const ac = state.killLat * KILL.lateral;
  const wantA = on ? Math.atan2(t.z * al + r.z * ac, t.x * al + r.x * ac) : fromHim(goal.eye);
  let e = wrapA(wantA - state.killA);
  if (on && k.cut && !state.killCut && dt > 0 && state.eye && (state.kill < 0.9 || Math.abs(wrapA(wantA - fromHim(state.eye))) > KILL.near)) { state.killSnap = true; dt = 0; }   
  state.killCut = !!(on && k.cut);
  
  
  if (on && k.lead && !state.killLed && dt > 0 && state.eye && Math.abs(wrapA(wantA - fromHim(state.eye))) > KILL.wrong) { state.killSnap = true; dt = 0; }
  state.killLed = on;
  if (Math.abs(e) > 1.9) {
    
    if (!state.killTurn) {
      const room = (s) => {
        const a = state.killA + s * Math.PI / 2;
        return clampInsideLevel(level, player, { x: player.x + Math.cos(a) * 3, z: player.z + Math.sin(a) * 3 }, cfg.eyePad).dist;
      };
      const d0 = Math.sign(e) || 1;
      state.killTurn = room(d0) >= room(-d0) ? d0 : -d0;
    }
    if (Math.sign(e) !== state.killTurn) e += state.killTurn * 2 * Math.PI;
  } else state.killTurn = 0;
  if (dt > 0) state.killA = wrapA(state.killA + clamp(e * (1 - Math.exp(-KILL.ease * dt)), -KILL.turn * dt, KILL.turn * dt));
  else state.killA = wantA;
  const left = Math.abs(wrapA(wantA - state.killA));
  
  if (!(dt > 0)) state.kill = on ? 1 : 0;
  else if (on) state.kill = Math.min(1, state.kill + KILL.blend * dt);
  else if (left < 0.35) state.kill = Math.max(0, state.kill - KILL.blend * dt);
  if (!(state.kill > 0)) { state.lastKill = null; return goal; }

  const u = state.kill * state.kill * (3 - 2 * state.kill);
  const far = lerp(Math.hypot(goal.eye.x - player.x, goal.eye.z - player.z), Math.hypot(KILL.back, KILL.lateral), u);
  const ux = Math.cos(state.killA); const uz = Math.sin(state.killA);
  const c = clampInsideLevel(level, player, { x: player.x + ux * far, z: player.z + uz * far }, cfg.eyePad);
  const used = easedPull(state, 'killPull', c.dist, dt, cfg);
  const eye = { x: player.x + ux * used, y: lerp(goal.eye.y, eyeHeight(level, cfg, KILL.eyeH), u), z: player.z + uz * used };
  
  const from = dt > 0 && state.eye ? state.eye : eye;
  
  const v = on ? clamp(1.4 - left / 0.8, 0, 1) : 0;
  const w = v * v * (3 - 2 * v);
  const him = Math.atan2(player.z - from.z, player.x - from.x);
  const dHim = Math.max(0.5, Math.hypot(player.x - from.x, player.z - from.z));
  let lo = -KILL.himR / dHim; let hi = KILL.himR / dHim;
  for (const [q, rad] of [[k, KILL.rockR], [k.horse, KILL.horseR]]) {
    const d = Math.max(1, Math.hypot(q.x - from.x, q.z - from.z));
    const b = wrapA(Math.atan2(q.z - from.z, q.x - from.x) - him);
    if (Math.abs(b) > 1.2) continue;
    lo = Math.min(lo, (b - rad / d) * w); hi = Math.max(hi, (b + rad / d) * w);
  }
  const yaw = him + (lo + hi) / 2;
  const tSide = Math.tan(Math.min(1.2, (hi - lo) / 2)) / (cfg.aspect * KILL.sideRoom);
  const dRock = Math.max(1, Math.hypot(k.x - from.x, k.z - from.z));
  const aHat = Math.atan2(PHONE.headTop - from.y, dHim);
  const aTop = Math.max(aHat, lerp(aHat, Math.atan2(k.top - from.y, dRock), w));
  const aLow = Math.atan2(-from.y, Math.max(0.4, dHim - PHONE.footReach));
  const tMax = Math.tan((PHONE.fovMax * DEG) / 2);
  const tMin = Math.min(tMax, Math.max(Math.tan((fovFor(cfg, 'dolly') * DEG) / 2), tSide));
  const a = grabAim(aTop, aLow, cfg.aspect < 1 ? Math.max(band, k.band || 0) : KILL.band, tMin, tMax);
  const d = 6;
  const target = { x: from.x + Math.cos(yaw) * d, y: from.y + Math.tan(a.p) * d, z: from.z + Math.sin(yaw) * d };
  return {
    eye,
    target: { x: lerp(goal.target.x, target.x, u), y: lerp(goal.target.y, target.y, u), z: lerp(goal.target.z, target.z, u) },
    fov: lerp(goal.fov, (2 * Math.atan(a.t)) / DEG, u),
    shift: lerp(goal.shift || 0, a.s, u),
    mode: on ? 'kill' : goal.mode,
  };
}








export const FOE = Object.freeze({
  full: 9, gone: 15,     
  blend: 1.6,            
  behind: 3.6,           
  back: 9.6,             
  eyeH: 3.9,             
  aside: 0.75, cross: 2.5,       
                         
  duck: Object.freeze([3, 6.5]),   
  out: 3.5, in: 0.5,     
  wide: 7, narrow: 1.2,  
  under: 2, clear: 3.6,  
  him: 0.16,             
  nose: 1.7, rump: 1.4, half: 0.55, top: 2.6,   
  fovMax: 62,            
  sideRoom: 0.93,
  edge: 0.62,            
  over: 0.15, rock: 1.1,  
});


function foeGoal(level, player, goal, cfg, state, dt, band) {
  const q = cfg.foe && Number.isFinite(cfg.foe.x) && Number.isFinite(cfg.foe.z) ? cfg.foe : null;
  const gap = q ? Math.hypot(q.x - player.x, q.z - player.z) : Infinity;
  const want = clamp((FOE.gone - gap) / (FOE.gone - FOE.full), 0, 1);
  const was = state.foe || 0;
  state.foe = dt > 0 ? was + clamp(want - was, -FOE.blend * dt, FOE.blend * dt) : want;
  if (q) state.lastFoe = { x: q.x, z: q.z, yaw: q.yaw || 0 };
  if (!(state.foe > 0)) { state.foeAt = null; state.foeTurn = 0; return goal; }
  const h = state.lastFoe;
  const ease = (u) => u * u * (3 - 2 * u);
  const u = ease(state.foe);
  const t = routeTangent(level, routeProgress(level, player.x, player.z), cfg.ease);
  const along = (h.x - player.x) * t.x + (h.z - player.z) * t.z;
  const backTo = clamp(FOE.behind - along, cfg.back, Math.max(cfg.back, FOE.back));
  const fresh = !state.foeAt;
  if (fresh) state.foeAt = { back: dt > 0 ? cfg.back : backTo, lat: cfg.lateral, side: 0, lo: 0, hi: 0 };
  const m = state.foeAt;
  m.back = approach(m.back, backTo, backTo > m.back ? FOE.out : FOE.in, dt);
  const up = clamp((m.back - cfg.back) / Math.max(0.5, FOE.back - cfg.back), 0, 1);
  
  const r = rightOf(t); const off = (h.x - player.x) * r.x + (h.z - player.z) * r.z;
  if (!m.side || off * m.side > 0.5) m.side = off > 0 ? -1 : 1;
  m.lat = approach(m.lat, lerp(cfg.lateral, m.side * FOE.aside, up), FOE.cross, dt);
  const shot = dollyPlacement(level, player, state, { ...cfg, back: m.back, lateral: m.lat });
  
  const rock = cfg.look ? Math.hypot(cfg.look.x - shot.eye.x, cfg.look.z - shot.eye.z) : Infinity;
  const over = Math.sqrt(up) * ease(clamp((rock - FOE.duck[0]) / (FOE.duck[1] - FOE.duck[0]), 0, 1));
  const eye = { ...shot.eye, y: eyeHeight(level, cfg, lerp(cfg.eyeH, FOE.eyeH, over)) };
  
  const from = dt > 0 && state.eye ? state.eye : eye;
  const him = Math.atan2(player.z - from.z, player.x - from.x);
  const dHim = Math.max(0.5, Math.hypot(player.x - from.x, player.z - from.z));
  const wide = Number.isFinite(cfg.lying) ? cfg.lying : KILL.himR;   
  let lo = -wide / dHim; let hi = -lo; let top = PHONE.headTop; let dTop = dHim;
  for (const a of [FOE.nose, 0, -FOE.rump]) {
    const x = h.x + Math.sin(h.yaw) * a; const z = h.z + Math.cos(h.yaw) * a;
    const d = Math.max(1, Math.hypot(x - from.x, z - from.z));
    const b = wrapA(Math.atan2(z - from.z, x - from.x) - him);
    
    const w = ease(clamp((1.3 - Math.abs(b)) / 0.4, 0, 1)) * ease(clamp((d - FOE.under) / (FOE.clear - FOE.under), 0, 1));
    lo = Math.min(lo, (b - FOE.half / d) * w); hi = Math.max(hi, (b + FOE.half / d) * w);
    if (w > 0 && Math.atan2(FOE.top - from.y, d) * w > Math.atan2(top - from.y, dTop)) { top = FOE.top; dTop = d; }
  }
  const glide = (a, b, out) => approach(a, b, out ? FOE.wide : FOE.narrow, dt);
  m.lo = fresh ? lo : glide(m.lo, lo, lo < m.lo); m.hi = fresh ? hi : glide(m.hi, hi, hi > m.hi);
  const tSide = Math.tan(Math.min(1.2, (m.hi - m.lo) / 2)) / (cfg.aspect * FOE.sideRoom);
  const t0 = Math.tan((fovFor(cfg, 'dolly') * DEG) / 2);
  const tMax = Math.max(t0, Math.min(Math.tan(((cfg.aspect < 1 ? PHONE.fovMax : FOE.fovMax) * DEG) / 2), PHONE.headTop / (2 * FOE.him * dHim)));
  const tMin = clamp(tSide, t0, tMax);
  const a = grabAim(Math.atan2(top - from.y, dTop), Math.atan2(-from.y, Math.max(0.4, dHim - PHONE.footReach)),
    cfg.aspect < 1 ? band : KILL.band, tMin, tMax);
  
  const far = Math.atan(FOE.edge * a.t * cfg.aspect);
  const yaw = him + clamp((m.lo + m.hi) / 2, -far, far);
  const reach = 6;
  const view = lookFit({
    eye: from,
    target: { x: from.x + Math.cos(yaw) * reach, y: from.y + Math.tan(a.p) * reach, z: from.z + Math.sin(yaw) * reach },
    fov: (2 * Math.atan(a.t)) / DEG, shift: a.s,
  }, player, cfg.look && { ...cfg.look, top: cfg.look.top + FOE.over }, cfg.aspect, band, FOE.rock);
  const mix = (p, r) => ({ x: lerp(p.x, r.x, u), y: lerp(p.y, r.y, u), z: lerp(p.z, r.z, u) });
  
  const bearing = (e, q2) => Math.atan2(q2.x - e.x, q2.z - e.z);
  const target = mix(goal.target, view.target);
  state.foeTurn = wrapA(bearing(from, target) - bearing(goal.eye, goal.target));
  return {
    eye: mix(goal.eye, eye), target,
    fov: lerp(goal.fov, view.fov, u), shift: lerp(goal.shift || 0, view.shift, u), mode: goal.mode,
  };
}







export const BEAST = Object.freeze({
  full: 6.5, gone: 10,            
  depth: 1.2, sure: 2.6,          
  nose: 1.5, tail: 1.2, half: 0.4,   
  him: 0.5,                       
  line: 0.9, off: 1.7,            
  edge: 0.94,                     
  open: 1.6,                      
  turn: 5,                        
});


export function beastWants(shot, from, player, beast, aspect) {
  const none = { yaw: 0, open: 1 };
  if (!beast || !Number.isFinite(beast.x) || !Number.isFinite(beast.z)) return none;
  const ease = (u) => { const v = clamp(u, 0, 1); return v * v * (3 - 2 * v); };
  const view = Math.atan2(shot.target.x - from.x, shot.target.z - from.z);
  const fx = Math.sin(view); const fz = Math.cos(view);
  const depth = (beast.x - from.x) * fx + (beast.z - from.z) * fz;
  const near = ease((BEAST.gone - Math.hypot(beast.x - player.x, beast.z - player.z)) / (BEAST.gone - BEAST.full))
    * ease((depth - BEAST.depth) / (BEAST.sure - BEAST.depth));
  const lx = player.x - from.x; const lz = player.z - from.z; const ll = Math.hypot(lx, lz) || 1;
  const nearer = ease((ll - ((beast.x - from.x) * lx + (beast.z - from.z) * lz) / ll) / 1.5);   
  const beside = Math.abs((beast.x - from.x) * lz - (beast.z - from.z) * lx) / ll;
  const w = near * (1 - nearer * (1 - ease((beside - BEAST.line) / (BEAST.off - BEAST.line))));
  if (!(w > 0)) return none;
  const off = (x, z) => wrapA(Math.atan2(x - from.x, z - from.z) - view);
  const dHim = Math.max(0.5, Math.hypot(player.x - from.x, player.z - from.z));
  const him = off(player.x, player.z); const wide = Math.atan(BEAST.him / dHim);
  let lo = him - wide; let hi = him + wide;
  const bx = Math.sin(beast.yaw || 0); const bz = Math.cos(beast.yaw || 0);
  for (const a of [-BEAST.tail, BEAST.nose]) {
    for (const c of [-BEAST.half, BEAST.half]) {
      const x = beast.x + bx * a + bz * c; const z = beast.z + bz * a - bx * c;
      if ((x - from.x) * fx + (z - from.z) * fz < 0.4) continue;   
      lo = Math.min(lo, off(x, z)); hi = Math.max(hi, off(x, z));
    }
  }
  const t0 = Math.tan((shot.fov * DEG) / 2) * aspect * BEAST.edge;
  const open = clamp(Math.tan(Math.min(1.3, (hi - lo) / 2)) / t0, 1, BEAST.open);
  const half = Math.atan(t0 * open);
  let yaw = hi - lo <= 2 * half ? clamp(0, hi - half, lo + half) : (lo + hi) / 2;
  yaw = clamp(yaw, him + wide - half, him - wide + half);   
  return { yaw: yaw * w, open: lerp(1, open, w) };
}


function beastFit(shot, from, player, turn, open, aspect) {
  if (Math.abs(turn) < 1e-4 && open < 1.0001) return shot;
  const x = shot.target.x - from.x; const z = shot.target.z - from.z;
  const c = Math.cos(turn); const s = Math.sin(turn);
  const target = { x: from.x + x * c + z * s, y: shot.target.y, z: from.z + z * c - x * s };
  const feet = projectPoint(shot, { x: player.x, y: 0, z: player.z }, aspect).y;
  const was = shot.shift || 0;
  return {
    ...shot,
    target,
    fov: (2 * Math.atan(Math.tan((shot.fov * DEG) / 2) * open)) / DEG,
    shift: feet > -1 ? feet - (feet - was) / open : was,
  };
}





function withOpts(opts) {
  if (!opts) return DOLLY;
  const o = { ...DOLLY, ...opts };
  
  const tall = o.mobile && o.aspect < 1;
  return {
    ...o,
    ...(tall ? { back: o.back * TALL.back, minFrameHeight: TALL.minFrameHeight } : null),
    fovH: { ...DOLLY.fovH, ...(opts.fovH || {}) },
    rates: { ...DOLLY.rates, ...(opts.rates || {}) },
  };
}







export function createCameraState(level, player, mode = 'auto', opts = {}) {
  const state = {
    eye: null,
    target: null,
    fov: 0,
    mode: 'dolly',
    lead: { x: 0, z: 0 },
    dir: facingOf(player.yaw),
    aim: 0,
    orbitEye: null,
    snaps: 0,
    frames: 0,
  };
  cameraFor(level, player, mode, state, 0, opts);
  return state;
}

const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);















export function holdHim(shot, player, aspect, xTall = HOLD.xTall, corner = 0, yMax = HOLD.y, xWide = HOLD.x) {
  const e = shot.eye; let t = shot.target;
  const hx = player.x - e.x; const hz = player.z - e.z; const flat = Math.hypot(hx, hz);
  if (flat < HOLD.minDist) return t;
  const th = Math.tan((shot.fov * DEG) / 2);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const him = Math.atan2(hx, hz);
  const view = Math.atan2(t.x - e.x, t.z - e.z);
  const reach = Math.hypot(t.x - e.x, t.z - e.z);
  let off = wrap(him - view);
  
  const half = Math.atan(lerp(aspect < 1 ? xTall : xWide, SWING.x, corner) * th * aspect);
  if (Math.abs(off) > half) {
    const a = him - Math.sign(off) * half;
    off = Math.sign(off) * half;
    t = { x: e.x + Math.sin(a) * reach, y: t.y, z: e.z + Math.cos(a) * reach };
  }
  
  const y = projectPoint({ ...shot, target: t }, { x: player.x, y: HOLD.headY, z: player.z }, aspect).y;
  if (Math.abs(y) > yMax) {
    const up = Math.atan2(HOLD.headY - e.y, flat * Math.cos(off));
    const at = Math.atan(th * (Math.sign(y) * yMax - (shot.shift || 0)));
    t = { x: t.x, y: e.y + Math.tan(up - at) * reach, z: t.z };
  }
  return t;
}











const SEALED = new WeakMap();
export function sealedView(level) {
  if (!level.bays || !level.bays.some((b) => b.kind === 'arrival')) return level;
  let v = SEALED.get(level);
  if (!v) { v = { ...level, bays: level.bays.filter((b) => b.kind !== 'arrival') }; SEALED.set(level, v); }
  return v;
}

export function cameraFor(level, player, mode, state, dt, opts) {
  const cfg = withOpts(opts);
  if (cfg.shutBay) level = sealedView(level);
  const forced = mode && mode !== 'auto' ? mode : null;
  const aiming = forced ? forced === 'aim' : !!cfg.aiming;
  let base = forced && forced !== 'aim' ? forced : baseMode(level, player, cfg);
  if (dt > 0) state.leaving = forced && forced !== 'aim' ? null : leaving(level, player, state);
  if (base === 'orbit' && state.leaving && state.leaving.lens) base = 'dolly';   
  state.aimT = aiming ? (state.aimT || 0) + dt : 0;   
  if (base === 'fixed' && !cfg.fixed) throw new Error('cameraFor: mode "fixed" needs opts.fixed = { eye, target, fov }');

  const vx = player.vx || 0; const vz = player.vz || 0;
  const speed = Math.hypot(vx, vz);
  const moving = speed > 0.3;

  
  const k = speed > 1e-9 ? Math.min(1, speed / cfg.walkSpeed) * cfg.lead / speed : 0;
  state.lead = {
    x: approach(state.lead.x, vx * k, cfg.rates.lead, dt),
    z: approach(state.lead.z, vz * k, cfg.rates.lead, dt),
  };
  
  const passing = !level.boss && !!state.eye && !cellAt(level, state.eye.x, state.eye.z) && !!doorAhead(level, player, DOOR.past);
  
  
  if (moving && dt > 0) {
    const a0 = Math.atan2(state.dir.z, state.dir.x);
    const a1 = Math.atan2(vz, vx);
    let d = a1 - a0;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const rate = passing ? DOOR.turn : cfg.rates.orbit * (base === 'orbit' ? turnFor(Math.cos(d)) : 1);
    const a = a0 + d * (1 - Math.exp(-rate * dt));
    state.dir = { x: Math.cos(a), z: Math.sin(a) };
  }
  
  if (base === 'dolly' && !level.boss) {
    const s = routeProgress(level, player.x, player.z);
    if (s < BACK.head * 2) state.dir = routeTangent(level, s, cfg.ease);
  }
  if (dt > 0) stepSwing(level, player, state, cfg, dt, base === 'orbit');

  const shot = base === 'fixed' ? fixedPlacement(level, cfg)
    : base === 'orbit' ? orbitPlacement(level, player, state, cfg, dt)
      : dollyPlacement(level, player, state, cfg);
  if (base === 'orbit') state.orbitEye = { x: shot.eye.x, z: shot.eye.z };
  
  
  
  state.sightT = shot.sightAdvanced ? 0 : (state.sightT ?? Infinity) + (dt > 0 ? dt : 0);

  
  
  
  const aimTo = aiming ? clamp(cfg.aimMax ?? 1, 0, 1) : 0;
  state.aim = dt > 0 ? approach(state.aim, aimTo, cfg.rates.aim, dt) : aimTo;
  
  
  const band = Number.isFinite(cfg.touchBand) ? cfg.touchBand : (cfg.mobile ? PHONE.band : PHONE.bandNoTouch);
  
  if (base === 'fixed' || level.boss) state.doorway = 0;
  else if (base === 'orbit' || passing) state.doorway = 1;
  else if (state.doorway > 0 && (state.doorway < 1 || !state.eye || (!cellAt(level, state.eye.x, state.eye.z)
    && Math.hypot(state.eye.x - player.x, state.eye.z - player.z) > DOORWAY.done * Math.hypot(shot.eye.x - player.x, shot.eye.z - player.z)))) {
    state.doorway = Math.max(0, state.doorway - dt / DOORWAY.let);
  }
  const share = () => (state.doorway > 0 && !cfg.half ? lerp(1, ROOM.share, state.doorway * (1 - state.aim)) : 1);   
  const gun = cfg.half ? null : { u: state.aim * (1 - lookWeight(player, cfg.look, facingOf(player.yaw))), d: (cfg.aimAt || AIM.at).d };   
  const framed = (pl) => (base === 'fixed' ? { ...pl, shift: 0 }
    : signFit(lookFit({ ...pl, ...phoneFit(pl, player, cfg.aspect, band, share(), gun) }, player, cfg.look, cfg.aspect, band),
      player, cfg.sign, cfg.aspect, band, 1 - state.aim));
  let goal = framed(shot); let tight = false; let aimEye = null;
  if (state.aim > 1e-4) {
    const a = aimPlacement(level, player, cfg, state, dt);
    const u = state.aim; tight = a.tight; aimEye = a.eye;
    goal = {
      eye: { x: lerp(shot.eye.x, a.eye.x, u), y: lerp(shot.eye.y, a.eye.y, u), z: lerp(shot.eye.z, a.eye.z, u) },
      target: { x: lerp(shot.target.x, a.target.x, u), y: lerp(shot.target.y, a.target.y, u), z: lerp(shot.target.z, a.target.z, u) },
      fov: lerp(shot.fov, a.fov, u),
      mode: aiming ? 'aim' : shot.mode,
    };
    goal = framed(goal);
  }

  if (base !== 'fixed') goal = mateFit(goal, player, cfg.mate, cfg.frameAspect || cfg.aspect, cfg.mateBand);   
  if (base === 'dolly') goal = foeGoal(level, player, goal, cfg, state, dt, band);   
  else { state.foe = 0; state.foeAt = null; state.foeTurn = 0; }
  if (state.foe > 0.3) tight = true;   
  
  const seat = state.eye || goal.eye;
  const wants = base !== 'fixed' && cfg.beast && !cfg.kill && !cfg.grab && !(state.kill > 0)
    ? beastWants(goal, seat, player, cfg.beast, cfg.frameAspect || cfg.aspect) : { yaw: 0, open: 1 };
  const give = 1 - state.aim;   
  const toward = (was, to) => (dt > 0 ? approach(was, to, BEAST.turn, dt) : to);
  state.beastTurn = toward(state.beastTurn || 0, wants.yaw * give);
  state.beastOpen = toward(state.beastOpen || 1, 1 + (wants.open - 1) * give);
  if (base !== 'fixed') goal = beastFit(goal, seat, player, state.beastTurn, state.beastOpen, cfg.frameAspect || cfg.aspect);
  if (base !== 'fixed') goal = killGoal(level, player, goal, cfg, state, dt, band);   
  else { state.kill = 0; state.lastKill = null; }

  
  
  
  const grabbing = base !== 'fixed' && !!(cfg.grab && Number.isFinite(cfg.grab.x) && Number.isFinite(cfg.grab.z));
  state.grab = dt > 0 ? approach(state.grab || 0, grabbing ? 1 : 0, GRAB.rate, dt) : (grabbing ? 1 : 0);
  if (grabbing) state.lastGrab = { x: cfg.grab.x, z: cfg.grab.z, h: cfg.grab.h };
  if (!grabbing && state.grab < 1e-3) { state.grabSwing = null; state.grabPull = 0; }
  if (state.grab > 1e-4 && state.lastGrab) {
    const g = grabPlacement(level, player, state.lastGrab, cfg, state, dt);
    const u = state.grab;
    goal = {
      eye: { x: lerp(goal.eye.x, g.eye.x, u), y: lerp(goal.eye.y, g.eye.y, u), z: lerp(goal.eye.z, g.eye.z, u) },
      target: { x: lerp(goal.target.x, g.target.x, u), y: lerp(goal.target.y, g.target.y, u), z: lerp(goal.target.z, g.target.z, u) },
      fov: lerp(goal.fov, g.fov, u),
      shift: lerp(goal.shift || 0, g.shift, u),
      mode: grabbing ? 'grab' : goal.mode,
    };
  }

  const fresh = !state.eye;
  const relocated = !fresh && dt > 0 && (state.killSnap || dist3(state.eye, goal.eye) > cfg.snap);
  state.killSnap = false;
  if (fresh || relocated) {
    if (relocated) state.snaps += 1;
    state.eye = { ...goal.eye };
    state.target = { ...goal.target };
    state.fov = goal.fov;
    state.shift = goal.shift || 0;
  } else if (!(dt > 0)) {
    
    
  } else {
    
    
    
    
    
    const cg = cellAt(level, goal.eye.x, goal.eye.z);
    const ce = cellAt(level, state.eye.x, state.eye.z);
    let head = goal.eye;
    
    
    
    if (base !== 'fixed' && !sameCell(cg, ce)) {
      const cell = cg || ce;
      const p = portalOf(level, cell);
      
      
      
      
      
      
      
      
      
      const into = cell.kind === 'room'
        ? { x: level.rooms[cell.i].side, z: 0 }
        : { x: -(level.bays[cell.i].car.face || { x: 0, z: -1 }).x, z: -(level.bays[cell.i].car.face || { x: 0, z: -1 }).z };
      const dir = cg ? 1 : -1;
      head = { x: p.x + dir * into.x * 0.6, y: goal.eye.y, z: p.z + dir * into.z * 0.6 };
      if (!ce && cell.kind === 'room') head = alongTheHall(level, state.eye, p, into, cfg) || head;
    }
    if (base === 'orbit') head = toTheDoor(level, state.eye, player) || head;
    
    
    
    
    
    
    
    
    
    if (grabbing && base !== 'fixed' && state.grab > 0.05) {
      
      
      
      
      const want = Math.hypot(head.x - state.eye.x, head.z - state.eye.z);
      const reach = clampInsideLevel(level, state.eye, head, cfg.eyePad, ORBIT.step).dist;
      if (reach < want - 0.35) {
        const gx = goal.eye.x - player.x; const gz = goal.eye.z - player.z;
        const gl = Math.hypot(gx, gz) || 1;
        head = { x: player.x + (gx / gl) * 0.8, y: goal.eye.y, z: player.z + (gz / gl) * 0.8 };
      }
    }
    if (base !== 'fixed') {
      const round = passHim(level, state.eye, head, player, grabbing ? state : null, !grabbing && state.grab > 0.02);
      if (round === head || !grabbing) state.ringWay = 0;
      
      
      const lead = { x: round.x + vx / cfg.rates.eye, z: round.z + vz / cfg.rates.eye };
      head = round !== head && eyeInside(level, lead.x, lead.z, cfg.eyePad) ? { ...round, ...lead } : round;
    }
    
    else if (cfg.fixed.hold) head = roundHim(level, state.eye, head, player, HOLD.pass, 0.15);
    
    
    
    
    
    
    
    
    
    
    
    const dEyeNow = Math.hypot(state.eye.x - player.x, state.eye.z - player.z);
    const dEyeGoal = Math.hypot(head.x - player.x, head.z - player.z);
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const closingFromExcess = base === 'dolly'
      && dEyeGoal < dEyeNow && dEyeNow > cfg.back + cfg.slack;
    const eyeRate = closingFromExcess ? cfg.rates.eyeIn : cfg.rates.eye;
    const ke = 1 - Math.exp(-eyeRate * dt);
    const key = 1 - Math.exp(-cfg.rates.eye * dt);
    let sx = (head.x - state.eye.x) * ke;
    let sy = (goal.eye.y - state.eye.y) * key;
    let sz = (head.z - state.eye.z) * ke;
    const sl = Math.hypot(sx, sy, sz);
    const cap = cfg.maxSpeed * dt;
    if (sl > cap) { const f = cap / sl; sx *= f; sy *= f; sz *= f; }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const from = { x: state.eye.x, z: state.eye.z };
    if (base === 'fixed' || !eyeInside(level, from.x, from.z, cfg.eyePad)) {
      state.eye = { x: from.x + sx, y: state.eye.y + sy, z: from.z + sz };
    } else {
      const moved = stepEye(level, from, sx, sz, cfg.eyePad);
      if (eyeInside(level, moved.x, moved.z, cfg.eyePad)) {
        state.eye = { x: moved.x, y: state.eye.y + sy, z: moved.z };
      } else {
        state.snaps += 1;
        state.eye = { ...goal.eye };
      }
    }
    
    const kt = 1 - Math.exp(-(state.kill > 0 || state.foe > 0 ? KILL.target : cfg.rates.target) * dt);
    let tx = (goal.target.x - state.target.x) * kt;
    let ty = (goal.target.y - state.target.y) * kt;
    let tz = (goal.target.z - state.target.z) * kt;
    const tl = Math.hypot(tx, ty, tz);
    const tcap = cfg.maxTargetSpeed * dt;
    if (tl > tcap) { const f = tcap / tl; tx *= f; ty *= f; tz *= f; }
    state.target = { x: state.target.x + tx, y: state.target.y + ty, z: state.target.z + tz };
    
    const own = state.doorway > 0 && !cfg.mate && !cfg.half && !(state.kill > 0) ? state.doorway * (1 - state.aim) * (1 - state.grab) : 0;
    let lens = goal.fov;
    if (own > 0) {
      const tall = cfg.aspect < 1; const least = fovFor(cfg, base); const most = tall ? PHONE.fovMax : WIDE.fovMax;
      const at = (e) => lensAt(Math.hypot(e.x - player.x, e.z - player.z), tall ? ROOM.share : DOORWAY.wide, least, most);
      
      lens = clamp(goal.fov + (at(state.eye) - at(goal.eye)) * own, least, Math.max(most, goal.fov));
    }
    state.fov = approach(state.fov, lens, cfg.rates.fov, dt);
    
    state.shift = approach(state.shift || 0, goal.shift || 0, cfg.rates.fov, dt);
  }
  state.eye.y = eyeHeight(level, cfg, state.eye.y);
  state.hold = approach(state.hold ?? HOLD.xTall, tight || Math.abs(state.beastTurn || 0) > 0.02 ? HOLD.xPair : HOLD.xTall, cfg.rates.target, dt);
  
  
  const at = (cfg.aimAt || AIM.at).d;
  const behind = aiming && aimEye && base !== 'fixed' && !(state.grab > 0.05) && !(state.kill > 0)
    && aimHidden(level, state.eye, player, at) && !aimHidden(level, aimEye, player, at);
  const late = base !== 'fixed' && !(state.kill > 0) && aiming && !!aimEye && !cfg.fell && at < SWING.near
    && Math.hypot(state.eye.x - player.x, state.eye.z - player.z) > SWING.late;
  state.corner = approach(state.corner || 0, behind || late ? 1 : 0, SWING.rate, dt);
  if (base !== 'fixed') state.target = holdHim(state, player, cfg.aspect, state.hold, state.corner);   
  
  
  
  else if (cfg.fixed.hold && dist3(state.eye, goal.eye) > HOLD.arrived) state.target = holdHim(state, player, cfg.aspect, HOLD.ride, 0, HOLD.ride, HOLD.ride);
  if (dt > 0) stepFrame(state, cfg, dt, base === 'orbit', passing || !!state.leaving);
  state.mode = goal.mode;
  state.frames += 1;
  const off = Math.hypot(state.eye.x - player.x, state.eye.z - player.z);
  
  const armed = base === 'fixed' ? 0 : Math.min(1, 1.6 * Math.max(state.aim, state.grab));
  state.passLens = Math.max(armed, state.passLens > 0.5 && off < PASS.far && base !== 'fixed' ? state.passLens : approach(state.passLens || 0, armed, cfg.rates.fov, dt));
  const seen = {
    eye: { ...state.eye },
    target: { ...state.target },
    fov: lerp(state.fov, Math.max(state.fov, passLens(off, cfg.aspect)), state.passLens),   
    shift: state.shift || 0,
    mode: state.mode,
  };
  return base !== 'fixed' && state.grab > 1e-4 && state.lastGrab ? grabPassing(seen, player, state.lastGrab, state.grab, cfg) : seen;
}
