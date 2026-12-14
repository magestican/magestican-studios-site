







const prop = (hotspot, art, wide, tall, x, foot, w, more = {}) =>
  Object.freeze({ hotspot, art, wide, tall, x, foot, w, h: (w * tall) / wide, ...more });

export const PROPS = Object.freeze({
  burrow: [
    
    
    
    
    
    
    
    
    
    
    
    
    
    prop(null, 'burrow-round-door', 512, 483, 520, 425, 368, { exit: 'garden', way: 'have-hat', not: 'have-hat', inWall: true, over: 378 }),
    
    
    
    
    prop('shelf', 'spectacles', 160, 77, 845, 207, 34, { gone: ['inv:spectacles', 'gave-spectacles'] }),
    
    prop('oven', 'pie', 160, 114, 302, 386, 30, { gone: ['inv:pie', 'fed-hound'] }),
    
    
    
    
    
    
    
    prop('hook', 'wall-peg', 300, 260, 688, 228, 36, { over: 214, file: 'preview' }),
    prop('hook', 'hat', 230, 265, 690, 215, 54, { not: 'have-hat', turn: 8 }),
    prop('stool', 'stool', 400, 439, 742, 456, 54, { not: 'stool-moved', ground: true }),
    prop('stool', 'stool', 400, 439, 692, 406, 44, { has: 'stool-moved', ground: true }),
    prop('shelf', 'clay-pot', 200, 209, 884, 207, 34),
    prop('shelf', 'amber-jar', 120, 243, 914, 207, 20),
    
    
    
    
    
    
    
    
    prop('candle', 'candle-lit', 66, 438, 315, 208, 8, { flame: [4.7, 17.7, 5.3] }),
  ],
  
  
  hollow: [
    
    
    
    prop('well', 'well-stone-thatch-bucket', 560, 600, 640, 492, 120, { ground: true, file: 'preview', inner: ['well-fed', 60, 84, 44, 64] }),
    
    
    
    prop('signpost', 'fork-signpost', 240, 372, 536, 494, 78, { ground: true, file: 'preview' }),
    
    
    
    prop('well', 'well-root', 140, 230, 640, 442, 38, { has: 'note-root', over: 493, file: 'preview' }),
    
    
    prop('stall', 'stall-sign', 140, 160, 958, 372, 34, { not: 'note:sign-oiled', squeak: true, file: 'preview' }),
    prop('stall', 'stall-sign', 140, 160, 958, 372, 34, { has: 'note:sign-oiled', hang: true, file: 'preview' }),
    
    
    
    prop('stall', 'spur', 160, 79, 950, 428, 30, { has: 'note:extra-spur', hang: true, glint: true }), 
    
    
    
    
    
    
    prop('burdock', 'spectacles', 160, 77, 178, 424, 22, { has: 'gave-spectacles', front: true, over: 518, worn: true }),
    
    prop('stall', 'stall-scissors', 120, 230, 930, 392, 13, { not: 'got-scissors', hang: true }),
    prop('stall', 'stall-scissors', 120, 230, 930, 392, 13, { has: 'note:extra-scissors', hang: true }),
    
    
    prop('stall', 'oil-can', 160, 201, 952, 398, 20, { not: 'oil-paid', hang: true }),
    prop('stall', 'spur', 160, 79, 952, 396, 26, { has: 'note:paid-with-spur', glint: true }),
    prop('stall', 'pots-button', 120, 117, 952, 396, 11, { has: 'note:paid-with-button', glint: true }),
    prop('stall', 'stall-scissors', 120, 230, 952, 398, 13, { has: 'note:paid-with-scissors', hang: true }),
    prop('stall', 'pots-button', 120, 117, 972, 378, 10, { has: 'note:extra-button', glint: true }),
    
    
    
    prop('pots', 'pots-button', 120, 117, 304, 512, 16, { not: 'got-button', glint: true, lies: true }),
  ],
  wood: [
    
    
    
    
    
    
    
    
    
    
    
    prop('leaves', 'spur', 160, 79, 742, 526, 36, { not: 'got-spur', glint: true, sunk: true }),
  ],
  
  
  bridge: [
    prop('shield', 'shield', 400, 449, 703, 412, 58, { front: true, over: 459, look: ['note-iron', 'mb-prop-shines'] }), 
    
    
  ],
  
  
  
  
  
  
  mire: [prop('water', 'raft', 480, 358, 545.5, 568.3, 150, { float: true, over: 504,
    deck: [[12, 68], [140, 8], [472, 200], [290, 305]], outline: [[2, 90], [136, 10], [187, 20], [478, 210], [468, 262], [282, 345], [262, 355], [204, 300], [100, 200]] })],
  hall: [
    prop('threads', 'queen-cobweb-threads', 512, 512, 575, 440, 250, { not: 'queen-free', front: true, thin: true }), 
    
    
    prop('note-night', 'night-note', 160, 250, 760, 335, 46, { has: 'queen-free', not: 'note-night', hang: true, note: true }), 
  ],
  edge: [
    
    
    
    
    
    
    
    
    
    
    
    
    prop('vine', 'edge-vine-bare', 146, 258, 818, 470, 69.5, { flip: true, root: true, leads: 'spire', not: 'vine', file: 'preview' }),
    prop('vine', 'edge-vine-grown', 420, 388, 762, 470, 200, { flip: true, root: true, leads: 'spire', has: 'vine', file: 'preview' }),
  ],
  spire: [
    
    
    prop('bell', 'spire-bronze-bell', 300, 324, 714, 138, 112, { look: ['bell-rung', 'mb-prop-shines'], hang: true }),
    prop('book', 'book', 400, 517, 806, 384, 52),
  ],
});





export const EFFECTS = Object.freeze({
  hollow: [Object.freeze({ id: 'wish', cls: 'mb-fx-wish', has: 'note:wished', box: [608, 436, 32, 14], z: 493 })],
  mire: [Object.freeze({ id: 'green-water', cls: 'mb-fx-green-water', has: 'note:glowcap-water', box: [470, 468, 320, 86], z: 1 })],
  
  
  garden: [
    Object.freeze({ id: 'hush-path', cls: 'mb-fx-hush-path', not: 'path-lit', box: [70, 170, 330, 300], z: 2 }),
    Object.freeze({ id: 'lit-path', cls: 'mb-fx-lit-path', has: 'path-lit', box: [190, 300, 200, 170], z: 1 }),
  ],
});


export function drawEffects(room, flags, doc, stageW, stageH) {
  return (EFFECTS[room] ?? []).filter((e) => (e.has ? flags.includes(e.has) : !flags.includes(e.not))).map((e) => {
    const d = doc.createElement('div');
    d.className = `mb-fx ${e.cls}`;
    const [l, t, w, h] = e.box;
    Object.assign(d.style, { left: `${(l / stageW) * 100}%`, top: `${(t / stageH) * 100}%`, width: `${(w / stageW) * 100}%`, height: `${(h / stageH) * 100}%`, zIndex: String(e.z) });
    return d;
  });
}


export const seenBy = (s) => [...s.flags, ...s.inv.map((i) => `inv:${i}`), ...(s.notes || []).map((n) => `note:${n}`)];


export const propSrc = (art, file = art) => `./assets/props/${art}/${file}.webp`;


export const propsIn = (room, flags, front = null) =>
  (PROPS[room] ?? []).filter((p) => (front === null || !!p.front === front) && (!p.has || flags.includes(p.has)) && (!p.not || !flags.includes(p.not)) && !(p.gone ?? []).some((g) => flags.includes(g)));


export function propClasses(p, flags) {
  const c = ['mb-prop'];
  if (p.dull) c.push('mb-prop-asleep');
  if (p.hang) c.push('mb-prop-hang');
  if (p.squeak) c.push('mb-prop-squeak');
  if (p.root) c.push('mb-prop-root');
  if (p.glow) c.push('mb-prop-lit');
  if (p.flat) c.push('mb-prop-flat');
  if (p.lies) c.push('mb-prop-lies');
  if (p.float) c.push('mb-prop-float');
  if (p.thin) c.push('mb-prop-thin');
  if (p.glint) c.push('mb-prop-shiny');
  if (p.sunk) c.push('mb-prop-sunk');
  if (p.inWall) c.push('mb-prop-in-wall');
  if (p.note) c.push('mb-prop-note');
  if (p.flame) c.push('mb-prop-candle');
  if (p.look && flags.includes(p.look[0])) c.push(p.look[1]);
  
  if (p.way) c.push(flags.includes(p.way) ? 'mb-prop-way' : 'mb-prop-way-shut');
  return c;
}





export const waterBox = (x, foot, w, h) => [x - w * 0.6, foot - h * 0.58, w * 1.2, h * 0.62];



export const swimBox = (x, foot, w, h) => [x - w * 0.68, foot - h * 0.27, w * 1.36, h * 0.24];

export function drawProps(room, flags, doc, stageW, stageH, front = false) {
  let z = 0; 
  const pct = (v, of) => `${(v / of) * 100}%`;
  const box = (el, left, top, w, h) => {
    Object.assign(el.style, { left: pct(left, stageW), top: pct(top, stageH), width: pct(w, stageW), height: pct(h, stageH), zIndex: String(z) });
    return el;
  };
  return propsIn(room, flags, front).flatMap((p) => {
    const out = [];
    z = Math.round(p.over ?? p.foot); 
    const extra = (cls, ...b) => {
      const d = doc.createElement('div');
      d.className = cls;
      out.push(box(d, ...b));
    };
    if (p.ground) extra('mb-shade', p.x - p.w * 0.55, p.foot - 8, p.w * 1.1, 13);
    if (p.glow) extra('mb-prop-glow', p.x - p.w * 0.7, p.foot - p.h * 1.25, p.w * 1.4, p.h * 0.9);
    if (p.float) extra('mb-prop-water', ...waterBox(p.x, p.foot, p.w, p.h)); 
    const img = doc.createElement('img');
    img.alt = '';
    img.src = propSrc(p.art, p.file);
    img.onerror = () => img.remove();
    img.className = propClasses(p, flags).join(' ');
    if (p.flip || p.turn) img.style.transform = `${p.turn ? `rotate(${p.turn}deg)` : ''}${p.flip ? ' scaleX(-1)' : ''}`.trim();
    out.push(box(img, p.x - p.w / 2, p.foot - p.h, p.w, p.h));
    
    if (p.glow) extra('mb-prop-glint', p.x - p.w * 0.55, p.foot - p.h * 1.05, p.w * 1.1, p.h * 0.6);
    if (p.inner && flags.includes(p.inner[0])) {
      const [, ix, iy, iw, ih] = p.inner;
      extra('mb-prop-inner', p.x - p.w / 2 + ix - iw / 2, p.foot - p.h + iy - ih, iw, ih);
    }
    if (p.flame) { 
      const [fx, fy, r] = p.flame;
      extra('mb-prop-flame', p.x - p.w / 2 + fx - r, p.foot - p.h + fy - r, r * 2, r * 2);
    }
    return out;
  });
}
