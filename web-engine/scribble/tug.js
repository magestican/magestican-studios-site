








export const FULL = 5; 
const MAX_FIGURES = 12; 
const STEP = 6, MAX_POINTS = 260;
const HIT = 24; 
const MIN_SIZE = 16; 
const REACH = 70; 
const LIMIT = 0.2; 
const STRAIN_SEC = 0.9; 
const MOUTH = 34; 
const TRAVEL = 40; 
const GULP_SEC = 0.5;
const LONE_WAIT = 3, LONE_OUT = 210, LONE_BACK = 80; 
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

export function createTug({ w, h, unit = 1, top = 0, reduced = false, random = Math.random, lone = true } = {}) {
  let W = w, H = h, T = top;
  const u = unit;
  const figures = []; 
  const drawing = new Map(); 
  const holding = new Map(); 
  const homes = homesFor(W, H, u, T).map((p) => ({ x: p.x, y: p.y, hx: p.x, hy: p.y, belly: [], hop: 0 }));
  let events = [], nextId = 1, apart = 0, wait = LONE_WAIT, prey = null, bare = 0;

  const points = (f) => f.strokes.flatMap((s) => s.pts);
  const emit = (type, more = {}) => events.push({ type, ...more });

  function build(strokes) {
    const all = strokes.flatMap((s) => s.raw);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const f = { id: nextId++, ox: cx, oy: cy, vx: 0, vy: 0, grips: new Map(), strain: 0, travel: 0, gulp: null };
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
      const old = free.find((o) => !o.grips.size && o !== f);
      if (old) swallow(old, nearest(old));
    }
    return f;
  }

  const nearest = (f) => (Math.hypot(f.ox - homes[0].x, f.oy - homes[0].y) <= Math.hypot(f.ox - homes[1].x, f.oy - homes[1].y) ? 0 : 1);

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
    return build([d]);
  }

  function down(id, x, y, colour) {
    if (id !== 'slurpy' && [...drawing.keys(), ...holding.keys()].some((k) => k !== id && k !== 'slurpy')) {
      apart = TOGETHER_SEC;
      goHome();
    }
    
    for (const [other, d] of drawing) {
      if (d.raw.length < 4 || !d.raw.some(([px, py]) => Math.hypot(px - x, py - y) <= HIT * u)) continue;
      const [lx, ly] = d.raw.at(-1);
      const f = finish(other);
      grip(f, other, lx, ly);
      grip(f, id, x, y);
      return 'grab';
    }
    const f = hit(x, y);
    if (f) { grip(f, id, x, y); return 'grab'; }
    const home = homes.findIndex((s) => Math.hypot(s.x - x, s.y - y) < 40 * u);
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
    const g = [...f.grips].map(([id, v]) => ({ id, pull: id === 'slurpy' ? 25 * u : 60 * u + Math.min(v.effort, 600 * u) }));
    
    const total = g.reduce((a, b) => a + 1 / b.pull, 0);
    let r = random() * total, loser = g.at(-1);
    for (const one of g) { r -= 1 / one.pull; if (r <= 0) { loser = one; break; } }
    const at = f.grips.get(loser.id);
    emit('slip', { id: loser.id, x: at.x, y: at.y, colour: f.strokes[0].colour });
    letGo(loser.id);
    if (loser.id === 'slurpy') goHome();
  }

  function swallow(f, home) {
    for (const id of [...f.grips.keys()]) letGo(id);
    f.gulp = { home, t: 0, from: points(f).map((p) => [p.x, p.y]) };
    if (prey === f) goHome();
    emit('gulp', { home, colour: f.strokes[0].colour, x: f.ox, y: f.oy });
  }

  function hiccup(home) {
    const s = homes[home];
    const tall = H - T >= W;
    s.belly.splice(0).forEach((f, i, all) => {
      
      const k = (i + 0.5) / all.length;
      const tx = tall ? W * (0.18 + 0.64 * k) : W * (0.35 + 0.3 * random());
      const ty = tall ? T + (H - T) * (0.35 + 0.3 * random()) : T + (H - T) * (0.2 + 0.6 * k);
      Object.assign(f, { gulp: null, travel: 0, strain: 0, ox: tx, oy: ty, vx: 0, vy: 0 });
      for (const p of points(f)) { p.x = s.x; p.y = s.y; p.vx = 0; p.vy = 0; }
      figures.push(f);
    });
    s.hop = 1;
    emit('hiccup', { home });
  }

  function goHome() {
    if (prey) { letGo('slurpy'); prey = null; }
    wait = LONE_WAIT + random() * 1.5;
  }

  
  function loneTick(dt) {
    const s = homes[1];
    apart = Math.max(0, apart - dt);
    const walk = (x, y, speed) => {
      const d = Math.hypot(x - s.x, y - s.y), k = Math.min(1, (speed * u * dt) / (d || 1));
      s.x += (x - s.x) * k; s.y += (y - s.y) * k;
      return d <= speed * u * dt;
    };
    if (prey && (prey.gulp || !figures.includes(prey))) goHome();
    if (!lone || apart > 0 || !prey) {
      walk(s.hx, s.hy, LONE_OUT);
      wait -= dt;
      if (lone && apart <= 0 && wait <= 0) {
        const free = figures.filter((f) => !f.gulp && !f.grips.size);
        prey = free.sort((a, b) => Math.hypot(a.ox - s.x, a.oy - s.y) - Math.hypot(b.ox - s.x, b.oy - s.y))[0] || null;
        if (prey) emit('creep');
      }
      return;
    }
    if (holding.get('slurpy') !== prey) {
      const { p } = nearPoint(prey, s.x, s.y);
      if (walk(p.x, p.y, LONE_OUT) || Math.hypot(p.x - s.x, p.y - s.y) < 8 * u) grip(prey, 'slurpy', s.x, s.y);
      return;
    }
    walk(s.hx, s.hy, LONE_BACK);
    move('slurpy', s.x, s.y);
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
      
      if (Math.hypot(s.x - s.hx, s.y - s.hy) > 12 * u) continue;
      if (nearPoint(f, s.x, s.y).d < MOUTH * u) { swallow(f, i); return; }
    }
  }

  function step(dt) {
    let left = Math.min(dt, 0.1);
    while (left > 1e-6) {
      const d = Math.min(SUB, left);
      left -= d;
      loneTick(d);
      for (const f of [...figures]) figureTick(f, d);
      for (const f of figures.filter((o) => o.gulp && o.gulp.t >= GULP_SEC)) {
        figures.splice(figures.indexOf(f), 1);
        const s = homes[f.gulp.home];
        s.belly.push(f);
        if (s.belly.length >= FULL) hiccup(f.gulp.home);
      }
      bare = figures.length || drawing.size ? 0 : bare + d;
      if (bare >= EMPTY_SEC) { const i = homes[0].belly.length > homes[1].belly.length ? 0 : 1; if (homes[i].belly.length) hiccup(i); bare = 0; }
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
    goHome();
  }

  
  function poke(f, dx, dy) {
    for (const p of points(f)) { const k = clamp((p.rx * dx + p.ry * dy) / (f.size || 1), 0, 1); p.vx += dx * k * 320 * u; p.vy += dy * k * 320 * u; }
  }

  return {
    figures, drawing, homes, down, move, up, step, resize, poke, stretch,
    add: (lines, colour) => build(lines.map((raw) => ({ colour, raw }))),
    get prey() { return prey; },
    get together() { return apart > 0; },
  };
}
