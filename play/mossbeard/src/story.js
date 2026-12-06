











import { RoomLife } from './life.js';




export const PAGES = Object.freeze([
  { room: 'spire', line: 'intro-1', hush: 0, from: [50, 18, 1.28], to: [50, 34, 1.06] },
  { room: 'hollow', line: 'intro-2', hush: 0, from: [28, 62, 1.06], to: [52, 52, 1.24] },
  { room: 'edge', line: 'intro-3', hush: 'creep', from: [50, 50, 1.22], to: [50, 50, 1.04] },
  { room: 'mire', line: 'intro-4', hush: 0.8, from: [64, 48, 1.02], to: [40, 56, 1.2] },
  { room: 'burrow', art: 'burrow-outside', line: 'intro-5', hush: 0.2, from: [50, 46, 1.0], to: [54, 44, 1.32] },
]);

export const MIN_PAGE_MS = 6500;
export const WORD_MS = 430; 
export const TAIL_MS = 2400; 


export function pageMs(text = '') {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.max(MIN_PAGE_MS, TAIL_MS + words * WORD_MS);
}


export function pageAt(ms, lengths) {
  let t = ms;
  for (let i = 0; i < lengths.length; i++) {
    if (t < lengths[i]) return { i, ms: t, done: false };
    t -= lengths[i];
  }
  return { i: lengths.length - 1, ms: lengths.at(-1) ?? 0, done: true };
}


export function cameraAt(page, f) {
  const k = Math.min(1, Math.max(0, f));
  const e = k * k * (3 - 2 * k);
  return page.from.map((a, j) => a + (page.to[j] - a) * e);
}


export function hushAt(page, f, still = false) {
  if (page.hush !== 'creep') return page.hush;
  if (still) return 0.6;
  return 0.85 * Math.min(1, Math.max(0, (f - 0.25) / 0.55));
}

export class Prologue {
  



  constructor($, doc, { text, say, playBed, isStill, isOn }) {
    Object.assign(this, { $, doc, text, say, playBed, isStill, isOn, run: 0, i: -1, done: null });
    this.lengths = PAGES.map((p) => pageMs(text(p.line)));
  }

  build() {
    if (this.life) return;
    this.life = new RoomLife(this.$('intro-life'));
    this.$('intro-picture').addEventListener('click', () => this.turn());
    this.$('intro-skip').addEventListener('click', (ev) => { ev.stopPropagation(); this.finish(); });
  }

  start(done) {
    this.build();
    this.done = done;
    this.i = -1;
    this.began = performance.now();
    const run = ++this.run;
    const step = () => {
      if (!this.isOn() || run !== this.run) return;
      this.tick(performance.now());
      if (run === this.run) requestAnimationFrame(step);
    };
    step();
  }

  
  turn() {
    if (this.i < 0) return;
    if (this.i >= PAGES.length - 1) { this.finish(); return; }
    this.began = performance.now() - this.lengths.slice(0, this.i + 1).reduce((a, b) => a + b, 0);
  }

  finish() {
    if (!this.done) return;
    const done = this.done;
    this.done = null;
    this.run++;
    done();
  }

  tick(now) {
    if (this.doc.hidden) { this.began += 16; return; }
    const at = pageAt(now - this.began, this.lengths);
    if (at.done) { this.finish(); return; }
    const page = PAGES[at.i];
    if (at.i !== this.i) this.show(at.i);
    const still = this.isStill();
    const f = at.ms / this.lengths[at.i];
    const hush = hushAt(page, f, still);
    const [x, y, s] = still ? page.from.map((v, j) => (j === 2 ? 1 : v)) : cameraAt(page, f);
    const cam = this.$('intro-cam');
    cam.style.transformOrigin = `${x}% ${y}%`;
    cam.style.transform = `scale(${s})`;
    if (page.hush === 'creep') {
      
      this.$('intro-colour').style.clipPath = `inset(0 0 0 ${Math.round((hush / 0.85) * 100)}%)`;
      this.$('intro-picture').style.setProperty('--hush', '0');
    } else {
      this.$('intro-colour').style.clipPath = 'none';
      this.$('intro-picture').style.setProperty('--hush', String(hush));
    }
    this.life.draw(now, { hush: page.hush === 'creep' ? 0 : hush, still });
  }

  show(i) {
    this.i = i;
    const page = PAGES[i];
    const art = page.art ?? page.room; 
    const src = `./assets/rooms/${art}.webp`;
    const paint = this.$('intro-paint');
    paint.src = src;
    this.$('intro-grey').src = src;
    this.life.enter(art, paint);
    this.$('intro-page').dataset.page = String(i + 1);
    this.say(page.line);
    this.playBed(page.hush === 'creep' || page.hush > 0.5 ? 'edge' : page.room);
  }
}
