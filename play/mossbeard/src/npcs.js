



import { FIG_MIST, FIG_VEIL, FIG_AIR, veilCss } from './blend.js';

const sheet = (cell, figure, idle, talk) => Object.freeze({
  cell, figure, clips: { idle: { frames: idle[0], fps: idle[1], cols: 8 }, talk: { frames: talk[0], fps: talk[1], cols: 8 } },
});


export const SHEETS = Object.freeze({
  burdock: sheet([435, 440], [36.197, 36.197, 362.377, 398.172], [40, 10], [24, 12]),
  thistledown: sheet([238, 440], [35.294, 35.294, 167.451, 399.216], [36, 11], [24, 12]),
  bramble_hound: sheet([437, 440], [35.106, 35.106, 366.667, 399.433], [48, 10], [24, 12]),
  grimbold: sheet([438, 440], [35.837, 35.837, 366.733, 398.588], [44, 9], [24, 12]),
  old_gulp: sheet([456, 440], [36.197, 36.197, 383.693, 398.172], [50, 10], [24, 12]),
  moth_queen: sheet([460, 440], [37.571, 37.571, 384.896, 396.584], [48, 10], [24, 12]),
});


export const SPEAKS = Object.freeze({
  burdock: 'burdock', thistledown: 'thistledown', bramble_hound: 'hound', grimbold: 'grimbold', old_gulp: 'gulp', moth_queen: 'queen',
});


export const pace = (hush) => 1 - 0.6 * Math.min(1, Math.max(0, hush));


export function npcFrame(art, { ms, talking, still }, sheets = SHEETS) {
  const sh = sheets[art];
  if (still || !sh) return null;
  const clip = talking && sh.clips.talk ? 'talk' : 'idle'; 
  const c = sh.clips[clip];
  return { clip, frame: Math.floor((ms / 1000) * c.fps) % c.frames };
}


export function npcBox(n, sheets = SHEETS) {
  const sh = sheets[n.art];
  const [left, top] = [n.x - n.w / 2, n.foot - n.h];
  if (!sh) return { left, top, w: n.w, h: n.h };
  const [x, y, w, h] = sh.figure;
  const [kx, ky] = [n.w / w, n.h / h];
  return { left: left - x * kx, top: top - y * ky, w: sh.cell[0] * kx, h: sh.cell[1] * ky };
}

export const npcSheet = (art, clip) => `./assets/npcs/anim/${art}-${clip}.webp`;

const pct = (v) => `${v * 100}%`;


export class NpcSprite {
  constructor(n, src, doc, stageW, stageH, { sheets = SHEETS, url = npcSheet } = {}) {
    this.n = n;
    this.sheets = sheets;
    this.url = url;
    this.ms = [...n.art].reduce((a, c) => a + c.charCodeAt(0) * 37, 0); 
    this.ready = {};
    this.layers = {};
    const b = npcBox(n, sheets);
    const el = doc.createElement('div');
    el.className = n.fade ? 'mb-npc mb-npc-fade' : n.swim ? 'mb-npc mb-npc-swim' : 'mb-npc';
    if (FIG_MIST[n.art]) el.style.setProperty('--fig-mist', FIG_MIST[n.art]); 
    const at = (st, box, w, h) => {
      st.left = pct(box.left / w); st.top = pct(box.top / h); st.width = pct(box.w / w); st.height = pct(box.h / h);
    };
    at(el.style, b, stageW, stageH);
    const inner = { left: n.x - n.w / 2 - b.left, top: n.foot - n.h - b.top, w: n.w, h: n.h };
    const img = doc.createElement('img');
    img.alt = '';
    img.src = src;
    img.className = 'mb-npc-still';
    img.onerror = () => img.remove();
    at(img.style, inner, b.w, b.h);
    
    el.style.setProperty('--fade0', pct((inner.top + inner.h * 0.84) / b.h));
    el.style.setProperty('--fade1', pct((inner.top + inner.h) / b.h));
    
    el.style.setProperty('--sink0', pct((inner.top + inner.h * 0.76) / b.h));
    el.style.setProperty('--sink1', pct((inner.top + inner.h * 0.94) / b.h));
    el.append(img);
    
    
    this.cuts = [];
    const form = doc.createElement('div');
    form.className = 'mb-npc-form';
    el.append(form);
    this.cuts.push(form);
    if (FIG_AIR[n.art]) {
      const air = doc.createElement('div');
      air.className = 'mb-npc-air';
      air.style.background = `rgb(${FIG_AIR[n.art].rgb.join(', ')})`;
      air.style.opacity = String(FIG_AIR[n.art].a);
      el.append(air);
      this.cuts.push(air);
    }
    if (FIG_VEIL[n.art]) { 
      const veil = doc.createElement('div');
      veil.className = 'mb-npc-veil';
      veil.style.background = veilCss(FIG_VEIL[n.art]);
      el.append(veil);
    }
    this.el = el;
    this.img = img;
    this.doc = doc;
    this.shown = 'still';
  }

  
  async load() {
    const sh = this.sheets[this.n.art];
    if (!sh || this.asked) return;
    this.asked = true;
    for (const [clip, c] of Object.entries(sh.clips)) {
      const pic = new Image();
      pic.src = this.url(this.n.art, clip);
      try { await pic.decode(); } catch { continue; }
      const d = this.doc.createElement('div');
      d.className = 'mb-hero-clip';
      d.style.backgroundImage = `url(${pic.src})`;
      d.style.backgroundSize = `${c.cols * 100}% ${Math.ceil(c.frames / c.cols) * 100}%`;
      d.style.opacity = '0';
      this.el.append(d);
      this.layers[clip] = d;
    }
  }

  draw(dt, { talking, still, hush }) {
    if (!still) this.load();
    this.ms += dt * pace(hush);
    const f = npcFrame(this.n.art, { ms: this.ms, talking, still }, this.sheets);
    const clip = f && this.layers[f.clip] ? f.clip : f && this.layers.idle ? 'idle' : 'still';
    if (clip !== this.shown) {
      (this.layers[this.shown] ?? this.img).style.opacity = '0';
      (this.layers[clip] ?? this.img).style.opacity = '1';
      this.shown = clip;
    }
    if (clip === 'still') { this.cut(this.img.style, `url("${this.img.src}")`, '100% 100%', '0% 0%'); return; }
    const c = this.sheets[this.n.art].clips[clip];
    const i = clip === f.clip ? f.frame : f.frame % c.frames;
    const rows = Math.ceil(c.frames / c.cols);
    const L = this.layers[clip].style;
    L.backgroundPosition = `${((i % c.cols) / (c.cols - 1)) * 100}% ${(Math.floor(i / c.cols) / (rows - 1)) * 100}%`;
    this.cut({ left: '0%', top: '0%', width: '100%', height: '100%' }, L.backgroundImage, L.backgroundSize, L.backgroundPosition);
  }

  
  cut(box, image, size, position) {
    for (const d of this.cuts) {
      const st = d.style;
      for (const k of ['left', 'top', 'width', 'height']) st[k] = box[k];
      st.maskImage = st.webkitMaskImage = image;
      st.maskSize = st.webkitMaskSize = size;
      st.maskPosition = st.webkitMaskPosition = position;
    }
  }
}
