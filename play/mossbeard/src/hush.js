





export const HUSH = Object.freeze({ perSpell: 0.05, max: 0.3, edge: 0.12 });


export function greyOf(s) {
  if (s.flags.includes('bell-rung')) return 0;
  const room = s.room === 'edge' || s.room === 'spire' ? HUSH.edge : 0;
  return Math.min(HUSH.max, s.spent.length * HUSH.perSpell) + room;
}
