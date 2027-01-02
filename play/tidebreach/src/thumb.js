


import { teams, why, wayOf, fromKey, long, edges, odds } from './stroke.js';

const AHEAD = 52; 
const GRAB = 46; 
const PUSH = 46; 
const ASKED = 4000; 
const SHORT = 9; 
const BACK = 12; 





export function createThumb(g, { keys, edge, line, still = false }) {
  let parts = []; let els = []; let draw = null; let shown = null; let marks = []; let press = null; let asked = 0; let up = []; 
  const body = line.querySelector('.way'); const dark = line.querySelector('.under'); const head = line.querySelector('.head'); const rings = line.querySelector('.odds');
  const units = (ids) => ids.map((id) => g.battle().units[id - 1]).filter(Boolean);
  const live = (ids) => units(ids).filter((u) => g.alive(u) && u.order !== 'back');
  const all = () => g.mine().map((u) => u.id);
  const same = (ids) => { const c = g.chosen(); return c.size === ids.length && ids.every((id) => c.has(id)); };
  const teamOf = (id) => parts.find((ids) => ids.includes(id)) || [];
  
  const mid = (l, k) => l.map((u) => u[k]).sort((a, b) => a - b)[l.length >> 1] / 1000;
  const middle = (l) => ({ x: mid(l, 'x'), z: mid(l, 'y') });

  function build() {
    parts = teams(g.mine()); draw = null; shown = null; press = null;
    for (const chassis of new Set(g.battle().units.filter((u) => u.side !== g.mine()[0].side && u.speed !== 0).map((u) => u.chassis))) g.art({ chassis, foe: true }); 
    line.setAttribute('hidden', '');
    up = parts.map(() => 0); asked = performance.now() + ASKED * 1.5; 
    keys.innerHTML = parts.map((ids, i) => {
      const l = units(ids); const kinds = [...new Map(l.map((u) => [u.chassis, u])).values()].slice(0, 3);
      return `<button class="key plate" data-team="${i}" aria-label="${l.map((u) => u.chassis).join(', ')}"><span class="who">${kinds.map((u) => g.art(u)).join('')}</span><span class="n"></span><span class="hp"><i></i></span><i class="skill"></i></button>`;
    }).join('');
    els = [...keys.children].map((el) => ({ el, n: el.querySelector('.n'), fill: el.querySelector('.hp i') }));
  }

  
  const low = () => (els.some((k) => k.el.classList.contains('up')) ? g.low() : g.floor());

  
  function tick() {
    const now = performance.now(); const alone = !same(all());
    if (g.battle().tick < 60) asked = Math.max(asked, now + ASKED); 
    parts.forEach((ids, i) => {
      const l = units(ids); const here = l.filter(g.alive); const hp = l.reduce((s, u) => s + (g.alive(u) ? u.hp : 0), 0) / l.reduce((s, u) => s + u.maxHp, 0);
      const { el, n, fill } = els[i];
      n.textContent = here.length || g.away(l); fill.style.width = `${hp * 100}%`; fill.style.background = hp * 3 < 1 ? '#e8c04a' : '#7fe3b5';
      const reason = why(l.map((u) => { const [x, y] = g.px(u); return { here: g.alive(u), back: u.order === 'back', hurt: u.hp * 3 < u.maxHp, able: g.able(u), out: x < 0 || x > innerWidth || y < g.top() || y > g.floor() }; }));
      const held = press?.ids === ids; if (reason || held || (alone && same(ids))) up[i] = now + ASKED / 2;
      el.classList.toggle('up', draw ? held : now < Math.max(asked, up[i])); el.classList.toggle('can', reason === 'able');
      el.classList.toggle('away', !here.length); el.classList.toggle('on', same(ids)); el.classList.toggle('hurt', here.some((u) => u.order !== 'back' && u.hp * 3 < u.maxHp));
    });
    const own = g.mine().filter(g.alive); const b = g.battle(); const box = { l: 20, r: innerWidth - 20, t: g.top(), b: low() - 8 };
    const foes = b.over || !own.length ? [] : b.units.filter((u) => u.side !== own[0].side && g.alive(u) && !g.hides(u) && u.speed !== 0).map((u) => {
      const [x, y] = g.px(u); return { id: u.id, chassis: u.chassis, x, y, m: Math.min(...own.map((w) => Math.hypot(w.x - u.x, w.y - u.y))) / 1000 };
    });
    marks = edges(foes, box); const over = g.plates();
    for (const m of marks) for (const r of over) if (m.x + 30 > r.left && m.x - 30 < r.right && m.y + 30 > r.top && m.y - 30 < r.bottom) m.y = r.bottom + 34; 
    while (edge.children.length < marks.length) edge.insertAdjacentHTML('beforeend', '<button class="foe"><i></i><span></span><b></b></button>');
    [...edge.children].forEach((el, i) => {
      const m = marks[i]; el.hidden = !m; if (!m) return;
      if (el.dataset.kind !== m.chassis) { el.dataset.kind = m.chassis; el.querySelector('span').innerHTML = g.art({ chassis: m.chassis, foe: true }); el.setAttribute('aria-label', `Enemy ${m.chassis}`); }
      el.dataset.id = m.id; el.style.transform = `translate(${Math.round(m.x - 28)}px, ${Math.round(m.y - 28)}px)`; el.querySelector('i').style.rotate = `${m.turn + Math.PI / 2}rad`; 
      el.querySelector('b').textContent = m.n > 1 ? m.n : ''; el.classList.toggle('close', m.m < 60);
    });
  }
  edge.onclick = (e) => { const b = e.target.closest('.foe'); if (b) { const u = g.battle().units[b.dataset.id - 1]; if (u) g.lookAt(u.x / 1000, u.y / 1000); } };

  const begin = (ids, x, y, from) => {
    const l = live(ids); if (!l.length || draw) return false;
    document.body.classList.add('drawing');
    draw = { ids: l.map((u) => u.id), pts: [middle(from ? [from] : l)], x, y, out: false, moved: false, key: !from }; shown = null; return true;
  };
  function add(x, y) {
    draw.x = x; draw.y = y; draw.moved = true; draw.out = y > low(); 
    if (draw.out) return;
    const p = g.ground(x, Math.max(g.top(), y - AHEAD)); if (!p) return;
    const last = draw.pts.at(-1); if (Math.hypot(p.x - last.x, p.z - last.z) > 2.5) draw.pts.push(p);
  }
  function end(drop) {
    const d = draw; draw = null; document.body.classList.remove('drawing'); line.setAttribute('hidden', '');
    if (!d || drop || d.out || d.pts.length < 2 || long(d.pts) < SHORT) return false;
    const way = wayOf(d.key ? fromKey(d.pts) : d.pts); g.send(d.ids, way.at(-1), way.slice(0, -1));
    shown = { ids: d.ids, until: performance.now() + 4000 }; return true;
  }

  
  const pick = (ids) => { asked = performance.now() + ASKED; g.choose(new Set(same(ids) ? all() : ids)); tick(); };
  keys.onpointerdown = (e) => { const k = e.target.closest('.key'); if (!k || press) return; keys.setPointerCapture(e.pointerId); press = { id: e.pointerId, ids: parts[k.dataset.team], x: e.clientX, y: e.clientY, far: false }; };
  keys.onpointermove = (e) => {
    if (!press || press.id !== e.pointerId) return;
    if (!press.far && Math.hypot(e.clientX - press.x, e.clientY - press.y) > BACK) press.far = begin(press.ids, e.clientX, e.clientY);
    if (draw && press.far) add(e.clientX, e.clientY);
  };
  const let_go = (e) => {
    if (!press || press.id !== e.pointerId) return;
    const p = press; press = null;
    if (p.far) { end(e.type === 'pointercancel'); return; }
    if (e.type === 'pointerup') pick(p.ids);
  };
  keys.onpointerup = let_go; keys.onpointercancel = let_go;
  keys.onclick = (e) => { if (e.detail === 0) { const k = e.target.closest('.key'); if (k) { pick(parts[k.dataset.team]); } } }; 

  
  function paint(dt) {
    if (draw?.moved && !draw.out) { 
      const go = dt * g.look.get().far * 0.55; const y = draw.y - AHEAD; const t = g.top();
      const dx = draw.x < PUSH ? -1 : draw.x > innerWidth - PUSH ? 1 : 0; const dz = y < t + Math.min(PUSH, innerHeight * 0.06) ? -1 : 0;
      if (dx || dz) { g.look.move(dx * go, dz * go); add(draw.x, draw.y); }
    }
    const now = performance.now(); let pts = null;
    if (draw) pts = draw.out ? null : draw.key ? fromKey(draw.pts) : draw.pts;
    else if (shown) {
      const l = live(shown.ids); const lead = l.find((u) => u.path?.length) || l[0];
      if (!lead || now > shown.until) shown = null;
      else pts = [middle([lead]), ...(lead.path || []).map((p) => ({ x: p.x / 1000, z: p.y / 1000 })), { x: lead.gx / 1000, z: lead.gy / 1000 }];
    }
    const on = pts && pts.length > 1; line.toggleAttribute('hidden', !on); if (!on) return;
    const at = pts.map((p) => g.px({ x: p.x * 1000, y: p.z * 1000 })); const n = (v) => v.toFixed(1); 
    const d = at.map(([x, y], i) => { if (!i) return `M${n(x)} ${n(y)}`; if (i === at.length - 1) return `L${n(x)} ${n(y)}`; const [a, c] = at[i + 1]; return `Q${n(x)} ${n(y)} ${n((x + a) / 2)} ${n((y + c) / 2)}`; }).join('');
    body.setAttribute('d', d); dark.setAttribute('d', d); line.style.opacity = draw || still ? 1 : Math.min(1, (shown.until - now) / 900);
    const e = at.at(-1); let i = at.length - 2; while (i > 0 && Math.hypot(at[i][0] - e[0], at[i][1] - e[1]) < 16) i -= 1;
    head.setAttribute('transform', `translate(${e[0]} ${e[1]}) rotate(${(Math.atan2(e[1] - at[i][1], e[0] - at[i][0]) * 180) / Math.PI})`);
    if (!draw) { rings.innerHTML = ''; return; }
    const team = units(draw.ids); const b = g.battle(); let out = '';
    for (const u of b.units) {
      if (u.side === team[0].side || !g.alive(u) || g.hides(u)) continue;
      const [x, y] = g.px(u); if (x < 0 || x > innerWidth || y < g.top() || y > low()) continue;
      const o = odds(team, u); if (!o) continue;
      out += o > 0 ? `<path class="good" d="M${x - 15} ${y - 30}l15 15l15 -15"/>` : `<path class="bad" d="M${x - 11} ${y - 38}l22 22m0 -22l-22 22"/>`;
    }
    rings.innerHTML = out;
  }

  return {
    build, tick, paint, teams: () => parts,
    
    grab(x, y) {
      const near = g.mine().filter((u) => g.alive(u) && u.order !== 'back').map((u) => { const [ux, uy] = g.px(u); return { u, d: Math.hypot(ux - x, uy - y) }; }).filter((o) => o.d < GRAB).sort((a, b) => a.d - b.d);
      if (!near.length) return false;
      const lit = near.find((o) => g.chosen().has(o.u.id)); 
      return lit ? begin([...g.chosen()], x, y, lit.u) : begin(teamOf(near[0].u.id), x, y, near[0].u);
    },
    move: (x, y) => { if (draw) add(x, y); },
    lift: (drop) => end(drop),
    get drawing() { return !!draw; },
    get who() { return draw && new Set(draw.ids); },
    pick: (id) => pick(teamOf(id)),
  };
}
