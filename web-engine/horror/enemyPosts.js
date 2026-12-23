



















import { rosterFor, openingFor, openingRosterAt } from './acts.js';
import { GATES, porkerFloorAt, postKey } from './gates.js';
import { pointBehind, progressAt, routeLength, routePointAt } from './level.js';
import { ambushPost, cornersOf } from './packBehaviour.js';

export const POSTS = Object.freeze({
  apart: 5,        
  fromGate: 2.5,   
  fromStart: 10,   
  reach: 14,       
});

const apartOf = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);


export function restDoorOf(plan) {
  const m = plan.rooms.find((q) => q.kind === 'safe');
  return m ? m.door : null;
}








export function enemyPosts(plan, level, { gates = [], pick = 0 } = {}) {
  const act = rosterFor(level);
  if (!act) return null;
  const rest = restDoorOf(plan);
  const startP = progressAt(plan, plan.start.x, plan.start.z);
  const end = routeLength(plan);
  const floor = porkerFloorAt(plan, openingFor(level).porkerNotBeforeRun);
  const placed = [];
  const free = (q) => (!rest || apartOf(q, rest) >= GATES.minFromRestDoor)
    && gates.every((g) => apartOf(q, g) >= POSTS.fromGate)
    && placed.every((o) => apartOf(q, o) >= POSTS.apart);
  const put = (o) => { placed.push(o); return o; };

  
  const rooms = plan.rooms.filter((m) => m.contents === 'enemy').map((m) => {
    const x = (m.x0 + m.x1) / 2; const z = (m.z0 + m.z1) / 2;
    const door = progressAt(plan, m.door.x, m.door.z);
    
    
    
    
    return put({ species: 'porker', x, z, progress: door, from: 'room', notBefore: door < floor ? floor : 0 });
  });

  
  
  
  let ambush = null;
  const cs = cornersOf(plan);
  const first = level <= 1 ? 1 : 0;
  const n = cs.length - first;
  const k0 = Math.floor(pick * n);
  for (let i = 0; i < n && !ambush; i += 1) {
    const k = first + ((k0 + i) % n);
    const post = ambushPost(plan, k);
    if (free(post)) {
      
      ambush = put({
        species: k >= 2 ? 'porker' : 'chicken', x: post.x, z: post.z,
        progress: progressAt(plan, post.x, post.z), from: 'ambush', posted: true, yaw: post.yaw, corner: k, notBefore: 0,
      });
    }
  }

  
  const along = (species, from, want, side = 0) => {
    const at = (p) => {
      const q = routePointAt(plan, p);
      return { x: q.x + (q.dir.z ? side : 0), z: q.z + (q.dir.z ? 0 : side), progress: p };
    };
    for (let s = 0; s <= POSTS.reach; s += 0.5) {
      for (const p of s ? [want + s, want - s] : [want]) {
        if ((s && p < startP + POSTS.fromStart) || p < 0 || p > end) continue;
        if (species === 'porker' && p < floor) continue;
        const q = at(p);
        if (free(q)) return put({ species, ...q, from, notBefore: 0 });
      }
    }
    return put({ species, ...at(want), from, notBefore: 0 });
  };

  
  
  const pack = act.behind.map((back, i) => {
    const p = startP - back >= 2 ? pointBehind(plan, plan.start.x, plan.start.z, back) : null;
    
    const from = startP + (act.packAfterOpening ? act.opening.first.ahead : 0);
    const o = along('chicken', 'pack', p ? progressAt(plan, p.x, p.z) : from + back, (i % 2 ? 1 : -1) * 0.5);
    if (act.packAfterOpening && !p) o.afterOpening = true;
    return o;
  });

  
  const breaches = [];
  const corner = [];
  const roster = openingRosterAt(plan, level);
  for (const [species, list] of [['porker', roster.porkers], ['cow', roster.cows]]) {
    for (const q of list) {
      const gi = gates.findIndex((g) => g.post === postKey(species, q.run));
      if (gi >= 0) breaches.push({ gi, species, notBefore: species === 'porker' ? floor : 0 });
      else corner.push(along(species, 'corner', q.progress));
    }
  }

  
  const ahead = [];
  if (act.ahead >= 1 && plan.runs.length > 2) {
    const r = plan.runs[2];
    ahead.push(along('chicken', 'ahead', progressAt(plan, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)));
  }

  return {
    standing: [...pack, ...ahead, ...(ambush ? [ambush] : []), ...rooms, ...corner], breaches, ambush, floor,
  };
}
