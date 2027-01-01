



import { sec, FIELD_W, FIELD_H, BEACON_R, CHASSIS } from './data.js';
import { alive, harm, dist } from './battle.js';

const pair = (x, y) => [{ x, y, side: -1 }, { x: FIELD_W - x, y: FIELD_H - y, side: -1 }];

const five = (home, [a, b]) => [{ x: home, y: 520000, side: 0 }, a, { x: 210000, y: 320000, side: -1 }, b, { x: FIELD_W - home, y: 120000, side: 1 }];


export const FIELDS = [
  { id: 'avenue', name: 'Drowned Avenue', danger: 'shells', beacons: five(210000, pair(90000, 350000)), water: 3, cover: 58,
    first: sec(45), every: sec(38), warn: sec(6), r: 21000, percent: 34 },
  { id: 'kelp', name: 'Kelp Forest', danger: 'hides', beacons: five(150000, pair(70000, 280000)), water: 2, cover: 40, beds: 7, seenAt: 34000 },
  { id: 'vents', name: 'Burning Cracks', danger: 'vents', beacons: five(290000, pair(70000, 320000)), water: 3, cover: 50,
    first: sec(25), every: sec(11), warn: sec(5), r: 17000, percent: 30, mouths: 7 },
  { id: 'salt', name: 'Salt Flats', danger: 'dust', beacons: five(210000, pair(110000, 250000)), water: 1, cover: 20,
    first: sec(50), every: sec(60), warn: sec(6), lasts: sec(20), reach: 50 },
  { id: 'hulls', name: 'Ship Graveyard', danger: 'surge', beacons: five(120000, pair(330000, 420000)), water: 2, cover: 44,
    first: sec(55), every: sec(62), warn: sec(8), pace: 1700, percent: 24, push: 11000 },
  { id: 'storm', name: 'Lightning Ridge', danger: 'lightning', beacons: five(210000, pair(60000, 410000)), water: 2, cover: 62,
    first: sec(20), every: sec(7), warn: sec(4), r: 11000, percent: 26 },
];

export const DANGERS = {
  shells: 'Two great guns shell the busiest beacon.', hides: 'Machines in the kelp are hard to see.', vents: 'Fire breaks out of the ground.',
  dust: 'A salt storm halves the range of every gun.', surge: 'The sea breaks in from the side.', lightning: 'Lightning strikes, most often at aircraft.',
};
export const fieldOf = (id) => FIELDS.find((f) => f.id === id) || null;

const near = (ax, ay, bx, by, r) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= r * r;
const within = (v, most) => Math.max(6000, Math.min(most - 6000, v));


export function openField(b, f) {
  const d = { next: f.first ?? 0, turn: 0, strikes: [], places: [], from: 0, until: 0, wave: null };
  
  const want = f.beds || f.mouths || 0;
  for (let tries = 0; tries < 500 && d.places.length < want * 2; tries += 1) {
    const r = f.beds ? b.rng.range(17000, 27000) : f.r;
    const p = { x: b.rng.range(30000, FIELD_W - 30000), y: b.rng.range(140000, FIELD_H / 2 - 8000), r };
    const q = { x: FIELD_W - p.x, y: FIELD_H - p.y, r };
    const clear = (o) => b.deep.every((k) => !near(o.x, o.y, k.x, k.y, k.r + Math.trunc(r / 2))) && d.places.every((k) => !near(o.x, o.y, k.x, k.y, k.r + r + 9000))
      && b.beacons.every((k) => !near(o.x, o.y, k.x, k.y, BEACON_R - 6000)) && (f.beds || b.rocks.every((k) => !near(o.x, o.y, k.x, k.y, k.r + 4000)));
    if (clear(p) && clear(q) && !near(p.x, p.y, q.x, q.y, 2 * r + 9000)) d.places.push(p, q);
  }
  return d;
}


export const sightOf = (b) => (b.place?.reach && b.tick >= b.danger.from && b.tick < b.danger.until ? b.place.reach : 100);

const say = (b, what, more = {}) => b.events.push({ kind: 'danger', what, ...more });


function aim(b, f, x, y, field) {
  const s = { x: within(x, FIELD_W), y: within(y, FIELD_H), r: f.r, at: b.tick + f.warn };
  b.danger.strikes.push(s);
  say(b, f.danger, { x: s.x, y: s.y });
  const all = f.danger === 'lightning';
  for (const u of field) {
    if (b.commanders[u.cmd].isPlayer || u.order === 'back' || u.until > b.tick || !near(u.x, u.y, s.x, s.y, f.r) || (!all && CHASSIS[u.chassis].flies) || !b.rng.chance(65)) continue;
    const d = dist(u.x, u.y, s.x, s.y); const out = f.r + 7000;
    u.dodge = s.at + 6;
    u.stepX = within(d ? s.x + Math.trunc(((u.x - s.x) * out) / d) : s.x + out, FIELD_W);
    u.stepY = within(d ? s.y + Math.trunc(((u.y - s.y) * out) / d) : s.y, FIELD_H);
  }
}

const STARTS = {
  
  shells(b, f, field) {
    let best = b.beacons[2]; let most = 0;
    for (const k of b.beacons) {
      const n = field.filter((u) => !CHASSIS[u.chassis].flies && near(u.x, u.y, k.x, k.y, BEACON_R + 8000)).length;
      if (n > most) { most = n; best = k; }
    }
    aim(b, f, best.x + b.rng.range(-5000, 5000), best.y + b.rng.range(-5000, 5000), field);
  },
  
  vents(b, f, field) {
    const { places, turn } = b.danger; const pairs = places.length / 2; if (!pairs) return;
    const i = turn % pairs;
    for (const p of [places[i * 2], places[i * 2 + 1]]) aim(b, f, p.x, p.y, field);
  },
  
  lightning(b, f, field) {
    const { turn } = b.danger; const mine = field.filter((u) => u.side === turn % 2); const up = mine.filter((u) => CHASSIS[u.chassis].flies);
    const on = up.length && Math.trunc(turn / 2) % 3 < 2 ? up : mine;
    if (on.length) { const u = on[b.rng.below(on.length)]; aim(b, f, u.x + b.rng.range(-3000, 3000), u.y + b.rng.range(-3000, 3000), field); }
  },
  dust(b, f) { b.danger.from = b.tick + f.warn; b.danger.until = b.danger.from + f.lasts; say(b, 'dust'); },
  surge(b, f) { const dir = b.danger.turn % 2 ? -1 : 1; b.danger.wave = { dir, at: b.tick + f.warn, hit: [] }; say(b, 'surge', { x: dir > 0 ? 0 : FIELD_W, y: FIELD_H / 2 }); },
};


export function waveAt(b) {
  const w = b.danger?.wave; if (!w || b.tick < w.at) return null;
  const far = (b.tick - w.at) * b.place.pace; return w.dir > 0 ? far : FIELD_W - far;
}

export const lee = (b, u, dir) => b.rocks.some((k) => { const behind = (u.x - k.x) * dir; return behind > 0 && behind < k.r + 17000 && Math.abs(u.y - k.y) < k.r + 3000; });

function rollOn(b, f, field) {
  const w = b.danger.wave; if (!w || b.tick < w.at) return;
  const x = waveAt(b); const was = x - w.dir * f.pace;
  if (b.tick === w.at) b.events.push({ kind: 'strike', what: 'surge', x: w.dir > 0 ? 0 : FIELD_W, y: FIELD_H / 2, r: 0 });
  for (const u of field) {
    if (CHASSIS[u.chassis].flies || (u.x - was) * w.dir < 0 || (u.x - x) * w.dir >= 0 || lee(b, u, w.dir) || w.hit.includes(u.id)) continue;
    w.hit.push(u.id); 
    u.x = within(u.x + w.dir * f.push, FIELD_W); 
    harm(b, u, f.percent, 500);
  }
  if (x < 0 || x > FIELD_W) b.danger.wave = null;
}


export function runField(b, field) {
  const f = b.place; if (!f) return;
  const d = b.danger;
  if (f.danger === 'hides') { 
    if (b.tick % 4) return;
    for (const u of field) {
      u.hid = !CHASSIS[u.chassis].flies && u.mark <= b.tick && d.places.some((p) => near(u.x, u.y, p.x, p.y, p.r))
        && !field.some((e) => e.side !== u.side && near(e.x, e.y, u.x, u.y, f.seenAt));
    }
    return;
  }
  if (b.tick >= d.next) { d.next = b.tick + f.every; STARTS[f.danger](b, f, field); d.turn += 1; }
  if (f.danger === 'surge') rollOn(b, f, field);
  for (const s of d.strikes) {
    if (s.at !== b.tick) continue;
    b.events.push({ kind: 'strike', what: f.danger, x: s.x, y: s.y, r: s.r });
    for (const u of field) if (alive(u) && near(u.x, u.y, s.x, s.y, s.r) && (f.danger === 'lightning' || !CHASSIS[u.chassis].flies)) harm(b, u, f.percent, 400);
  }
  d.strikes = d.strikes.filter((s) => s.at > b.tick);
}
