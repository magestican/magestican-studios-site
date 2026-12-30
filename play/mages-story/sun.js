
import { Place, clamp, near } from './place.js';
const FLOOR = 740;



export const STAIR = {
  step: 80, rise: 22, far: 700, end: 3740,
  parts: [
    { from: 0, pile: 530, faces: [300, 760], letters: [[760], [300]], gate: 980 },
    { from: 1060, pile: 1580, faces: [1220, 1460, 1700, 1940], letters: [[1220], [1940], [1460]], gate: 2190 },
    { from: 2240, pile: 2870, faces: [2420, 2640, 2990, 3210, 3430].map(x => x - 40), letters: [[2380, 3170], [3390, 2600]], gate: 3640 },
  ],
};

export const foot = x => { const n = Math.floor(x / STAIR.step), u = clamp((x / STAIR.step - n - .67) / .33); return FLOOR - STAIR.rise * clamp(n + u * u * (3 - 2 * u), 0, STAIR.end / STAIR.step); };
export class Letters extends Place {
  static asks = 'nearing'; static says = ['letter-in', 'letter-one', 'letter-two', 'letter-thanks', 'letter-pair', 'letter-out', 'letter-hit'];
  constructor(words) { super('sun-stair', words, { end: STAIR.end, tells: [[STAIR.parts[1].from, 'letter-two'], [STAIR.parts[2].from, 'letter-pair']] }); this.read = new Set(); this.enter(0); this.talk.say('letter-in'); }
  enter(n) { this.part = n; this.n = 0; this.hands = []; }
  get now() { return STAIR.parts[this.part]; }
  get hi() { return this.now ? this.now.gate - 60 : STAIR.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.part; }
  get round() { return this.part; }
  
  bright(own, x) { return clamp(1 - Math.abs(x - own) / STAIR.far, .04) ** 1.3; }
  
  use(x) {
    const p = this.now; if (!p || this.talk.now) return false; if (!this.hands.length) { if (!near(x, p.pile)) return false; this.hands = [...p.letters[this.n]]; this.took = this.age; this.heard.push('step'); return true; }
    const f = p.faces.filter(f => near(x, f)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; if (f === undefined) return false; if (!this.hands.includes(f)) { this.no('letter-hit'); return true; }
    this.hands = this.hands.filter(h => h !== f); this.read.add(f); this.last = { x: f, at: this.age }; this.slips = 0; this.heard.push('light'); if (this.hands.length === 1 && this.n === p.letters.length - 1) this.read.add(this.hands.pop());      
    if (this.hands.length) return true; if (++this.n < p.letters.length) { if (this.part) { this.hands = [...p.letters[this.n]]; this.took = this.age; } return true; }      
    this.talk.say(['letter-one', 'letter-thanks', 'letter-out'][this.part], { now: true }); this.heard.push('gate'); this.enter(this.part + 1); return true;
  }
  way(x) { const p = this.now; if (!p) return { do: 'go', x: STAIR.end }; if (x < p.from) return { do: 'go', x: p.from + 60 }; const to = this.hands.length ? this.hands.slice().sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] : p.pile; return !this.talk.now ? { do: 'hand', x: to } : near(x, to, 20) ? { do: 'still' } : { do: 'go', x: to }; }
}



const row = (wish, from, names) => ({ wish, from, gate: from + 330 + WIDE * names.length, things: names.map((n, i) => ({ x: from + 270 + WIDE * i, name: n.replace('*', ''), alone: n[0] === '*' })) }), WIDE = 190;
const ROWS = [
  [0, ['oak', 'fir', '*bioh', 'birch']], [0, ['fir', 'willow', 'oak', 'birch', '*bioh', 'fir']],
  [1, ['posed', 'giant', '*dancer', 'goblin', 'posed']], [1, ['goblin', 'lamp', 'posed', 'giant', '*dancer', 'mechano']],
  [2, ['fighter', 'giant', 'fighter', '*walker', 'mechano']], [2, ['goblin', 'fighter', 'lamp', '*walker', 'giant', 'fighter']],
];
export const WISH = { sways: 34, rows: ROWS.reduce((l, [w, names]) => [...l, row(w, l.length ? l.at(-1).gate + 40 : 0, names)], []) };
WISH.end = WISH.rows.at(-1).gate + 260;
export class Wishes extends Place {
  static asks = 'absence'; static says = ['wish-in', 'wish-wood', 'wish-flag', 'wish-still', 'wish-war', 'wish-end', 'wish-hit'];
  constructor(words) { super('sun-wishes', words, { end: WISH.end, tells: [[WISH.rows[2].from, 'wish-flag'], [WISH.rows[4].from, 'wish-war']] }); this.n = 0; this.found = []; this.talk.say('wish-in'); }
  get now() { return WISH.rows[this.n]; }
  get hi() { return this.now ? this.now.gate - 60 : WISH.end; } set hi(v) {}
  get open() { return !this.now; }
  get help() { return this.now?.wish ?? 0; }
  get round() { return this.n; }
  
  at(i, r = this.now) { return r.things[i].x + (r.wish === 2 ? WISH.sways * Math.sin(this.age * .9 + i * 1.7) : 0); }
  
  use(x) {
    if (!this.now || this.talk.now) return false; const [d, i] = this.now.things.map((_, i) => [Math.abs(this.at(i) - x), i]).sort((a, b) => a[0] - b[0])[0]; if (d > 90) return false; if (!this.now.things[i].alone) { this.no('wish-hit'); return true; }
    this.found.push({ x: this.at(i), name: this.now.things[i].name, at: this.age }); this.slips = 0; this.heard.push('light'); this.n++; const say = { 2: 'wish-wood', 4: 'wish-still', 6: 'wish-end' }[this.n]; if (say) this.talk.say(say, { now: true }); this.heard.push('gate'); return true;
  }
  way(x) { const r = this.now; if (!r) return { do: 'go', x: WISH.end }; if (x < r.from) return { do: 'go', x: r.from + 60 }; const to = this.at(r.things.findIndex(t => t.alone)); return !this.talk.now ? { do: 'hand', x: to } : near(x, to, 20) ? { do: 'still' } : { do: 'go', x: to }; }
}
export const ORDER = ['sun-stair', 'sun-wishes', 'light'];
export const ROOMS = { 'sun-stair': Letters, 'sun-wishes': Wishes };
