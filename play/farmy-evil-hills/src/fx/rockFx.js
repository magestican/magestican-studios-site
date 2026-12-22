





import { ARENA } from '../../../../web-engine/horror/boss.js';
import { rockBurst, dustAt, chipAt, LANDING } from '../../../../web-engine/horror/rockLanding.js';
import { puffPoints, puffTint } from '../world/drift.js';
import { buildRockChips } from '../world/kit.js';

export function makeRockFx(kit, group) {
  const puffs = puffPoints(LANDING.maxDust);
  const chips = buildRockChips(LANDING.maxChips, kit);
  group.add(puffs.points, chips);
  let burst = null;
  let t = 0;
  let landings = 0;
  return {
    chips,
    land({ x, y, z, kind, calm }) {
      landings += 1;
      t = 0;
      burst = rockBurst({ x, z, back: y - ARENA.boulderR, kind, calm, radius: ARENA.boulderR, wall: ARENA.width / 2, seed: landings });
      for (const m of chips.children) m.visible = false;
    },
    
    step(dt, { split = false, camera = null, look = null, heightPx = 900 } = {}) {
      if (!burst || t > LANDING.life) return false;
      const down = t <= burst.after && t + dt > burst.after;
      t += dt;
      puffs.scaleFor(camera, heightPx, split);
      burst.dust.forEach((d, i) => {
        const p = dustAt(d, t);
        puffs.pos.set([p.x, p.y, p.z], i * 3);
        puffs.size[i] = p.size;
        
        const m = puffTint(puffs.col, i, look ? look.rawFieldAt(p.x, p.y + 0.3, p.z) : [0.4, 0.4, 0.4], 0.5);
        puffs.alpha[i] = p.alpha * Math.min(1, m * 1.6);
      });
      puffs.commit(burst.dust.length);
      burst.chips.forEach((c, i) => {
        const p = chipAt(c, t);
        const m = chips.children[i];
        m.visible = p.shown;
        m.position.set(p.x, p.y, p.z);
        m.rotation.set(p.rx, p.ry, p.rz);
        m.scale.set(c.size, c.size * 0.7, c.size * 0.85);
      });
      return down;
    },
    dispose() {
      puffs.points.removeFromParent();
      chips.removeFromParent();
      puffs.dispose();
      for (const m of chips.children) m.geometry.dispose();
    },
  };
}
