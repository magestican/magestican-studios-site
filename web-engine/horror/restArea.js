









export const REST = Object.freeze({
  colour: 0x8cffbe,        
  words: 'REST AREA',      
  
  
  paint: Object.freeze({ wall: 0xb4b8a6, trim: 0x2c5e44, floor: 0x86887a }),
  hearAt: 11,              
});






export const SIGN_OUT = Object.freeze({ left: 1.6, right: 0.66 });





export function restDoor(room, { width = 3.2 } = {}) {
  const { x, z, w } = room.door;
  const out = -room.side;                       
  return {
    out,
    
    
    sign: { x: x + out * SIGN_OUT[room.side > 0 ? 'left' : 'right'], y: 2.38, z: z - w / 2 - 0.35, size: 0.64 },
    
    strips: [-1, 1].map((s) => ({ x: x + out * 0.08, y: 1.15, z: z + s * (w / 2 + 0.06), h: 2.1, t: 0.12 })),
    
    lamp: { x: x + out * Math.min(0.5, width / 4), y: 2.5, z },
  };
}


export const HANGS_LOW = Object.freeze({ names: Object.freeze(['heatLamp', 'meatHook']), before: 7, past: 0.6 });


export function clearOfSigns(deck, dressing, { width = 3.2 } = {}) {
  const { names, before, past } = HANGS_LOW;
  const signs = deck.rooms.filter((m) => m.door && m.on).map((m) => ({ x: m.on.x0, z: restDoor(m).sign.z }));
  const hides = (p) => signs.some((s) => Math.abs(p.x - s.x) < width / 2 && p.z > s.z - before && p.z < s.z + past);
  return { ...dressing, props: dressing.props.filter((p) => !names.includes(p.name) || !hides(p)) };
}


export function restDistance(room, at, { width = 3.2 } = {}) {
  if (at.x > room.x0 && at.x < room.x1 && at.z > room.z0 && at.z < room.z1) return 0;
  const mid = room.on ? room.on.x0 : room.door.x - room.side * (width / 2);
  if (Math.abs(at.x - mid) > width / 2 + 0.2) return Infinity;
  if (room.on) {
    const lo = Math.min(room.on.z0, room.on.z1) - width / 2; const hi = Math.max(room.on.z0, room.on.z1) + width / 2;
    if (at.z < lo || at.z > hi) return Infinity;
  }
  
  return Math.max(0.01, Math.abs(at.z - room.door.z));
}


export function signBox(room) { const s = restDoor(room).sign; return { x: s.x, z: s.z, top: s.y + s.size / 2 + 0.03, low: s.y - s.size / 2, half: s.size / 2 }; }





export function signInHall(doors, at) {
  let best = null; let near = Infinity;
  for (const d of doors) {
    if (!d.room || !(d.k > 0)) continue;
    const far = restDistance(d.room, at);
    if (far < near) { near = far; best = d; }
  }
  return best && { ...signBox(best.room), share: best.k };
}


export function restHeard(room, at, opts = {}) {
  const d = restDistance(room, at, opts);
  if (d === 0) return 1;
  if (!(d < REST.hearAt)) return 0;
  return 0.55 * (1 - d / REST.hearAt);
}







export function restMix(heard) {
  const h = Math.min(1, Math.max(0, heard));
  return { tape: 1 - h, rest: h, cutoff: h === 1 ? 14000 : 700 };
}


export const crossSpot = (room) => ({ x: (room.side > 0 ? room.x1 : room.x0) - room.side * 0.012, y: 2.02, z: (room.z0 + room.z1) / 2, yaw: -room.side * Math.PI / 2, size: 0.72 });


export const shelfSpot = (room) => ({ x: (room.x0 + room.x1) / 2 + room.side * 0.8, z: room.z1 - 0.32 });





export const hungBeside = (p, room) => (p.name === 'noticeBoard' ? { ...p, x: shelfSpot(room).x - room.side * 1.55 } : p);
