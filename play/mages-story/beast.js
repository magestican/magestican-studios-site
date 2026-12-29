
export const TELL = 1.7;                       
export const WALK = 240;                       
export const HARD = [3, 6, 9, 11];             


export const KIND = { edge: 40, more: 20, most: 4, wait: .7, longer: .3, on: 600 };


export class Beast {
  constructor({ rest = 2.6, mouth = [370, 420], reach = 180, body = 100, walk = [60, mouth[0] + 20], hard = false, mercy = 0 } = {}) {
    Object.assign(this, { rest, mouth, reach, body, walk, hard, state: 'rest', t: 0, part: 0, life: 3, blows: 0, help: 0, awake: false, idle: 0, x: null, times: mercy, risk: 0 });
  }
  get turn() { return this.life === 1 || (this.hard && this.life === 2); }
  get clear() { return this.state !== 'rest' && this.state !== 'hurt'; }
  get pause() { return this.rest; }
  
  get pad() { return KIND.edge + KIND.more * Math.min(KIND.most, this.times); }
  get longer() { return KIND.longer * Math.min(KIND.most, this.times); }
  get patience() { return KIND.wait + this.longer; }
  
  spare(danger) { return Math.min(this.pad, danger / 4); }
  
  get tell() { return TELL + (this.from ? this.patience : this.longer); }
  
  get opens() { return this.stays + this.longer; }
  
  risks(bad, dt) { this.risk = bad ? this.risk + dt : Math.max(0, this.risk - 2 * dt); return this.risk >= this.patience; }
  to(state) { this.state = state; this.t = 0; this.risk = 0; }
  
  way() { return this.state === 'tell' ? { do: 'strike', x: this.mouth[0], y: this.mouth[1] } : { do: 'free' }; }
  
  guide(x) {
    const w = this.way(x); if (w.do === 'strike' || w.do === 'free') return w;
    const from = this.from || 0; return this.state !== 'tell' || this.t >= [from, (from + this.tell) / 2][this.help] ? (this.help > 1 ? { do: 'free' } : w) : { do: 'free' };
  }
  reaches(x) { const w = this.way(x); return w.do === 'strike' && Math.abs(w.x - x) <= this.reach; }
  
  tick(dt, x, moves) {
    this.x = x; this.idle += dt;
    if (!this.awake) { if (!moves && this.idle < 5) return null; this.awake = true; this.t = 0; }      
    this.t += dt;
    if (this.state === 'rest') { if (this.t > this.pause) { this.part = 0; this.slip = false; this.to('tell'); return this.starts?.(x) || null; } return this.calm?.(x) || null; }
    if (this.state === 'hurt') { if (this.t > 1) this.to('rest'); return null; }
    return this.state === 'gone' ? null : this.act(x, moves, dt);
  }
  
  falls(on) { const first = !this.blows++; if (!on || first) return 'blow'; this.times++; this.help = 0; this.slip = true; return 'bite'; }
  act(x) {
    if (this.state === 'tell' && this.t > this.tell) { this.to('blow'); return this.falls(x + this.body - this.spare(2 * this.body) > this.mouth[0]); }
    if (this.state === 'blow' && this.t > .7) this.to('rest');
    return null;
  }
  swing(x) { if (!this.reaches(x)) return 'dull'; this.wound(); return 'hit'; }
  wound() { this.life--; this.help = this.slip ? 0 : Math.min(2, this.help + 1); this.to(this.life ? 'hurt' : 'gone'); }
}
