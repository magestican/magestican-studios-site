











import { WALKS } from './walks.js';
import { HEIGHT } from './hero.js';


export const SIZES = Object.freeze({
  'way-bridge-hollow': [256, 248],
  'way-burrow-hollow': [256, 294],
  'way-edge-hollow': [256, 190],
  'way-edge-spire': [256, 243],
  'way-hall-mire': [256, 239],
  'way-hollow-bridge': [256, 263],
  'way-hollow-burrow': [256, 245],
  'way-hollow-edge': [256, 197],
  'way-hollow-mire': [256, 345],
  'way-hollow-wood': [256, 187],
  'way-mire-hall': [256, 211],
  'way-mire-hollow': [256, 295],
  'way-wood-hollow': [256, 251],
});


export const CUE_SHARE = 0.35;

export const PLACES = Object.freeze({
  burrow: { hollow: { art: 'way-burrow-hollow', on: ['yard', 'door', 0.7], side: 50, life: 'flicker' } }, 
  hollow: {
    
    
    
    
    burrow: { art: 'way-hollow-burrow', on: ['hut', 'west', 0.25], side: -30, life: 'settle', under: 8 }, 
    wood: { art: 'way-hollow-wood', on: ['east', 'woods', 0.75], side: -36, life: 'settle', under: 21 }, 
    bridge: { art: 'way-hollow-bridge', on: ['west', 'out', 0.45], side: 40, life: 'flicker' }, 
    mire: { art: 'way-hollow-mire', on: ['tip', 'ford', 0.45], side: 22, life: 'flicker' }, 
    edge: { art: 'way-hollow-edge', on: ['street', 'away', 0.5], side: 30, life: 'flicker' }, 
  },
  wood: { hollow: { art: 'way-wood-hollow', on: ['path', 'out', 0.1], side: -86, life: 'flicker', under: 0 } }, 
  bridge: { hollow: { art: 'way-bridge-hollow', on: ['front', 'south', 0.35], side: -112, life: 'flicker' } }, 
  mire: {
    hollow: { art: 'way-mire-hollow', on: ['stair', 'foot', 0.35], side: 46, life: 'flicker', under: 8 }, 
    
    hall: { art: 'way-mire-hall', on: ['raft', 'over', 1], bank: [945, 468, 0.72], side: 0, life: 'settle', under: 16 }, 
  },
  hall: { mire: { art: 'way-hall-mire', on: ['out', 'west', 0.42], side: -40, life: 'settle' } }, 
  edge: {
    hollow: { art: 'way-edge-hollow', on: ['gap', 'front', 0.5], side: 0, life: 'settle' }, 
    spire: { art: 'way-edge-spire', on: ['climb', 'away', 0.3], side: -18, life: 'settle' }, 
  },
});

const MARGIN_X = 40;
const MAX_FOOT = 545;


export function place(room, p, sizes = SIZES) {
  const pts = WALKS[room].pts;
  const [a, b, t] = p.on;
  const [ax, ay, ak] = pts[a];
  const [bx, by, bk] = pts[b];
  const k = p.bank ? p.bank[2] : ak + (bk - ak) * t;
  const h = CUE_SHARE * HEIGHT * k;
  const [wide, tall] = sizes[p.art] ?? [1, 1];
  const w = (h * wide) / tall;
  const [px, py] = p.bank ?? [ax + (bx - ax) * t, ay + (by - ay) * t];
  const x = Math.min(Math.max(px + p.side * k, MARGIN_X + w / 2), 1000 - MARGIN_X - w / 2);
  const foot = Math.min(py, MAX_FOOT);
  return Object.freeze({ art: p.art, life: p.life, wide, tall, x, foot, w, h, k, under: p.under ?? null });
}

export const CUES = Object.freeze(Object.fromEntries(Object.entries(PLACES).map(([room, cues]) =>
  [room, Object.freeze(Object.fromEntries(Object.entries(cues).map(([to, p]) => [to, place(room, p)])))])));


export const cueSrc = (art) => `./assets/exits/${art}/${art}.webp`;







export function drawCues(room, doc, stageW, stageH, guide = null, shut = []) {
  const pct = (v, of) => `${(v / of) * 100}%`;
  return Object.entries(CUES[room] ?? {}).flatMap(([to, c]) => {
    const z = String(Math.round(c.foot));
    const shadow = doc.createElement('div');
    shadow.className = 'mb-cue-shadow';
    const sw = c.w * 1.15;
    const sh = Math.max(c.h * 0.16, 4);
    Object.assign(shadow.style, { left: pct(c.x - sw / 2, stageW), top: pct(c.foot - sh * 0.6, stageH), width: pct(sw, stageW),
      height: pct(sh, stageH), zIndex: z });
    const img = doc.createElement('img');
    img.alt = '';
    img.src = cueSrc(c.art);
    img.onerror = () => { img.remove(); shadow.remove(); };
    const closed = shut.includes(to);
    img.className = closed ? 'mb-cue mb-cue-shut' : `mb-cue mb-cue-${c.life}`;
    Object.assign(img.style, { left: pct(c.x - c.w / 2, stageW), top: pct(c.foot - c.h, stageH), width: pct(c.w, stageW),
      height: pct(c.h, stageH), zIndex: z });
    img.dataset.to = to;
    const own = [shadow, img];
    if (!closed) {
      const pool = doc.createElement('div');
      pool.className = 'mb-way-pool';
      pool.dataset.to = to;
      const pw = Math.max(c.w * 2.8, 64);
      const ph = pw * 0.3;
      Object.assign(pool.style, { left: pct(c.x - pw / 2, stageW), top: pct(c.foot - ph / 2, stageH), width: pct(pw, stageW),
        height: pct(ph, stageH), zIndex: String(Math.round(c.foot) - 1) });
      own.unshift(pool);
    }
    if (to !== guide) return own;
    const glow = doc.createElement('div');
    glow.className = 'mb-cue-guide';
    glow.dataset.to = to;
    const pad = Math.max(c.w * 1.6, 90); 
    Object.assign(glow.style, { left: pct(c.x - c.w / 2 - pad / 2, stageW), top: pct(c.foot - c.h - pad / 2, stageH),
      width: pct(c.w + pad, stageW), height: pct(c.h + pad, stageH), zIndex: String(Math.round(c.foot) - 1) });
    return [glow, ...own];
  });
}
