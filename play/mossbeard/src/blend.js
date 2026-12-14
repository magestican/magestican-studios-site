
















export const ROOM_LIGHT = Object.freeze({
  
  
  hollow: { side: 'left', key: [255, 228, 150], rim: 0.55, lit: 0.9, form: 0.4, air: { sepia: 0.2, turn: 10, sat: 0.95 },
    cast: 5, lean: 16, long: 1.3, shade: [4, 10, 4], paint: { contrast: 1.26, sat: 1.08, sepia: 0, bright: 0.8 } },
  
  
  
  burrow: { side: 'right', key: [255, 190, 110], rim: 0.5, lit: 0.92, form: 0.3, air: { sepia: 0.22, turn: -4, sat: 1 },
    cast: 5, lean: 14, long: 1.25, shade: [10, 7, 2],
    glow: { at: [85, 45], size: [90, 70], stops: [[255, 190, 120, 0], [220, 150, 90, 45], [120, 80, 50, 100]] } },
  
  
  garden: { side: 'right', key: [255, 190, 110], rim: 0.5, lit: 0.92, form: 0.3, air: { sepia: 0.22, turn: -4, sat: 1 },
    cast: 5, lean: 14, long: 1.25, shade: [10, 7, 2] },
  
  
  
  wood: { side: 'left', key: [240, 235, 170], rim: 0.5, lit: 0.74, form: 0.45, air: { contrast: 0.88, sepia: 0.12, turn: 6, sat: 0.95 },
    cast: 4, lean: 12, long: 1.2, shade: [6, 12, 6], paint: { contrast: 1.1, sat: 0.78, sepia: 0.22, bright: 0.9 },
    glow: { at: [20, 30], size: [110, 80], stops: [[255, 250, 235, 0], [225, 215, 190, 55], [150, 140, 120, 100]] } },
  
  bridge: { side: 'right', key: [250, 225, 140], rim: 0.5, lit: 0.88, form: 0.3, air: { sepia: 0.18, turn: 8, sat: 0.95 },
    cast: 4, lean: 14, long: 1.25, shade: [5, 9, 3] },
  
  mire: { side: 'left', key: [215, 235, 190], rim: 0.45, lit: 0.68, form: 0.5, air: { contrast: 0.86, sepia: 0.16, turn: 10, sat: 0.88 },
    cast: 4, lean: 12, long: 1.2, shade: [3, 9, 8] },
  
  
  hall: { side: 'right', key: [235, 235, 200], rim: 0.5, lit: 0.72, form: 0.5, air: { contrast: 0.88, sepia: 0.12, turn: -8, sat: 0.9 },
    cast: 4, lean: 12, long: 1.2, shade: [8, 5, 12], paint: { sat: 0.72, sepia: 0.18, bright: 0.96 } },
  
  
  
  edge: { side: 'right', key: [255, 200, 120], rim: 0.35, lit: 0.9, form: 0.25, air: { sepia: 0.24, turn: -6, sat: 1 },
    cast: 2, lean: 6, long: 1.3, shade: [8, 8, 4], paint: { contrast: 1.28, sat: 0.74, sepia: 0.1, bright: 0.74 } },
  
  
  
  
  
  spire: { side: 'right', key: [255, 205, 120], rim: 0.5, lit: 0.87, form: 0.5, air: { sepia: 0.15, turn: 10, sat: 0.9 },
    cast: 5, lean: 14, long: 1.3, shade: [3, 8, 8], paint: { contrast: 1.26, sat: 0.95, sepia: 0.16, bright: 0.76 },
    glow: { at: [75, 30], size: [100, 90], stops: [[255, 250, 240, 0], [225, 215, 195, 50], [150, 140, 125, 100]] } },
});




export const FIG_MIST = Object.freeze({
  bramble_hound: 'brightness(0.78) contrast(0.9) sepia(0.25) hue-rotate(19deg) saturate(0.9)',
});






export const FIG_VEIL = Object.freeze({
  bramble_hound: Object.freeze({ at: [33, 27], r: [22, 17], rgb: [150, 150, 120], a: [0.85, 0.45] }),
});





export const FIG_AIR = Object.freeze({
  grimbold: Object.freeze({ rgb: [70, 120, 118], a: 0.22 }),
  old_gulp: Object.freeze({ rgb: [80, 140, 130], a: 0.28 }),
  
  
  silverbough: Object.freeze({ rgb: [55, 90, 86], a: 0.35 }),
  
  
  
  burdock: Object.freeze({ rgb: [10, 13, 9], a: 0.4 }),
});

export const veilCss =({ at, r, rgb, a }) => {
  const c = rgb.join(', ');
  return `radial-gradient(ellipse ${r[0]}% ${r[1]}% at ${at[0]}% ${at[1]}%, rgba(${c}, ${a[0]}), rgba(${c}, ${a[1]}) 55%, rgba(${c}, 0) 100%)`;
};

export const BLEND_KEYS =Object.freeze(['--fig-lit', '--fig-air', '--cast-x', '--lean', '--long', '--shade', '--shade-mid', '--paint-grade', '--paint-light',
  '--form-away', '--form-side', '--form-foot']);


export function blendVars(room) {
  const l = ROOM_LIGHT[room];
  if (!l) return Object.fromEntries(BLEND_KEYS.map((k) => [k, '']));
  const away = l.side === 'left' ? 1 : -1; 
  return {
    '--fig-lit': String(l.lit),
    '--fig-air': `${l.air.contrast ? `contrast(${l.air.contrast}) ` : ''}sepia(${l.air.sepia}) hue-rotate(${l.air.turn}deg) saturate(${l.air.sat})`,
    '--cast-x': `${away * l.cast}px`,
    '--lean': `${away * l.lean}%`,
    '--long': String(l.long),
    '--shade': `rgba(${l.shade.join(', ')}, 0.78)`,
    '--shade-mid': `rgba(${l.shade.join(', ')}, 0.42)`,
    '--paint-grade': l.paint
      ? `${l.paint.contrast ? `contrast(${l.paint.contrast}) ` : ''}saturate(${l.paint.sat}) sepia(${l.paint.sepia}) brightness(${l.paint.bright})`
      : '',
    '--paint-light': l.glow
      ? `radial-gradient(ellipse ${l.glow.size[0]}% ${l.glow.size[1]}% at ${l.glow.at[0]}% ${l.glow.at[1]}%, ${l.glow.stops
        .map(([r, g, b, at]) => `rgb(${r}, ${g}, ${b}) ${at}%`).join(', ')})`
      : '',
    '--form-away': String(away),
    '--form-side': `rgb(${l.shade.map((c) => Math.round(255 - (255 - c) * l.form)).join(', ')})`,
    '--form-foot': `rgb(${l.shade.map((c) => Math.round(255 - (255 - c) * l.form * 0.8)).join(', ')})`,
  };
}


export const flipVar = (flip) => (flip ? '-1' : '1');
