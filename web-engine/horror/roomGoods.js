
















export const GOODS = Object.freeze({
  item: 24,        
  enemy: 16,       
  empty: 8,        
  heal: 35,
  side: 0.45,      
  behind: 0.45,    
});



export const GOODS_LAMP = Object.freeze({ out: 0.32, y: 2.38 });





export function goodsIn(m, roll) {
  const x = (m.x0 + m.x1) / 2; const z = (m.z0 + m.z1) / 2;
  if (m.contents === 'enemy') {
    const back = x + m.side * GOODS.behind;
    return [
      { x: back, z: z - GOODS.side, ammo: true, n: GOODS.enemy },
      { x: back, z: z + GOODS.side, ammo: false, n: GOODS.heal },
    ];
  }
  if (m.contents === 'empty') return [{ x, z, ammo: true, n: GOODS.empty }];
  return [roll > 0.45 ? { x, z, ammo: true, n: GOODS.item } : { x, z, ammo: false, n: GOODS.heal }];
}





export const ARENA_GOODS = Object.freeze({ n: 16, x: 1.75, z: 27.5, y: 0.5, back: 2.5 });





export function restock(it, dry, dt) {
  if (!it.restocks || !it.taken || !dry) { it.dryFor = 0; return false; }
  it.dryFor = (it.dryFor || 0) + Math.max(0, dt);
  if (it.dryFor < ARENA_GOODS.back) return false;
  it.dryFor = 0; it.taken = false;
  return true;
}


export function roomGoods(plan, hash) {
  return plan.rooms.filter((m) => m.kind === 'back').map((room) => ({
    room,
    goods: goodsIn(room, hash((room.x0 + room.x1) / 2, (room.z0 + room.z1) / 2)),
    lamp: { x: room.door.x - room.side * GOODS_LAMP.out, side: room.side, y: GOODS_LAMP.y, z: room.door.z },
  }));
}
