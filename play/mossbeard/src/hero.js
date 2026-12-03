



const CELL = [285, 440];
const ANCHOR = [159.76, 432.23]; 
const FIGURE_H = 395.09;
const PAINTED_FACING = 'left';


export const CLIPS = Object.freeze({
  walk: { frames: 20, fps: 24, cols: 8, loop: true, stride: 95.612 },
  idle: { frames: 32, fps: 10, cols: 8, loop: true },
  talk: { frames: 24, fps: 12, cols: 8, loop: true },
  cast: { frames: 20, fps: 16, cols: 8, loop: false },
});
export const HERO = Object.freeze({ CELL, ANCHOR, FIGURE_H, PAINTED_FACING });

export const HEIGHT = 178; 
export const SPEED = 190; 
const K = HEIGHT / FIGURE_H; 

export const castMs = () => (CLIPS.cast.frames / CLIPS.cast.fps) * 1000;
export const walkMs = (dist) => (Math.abs(dist) / SPEED) * 1000;


export function walkX(w, now) {
  const t = Math.min(1, Math.max(0, (now - w.at) / Math.max(1, walkMs(w.to - w.from))));
  return w.from + (w.to - w.from) * t;
}


export function heroFrame(a, now) {
  if (a.still) return { clip: 'idle', frame: 0 };
  if (a.walk) {
    const gone = Math.abs(walkX(a.walk, now) - a.walk.from) / K;
    return { clip: 'walk', frame: Math.floor((gone / CLIPS.walk.stride) * CLIPS.walk.frames) % CLIPS.walk.frames };
  }
  if (a.castAt != null && now - a.castAt < castMs()) {
    return { clip: 'cast', frame: Math.max(0, Math.floor(((now - a.castAt) / 1000) * CLIPS.cast.fps)) };
  }
  const clip = a.talking ? 'talk' : 'idle';
  return { clip, frame: Math.floor((now / 1000) * CLIPS[clip].fps) % CLIPS[clip].frames };
}


export function heroBox(x, y, dir) {
  return { left: x - ANCHOR[0] * K, top: y - ANCHOR[1] * K, w: CELL[0] * K, h: CELL[1] * K, flip: dir !== PAINTED_FACING };
}


export function camTarget(x, stageW, wide, seen) {
  return Math.max(0, Math.min(wide - seen, (x / stageW) * wide - seen / 2));
}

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
    el.replaceChildren(...Object.values(this.layers));
    el.style.transformOrigin = `${(ANCHOR[0] / CELL[0]) * 100}% ${(ANCHOR[1] / CELL[1]) * 100}%`;
    this.shown = 'idle';
  }

  draw({ clip, frame }, box, stageW, stageH) {
    const c = CLIPS[clip];
    const rows = Math.ceil(c.frames / c.cols);
    if (this.shown !== clip) {
      this.layers[this.shown].style.opacity = '0';
      this.layers[clip].style.opacity = '1';
      this.shown = clip;
    }
    this.layers[clip].style.backgroundPosition =
      `${((frame % c.cols) / (c.cols - 1)) * 100}% ${(Math.floor(frame / c.cols) / (rows - 1)) * 100}%`;
    const st = this.el.style;
    st.left = `${(box.left / stageW) * 100}%`;
    st.top = `${(box.top / stageH) * 100}%`;
    st.width = `${(box.w / stageW) * 100}%`;
    st.height = `${(box.h / stageH) * 100}%`;
    st.transform = box.flip ? 'scaleX(-1)' : 'none';
  }
}
