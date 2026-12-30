



import {
  APEX_HANG_GRAVITY,
  APEX_HANG_SPEED,
  COYOTE_TIME,
  FALL_GRAVITY,
  GRAVITY,
  JUMP_BUFFER,
  JUMP_MIN_HOLD,
  JUMP_RELEASE_CUT,
  JUMP_VELOCITY,
  MAX_FALL,
  RUN_SPEED,
  STEP,
} from '../sim/constants.js';
import { groundAt, smooth, within } from './road.js';

const FLOAT_FALL = 2.1; 
const LIP_ASSIST = 1.3; 
const LOST_DEPTH = 7; 

const REACH = {
  sample: [1.3, 1.1],
  bug: [1.4, 1.4],
  bounce: [1.3, 2.0],
  bell: [1, 1.2],
  tack: [9, 0.5],
  kick: [1.2, 1.2],
  block: [1.2, 2.6],
};

const SWIMS = 0.5;


export const EARLY = { sample: 0.06, bug: 0.06, kick: 0.06 };


export const AHEAD = { sample: 0.6, bug: 0.6, kick: 0.6, bell: 0.3, tack: 0.35, block: 0.35 };

export const seenAt = (th) => th.x + (AHEAD[th.kind] ?? 0);


export function touches(th, feet) {
  const [under, over] = REACH[th.kind];
  const d = feet -  (th.y);
  return d >= -under && d <= over + (th.deep ? SWIMS : 0);
}


export const isHazard = (th) => th.kind === 'tack' || th.kind === 'block';

const CATCH = { depth: 2.5, beats: 2, height: 3 };


const TAP_GROWS = 0.8;
const SOONEST = Math.max(...Object.values(EARLY)) * RUN_SPEED;
const LAUNCH = { beats: 4, height: 6.5 };
const BOUNCE = { beats: 1, height: 1.0 };


export const DIVE = { down: 0.9, depth: 2.9, out: { beats: 1.9, height: 5 }, fills: 34 };

export const STONE = { ahead: 10, beats: 2, rolls: 8.5 };


export const stoneX = (beat, t0, t) => RUN_SPEED * t + STONE.ahead * smooth(0, STONE.beats * beat, t - t0);


export const placeOf = (th, t) => th.x + (th.t - t) * (th.charge ?? 0);


export function createRunSim(map, { easy = false } = {}) {
  const { beat } = map.clock;
  const tap = JUMP_MIN_HOLD + TAP_GROWS * Math.max(0, beat - 0.5);
  const hillLine = map.hill;
  const s = {
    t: 0,
    x: 0,
    y: hillLine(0),
    py: hillLine(0),
    vy: 0,
    grounded: true,
    floating: false,
    lost: false,
    
    diving: false,
    
    under: false,
    
    stone: -1,
    
    fills: map.fills.map(() => -1),
    
    light: 0,
    
    events: [],
    
    met: new Uint8Array(map.things.length),
    
    finds: map.finds.map((f) => ({ state: 0, met: new Uint8Array(f.things.length) })),
    
    found: () => map.finds.flatMap((f, i) => (s.finds[i].state === 1 ? [f.id] : [])),
    step,
    seek,
    count,
  };
  let next = 0; 
  let held = false;
  let buffer = 0;
  let coyote = COYOTE_TIME;
  let rise = -1; 
  
  let arc = null;
  
  let dig = null;

  
  function floorAt( x,  t) {
    const i = map.fills.findIndex((f) => x > f.x0 && x < f.x1);
    return i >= 0 && s.fills[i] < 0 ? null : groundAt(map, x, t);
  }

  
  function throwUp( beats,  height,  y1) {
    const T = beats * beat;
    const g = (8 * height) / (T * T);
    s.vy = (y1 - s.y) / T + (g * T) / 2;
    arc = { g, until: s.t + T };
    s.grounded = false;
    s.floating = false;
    rise = -1;
  }

  
  function floorAfter( beats) {
    const t = s.t + beats * beat;
    const x = RUN_SPEED * t;
    return floorAt(x + 0.1, t) ?? hillLine(x) + 0.7;
  }

  
  function hang(th) {
    th.air = !s.grounded;
    if (s.under && !isHazard(th)) th.deep = true;
    th.y = isHazard(th) ? (groundAt(map, th.x, th.t) ?? s.y) : s.y;
  }
  
  const reached = (th) => th.x <= s.x + (th.y === null ? 0 : (EARLY[th.kind] ?? 0) * RUN_SPEED);

  
  function seekGold() {
    map.finds.forEach((f, k) => {
      const mine = s.finds[k];
      if (mine.state || s.t < f.t0 - 1) return;
      f.things.forEach((th, i) => {
        if (mine.met[i] || !reached(th)) return;
        if (th.y === null) hang(th);
        const touch = touches(th, s.y);
        if (touch) s.events.push({ type: 'gold', x: seenAt(th), y:  (th.y), thing: th });
        if (touch || th.x <= s.x) mine.met[i] = touch ? 1 : 2;
      });
      const row = f.at.length ? f.at.map((i) => s.met[i]) : [...mine.met];
      const missed = row.filter((m) => m === 2).length;
      if (missed > Math.min(easy ? 1 : 0, row.length - 1)) mine.state = 2;
      else if (row.every(Boolean)) {
        mine.state = 1;
        s.events.push({ type: 'found', x: s.x, y: s.y });
      }
    });
  }

  function meet( th,  i) {
    if (th.y === null) hang(th);
    if (s.met[i]) return; 
    const touch = touches(th, s.y);
    if (!touch && th.x > s.x) return; 
    if (isHazard(th)) {
      s.met[i] = touch ? 2 : 1;
      if (!touch) return;
      s.light *= 0.5;
      s.events.push({ type: 'hurt', x: th.x, y: s.y, thing: th });
      return;
    }
    s.met[i] = touch ? 1 : 2;
    s.events.push({ type: touch ? th.kind : 'miss', x: seenAt(th), y: th.y, thing: th });
    if (!touch) return;
    s.light = Math.min(1, s.light + (th.kind === 'sample' ? 0.006 : 0.02));
    if (th.kind === 'kick') s.stone = s.t;
    if (th.kind === 'bell') throwUp(LAUNCH.beats, LAUNCH.height, floorAfter(LAUNCH.beats));
    if (th.kind === 'bounce') {
      const n = map.things.slice(i + 1, i + 4).find((o) => o.kind === 'bounce' && Math.abs(o.t - s.t - beat) < 0.05);
      throwUp(BOUNCE.beats, BOUNCE.height, n?.y ?? floorAfter(BOUNCE.beats));
    }
  }

  
  function step(down) {
    s.events.length = 0;
    if (s.lost) return s;
    const pressed = down && !held;
    held = down;
    buffer = pressed ? JUMP_BUFFER : Math.max(0, buffer - STEP);
    s.py = s.y;
    s.t += STEP;
    s.x = RUN_SPEED * s.t;
    const g = floorAt(s.x, s.t);
    if (!s.grounded) coyote = Math.max(0, coyote - STEP);
    else if (g !== null) s.y = g;
    else {
      s.grounded = false;
      s.vy = 0;
      coyote = COYOTE_TIME;
    }
    if (buffer > 0 && (s.grounded || coyote > 0)) {
      s.vy = JUMP_VELOCITY;
      s.grounded = false;
      buffer = coyote = rise = 0;
      s.events.push({ type: 'jump', x: s.x, y: s.y });
    }
    if (pressed && buffer > 0 && !dig && canDive()) {
      dig = { t0: s.t, y0: s.y };
      arc = null;
      s.floating = false;
      buffer = 0;
      rise = -1;
      s.events.push({ type: 'dive', x: s.x, y: s.y });
    }
    if (dig) swim(dig);
    else if (!s.grounded) fly(g);
    s.diving = dig !== null;
    const under = s.y < hillLine(s.x) - 0.6 && within(map.soft, s.x);
    if (under !== s.under) s.events.push({ type: 'dig', x: s.x, y: hillLine(s.x), out: !under });
    s.under = under;
    if (s.stone >= 0) roll();
    
    for (let i = next; i < map.things.length && map.things[i].x <= s.x + SOONEST; i++) {
      const th = map.things[i];
      if (reached(th)) meet(th, i);
    }
    seekGold();
    while (next < map.things.length && map.things[next].x <= s.x) next++;
    return s;
  }

  
  const canDive = () => within(map.soft, s.x) && within(map.soft, s.x + RUN_SPEED * DIVE.down * beat);

  function swim( { t0, y0 }) {
    const k = (s.t - t0) / (DIVE.down * beat);
    s.y = y0 + (hillLine(s.x) - DIVE.depth - y0) * smooth(0, 1, k);
    s.vy = (s.y - s.py) / STEP;
    if (k < 1 || (held && within(map.soft, s.x + RUN_SPEED * STEP * 2))) return;
    dig = null;
    throwUp(DIVE.out.beats, DIVE.out.height, floorAfter(DIVE.out.beats));
    s.events.push({ type: 'burst', x: s.x, y: s.y });
    const i = map.fills.findIndex((f) => f.x0 > s.x && f.x0 < s.x + DIVE.fills);
    if (i < 0 || s.fills[i] >= 0) return;
    s.fills[i] = s.t;
    s.events.push({ type: 'fill', x: map.fills[i].x0, y: hillLine(map.fills[i].x0) });
  }

  
  function roll() {
    const x = stoneX(beat, s.stone, s.t);
    for (let i = next; i < map.things.length && map.things[i].x <= x; i++) {
      const th = map.things[i];
      const at = placeOf(th, s.t);
      if (s.met[i] || !isHazard(th) || at > x) continue;
      s.met[i] = 1;
      s.events.push({ type: 'bowled', x: at, y: hillLine(at), thing: th });
    }
    if (s.t > s.stone + STONE.rolls * beat) s.stone = -1;
  }

  function fall() {
    if (rise >= 0) {
      rise += STEP;
      if (!held && rise >= tap && s.vy > 0) s.vy *= JUMP_RELEASE_CUT;
      if (s.vy <= 0 || (!held && rise >= tap)) rise = -1;
    }
    const hang = held && Math.abs(s.vy) < APEX_HANG_SPEED ? APEX_HANG_GRAVITY : 1;
    s.vy -= GRAVITY * (s.vy < 0 ? FALL_GRAVITY : 1) * hang * STEP;
    s.floating = held && s.vy < -FLOAT_FALL;
    s.vy = Math.max(s.floating ? -FLOAT_FALL : -MAX_FALL, s.vy);
  }

  function fly( g) {
    if (arc) {
      s.vy -= arc.g * STEP;
      if (s.t >= arc.until) arc = null;
    } else fall();
    s.y += s.vy * STEP;
    if (g !== null && s.vy <= 2 && s.y <= g && s.y > g - LIP_ASSIST) {
      s.events.push({ type: 'land', x: s.x, y: g, fall: -s.vy / 6 });
      s.y = g;
      s.vy = 0;
      s.grounded = true;
      s.floating = false;
      arc = null;
      rise = -1;
    } else if (easy && s.vy < 0 && s.y < hillLine(s.x) - CATCH.depth) {
      throwUp(CATCH.beats, CATCH.height, floorAfter(CATCH.beats));
      s.events.push({ type: 'caught', x: s.x, y: s.y });
    } else if (s.y < hillLine(s.x) - LOST_DEPTH) {
      s.lost = true;
      s.events.push({ type: 'lost', x: s.x, y: s.y });
    }
  }

  
  function seek(t) {
    s.t = t;
    s.x = RUN_SPEED * t;
    s.fills = map.fills.map((f) => (f.by < t ? f.by : -1));
    s.y = s.py = floorAt(s.x, t) ?? hillLine(s.x);
    s.vy = buffer = 0;
    s.grounded = true;
    s.floating = s.lost = s.under = s.diving = false;
    s.stone = -1;
    arc = dig = null;
    rise = -1;
    next = map.things.findIndex((th) => th.x > s.x);
    if (next < 0) next = map.things.length;
    s.met.fill(0, next);
    map.finds.forEach((f, k) => {
      const mine = s.finds[k];
      f.things.forEach((th, i) => {
        if (th.x > s.x) mine.met[i] = 0;
      });
      
      if (f.t1 > t) mine.state = f.at.length && f.t0 < t - 0.1 ? 2 : 0;
      else if (mine.state !== 1) mine.state = 2;
    });
    s.events.length = 0;
  }

  
  function count(of = (th) => !isHazard(th)) {
    let n = 0;
    for (let i = 0; i < next; i++) if (s.met[i] === 1 && of(map.things[i])) n++;
    return n;
  }
  return s;
}





export const restartBar = (safeBars, bar) => Math.max(0, ...safeBars.filter((b) => b < bar));
