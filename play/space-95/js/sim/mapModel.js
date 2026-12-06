


import { secretIndex } from './intel.js';

const KINDS = ['cache', 'deed', 'specimen']; 
const SAMPLES = 24; 

function axisOf(level) {
  const vertical = !!level.vertical;
  const sign = vertical ? (level.descent ? -1 : 1) : (level.dir ?? 1);
  return ( p) => sign * (vertical ? p.y : p.x);
}


function surfaceNear(world, x, y) {
  if (!world?.solid) return y;
  const t = world.tile ?? 0.5;
  const c = Math.floor(x / t);
  const r0 = Math.round(y / t);
  for (let d = 0; d < 7; d++)
    for (const r of [r0 - d, r0 + d]) {
      if (r <= 0 || r >= world.height) continue;
      if (world.solid(c, r - 1) && !world.solid(c, r)) return r * t;
    }
  return y;
}

function profileOf(level, a, b) {
  const n = Math.max(2, Math.min(SAMPLES, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2) + 1));
  const out = [];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    out.push(level.vertical ? [x, y] : [x, surfaceNear(level.world, x, y)]);
  }
  
  const ys = out.map((p) => p[1]);
  for (let i = 1; i < out.length - 1; i++) out[i][1] = [ys[i - 1], ys[i], ys[i + 1]].sort((p, q) => p - q)[1];
  return out;
}

function finishOf(level) {
  const f = level.entities?.find((e) => e.kind === 'finish');
  return f ? { x: f.x, y: f.y } : { x: level.finishX, y: level.spawn.y };
}

const kindOf = (e) => (e.specimen ? 'specimen' : KINDS.includes(e.secret) ? e.secret : null);


export function mapModel(level, progress) {
  const along = axisOf(level);
  const beacons = [...level.checkpoints].sort((a, b) => along(a) - along(b));
  const finish = finishOf(level);
  const stops = [level.spawn, ...beacons, finish];
  const reachedAt = beacons.findIndex((c) => c.id === progress.checkpoint) + 1; 
  const pj = along(progress.jo);
  let joRoom = 0;
  for (let i = 1; i < stops.length - 1; i++) if (pj >= along(stops[i])) joRoom = i;
  const seenUpTo = Math.max(joRoom, reachedAt);

  const found = new Set(progress.found);
  const secretEntities = (level.entities ?? []).filter((e) => kindOf(e) && !found.has(kindOf(e)));
  const showSecrets = !!progress.cleared; 

  const rooms = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const profile = profileOf(level, a, b);
    const xs = profile.map((p) => p[0]);
    const ys = profile.map((p) => p[1]);
    const lo = along(a);
    const hi = along(b);
    const last = i === stops.length - 2;
    rooms.push({
      i,
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(...ys),
      y1: Math.max(...ys),
      state: i === joRoom ? 'here' : i <= seenUpTo ? 'visited' : 'ahead',
      profile,
      secrets: showSecrets
        ? secretEntities.filter((e) => {
            const p = along(e);
            return (i === 0 || p >= lo) && (last || p < hi);
          }).length
        : null,
    });
  }

  return {
    id: level.id,
    name: level.name,
    axis: level.vertical ? 'y' : 'x',
    rooms,
    beacons: beacons.map((c, k) => ({ id: c.id, x: c.x, y: c.y, room: k + 1, lit: c.id <= progress.checkpoint })),
    jo: { x: progress.jo.x, y: progress.jo.y, room: joRoom },
    finish,
    secretsLeft: showSecrets ? secretEntities.length : null,
  };
}


export function shiftProgress(level, save, session) {
  const found = KINDS.filter((k) => save.secrets[secretIndex(level.id, k)]);
  for (const e of level.entities ?? []) if (session.found.has(String(e.id)) && kindOf(e)) found.push(kindOf(e));
  return { jo: session.player, checkpoint: session.checkpoint, cleared: !!(save.cleared[level.id - 1] || session.cleared), found };
}
