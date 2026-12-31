

const G = 620;
const DT = 1 / 240;
const FPS = 60;
export const LIFT = 9;

const turned = ([x, y], th) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)];


export function nature(b) {
  const [l, r] = [b.feet[0].x, b.feet[1].x];
  const mid = (l + r) / 2;
  const tall = b.ground - b.com.y;
  const hang = b.com.x - mid; 
  const stance = r - l;
  const side = Math.abs(hang) > 0.8 ? Math.sign(hang) : Math.sign(b.face.x - mid) || 1;
  const spare = Math.max(-1, Math.min(1.2, (stance / 2 + 7 - Math.abs(hang)) / tall)); 
  const quick = Math.sqrt(G / tall);
  const heavy = (b.mass / 5600) ** 0.25;
  return {
    mid, tall, hang, stance, side, spare, quick,
    step: Math.max(0.19, Math.min(0.5, ((0.78 + 0.5 * Math.max(0, spare)) / quick) * heavy)), 
    reach: 12 + stance * 0.42 + tall * 0.1,
    eager: Math.min(1.5, 0.98 + 0.19 * (tall / stance)), 
    sway: 0.03 + 1.5 / (stance + 6),
  };
}


export function live(b) {
  const n = nature(b);
  const { side, quick, tall, stance } = n;
  const local = b.edge.map(([x, y]) => [x - b.com.x, y - b.com.y]);
  const rest = b.feet.map((f) => f.x - b.com.x);
  const frames = [];
  const events = [];
  let t = 0;
  let next = 0;
  
  let x = b.com.x;
  let th = 0;
  const feet = b.feet.map((f) => ({ x: f.x, up: 0 }));
  const { step } = n;
  const grows = Math.exp(quick * step); 
  let under = n.mid; 
  let stride = 5 + stance * 0.16 + side * n.hang * 0.3; 
  const save = (y, extra) => { if (t >= next) { frames.push({ x, y, th, feet: feet.map((f) => ({ ...f })), ...extra }); next += 1 / FPS; } };
  const height = () => b.ground - Math.max(...local.map((p) => turned(p, th)[1]));
  let foot = side > 0 ? 1 : 0; 
  let steps = 0;
  let over = false;
  
  let off = side * n.hang * 0.24 + stride / (grows - 1);
  let v = side * off * quick * 0.5;
  let lean = side * off * 0.5;
  const first = under + lean + n.hang * 0.76;
  while (!over && steps < 16) {
    
    const ahead = off * grows;
    const wants = ahead - (stride * n.eager) / (grows - 1);
    const move = Math.max(2, Math.min(n.reach, wants));
    const from = feet[foot].x;
    const to = under + side * move + rest[foot] - rest[0] - stance / 2 + side * move * 0.4;
    for (let s = 0; s < step && !over; s += DT, t += DT) {
      v += quick * quick * lean * DT;
      lean += v * DT;
      x = under + lean + n.hang * 0.76;
      const u = Math.min(1, s / step);
      if (!steps) x += (b.com.x - first) * (1 - u * u * (3 - 2 * u)); 
      feet[foot].x = from + (to - from) * u * u * (3 - 2 * u);
      feet[foot].up = Math.sin(u * Math.PI) * Math.min(LIFT, 4 + move * 0.3);
      const want = Math.atan2(lean, tall) * 0.9 + Math.sin(u * Math.PI) * n.sway * (foot ? -1 : 1);
      th += (want - th) * Math.min(1, DT * 16);
      over = side * lean > stance * 0.3 + 12 && wants > n.reach;
      save(height() - Math.sin(u * Math.PI) * 1.8, { on: 'walk' });
    }
    feet[foot].up = 0;
    steps += 1;
    events.push({ t, what: 'step', foot });
    foot = 1 - foot;
    if (over) break;
    under += side * move;
    lean -= side * move;
    off = side * (lean + v / quick);
    stride *= n.eager;
  }
  const before = Math.max(-190, Math.min(190, v));
  
  const wasT = t;
  const start = { x, th };
  const own = feet.map((f) => ({ ...f }));
  let kick = 1;
  let run;
  do { run = drop(kick); kick *= 1.35; } while (Math.abs(run.th) < 0.75 && kick < 8); 
  frames.push(...run.frames);
  events.push(...run.events);
  return {
    frames, events, fps: FPS, steps, side, step, walked: Math.abs(start.x - b.com.x), fell: wasT, length: frames.length / FPS,
    lies: run.th, slid: Math.abs(run.x - start.x), rocked: run.rocked, ...n,
  };

  function drop(harder) {
    const out = [];
    const noise = [];
    let [px, py, a] = [start.x, b.ground - Math.max(...local.map((p) => turned(p, start.th)[1])), start.th];
    let vx = before * 0.75;
    let vy = 0;
    let w = side * (0.5 + Math.abs(before) / tall) * harder;
    let quiet = 0;
    let hits = 0;
    let rocked = 0;
    let last = Math.sign(w);
    let due = 0;
    let loud = -1;
    for (let s = 0; s < 4 && quiet < 0.25; s += DT) {
      vy += G * DT;
      const pts = local.map((p) => turned(p, a));
      const deep = Math.max(...pts.map((p) => py + p[1])) - b.ground;
      if (deep > 0) {
        
        const on = pts.filter((p) => py + p[1] > b.ground - 0.4);
        const hard = Math.max(...on.map((p) => vy + w * p[0]));
        for (let k = 0; k < 6; k += 1) for (const [rx, ry] of on) {
          const down = vy + w * rx;
          if (down <= 0) continue;
          const bounce = k === 0 && down > 60 ? 0.16 : 0;
          const j = (down * (1 + bounce)) / (1 + (rx * rx) / b.turn);
          vy -= j;
          w -= (j * rx) / b.turn;
          const along = vx - w * ry;
          const f = Math.max(-0.65 * j, Math.min(0.65 * j, along / (1 + (ry * ry) / b.turn)));
          vx -= f;
          w += (f * ry) / b.turn;
        }
        py -= deep * 0.4;
        w *= 1 - DT * 2.6; 
        vx *= 1 - DT * 2;
        if (hard > 70 && s - loud > 0.12) { noise.push({ t: wasT + s, what: 'hit', hard: Math.min(1, hard / 260) }); hits += 1; loud = s; }
      }
      px += vx * DT;
      py += vy * DT;
      a += w * DT;
      if (Math.abs(w) > 0.25 && Math.sign(w) !== last) { rocked += 1; last = Math.sign(w); }
      quiet = deep > -0.5 && Math.abs(w) < 0.12 && Math.hypot(vx, vy) < 9 ? quiet + DT : 0;
      if (s >= due) {
        const u = Math.min(1, s / 0.16); 
        out.push({ x: px, y: py, th: a, on: 'fall', loose: u,
          feet: own.map((f, i) => { const [fx, fy] = turned([rest[i], b.ground - b.com.y], a); return { x: f.x + (px + fx - f.x) * u, up: (f.up + (b.ground - py - fy - f.up) * u) }; }) });
        due += 1 / FPS;
      }
    }
    return { frames: out, events: noise, th: a, x: px, hits, rocked };
  }
}
