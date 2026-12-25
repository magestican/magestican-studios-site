








import { progressAt, routeLength } from './level.js';

export const HERD = Object.freeze({
  before: 1.5,      
  mouth: 2,         
  sight: 8,         
  pens: 6,          
  past: 3,          
  scene: 3, clear: 2,   
  bars: 1.8,        
  run: 1.4,         
  speed: 6.2,       
  body: 0.25,       
  deep: 0.55,       
  cost: 7, least: 12, apart: 0.8,   
  lies: 1.5,        
  quiet: 2, over: 5,    
});


export const RUNNERS = Object.freeze([
  { kind: 'porker', at: 0, lane: 0.3, half: 0.32 },
  { kind: 'chicken', at: 0.35, lane: -0.4, half: 0.2 },
  { kind: 'porker', at: 0.75, lane: -0.3, half: 0.32 },
  { kind: 'porker', at: 1.4, lane: 0.25, half: 0.32 },
  { kind: 'chicken', at: 1.7, lane: 0.45, half: 0.2 },
  { kind: 'cow', at: 2.3, lane: 0, half: 0.4 },
  { kind: 'porker', at: 3.2, lane: -0.3, half: 0.32 },
  { kind: 'porker', at: 5, lane: 0.1, half: 0.32, speed: 3.4, hurt: true },
].map(Object.freeze));






export function placeHerd(plan, { scenes = [], hazards = [] } = {}) {
  const sites = []; let done = 0;
  plan.runs.forEach((q, i) => {
    const a = done; const corner = a + Math.hypot(q.x1 - q.x0, q.z1 - q.z0); done = corner;
    if (i === 0 || i === plan.runs.length - 1) return;   
    for (const h of (plan.halls || []).filter((g) => g.run === i)) {
      const on = q.axis === 'z' ? [[h.open.x, h.z0], [h.open.x, h.z1]] : [[h.x0, h.open.z], [h.x1, h.open.z]];
      const mouth = on.map(([x, z]) => progressAt(plan, x, z)).sort((m, n) => m - n);
      let from = Math.max(a + 1, mouth[0] - HERD.before); let to = Math.min(mouth[1] - HERD.mouth, corner - HERD.sight);
      
      for (const [p, m] of [...scenes.map((s) => [s.at, HERD.scene]), ...hazards.map((p2) => [p2, HERD.clear])]) {
        if (p + m <= from || p - m >= to) continue;
        if (p + m - from < to - (p - m)) from = p + m; else to = p - m;
      }
      if (to - from >= 2) sites.push({ from, to, corner, start: Math.min(corner + HERD.pens, routeLength(plan)), end: Math.max(0, a - HERD.past) });
    }
  });
  return sites.length ? { sites } : null;
}

export const createHerd = (piece, done = false) => ({ piece, phase: done || !piece ? 'done' : 'idle', t: 0, site: null, said: [], hits: 0, since: 99 });


export function runnerAt(r, t, site) {
  const s = t - HERD.run - r.at;
  if (s < 0) return null;
  const m = site.start - s * (r.speed || HERD.speed);
  return m > site.end ? m : null;
}


export const frontAt = (t, site) => Math.max(site.end, site.start - Math.max(0, t - HERD.run) * HERD.speed);


export function runsInto(t, site, here, across, fallen = false) {
  return RUNNERS.find((r) => {
    if (r.hurt && fallen) return false;
    const m = runnerAt(r, t, site);
    return m !== null && Math.abs(m - here) < HERD.deep && Math.abs(r.lane - across) < r.half + HERD.body;
  }) || null;
}


export const afterKnock = (health) => Math.max(Math.min(health, HERD.least), health - HERD.cost);


export const lastBy = (site, whole = false) => Math.max(...RUNNERS.filter((r) => !(whole && r.hurt)).map((r) => HERD.run + r.at + (site.start - site.end) / (r.speed || HERD.speed)));







export function stepHerd(s, dt, ctx) {
  if (s.phase === 'done') return { s, cues: [] };
  const n = { ...s, t: s.t + dt, since: s.since + dt }; const cues = [];
  const go = (phase) => { n.phase = phase; n.t = 0; };
  const once = (cue, when) => { if (when && !n.said.includes(cue)) { n.said = [...n.said, cue]; cues.push(cue); } };
  const within = (q) => ctx.here >= q.from && ctx.here <= q.to;
  if (n.phase === 'idle') {
    const site = ctx.ready ? n.piece.sites.find(within) : null;
    if (site) { n.site = site; go('warn'); cues.push('hush'); }
  } else if (n.phase === 'warn') {
    
    if (!ctx.ready || ctx.here < n.site.from - 1 || ctx.here > n.site.to + 3) { n.site = null; go('idle'); cues.push('back'); } else if (n.t >= HERD.bars) { go('moment'); once('bars', true); }
  } else if (n.phase === 'moment') {
    const down = typeof ctx.fallen === 'number';
    if (n.since >= HERD.apart && runsInto(n.t, n.site, ctx.here, ctx.across, down)) { n.since = 0; n.hits += 1; cues.push('knock'); }
    if (down ? ctx.fallen >= HERD.lies && n.t >= lastBy(n.site, true) : n.t >= lastBy(n.site)) { go('out'); once('by', true); }
  } else if (n.phase === 'out') {
    once('what', n.t >= HERD.quiet);
    if (n.t >= HERD.over) { go('done'); cues.push('over'); }
  }
  return { s: n, cues };
}
