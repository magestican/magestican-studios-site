



import { CREATURES, STAGE_W, STAGE_H } from './rooms.js';
import { NpcSprite, pace } from './npcs.js';

const sheet = (cell, figure, clip, frames, fps) => Object.freeze({ cell, figure, clips: { [clip]: { frames, fps, cols: 8 } } });


export const BEASTS = Object.freeze({
  silverbough: sheet([303, 380], [31.696, 31.696, 239.481, 343.373], 'idle', 60, 12),
  emberwing: sheet([201, 320], [30.531, 25.347, 145.455, 274.203], 'idle', 56, 12),
  lumen: sheet([357, 330], [28.367, 28.367, 300.057, 297.221], 'idle', 66, 12),
  spire_owl: sheet([162, 200], [16.965, 16.965, 128.558, 180.396], 'idle', 60, 10),
  bridge_bat: sheet([252, 200], [13.82, 59.713, 224.772, 71.447], 'fly', 16, 42),
  edge_gull: sheet([257, 200], [18.074, 44.946, 220.452, 119.144], 'fly', 32, 16),
  jackdaw: sheet([227, 240], [18.658, 26.07, 182.748, 180.447], 'fly', 12, 40),
  lamp_moth: sheet([188, 120], [13.125, 16.5, 161.625, 87.0], 'fly', 14, 28),
});

export const creatureSrc = (art) => `./assets/creatures/${art}.webp`;
export const creatureSheet = (art, clip) => `./assets/creatures/anim/${art}-${clip}.webp`;

const TAU = Math.PI * 2;
const soft = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };



export function jackdawAt(p, i, back) {
  const k = (p - i * 0.07) / 0.93;
  if (k < 0 || k > 1) return null;
  const way = back ? 1 - k : k;
  return {
    x: 200 + 350 * way,
    y: 74 - 34 * Math.sin(way * Math.PI) + 12 * i + 3 * Math.sin(k * 21 + i),
    dir: back ? -1 : 1, size: 1 - 0.3 * way, turn: 14, alpha: soft(k / 0.1) * soft((1 - k) / 0.14),
  };
}


export function batAt(p) {
  if (p < 0 || p > 1) return null;
  const a = p * TAU;
  const home = 1 - soft(Math.min(p, 1 - p) / 0.16);
  return {
    x: 768 + 82 * Math.cos(a), y: 62 - 26 * Math.sin(a) + 40 * home,
    dir: 1, size: 0.75 + 0.125 * (1 - Math.cos(a)), turn: 12 * Math.sin(a * 2), alpha: soft(Math.min(p, 1 - p) / 0.08),
  };
}

const RINGS = [{ x: 590, y: 208, rx: 66, ry: 28, s: 26, a: 0 }, { x: 606, y: 182, rx: 52, ry: 20, s: 33, a: 2 }];

export function gullAt(t, i) {
  const r = RINGS[i];
  const way = i ? -1 : 1;
  const a = (t / r.s) * TAU * way + r.a;
  const go = -Math.sin(a) * way; 
  const dir = Math.sign(go || 1) * Math.max(0.3, soft(Math.abs(go) * 2.5)); 
  return { x: r.x + r.rx * Math.cos(a), y: r.y + r.ry * Math.sin(a), dir, size: 0.85 + 0.15 * Math.sin(a), turn: -8 * go * Math.cos(a), alpha: 0.9 };
}

export const LANTERN = Object.freeze([250, 190]); 

export const flight = (since) => (since < 0 ? 0 : soft(since / 0.9) * (1 - soft((since - 1.6) / 4)));
export function mothAt(t, i, since = -1) {
  const r = 16 + ((i * 17) % 38);
  const a = (t / (4.6 + (i % 5) * 0.9) + i * 0.618) * TAU * (i % 2 ? 1 : -1);
  const away = flight(since) * (44 + ((i * 23) % 40));
  const b = i * 2.4;
  return {
    x: LANTERN[0] + r * Math.cos(a) + away * Math.cos(b),
    y: LANTERN[1] + r * 0.75 * Math.sin(a) + 3 * Math.sin(t * 2.6 + i) + away * 0.7 * Math.sin(b),
    dir: 1, size: 0.75 + 0.25 * Math.sin(a), turn: 22 * Math.sin(t * 0.9 + i * 1.7), alpha: 1,
  };
}





export const FLIERS = Object.freeze({
  hollow: { art: 'jackdaw', sound: 'jackdaw_wings', n: 2, w: 40, every: 46, takes: 13, near: [190, 50, 60], at: (c, i) => jackdawAt(c.p, i, c.n % 2 === 1), rest: { frame: 2, p: 0.4 } },
  bridge: { art: 'bridge_bat', sound: 'bat_wings', n: 1, w: 48, every: 27, takes: 8, near: [800, 110, 90], at: (c) => batAt(c.p), rest: { frame: 0, p: 0.45 } },
  edge: { art: 'edge_gull', sound: 'gull_cry', n: 2, w: 34, near: [598, 195, 90], at: (c, i) => gullAt(c.t, i), rest: { frame: 0, t: 3 } },
  hall: { art: 'lamp_moth', sound: 'moth_flutter', n: 5, w: 11, near: [...LANTERN, 90], at: (c, i) => mothAt(c.t, i, c.since), rest: { frame: 0, t: 0 } },
});


export const SITTERS = Object.freeze({ spire: { art: 'spire_owl', sound: 'owl_hoot', box: [814, 204, 64, 78] } });


export function soundAt(room, x, y) {
  const f = FLIERS[room];
  if (f?.sound && f.near && Math.hypot(x - f.near[0], y - f.near[1]) <= f.near[2]) return f.sound;
  const q = SITTERS[room];
  if (q && x >= q.box[0] && x <= q.box[0] + q.box[2] && y >= q.box[1] && y <= q.box[1] + q.box[3]) return q.sound;
  return null;
}


export const CREATURE_SFX = Object.freeze([...Object.values(FLIERS), ...Object.values(SITTERS)].map((c) => c.sound));


export const CROSSING_VOLUME = 0.25 * 0.75; 
export const crossingHeard = ({ still, page, speech, hidden }) => !still && !page && !speech && !hidden;

const FIRST = 5; 


export class Clock {
  constructor(f) { Object.assign(this, { f, t: 0, n: 0, began: f.every ? FIRST : 0, fright: -Infinity }); }

  
  step(dt, hush) {
    const was = this.t;
    this.t += (dt / 1000) * pace(hush);
    if (this.f.every && this.t - this.began >= this.f.every) { this.began += this.f.every; this.n += 1; }
    return Boolean(this.f.every) && was < this.began && this.t >= this.began;
  }

  touch(x, y) {
    const { near, every, takes } = this.f;
    if (!near || Math.hypot(x - near[0], y - near[1]) > near[2]) return false;
    if (!every) {
      if (this.t - this.fright > 6) this.fright = this.t; 
    } else if (this.t < this.began || this.t - this.began > takes) { 
      this.began = this.t;
      this.n += this.n % 2; 
    }
    return true;
  }

  now(still) {
    if (still) return { n: 0, p: this.f.rest.p, t: this.f.rest.t, since: -1 };
    return { n: this.n, t: this.t, p: this.f.every ? (this.t - this.began) / this.f.takes : 0, since: Number.isFinite(this.fright) ? this.t - this.fright : -1 };
  }
}

const pct = (v) => `${v * 100}%`;

class Flier {
  constructor(f, i, doc) {
    this.f = f;
    this.i = i;
    const { cell, figure, clips } = BEASTS[f.art];
    this.clip = clips.fly;
    const k = f.w / figure[2];
    this.mid = [(figure[0] + figure[2] / 2) / cell[0], (figure[1] + figure[3] / 2) / cell[1]];
    this.box = [cell[0] * k, cell[1] * k];
    const el = doc.createElement('div');
    el.className = `mb-flier mb-flier-${f.art}`;
    Object.assign(el.style, {
      width: pct(this.box[0] / STAGE_W), height: pct(this.box[1] / STAGE_H),
      transformOrigin: `${pct(this.mid[0])} ${pct(this.mid[1])}`,
      backgroundImage: `url(${creatureSheet(f.art, 'fly')})`,
      backgroundSize: `${this.clip.cols * 100}% ${Math.ceil(this.clip.frames / this.clip.cols) * 100}%`,
      opacity: '0',
    });
    this.el = el;
    this.ms = i * 137; 
  }

  draw(dt, c, still, hush) {
    this.ms += dt * pace(hush);
    const at = this.f.at(c, this.i);
    const st = this.el.style;
    if (!at) { st.opacity = '0'; return; }
    const { frames, fps, cols } = this.clip;
    const n = still ? this.f.rest.frame : Math.floor((this.ms / 1000) * fps) % frames;
    const rows = Math.ceil(frames / cols);
    st.opacity = String(at.alpha);
    st.left = pct((at.x - this.mid[0] * this.box[0]) / STAGE_W);
    st.top = pct((at.y - this.mid[1] * this.box[1]) / STAGE_H);
    st.transform = `scale(${at.dir * at.size}, ${at.size}) rotate(${at.turn}deg)`;
    st.backgroundPosition = `${((n % cols) / (cols - 1)) * 100}% ${(Math.floor(n / cols) / (rows - 1)) * 100}%`;
  }
}


export class Fauna {
  constructor(room, doc) {
    this.standing = (CREATURES[room] ?? []).map((n) => new NpcSprite(n, creatureSrc(n.art), doc, STAGE_W, STAGE_H, { sheets: BEASTS, url: creatureSheet }));
    const f = FLIERS[room];
    this.clock = f ? new Clock(f) : null;
    this.fliers = f ? Array.from({ length: f.n }, (_, i) => new Flier(f, i, doc)) : [];
  }

  
  draw(dt, { still, hush }) {
    for (const sp of this.standing) sp.draw(dt, { talking: false, still, hush });
    if (!this.clock) return null;
    const began = !still && this.clock.step(dt, hush);
    const c = this.clock.now(still);
    for (const f of this.fliers) f.draw(dt, c, still, hush);
    return began ? this.clock.f.sound : null;
  }

  touch(x, y) { return this.clock?.touch(x, y) ?? false; }
}
