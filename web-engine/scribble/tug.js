








import { readGlyph } from './glyphs.js';




export const FULL = 25; 
export const QUEASY_FROM = 6; 
export const QUEASY_SEC = 3; 
const PUKE_EVERY = 0.45; 
const CALM_SEC = 10; 
export const LETTER = 5, LETTER_AGAIN = 2; 
const FRESH_SEC = 1.6; 
const JOIN = 36; 
const PULL_OUT = 0.55; 
const LEAVE_SEC = 4; 
const MAX_FIGURES = 16; 
const STEP = 6, MAX_POINTS = 260;
const HIT = 24; 
const MIN_SIZE = 16; 
const REACH = 70; 
const LIMIT = 0.2; 
const STRAIN_SEC = 0.9; 
const MOUTH = 34; 
const TRAVEL = 40; 
const GULP_SEC = 0.5;
const WAIT = [1.2, 2.8], WAIT_TOGETHER = [3, 6]; 
const OUT = 260, BACK = 95; 
const BRAVE = 0.4; 
const HOP = [1.5, 4]; 
const EMPTY_SEC = 2.5; 
const TOGETHER_SEC = 25; 
const SUB = 1 / 120;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


export function homesFor(w, h, unit = 1, top = 0) {
  const e = (h >= w ? 88 : 104) * unit; 
  return h >= w
    ? [{ x: w / 2, y: h - e }, { x: w / 2, y: top + e }]
    : [{ x: e, y: (h + top) / 2 }, { x: w - e, y: (h + top) / 2 }];
}

const slurpy = (id) => typeof id === 'string' && id.startsWith('slurpy');

export function createTug({ w, h, unit = 1, top = 0, reduced = false, random = Math.random, lone = true } = {}) {
  let W = w, H = h, T = top;
  const u = unit;
  const figures = []; 
  const drawing = new Map(); 
  const holding = new Map(); 
  const between = ([a, b]) => a + random() * (b - a);
  const homes = homesFor(W, H, u, T).map((p) => ({ x: p.x, y: p.y, hx: p.x, hy: p.y, belly: [], hop: 0, sick: null, calm: 0, prey: null, wait: between(WAIT), idle: between(HOP) }));
  const score = [0, 0], known = [new Set(), new Set()]; 
  let events = [], nextId = 1, apart = 0, bare = 0;

  const points = (f) => f.strokes.flatMap((s) => s.pts);
  const emit = (type, more = {}) => events.push({ type, ...more });

  function build(strokes) {
    const all = strokes.flatMap((s) => s.raw);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const f = { id: nextId++, ox: cx, oy: cy, vx: 0, vy: 0, grips: new Map(), strain: 0, travel: 0, gulp: null, fresh: 0, age: 9 };
    f.size = Math.max(MIN_SIZE * u, Math.hypot(x1 - x0, y1 - y0) / 2);
    f.strokes = strokes.map(({ colour, raw }) => {
      let line = raw;
      if (Math.hypot(x1 - x0, y1 - y0) < MIN_SIZE * u) {
        line = Array.from({ length: 13 }, (_, i) => [cx + Math.cos((i * Math.PI) / 6) * 9 * u, cy + Math.sin((i * Math.PI) / 6) * 9 * u]);
      }
      const pts = [];
      line.forEach(([x, y], i) => {
        const [px, py] = line[Math.max(0, i - 1)];
        const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / (STEP * u)));
        for (let j = i ? 1 : n; j <= n; j++) pts.push([px + ((x - px) * j) / n, py + ((y - py) * j) / n]);
      });
      const every = Math.max(1, Math.ceil(pts.length / MAX_POINTS));
      return { colour, pts: pts.filter((_, i) => i % every === 0 || i === pts.length - 1).map(([x, y]) => ({ rx: x - cx, ry: y - cy, x, y, vx: 0, vy: 0 })) };
    });
    figures.push(f);
    const free = figures.filter((o) => !o.gulp);
    if (free.length > MAX_FIGURES) {
      const old = free.find((o) => !o.grips.size && o !== f && !o.fresh), i = old && [nearest(old), 1 - nearest(old)].find(hungry);
      if (i !== undefined) swallow(old, i);
    }
    return f;
  }

  const nearest = (f) => (Math.hypot(f.ox - homes[0].x, f.oy - homes[0].y) <= Math.hypot(f.ox - homes[1].x, f.oy - homes[1].y) ? 0 : 1);

  const side = (x, y) => (H - T >= W ? (y > (H + T) / 2 ? 0 : 1) : x < W / 2 ? 0 : 1);
  
  function hungry(i) {
    return !homes[i].sick && homes[i].belly.length + figures.filter((f) => f.gulp?.home === i).length < FULL;
  }

  
  function judge(f) {
    if (!f.fresh) return;
    f.fresh = 0;
    const lines = f.strokes.map((s) => s.pts.map((p) => [f.ox + p.rx, f.oy + p.ry]));
    if (f.size < 14 * u) return;
    const home = f.home;
    let got = readGlyph(lines);
    if (home === 1 && H - T >= W) { 
      const turned = readGlyph(lines, { upsideDown: true });
      if (turned && (!got || turned.off < got.off)) got = { ...turned, turned: true };
    }
    if (!got) return;
    const points = known[home].has(got.char) ? LETTER_AGAIN : LETTER;
    known[home].add(got.char);
    score[home] += points;
    f.char = got.char;
    emit('letter', { char: got.char, points, home, x: f.ox, y: f.oy, size: f.size, turned: !!got.turned, colour: f.strokes[0].colour });
  }

  const loose = (f) => f.fresh > 0 && !f.gulp && !f.grips.size && figures.includes(f);
  function nearPoint(f, x, y) {
    let best = null, bd = Infinity;
    for (const p of points(f)) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
    return { p: best, d: bd };
  }

  function hit(x, y) {
    let best = null, bd = HIT * u;
    for (const f of figures) {
      if (f.gulp) continue;
      const { d } = nearPoint(f, x, y);
      if (d <= bd) { bd = d; best = f; }
    }
    return best;
  }

  function grip(f, id, x, y) {
    const { p } = nearPoint(f, x, y);
    judge(f);
    f.grips.set(id, { ax: p.rx, ay: p.ry, x, y, effort: 0 });
    f.strain = 0;
    holding.set(id, f);
    if (f.grips.size > 1) emit('snatch', { x, y });
    else emit('grab', { x, y });
  }

  function letGo(id) {
    const f = holding.get(id);
    if (!f) return;
    f.grips.delete(id);
    f.strain = 0;
    holding.delete(id);
  }

  function finish(id) {
    const d = drawing.get(id);
    if (!d) return null;
    drawing.delete(id);
    
    const near = (f) => Math.min(...d.raw.map(([x, y]) => nearPoint(f, x, y).d));
    let old = d.over && loose(d.over) ? d.over : null;
    if (old && d.raw.length < 3) return old; 
    if (!old) old = figures.filter(loose).map((f) => ({ f, d: near(f) })).filter((o) => o.d <= JOIN * u).sort((a, b) => a.d - b.d)[0]?.f;
    const strokes = [{ colour: d.colour, raw: d.raw }];
    if (old) {
      figures.splice(figures.indexOf(old), 1);
      strokes[0].colour = old.strokes[0].colour;
      strokes.unshift(...old.strokes.map((s) => ({ colour: s.colour, raw: s.pts.map((p) => [f0(old, p, 0), f0(old, p, 1)]) })));
    }
    const f = build(strokes);
    f.home = old ? old.home : side(...d.raw[0]);
    f.fresh = FRESH_SEC;
    f.age = 0;
    return f;
  }
  const f0 = (f, p, i) => (i ? f.oy + p.ry : f.ox + p.rx); 

  
  function takeOver(id) {
    const d = drawing.get(id), [x, y] = d.raw[0], [lx, ly] = d.raw.at(-1);
    drawing.delete(id);
    grip(d.over, id, x, y);
    move(id, lx, ly);
  }

  
  const body = (s, i) => (H - T >= W ? [s.x - 42 * u, s.y + (i ? -12 : 18) * u] : [s.x + (i ? 41 : -41) * u, s.y]);
  const onSlurpy = (x, y, r) => homes.findIndex((s, i) => Math.hypot(s.x - x, s.y - y) < r * u || Math.hypot(body(s, i)[0] - x, body(s, i)[1] - y) < r * u);

  function down(id, x, y, colour) {
    if ([...drawing.keys(), ...holding.keys()].some((k) => k !== id && !slurpy(k))) apart = TOGETHER_SEC;
    
    const sick = onSlurpy(x, y, 52);
    if (sick >= 0 && homes[sick].sick) { settle(sick); return 'calm'; }
    
    for (const [other, d] of drawing) {
      if (d.raw.length < 4 || !d.raw.some(([px, py]) => Math.hypot(px - x, py - y) <= HIT * u)) continue;
      const [lx, ly] = d.raw.at(-1);
      const f = finish(other);
      grip(f, other, lx, ly);
      grip(f, id, x, y);
      return 'grab';
    }
    const f = hit(x, y);
    if (f && loose(f) && f.size > MIN_SIZE * u) {
      
      const other = [...drawing].find(([, d]) => d.over === f)?.[0];
      if (other === undefined) { drawing.set(id, { colour: f.strokes[0].colour, raw: [[x, y]], over: f }); return 'draw'; }
      takeOver(other);
    }
    if (f) { grip(f, id, x, y); return 'grab'; }
    const home = onSlurpy(x, y, 40);
    if (home >= 0) { homes[home].hop = 1; emit('poke', { home }); return 'poke'; }
    drawing.set(id, { colour, raw: [[x, y]] });
    return 'draw';
  }

  function move(id, x, y) {
    x = clamp(x, 0, W); y = clamp(y, T, H);
    const d = drawing.get(id);
    if (d) {
      const [px, py] = d.raw.at(-1);
      if (Math.hypot(x - px, y - py) >= 2 * u) { d.raw.push([x, y]); emit('ink'); }
      if (d.over && !loose(d.over)) d.over = null;
      if (d.over) {
        const all = points(d.over), out = d.over.size * 2 * PULL_OUT + 16 * u;
        const xs = all.map((p) => p.x), ys = all.map((p) => p.y);
        if (x < Math.min(...xs) - out || x > Math.max(...xs) + out || y < Math.min(...ys) - out || y > Math.max(...ys) + out) takeOver(id);
      }
      return;
    }
    const g = holding.get(id)?.grips.get(id);
    if (!g) return;
    g.effort += Math.hypot(x - g.x, y - g.y);
    g.x = x; g.y = y;
  }

  function up(id) {
    finish(id);
    letGo(id);
  }

  
  function stretch(f) {
    const g = [...f.grips.values()];
    let most = 0;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      most = Math.max(most, Math.hypot(g[i].x - g[j].x, g[i].y - g[j].y) - Math.hypot(g[i].ax - g[j].ax, g[i].ay - g[j].ay));
    }
    return most;
  }

  function slip(f) {
    const g = [...f.grips].map(([id, v]) => ({ id, pull: slurpy(id) ? 25 * u : 60 * u + Math.min(v.effort, 600 * u) }));
    
    const total = g.reduce((a, b) => a + 1 / b.pull, 0);
    let r = random() * total, loser = g.at(-1);
    for (const one of g) { r -= 1 / one.pull; if (r <= 0) { loser = one; break; } }
    const at = f.grips.get(loser.id);
    emit('slip', { id: loser.id, x: at.x, y: at.y, colour: f.strokes[0].colour });
    letGo(loser.id);
    if (slurpy(loser.id)) goHome(+loser.id.slice(6));
  }

  function swallow(f, home) {
    judge(f);
    for (const id of [...f.grips.keys()]) letGo(id);
    f.gulp = { home, t: 0, from: points(f).map((p) => [p.x, p.y]) };
    homes.forEach((s, i) => { if (s.prey === f) goHome(i); });
    emit('gulp', { home, colour: f.strokes[0].colour, x: f.ox, y: f.oy });
  }

  
  function hiccup(home, n = 1) {
    const s = homes[home];
    for (const f of s.belly.splice(-n)) {
      let spot = null;
      for (let i = 0; i < 14; i++) {
        const x = W * (0.14 + 0.72 * random()), y = T + (H - T) * (0.24 + 0.52 * random());
        const room = Math.min(1e9, ...figures.map((o) => Math.hypot(o.ox - x, o.oy - y)), ...homes.map((o) => Math.hypot(o.hx - x, o.hy - y)));
        if (!spot || room > spot.room) spot = { x, y, room };
      }
      Object.assign(f, { gulp: null, travel: 0, strain: 0, age: 0, ox: spot.x, oy: spot.y, vx: 0, vy: 0 });
      for (const p of points(f)) { p.x = s.x; p.y = s.y; p.vx = 0; p.vy = 0; }
      figures.push(f);
      score[home] -= 1;
      emit('hiccup', { home, x: s.x, y: s.y, colour: f.strokes[0].colour });
    }
    s.hop = 1;
  }

  function queasy(home) {
    homes[home].sick = { t: 0, out: 0 };
    goHome(home);
    emit('queasy', { home });
  }

  
  function settle(home) {
    const s = homes[home];
    s.sick = null;
    s.calm = CALM_SEC;
    s.hop = 1;
    emit('calm', { home, kept: s.belly.length });
  }

  function sickTick(s, i, dt) {
    s.calm = Math.max(0, s.calm - dt);
    if (!s.sick) {
      if (s.belly.length >= FULL && !s.calm) queasy(i);
      return;
    }
    s.sick.t += dt;
    if (s.sick.t < QUEASY_SEC + s.sick.out * PUKE_EVERY) return;
    if (!s.belly.length) { s.sick = null; s.calm = CALM_SEC; return; }
    s.sick.out += 1;
    hiccup(i);
  }

  function goHome(i) {
    const s = homes[i];
    if (s.prey) { letGo(`slurpy${i}`); s.prey = null; }
    s.wait = between(apart > 0 ? WAIT_TOGETHER : WAIT);
  }

  
  function raid(s, i, dt) {
    const id = `slurpy${i}`;
    const walk = (x, y, speed) => {
      const d = Math.hypot(x - s.x, y - s.y), k = Math.min(1, (speed * u * dt) / (d || 1));
      s.x += (x - s.x) * k; s.y += (y - s.y) * k;
      return d <= speed * u * dt;
    };
    if (s.prey && (s.prey.gulp || !figures.includes(s.prey))) goHome(i);
    
    const people = (f) => [...f.grips.keys()].some((k) => !slurpy(k));
    if (s.prey && figures.some((f) => f !== s.prey && !f.gulp && people(f) && Math.hypot(f.ox - s.hx, f.oy - s.hy) < 150 * u)) goHome(i);
    if (!lone || s.sick || !s.prey) {
      const there = walk(s.hx, s.hy, OUT);
      if (there && !reduced && (s.idle -= dt) <= 0) { s.idle = between(HOP); s.hop = 1; }
      s.wait -= dt;
      if (!lone || s.wait > 0 || !hungry(i)) return;
      const brave = random() < BRAVE;
      const far = (f) => Math.hypot(f.ox - s.x, f.oy - s.y) + (f.grips.size ? (brave ? -60 : 200) * u : 0);
      s.prey = figures.filter((f) => !f.gulp && !f.fresh && f.age > LEAVE_SEC && (brave || !people(f))).sort((a, b) => far(a) - far(b))[0] || null;
      if (s.prey) emit('creep', { home: i });
      else s.wait = 0.5;
      return;
    }
    if (holding.get(id) !== s.prey) {
      const { p } = nearPoint(s.prey, s.x, s.y);
      if (walk(p.x, p.y, OUT) || Math.hypot(p.x - s.x, p.y - s.y) < 8 * u) grip(s.prey, id, s.x, s.y);
      return;
    }
    walk(s.hx, s.hy, BACK);
    move(id, s.x, s.y);
  }

  function figureTick(f, dt) {
    const pts = points(f);
    if (f.gulp) {
      f.gulp.t += dt;
      const s = homes[f.gulp.home];
      pts.forEach((p, i) => {
        const late = (i / pts.length) * 0.45; 
        const k = clamp((f.gulp.t / GULP_SEC - late) / 0.55, 0, 1) ** 2;
        const [x, y] = f.gulp.from[i];
        p.x = x + (s.x - x) * k; p.y = y + (s.y - y) * k;
      });
      return;
    }
    const grips = [...f.grips.values()];
    const was = [f.ox, f.oy];
    if (grips.length) {
      const tx = grips.reduce((a, g) => a + g.x - g.ax, 0) / grips.length, ty = grips.reduce((a, g) => a + g.y - g.ay, 0) / grips.length;
      const k = 1 - Math.exp(-11 * dt);
      f.vx = ((tx - f.ox) * k) / dt; f.vy = ((ty - f.oy) * k) / dt;
      f.ox += (tx - f.ox) * k; f.oy += (ty - f.oy) * k;
      for (const g of grips) g.effort *= Math.exp(-1.2 * dt);
    } else {
      f.ox += f.vx * dt; f.oy += f.vy * dt;
      const drag = Math.exp(-3 * dt);
      f.vx *= drag; f.vy *= drag;
      
      if (f.ox < 0 || f.ox > W) { f.ox = clamp(f.ox, 0, W); f.vx *= -0.6; }
      if (f.oy < T || f.oy > H) { f.oy = clamp(f.oy, T, H); f.vy *= -0.6; }
    }
    f.travel += Math.hypot(f.ox - was[0], f.oy - was[1]);

    const pull = stretch(f), limit = LIMIT * Math.max(W, H);
    f.strain = pull > limit ? Math.min(1, f.strain + (dt * Math.min(2.5, pull / limit)) / STRAIN_SEC) : Math.max(0, f.strain - dt);
    if (f.strain >= 1) { f.strain = 0; slip(f); }

    
    const live = [...f.grips.values()].map((g) => ({ g, dx: g.x - g.ax - f.ox, dy: g.y - g.ay - f.oy }));
    const reach = Math.max(REACH * u, f.size * 0.7);
    const omega = live.length ? 34 : 13, zeta = reduced ? 1 : live.length ? 0.8 : 0.3;
    for (const p of pts) {
      let sx = 0, sy = 0, sum = live.length ? 1 / (reach * reach) : 1;
      for (const { g, dx, dy } of live) {
        const q = 1 / ((p.rx - g.ax) ** 2 + (p.ry - g.ay) ** 2 + 1);
        sx += dx * q; sy += dy * q; sum += q;
      }
      const tx = f.ox + p.rx + sx / sum, ty = f.oy + p.ry + sy / sum;
      p.vx += (omega * omega * (tx - p.x) - 2 * zeta * omega * p.vx) * dt;
      p.vy += (omega * omega * (ty - p.y) - 2 * zeta * omega * p.vy) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }

    if (f.travel < TRAVEL * u) return;
    for (const [i, s] of homes.entries()) {
      if (!hungry(i)) continue;
      
      if (Math.hypot(s.x - s.hx, s.y - s.hy) > 12 * u) continue;
      if (nearPoint(f, s.x, s.y).d < MOUTH * u) { swallow(f, i); return; }
    }
  }

  function step(dt) {
    let left = Math.min(dt, 0.1);
    while (left > 1e-6) {
      const d = Math.min(SUB, left);
      left -= d;
      apart = Math.max(0, apart - d);
      homes.forEach((s, i) => { sickTick(s, i, d); raid(s, i, d); });
      for (const f of [...figures]) {
        figureTick(f, d);
        f.age += d;
        
        if (f.fresh && ![...drawing.values()].some((o) => o.over === f || nearPoint(f, ...o.raw[0]).d <= JOIN * u)) {
          if (f.fresh <= d) judge(f); else f.fresh -= d;
        }
      }
      for (const f of figures.filter((o) => o.gulp && o.gulp.t >= GULP_SEC)) {
        figures.splice(figures.indexOf(f), 1);
        const s = homes[f.gulp.home];
        s.belly.push(f);
        score[f.gulp.home] += 1;
        const n = s.belly.length;
        if (!s.sick && !s.calm && n >= QUEASY_FROM && (n >= FULL || random() < (n - QUEASY_FROM + 1) / 40)) queasy(f.gulp.home);
      }
      bare = figures.length || drawing.size ? 0 : bare + d;
      if (bare >= EMPTY_SEC) {
        
        const i = [0, 1].filter((k) => homes[k].belly.length && !homes[k].sick && !homes[k].calm).sort((a, b) => homes[b].belly.length - homes[a].belly.length)[0];
        if (i !== undefined) { hiccup(i, 5); bare = 0; }
      }
      for (const s of homes) s.hop = Math.max(0, s.hop - d * 2);
    }
    const out = events;
    events = [];
    return out;
  }

  
  function resize(w2, h2, top2 = T) {
    if (w2 === W && h2 === H && top2 === T) return;
    for (const f of figures) {
      const ox = (f.ox / W) * w2, oy = top2 + ((f.oy - T) / (H - T)) * (h2 - top2);
      for (const p of points(f)) { p.x += ox - f.ox; p.y += oy - f.oy; }
      f.ox = ox; f.oy = oy;
    }
    W = w2; H = h2; T = top2;
    homesFor(W, H, u, T).forEach((p, i) => Object.assign(homes[i], { x: p.x, y: p.y, hx: p.x, hy: p.y }));
    homes.forEach((_, i) => goHome(i));
  }

  
  function poke(f, dx, dy) {
    for (const p of points(f)) { const k = clamp((p.rx * dx + p.ry * dy) / (f.size || 1), 0, 1); p.vx += dx * k * 320 * u; p.vy += dy * k * 320 * u; }
  }

  return {
    figures, drawing, homes, score, bodyOf: (i) => body(homes[i], i), down, move, up, step, resize, poke, stretch,
    add: (lines, colour) => build(lines.map((raw) => ({ colour, raw }))),
    get prey() { return homes[1].prey || homes[0].prey; },
    get together() { return apart > 0; },
  };
}
