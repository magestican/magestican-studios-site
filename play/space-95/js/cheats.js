


























import { RUNS } from './game/roster.js';


const OLD = ['old', 'host', 'join', 'skip', 'map', 'checkpoint', 'x', 'y', 'abilities', 'boss_phase', 'ending', 'final'];


const BY_NAME = { run: 1, dig: 2 };


export function readCheats(search) {
  const q = new URLSearchParams(search);
  const num = (k, d) => {
    const v = Number(q.get(k));
    return q.has(k) && Number.isFinite(v) ? v : d;
  };
  const variant = q.get('variant') === 'man' ? 'man' : 'woman';
  const lv = q.get('level');
  const oldShift = q.get('menu') === 'map' || OLD.some((k) => q.has(k));
  return {
    
    run: BY_NAME[lv ?? ''] ?? (!oldShift && RUNS[Number(lv ?? 1)] ? Number(lv ?? 1) : 0),
    level:
      lv === 'run' || lv === 'gym' || lv === 'gym-train' || lv === 'gym-webs' || lv === 'gym-drill' || lv === 'gym-plane'
        ? lv
        : lv && /^\d+$/.test(lv)
          ? Number(lv)
          : 1,
    
    
    final: q.get('final') === '1',
    checkpoint: q.get('final') === '1' ? 5 : Math.max(0, Math.floor(num('checkpoint', 0))),
    variant,
    slow: Math.min(1, Math.max(0.05, num('slow', 1))),
    hud: q.get('hud') !== '0',
    god: q.get('god') === '1',
    map: q.get('map') === '1', 
    easy: q.get('easy') === '1' ? true : q.get('easy') === '0' ? false : null,
    abilities: q.get('abilities') ?? '',
    bossPhase: q.has('boss_phase') ? Math.max(0, Math.floor(num('boss_phase', 0))) : null,
    x: q.has('x') ? num('x', 0) : null,
    y: q.has('y') ? num('y', 0) : null,
    heading: num('heading', 0),
    rail: q.get('rail') ?? null,
    
    ending: ['meets', 'exceeds', 'employee-of-the-year', 'none'].includes(q.get('ending') ?? '') ? q.get('ending') : null,
    s: q.has('s') ? num('s', 0) : null,
    points: q.has('points')
      ? Object.fromEntries(
          (q.get('points') ?? '')
            .split(',')
            .map((kv) => kv.split(':'))
            .filter(([k, v]) => k && (v === 'a' || v === 'b')),
        )
      : null,
  };
}
