



import { flameAt } from './staffLight.js';

const FULL_LIGHT = Object.freeze({ warm: 1, ember: 0, cold: 0 });
const NO_AIR = Object.freeze({ a: 0, rgb: [0, 0, 0] }); 
const CELL = [285, 440];
const ANCHOR = [159.76, 432.23]; 
const FIGURE_H = 395.09;
const PAINTED_FACING = 'left';


export const CLIPS = Object.freeze({
  walk: { frames: 20, fps: 24, cols: 8, loop: true, stride: 95.612 },
  idle: { frames: 32, fps: 10, cols: 8, loop: true },
  talk: { frames: 24, fps: 12, cols: 8, loop: true },
  cast: { frames: 20, fps: 16, cols: 8, loop: false },
  bow: { frames: 42, fps: 12, cols: 8, loop: false },
  
  
  
  
  'walk-hood': { frames: 20, fps: 24, cols: 8, loop: true, stride: 95.612 },
  'idle-hood': { frames: 32, fps: 10, cols: 8, loop: true },
  'talk-hood': { frames: 24, fps: 12, cols: 8, loop: true },
  'hat-on': { frames: 31, fps: 12, cols: 8, loop: false },
});


export const DELIVERED = Object.freeze({
  walk: ['anim', 'walk'], idle: ['anim', 'idle'], talk: ['anim', 'talk'], cast: ['anim', 'cast'], bow: ['anim', 'bow'],
  'walk-hood': ['anim-hood', 'walk'], 'idle-hood': ['anim-hood', 'idle'], 'talk-hood': ['anim-hood', 'talk'],
  'hat-on': ['anim-haton', 'hat_on'],
});

export const HAT_ON_BEATS = Object.freeze({ held: 0.5, lifts: 1.4, on: 2.1 });

export const wearsHood = (flags) => !flags.includes('have-hat');

export const tookHat = (before, after) => !before.includes('have-hat') && after.includes('have-hat');


export const BOW_BEATS = Object.freeze({ falls: 0.29, lands: 0.888, hops: 1.845, taken: 2.084, on: 3.109 });
export const HERO = Object.freeze({ CELL, ANCHOR, FIGURE_H, PAINTED_FACING });

export const HEIGHT = 178; 
const K = HEIGHT / FIGURE_H; 

export const castMs = () => (CLIPS.cast.frames / CLIPS.cast.fps) * 1000;
export const bowMs = () => (CLIPS.bow.frames / CLIPS.bow.fps) * 1000;
export const hatOnMs = () => (CLIPS['hat-on'].frames / CLIPS['hat-on'].fps) * 1000;


export const beatsBetween = (from, to) => Object.entries(BOW_BEATS).filter(([, at]) => at * 1000 > from && at * 1000 <= to).map(([id]) => id);


export function heroFrame(a, now) {
  const worn = a.hood ? '-hood' : ''; 
  if (a.still) return { clip: `idle${worn}`, frame: 0 };
  if (a.step && !a.step.ride) { 
    const gone = a.step.gone / K;
    return { clip: `walk${worn}`, frame: Math.floor((gone / CLIPS.walk.stride) * CLIPS.walk.frames) % CLIPS.walk.frames };
  }
  if (a.hood) { 
    const clip = a.talking ? 'talk-hood' : 'idle-hood';
    return { clip, frame: Math.floor((now / 1000) * CLIPS[clip].fps) % CLIPS[clip].frames };
  }
  
  
  if (a.hatOnAt != null && now >= a.hatOnAt && now - a.hatOnAt < hatOnMs()) {
    return { clip: 'hat-on', frame: Math.min(CLIPS['hat-on'].frames - 1, Math.floor(((now - a.hatOnAt) / 1000) * CLIPS['hat-on'].fps)) };
  }
  
  
  if (a.bowAt != null && now >= a.bowAt && now - a.bowAt < bowMs()) {
    return { clip: 'bow', frame: Math.min(CLIPS.bow.frames - 1, Math.floor(((now - a.bowAt) / 1000) * CLIPS.bow.fps)) };
  }
  if (a.castAt != null && now - a.castAt < castMs()) {
    return { clip: 'cast', frame: Math.max(0, Math.floor(((now - a.castAt) / 1000) * CLIPS.cast.fps)) };
  }
  const clip = a.talking ? 'talk' : 'idle';
  return { clip, frame: Math.floor((now / 1000) * CLIPS[clip].fps) % CLIPS[clip].frames };
}


export function heroBox(x, y, dir, k = 1) {
  const q = K * k;
  return { left: x - ANCHOR[0] * q, top: y - ANCHOR[1] * q, w: CELL[0] * q, h: CELL[1] * q, flip: dir !== PAINTED_FACING };
}


export function camTarget(x, stageW, wide, seen) {
  return Math.max(0, Math.min(wide - seen, (x / stageW) * wide - seen / 2));
}






export function glanceAim([tl, tr], [hl, hr], seen, pad) {
  const lo = Math.max(tr, hr) + pad - seen;
  const hi = Math.min(tl, hl) - pad;
  if (lo <= hi) return (lo + hi) / 2 + seen / 2;
  return (hl + hr) / 2 < (tl + tr) / 2 ? tr + pad - seen / 2 : tl - pad + seen / 2;
}





export function glanceSpan(boxes, [hl, hr], seen, pad) {
  let [l, r] = boxes[0];
  for (const [bl, br] of boxes.slice(1)) {
    const nl = Math.min(l, bl), nr = Math.max(r, br);
    if (Math.max(nr, hr) - Math.min(nl, hl) + 2 * pad <= seen) [l, r] = [nl, nr];
  }
  return [l, r];
}

export const unionSpan = (boxes) => [Math.min(...boxes.map((b) => b[0])), Math.max(...boxes.map((b) => b[1]))];

export const camStep = (cam, target) => (Math.abs(target - cam) <= 1 ? target : cam + (target - cam) * 0.1);

export const sheetUrl = (clip) => `./assets/hero/${clip}.webp`;


export class HeroSprite {
  constructor(el, doc) {
    this.el = el;
    this.layers = Object.fromEntries(Object.entries(CLIPS).map(([id, c]) => {
      const d = doc.createElement('div');
      d.className = 'mb-hero-clip';
      d.style.backgroundImage = `url(${sheetUrl(id)})`;
      d.style.backgroundSize = `${c.cols * 100}% ${Math.ceil(c.frames / c.cols) * 100}%`;
      d.style.opacity = id === 'idle' ? '1' : '0'; 
      return [id, d];
    }));
    
    
    this.glow = doc.createElement('div');
    this.glow.className = 'mb-staff-glow';
    this.ember = doc.createElement('div');
    this.ember.className = 'mb-staff-ember';
    
    
    this.form = doc.createElement('div');
    this.form.className = 'mb-hero-form';
    this.air = doc.createElement('div');
    this.air.className = 'mb-hero-air';
    this.air.style.opacity = '0';
    el.replaceChildren(this.glow, ...Object.values(this.layers), this.form, this.ember, this.air);
    el.style.transformOrigin = `${(ANCHOR[0] / CELL[0]) * 100}% ${(ANCHOR[1] / CELL[1]) * 100}%`;
    this.shown = 'idle';
  }

  
  draw({ clip, frame }, box, stageW, stageH, light = FULL_LIGHT, air = NO_AIR) {
    const c = CLIPS[clip];
    const rows = Math.ceil(c.frames / c.cols);
    if (this.shown !== clip) {
      this.layers[this.shown].style.opacity = '0';
      this.layers[clip].style.opacity = '1';
      this.shown = clip;
    }
    this.layers[clip].style.backgroundPosition =
      `${((frame % c.cols) / (c.cols - 1)) * 100}% ${(Math.floor(frame / c.cols) / (rows - 1)) * 100}%`;
    const [fx, fy] = flameAt(clip, frame);
    this.glow.style.left = `${fx}%`;
    this.glow.style.top = `${fy}%`;
    this.glow.style.setProperty('--lit', String(light.warm));
    const em = this.ember.style;
    for (const cut of [em, this.form.style, this.air.style]) { 
      cut.maskImage = cut.webkitMaskImage = this.layers[clip].style.backgroundImage;
      cut.maskSize = cut.webkitMaskSize = this.layers[clip].style.backgroundSize;
      cut.maskPosition = cut.webkitMaskPosition = this.layers[clip].style.backgroundPosition;
    }
    this.air.style.opacity = String(air.a);
    this.air.style.backgroundColor = `rgb(${air.rgb.join(', ')})`;
    this.form.style.setProperty('--fx', `${fx}%`);
    this.form.style.setProperty('--fy', `${fy}%`);
    em.setProperty('--fx', `${fx}%`);
    em.setProperty('--fy', `${fy}%`);
    em.setProperty('--ember', String(light.ember));
    em.setProperty('--cold', String(light.cold));
    const st = this.el.style;
    st.left = `${(box.left / stageW) * 100}%`;
    st.top = `${(box.top / stageH) * 100}%`;
    st.width = `${(box.w / stageW) * 100}%`;
    st.height = `${(box.h / stageH) * 100}%`;
    st.transform = box.flip ? 'scaleX(-1)' : 'none';
  }
}
