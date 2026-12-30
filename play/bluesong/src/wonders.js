


const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const P = { white: [.87, .96, 1], cyan: [.31, .86, 1], teal: [.39, 1, .85], blue: [.35, .55, 1], violet: [.65, .51, 1], pink: [1, .56, .82], rose: [1, .74, .86] };
export const TINT = { shell: P.rose, bud: P.teal, flower: P.pink, jar: P.violet, drawing: P.cyan, snow: P.white, spiral: P.blue };


export const SHAPES = {
  
  shell(put, k, t) {
    const lift = 20 + 62 * k + 3 * Math.sin(t * 1.1) * k;
    for (let r = -5; r <= 5; r++) { const a = r / 5 * 1.25, edge = r % 2 ? .93 : 1; for (let i = 0; i < 13; i++) { const u = (i + 1) / 13 * edge, x = Math.sin(a) * 66 * u; put(x, -8 - 13 * Math.cos(a) * u, 2.3, i > 10 ? P.white : P.rose, .8); put(x, -4 + Math.cos(a) * lift * u, 2.3, i > 10 ? P.white : r % 2 ? P.rose : P.violet, .95); } }
    for (let i = 0; i < 40; i++) { const a = -1.25 + i / 39 * 2.5, w = 1 - .04 * Math.abs(Math.sin(a * 10)); put(Math.sin(a) * 68 * w, -4 + Math.cos(a) * lift * w, 2.2, P.white, .9); }
    put(0, 8 + 10 * k, 60 + 50 * k, P.rose, .1 + .3 * k);
  },
  
  bud(put, k, t) {
    for (let j = 0; j < 7; j++) { const w = -1 + j / 3; for (let i = 0; i < 20; i++) { const u = i / 19, belly = Math.sin(Math.PI * Math.min(1, u * 1.02)) * 26, out = belly * (1 - .35 * k) + 74 * k * u ** 1.7, sway = 5 * Math.sin(t * .9 + u * 2) * u; put(w * out + sway, -46 + u * (96 - 30 * k * w * w), 2.4, i > 16 ? P.white : j % 2 ? P.teal : P.cyan, .9); } }
    for (let i = 0; i < 12 * k; i++) put(Math.sin(i * 2.4) * 16, -8 + i * 5 + 3 * Math.sin(t + i), 3.4, P.white, k); put(0, 0, 70 + 70 * k, P.teal, .12 + .28 * k);
  },
  
  flower(put, k, t) {
    for (let j = 0; j < 13; j++) { const a = (j - 6) / 6, long = mix(26, 86 - 14 * a * a, k); for (let i = 0; i < 16; i++) { const u = i / 15, s = Math.sin(t * 1.2 + j * .7 + u * 2.6) * 9 * u * k; put(a * (15 + 62 * k * u ** 1.2) + s, 4 + long * u * (1 - .28 * k * a * a), 2.3 + (i > 13 ? 1.8 * k : 0), i > 13 ? P.white : j % 3 ? P.pink : P.violet, .9); } }
    for (let i = 0; i < 40; i++) { const u = i / 40, x = Math.sin(i * 7.1); put(x * (19 - 5 * u), -26 + 32 * u, 2.2, P.violet, .8); } put(0, 20 + 20 * k, 64 + 70 * k, P.pink, .12 + .26 * k);
  },
  
  jar(put, k, t) {
    const wide = (u) => (u < .74 ? 13 + 31 * Math.sin(Math.PI * (u / .74) ** .8 * .93) : u < .9 ? 13 : 13 + 90 * (u - .9));
    for (let i = 0; i < 34; i++) { const u = i / 33; for (const s of [-1, 1]) put(s * wide(u), -30 + u * 92, 2.5, i % 5 ? P.violet : P.white, .95); }
    for (const u of [.2, .42, .62, 1]) for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; put(Math.cos(a) * wide(u), -30 + u * 92 + Math.sin(a) * 4, 1.9, u === 1 ? P.white : P.cyan, .8); }
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI; put(s * (14 + 19 * Math.sin(a)), 28 + 24 * i / 11, 2.1, P.violet, .9); }
    for (let i = 0; i < 70 * k; i++) { const u = (i / 70 + t * .06) % 1, a = u * 9 + t; put(Math.cos(a) * (8 + 32 * u), 64 + 120 * u, 2 + 1.6 * (1 - u), i % 3 ? P.cyan : P.white, k * Math.sin(Math.PI * u)); } put(0, 10, 90, P.violet, .12 + .2 * k);
  },
  
  drawing(put, k, t) {
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = (78 + 4 * Math.sin(i * 5.3)) * (1 + .3 * k); put(Math.cos(a) * r, Math.sin(a) * r, i % 4 ? 2.4 : 4, i % 4 ? P.cyan : P.white, .55 - .43 * k); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * .1 * k, r = 14 + 6 * i; put(Math.cos(a) * r, Math.sin(a) * r, 3, P.teal, .8 * (1 - k)); } put(0, 0, 120, P.cyan, .1 + .2 * k);
  },
  
  snow(put, k, t) {
    const R = mix(24, 84, k), turn = t * .12 * k; for (let j = 0; j < 6; j++) {
      const a = j / 6 * TAU + turn, c = Math.cos(a), s = Math.sin(a); for (let i = 1; i <= 17; i++) put(c * R * i / 17, s * R * i / 17, 2.4, i % 4 ? P.white : P.cyan, .95);
      for (const [at, long] of [[.42, .24], [.68, .3]]) for (const side of [-1, 1]) for (let i = 1; i <= 7; i++) { const b = a + side * 1.05, q = long * R * i / 7; put(c * R * at + Math.cos(b) * q, s * R * at + Math.sin(b) * q, 2.1, P.cyan, .3 + .65 * k); }
    }
    put(0, 0, 60 + 90 * k, P.cyan, .14 + .24 * k);
  },
  
  spiral(put, k, t) {
    const turn = t * .16 * k, last = mix(34, 80, k); for (let i = 0; i < 150; i++) { const u = i / 149, a = -u * TAU * 2.4 + turn, r = last * Math.exp((u - 1) * 2.7); put(Math.cos(a) * r, Math.sin(a) * r, 1.8 + 1.3 * u, i % 6 ? (i % 2 ? P.blue : P.violet) : P.white, .95); }
    for (let j = 0; j < 9; j++) { const u = .6 + j * .044, a = -u * TAU * 2.4 + turn, r = last * Math.exp((u - 1) * 2.7), in_ = r * Math.exp(-2.7 / 2.4); for (let i = 0; i < 7; i++) { const q = mix(in_, r, i / 6), b = a + .22 * Math.sin(i / 6 * Math.PI); put(Math.cos(b) * q, Math.sin(b) * q, 1.7, P.cyan, .3 + .6 * k); } }
    put(0, 0, 80 + 70 * k, P.blue, .14 + .24 * k);
  },
};


export function minnow(put, colour, beat) {
  for (let i = 0; i < 9; i++) { const u = i / 8, h = 6.5 * Math.sin(Math.PI * u ** .8), x = 15 - 25 * u; put(x, h, 2.3, colour, 1); put(x, -h, 2.3, colour, 1); put(x, h * .4 * (i % 2 ? 1 : -1), 2.1, i % 3 ? colour : P.white, .8); }
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) put(-10 - 3.4 * i, s * 2.9 * i + 2.4 * Math.sin(beat), 1.7, colour, .9); put(0, 0, 26, colour, .5); put(9, 1.5, 2.6, P.white, 1);
}


export function spread(list, room, turns = 3) {
  for (let turn = 0; turn < turns; turn++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]; let x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y); if (d >= room) continue; if (d < .01) { x = Math.cos(i * 2.4 + j); y = Math.sin(i * 2.4 + j); d = 1; }
    const by = (room - Math.min(d, room)) / 2 / d; a.x -= x * by; a.y -= y * by; b.x += x * by; b.y += y * by;
  }
}

export function hoop(put, high, t, go = 0) {
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 1 + .5 * go + .025 * Math.sin(t * 1.3 + i * 1.9), x = Math.cos(a) * 24 * r, y = Math.sin(a) * high * r; put(x, y, i % 5 ? 5 : 10, i % 3 ? P.cyan : P.white, (x < 0 ? .5 : .95) * (1 - go)); }
}
