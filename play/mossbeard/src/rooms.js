






export const STAGE_W = 1000;
export const STAGE_H = 562;

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export const ROOM_ART = Object.freeze({
  burrow: { name: "Mossbeard's Burrow", tint: '#5a3b26' },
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
    walk: { y: 500, x0: 220, x1: 820 },
    hotspots: {
      candle: rect(410, 195, 90, 75),
      door: rect(520, 172, 115, 128),
      shelf: rect(645, 235, 57, 62), 
      oven: rect(703, 198, 94, 92), 
      hook: rect(810, 140, 90, 105), 
      stool: rect(800, 258, 103, 88), 
    },
    exits: { hollow: rect(110, 170, 160, 160) },
  },
  hollow: {
    walk: { y: 525, x0: 60, x1: 620 },
    hotspots: {
      burdock: rect(90, 260, 160, 200),
      stall: rect(812, 340, 100, 85),
      thistledown: rect(728, 255, 82, 185),
      well: rect(610, 415, 118, 85), 
      'spire-view': rect(365, 0, 170, 130),
      children: rect(573, 318, 85, 84),
      emberwing: rect(624, 38, 96, 132), 
    },
    exits: {
      burrow: rect(0, 300, 85, 200),
      wood: rect(770, 30, 180, 130),
      bridge: rect(820, 435, 130, 127),
      mire: rect(640, 508, 170, 54),
      edge: rect(543, 20, 70, 180),
    },
  },
  wood: {
    walk: { y: 520, x0: 80, x1: 880 },
    hotspots: {
      hound: rect(410, 132, 260, 298),
      stump: rect(688, 370, 112, 80), 
      leaves: rect(450, 456, 220, 100),
      trees: rect(205, 30, 185, 310),
    },
    exits: { hollow: rect(900, 330, 100, 232) },
  },
  bridge: {
    walk: { y: 510, x0: 120, x1: 800 },
    hotspots: {
      grimbold: rect(430, 120, 225, 320),
      shield: rect(665, 330, 110, 110), 
      gorge: rect(362, 240, 66, 140), 
    },
    exits: { hollow: rect(0, 150, 70, 350) },
  },
  mire: {
    walk: { y: 545, x0: 60, x1: 620 },
    hotspots: {
      lantern: rect(513, 240, 115, 75),
      gulp: rect(640, 235, 195, 205),
      lumen: rect(120, 305, 160, 165),
      water: rect(300, 405, 320, 115),
    },
    exits: { hollow: rect(0, 120, 70, 300), hall: rect(860, 150, 140, 280) },
  },
  hall: {
    walk: { y: 525, x0: 80, x1: 780 },
    hotspots: {
      queen: rect(530, 130, 240, 190),
      threads: rect(530, 322, 240, 118), 
      'note-night': rect(785, 205, 110, 130), 
    },
    exits: { mire: rect(0, 150, 70, 350) },
  },
  edge: {
    walk: { y: 520, x0: 80, x1: 600 },
    hotspots: {
      stones: rect(290, 300, 180, 95), 
      silverbough: rect(830, 280, 150, 200),
      chasm: rect(490, 320, 160, 175),
      vine: rect(655, 290, 118, 212), 
    },
    exits: { hollow: rect(0, 380, 70, 182), spire: rect(690, 0, 310, 60) },
  },
  spire: {
    walk: { y: 520, x0: 120, x1: 880 },
    hotspots: {
      bell: rect(175, 48, 98, 155), 
      hush: rect(650, 180, 220, 230), 
      book: rect(640, 455, 115, 80), 
    },
    exits: {},
  },
});




const npc = (hotspot, art, wide, tall, x, foot, h, fade = false) =>
  Object.freeze({ hotspot, art, x, foot, h, w: (h * wide) / tall, wide, tall, fade });

export const NPCS = Object.freeze({
  hollow: [npc('burdock', 'burdock', 480, 527, 170, 510, 215), npc('thistledown', 'thistledown', 320, 763, 769, 442, 190)],
  wood: [npc('hound', 'bramble_hound', 640, 695, 540, 434, 300, true)],
  bridge: [npc('grimbold', 'grimbold', 640, 696, 520, 440, 310, true)],
  mire: [npc('gulp', 'old_gulp', 640, 664, 737, 446, 225, true)],
  hall: [npc('queen', 'moth_queen', 640, 659, 650, 440, 310)],
});


export const CREATURES = Object.freeze({
  hollow: [npc('emberwing', 'emberwing', 440, 829, 672, 164, 118)],
  mire: [npc('lumen', 'lumen', 640, 634, 200, 470, 165)],
  edge: [npc('silverbough', 'silverbough', 640, 918, 905, 480, 190)],
  spire: [npc(null, 'spire_owl', 320, 449, 946, 120, 66)],
});

const HALF = 58; 
const clamp = (w, x) => Math.max(w.x0, Math.min(w.x1, x));


export const MIST = Object.freeze({ 'spire:hush': { x: 752, w: 130, foot: 460 } });


export function standX(room, hotspot, from, heroH) {
  const { walk, hotspots } = ROOMS_LAYOUT[room];
  const n = [...(NPCS[room] ?? []), ...(CREATURES[room] ?? [])].find((q) => q.hotspot === hotspot) ?? MIST[`${room}:${hotspot}`];
  if (!n || walk.y - heroH > n.foot - 40) return clamp(walk, centre(hotspots[hotspot])[0]);
  const sides = [n.x - n.w / 2 - HALF, n.x + n.w / 2 + HALF].filter((x) => x >= walk.x0 && x <= walk.x1);
  if (!sides.length) return clamp(walk, n.x < (walk.x0 + walk.x1) / 2 ? n.x + n.w / 2 + HALF : n.x - n.w / 2 - HALF);
  return sides.sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
}


export function enterX(room, from, heroH) {
  const { walk, exits } = ROOMS_LAYOUT[room];
  let x = clamp(walk, exits[from] ? centre(exits[from])[0] : (walk.x0 + walk.x1) / 2);
  for (const n of NPCS[room] ?? []) {
    if (walk.y - heroH <= n.foot - 40 && Math.abs(x - n.x) < n.w / 2 + HALF) x = standX(room, n.hotspot, x, heroH);
  }
  return x;
}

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
