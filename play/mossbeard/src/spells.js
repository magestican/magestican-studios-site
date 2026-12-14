











export const RELEASE_S = 0.55;
const FLIGHT_S = 0.45;

export const LAND_S = RELEASE_S + FLIGHT_S;

export const FX_S = 2.9;




export const SPELL_SFX = Object.freeze({ glim: 'spell_glim', grow: 'spell_grow', mend: 'spell_mend' });

export const SPELL_FX = Object.freeze({
  glim: Object.freeze({ travel: 'glow', land: 'glow', rgb: '255,214,120', motion: 'bloom',
    shows: 'warm light pours from his staff onto it and soft motes of light bloom out of it' }),
  grow: Object.freeze({ travel: 'sprout', land: 'sprout', rgb: '150,236,120', motion: 'spiral',
    shows: 'green leaves fly from his staff and curl up out of its foot in a green glow' }),
  mend: Object.freeze({ travel: 'sparks', land: 'sparks', rgb: '214,230,255', motion: 'sweep',
    shows: 'bright sparks fly from his staff and a line of them runs across it, binding it' }),
});


export function spellFx(a, r) {
  if (a?.verb !== 'cast' || !SPELL_FX[a.spell]) return null;
  return { spell: a.spell, target: a.target, took: !!(r?.ok && r.spentMemory) };
}

const hash = (n) => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const fade = (age, life, inS = 0.1, outS = 0.4) => Math.max(0, Math.min(1, age / inS, (life - age) / outS));

function bounds(zone) {
  if (typeof zone[0] === 'number') return [zone[0] - zone[2], zone[1] - zone[3], zone[0] + zone[2], zone[1] + zone[3]];
  const xs = zone.map((p) => p[0]);
  const ys = zone.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}





export function spellFrame(spell, from, zone, t, took = true) {
  const fx = SPELL_FX[spell];
  if (!fx || t < 0 || t > FX_S) return { pieces: [], flare: null };
  const [x0, y0, x1, y1] = bounds(zone);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const w = x1 - x0;
  const h = y1 - y0;
  const pieces = [];

  
  const flying = took ? 14 : 8;
  for (let i = 0; i < flying; i++) {
    const start = RELEASE_S + i * 0.03;
    const u = (t - start) / FLIGHT_S;
    if (u < 0 || u > 1) continue;
    const e = 1 - (1 - u) * (1 - u); 
    const lift = Math.sin(Math.PI * e) * (40 + 20 * hash(i + 3));
    const wob = Math.sin(u * 9 + i) * 4;
    pieces.push({ piece: fx.travel, x: from[0] + (cx - from[0]) * e + wob, y: from[1] + (cy - from[1]) * e - lift,
      size: ({ sprout: 34, glow: 44, sparks: 80 }[fx.travel]) * (1 - 0.25 * u) + 10 * hash(i), turn: u * 5 + i, alpha: Math.min(1, u / 0.12 + 0.3) });
  }

  
  const n = took ? 20 : 8;
  const spread = took ? 0.8 : 0.2;
  const life = took ? 1.5 : 1.2;
  for (let i = 0; i < n; i++) {
    const born = LAND_S + (i / n) * spread;
    const age = t - born;
    if (age < 0 || age > life) continue;
    const r1 = hash(i * 7.1 + 1);
    const r2 = hash(i * 3.3 + 2);
    const a = fade(age, life) * (took ? 0.95 : 0.8);
    if (fx.motion === 'bloom') {
      const ang = hash(i * 1.7 + 9) * Math.PI * 2; 
      const d = (8 + Math.max(w, h) * 0.5 * Math.sqrt(r2)) * smooth(age / (0.6 + 0.6 * r1)) + 6;
      pieces.push({ piece: fx.land, x: cx + Math.cos(ang) * d, y: cy + Math.sin(ang) * d * 0.7 - 22 * age,
        size: 36 + 24 * r1, turn: ang, alpha: a });
    } else if (fx.motion === 'spiral') {
      const rise = age / life; 
      const ph = rise * 4 + r1 * Math.PI * 2;
      pieces.push({ piece: fx.land, x: cx + (r2 - 0.5) * w * 0.5 + Math.sin(ph) * w * (0.1 + 0.35 * rise), y: cy - (h * 0.5 + 70) * rise,
        size: (30 + 18 * r1) * (1 - 0.3 * rise), turn: ph * 0.8 + r2, alpha: a });
    } else {
      const front = x0 + w * Math.min(1, (born - LAND_S) / Math.max(0.2, spread));
      pieces.push({ piece: fx.land, x: front + (r1 - 0.5) * 10, y: cy + (r2 - 0.5) * h * 0.3 + 18 * age * age,
        size: 70 + 40 * r1, turn: r2 * 6 + age * 3, alpha: a }); 
    }
  }

  
  const up = LAND_S - 0.1;
  const peakAt = up + 0.3;
  let flare = null;
  if (t >= up) {
    const peak = took ? 1 : 0.6;
    const alpha = t < peakAt ? peak * smooth((t - up) / 0.3) : peak * (1 - smooth((t - peakAt) / (FX_S - peakAt)));
    flare = { x: cx, y: cy, r: Math.max(w, h) * (took ? 1.1 : 0.7) + (took ? 90 : 50), alpha, rgb: fx.rgb };
  }
  return { pieces, flare };
}
