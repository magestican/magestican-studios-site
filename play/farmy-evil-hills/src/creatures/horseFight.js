





import { CHARGE, HORSE, tramples } from '../../../../web-engine/horror/boss.js';
import { GIVE_UP_AT, fatigueFraction } from '../../../../web-engine/horror/chaseFatigue.js';


export const runView = (b) => ({
  x: b.x, z: b.z, quarry: b.quarry, anim: { state: b.run > 0 && !(b.back > 0) ? 'windup' : 'stalk' },
});


export const inItsWay = (b, men, man, run) => (run >= CHARGE.run
  ? (men || []).filter((m) => m !== man && !m.out && tramples(b, m)) : []);


const CHARGE_SEEN = 14;
export const chargeInSight = (b, man) => !!b && b.alive && !(b.back > 0) && (b.run > 0 || (b.paceShown || 0) > 1)
  && Math.hypot(b.x - man.x, b.z - man.z) < CHARGE_SEEN;




export const BLOW_SOLID = Object.freeze({ ahead: 0.22, after: 0.28, alpha: 0.92, rate: 18 });   


export function inBlow(b, man, now) {
  if (now - (b.hitAt?.me ?? -9) < BLOW_SOLID.after) return true;
  const pace = b.paceShown || 0;
  if (!b.alive || b.back > 0 || !(b.run >= CHARGE.run || (b.run === undefined && pace > HORSE.speed / 2))) return false;
  const s = HORSE.speed * BLOW_SOLID.ahead;
  return tramples(b, man) || tramples({ x: b.x + Math.sin(b.yaw) * s, z: b.z + Math.cos(b.yaw) * s, yaw: b.yaw }, man);
}


export function bossFacts(b, fight) {
  if (b.kind !== 'horse' || !fight) return null;
  return {
    yaw: b.yaw ?? 0,
    boulder: fight.boulder,
    t: fight.boulderT,
    tired: fatigueFraction(fight.fatigue),
    blown: !!fight.fatigue.gaveUp,
    dead: !!fight.dead,
    meet: fight.meet ? fight.meet.phase : '',   
  };
}


const DRIFT_S = 0.3;


export function guestFight(f, heard, dt) {
  const n = { ...f, event: null, boulderT: f.boulder === 'hung' ? 0 : f.boulderT + dt };
  if (!heard) return n;
  n.heard = true;
  n.fatigue = { ...f.fatigue, value: heard.tired * GIVE_UP_AT, gaveUp: heard.blown };
  n.boulder = heard.boulder;
  n.dead = heard.dead;
  n.meet = heard.meet ? { phase: heard.meet } : null;
  const same = f.boulder === heard.boulder;
  
  n.boulderT = same && Math.abs(n.boulderT - heard.t) < DRIFT_S ? Math.max(n.boulderT, heard.t) : heard.t;
  if (!f.heard) return n;   
  if (!same && heard.boulder === 'falling') n.event = 'cut';
  else if (!same && heard.boulder === 'landed') n.event = heard.dead ? 'crushed' : 'missed';
  else if (heard.blown !== !!f.fatigue.gaveUp) n.event = heard.blown ? 'blown' : 'recovered';
  else if (heard.meet === 'rise' && f.meet?.phase === 'wait') n.event = 'rise';
  return n;
}


export function guestPace(b, from, dt) {
  const dx = b.x - from.x; const dz = b.z - from.z; const far = Math.hypot(dx, dz);
  if (!(dt > 0) || far > 1) return { moved: 0, pace: 0 };   
  const back = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw) < 0;
  const raw = Math.min(HORSE.speed, far / dt);
  const was = b.paceShown || 0;
  return { moved: back ? -far : far, pace: was + (raw - was) * Math.min(1, dt * 12) };
}
