









export const REST = Object.freeze({
  colour: 0x8cffbe,        
  words: 'REST AREA',      
  hearAt: 11,              
});





export function restDoor(room, { width = 3.2 } = {}) {
  const { x, z, w } = room.door;
  const out = -room.side;                       
  return {
    out,
    
    
    sign: { x: x + out * 0.66, y: 2.38, z: z - w / 2 - 0.35, size: 0.64 },
    strips: [-1, 1].map((s) => ({ x: x + out * 0.08, y: 1.15, z: z + s * (w / 2 + 0.06), h: 2.1 })),
    
    lamp: { x: x + out * Math.min(0.5, width / 4), y: 2.5, z },
  };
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


export const shelfSpot = (room) => ({ x: (room.x0 + room.x1) / 2 + room.side * 0.8, z: room.z1 - 0.32 });





export const hungBeside = (p, room) => (p.name === 'noticeBoard' ? { ...p, x: shelfSpot(room).x - room.side * 1.55 } : p);
