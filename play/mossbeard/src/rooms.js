






export const STAGE_W = 1000;
export const STAGE_H = 562;

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export const ROOM_ART = Object.freeze({
  burrow: { name: "Mossbeard's Burrow", tint: '#5a3b26' },
  garden: { name: "Mossbeard's Garden", tint: '#3e4a2c', art: 'burrow-outside' }, 
  hollow: { name: 'Gnome Hollow', tint: '#3f5a2e' },
  wood: { name: 'Whistling Wood', tint: '#2b3d2a' },
  bridge: { name: 'Rustgate Bridge', tint: '#4b4a52' },
  mire: { name: 'Lantern Mire', tint: '#1f2b33' },
  hall: { name: "The Moth Queen's Hall", tint: '#3a3246' },
  edge: { name: 'The Hush Edge', tint: '#55585c' },
  spire: { name: 'The Cloud Spire', tint: '#6b6f80' },
});

export const ROOMS_LAYOUT = Object.freeze({
  burrow: {
    hotspots: {
      
      candle: rect(284, 146, 60, 66), 
      shelf: rect(822, 150, 112, 60), 
      oven: rect(274, 270, 60, 124), 
      hook: rect(658, 146, 64, 74), 
      stool: rect(666, 354, 108, 106), 
    },
    
    
    exits: { garden: rect(410, 130, 220, 250) },
  },
  garden: {
    
    
    
    hotspots: {
      mist: rect(120, 150, 170, 135), 
      window: rect(705, 198, 92, 92), 
      crock: rect(880, 262, 62, 58), 
    },
    exits: { hollow: rect(205, 292, 130, 108), burrow: rect(530, 172, 105, 128) },
  },
  hollow: {
    
    hotspots: {
      burdock: rect(92, 345, 157, 172), 
      stall: rect(905, 330, 95, 154), 
      thistledown: rect(827, 355, 66, 157), 
      well: rect(588, 373, 104, 119), 
      signpost: rect(497, 373, 78, 121), 
      'spire-view': rect(440, 160, 140, 100), 
      children: rect(436, 385, 60, 60), 
      emberwing: rect(800, 0, 75, 104), 
      pots: rect(300, 430, 72, 86), 
    },
    exits: {
      garden: rect(0, 380, 60, 160),
      wood: rect(940, 488, 60, 60), 
      bridge: rect(250, 534, 200, 28),
      mire: rect(690, 534, 200, 28),
      edge: rect(372, 120, 62, 310), 
    },
  },
  wood: {
    hotspots: {
      
      
      
      hound: rect(660, 150, 245, 296),
      
      stump: rect(455, 380, 90, 58),
      leaves: rect(660, 470, 190, 88), 
      trees: rect(285, 40, 165, 290), 
    },
    
    exits: { hollow: rect(470, 500, 175, 62) },
  },
  bridge: {
    hotspots: {
      
      
      
      shield: rect(674, 346, 58, 66), 
      grimbold: rect(582, 252, 92, 206), 
      gorge: rect(250, 262, 138, 168), 
    },
    
    exits: { hollow: rect(360, 515, 220, 47) }, 
  },
  mire: {
    hotspots: {
      
      
      
      lantern: rect(258, 155, 80, 128),
      gulp: rect(575, 268, 130, 137), 
      lumen: rect(818, 330, 115, 110), 
      water: rect(440, 440, 185, 122),
    },
    exits: { hollow: rect(225, 286, 150, 40), hall: rect(865, 440, 135, 90) }, 
  },
  hall: {
    hotspots: {
      
      
      
      queen: rect(455, 160, 240, 145),
      threads: rect(455, 305, 240, 125), 
      'note-night': rect(715, 255, 90, 110), 
    },
    exits: { mire: rect(0, 420, 90, 142) }, 
  },
  edge: {
    hotspots: {
      
      
      
      stones: rect(255, 220, 135, 150), 
      silverbough: rect(858, 262, 95, 130), 
      chasm: rect(645, 476, 170, 86), 
      vine: rect(660, 262, 192, 208), 
    },
    exits: { hollow: rect(60, 420, 120, 142), spire: rect(930, 140, 70, 110) } 
  },
  spire: {
    hotspots: {
      
      bell: rect(652, 10, 124, 134), 
      hush: rect(330, 220, 124, 232), 
      book: rect(776, 312, 60, 76), 
    },
    exits: {},
  },
});




const npc = (hotspot, art, wide, tall, x, foot, h, fade = false) =>
  Object.freeze({ hotspot, art, x, foot, h, w: (h * wide) / tall, wide, tall, fade });

export const NPCS = Object.freeze({
  hollow: [npc('burdock', 'burdock', 480, 527, 170, 517, 172), npc('thistledown', 'thistledown', 320, 763, 860, 512, 157)],
  wood: [npc('hound', 'bramble_hound', 640, 697, 780, 446, 300, true)],
  bridge: [npc('grimbold', 'grimbold', 640, 696, 640, 458, 200, true)], 
  mire: [npc('gulp', 'old_gulp', 640, 664, 640, 405, 136, true)],
  hall: [npc('queen', 'moth_queen', 640, 659, 575, 424, 259)], 
});





export const RULER = Object.freeze({
  hollow: { burdock: ['west', 1], thistledown: ['east', 1] },
  
  
  
  wood: { hound: ['hound', 2.1] }, 
  bridge: { grimbold: ['shield', 1.87] }, 
  mire: { gulp: ['east', 1.23] }, 
  hall: { queen: ['stair', 2.35] }, 
});



const swims = (n) => Object.freeze({ ...n, swim: true });


export const CREATURES = Object.freeze({
  hollow: [npc('emberwing', 'emberwing', 440, 829, 836, 100, 96)],
  
  
  mire: [swims(npc('lumen', 'lumen', 640, 634, 875, 442, 108))], 
  edge: [npc('silverbough', 'silverbough', 640, 918, 905, 392, 130)],
  spire: [npc(null, 'spire_owl', 320, 449, 846, 276, 66)], 
});


export const MIST = Object.freeze({ 'spire:hush': { x: 392, w: 130, foot: 452 } });


export const paintingOf = (room) => ROOM_ART[room]?.art ?? room;
export const npcSrc = (art) => `./assets/npcs/${art}.webp`;

function inPoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distToPoly(poly, x, y) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j];
    const [bx, by] = poly[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return best;
}



export function hitTest(room, x, y, tol = 0) {
  const r = ROOMS_LAYOUT[room];
  if (!r) return null;
  const zones = [
    ...Object.entries(r.hotspots).map(([id, p]) => ({ kind: 'hotspot', id, p })),
    ...Object.entries(r.exits).map(([id, p]) => ({ kind: 'exit', id, p })),
  ];
  for (const z of zones) if (inPoly(z.p, x, y)) return { kind: z.kind, id: z.id };
  let near = null;
  let nd = tol;
  for (const z of zones) {
    const d = distToPoly(z.p, x, y);
    if (d <= nd) { nd = d; near = { kind: z.kind, id: z.id }; }
  }
  return near;
}

export function centre(poly) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}


export function exitDir(poly) {
  const [cx, cy] = centre(poly);
  const d = { left: cx, right: STAGE_W - cx, up: cy, down: STAGE_H - cy };
  return Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a));
}









export const VIEW_LEAD = Object.freeze({ wood: 20, bridge: 102 });




export const REVEAL = Object.freeze({ mire: ['gulp'], hall: ['queen'], edge: ['chasm', 'vine'], spire: ['bell', 'book'] });

export const viewX = (room, x) => x + (VIEW_LEAD[room] ?? 0);
