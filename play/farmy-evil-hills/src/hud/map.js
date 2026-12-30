




import { MAP, mapAxes, mapProject } from '../../../../web-engine/horror/minimap.js';
import { mapLens, createTrail, stepTrail, walkedRects, markAt, isHunting } from '../../../../web-engine/horror/mapView.js';
import { progressAt, runRect } from '../../../../web-engine/horror/level.js';


















const REACH = 36;          
const SLAB = 1.3;          
const TAG_H = 13;
const TAG_PX = 9.5;
const ME = 5;              
const GOOD = 8;            
const C = {
  side: '#0a2a25',
  edge: '#58c9b3',
  floor: '#12453d',
  walked: '#2f9583',
  lift: '#6ff0d8',
  rest: '#25b06b',
  restTag: '#128048',
  bolts: '#ffc24a',
  aid: '#ffffff',
};

const LEFT = new WeakMap();     
const TRAILS = new WeakMap();   
const PANELS = new WeakMap();   


function panelOf(cv) {
  let s = PANELS.get(cv);
  if (!s) { s = { g: cv.getContext('2d'), n: 0 }; PANELS.set(cv, s); }
  if (s.n % 30 === 0) {
    const W = cv.clientWidth || s.W || cv.width; const H = cv.clientHeight || s.H || cv.height;
    const k = Math.min(3, cv.ownerDocument?.defaultView?.devicePixelRatio || 1);
    const w = Math.round(W * k); const h = Math.round(H * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    s.W = W; s.H = H;
    s.g.setTransform(k, 0, 0, k, 0, 0);
  }
  s.n += 1;
  return s;
}







function drawRide(cv, player, bearing, rise) {
  const { g, W, H } = panelOf(cv);
  g.clearRect(0, 0, W, H);
  const lens = mapLens(W, H); const old = LEFT.get(cv);
  const quad = (r, to) => {
    const q = [to(r.x0, r.z0), to(r.x1, r.z0), to(r.x1, r.z1), to(r.x0, r.z1)];
    if (q.some((c) => !c)) return false;                 
    g.beginPath(); q.forEach((c, i) => (i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1]))); g.closePath();
    return true;
  };
  const fill = (r, to, colour) => { if (quad(r, to)) { g.fillStyle = colour; g.fill(); } };
  const line = (r, to, colour, width) => { if (quad(r, to)) { g.strokeStyle = colour; g.lineWidth = width; g.stroke(); } };
  const left = Math.max(0, 1 - rise / MAP.deckGap);
  if (old && left > 0) {
    const was = (x, z) => mapProject(x, rise, z, old, lens.cx, lens.cy, old.bearing, lens);
    const near = (all) => all.map((r) => ({
      x0: Math.max(r.x0, old.x - REACH), x1: Math.min(r.x1, old.x + REACH), z0: Math.max(r.z0, old.z - REACH), z1: Math.min(r.z1, old.z + REACH),
    })).filter((r) => r.x0 < r.x1 && r.z0 < r.z1);
    g.globalAlpha = left;
    for (const r of near(old.floors)) line(r, was, C.edge, 2.4);
    for (const r of near(old.floors)) fill(r, was, C.floor);
    for (const r of near(walkedRects(old.trail))) fill(r, was, C.walked);
    g.globalAlpha = 1;
  }
  const at = (x, z) => mapProject(x, 0, z, player, lens.cx, lens.cy, bearing, lens);
  const car = { x0: player.x - 1.1, x1: player.x + 1.1, z0: player.z - 1.1, z1: player.z + 1.1 };
  fill(car, at, C.floor); line(car, at, C.lift, 1.6);
  drawHim(g, at(player.x, player.z), player, bearing);
}


function drawHim(g, me, player, bearing) {
  if (!me) return;
  const { forward, right } = mapAxes(bearing);
  const fx = Math.sin(player.yaw || 0); const fz = Math.cos(player.yaw || 0);
  const ux = fx * right.x + fz * right.z; const uy = -(fx * forward.x + fz * forward.z);
  const v = (a, s) => [me[0] + ux * a - uy * s, me[1] + uy * a + ux * s];
  g.beginPath();
  [v(6.5, 0), v(-4.5, 4.5), v(-2, 0), v(-4.5, -4.5)].forEach((c, i) => (i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1])));
  g.closePath();
  g.strokeStyle = '#02100c'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#ffffff'; g.fill();
}


export function drawMap(cv, player, birds, exit, level, deck, bearing, rise = null, goods = []) {
  if (rise !== null) { drawRide(cv, player, bearing, rise); return; }
  const { g, W, H } = panelOf(cv);
  g.clearRect(0, 0, W, H);
  const lens = mapLens(W, H);
  const p = (x, y, z) => mapProject(x, y, z, player, lens.cx, lens.cy, bearing, lens);

  
  const path = (r, y) => {
    const x0 = Math.max(r.x0, player.x - REACH); const x1 = Math.min(r.x1, player.x + REACH);
    const z0 = Math.max(r.z0, player.z - REACH); const z1 = Math.min(r.z1, player.z + REACH);
    if (x0 >= x1 || z0 >= z1) return false;
    const q = [p(x0, y, z0), p(x1, y, z0), p(x1, y, z1), p(x0, y, z1)];
    if (q.some((c) => !c)) return false;                 
    g.beginPath();
    q.forEach((c, i) => (i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1])));
    g.closePath();
    return true;
  };
  const fill = (r, y, colour) => { if (path(r, y)) { g.fillStyle = colour; g.fill(); } };
  const line = (r, y, colour, width) => { if (path(r, y)) { g.strokeStyle = colour; g.lineWidth = width; g.stroke(); } };

  let mem = TRAILS.get(deck);
  if (!mem) {
    mem = { trail: createTrail(deck), floors: [...deck.runs.map(runRect), ...(deck.bays || []), ...(deck.halls || []), ...deck.rooms] };
    TRAILS.set(deck, mem);
  }
  stepTrail(mem.trail, player.x, player.z);
  const { floors } = mem;
  LEFT.set(cv, { x: player.x, z: player.z, bearing, floors, trail: mem.trail });
  const safe = deck.rooms.find((m) => m.kind === 'safe');

  
  
  
  for (const r of floors) { fill(r, -SLAB, C.side); line(r, -SLAB, C.side, 2); }
  for (const r of floors) line(r, 0, C.edge, 2.4);
  for (const r of floors) fill(r, 0, C.floor);
  for (const r of walkedRects(mem.trail)) fill(r, 0, C.walked);
  if (safe) fill(safe, 0, C.rest);

  
  g.strokeStyle = C.edge; g.lineWidth = 1.4;
  for (const m of deck.rooms) {
    for (const [a, b] of [[m.z0, m.door.z - m.door.w / 2], [m.door.z + m.door.w / 2, m.z1]]) {
      const lo = Math.max(a, player.z - REACH); const hi = Math.min(b, player.z + REACH);
      if (lo >= hi || Math.abs(m.door.x - player.x) > REACH) continue;
      const u = p(m.door.x, 0, lo); const v = p(m.door.x, 0, hi);
      if (u && v) { g.beginPath(); g.moveTo(u[0], u[1]); g.lineTo(v[0], v[1]); g.stroke(); }
    }
  }

  
  
  const marks = [];
  for (const m of deck.rooms) {
    const left = goods.filter((q) => q.room === m && !q.taken);
    const q = left.length ? p((m.x0 + m.x1) / 2, 0, (m.z0 + m.z1) / 2) : null;
    if (!q) continue;
    left.forEach((it, i) => {
      const x = q[0] + (i - (left.length - 1) / 2) * (GOOD + 1); const y = q[1];
      if (x < GOOD / 2 || x > W - GOOD / 2 || y < GOOD / 2 || y > H - GOOD / 2) return;
      drawGood(g, x, y, it.ammo);
      marks.push({ x, y, w: GOOD, h: GOOD });
    });
  }

  
  for (const it of goods) {
    const q = it.arena && !it.taken ? p(it.x, 0, it.z) : null;
    if (!q || q[0] < GOOD / 2 || q[0] > W - GOOD / 2 || q[1] < GOOD / 2 || q[1] > H - GOOD / 2) continue;
    drawGood(g, q[0], q[1], it.ammo); marks.push({ x: q[0], y: q[1], w: GOOD, h: GOOD });
  }

  
  
  for (const b of birds) {
    if (!b.alive || Math.hypot(b.x - player.x, b.z - player.z) > MAP.range) continue;
    const q = p(b.x, 0, b.z);
    if (!q || q[0] < 2 || q[0] > W - 2 || q[1] < 2 || q[1] > H - 2) continue;
    const on = isHunting(b);
    g.beginPath();
    g.fillStyle = on ? '#ff5a4a' : 'rgba(255,120,100,0.5)';
    g.arc(q[0], q[1], on ? 3.4 : 1.8, 0, Math.PI * 2);
    g.fill();
    if (on) { g.strokeStyle = '#1a0705'; g.lineWidth = 1; g.stroke(); }
  }

  drawHim(g, p(player.x, 0, player.z), player, bearing);

  
  
  g.font = `bold ${TAG_PX}px ui-monospace, monospace`;
  g.textAlign = 'left'; g.textBaseline = 'middle';
  const view = { g, player, bearing, lens, W, H };
  
  
  const togo = Math.max(0, progressAt(deck, exit.x, exit.z) - progressAt(deck, player.x, player.z));
  const lift = tagAt(view, `LIFT ${Math.round(togo)}m`, 0, exit.x, exit.z);
  const rest = safe && tagAt(view, 'REST', 9, (safe.x0 + safe.x1) / 2, (safe.z0 + safe.z1) / 2);
  
  
  
  const taken = [{ x: lens.cx, y: lens.cy, w: 2 * ME, h: 2 * ME }, ...marks];
  if (rest) { stepAside(rest, taken, H); taken.push({ ...rest, h: TAG_H }); }
  stepAside(lift, taken, H);
  drawTag(g, lift, C.lift, '#02201a');
  if (rest) drawTag(g, rest, C.restTag, '#ffffff');
}


function drawGood(g, x, y, ammo) {
  const bar = (w, h, c) => { g.fillStyle = c; g.fillRect(x - w / 2, y - h / 2, w, h); };
  if (ammo) { bar(6, 8, '#02100c'); bar(4, 6, C.bolts); bar(4, 1, '#02100c'); return; }
  bar(8, 4, '#02100c'); bar(4, 8, '#02100c'); bar(6, 2, C.aid); bar(2, 6, C.aid);
}


function tagAt({ g, player, bearing, lens, W, H }, word, lead, x, z) {
  const w = Math.ceil(g.measureText(word).width) + 6 + lead;
  const m = { l: w / 2 + 1, r: w / 2 + 1, t: TAG_H / 2 + 1, b: TAG_H / 2 + 1 };
  const q = markAt(x, z, player, bearing, lens, W, H, m);
  
  return { word, lead, w, x: q.x, y: q.pinned ? q.y : Math.max(m.t, q.y - TAG_H - 3) };
}


function stepAside(t, taken, H) {
  const free = (y) => y >= TAG_H / 2 + 1 && y <= H - TAG_H / 2 - 1
    && taken.every((o) => Math.abs(o.y - y) >= (o.h + TAG_H) / 2 + 1 || Math.abs(o.x - t.x) >= (o.w + t.w) / 2 + 2);
  const y0 = t.y;
  for (let d = 0; d < H; d += 0.5) {
    if (free(y0 - d)) { t.y = y0 - d; return; }
    if (free(y0 + d)) { t.y = y0 + d; return; }
  }
}

function drawTag(g, t, back, ink) {
  const x = t.x - t.w / 2; const y = t.y - TAG_H / 2;
  g.fillStyle = '#02100c'; g.fillRect(x - 1, y - 1, t.w + 2, TAG_H + 2);
  g.fillStyle = back; g.fillRect(x, y, t.w, TAG_H);
  g.fillStyle = ink;
  if (t.lead) { g.fillRect(x + 3, t.y - 1.5, 7, 3); g.fillRect(x + 5, t.y - 3.5, 3, 7); }
  g.fillText(t.word, x + 3 + t.lead, t.y + 0.5);
}
