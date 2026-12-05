










export const SIZES = Object.freeze({
  'cue-wood': [256, 234],
  'cue-edge': [256, 284],
  'cue-bridge': [256, 308],
  'cue-mire': [256, 859],
  'cue-burrow': [256, 292],
  'cue-wood-out': [256, 276],
  'cue-bridge-out': [256, 489],
  'cue-mire-out': [256, 327],
  'cue-hall': [256, 373],
  'cue-hall-out': [256, 969],
  'cue-edge-out': [256, 485],
  'cue-spire': [256, 365],
  'cue-burrow-out': [256, 317],
});

const cue = (art, x, foot, w, life, more = {}) => {
  const [wide, tall] = SIZES[art];
  const h = (w * tall) / wide;
  return Object.freeze({ art, wide, tall, x, foot: more.top ? h : foot, w, h, life, ...more });
};

export const CUES = Object.freeze({
  
  burrow: { hollow: cue('cue-burrow-out', 190, 330, 64, 'creak') },
  hollow: {
    burrow: cue('cue-burrow', 44, 492, 58, 'settle'), 
    wood: cue('cue-wood', 860, 158, 76, 'sway'), 
    bridge: cue('cue-bridge', 900, 556, 58, 'creak'), 
    mire: cue('cue-mire', 724, 560, 34, 'flicker'), 
    edge: cue('cue-edge', 578, 196, 60, 'settle'), 
  },
  wood: { hollow: cue('cue-wood-out', 948, 556, 66, 'creak') }, 
  bridge: { hollow: cue('cue-bridge-out', 38, 484, 50, 'creak') }, 
  mire: {
    hollow: cue('cue-mire-out', 36, 414, 48, 'sway'), 
    hall: cue('cue-hall', 932, 424, 84, 'sway'), 
  },
  hall: { mire: cue('cue-hall-out', 38, 484, 36, 'flicker') }, 
  edge: {
    hollow: cue('cue-edge-out', 38, 556, 46, 'settle'), 
    spire: cue('cue-spire', 846, 0, 48, 'sway', { top: true }), 
  },
});


export const cueSrc = (art) => `./assets/exits/${art}/${art}.webp`;




export function drawCues(room, doc, stageW, stageH, guide = null) {
  const pct = (v, of) => `${(v / of) * 100}%`;
  return Object.entries(CUES[room] ?? {}).flatMap(([to, c]) => {
    const img = doc.createElement('img');
    img.alt = '';
    img.src = cueSrc(c.art);
    img.onerror = () => img.remove();
    img.className = `mb-cue mb-cue-${c.life}${c.top ? ' mb-cue-top' : ''}`;
    Object.assign(img.style, { left: pct(c.x - c.w / 2, stageW), top: pct(c.foot - c.h, stageH), width: pct(c.w, stageW),
      height: pct(c.h, stageH), zIndex: String(Math.round(c.foot)) });
    img.dataset.to = to;
    if (to !== guide) return [img];
    const glow = doc.createElement('div');
    glow.className = 'mb-cue-guide';
    glow.dataset.to = to;
    const pad = Math.max(c.w * 1.6, 110); 
    Object.assign(glow.style, { left: pct(c.x - c.w / 2 - pad / 2, stageW), top: pct(c.foot - c.h - pad / 2, stageH),
      width: pct(c.w + pad, stageW), height: pct(c.h + pad, stageH), zIndex: String(Math.round(c.foot) - 1) });
    return [glow, img];
  });
}
