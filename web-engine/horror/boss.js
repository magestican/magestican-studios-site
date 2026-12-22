






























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
});











export function createBossFight({ endurance = 1 } = {}) {
  return {
    
    
    
    fatigue: createFatigue('horse', {
      metresPerPoint: HORSE.metresPerPoint * endurance,
      giveUpSeconds: HORSE.giveUpSeconds,
    }),
    
    boulder: 'hung',
    boulderT: 0,
    dead: false,
    
    event: null,
  };
}













export function stepBossFight(f, dt, { dist = 99, metres = 0, toBoulder = 99 } = {}) {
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
  n.fatigue = tickFatigue(n.fatigue, dt, { pursuing: true, metres });
  if (!wasBlown && n.fatigue.gaveUp) n.event = 'blown';
  if (wasBlown && !n.fatigue.gaveUp) n.event = 'recovered';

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
    near = along; first = { x: q.x - Math.sign(q.x) * (clear + 0.15), z: q.z };
  }
  return first ?? him;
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


export const KILL_HOLD = 1.8;

export const CABLE_REACH = 9;








export function killShot(f, toBoulder, stoodStill = false) {
  if (f.dead) return f.boulderT < KILL_HOLD || stoodStill;
  if (!f.fatigue.gaveUp || toBoulder > ARENA.crushRadius) return false;
  return f.boulder !== 'rewinding';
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
