


const START = 1, DOWN = 5;                                                   
const last = (at, t) => { let i = 0; while (i + 1 < at.length && at[i + 1] <= t) i++; return i; };

export class Body {
  constructor(moves) {
    this.m = moves; this.clip = 'idle'; this.t = 0; this.way = 0; this.rest = 9;
    this.lands = moves.swing.at[DOWN] - moves.swing.at[START];               
  }

  
  tick(dt, { went = 0, swing = 9, hurt = 9, still = false }) {
    const { m } = this, s = swing + m.swing.at[START]; this.rest = went ? 0 : this.rest + dt; this.way += went * m.metres;
    
    if (s < m.swing.all && (swing < .42 || !went)) { this.clip = 'swing'; this.t = s; }
    else if (hurt >= 0 && hurt < m.hurt.all) { this.clip = 'hurt'; this.t = hurt; }
    else if (this.rest < .09) { this.clip = 'walk'; this.t = ((this.way % m.walk.all) + m.walk.all) % m.walk.all; }
    else if (this.clip !== 'idle') { this.clip = 'idle'; this.t = 0; }
    else if (!still) this.t = (this.t + dt) % m.idle.all;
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
