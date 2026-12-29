
import { Beast } from './beast.js';
import { Cog, Eye, Flame, Moon, Rib, Sun, Wing } from './seven.js';


class Wave extends Beast {
  constructor(o) { super(o); this.stays = 2.8; }
  way(x) { return this.state === 'open' ? { do: 'strike', x: this.jaw[0], y: this.jaw[1] } : this.state === 'tell' || this.state === 'blow' ? { do: 'go', x: Math.min(this.safe[1] - 30, Math.max(this.safe[0] + 30, x)) } : { do: 'free' }; }
  
  get front() { const f = this.t / 1.5; return this.part ? -120 + 1460 * f : 1340 - 1460 * f; }
  act(x) {
    if (this.state === 'tell' && this.t > this.tell) { this.to('blow'); this.met = false; }
    else if (this.state === 'blow') {
      if (!this.met && (this.part ? this.front > x : this.front < x)) { this.met = true; return this.falls(x < this.safe[0] - this.pad || x > this.safe[1] + this.pad); }
      if (this.t > 1.5) { if (this.turn && !this.part) { this.part = 1; this.to('tell'); } else { this.to('open'); return 'open'; } }
    } else if (this.state === 'open' && this.t > this.opens) this.to('rest');
    return null;
  }
}


class Tree extends Beast {
  constructor(o) { super(o); this.stays = 2.5; this.from = .9; this.hands = [430, 600]; }
  way(x) {
    if (this.state === 'open') { const n = this.hands.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); return { do: 'strike', x: n, y: 640 }; }
    if (this.state !== 'tell' || this.t < this.from) return { do: 'free' };
    const r = this.ring, [lo, hi] = this.walk, left = r - 150, right = r + 150; return { do: 'go', x: right > hi || (x < r && left >= lo) ? left : right };
  }
  act(x) {
    if (this.state === 'tell') {
      if (this.t < this.from) { this.ring = x; if (this.turn) this.hands[this.part] = x; else this.hands = [x - 30, x + 30]; }
      if (this.t > this.tell) this.to('fall');
    } else if (this.state === 'fall' && this.t > .15) { this.to('blow'); return this.falls(Math.abs(x - this.ring) < 100 - this.spare(200)); }
    else if (this.state === 'blow' && this.t > .35) { if (this.turn && !this.part) { this.part = 1; this.to('tell'); } else { this.to('open'); return 'open'; } }
    else if (this.state === 'open' && this.t > this.opens) this.to('rest');
    return null;
  }
}


class Web extends Beast {
  constructor(o) { super(o); this.stays = 2.5; this.fallen = null; this.at = this.spot; }
  starts() { this.fallen = null; this.caught = false; this.at = this.spot; }
  way() { return this.state === 'open' ? { do: 'strike', x: this.at, y: 650 } : this.state === 'tell' || this.state === 'listen' ? { do: 'still' } : { do: 'free' }; }
  swing(x) { if (this.state === 'listen' && this.t > this.patience) this.caught = true; return super.swing(x); }
  act(x, moves, dt) {
    if (this.state === 'tell' && this.t > this.tell) { this.to('listen'); if (this.turn) this.fallen = this.at = x + 100 > this.walk[1] ? x - 100 : x + 100; }
    else if (this.state === 'listen') { if (this.risks(moves, dt)) this.caught = true; if (this.caught) this.at = x; if (this.caught || this.t > 2) this.to('stab'); }     
    else if (this.state === 'stab' && this.t > .3) { this.to(this.caught ? 'blow' : 'open'); return this.caught ? this.falls(true) : (this.falls(false), 'open'); }
    else if ((this.state === 'blow' && this.t > .7) || (this.state === 'open' && this.t > this.opens)) this.to('rest');
    return null;
  }
}

const ACTS = { wave: Wave, tree: Tree, web: Web, eye: Eye, cog: Cog, flame: Flame, moon: Moon, rib: Rib, wing: Wing, sun: Sun };
export function actOf(nation, o) { const a = new (ACTS[nation] || Beast)(o); for (const n of ['safe', 'jaw', 'spot']) if (o?.[n]) a[n] = o[n]; if (nation === 'web') a.at = a.spot; return a; }
