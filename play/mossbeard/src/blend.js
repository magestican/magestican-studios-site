









export const ROOM_LIGHT = Object.freeze({
  
  hollow: { side: 'left', key: [255, 228, 150], rim: 0.55, lit: 0.9, air: { sepia: 0.2, turn: 10, sat: 0.95 },
    cast: 5, lean: 16, long: 1.3, shade: [4, 10, 4] },
});

export const BLEND_KEYS = Object.freeze(['--fig-lit', '--fig-air', '--rim-x', '--rim', '--cast-x', '--lean', '--long', '--shade', '--shade-mid']);


export function blendVars(room) {
  const l = ROOM_LIGHT[room];
  if (!l) return Object.fromEntries(BLEND_KEYS.map((k) => [k, '']));
  const away = l.side === 'left' ? 1 : -1; 
  return {
    '--fig-lit': String(l.lit),
    '--fig-air': `sepia(${l.air.sepia}) hue-rotate(${l.air.turn}deg) saturate(${l.air.sat})`,
    '--rim-x': `${-away * 1.5}px`,
    '--rim': `rgba(${l.key.join(', ')}, ${l.rim})`,
    '--cast-x': `${away * l.cast}px`,
    '--lean': `${away * l.lean}%`,
    '--long': String(l.long),
    '--shade': `rgba(${l.shade.join(', ')}, 0.78)`,
    '--shade-mid': `rgba(${l.shade.join(', ')}, 0.42)`,
  };
}


export const flipVar = (flip) => (flip ? '-1' : '1');
