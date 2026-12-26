







export const FIELD_W = 360;
export const DT = 1 / 60;
export const EMBER_R = 11;



export const BOUNCE_H = 150;
export const BOUNCE_T = 0.55;
export const GRAVITY = (2 * BOUNCE_H) / (BOUNCE_T * BOUNCE_T); 
export const BOUNCE_V = (2 * BOUNCE_H) / BOUNCE_T; 
export const SPRING_MUL = 2; 
export const FALL_MAX = 900; 



export const ACCEL = 1600;
export const SKID = 3000;
export const COAST = 2000;
export const TOP_VX = 250;


export const KEY_VX = 300;
export const STEER_K = 9; 
export const DRAG_VX = 420; 
export const DRAG_RATE = 4200; 


export const HEAT_MAX = 4;
export const HEAT_STEP = 0.25;
export const HEAT_DROP = 0.5; 
export const HEAT_WINDOW = 1.6;
export const BLAZE = 3.5; 

export const FLARE_SPARKS = 12; 
export const FLARE_V = 1250;
export const COYOTE = 7; 
export const INVULN = 1.6; 
export const SPIRE_FALL = 46; 

export const DIFFICULTY = {
  gentle: { dusk: 0.65, width: 1.25, lanterns: 5 },
  normal: { dusk: 1, width: 1, lanterns: 3 },
  hard: { dusk: 1.3, width: 0.85, lanterns: 3 },
};






export const CLIMBS = [
  { id: 'flues', name: 'Lantern Flues', goal: 14000, dusk: 46, par: 90, gap: [70, 104], width: [84, 128],
    spring: 0.08, crumble: 0.05, bell: 0, vent: 0, moths: 0, falling: false, cloud: false },
  { id: 'bells', name: 'Bell Shafts', goal: 12000, dusk: 54, par: 95, gap: [78, 112], width: [76, 118],
    spring: 0.07, crumble: 0.07, bell: 0.3, vent: 0.08, moths: 1 / 900, falling: false, cloud: false },
  { id: 'spire', name: 'The Falling Spire', goal: 14000, dusk: 60, par: 95, gap: [84, 118], width: [72, 112],
    spring: 0.06, crumble: 0.1, bell: 0.08, vent: 0.06, moths: 1 / 800, falling: true, cloud: false },
  { id: 'summit', name: 'Summit', goal: 12500, dusk: 66, par: 85, gap: [90, 124], width: [110, 160],
    spring: 0.1, crumble: 0, bell: 0, vent: 0, moths: 1 / 1200, falling: false, cloud: true },
];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;




export function buildClimb(index, { seed = 1, difficulty = 'normal' } = {}) {
  const c = CLIMBS[index];
  const d = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  const r = rng(seed * 7919 + index * 104729);
  const ledges = [];
  const sparks = [];
  const moths = [];
  const vents = [];
  const add = (x, y, w, type, extra) => {
    const half = w / 2;
    x = clamp(x, half + 4, FIELD_W - half - 4);
    const l = { id: ledges.length, x, y, w, type, x0: x, phase: r() * Math.PI * 2, broken: false, fall: 0, ...extra };
    ledges.push(l);
    return l;
  };
  add(FIELD_W / 2, 0, FIELD_W - 20, 'floor');
  let y = 0;
  let x = FIELD_W / 2;
  let group = 0;
  let nextMoth = c.moths ? 900 + r() * 400 : Infinity;
  while (y < c.goal - 160) {
    const count = 4 + Math.floor(r() * 5);
    for (let i = 0; i < count && y < c.goal - 160; i++) {
      y += lerp(c.gap[0], c.gap[1], r());
      const shift = (r() * 2 - 1) * 170;
      x = clamp(x + shift, 60, FIELD_W - 60);
      const w = lerp(c.width[0], c.width[1], r()) * d.width;
      let type = c.cloud ? 'cloud' : 'ledge';
      
      const onboarding = index === 0 && group === 0;
      if (onboarding) type = ledges.length === 5 ? 'spring' : type;
      else {
        const roll = r();
        if (roll < c.spring) type = 'spring';
        else if (roll < c.spring + c.crumble) type = 'crumble';
        else if (roll < c.spring + c.crumble + c.bell) type = 'bell';
      }
      const l = add(x, y, type === 'spring' ? Math.min(w, 90) : w, type);
      if (type === 'bell') { l.amp = 40 + r() * 40; l.speed = 0.9 + r() * 0.6; }
      if (c.falling) l.fall = 1;
      
      if (r() < 0.6) sparks.push({ x: l.x + (r() * 2 - 1) * 30, y: l.y + 105 + r() * 30, got: false });
      if (c.vent && r() < c.vent) vents.push({ x: clamp(l.x + (r() < 0.5 ? -1 : 1) * 110, 40, FIELD_W - 40), y: l.y, w: 60, h: 260 });
      if (y > nextMoth) {
        moths.push({ x: r() * FIELD_W, y: y + 60, dir: r() < 0.5 ? -1 : 1, speed: 55 + r() * 35, phase: r() * 6, gone: false });
        nextMoth = y + 1 / c.moths * (0.7 + r() * 0.6);
      }
    }
    
    y += lerp(c.gap[0], c.gap[1], 0.5);
    x = clamp(x + (r() * 2 - 1) * 120, 90, FIELD_W - 90);
    const j = add(x, y, Math.max(150, c.width[1]) * d.width, c.cloud ? 'cloud' : 'joiner');
    if (c.falling) j.fall = 1;
    for (let k = 0; k < 3; k++) sparks.push({ x: j.x - 40 + k * 40, y: j.y + 70 + k * 18, got: false });
    group++;
  }
  
  const top = add(FIELD_W / 2, c.goal - 100, 200, 'joiner');
  if (c.falling) top.fall = 1; 
  return { climb: c, index, ledges, sparks: clearSparks(ledges, sparks), moths, vents, difficulty: d, seed };
}









const SPARK_HW = 6 + 6;
const SPARK_HH = 9 + 6;
function clearSparks(ledges, sparks) {
  const boxes = ledges.map((l) => {
    const sway = l.type === 'bell' ? l.amp || 0 : 0;
    const under = l.type === 'spring' ? 14 : 0;
    return { x0: l.x0 - l.w / 2 - sway, x1: l.x0 + l.w / 2 + sway, y0: l.y - 12 - under, y1: l.y };
  });
  const hitOf = (sp) => boxes.find((b) => sp.x + SPARK_HW > b.x0 && sp.x - SPARK_HW < b.x1 && sp.y + SPARK_HH > b.y0 && sp.y - SPARK_HH < b.y1);
  const kept = [];
  for (const sp of sparks) {
    for (let tries = 0; tries < 4; tries++) {
      const b = hitOf(sp);
      if (!b) break;
      sp.y = b.y1 + SPARK_HH + 2;
    }
    if (!hitOf(sp)) kept.push(sp);
  }
  return kept;
}







export const NIGHT_INDEX = CLIMBS.length;
export const NIGHT = { id: 'night', look: 'bells', name: 'Night Climb', goal: Infinity, dusk: 48, par: Infinity, endless: true,
  falling: false, cloud: false };
const NIGHT_AHEAD = 2.2; 
const NIGHT_KEEP = 1400; 

export const nightDusk = (height) => NIGHT.dusk + Math.min(36, Math.max(0, height) / 400);

function nightGroup(s) {
  const g = s.gen;
  const r = g.r;
  const ci = Math.floor(r() * CLIMBS.length);
  const c = CLIMBS[ci];
  s.chunks.push(c.id);
  const d = s.difficulty;
  const made = [];
  const sparks = [];
  const add = (x, y, w, type) => {
    const half = w / 2;
    x = clamp(x, half + 4, FIELD_W - half - 4);
    const l = { id: g.id++, x, y, w, type, x0: x, phase: r() * Math.PI * 2, broken: false, fall: 0 };
    made.push(l);
    return l;
  };
  const count = 4 + Math.floor(r() * 5);
  for (let i = 0; i < count; i++) {
    g.y += lerp(c.gap[0], c.gap[1], r());
    g.x = clamp(g.x + (r() * 2 - 1) * 170, 60, FIELD_W - 60);
    const w = lerp(c.width[0], c.width[1], r()) * d.width;
    const roll = r();
    let type = 'ledge';
    if (roll < c.spring) type = 'spring';
    else if (roll < c.spring + c.crumble) type = 'crumble';
    else if (roll < c.spring + c.crumble + c.bell) type = 'bell';
    const l = add(g.x, g.y, type === 'spring' ? Math.min(w, 90) : w, type);
    if (type === 'bell') { l.amp = 40 + r() * 40; l.speed = 0.9 + r() * 0.6; }
    if (r() < 0.6) sparks.push({ x: l.x + (r() * 2 - 1) * 30, y: l.y + 105 + r() * 30, got: false });
    if (c.vent && r() < c.vent) s.vents.push({ x: clamp(l.x + (r() < 0.5 ? -1 : 1) * 110, 40, FIELD_W - 40), y: l.y, w: 60, h: 260 });
    if (c.moths && r() < 0.18) s.moths.push({ x: r() * FIELD_W, y: g.y + 60, dir: r() < 0.5 ? -1 : 1, speed: 55 + r() * 35, phase: r() * 6, gone: false });
  }
  g.y += lerp(c.gap[0], c.gap[1], 0.5);
  g.x = clamp(g.x + (r() * 2 - 1) * 120, 90, FIELD_W - 90);
  const j = add(g.x, g.y, Math.max(150, c.width[1]) * d.width, 'joiner');
  for (let k = 0; k < 3; k++) sparks.push({ x: j.x - 40 + k * 40, y: j.y + 70 + k * 18, got: false });
  
  const near = s.ledges.length ? [s.ledges[s.ledges.length - 1], ...made] : made;
  s.ledges.push(...made);
  s.sparks.push(...clearSparks(near, sparks));
}

function growNight(s) {
  while (s.gen.y < s.camY + s.viewH * NIGHT_AHEAD) nightGroup(s);
  const cut = s.camY - NIGHT_KEEP;
  if (s.ledges.length && s.ledges[0].y < cut) {
    s.ledges = s.ledges.filter((l) => l.y >= cut);
    s.sparks = s.sparks.filter((sp) => sp.y >= cut && !sp.got);
    s.moths = s.moths.filter((m) => m.y >= cut && !m.gone);
    s.vents = s.vents.filter((v) => v.y + v.h >= cut);
  }
  s.climb.dusk = nightDusk(s.best);
}

export function createNight({ seed = 1, difficulty = 'normal' } = {}) {
  const d = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  const level = { climb: { ...NIGHT }, index: NIGHT_INDEX, ledges: [], sparks: [], moths: [], vents: [], difficulty: d, seed };
  const s = baseState(level);
  s.chunks = [];
  s.gen = { r: rng(seed * 7919 + 999331), y: 0, x: FIELD_W / 2, id: 1 };
  s.ledges.push({ id: 0, x: FIELD_W / 2, y: 0, w: FIELD_W - 20, type: 'floor', x0: FIELD_W / 2, phase: 0, broken: false, fall: 0 });
  growNight(s);
  return s;
}

export function createState(index, opts = {}) {
  if (index === NIGHT_INDEX) return createNight(opts);
  return baseState(buildClimb(index, opts));
}

function baseState(level) {
  const d = level.difficulty;
  return {
    ...level,
    t: 0,
    ember: { x: FIELD_W / 2, y: 40, vx: 0, vy: BOUNCE_V * 0.6, heat: 0, lastLandY: 0, lastLandT: -10 },
    sparksHeld: 0,
    sparksTotal: 0,
    flare: 0, 
    lanterns: d.lanterns,
    lanternsLost: 0,
    invuln: 0,
    camY: 0,
    viewH: 640,
    duskY: -520,
    duskOn: false, 
    best: 40,
    drop: 0, 
    loose: [], 
    done: false,
    failed: false,
    clearT: 0,
    events: [],
  };
}

function landOn(s, l) {
  const e = s.ember;
  if (l.type === 'crumble') l.broken = true;
  
  if (l.type === 'bell') e.vx = clamp(e.vx + (l.vx || 0) * 0.6, -TOP_VX * 1.4, TOP_VX * 1.4);
  const higher = l.y > e.lastLandY + 25 && s.t - e.lastLandT < HEAT_WINDOW;
  const before = Math.floor(e.heat);
  if (higher) e.heat = Math.min(HEAT_MAX, e.heat + HEAT_STEP);
  else if (l.y <= e.lastLandY + 5) e.heat = Math.max(0, e.heat - HEAT_DROP);
  e.lastLandY = l.y;
  e.lastLandT = s.t;
  const mul = 1 + 0.06 * e.heat;
  if (l.type === 'spring') {
    e.vy = BOUNCE_V * SPRING_MUL * mul;
    s.events.push({ type: 'spring', x: e.x, y: l.y });
  } else {
    e.vy = BOUNCE_V * mul * (l.type === 'cloud' ? 1.12 : 1);
    s.events.push({ type: 'bounce', x: e.x, y: l.y, ledge: l.type, heat: e.heat });
  }
  if (Math.floor(e.heat) > before) s.events.push({ type: 'heat', level: Math.floor(e.heat) });
  if (l.type === 'crumble') s.events.push({ type: 'crumble', x: l.x, y: l.y });
}

function hit(s, x, y) {
  const e = s.ember;
  e.heat = 0;
  s.invuln = INVULN;
  const n = Math.min(s.sparksHeld, 10);
  
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * (i + 0.5)) / n;
    s.loose.push({ x: e.x, y: e.y, vx: Math.cos(a) * 160, vy: 200 + Math.sin(a) * 160, life: 3 });
  }
  s.sparksHeld -= n;
  s.flare = Math.min(s.flare, s.sparksHeld / FLARE_SPARKS);
  e.vy = Math.min(e.vy, -120);
  s.events.push({ type: 'hit', x, y, lost: n });
}

function loseLantern(s) {
  const e = s.ember;
  s.lanterns -= 1;
  s.lanternsLost += 1;
  e.heat = 0;
  s.invuln = INVULN;
  s.events.push({ type: 'lantern', left: s.lanterns });
  if (s.lanterns <= 0) {
    s.failed = true;
    s.events.push({ type: 'fail' });
    return;
  }
  
  s.duskY = Math.min(s.duskY, s.camY - 420);
  e.y = s.camY + 40;
  e.vy = BOUNCE_V * SPRING_MUL;
  e.vx = 0;
}


export function step(s, input = {}) {
  s.events.length = 0;
  if (s.done || s.failed) return s;
  const dt = DT;
  const c = s.climb;
  const e = s.ember;
  s.t += dt;
  if (c.endless) growNight(s);
  if (s.invuln > 0) s.invuln -= dt;

  
  let axis = input.axis || 0;
  if (input.target != null) axis = clamp((input.target - e.x) / 36, -1, 1);
  if (Math.abs(axis) > 0.05) s.duskOn = true;
  if (s.t > 3) s.duskOn = true;
  const top = KEY_VX * (1 + 0.08 * e.heat);
  if (input.target != null) {
    
    
    
    
    const want = clamp((input.target - e.x) * STEER_K, -DRAG_VX, DRAG_VX);
    const dv = want - e.vx;
    const rate = DRAG_RATE * dt;
    e.vx += Math.abs(dv) <= rate ? dv : Math.sign(dv) * rate;
  } else if (Math.abs(axis) > 0.05) {
    const reversing = Math.sign(axis) !== Math.sign(e.vx) && Math.abs(e.vx) > 20;
    const push = axis * (reversing ? SKID : ACCEL) * dt;
    
    if (reversing || Math.abs(e.vx) < top) e.vx = clamp(e.vx + push, -top, top);
  } else {
    const dec = COAST * dt;
    e.vx = Math.abs(e.vx) <= dec ? 0 : e.vx - Math.sign(e.vx) * dec;
  }
  const most = input.target != null ? DRAG_VX : top;
  e.vx = clamp(e.vx, -most * 1.4, most * 1.4);
  if (Math.abs(e.vx) > most) e.vx -= Math.sign(e.vx) * Math.min(Math.abs(e.vx) - most, 600 * dt);

  
  if (input.flare && s.flare >= 1) {
    s.flare = 0;
    s.sparksHeld = Math.max(0, s.sparksHeld - FLARE_SPARKS);
    e.vy = FLARE_V;
    s.invuln = Math.max(s.invuln, 0.8);
    s.events.push({ type: 'flare', x: e.x, y: e.y });
  }

  
  if (c.falling && s.duskOn) {
    s.drop += SPIRE_FALL * dt;
    
    for (const sp of s.sparks) sp.y -= SPIRE_FALL * dt;
    for (const v of s.vents) v.y -= SPIRE_FALL * dt;
  }
  for (const l of s.ledges) {
    if (l.type === 'bell') {
      const nx = l.x0 + Math.sin(s.t * l.speed + l.phase) * l.amp;
      l.vx = (nx - l.x) / dt;
      l.x = clamp(nx, l.w / 2 + 4, FIELD_W - l.w / 2 - 4);
    }
    
    
    
    
    if (l.fall && s.duskOn) l.y -= SPIRE_FALL * dt;
  }
  for (const m of s.moths) {
    if (m.gone) continue;
    m.x += m.dir * m.speed * dt;
    if (m.x < 16 || m.x > FIELD_W - 16) m.dir *= -1;
    m.yy = m.y + Math.sin(s.t * 2 + m.phase) * 14;
  }

  
  let g = GRAVITY;
  for (const v of s.vents) {
    if (Math.abs(e.x - v.x) < v.w / 2 && e.y > v.y && e.y < v.y + v.h) { g = -GRAVITY * 0.35; break; }
  }
  const prevY = e.y;
  e.vy = Math.max(e.vy - g * dt, -FALL_MAX);
  e.y += e.vy * dt;
  e.x += e.vx * dt;
  if (e.x < EMBER_R) { e.x = EMBER_R; e.vx = Math.abs(e.vx) * 0.5; s.events.push({ type: 'wall' }); }
  if (e.x > FIELD_W - EMBER_R) { e.x = FIELD_W - EMBER_R; e.vx = -Math.abs(e.vx) * 0.5; s.events.push({ type: 'wall' }); }

  
  if (e.vy < 0) {
    for (const l of s.ledges) {
      if (l.broken) continue;
      const fallThisStep = l.fall && s.duskOn ? SPIRE_FALL * dt : 0;
      if (prevY - EMBER_R >= l.y - 0.5 - fallThisStep && e.y - EMBER_R <= l.y && Math.abs(e.x - l.x) <= l.w / 2 + COYOTE) {
        e.y = l.y + EMBER_R;
        landOn(s, l);
        break;
      }
    }
  }

  
  for (const sp of s.sparks) {
    if (sp.got) continue;
    if (Math.abs(sp.x - e.x) < 22 && Math.abs(sp.y - e.y) < 22) {
      sp.got = true;
      s.sparksHeld += 1;
      s.sparksTotal += 1;
      s.flare = Math.min(1, s.flare + 1 / FLARE_SPARKS);
      s.events.push({ type: 'spark', x: sp.x, y: sp.y });
    }
  }
  for (const L of s.loose) {
    L.life -= dt;
    L.vy -= GRAVITY * 0.5 * dt;
    L.x = clamp(L.x + L.vx * dt, 8, FIELD_W - 8);
    L.y += L.vy * dt;
    if (L.life > 0 && L.life < 2.6 && Math.abs(L.x - e.x) < 24 && Math.abs(L.y - e.y) < 24) {
      L.life = 0;
      s.sparksHeld += 1;
      s.flare = Math.min(1, s.flare + 1 / FLARE_SPARKS);
      s.events.push({ type: 'spark', x: L.x, y: L.y, regained: true });
    }
  }
  s.loose = s.loose.filter((L) => L.life > 0);

  
  for (const m of s.moths) {
    if (m.gone) continue;
    const my = m.yy ?? m.y;
    if (Math.abs(m.x - e.x) < 22 && Math.abs(my - e.y) < 22) {
      if (e.heat >= BLAZE || s.invuln > 0) {
        if (e.heat >= BLAZE) { m.gone = true; s.events.push({ type: 'blaze', x: m.x, y: my }); }
      } else {
        hit(s, m.x, my);
      }
    }
  }

  
  s.camY = Math.max(s.camY, e.y - s.viewH * 0.45);
  s.best = Math.max(s.best, e.y);

  
  if (s.duskOn) {
    s.duskY += c.dusk * s.difficulty.dusk * dt;
    s.duskY = Math.max(s.duskY, s.camY - s.viewH * 1.1);
  }
  if (s.invuln <= 0 && (e.y - EMBER_R < s.duskY || e.y < s.camY - 60)) loseLantern(s);

  
  if (e.y >= c.goal - s.drop) {
    s.done = true;
    s.clearT = s.t;
    s.events.push({ type: 'clear', t: s.t });
  }
  return s;
}

export function stars(s) {
  if (!s.done) return 0;
  return 1 + (s.lanternsLost === 0 ? 1 : 0) + (s.clearT <= s.climb.par ? 1 : 0);
}









export function botInput(s) {
  const e = s.ember;
  let best = null;
  let bestScore = Infinity;
  const reach = e.vy > 0 ? (e.vy * e.vy) / (2 * GRAVITY) : 0;
  const apex = e.y + reach;
  const floor = Math.max(s.camY - 40, s.duskY + 30);
  for (const l of s.ledges) {
    if (l.broken) continue;
    if (l.y > apex - 4 || l.y < floor) continue;
    const drop = e.y - l.y;
    const tFall = (e.vy + Math.sqrt(Math.max(0, e.vy * e.vy + 2 * GRAVITY * drop))) / GRAVITY;
    const dx = Math.max(0, Math.abs(l.x - e.x) - l.w / 2 + 6);
    if (dx > TOP_VX * 0.85 * tFall + 4) continue;
    const score = Math.abs(l.x - e.x) * 0.35 - l.y - (l.type === 'spring' ? 120 : 0) + (l.type === 'crumble' ? 40 : 0);
    if (score < bestScore) { bestScore = score; best = l; }
  }
  if (!best) {
    
    for (const l of s.ledges) {
      if (l.broken || l.y > e.y) continue;
      const score = Math.abs(l.x - e.x) + (e.y - l.y) * 0.5;
      if (score < bestScore) { bestScore = score; best = l; }
    }
  }
  return { target: best ? best.x : null, flare: s.flare >= 1 && e.vy < 0 };
}
