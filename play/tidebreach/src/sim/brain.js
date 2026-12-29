
import { order, alive, dist } from './battle.js';
import { sec, LANDING_CLOSES, PULL_BACK_AT } from './data.js';

export function think(b, cmd) {
  cmd.thinkAt = b.tick + sec(3) + b.rng.below(sec(2));
  const squad = b.units.filter((u) => u.cmd === cmd.id && alive(u));
  if (!squad.length) return;

  
  if (b.tick < LANDING_CLOSES) {
    const hurt = squad.filter((u) => u.order !== 'back' && u.hp * 100 < u.maxHp * PULL_BACK_AT);
    if (hurt.length) order(b, cmd.id, { ids: hurt.map((u) => u.id), type: 'back' });
  }
  const fit = squad.filter((u) => u.order !== 'back');
  if (!fit.length) return;
  const cx = Math.trunc(fit.reduce((s, u) => s + u.x, 0) / fit.length);
  const cy = Math.trunc(fit.reduce((s, u) => s + u.y, 0) / fit.length);

  let best = null;
  let bestScore = -Infinity;
  for (const k of b.beacons) {
    const friends = b.commanders.filter((c) => c !== cmd && c.side === cmd.side && c.goal === k.id).length;
    const foes = b.units.filter((u) => u.side !== cmd.side && alive(u) && dist(u.x, u.y, k.x, k.y) < 70000).length;
    let score = -Math.trunc(dist(cx, cy, k.x, k.y) / 1000);
    if (k.side !== cmd.side) score += 190;
    else if (k.hold < 1000 || k.contested || foes > 2) score += 150;
    score -= friends * 75;
    if (cmd.goal === k.id) score += 45; 
    if (score > bestScore) { bestScore = score; best = k; }
  }
  const same = cmd.goal === best.id;
  cmd.goal = best.id;
  
  const move = fit.filter((u) => !same || dist(u.gx, u.gy, best.x, best.y) > 60000);
  if (move.length) order(b, cmd.id, { ids: move.map((u) => u.id), type: 'go', x: best.x, y: best.y });
}
