






























import { createFatigue, tickFatigue, fatigueFraction } from './chaseFatigue.js';

export const ARENA = Object.freeze({
  
  
  
  
  
  
  
  
  width: 5.2,
  length: 62,
  height: 4.6,          
  
  
  
  
  boulderAt: 0.62,
  
  
  
  boulderHeight: 3.45,
  boulderR: 0.74,
  
  
  
  crushRadius: 3.2,
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  pillarR: 0.55,
  
  
  
  
  pillarInset: 1.75,
  pillarEvery: 11,
});








export function pillars() {
  const out = [];
  let i = 0;
  for (let z = ARENA.pillarEvery; z < ARENA.length - 6; z += ARENA.pillarEvery) {
    const side = i % 2 === 0 ? 1 : -1;
    out.push({ x: side * (ARENA.width / 2 - ARENA.pillarInset), z, r: ARENA.pillarR });
    i += 1;
  }
  return out;
}

export const HORSE = Object.freeze({
  
  
  
  
  speed: 4.6,
  
  
  
  stand: 2.5,
  trample: 2.7,
  
  
  shoulder: 0.8,
  
  
  
  turnRun: 0.3,
  turnStand: 2.2,
  
  lane: 1.5,
  
  girth: 1.15,
  
  
  
  
  
  
  metresPerPoint: 2.6,
  
  
  
  giveUpSeconds: 9,
  
  
  rewind: 16,
  
  rockFall: 0.42,
  
  
  
  
  recoverAt: 75,
});





export const ENDURANCE = Object.freeze([1, 0.75, 0.5]);


export const DRAG = Object.freeze({
  wait: 1,       
  pace: 1.8,     
  breath: 0.35,  
  under: 0.6,    
  window: 4,     
});


export function dragHorse(h, him, dt, { since = 99, toRock = 99 } = {}, posts = [], clear = (p) => p) {
  if (since < DRAG.wait || toRock <= ARENA.crushRadius - DRAG.under || !(dt > 0)) return { x: h.x, z: h.z, yaw: h.yaw, moved: 0 };
  const to = steerHorse(h, him, dt, DRAG.pace, posts);
  const p = clear({ x: to.x, z: to.z });
  return { x: p.x, z: p.z, yaw: to.yaw, moved: Math.hypot(p.x - h.x, p.z - h.z) };
}








export function createBossFight({ endurance = 1 } = {}) {
  return {
    
    
    
    fatigue: createFatigue('horse', {
      metresPerPoint: HORSE.metresPerPoint * endurance,
      giveUpSeconds: HORSE.giveUpSeconds,
      recoverAt: HORSE.recoverAt,
    }),
    
    boulder: 'hung',
    boulderT: 0,
    dead: false,
    
    event: null,
  };
}













export function stepBossFight(f, dt, { dist = 99, metres = 0, toBoulder = 99, dragged = 0 } = {}) {
  const n = {
    ...f,
    fatigue: { ...f.fatigue },
    event: null,
  };

  if (n.dead) {
    n.boulderT += dt;   
    return { fight: n, speed: 0, blown: true, canDrop: false };
  }

  
  if (n.boulder === 'falling') {
    n.boulderT += dt;
    if (n.boulderT >= HORSE.rockFall) {
      
      
      
      
      n.boulder = 'landed';
      n.boulderT = 0;
      
      
      
      
      
      
      
      
      
      
      if (n.fatigue.gaveUp && toBoulder <= ARENA.crushRadius) {
        n.dead = true;
        n.event = 'crushed';
      } else {
        n.event = 'missed';
      }
    }
    return { fight: n, speed: 0, blown: n.fatigue.gaveUp, canDrop: false };
  }
  if (n.boulder === 'landed') {
    n.boulderT += dt;
    if (!n.dead && n.boulderT >= 1.4) { n.boulder = 'rewinding'; n.boulderT = 0; }
  } else if (n.boulder === 'rewinding') {
    n.boulderT += dt;
    if (n.boulderT >= HORSE.rewind) { n.boulder = 'hung'; n.boulderT = 0; n.event = 'rewound'; }
  }

  
  const wasBlown = n.fatigue.gaveUp;
  n.fatigue = tickFatigue(n.fatigue, wasBlown && dragged > 0 ? dt * DRAG.breath : dt, { pursuing: true, metres });
  if (!wasBlown && n.fatigue.gaveUp) n.event = 'blown';
  if (wasBlown && !n.fatigue.gaveUp) n.event = 'recovered';
  
  if (!n.fatigue.gaveUp) n.under = false;
  else if (!n.under && toBoulder <= ARENA.crushRadius) { n.under = true; n.fatigue.givenUpFor = Math.max(n.fatigue.givenUpFor, DRAG.window); }

  const blown = n.fatigue.gaveUp;
  return {
    fight: n,
    speed: blown ? 0 : HORSE.speed,
    blown,
    
    
    canDrop: blown && n.boulder === 'hung' && toBoulder <= ARENA.crushRadius,
    exhaustion: fatigueFraction(n.fatigue),
    dist,
  };
}









export function cutCable(f) {
  if (f.boulder !== 'hung' || f.dead) return f;
  return { ...f, boulder: 'falling', boulderT: 0, event: 'cut' };
}








function roundPost(h, him, posts) {
  const dx = him.x - h.x; const dz = him.z - h.z;
  const len = Math.hypot(dx, dz) || 1;
  let first = null; let near = Infinity;
  for (const q of posts) {
    const along = ((q.x - h.x) * dx + (q.z - h.z) * dz) / len;
    const clear = q.r + HORSE.girth;
    if (along <= 0 || along >= len || along >= near) continue;
    
    if (Math.abs((q.x - h.x) * dz - (q.z - h.z) * dx) / len >= (len > HORSE.stand ? clear : q.r + 0.2)) continue;
    near = along; first = q;
  }
  if (!first) return him;
  
  const open = -Math.sign(first.x) || 1; const ring = first.r + HORSE.girth + 0.15;
  const angle = (p) => Math.atan2(p.z - first.z, (p.x - first.x) * open);
  const from = angle(h); const left = angle(him) - from;
  const on = Math.acos(Math.min(1, ring / Math.hypot(h.x - first.x, h.z - first.z))) + 0.5;
  const a = from + Math.max(-on, Math.min(on, left));
  return { x: first.x + Math.cos(a) * ring * open, z: first.z + Math.sin(a) * ring };
}






export function steerHorse(h, him, dt, speed, posts = []) {
  if (!(speed > 0)) return { x: h.x, z: h.z, yaw: h.yaw, metres: 0 };
  const dist = Math.hypot(him.x - h.x, him.z - h.z);
  const to = roundPost(h, him, posts);
  const dx = to.x - h.x; const dz = to.z - h.z;
  const want = Math.atan2(dx, dz) - h.yaw;
  const off = Math.atan2(Math.sin(want), Math.cos(want));
  
  const go = to !== him || dist > HORSE.stand ? Math.max(0, Math.cos(off)) : 0;
  const rate = (HORSE.turnStand + (HORSE.turnRun - HORSE.turnStand) * go) * dt;
  const yaw = h.yaw + Math.max(-rate, Math.min(rate, off));
  const metres = speed * go * dt;
  const x = Math.max(-HORSE.lane, Math.min(HORSE.lane, h.x + Math.sin(yaw) * metres));
  return { x, z: h.z + Math.cos(yaw) * metres, yaw, metres };
}


export function tramples(h, him) {
  const dx = him.x - h.x; const dz = him.z - h.z;
  const ahead = dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw);
  const side = dx * Math.cos(h.yaw) - dz * Math.sin(h.yaw);
  return ahead > 0 && ahead < HORSE.trample && Math.abs(side) < HORSE.shoulder;
}




export const CHARGE = Object.freeze({
  away: 5.8,     
  pace: 4.2,     
  run: 0.9,      
                 
  swing: 0.5,    
  enough: 1.3,   
  least: 3.4,    
  gather: 0.35, 
  up: 1.4,       
                 
  off: 8,        
  past: 4,       
                 
  inward: 0.5,   
                 
  picks: 0.7,    
  dare: 3.9,     
});







export function chargeHorse(h, him, dt, speed, posts = [], clear = (p) => p) {
  if (!(speed > 0) || !(dt > 0)) return { x: h.x, z: h.z, yaw: h.yaw, metres: 0, moved: 0, back: 0, gather: 0, run: 0, stood: 0, blow: false };
  const gone = (p) => Math.hypot(p.x - h.x, p.z - h.z);
  if (him.down && !(h.back > 0)) h = Math.hypot(him.x - h.x, him.z - h.z) < CHARGE.least && !(h.gather > 0) ? { ...h, back: dt, line: true } : { ...h, gather: CHARGE.up + dt, line: true };
  if (h.back > 0) {
    const dx = him.x - h.x; const dz = him.z - h.z;
    const off = Math.atan2(dx, dz) - h.yaw;
    const rate = HORSE.turnStand * dt;
    const yaw = h.yaw + Math.max(-rate, Math.min(rate, Math.atan2(Math.sin(off), Math.cos(off))));
    const step = CHARGE.pace * dt;
    
    const to = roundPost(h, { x: h.x - Math.sin(yaw) * 4, z: h.z - Math.cos(yaw) * 4 }, posts);
    const far = Math.hypot(to.x - h.x, to.z - h.z) || 1;
    const sx = ((to.x - h.x) / far) * step;
    const x = Math.max(-HORSE.lane, Math.min(HORSE.lane, h.x + sx));
    
    const lost = Math.max(0, Math.abs(sx) - Math.abs(x - h.x));
    const z = h.z + ((to.z - h.z) / far) * step - (Math.sign(dz) || 1) * lost;
    const end = Math.max(-1, Math.min(ARENA.length + 1, z));
    
    const aside = end === z ? x : Math.max(-HORSE.lane, Math.min(HORSE.lane, x - (Math.sign(dx) || 1) * step));
    const p = clear({ x: aside, z: end });
    const moved = gone(p);
    const gap = Math.hypot(him.x - p.x, him.z - p.z);
    const done = gap >= (him.down ? CHARGE.off : CHARGE.away) || (h.back >= CHARGE.enough && (gap >= CHARGE.least || moved < step / 2));
    return { x: p.x, z: p.z, yaw, metres: 0, moved: -moved, back: done ? 0 : h.back + dt, gather: done ? CHARGE.gather : 0, run: 0, stood: 0, blow: false, line: h.line };
  }
  if (h.gather > 0 && (h.gather > CHARGE.gather || Math.hypot(him.x - h.x, him.z - h.z) > CHARGE.dare)) {
    const line = h.line && h.gather <= CHARGE.picks ? holdLine(h, him) : h.line;
    const eye = line && line !== true ? line : him;
    const off = Math.atan2(eye.x - h.x, eye.z - h.z) - h.yaw; const rate = HORSE.turnStand * dt;
    const yaw = h.yaw + Math.max(-rate, Math.min(rate, Math.atan2(Math.sin(off), Math.cos(off))));
    return { x: h.x, z: h.z, yaw, metres: 0, moved: 0, back: 0, gather: Math.max(0, h.gather - dt), run: 0, stood: 0, blow: false, line };
  }
  const line = holdLine(h, him);
  const to = steerHorse(h, line || him, dt, speed, posts);
  const p = clear({ x: to.x, z: to.z });
  const metres = gone(p);
  const at = { x: p.x, z: p.z, yaw: to.yaw };
  const stood = metres > speed * dt * 0.25 ? 0 : (h.stood || 0) + dt;
  const run = stood > CHARGE.swing ? 0 : (h.line && !line ? 0 : h.run || 0) + (stood ? 0 : metres);   
  const reach = tramples(at, him);
  const blow = reach && run >= CHARGE.run;
  return { ...at, metres, moved: metres, gather: 0, run, stood, blow, line: blow || stood > CHARGE.swing ? null : line, back: reach && !blow && to.metres === 0 ? dt : 0 };
}


function holdLine(h, him) {
  if (!h.line) return null;
  if (h.line === true) return { x: him.x - Math.sign(him.x) * Math.min(CHARGE.inward, Math.abs(him.x)), z: him.z, on: false };
  const { line } = h; const sx = Math.sin(h.yaw); const cz = Math.cos(h.yaw);
  if ((him.x - h.x) * sx + (him.z - h.z) * cz < 0) return null;
  const left = Math.hypot(line.x - h.x, line.z - h.z);
  if (left > HORSE.stand + 0.1) return line;
  return line.on ? null : { x: h.x + sx * (left + CHARGE.past), z: h.z + cz * (left + CHARGE.past), on: true };
}


export function boltOnHide(p, d, circles, range) {
  let near = null;
  for (const c of circles || []) {
    const along = (c.x - p.x) * d.x + (c.z - p.z) * d.z;
    const side = (c.x - p.x) * d.z - (c.z - p.z) * d.x;
    if (Math.abs(side) >= c.r) continue;
    const at = along - Math.sqrt(c.r * c.r - side * side);
    if (at > 0 && at < range && (near === null || at < near.d)) {
      near = { d: at, n: { x: (p.x + d.x * at - c.x) / c.r, z: (p.z + d.z * at - c.z) / c.r } };
    }
  }
  return near;
}


export const KILL_HOLD = 1.8;

export const CABLE_REACH = 9;


const LEAD_PAST = 1.2;


export function atCable(p, yaw, rock) {
  if (Math.hypot(p.x - rock.x, p.z - rock.z) >= CABLE_REACH) return false;
  const off = Math.atan2(-(rock.x - p.x), rock.z - p.z) - yaw;
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.5;
}








export function killShot(f, toBoulder, stoodStill = false) {
  if (f.dead) return f.boulderT < KILL_HOLD || stoodStill;
  if (!f.fatigue.gaveUp || toBoulder > ARENA.crushRadius) return false;
  return f.boulder !== 'rewinding';
}







export function leadShot(f, him, h, rock, was = false) {
  if (f.dead || !f.fatigue.gaveUp || f.boulder !== 'hung') return false;
  const past = him.z - rock.z;
  if (Math.hypot(him.x - rock.x, past) >= CABLE_REACH) return false;
  return Math.abs(past) > (was ? 0.2 : LEAD_PAST) && past * (h.z - rock.z) < 0;
}


export function boulderPoint(z0, z1) {
  return z0 + (z1 - z0) * ARENA.boulderAt;
}












export function bossLevel() {
  const runs = [{
    axis: 'z', x0: 0, z0: 0, x1: 0, z1: ARENA.length, w: ARENA.width,
  }];
  
  
  
  
  
  
  
  
  
  
  
  
  
  const BAY = { w: 3.0, d: 3.4, car: 3.1 };
  const mouthZ = -ARENA.width / 2;
  const bays = [
    {
      kind: 'arrival',
      x0: -BAY.w / 2, x1: BAY.w / 2,
      z0: mouthZ - BAY.d, z1: mouthZ,
      side: 0,
      car: { x: 0, z: mouthZ - BAY.d + BAY.car / 2, face: { x: 0, z: 1 } },
    },
    {
      kind: 'departure',
      x0: -BAY.w / 2, x1: BAY.w / 2,
      
      
      
      
      
      
      z0: ARENA.length + ARENA.width / 2, z1: ARENA.length + ARENA.width / 2 + BAY.d,
      side: 0,
      car: { x: 0, z: ARENA.length + ARENA.width / 2 + BAY.d - BAY.car / 2, face: { x: 0, z: -1 } },
    },
  ];
  return {
    seed: 'boss',
    boss: true,
    runs,
    rooms: [],
    bays,
    
    start: { x: 0, z: mouthZ + 1.5 },
    
    exit: { x: 0, z: ARENA.length + ARENA.width / 2 - 0.5 },
    width: ARENA.width,
    height: ARENA.height,
    length: ARENA.length,
    
    
    posts: pillars(),
    boulder: { x: 0, z: boulderPoint(0, ARENA.length), y: ARENA.boulderHeight },
  };
}
