






export const USUAL = Object.freeze({
  uy: Object.freeze({ target: 30, flor: true }),
  ar: Object.freeze({ target: 15, flor: false }),
});

const pick = (v, list, d) => (list.includes(v) ? v : d);









export function openingSettings({ params, saved = null, v1 = null, levels }) {
  const own = saved || (v1 ? { size: v1.size, target: v1.target, flor: v1.flor, variant: v1.variant } : null);
  const mode = params.get('mode');
  const link = pick(params.get('rules'), ['ar', 'uy'], null);
  const variant = link ?? pick(own?.variant, ['ar', 'uy'], own ? 'ar' : 'uy');
  
  const before = link || !own ? USUAL[variant] : { target: pick(own.target, [15, 30], 15), flor: own.flor === true };
  return {
    fresh: !own && !link,
    settings: {
      mode: 'bot',
      size: mode === '2v2' ? 4 : mode === '1v1' ? 2 : pick(own?.size, [2, 4], 2),
      level: pick(params.get('level'), levels, pick(own?.level, levels, 'easy')),
      target: pick(Number(params.get('to')), [15, 30], before.target),
      flor: params.get('flor') !== null ? params.get('flor') === '1' : before.flor,
      variant,
    },
  };
}


export function nameFor(local, variant) {
  return variant === 'uy' ? local.replace('Truco Argentino', 'Truco Uruguayo') : local;
}
