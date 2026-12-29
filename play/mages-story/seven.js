
import { Beast, TELL } from './beast.js';
const near = (list, x) => list.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);

const beside = (at, x, off, [lo, hi]) => { const l = at - off, r = at + off; return r > hi || (x < at && l >= lo) ? l : r; };


const under = (b, x) => { const [lo, hi] = b.strip, p = b.spare(hi - lo); return x > lo + p && x < hi - p; };


export class Eye extends Beast {
  constructor(o) { super(o); this.stays = 3; this.stones = [300, 520, 740]; this.tears = [430, 600, 820]; this.shade = 65; this.cobra = 170; this.down = []; this.used = null; }
  get stand() { return this.stones.filter((_, i) => !this.down.includes(i)); }
  
  hides(x) { return this.stand.some(s => Math.abs(s - x) <= this.shade + this.spare(90)); }
  
  shaded(x) { return this.hides(x) || x <= this.cobra + this.spare(90); }
  
  get front() { return 1300 - 1000 * this.t; }
  way(x) {
    if (this.state === 'open') return { do: 'strike', x: this.tear, y: 690 };
    const s = near(this.stand, x); if (this.state === 'tell' || this.state === 'look' || (this.state === 'rest' && Math.abs(s - x) > 200)) return { do: 'go', x: s };
    return { do: 'free' };
  }
  act(x, moves, dt) {
    if (this.state === 'tell' && this.t > this.tell) { this.to('look'); this.met = false; }
    else if (this.state === 'look') {
      if (this.t > 2.5) { const s = near(this.stand, x), far = x <= this.cobra + this.spare(90) && !this.hides(x); this.used = this.hides(x) && !this.slip ? this.stones.indexOf(s) : null; this.tear = this.tears[far ? 1 : this.stones.indexOf(s)]; this.to('open'); return 'open'; }
      if (!this.met && this.risks(this.front < x && !this.shaded(x), dt)) { this.met = true; return this.falls(true); }
    } else if (this.state === 'open' && this.t > this.opens) this.to('rest');
    return null;
  }
  wound() { if (!this.slip && this.used !== null && this.life > 1 && (this.hard || this.life === 2)) this.down.push(this.used); this.used = null; super.wound(); }      
}


export class Cog extends Beast {
  constructor(o) { super({ ...o, reach: 130 }); this.stays = 2.6; this.at = 560; this.strip = [400, 700]; this.pipes = [430, 640]; }
  get count() { return this.hard ? [0, 3, 2, 3][this.life] || 3 : this.life === 1 ? 2 : 3; }
  get pause() { return this.count * 2 + .6; }                                     
  
  get beat() { const t = this.state === 'rest' ? (this.awake ? this.t : this.idle) - .6 : 9; return t < 0 ? 9 : t % 2; }
  get clear() { return this.state === 'blow' || (this.state === 'open' && this.t > this.opens - TELL); }
  way(x) {
    if (this.state === 'open') return { do: 'strike', x: this.at, y: 520 };
    return this.state === 'rest' && Math.abs(x - this.at) > 230 ? { do: 'go', x: x < this.at ? 370 : 740 } : { do: 'free' };
  }
  calm(x) { const b = this.beat; if (b < (this.was ?? 9) && this.pipes.some(p => Math.abs(p - x) < 45)) { this.was = b; return 'push'; } this.was = b; return null; }
  starts() { this.to('open'); return 'open'; }
  act(x) {
    if (this.state === 'open' && this.t > this.opens) { this.to('blow'); return this.falls(under(this, x)); }
    if (this.state === 'blow' && this.t > .7) this.to('rest');
    return null;
  }
}


export class Flame extends Beast {
  constructor(o) { super({ ...o, rest: 3.5 }); this.stays = 3; this.from = .9; this.stones = [300, 560, 820]; this.aim = 560; }
  get ready() { return this.stones[(this.hard ? [0, 0, 2, 0] : [1, 2, 0, 1])[this.life]]; }
  way(x) {
    if (this.state === 'open') return { do: 'strike', x: this.aim, y: 560 };
    if (this.state === 'rest' || (this.state === 'tell' && this.t < this.from)) return Math.abs(this.ready - x) > 60 ? { do: 'go', x: this.ready } : { do: 'free' };
    return this.state === 'tell' ? { do: 'go', x: beside(this.aim, x, 150, this.walk) } : { do: 'free' };
  }
  
  guide(x) { const w = this.way(x); return w.do !== 'go' || (this.state === 'rest' ? this.help < 2 || this.t < 1.6 : this.help < 2) ? w : { do: 'free' }; }
  act(x) {
    if (this.state === 'tell') { if (this.t < this.from) this.aim = x; if (this.t > this.tell) { this.to('fall'); } }
    else if (this.state === 'fall' && this.t > .15) { const soot = Math.abs(this.aim - this.ready) <= 120, e = this.falls(Math.abs(x - this.aim) < 100 - this.spare(200)); this.to(soot ? 'open' : 'blow'); return soot && e === 'blow' ? 'open' : e; }
    else if ((this.state === 'open' && this.t > this.opens) || (this.state === 'blow' && this.t > .7)) this.to('rest');
    return null;
  }
}


export class Moon extends Beast {
  constructor(o) { super({ ...o, reach: 90 }); this.from = .9; this.owls = [410, 600, 790]; this.round = o?.seed ?? Math.floor(Math.random() * 6); this.true = 0; this.aim = 600; }
  starts() { this.true = [2, 0, 1, 0, 2, 1][this.round++ % 6]; this.to('hang'); this.still = this.turn ? 2 : 0; }
  get flat() { return this.state === 'hang' && this.t >= this.still; }
  get clear() { return this.state === 'tell' || this.state === 'blow'; }
  way(x) {
    if (this.flat) return { do: 'strike', x: this.owls[this.true], y: 560 };
    return this.state === 'tell' && this.t >= this.from ? { do: 'go', x: beside(this.aim, x, 130, this.walk) } : { do: 'free' };
  }
  
  guide(x) { const w = this.way(x); if (w.do !== 'strike') return this.help > 1 ? { do: 'free' } : w; return this.reaches(x) ? w : this.help > 1 ? { do: 'free' } : { do: 'dip', x: this.help ? 600 : w.x, wide: this.help ? 190 : 40 }; }
  swing(x) {
    if (this.reaches(x)) return super.swing(x);
    if (this.flat && this.owls.some(o => Math.abs(o - x) <= this.reach)) { this.aim = x; this.to('tell'); }
    return 'dull';
  }
  act(x) {
    if (this.state === 'hang' && this.t > 6 + this.still) { this.aim = x; this.to('tell'); }
    else if (this.state === 'tell') { if (this.t < this.from) this.aim = x; if (this.t > this.tell) { this.to('blow'); return this.falls(Math.abs(x - this.aim) < 95 - this.spare(190)); } }
    else if (this.state === 'blow' && this.t > .7) this.to('rest');
    return null;
  }
}


export class Rib extends Beast {
  constructor(o) { super(o); this.stays = 2.5; this.mast = 400; this.strip = [480, 640]; this.waits = [700, 860, 1040]; this.home = []; this.with = null; this.comp = null; }
  get pause() { return this.turn ? 3.3 : 5.3; }
  
  get next() { let n = null; this.waits.forEach((w, i) => { if (w !== null && (n === null || w < this.waits[n])) n = i; }); return n; }
  way(x) {
    if (this.state === 'open') return { do: 'strike', x: this.mast, y: 600 };
    if (this.state === 'gone' || this.state === 'hurt') return { do: 'free' };
    const to = this.with === null ? this.waits[this.next] : this.mast, [a, b] = this.strip, inside = x > a - 15 && x < b + 15, crosses = Math.min(x, to) < b && Math.max(x, to) > a;
    if (this.state !== 'rest' && (inside || crosses)) return { do: 'go', x: x < (a + b) / 2 ? Math.min(x, a - 30) : Math.max(x, b + 30) };
    return { do: 'go', x: to };
  }
  
  guide(x) { const w = this.way(x); return w.do === 'strike' ? w : { do: 'each', at: this.waits.filter((w, i) => w !== null && i !== this.with) }; }
  walks(dt, x) {
    if (this.with === null) { const n = this.waits.findIndex(w => w !== null && Math.abs(w - x) < 40); if (n >= 0) { this.with = n; this.comp = this.waits[n]; } }
    else if (Math.abs(this.comp - x) > 55) this.comp += Math.sign(x - this.comp) * Math.min(260 * dt, Math.abs(x - this.comp) - 55);
  }
  tick(dt, x, moves) { if (this.state !== 'gone' && this.state !== 'hurt') this.walks(dt, x); return super.tick(dt, x, moves); }
  arrives(x) { if (this.with === null || x > this.mast + 40 || x < this.mast - 60) return null; this.to('open'); return 'open'; }
  calm(x) { return this.t > .5 ? this.arrives(x) : null; }
  act(x) {
    if (this.state === 'open') { if (this.t > this.opens) this.to('rest'); return null; }
    if (this.state === 'tell') { if (this.t > this.tell) { this.to('blow'); const e = this.falls(under(this, x)); if (e === 'bite' && this.with !== null) { this.waits[this.with] = this.comp; this.with = null; } return e; } return this.arrives(x); }
    if (this.state === 'blow' && this.t > .7) this.to('rest');
    return null;
  }
  wound() { if (this.with !== null) { this.home.push(this.with); this.waits[this.with] = null; this.with = null; } super.wound(); }
}


export class Wing extends Beast {
  constructor(o) { super(o); this.hx = 250; this.wide = 130; this.out = 0; this.dir = 1; this.legs = null; }
  get pause() { return .4; }
  get clear() { return this.out > .15; }
  lit(x) { return Math.abs(x - this.hx) <= this.wide + this.pad; }
  
  plan() { const n = this.life === 3 ? 320 : 480, d = this.hx + n > 1080 || (this.hx > 700 && this.hx - n > 120) ? -1 : 1; return this.turn ? [this.hx + d * 240, this.hx] : [this.hx + d * n]; }
  starts() { this.legs = this.plan(); this.dir = Math.sign(this.legs[0] - this.hx); }
  way() { return this.state === 'gone' || this.state === 'hurt' ? { do: 'free' } : { do: 'go', x: this.hx }; }
  guide() { return this.state === 'gone' ? { do: 'free' } : { do: 'lead', x: this.hx, dir: this.dir }; }
  reaches() { return false; }
  
  swing() { if (this.state === 'tell' || this.state === 'lead') { const to = this.legs[0]; this.hx = this.dir > 0 ? Math.min(to, this.hx + 200) : Math.max(to, this.hx - 200); } return 'dull'; }
  act(x, moves, dt) {
    let e = null; if (this.lit(x)) { this.out = 0; this.found = true; } else if (this.found) this.out += dt;                   
    if (this.out > 3 + this.longer) { this.out = .2; e = this.falls(true); }
    if (this.state === 'tell' && this.t > this.tell) this.to('lead');
    else if (this.state === 'lead') {
      const to = this.legs[0], s = 160 * dt; if (Math.abs(to - this.hx) > s) this.hx += this.dir * s;
      else { this.hx = to; if (this.legs.length > 1) { this.legs.shift(); this.dir = -this.dir; this.part = 1; this.to('tell'); } else if (this.lit(x)) { this.wound(); return 'hit'; } }      
    }
    return e;
  }
}


export class Sun extends Beast {
  constructor(o) { super({ ...o, reach: 100 }); this.stays = 3; this.faces = [320, 560, 800]; this.high = [590, 565, 535]; this.wide = 100; this.moved = true; }
  get turned() { return 3 - this.life; }
  get holds() { return this.turn && this.turned > 0 && !this.moved; }
  get dark() { return this.faces[Math.min(2, this.turned) - (this.holds ? 1 : 0)]; }
  starts() { this.moved = !this.turn; }
  way(x) {
    if (this.state === 'open') return { do: 'strike', x: this.dark, y: this.high[this.turned] };
    return this.state === 'tell' || this.state === 'hold' || (this.state === 'rest' && Math.abs(x - this.dark) > 200) ? { do: 'go', x: this.dark } : { do: 'free' };
  }
  act(x, moves, dt) {
    const lit = Math.abs(x - this.dark) > this.wide + this.pad;
    if (this.state === 'tell' && this.t > this.tell) { this.met = false; this.to(this.holds ? 'hold' : 'open'); return this.state === 'open' ? 'open' : null; }
    if (this.state === 'hold' || this.state === 'open') {
      if (this.t > this.opens) { if (this.state === 'hold') { this.moved = true; this.part = 1; this.to('tell'); } else this.to('rest'); return null; }
      if (!this.met && this.risks(lit, dt)) { this.met = true; return this.falls(true); }
    }
    return null;
  }
}
