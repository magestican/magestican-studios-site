


const START = 1, DOWN = 5;                                                   
const last = (at, t) => { let i = 0; while (i + 1 < at.length && at[i + 1] <= t) i++; return i; };

export class Body {
  constructor(moves) {
    this.m = moves; this.clip = 'idle'; this.t = 0; this.way = 0; this.rest = 9; this.gone = 0;
    this.face = 0; this.round = 9;                                           
    this.lands = moves.swing.at[DOWN] - moves.swing.at[START];               
  }

  

  tick(dt, { went = 0, go = went !== 0, to = 1, swing = 9, hurt = 9, still = false }) {
    const { m } = this, s = swing + m.swing.at[START], far = went * m.metres, was = this.clip, walks = () => { this.clip = 'walk'; this.t = ((this.way % m.walk.all) + m.walk.all) % m.walk.all; };
    this.rest = went ? 0 : this.rest + dt; this.way += far; this.turns(dt, to, still);
    
    if (s < m.swing.all && (swing < .42 || !went)) { this.clip = 'swing'; this.t = s; this.gone = 0; return; }
    if (hurt >= 0 && hurt < m.hurt.all) { this.clip = 'hurt'; this.t = hurt; this.gone = 0; return; }
    if (this.round < 2 * m.turn.all) { this.clip = 'turn'; this.t = Math.min(this.round, 2 * m.turn.all - this.round); return; }      
    if (was === 'walk') { if (go && this.rest < .09) return walks(); if (still) this.stand(); else { this.clip = 'stop'; this.t = far > 0 ? 0 : m.stop.at[3]; } return; }      
    if (far < 0) return walks();
    if (go && far > 0) { this.gone += far; if (still || this.gone >= m.start.all) { this.way = m.walk.all / 2 + this.gone - m.start.all; this.gone = 0; return walks(); } this.clip = 'start'; this.t = this.gone; return; }
    if (this.clip === 'start') { this.gone -= dt * m.start.all / .2; if (this.gone > 0) this.t = this.gone; else this.stand(); }      
    else if (this.clip === 'stop' && this.t + dt < m.stop.all) { this.t += dt; this.gone = 0; }
    else if (this.clip !== 'idle') this.stand();
    else if (!still) this.t = (this.t + dt) % m.idle.all;
  }
  stand() { this.clip = 'idle'; this.t = 0; this.gone = 0; }

  
  turns(dt, to, still) {
    const half = this.m.turn.all; if (!this.face || still) { this.face = to; this.round = 9; return; }
    if (this.round >= 2 * half) { if (to !== this.face) { this.round = 0; this.gone = 0; } return; }
    if (this.round < half ? to === this.face : to !== this.face) this.round = 2 * half - this.round;
    const before = this.round < half; this.round += dt; if (before && this.round >= half) { this.face = to; this.gone = 0; }
  }

  
  pose(n = 0) {
    const c = this.m[this.clip], i = last(c.at, this.t), idle = this.clip === 'idle', p = n ? (i + 1) % c.at.length : i;
    const f = idle ? (this.t - c.at[i]) / ((c.at[i + 1] ?? c.all) - c.at[i]) : 0; if (n && f < .02) return null;
    const [x, y, w, h, fx, fy] = c.box[p], { tall, size: [W, H] } = this.m;
    return { clip: this.clip, i: p, place: (X, Y, high, flip) => { const k = high / tall; return [[X - (flip ? w - fx : fx) * k, Y - fy * k, w * k, h * k], { flip: flip ? 1 : 0, alpha: n ? f : 1, cut: [x / W, y / H, w / W, h / H] }]; } };
  }
}


export const SWUNG = .42;

export const steps = (want, swing) => swing < SWUNG ? 0 : Math.max(-1, Math.min(1, want));

export const gait = (v, want, dt) => { const brake = v * want < 0 || Math.abs(want) < Math.abs(v), most = dt / (brake ? .12 : .15); return v + Math.max(-most, Math.min(most, want - v)); };
