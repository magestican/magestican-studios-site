









import { applyDamage, centreMassHeight, resolveHit, statusOf } from './dismemberment.js';
import { hitReact } from './creatureAnim.js';
import { boltFrame } from './shotLine.js';

export const BLOW = Object.freeze({
  id: 'toolBlow',
  lands: 10 / 30,
  time: 21 / 30,
  every: 1,            
  raise: 0.08,         
  



  across: 0.12,
  
  choke: Object.freeze({ back: 0.17, up: 0.05 }),
  halfAngle: 1.05,     
  
  reach: Object.freeze({ chicken: 1.4, porker: 1.75, cow: 1.85 }),
  
  shove: Object.freeze({ chicken: 0.6, porker: 0.2, cow: 0 }),
  
  spec: Object.freeze({
    id: 'toolBlow', range: 1.85, limbDamage: 30, torsoDamage: 30, severBonus: 1, stagger: 0.6, targets: 1, burnDps: 0, ammoPerShot: 0,
  }),
  hitStop: 0.06,
});


export const readyBlow = () => ({ t: 99, landed: true, at: null });

export const blowing = (s) => s.t < BLOW.time;

export const canBlow = (s) => s.t >= BLOW.every;

export function startBlow(s, at = null) {
  if (!canBlow(s)) return false;
  s.t = 0; s.landed = false; s.at = at;
  return true;
}


export function dropBlow(s) {
  if (blowing(s)) s.t = BLOW.time;
  s.landed = true; s.at = null;
}


export function stepBlow(s, dt) {
  s.t += Math.max(0, dt);
  if (s.landed || s.t < BLOW.lands) return false;
  s.landed = true;
  return true;
}


export const blowShare = (s) => (blowing(s) ? Math.min(1, s.t / BLOW.raise) : 0);


export function inReach(from, yaw, b, extra = 0, all = false) {
  const far = BLOW.reach[b.kind];
  if (!far || !b.alive) return false;
  const dx = b.x - from.x; const dz = b.z - from.z; const d = Math.hypot(dx, dz);
  if (d > far + extra) return false;
  if (all || d < 1e-6) return true;
  return (dx * -Math.sin(yaw) + dz * Math.cos(yaw)) / d >= Math.cos(BLOW.halfAngle);
}


export function blowTarget(from, yaw, animals, { open = () => true, extra = 0, all = false } = {}) {
  let best = null; let near = Infinity;
  for (const b of animals) {
    if (!inReach(from, yaw, b, extra, all) || !open(b)) continue;
    const d = Math.hypot(b.x - from.x, b.z - from.z);
    if (d < near) { near = d; best = b; }
  }
  return best;
}


export function squareTo(from, b) {
  const dx = b.x - from.x; const dz = b.z - from.z; const c = Math.cos(BLOW.across); const s = Math.sin(BLOW.across);
  return { x: dx * c + dz * s, z: dz * c - dx * s };
}






export function landBlow(b, from, height) {
  const dx = b.x - from.x; const dz = b.z - from.z; const d = Math.hypot(dx, dz) || 1e-6;
  const to = boltFrame(b, from); const y = centreMassHeight(b.kind) * height; const past = 1.8;
  const hit = resolveHit(b.creature, to(from.x, 1.3, from.z), to(from.x + dx * past, 1.3 + (y - 1.3) * past, from.z + dz * past));
  const id = hit ? hit.id : 'torso';
  applyDamage(b.creature, id, BLOW.spec.limbDamage);
  if (b.anim) b.anim = hitReact(b.anim, b.kind, id, BLOW.spec.stagger, Math.PI);   
  const back = BLOW.shove[b.kind] || 0;
  if (back > 0) b.knock = { x: dx / d, z: dz / d, left: back, total: back, moved: 0 };
  return { id, killed: !statusOf(b.creature).alive };
}


export const toolShare = (s) => (blowing(s) ? Math.min(blowShare(s), (BLOW.time - s.t) / 0.1) : 0);





export function toolLine(right, left) {
  const d = [left[0] - right[0], left[1] - right[1], left[2] - right[2]]; const n = Math.hypot(...d) || 1;
  return { pitch: Math.atan2(-d[2], d[0]), turn: Math.asin(Math.max(-1, Math.min(1, d[1] / n))) };
}
