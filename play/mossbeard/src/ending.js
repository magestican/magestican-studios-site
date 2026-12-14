












import { RoomLife, Pieces } from './life.js';
import { NPCS, CREATURES, STAGE_W, STAGE_H, npcSrc, paintingOf } from './rooms.js';
import { NpcSprite } from './npcs.js';
import { Fauna } from './creatures.js';
import { HeroSprite, heroFrame, heroBox } from './hero.js';
import { pageMs } from './story.js';
import { LINES } from './lines.js';
import { deeds } from './journal.js';


export const SLIDES = Object.freeze([
  { room: 'hollow', line: 'end-hollow' },
  { room: 'wood', line: 'end-wood' },
  { room: 'bridge', line: 'end-bridge' },
  { room: 'mire', line: 'end-mire' },
  { room: 'hall', line: 'end-hall' },
  { room: 'edge' },
  { room: 'spire' },
  
  
  { room: 'burrow' },
  { room: 'garden', line: 'end-home', home: true },
]);
export const WALKED = Object.freeze(SLIDES.map((s) => s.room));
export const SLIDE_MS = 7500;
export const SWEEP_MS = 2800;
export const HOME_HOLD_MS = 2500; 
export const HOME_X = 560; 
export const HOME_Y = 500;
export const FLAGS = Object.freeze(['ferry', 'stone-root', 'stone-iron', 'stone-night', 'bell-rung', 'restored']); 




export const PHONE_SHOWS = 0.5625;


export function focusX(slide, lines) {
  if (slide.home) return HOME_X / STAGE_W;
  if (!slide.line) {
    
    const beast = (CREATURES[slide.room] ?? []).find((n) => n.hotspot);
    return beast ? beast.x / STAGE_W : 0.5;
  }
  const people = NPCS[slide.room] ?? [];
  const who = lines[slide.line]?.[0]?.who;
  const one = people.find((n) => n.hotspot === who) ?? people[0];
  return one ? one.x / STAGE_W : 0.5;
}


export const windowLeft = (focus) => Math.min(1 - PHONE_SHOWS, Math.max(0, focus - PHONE_SHOWS / 2));


export function slideMs(slide, text = () => '') {
  const words = slide.line ? pageMs(text(slide.line)) + SWEEP_MS * 0.4 : 0;
  return Math.max(SLIDE_MS, words) + (slide.home ? HOME_HOLD_MS : 0);
}


export function slideAt(ms, lengths) {
  let t = ms;
  for (let i = 0; i < lengths.length - 1; i++) {
    if (t < lengths[i]) return { i, ms: t, last: false };
    t -= lengths[i];
  }
  return { i: lengths.length - 1, ms: t, last: true };
}


export const finaleDue = (at, lengths) => at.last && at.ms >= lengths.at(-1);


export const hushLeft = (ms) => 0.85 * (1 - Math.min(1, Math.max(0, ms / (SWEEP_MS * 1.4))));

export class Ending {
  
  constructor($, doc, { isStill, isOn, playBed, say, finale, text }) {
    Object.assign(this, { $, doc, isStill, isOn, playBed, say, finale, text, people: [], fauna: null, i: -1, began: 0, run: 0 });
    this.slides = SLIDES;
    this.lengths = SLIDES.map((s) => slideMs(s, text));
  }

  
  build() {
    if (this.life) return;
    const { $, doc } = this;
    this.life = new RoomLife($('end-life'));
    this.pieces = new Pieces($('end-pieces'), () => doc.createElement('img'), doc);
    this.hero = new HeroSprite($('end-hero'), doc);
    $('end-picture').addEventListener('pointerdown', (ev) => this.gust(ev));
  }

  start() {
    this.build();
    const run = ++this.run;
    this.began = performance.now();
    this.i = -1;
    this.done = false;
    this.slides = this.isStill() ? SLIDES.filter((s) => s.line) : SLIDES;
    this.lengths = this.slides.map((s) => slideMs(s, this.text));
    const step = () => {
      if (!this.isOn() || run !== this.run) return;
      this.tick(performance.now());
      requestAnimationFrame(step);
    };
    step();
  }

  
  skip() {
    if (this.done) return;
    const before = this.lengths.slice(0, -1).reduce((a, b) => a + b, 0);
    this.began = performance.now() - before - this.lengths.at(-1);
  }

  tick(now) {
    if (this.doc.hidden) return;
    const still = this.isStill();
    const at = slideAt(now - this.began, this.lengths);
    const slide = this.slides[at.i];
    if (at.i !== this.i) this.show(at, still);
    if (!this.done && finaleDue(at, this.lengths)) { this.done = true; this.finale(); }
    const look = { hush: hushLeft(at.ms), still, flags: FLAGS };
    this.life.draw(now, look);
    this.pieces.draw(slide.room, now, look);
    const dt = Math.min(100, now - (this.before ?? now));
    this.before = now;
    this.fauna?.draw(dt, { still, hush: look.hush });
    for (const sp of this.people) sp.draw(dt, { talking: false, still, hush: look.hush });
    if (slide.home) {
      const talking = !still && !this.done && at.ms > 600 && at.ms < this.lengths[at.i] - HOME_HOLD_MS - SWEEP_MS * 0.4;
      this.hero.draw(heroFrame({ step: null, castAt: null, talking, still }, now), heroBox(HOME_X, HOME_Y, 'right'), STAGE_W, STAGE_H);
    }
  }

  show({ i }, still) {
    const { $ } = this;
    this.i = i;
    const slide = this.slides[i];
    const { room } = slide;
    const art = slide.art ?? paintingOf(room);
    const src = `./assets/rooms/${art}.webp`;
    const paint = $('end-paint');
    
    paint.onerror = () => {
      if (slide.home) return;
      this.slides = this.slides.filter((s) => s !== slide);
      this.lengths = this.slides.map((s) => slideMs(s, this.text));
      this.began = performance.now() - this.lengths.slice(0, i).reduce((a, b) => a + b, 0);
      this.i = -1;
    };
    paint.src = src;
    $('end-grey').src = src;
    
    $('end-picture').style.setProperty('--cam-left', `${(-windowLeft(focusX(slide, LINES)) / PHONE_SHOWS) * 100}%`);
    this.life.enter(art, paint);
    this.people = (NPCS[room] ?? []).map((n) => new NpcSprite(n, npcSrc(n.art), this.doc, STAGE_W, STAGE_H));
    this.fauna = new Fauna(room, this.doc);
    $('end-npcs').replaceChildren(...this.fauna.fliers.map((f) => f.el), ...this.fauna.standing.map((p) => p.el), ...this.people.map((p) => p.el));
    $('end-hero').hidden = !slide.home;
    if (!still) {
      $('end-colour').animate?.([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: SWEEP_MS, delay: 500, easing: 'ease-in-out', fill: 'backwards' });
    }
    
    if (slide.line) setTimeout(() => { if (this.i === i && this.isOn()) this.say(slide.line); }, still ? 200 : SWEEP_MS * 0.4);
    else this.say(null);
    this.playBed(room === 'spire' || room === 'edge' ? 'hollow' : room);
  }

  gust(ev) {
    if (this.isStill()) return;
    const b = this.$('end-colour').getBoundingClientRect(); 
    const [x, y] = [((ev.clientX - b.left) / b.width) * STAGE_W, ((ev.clientY - b.top) / b.height) * STAGE_H];
    const now = performance.now();
    for (const dx of [-160, 0, 160]) this.life.touch(x + dx, y, now);
    this.pieces.touch(this.slides[this.i]?.room, x, y, now);
    this.fauna?.touch(x, y);
  }
}



export function journeyText(TEXT, k, n) {
  return (n === 1 && TEXT[`${k}1`] ? TEXT[`${k}1`] : TEXT[k]).replace('{n}', String(n));
}


export function journeyRows(s, playedMs, TEXT) {
  const rows = journey(s, playedMs).map(([k, n]) => ({ text: journeyText(TEXT, k, n), cls: '' }));
  const done = deeds(s).map((k) => TEXT[k]).filter(Boolean);
  if (done.length) rows.push({ text: TEXT.deeds, cls: 'mb-journey-head' }, ...done.map((text) => ({ text, cls: 'mb-journey-deed' })));
  return rows;
}

export function journey(s, playedMs) {
  const back = Math.min(s.restored, s.spent.length);
  const rows = [['statSpent', s.spent.length]];
  if (back > 0) rows.push(['statBack', back]); 
  const minutes = Math.round(playedMs / 60000);
  if (minutes > 0) rows.push(['statTime', minutes]);
  rows.push(['statPlaces', new Set(s.seen).size]);
  return rows;
}
