



import { RoomLife, Pieces } from './life.js';
import { NPCS, STAGE_W, STAGE_H, npcSrc } from './rooms.js';
import { NpcSprite } from './npcs.js';
import { Fauna } from './creatures.js';

export const WALKED = Object.freeze(['burrow', 'hollow', 'wood', 'bridge', 'mire', 'hall', 'edge', 'spire']);
export const SLIDE_MS = 7500;
export const SWEEP_MS = 2800;
export const FLAGS = Object.freeze(['ferry', 'stone-root', 'stone-iron', 'stone-night', 'bell-rung', 'restored']); 


export function slideAt(ms, rooms) {
  const i = Math.min(rooms.length - 1, Math.floor(ms / SLIDE_MS));
  return { i, room: rooms[i], ms: ms - i * SLIDE_MS, last: i === rooms.length - 1 };
}


export const hushLeft = (ms) => 0.85 * (1 - Math.min(1, Math.max(0, ms / (SWEEP_MS * 1.4))));

export class Ending {
  constructor($, doc, { isStill, isOn, playBed }) {
    Object.assign(this, { $, doc, isStill, isOn, playBed, people: [], fauna: null, rooms: WALKED, i: -1, began: 0, run: 0 });
  }

  
  build() {
    if (this.life) return;
    const { $, doc } = this;
    this.life = new RoomLife($('end-life'));
    this.pieces = new Pieces($('end-pieces'), () => doc.createElement('img'), doc);
    $('end-picture').addEventListener('pointerdown', (ev) => this.gust(ev));
  }

  start() {
    this.build();
    const run = ++this.run;
    this.began = performance.now();
    this.i = -1;
    this.rooms = this.isStill() ? ['spire'] : WALKED;
    const step = () => {
      if (!this.isOn() || run !== this.run) return;
      this.tick(performance.now());
      requestAnimationFrame(step);
    };
    step();
  }

  tick(now) {
    if (this.doc.hidden) return;
    const still = this.isStill();
    const at = slideAt(now - this.began, this.rooms);
    if (at.i !== this.i) this.show(at, still);
    const look = { hush: hushLeft(at.ms), still, flags: FLAGS };
    this.life.draw(now, look);
    this.pieces.draw(at.room, now, look);
    const dt = Math.min(100, now - (this.before ?? now));
    this.before = now;
    this.fauna?.draw(dt, { still, hush: look.hush });
    for (const sp of this.people) sp.draw(dt, { talking: false, still, hush: look.hush });
  }

  show({ i, room, last }, still) {
    const { $ } = this;
    this.i = i;
    const src = `./assets/rooms/${room}.webp`;
    const paint = $('end-paint');
    
    paint.onerror = () => { this.rooms = this.rooms.filter((r) => r !== room); this.began = performance.now() - i * SLIDE_MS; this.i = -1; };
    paint.src = src;
    $('end-grey').src = src;
    this.life.enter(room, paint);
    this.people = (NPCS[room] ?? []).map((n) => new NpcSprite(n, npcSrc(n.art), this.doc, STAGE_W, STAGE_H));
    this.fauna = new Fauna(room, this.doc);
    $('end-npcs').replaceChildren(...this.fauna.fliers.map((f) => f.el), ...this.fauna.standing.map((p) => p.el), ...this.people.map((p) => p.el));
    if (!still) {
      $('end-colour').animate?.([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: SWEEP_MS, delay: 500, easing: 'ease-in-out', fill: 'backwards' });
    }
    this.playBed(last ? 'hollow' : room);
  }

  gust(ev) {
    if (this.isStill()) return;
    const b = this.$('end-picture').getBoundingClientRect();
    const [x, y] = [((ev.clientX - b.left) / b.width) * STAGE_W, ((ev.clientY - b.top) / b.height) * STAGE_H];
    const now = performance.now();
    for (const dx of [-160, 0, 160]) this.life.touch(x + dx, y, now);
    this.pieces.touch(this.rooms[this.i], x, y, now);
    this.fauna?.touch(x, y);
  }
}
