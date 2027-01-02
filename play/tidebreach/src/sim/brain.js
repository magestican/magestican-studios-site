
import { order, alive, dist, suits, unseen } from './battle.js';
import { lead } from './missions.js';
import { sec, PULL_BACK_AT, CHASSIS, WEAPONS, FAST } from './data.js';

export function think(b, cmd) {
  cmd.thinkAt = b.tick + sec(3) + b.rng.below(sec(2));
  const squad = b.units.filter((u) => u.cmd === cmd.id && alive(u));
  if (!squad.length) return;

  
  
  const can = cmd.left ? [] : squad.filter((u) => suits(b, u));
  for (const c of new Set(can.map((u) => u.chassis))) order(b, cmd.id, { ids: [can.find((u) => u.chassis === c).id], type: 'skill' });

  
  if (b.tick < b.closes && !cmd.once && !cmd.left) {
    const hurt = squad.filter((u) => alive(u) && u.order !== 'back' && u.hp * 100 < u.maxHp * PULL_BACK_AT);
    if (hurt.length) order(b, cmd.id, { ids: hurt.map((u) => u.id), type: 'back' });
  }
  const fit = squad.filter((u) => alive(u) && u.order !== 'back');
  if (!fit.length) return;
  if (cmd.mind) { lead(b, cmd, fit); return; }
  const cx = Math.trunc(fit.reduce((s, u) => s + u.x, 0) / fit.length);
  const cy = Math.trunc(fit.reduce((s, u) => s + u.y, 0) / fit.length);

  let best = null;
  let bestScore = -Infinity;
  
  
  for (const k of b.place && cmd.side === 1 ? [...b.beacons].reverse() : b.beacons) {
    const friends = b.commanders.filter((c) => c !== cmd && c.side === cmd.side && c.goal === k.id).length;
    const foes = b.units.filter((u) => u.side !== cmd.side && alive(u) && dist(u.x, u.y, k.x, k.y) < 70000).length;
    let score = -Math.trunc(dist(cx, cy, k.x, k.y) / 1000);
    if (k.side !== cmd.side) score += 190;
    else if (k.hold < 1000 || k.contested || foes > 2) score += 150;
    score -= friends * 75;
    if (cmd.goal === k.id) score += 45; 
    if (score > bestScore) { bestScore = score; best = k; }
  }
  
  const quick = fit.filter((u) => CHASSIS[u.chassis].speed >= FAST);
  const guns = b.units.filter((e) => e.side !== cmd.side && alive(e) && WEAPONS[e.weapon].runs && !unseen(b, e) && dist(cx, cy, e.x, e.y) < WEAPONS[e.weapon].range + 30000);
  if (guns.length > 1 && quick.length > 2) {
    const near = guns.reduce((p, e) => (dist(cx, cy, e.x, e.y) < dist(cx, cy, p.x, p.y) ? e : p));
    for (const type of ['move', 'go']) { 
      const set = quick.filter((u) => (dist(u.x, u.y, near.x, near.y) > 32000) === (type === 'move') && (u.order !== type || dist(u.gx, u.gy, near.x, near.y) > 20000));
      if (set.length) order(b, cmd.id, { ids: set.map((u) => u.id), type, x: near.x, y: near.y });
    }
    for (const u of quick) fit.splice(fit.indexOf(u), 1);
    if (!fit.length) { cmd.goal = -1; return; }
  }
  const same = cmd.goal === best.id;
  cmd.goal = best.id;
  
  const move = fit.filter((u) => !same || dist(u.gx, u.gy, best.x, best.y) > 60000);
  if (move.length) order(b, cmd.id, { ids: move.map((u) => u.id), type: 'go', x: best.x, y: best.y });
}
